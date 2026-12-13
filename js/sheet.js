// A small spreadsheet: values, formulas (=...), cell references, ranges and Excel-style functions.
import * as F from './fin.js';

const COLS = 'ABCDEFGH'.split('');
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
function parse(src) {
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
    if (t.t === '(') { const e = compare(); if (!peek() || next().t !== ')') err('#ERROR!'); return e; }
    if (t.t === 'name') {
      if (peek() && peek().t === '(') {
        next();
        const args = [];
        if (peek() && peek().t === ')') { next(); return { k: 'fn', name: t.v, args }; }
        for (;;) {
          if (peek() && (peek().t === ',' || peek().t === ')')) args.push({ k: 'empty' });
          else args.push(compare());
          const s = next();
          if (!s) err('#ERROR!');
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
  IRR: (a) => chk(F.irr(flat([a[0]]), opt(a[1], 0.1))),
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

// ---------- model ----------
export class SheetModel {
  constructor(raw = {}) { this.raw = { ...raw }; this.cache = {}; }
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
      case 'ref': { const v = this.value(n.v, stack); if (v && v.error) err(v.error); return v === '' ? 0 : v; }
      case 'range': {
        const [c1, r1] = splitRef(n.a), [c2, r2] = splitRef(n.b);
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
  const s = String(raw).trim().replace(/[\s,](?=\d{3}\b)/g, '');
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
    bar.appendChild(this.fbar);
    this.el.appendChild(bar);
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
        inp.addEventListener('focus', () => this.select(ref, true));
        inp.addEventListener('mousedown', (e) => this.maybeInsertRef(e, ref));
        inp.addEventListener('input', () => { this.fbar.value = inp.value; });
        inp.addEventListener('blur', () => this.commit(ref));
        inp.addEventListener('keydown', (e) => this.key(e, ci, r));
        td.appendChild(inp); tr.appendChild(td);
        this.inputs[ref] = inp;
      });
      table.appendChild(tr);
    }
    wrap.appendChild(table);
    this.el.appendChild(wrap);

    this.fbar.addEventListener('input', () => { this.inputs[this.sel].value = this.fbar.value; });
    this.fbar.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); this.inputs[this.sel].value = this.fbar.value; this.commit(this.sel); this.move(0, 1); }
    });
    this.fbar.addEventListener('blur', () => { this.inputs[this.sel].value = this.fbar.value; this.commit(this.sel, true); });
    this.refresh();
  }

  maybeInsertRef(e, ref) {
    const cur = this.editing;
    if (!cur || cur === ref) return;
    const inp = this.inputs[cur];
    const v = inp.value;
    if (v.startsWith('=') && /[=+\-*/^(,;:]$/.test(v)) {
      e.preventDefault();
      inp.value = v + ref;
      this.fbar.value = inp.value;
      inp.focus();
      const n = inp.value.length; inp.setSelectionRange(n, n);
    }
  }

  select(ref, focusCell) {
    this.sel = ref; this.editing = ref;
    const inp = this.inputs[ref];
    inp.value = this.model.get(ref);
    this.fbar.value = inp.value;
    this.fref.textContent = ref;
    Object.values(this.inputs).forEach((i) => i.parentElement.classList.remove('sel'));
    inp.parentElement.classList.add('sel');
    if (focusCell) { const n = inp.value.length; requestAnimationFrame(() => { try { inp.setSelectionRange(n, n); } catch (_) {} }); }
  }

  commit(ref, keepDisplay) {
    const inp = this.inputs[ref];
    const before = this.model.get(ref);
    const val = inp.value.trim();
    if (val !== before) { this.model.set(ref, val); this.onChange(this.model.raw); }
    if (this.editing === ref) this.editing = null;
    this.refresh(keepDisplay ? null : undefined);
  }

  key(e, c, r) {
    if (e.key === 'Enter') { e.preventDefault(); this.move(0, e.shiftKey ? -1 : 1); }
    else if (e.key === 'Tab') { e.preventDefault(); this.move(e.shiftKey ? -1 : 1, 0); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); this.move(0, 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); this.move(0, -1); }
    else if (e.key === 'Escape') { this.inputs[this.sel].value = this.model.get(this.sel); this.inputs[this.sel].blur(); }
  }

  move(dc, dr) {
    const [c, r] = splitRef(this.sel);
    const nc = Math.max(0, Math.min(COLS.length - 1, c + dc)), nr = Math.max(0, Math.min(ROWS - 1, r + dr));
    this.inputs[refName(nc, nr)].focus();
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

export { COLS, ROWS };
