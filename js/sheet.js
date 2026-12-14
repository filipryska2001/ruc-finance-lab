// A small spreadsheet: values, formulas (=...), cell references, ranges and Excel-style functions.
import * as F from './fin.js';

const COLS = 'ABCDEFGH'.split('');
const REF_COLORS = ['#2f6fb5', '#c2473a', '#7a4fb0', '#2f7a55', '#c2742c', '#b03a7c', '#1f8a8a'];
const ROWS = 30;

class SheetError extends Error {
  constructor(code) { super(code); this.code = code; }
}
const err = (c) => { throw new SheetError(c); };

// ---------- tokenizer ----------
function tokenize(src) {
  const toks = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    const rest = src.slice(i);
    let m;
    if ((m = rest.match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i))) {
      toks.push({ t: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue;
    }
    if ((m = rest.match(/^\$?([A-Za-z])\$?(\d+)(:\$?([A-Za-z])\$?(\d+))?(?![A-Za-z0-9_.(])/))) {
      if (m[3]) toks.push({ t: 'range', a: (m[1] + m[2]).toUpperCase(), b: (m[4] + m[5]).toUpperCase() });
      else toks.push({ t: 'ref', v: (m[1] + m[2]).toUpperCase() });
      i += m[0].length; continue;
    }
    if ((m = rest.match(/^[A-Za-z][A-Za-z0-9_.]*/))) {
      toks.push({ t: 'name', v: m[0].toUpperCase() }); i += m[0].length; continue;
    }
    if ((m = rest.match(/^(<=|>=|<>)/))) { toks.push({ t: 'op', v: m[0] }); i += 2; continue; }
    if ('+-*/^(),;%<>='.includes(c)) {
      toks.push({ t: c === ';' ? ',' : (c === '(' || c === ')' || c === ',' ? c : 'op'), v: c === ';' ? ',' : c });
      i++; continue;
    }
    err('#ERROR!');
  }
  return toks;
}

// ---------- parser (recursive descent, Excel precedence) ----------
export function parse(src) {
  // Danish/European style =PV(0,05;10;-100): with ; as the separator, a comma between digits is a decimal comma
  if (src.includes(';')) src = src.replace(/(\d),(\d)/g, '$1.$2');
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p];
  const next = () => toks[p++];
  const isOp = (v) => peek() && peek().t === 'op' && peek().v === v;

  function compare() {
    let l = additive();
    while (peek() && peek().t === 'op' && ['<', '>', '=', '<=', '>=', '<>'].includes(peek().v)) {
      const op = next().v; const r = additive(); l = { k: 'bin', op, l, r };
    }
    return l;
  }
  function additive() {
    let l = term();
    while (isOp('+') || isOp('-')) { const op = next().v; const r = term(); l = { k: 'bin', op, l, r }; }
    return l;
  }
  function term() {
    let l = power();
    while (isOp('*') || isOp('/')) { const op = next().v; const r = power(); l = { k: 'bin', op, l, r }; }
    return l;
  }
  function power() {
    let l = unary();
    while (isOp('^')) { next(); const r = unary(); l = { k: 'bin', op: '^', l, r }; }
    return l;
  }
  function unary() {
    if (isOp('-')) { next(); return { k: 'neg', e: unary() }; }
    if (isOp('+')) { next(); return unary(); }
    return postfix();
  }
  function postfix() {
    let e = primary();
    while (isOp('%')) { next(); e = { k: 'pct', e }; }
    return e;
  }
  function primary() {
    const t = next();
    if (!t) err('#ERROR!');
    if (t.t === 'num') return { k: 'num', v: t.v };
    if (t.t === 'ref') return { k: 'ref', v: t.v };
    if (t.t === 'range') return { k: 'range', a: t.a, b: t.b };
    // like Excel, a missing ) at the very end is added for you
    if (t.t === '(') { const e = compare(); if (!peek()) return e; if (next().t !== ')') err('#ERROR!'); return e; }
    if (t.t === 'name') {
      if (peek() && peek().t === '(') {
        next();
        const args = [];
        if (peek() && peek().t === ')') { next(); return { k: 'fn', name: t.v, args }; }
        if (!peek()) err('#ERROR!'); // just "=PV(" with nothing typed yet
        for (;;) {
          // an empty argument (",," or a comma at the end) counts as left out, so it uses its default (usually 0)
          if (!peek() || peek().t === ',' || peek().t === ')') args.push({ k: 'empty' });
          else args.push(compare());
          const s = next();
          if (!s) break; // missing ) at the very end: close it, like Excel
          if (s.t === ')') break;
          if (s.t !== ',') err('#ERROR!');
        }
        return { k: 'fn', name: t.v, args };
      }
      if (t.v === 'TRUE') return { k: 'num', v: 1 };
      if (t.v === 'FALSE') return { k: 'num', v: 0 };
      if (t.v === 'PI') return { k: 'num', v: Math.PI };
      err('#NAME?');
    }
    err('#ERROR!');
  }
  const ast = compare();
  if (p < toks.length) err('#ERROR!');
  return ast;
}

// Like Excel: when a formula is saved with brackets left open, add the missing ) at the end.
export function closeBrackets(raw) {
  if (typeof raw !== 'string' || raw[0] !== '=') return raw;
  let open = 0;
  for (const c of raw) { if (c === '(') open++; else if (c === ')' && open > 0) open--; }
  return open > 0 ? raw + ')'.repeat(open) : raw;
}

function splitRef(r) { const m = r.match(/^([A-Z])(\d+)$/); return [COLS.indexOf(m[1]), parseInt(m[2], 10) - 1]; }
function refName(c, r) { return COLS[c] + (r + 1); }

// ---------- functions ----------
const num = (v) => {
  if (Array.isArray(v)) v = v[0];
  if (v === null || v === undefined || v === '') return 0;
  if (typeof v !== 'number' || !isFinite(v)) err('#VALUE!');
  return v;
};
const flat = (args) => args.flat(Infinity).filter((x) => typeof x === 'number' && isFinite(x));
const opt = (v, d) => (v === undefined || v === null ? d : num(v));
const chk = (x) => (isFinite(x) ? x : err('#NUM!'));

const FUNCS = {
  SUM: (a) => flat(a).reduce((s, x) => s + x, 0),
  AVERAGE: (a) => { const v = flat(a); if (!v.length) err('#DIV/0!'); return v.reduce((s, x) => s + x, 0) / v.length; },
  MIN: (a) => Math.min(...flat(a)),
  MAX: (a) => Math.max(...flat(a)),
  COUNT: (a) => flat(a).length,
  PRODUCT: (a) => flat(a).reduce((s, x) => s * x, 1),
  ABS: (a) => Math.abs(num(a[0])),
  SQRT: (a) => { const x = num(a[0]); if (x < 0) err('#NUM!'); return Math.sqrt(x); },
  EXP: (a) => Math.exp(num(a[0])),
  LN: (a) => { const x = num(a[0]); if (x <= 0) err('#NUM!'); return Math.log(x); },
  LOG: (a) => { const x = num(a[0]); const b = opt(a[1], 10); if (x <= 0) err('#NUM!'); return Math.log(x) / Math.log(b); },
  LOG10: (a) => Math.log10(num(a[0])),
  POWER: (a) => chk(Math.pow(num(a[0]), num(a[1]))),
  ROUND: (a) => { const d = opt(a[1], 0); const f = Math.pow(10, d); return Math.round(num(a[0]) * f) / f; },
  IF: (a) => (num(a[0]) ? opt(a[1], 1) : opt(a[2], 0)),
  VAR: (a) => variance(flat(a), 1), 'VAR.S': (a) => variance(flat(a), 1), 'VAR.P': (a) => variance(flat(a), 0), VARP: (a) => variance(flat(a), 0),
  STDEV: (a) => Math.sqrt(variance(flat(a), 1)), 'STDEV.S': (a) => Math.sqrt(variance(flat(a), 1)), 'STDEV.P': (a) => Math.sqrt(variance(flat(a), 0)),
  PV: (a) => chk(F.pv(num(a[0]), num(a[1]), opt(a[2], 0), opt(a[3], 0), opt(a[4], 0))),
  FV: (a) => chk(F.fv(num(a[0]), num(a[1]), opt(a[2], 0), opt(a[3], 0), opt(a[4], 0))),
  PMT: (a) => chk(F.pmt(num(a[0]), num(a[1]), num(a[2]), opt(a[3], 0), opt(a[4], 0))),
  NPER: (a) => chk(F.nper(num(a[0]), num(a[1]), num(a[2]), opt(a[3], 0), opt(a[4], 0))),
  RATE: (a) => chk(F.rate(num(a[0]), num(a[1]), num(a[2]), opt(a[3], 0), opt(a[4], 0), opt(a[5], 0.1))),
  NPV: (a) => chk(F.npv(num(a[0]), flat(a.slice(1)))),
  IRR: (a) => { const v = flat([a[0]]); if (!v.some((x) => x > 0) || !v.some((x) => x < 0)) err('#NUM!'); return chk(F.irr(v, opt(a[1], 0.1))); }, // like Excel: needs money in and money out
  EFFECT: (a) => { const n = num(a[0]), m = Math.trunc(num(a[1])); return Math.pow(1 + n / m, m) - 1; },
  NOMINAL: (a) => { const e = num(a[0]), m = Math.trunc(num(a[1])); return m * (Math.pow(1 + e, 1 / m) - 1); },
  'NORM.S.DIST': (a) => F.normsdist(num(a[0])),
  NORMSDIST: (a) => F.normsdist(num(a[0])),
};
function variance(v, ddof) {
  if (v.length - ddof <= 0) err('#DIV/0!');
  const m = v.reduce((s, x) => s + x, 0) / v.length;
  return v.reduce((s, x) => s + (x - m) * (x - m), 0) / (v.length - ddof);
}


// Function help for autocomplete: signature and a short description.
export const FUNC_HELP = {
  PV: ['rate, nper, pmt, [fv], [type]', 'Present value of a loan or annuity'],
  FV: ['rate, nper, pmt, [pv], [type]', 'Future value of an investment or annuity'],
  PMT: ['rate, nper, pv, [fv], [type]', 'Payment per period of a loan or annuity'],
  NPER: ['rate, pmt, pv, [fv], [type]', 'Number of periods'],
  RATE: ['nper, pmt, pv, [fv], [type], [guess]', 'Interest rate per period'],
  NPV: ['rate, value1, [value2], ...', 'Net present value of cash flows from period 1 on'],
  IRR: ['values, [guess]', 'Internal rate of return (include the period-0 cash flow)'],
  EFFECT: ['nominal_rate, npery', 'Effective annual rate from a quoted rate'],
  NOMINAL: ['effect_rate, npery', 'Quoted (nominal) rate from an effective rate'],
  EXP: ['number', 'e raised to a power (continuous compounding)'],
  LN: ['number', 'Natural logarithm'],
  LOG: ['number, [base]', 'Logarithm (base 10 by default)'],
  SQRT: ['number', 'Square root'],
  POWER: ['number, power', 'Number raised to a power'],
  ABS: ['number', 'Absolute value'],
  ROUND: ['number, num_digits', 'Round to a number of decimals'],
  SUM: ['number1, [number2], ...', 'Adds numbers or a range'],
  AVERAGE: ['number1, [number2], ...', 'Arithmetic mean'],
  PRODUCT: ['number1, [number2], ...', 'Multiplies numbers'],
  MIN: ['number1, [number2], ...', 'Smallest value'],
  MAX: ['number1, [number2], ...', 'Largest value'],
  COUNT: ['value1, [value2], ...', 'Counts numbers'],
  IF: ['test, value_if_true, value_if_false', 'Chooses a value based on a test'],
  'VAR.S': ['number1, [number2], ...', 'Sample variance'],
  'VAR.P': ['number1, [number2], ...', 'Population variance'],
  VAR: ['number1, [number2], ...', 'Sample variance'],
  'STDEV.S': ['number1, [number2], ...', 'Sample standard deviation'],
  'STDEV.P': ['number1, [number2], ...', 'Population standard deviation'],
  STDEV: ['number1, [number2], ...', 'Sample standard deviation'],
  'NORM.S.DIST': ['z, [cumulative]', 'Standard normal cumulative distribution N(z)'],
  NORMSDIST: ['z', 'Standard normal cumulative distribution N(z)'],
};

// What to suggest for the text before the caret.
export function formulaContext(text) {
  if (!text.startsWith('=')) return null;
  const body = text.slice(1);
  const tok = body.match(/(^|[^A-Za-z0-9_.$])([A-Za-z][A-Za-z0-9_.]*)$/);
  let suggestions = [];
  if (tok && !/^[A-Za-z]\d+$/.test(tok[2]) ) {
    const pre = tok[2].toUpperCase();
    suggestions = Object.keys(FUNC_HELP).filter((f) => f.startsWith(pre) && f !== pre);
    if (FUNC_HELP[pre]) suggestions.unshift(pre);
  } else if (tok && /^[A-Za-z]$/.test(tok[2].replace(/\d+$/, '')) && /^[A-Za-z]\d+$/.test(tok[2])) {
    suggestions = [];
  }
  // innermost open function call, and which argument we are in
  let depth = 0, arg = 0, fn = null;
  for (let i = body.length - 1; i >= 0; i--) {
    const c = body[i];
    if (c === ')') depth++;
    else if (c === '(') {
      if (depth === 0) { const m = body.slice(0, i).match(/([A-Za-z][A-Za-z0-9_.]*)$/); fn = m ? m[1].toUpperCase() : null; break; }
      depth--;
    } else if ((c === ',' || c === ';') && depth === 0) arg++;
  }
  return { token: tok ? tok[2] : '', suggestions, fn: fn && FUNC_HELP[fn] ? fn : null, arg };
}

// ---------- model ----------
export class SheetModel {
  constructor(raw = {}) {
    // saved sheets can come from a backup file: keep only real cells (A1 to H30) that hold text or a number
    this.raw = {};
    for (const [k, v] of Object.entries(raw || {})) if (/^[A-H]([1-9]|[12]\d|30)$/.test(k) && ((typeof v === 'string' && v.length <= 2000) || (typeof v === 'number' && Number.isFinite(v)))) this.raw[k] = v;
    this.cache = {};
  }
  set(ref, value) { if (value === '' || value == null) delete this.raw[ref]; else this.raw[ref] = value; this.cache = {}; }
  get(ref) { return this.raw[ref] ?? ''; }
  clear() { this.raw = {}; this.cache = {}; }

  // Returns a number, '' for empty, a string for text, or {error}
  value(ref, stack = new Set()) {
    if (ref in this.cache) return this.cache[ref];
    if (stack.has(ref)) throw new SheetError('#CIRC!');
    const raw = this.raw[ref];
    let out;
    if (raw === undefined || raw === '') out = '';
    else if (raw[0] === '=') {
      stack.add(ref);
      try { out = this.evalAst(parse(raw.slice(1)), stack); if (Array.isArray(out)) out = out[0]; if (typeof out === 'number' && !isFinite(out)) out = { error: '#NUM!' }; }
      catch (e) { if (e instanceof SheetError) { if (e.code === '#CIRC!' && stack.size > 1) { stack.delete(ref); throw e; } out = { error: e.code }; } else out = { error: '#ERROR!' }; }
      stack.delete(ref);
    } else {
      out = parseLiteral(raw);
    }
    this.cache[ref] = out;
    return out;
  }

  evalAst(n, stack) {
    switch (n.k) {
      case 'num': return n.v;
      case 'empty': return undefined;
      case 'ref': { const [c0, r0] = splitRef(n.v); if (c0 < 0 || r0 < 0 || r0 >= ROWS) err('#REF!'); const v = this.value(n.v, stack); if (v && v.error) err(v.error); return v === '' ? 0 : v; }
      case 'range': {
        const [c1, r1] = splitRef(n.a), [c2, r2] = splitRef(n.b);
        // a range outside the sheet (like B2:Z999999999) would freeze the page
        if (c1 < 0 || c2 < 0 || r1 < 0 || r2 < 0 || r1 >= ROWS || r2 >= ROWS) err('#REF!');
        const out = [];
        for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++)
          for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
            const v = this.value(refName(c, r), stack);
            if (v && v.error) err(v.error);
            out.push(v);
          }
        return out;
      }
      case 'neg': return -num(this.evalAst(n.e, stack));
      case 'pct': return num(this.evalAst(n.e, stack)) / 100;
      case 'bin': {
        const a = num(this.evalAst(n.l, stack)), b = num(this.evalAst(n.r, stack));
        switch (n.op) {
          case '+': return a + b; case '-': return a - b; case '*': return a * b;
          case '/': if (b === 0) err('#DIV/0!'); return a / b;
          case '^': return chk(Math.pow(a, b));
          case '<': return +(a < b); case '>': return +(a > b); case '=': return +(a === b);
          case '<=': return +(a <= b); case '>=': return +(a >= b); case '<>': return +(a !== b);
        }
        break;
      }
      case 'fn': {
        const f = FUNCS[n.name];
        if (!f) err('#NAME?');
        const args = n.args.map((a) => this.evalAst(a, stack));
        return f(args);
      }
    }
    err('#ERROR!');
  }
}

export function parseLiteral(raw) {
  let s = String(raw).trim().replace(/[\s,](?=\d{3}\b)/g, '');
  if (/^[-+]?\d+,\d+%?$/.test(s)) s = s.replace(',', '.'); // decimal comma: 7,5% or 0,05
  if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?%$/i.test(s)) return parseFloat(s) / 100;
  if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return parseFloat(s);
  return String(raw);
}

export function formatCell(v, raw) {
  if (v === '' || v === undefined) return '';
  if (v && v.error) return v.error;
  if (typeof v === 'string') return v;
  if (typeof raw === 'string' && /%\s*$/.test(raw) && raw[0] !== '=') return +(v * 100).toFixed(6) + '%';
  const a = Math.abs(v);
  if (a >= 1000) return Number.isInteger(v) ? v.toLocaleString('en-US') : v.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  if (a === 0) return '0';
  if (a >= 1) return String(+v.toFixed(4));
  return String(+v.toPrecision(6));
}

// moves the references in a formula, like Excel does when you copy a cell ($ keeps a column or row fixed)
function shiftFormula(raw, dc, dr) {
  return raw.replace(/(^|[^A-Za-z0-9_.])(\$?)([A-Ha-h])(\$?)(\d{1,2})(?![A-Za-z0-9_(.])/g, (m, pre, dcol, col, drow, row) => {
    const c = dcol ? col.toUpperCase().charCodeAt(0) - 65 : col.toUpperCase().charCodeAt(0) - 65 + dc;
    const r = drow ? +row : +row + dr;
    if (c < 0 || c >= COLS.length || r < 1 || r > ROWS) return pre + '#REF!';
    return pre + dcol + COLS[c] + drow + r;
  });
}

// ---------- UI ----------
export class SheetView {
  constructor(container, model, onChange) {
    this.el = container; this.model = model; this.onChange = onChange || (() => {});
    this.sel = 'A1'; this.inputs = {};
    this.build();
  }

  build() {
    this.el.innerHTML = '';
    this.el.classList.add('sheet');
    const bar = document.createElement('div');
    bar.className = 'fbar';
    bar.innerHTML = '<span class="fref">A1</span><span class="fx">fx</span>';
    this.fbar = document.createElement('input');
    this.fbar.className = 'finput';
    this.fbar.spellcheck = false;
    this.fbar.placeholder = 'Type a number or a formula like =PV(B2,B3,0,-B1)';
    const fwrap = document.createElement('div');
    fwrap.className = 'fwrap';
    fwrap.appendChild(this.fbar);
    bar.appendChild(fwrap);
    this.el.appendChild(bar);
    const mk = (cls) => { const d = document.createElement('div'); d.className = 'mirror hidden ' + cls; d.appendChild(document.createElement('span')); return d; };
    this.mirrorF = mk('mf'); this.mirrorC = mk('mc');
    fwrap.appendChild(this.mirrorF); this.el.appendChild(this.mirrorC);
    const syncScroll = (el, mir) => () => { mir.firstChild.style.transform = `translateX(${-el.scrollLeft}px)`; };
    this.fbar.addEventListener('scroll', syncScroll(this.fbar, this.mirrorF));
    this.fbar.addEventListener('focus', () => this.highlight());
    this.onUp = () => { this.dragging = false; this.selDragging = false; document.documentElement.classList.remove('sheetdrag'); };
    document.addEventListener('mouseup', this.onUp);
    this.fref = bar.querySelector('.fref');

    const wrap = document.createElement('div');
    wrap.className = 'gridwrap';
    const table = document.createElement('table');
    table.className = 'grid';
    const head = document.createElement('tr');
    head.appendChild(document.createElement('th'));
    COLS.forEach((c) => { const th = document.createElement('th'); th.textContent = c; head.appendChild(th); });
    table.appendChild(head);
    for (let r = 0; r < ROWS; r++) {
      const tr = document.createElement('tr');
      const th = document.createElement('th'); th.textContent = r + 1; tr.appendChild(th);
      COLS.forEach((c, ci) => {
        const ref = c + (r + 1);
        const td = document.createElement('td');
        const inp = document.createElement('input');
        inp.dataset.ref = ref; inp.spellcheck = false; inp.autocomplete = 'off';
        inp.setAttribute('aria-label', 'Cell ' + ref);
        inp.addEventListener('focus', () => { this.dirty = false; this.select(ref, true); this.highlight(); });
        inp.addEventListener('mousedown', (e) => this.cellDown(e, ref));
        inp.addEventListener('mouseenter', (e) => { if (!(e.buttons & 1)) return; if (this.dragging) this.dragTo(ref); else if (this.selDragging) this.setRange(this.anchor, ref); });
        inp.addEventListener('input', () => { this.dirty = true; this.point = null; this.fbar.value = inp.value; this.suggest(inp); this.highlight(); });
        inp.addEventListener('copy', (e) => this.copyRange(e, false));
        inp.addEventListener('cut', (e) => this.copyRange(e, true));
        inp.addEventListener('paste', (e) => this.pasteBlock(e));
        inp.addEventListener('scroll', () => { this.mirrorC.firstChild.style.transform = `translateX(${-inp.scrollLeft}px)`; });
        inp.addEventListener('blur', () => { this.point = null; this.clearHighlight(); this.hideSuggest(); this.commit(ref); });
        inp.addEventListener('keydown', (e) => this.key(e, ci, r));
        td.appendChild(inp); tr.appendChild(td);
        this.inputs[ref] = inp;
      });
      table.appendChild(tr);
    }
    wrap.appendChild(table);
    this.el.appendChild(wrap);
    // like the status bar in Excel: sum, average and count of the selected cells
    this.stat = document.createElement('div');
    this.stat.className = 'selstat';
    this.stat.setAttribute('aria-live', 'polite');
    this.el.appendChild(this.stat);
    this.pop = document.createElement('div');
    this.pop.className = 'suggest hidden';
    this.el.appendChild(this.pop);
    this.sugIdx = 0; this.sugList = [];

    this.fbar.addEventListener('input', () => { this.point = null; this.inputs[this.sel].value = this.fbar.value; this.suggest(this.fbar); this.highlight(); });
    this.fbar.addEventListener('keydown', (e) => {
      if (this.suggestKey(e, this.fbar)) return;
      if (e.key === 'Enter') { e.preventDefault(); this.inputs[this.sel].value = this.fbar.value; this.commit(this.sel); this.move(0, 1); }
    });
    this.fbar.addEventListener('blur', () => { this.point = null; this.clearHighlight(); this.hideSuggest(); this.inputs[this.sel].value = this.fbar.value; this.commit(this.sel, true); });
    this.refresh();
  }

  // ---- point mode: click or drag cells while writing a formula to insert their references ----
  activeInput() {
    const a = document.activeElement;
    if (a === this.fbar) return a;
    if (a && a.dataset && a.dataset.ref && this.inputs[a.dataset.ref] === a) return a;
    return null;
  }

  maybeInsertRef(e, ref) {
    const inp = this.activeInput();
    if (!inp || e.button !== 0) return;
    const editingRef = inp === this.fbar ? this.sel : inp.dataset.ref;
    if (editingRef === ref) return;
    const v = inp.value;
    if (!v.startsWith('=')) return;
    const pos = inp.selectionStart ?? v.length;
    const pt = this.point;
    let start;
    if (pt && pt.inp === inp && pt.end === pos && v.slice(pt.start, pt.end) === pt.text) start = pt.start; // replace the reference just picked
    else if (/[=+\-*/^(,;:<>]\s*$/.test(v.slice(0, pos))) start = pos;
    else return; // not expecting a reference: behave like a normal click
    e.preventDefault();
    this.point = { inp, start, end: pos, text: v.slice(start, pos), anchor: ref };
    this.putPoint(ref);
    this.dragging = true;
    return true;
  }

  // ---- selecting a block of cells, like Excel: drag, Shift+click or Shift+arrows ----
  cellDown(e, ref) {
    if (e.button !== 0) return;
    if (this.maybeInsertRef(e, ref)) return;
    if (e.shiftKey) {
      e.preventDefault(); // keep the first cell as the active one
      this.setRange(this.anchor || this.sel, ref);
      return;
    }
    this.clearRange();
    this.anchor = ref; this.selDragging = true;
    document.documentElement.classList.add('sheetdrag');
  }

  rangeRefs() {
    const g = this.range; if (!g) return [];
    const out = [];
    for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) out.push(refName(c, r));
    return out;
  }

  setRange(a, b) {
    if (!a || !b || a === b) { this.clearRange(); this.anchor = a || this.sel; return; }
    this.anchor = a; this.rangeEnd = b;
    const [c1, r1] = splitRef(a), [c2, r2] = splitRef(b);
    this.range = { c1: Math.min(c1, c2), r1: Math.min(r1, r2), c2: Math.max(c1, c2), r2: Math.max(r1, r2) };
    const inside = new Set(this.rangeRefs());
    for (const ref in this.inputs) this.inputs[ref].parentElement.classList.toggle('insel', inside.has(ref));
    const g = this.range;
    this.fref.textContent = `${refName(g.c1, g.r1)}:${refName(g.c2, g.r2)}`;
    this.showStats();
  }

  clearRange() {
    if (!this.range) return;
    this.range = null; this.rangeEnd = null;
    this.el.querySelectorAll('td.insel').forEach((td) => td.classList.remove('insel'));
    this.fref.textContent = this.sel;
    this.stat.textContent = '';
  }

  showStats() {
    const nums = [];
    let filled = 0;
    this.rangeRefs().forEach((ref) => {
      if (!this.model.get(ref)) return;
      filled++;
      let v; try { v = this.model.value(ref); } catch (_) { v = null; }
      if (typeof v === 'number' && isFinite(v)) nums.push(v);
    });
    const f = (v) => formatCell(v, '');
    const sum = nums.reduce((a, b) => a + b, 0);
    this.stat.innerHTML = nums.length
      ? `<span>Average: <b>${f(sum / nums.length)}</b></span><span>Count: <b>${filled}</b></span><span>Sum: <b>${f(sum)}</b></span>`
      : filled ? `<span>Count: <b>${filled}</b></span>` : '';
  }

  // Shift+arrows grow the block from the first cell
  extend(dc, dr) {
    const [c, r] = splitRef(this.rangeEnd || this.sel);
    const nc = Math.max(0, Math.min(COLS.length - 1, c + dc)), nr = Math.max(0, Math.min(ROWS - 1, r + dr));
    if (!this.range) this.anchor = this.sel;
    this.setRange(this.anchor, refName(nc, nr));
  }

  clearBlock() {
    let changed = false;
    this.rangeRefs().forEach((ref) => { if (this.model.get(ref)) { this.model.set(ref, ''); changed = true; } });
    this.inputs[this.sel].value = ''; this.fbar.value = '';
    if (changed) this.onChange(this.model.raw);
    this.refresh(); this.showStats();
  }

  // copy a block: plain text with tabs (pastes into Excel or Google Sheets); inside this sheet formulas move along like in Excel
  copyRange(e, cut) {
    if (!this.range || this.dirty) return;
    e.preventDefault();
    const g = this.range, rows = [];
    for (let r = g.r1; r <= g.r2; r++) {
      const line = [];
      for (let c = g.c1; c <= g.c2; c++) {
        const ref = refName(c, r);
        let v; try { v = this.model.value(ref); } catch (err) { v = { error: err.code || '#ERROR!' }; }
        const raw = this.model.get(ref);
        line.push(!raw ? '' : typeof v === 'number' ? String(v) : v && v.error ? v.error : String(v ?? ''));
      }
      rows.push(line.join('\t'));
    }
    const text = rows.join('\n');
    e.clipboardData.setData('text/plain', text);
    this.clip = { text, c: g.c1, r: g.r1, raw: this.rangeRefs().map((ref) => [ref, this.model.get(ref)]) };
    if (cut) this.clearBlock();
  }

  pasteBlock(e) {
    const text = (e.clipboardData && e.clipboardData.getData('text/plain')) || '';
    const own = this.clip && this.clip.text === text;
    const multi = /[\t\n]/.test(text.replace(/\r?\n$/, ''));
    if (!own && !multi) { if (this.range) this.clearRange(); return; } // one value: normal paste into the cell
    e.preventDefault();
    const [c0, r0] = this.range ? [this.range.c1, this.range.r1] : splitRef(this.sel);
    let w = 0, h = 0;
    if (own) {
      const dc = c0 - this.clip.c, dr = r0 - this.clip.r;
      this.clip.raw.forEach(([ref, raw]) => {
        const [c, r] = splitRef(ref), nc = c + dc, nr = r + dr;
        if (nc >= COLS.length || nr >= ROWS) return;
        this.model.set(refName(nc, nr), raw.startsWith('=') ? shiftFormula(raw, dc, dr) : raw);
        w = Math.max(w, nc - c0); h = Math.max(h, nr - r0);
      });
    } else {
      text.replace(/\r/g, '').replace(/\n$/, '').split('\n').forEach((line, i) => {
        line.split('\t').forEach((cell, j) => {
          const nc = c0 + j, nr = r0 + i;
          if (nc >= COLS.length || nr >= ROWS) return;
          this.model.set(refName(nc, nr), cell.trim());
          w = Math.max(w, j); h = Math.max(h, i);
        });
      });
    }
    this.onChange(this.model.raw);
    this.inputs[this.sel].value = this.fbar.value = this.model.get(this.sel);
    this.dirty = false;
    this.refresh();
    this.setRange(refName(c0, r0), refName(Math.min(COLS.length - 1, c0 + w), Math.min(ROWS - 1, r0 + h)));
  }

  dragTo(ref) {
    if (!this.dragging || !this.point) return;
    const a = this.point.anchor;
    if (a === ref) return this.putPoint(a);
    const [c1, r1] = splitRef(a), [c2, r2] = splitRef(ref);
    this.putPoint(refName(Math.min(c1, c2), Math.min(r1, r2)) + ':' + refName(Math.max(c1, c2), Math.max(r1, r2)));
  }

  putPoint(text) {
    const pt = this.point, inp = pt.inp;
    const v = inp.value;
    inp.value = v.slice(0, pt.start) + text + v.slice(pt.end);
    pt.end = pt.start + text.length; pt.text = text;
    inp.setSelectionRange(pt.end, pt.end);
    if (inp === this.fbar) this.inputs[this.sel].value = inp.value; else this.fbar.value = inp.value;
    this.hideSuggest();
    this.highlight();
  }

  // ---- coloured references, like Excel ----
  highlight() {
    const inp = this.activeInput();
    const text = inp ? inp.value : '';
    this.clearHighlight();
    if (!inp || !text.startsWith('=')) return;
    const re = /(^|[^A-Za-z0-9_.])(\$?[A-Ha-h]\$?\d{1,2}(?::\$?[A-Ha-h]\$?\d{1,2})?)(?![A-Za-z0-9_(.])/g;
    const colors = {}; let n = 0, html = '', last = 0, m;
    const escH = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    while ((m = re.exec(text))) {
      const refText = m[2], at = m.index + m[1].length;
      const k = refText.replace(/\$/g, '').toUpperCase();
      const [a, b] = k.split(':');
      const [c1, r1] = splitRef(a), [c2, r2] = splitRef(b || a);
      if (Math.max(r1, r2) >= ROWS) continue;
      if (!(k in colors)) colors[k] = REF_COLORS[n++ % REF_COLORS.length];
      const col = colors[k];
      html += escH(text.slice(last, at)) + `<span style="color:${col}">${escH(refText)}</span>`;
      last = at + refText.length;
      for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++)
        for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
          const td = this.inputs[refName(c, r)].parentElement;
          td.classList.add('refhl'); td.style.setProperty('--hl', col);
        }
    }
    html += escH(text.slice(last));
    if (!n) return;
    // paint the coloured text over the formula bar and the cell being edited
    const cell = this.inputs[this.sel];
    [[this.fbar, this.mirrorF], [cell, this.mirrorC]].forEach(([el, mir]) => {
      if (mir.parentElement !== el.parentElement) el.parentElement.appendChild(mir);
      mir.firstChild.innerHTML = html;
      mir.firstChild.style.transform = `translateX(${-el.scrollLeft}px)`;
      mir.classList.remove('hidden');
      el.classList.add('mirrored');
    });
  }

  clearHighlight() {
    this.el.querySelectorAll('td.refhl').forEach((td) => { td.classList.remove('refhl'); td.style.removeProperty('--hl'); });
    this.el.querySelectorAll('.mirrored').forEach((i) => i.classList.remove('mirrored'));
    this.mirrorF.classList.add('hidden'); this.mirrorC.classList.add('hidden');
  }

  select(ref, focusCell) {
    this.sel = ref; this.editing = ref;
    if (!this.range) this.anchor = ref;
    const inp = this.inputs[ref];
    inp.value = this.model.get(ref);
    this.fbar.value = inp.value;
    if (!this.range) this.fref.textContent = ref;
    Object.values(this.inputs).forEach((i) => i.parentElement.classList.remove('sel'));
    inp.parentElement.classList.add('sel');
    if (focusCell) requestAnimationFrame(() => { const n = inp.value.length; try { inp.setSelectionRange(n, n); } catch (_) {} }); // caret to the end, also after fast typing
  }

  commit(ref, keepDisplay) {
    const inp = this.inputs[ref];
    const before = this.model.get(ref);
    const val = closeBrackets(inp.value.trim());
    if (val !== inp.value) inp.value = val;
    if (val !== before) { this.model.set(ref, val); this.onChange(this.model.raw); }
    if (this.range) this.showStats();
    if (this.editing === ref) this.editing = null;
    this.refresh(keepDisplay ? null : undefined);
  }

  // ---- autocomplete ----
  suggest(inp) {
    const pos = inp.selectionStart ?? inp.value.length;
    const ctx = formulaContext(inp.value.slice(0, pos));
    if (!ctx || (!ctx.suggestions.length && !ctx.fn)) return this.hideSuggest();
    this.sugInput = inp; this.sugCtx = ctx; this.sugList = ctx.suggestions.slice(0, 8);
    if (this.sugIdx >= this.sugList.length) this.sugIdx = 0;
    let html = '';
    if (this.sugList.length) {
      html += this.sugList.map((f, i) => `<div class="sug ${i === this.sugIdx ? 'on' : ''}" data-f="${f}"><b>${f}</b><span>${FUNC_HELP[f][1]}</span></div>`).join('');
    } else if (ctx.fn) {
      const args = FUNC_HELP[ctx.fn][0].split(', ');
      const shown = args.map((a, i) => (i === Math.min(ctx.arg, args.length - 1) ? `<b>${a}</b>` : a)).join(', ');
      html = `<div class="sighint">${ctx.fn}(${shown})<span>${FUNC_HELP[ctx.fn][1]}</span></div>`;
    }
    this.pop.innerHTML = html;
    this.pop.classList.remove('hidden');
    const box = this.el.getBoundingClientRect(), r = inp.getBoundingClientRect();
    this.pop.style.left = Math.max(0, Math.min(r.left - box.left, box.width - 300)) + 'px';
    // the argument hint sits above the cell and lets clicks through, so cells below stay clickable
    const hintOnly = !this.sugList.length;
    this.pop.classList.toggle('passive', hintOnly);
    this.pop.style.top = (hintOnly ? r.top - box.top - this.pop.offsetHeight - 4 : r.bottom - box.top + 2) + 'px';
    this.pop.querySelectorAll('.sug').forEach((d) => d.addEventListener('mousedown', (ev) => { ev.preventDefault(); this.acceptSuggest(d.dataset.f); }));
  }
  hideSuggest() { this.pop.classList.add('hidden'); this.sugList = []; this.sugIdx = 0; }
  acceptSuggest(f) {
    const inp = this.sugInput; if (!inp) return;
    const pos = inp.selectionStart ?? inp.value.length;
    const before = inp.value.slice(0, pos), after = inp.value.slice(pos);
    const nb = before.slice(0, before.length - this.sugCtx.token.length) + f + '(';
    inp.value = nb + after;
    inp.setSelectionRange(nb.length, nb.length);
    if (inp === this.fbar) this.inputs[this.sel].value = inp.value; else this.fbar.value = inp.value;
    this.sugIdx = 0;
    this.suggest(inp);
    this.highlight();
  }
  suggestKey(e, inp) {
    if (this.pop.classList.contains('hidden') || !this.sugList.length) return false;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.sugIdx = (this.sugIdx + (e.key === 'ArrowDown' ? 1 : -1) + this.sugList.length) % this.sugList.length;
      this.suggest(inp); return true;
    }
    if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); this.acceptSuggest(this.sugList[this.sugIdx]); return true; }
    if (e.key === 'Escape') { this.hideSuggest(); return false; }
    return false;
  }

  key(e, c, r) {
    if (this.suggestKey(e, this.inputs[this.sel])) return;
    if (e.key === 'F2') { this.dirty = true; return; } // like Excel: F2 lets the arrows move inside the text
    if (e.key === 'Escape') this.clearRange();
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    // while you are typing in a cell, left and right move the cursor in the text; otherwise they move between cells
    if (arrows[e.key] && e.shiftKey && (!this.dirty || e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); this.extend(...arrows[e.key]); return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && this.range && !this.dirty) { e.preventDefault(); this.clearBlock(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a' && !this.dirty) { e.preventDefault(); this.setRange('A1', refName(COLS.length - 1, ROWS - 1)); return; }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.shiftKey && !this.dirty && !this.inputs[this.sel].value.startsWith('=')) { e.preventDefault(); this.move(arrows[e.key][0], 0); return; }
    if (e.key === 'Enter') { e.preventDefault(); this.move(0, e.shiftKey ? -1 : 1); }
    else if (e.key === 'Tab') { e.preventDefault(); this.move(e.shiftKey ? -1 : 1, 0); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); this.move(0, 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); this.move(0, -1); }
    else if (e.key === 'Escape') { this.inputs[this.sel].value = this.fbar.value = this.model.get(this.sel); this.inputs[this.sel].blur(); }
  }

  move(dc, dr) {
    this.clearRange();
    const [c, r] = splitRef(this.sel);
    const nc = Math.max(0, Math.min(COLS.length - 1, c + dc)), nr = Math.max(0, Math.min(ROWS - 1, r + dr));
    const to = this.inputs[refName(nc, nr)];
    if (to === document.activeElement) this.commit(this.sel); // at the edge of the grid: keep the cell, but still save it
    else to.focus();
  }

  refresh() {
    for (const ref in this.inputs) {
      if (ref === this.editing) continue;
      const inp = this.inputs[ref];
      let v;
      try { v = this.model.value(ref); } catch (e) { v = { error: e.code || '#ERROR!' }; }
      inp.value = formatCell(v, this.model.get(ref));
      const td = inp.parentElement;
      td.classList.toggle('num', typeof v === 'number');
      td.classList.toggle('formula', this.model.get(ref).startsWith('='));
      td.classList.toggle('error', !!(v && v.error));
    }
  }

  setAll(raw) { this.model.raw = { ...raw }; this.model.cache = {}; this.refresh(); }

  valueOf(ref) {
    try { const v = this.model.value(ref.toUpperCase()); return v; } catch (e) { return { error: e.code }; }
  }
}

export { COLS, ROWS, shiftFormula };
