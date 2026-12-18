// A small spreadsheet: values, formulas (=...), cell references, ranges and Excel-style functions.
import * as F from './fin.js';
import { buildRibbon } from './ribbon.js';
import { wireContextMenu } from './sheetmenu.js';
import { wirePics, cleanPics } from './sheetpics.js';
import { wireInk, cleanInk } from './sheetink.js';
import { showFind, sortBlock } from './sheetfind.js';

// the engine knows columns A–Z and rows 1–200; the sheet on screen starts with A–H and 30 rows and can grow
const COLS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const REF_COLORS = ['#2f6fb5', '#c2473a', '#7a4fb0', '#2f7a55', '#c2742c', '#b03a7c', '#1f8a8a'];
const ROWS = 200;
const START_C = 8, START_R = 30;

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
    for (const [k, v] of Object.entries(raw || {})) if (/^[A-Z]([1-9]\d?|1\d\d|200)$/.test(k) && ((typeof v === 'string' && v.length <= 2000) || (typeof v === 'number' && Number.isFinite(v)))) this.raw[k] = v;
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

// ---------- cell formats (from the ribbon) ----------
const FMT_BOOL = ['b', 'i', 'u', 's', 'wrap', 'bt', 'bb', 'bl', 'br'];
const FMT_FONTS = ['Calibri', 'Arial', 'Times New Roman', 'Courier New', 'Georgia'];
// keeps only known keys with sensible values (saved data is untrusted)
export function cleanFmt(v) {
  const o = {};
  if (!v || typeof v !== 'object') return o;
  FMT_BOOL.forEach((k) => { if (v[k] === true || v[k] === 2) o[k] = v[k]; });
  if (['l', 'c', 'r'].includes(v.al)) o.al = v.al;
  if (['t', 'm', 'b'].includes(v.va)) o.va = v.va;
  if (['num', 'cur', 'pct', 'sci', 'txt'].includes(v.nf)) o.nf = v.nf;
  if (Number.isInteger(v.dp) && v.dp >= 0 && v.dp <= 10) o.dp = v.dp;
  if (['kr', '€', '$'].includes(v.sym)) o.sym = v.sym;
  ['fill', 'color'].forEach((k) => { if (typeof v[k] === 'string' && /^#[0-9a-f]{6}$/i.test(v[k])) o[k] = v[k]; });
  if (FMT_FONTS.includes(v.font)) o.font = v.font;
  if (typeof v.fs === 'number' && v.fs >= 8 && v.fs <= 36) o.fs = v.fs;
  return o;
}
// a number shown with a format: Number, Currency, Percentage, Scientific
export function fmtValue(v, raw, f) {
  if (f && f.nf === 'txt') return raw;
  if (!f || !f.nf || typeof v !== 'number' || !isFinite(v)) return formatCell(v, raw);
  const dp = f.dp ?? 2;
  const n = (x) => x.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
  if (f.nf === 'num') return n(v);
  if (f.nf === 'pct') return `${n(v * 100)}%`;
  if (f.nf === 'sci') return v.toExponential(dp).toUpperCase();
  if (f.nf === 'cur') { const sym = f.sym || 'kr'; return sym === 'kr' ? `${n(v)} kr` : `${v < 0 ? '-' : ''}${sym}${n(Math.abs(v))}`; }
  return formatCell(v, raw);
}
// moves references when rows or columns are inserted or deleted (axis 'row' or 'col', 0-based index, count; n < 0 deletes)
function adjustFormula(raw, axis, at, n) {
  return raw.replace(/(^|[^A-Za-z0-9_.])(\$?)([A-Za-z])(\$?)(\d{1,3})(?![A-Za-z0-9_(.])/g, (m, pre, dcol, col, drow, row, off, str) => {
    let c = col.toUpperCase().charCodeAt(0) - 65, r = +row - 1;
    const inRange = pre === ':' || str[off + m.length] === ':';
    let i = axis === 'row' ? r : c;
    if (n > 0) { if (i >= at) i += n; }
    else {
      const k = -n;
      if (i >= at + k) i -= k;
      else if (i >= at) { if (!inRange) return pre + '#REF!'; i = pre === ':' ? at - 1 : at; if (i < 0) return pre + '#REF!'; }
    }
    if (axis === 'row') r = i; else c = i;
    if (c < 0 || c >= COLS.length || r < 0 || r >= ROWS) return pre + '#REF!';
    return pre + dcol + COLS[c] + drow + (r + 1);
  });
}

// moves the references in a formula, like Excel does when you copy a cell ($ keeps a column or row fixed)
function shiftFormula(raw, dc, dr) {
  return raw.replace(/(^|[^A-Za-z0-9_.])(\$?)([A-Za-z])(\$?)(\d{1,3})(?![A-Za-z0-9_(.])/g, (m, pre, dcol, col, drow, row) => {
    const c = dcol ? col.toUpperCase().charCodeAt(0) - 65 : col.toUpperCase().charCodeAt(0) - 65 + dc;
    const r = drow ? +row : +row + dr;
    if (c < 0 || c >= COLS.length || r < 1 || r > ROWS) return pre + '#REF!';
    return pre + dcol + COLS[c] + drow + r;
  });
}

// ---------- UI ----------
export class SheetView {
  // opts.sizes = { cols: {0: px}, rows: {0: px} } and opts.onSizes(sizes): column widths and row heights, remembered by the page
  constructor(container, model, onChange, opts = {}) {
    this.el = container; this.model = model;
    const saveRaw = onChange || (() => {});
    this.saveRaw = saveRaw;
    this.onChange = (raw) => { saveRaw(raw); this.record(); };
    this.sel = 'A1'; this.inputs = {};
    this.sizes = { cols: { ...(opts.sizes?.cols || {}) }, rows: { ...(opts.sizes?.rows || {}) } };
    this.onSizes = opts.onSizes || (() => {});
    // cell formats from the ribbon: { B2: { b, i, u, al, nf, dp, sym, fill, color, bt, bb, bl, br } }
    this.fmt = {};
    Object.entries(opts.fmt || {}).forEach(([k, v]) => { if (/^[A-Z]\d{1,3}$/.test(k) && v && typeof v === 'object') this.fmt[k] = cleanFmt(v); });
    this.merges = Array.isArray(opts.fmt?._m) ? opts.fmt._m.filter((g) => g && [g.c1, g.r1, g.c2, g.r2].every((x) => Number.isInteger(x) && x >= 0) && g.c2 < COLS.length && g.r2 < ROWS && (g.c2 > g.c1 || g.r2 > g.r1)).map((g) => ({ c1: g.c1, r1: g.r1, c2: g.c2, r2: g.r2 })) : [];
    const saveFmt = opts.onFmt || (() => {});
    this.images = cleanPics(opts.fmt?._img); // pictures floating on the sheet
    this.ink = cleanInk(opts.fmt?._ink); // drawings from the Draw tab
    this.saveFmt = () => saveFmt({ ...this.fmt, _m: this.merges, _img: this.images.map((p) => ({ ...p })), _ink: this.ink.map((k) => ({ ...k, p: k.p.slice() })) });
    this.onFmt = () => { this.saveFmt(); this.record(); };
    // undo / redo: a list of snapshots of the cells, formats and merged cells
    this.hist = [this.snapshot()]; this.histAt = 0;
    this.showF = false;
    this.useRibbon = opts.ribbon !== false;
    this.build();
  }

  build() {
    this.el.innerHTML = '';
    this.el.classList.add('sheet');
    const bar = document.createElement('div');
    bar.className = 'fbar';
    bar.innerHTML = '<span class="fref">A1</span><span class="fx">fx</span>';
    if (this.useRibbon) this.el.appendChild(buildRibbon(this, FUNC_HELP));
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
    this.fbar.addEventListener('focus', () => { this.startEdit(); this.highlight(); });
    this.onUp = () => { this.dragging = false; this.selDragging = false; document.documentElement.classList.remove('sheetdrag'); };
    document.addEventListener('mouseup', this.onUp);
    this.fref = bar.querySelector('.fref');

    const wrap = document.createElement('div');
    wrap.className = 'gridwrap';
    const table = document.createElement('table');
    table.className = 'grid';
    this.table = table; this.wrap = wrap;
    // how big the sheet is on screen: at least A–H and 30 rows, more when the data or the student needs it
    let needC = 0, needR = 0;
    Object.keys(this.model.raw).forEach((ref) => { const [c, r] = splitRef(ref); needC = Math.max(needC, c + 1); needR = Math.max(needR, r + 1); });
    this.nc = Math.min(COLS.length, Math.max(START_C, this.sizes.nc || 0, needC));
    this.nr = Math.min(ROWS, Math.max(START_R, this.sizes.nr || 0, needR));
    // column widths live on <col> elements, so a drag changes one number
    this.cg = document.createElement('colgroup');
    this.colEls = [document.createElement('col')];
    this.cg.appendChild(this.colEls[0]);
    table.appendChild(this.cg);
    this.head = document.createElement('tr');
    const corner = document.createElement('th'); corner.className = 'corner'; corner.title = 'Select all';
    corner.addEventListener('mousedown', (e) => { e.preventDefault(); this.headerSelect('all'); });
    this.head.appendChild(corner);
    table.appendChild(this.head);
    this.rowEls = [];
    const nc = this.nc, nr = this.nr;
    this.nc = 0; this.nr = 0;
    this.addCols(nc, true);
    this.addRows(nr, true);
    wrap.appendChild(table);
    // Excel's moving dashed border around copied cells, and the fill handle (the small square at the corner of the selection)
    this.ants = document.createElement('div'); this.ants.className = 'ants hidden'; this.ants.setAttribute('aria-hidden', 'true');
    this.fillBox = document.createElement('div'); this.fillBox.className = 'fillbox hidden'; this.fillBox.setAttribute('aria-hidden', 'true');
    this.fillH = document.createElement('div'); this.fillH.className = 'fillh'; this.fillH.title = 'Drag to fill the next cells (formulas move along)';
    this.fillH.setAttribute('aria-hidden', 'true');
    this.fillH.addEventListener('pointerdown', (e) => this.fillStart(e));
    wrap.append(this.ants, this.fillBox, this.fillH);
    this.el.appendChild(wrap);
    wireContextMenu(this);
    wirePics(this);
    wireInk(this);
    this.wireDrop();
    this.applySizes();
    new ResizeObserver(() => this.placeOverlays()).observe(table);
    // like the status bar in Excel: sum, average and count of the selected cells
    const foot = document.createElement('div');
    foot.className = 'sheetfoot';
    const mkBtn = (fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'growbtn'; b.addEventListener('mousedown', (e) => e.preventDefault()); b.addEventListener('click', fn); return b; };
    this.growC = mkBtn(() => { this.addCols(1); this.wrap.scrollLeft = this.wrap.scrollWidth; });
    this.growR = mkBtn(() => { this.addRows(10); this.wrap.scrollTop = this.wrap.scrollHeight; });
    this.growC.title = 'Add a column on the right'; this.growR.title = 'Add 10 rows at the bottom';
    this.stat = document.createElement('div');
    this.stat.className = 'selstat';
    this.stat.setAttribute('aria-live', 'polite');
    this.importB = mkBtn(() => this.pickImport()); this.importB.textContent = '⇪ Import Excel file'; this.importB.title = 'Open an Excel (.xlsx) or CSV file in this sheet';
    this.picB = mkBtn(() => this.pickPicture()); this.picB.textContent = '+ Picture'; this.picB.title = 'Put a picture on the sheet (you can also paste or drag one in)';
    this.msg = document.createElement('span'); this.msg.className = 'sheetmsg'; this.msg.setAttribute('role', 'status');
    foot.append(this.growC, this.growR, this.importB, this.picB, this.msg, this.stat);
    this.el.appendChild(foot);
    this.updateGrowBtns();
    this.pop = document.createElement('div');
    this.pop.className = 'suggest hidden';
    // the popup lives on <body>, fixed to the window, so neither a narrow spreadsheet column
    // nor the Formulas panel can cut the one-line hint off
    this.pop.owner = this.el;
    document.querySelectorAll('body > .suggest').forEach((d) => { if (!d.owner?.isConnected) d.remove(); });
    document.body.appendChild(this.pop);
    // when anything scrolls, move it along with its cell; when the sheet is gone, remove it
    const follow = () => {
      if (!this.el.isConnected) { this.pop.remove(); window.removeEventListener('scroll', follow, true); window.removeEventListener('resize', follow); return; }
      if (!this.pop.classList.contains('hidden') && this.sugInput && document.activeElement === this.sugInput) this.suggest(this.sugInput);
    };
    window.addEventListener('scroll', follow, { capture: true, passive: true });
    window.addEventListener('resize', follow);
    this.sugIdx = 0; this.sugList = [];

    this.fbar.addEventListener('input', () => { this.point = null; this.inEdit = true; this.inputs[this.sel].value = this.fbar.value; this.suggest(this.fbar); this.highlight(); });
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
    this.clickEdit = ref; // clicked with the mouse: typing adds to what is there instead of wiping it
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
    this.placeOverlays();
  }

  clearRange() {
    if (this.keepRange || !this.range) return;
    this.range = null; this.rangeEnd = null;
    this.el.querySelectorAll('td.insel').forEach((td) => td.classList.remove('insel'));
    this.fref.textContent = this.sel;
    this.stat.textContent = '';
    this.placeOverlays();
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
    const nc = Math.max(0, Math.min(this.nc - 1, c + dc)), nr = Math.max(0, Math.min(this.nr - 1, r + dr));
    if (!this.range) this.anchor = this.sel;
    this.setRange(this.anchor, refName(nc, nr));
  }

  // ---- growing the sheet: more columns (up to Z) and more rows (up to 200) ----
  makeCell(tr, ci, r) {
    const ref = COLS[ci] + (r + 1);
    const td = document.createElement('td');
    const inp = document.createElement('input');
    inp.dataset.ref = ref; inp.spellcheck = false; inp.autocomplete = 'off';
    inp.setAttribute('aria-label', 'Cell ' + ref);
    inp.addEventListener('focus', () => { this.dirty = false; this.select(ref, true); this.highlight(); });
    inp.addEventListener('mousedown', (e) => this.cellDown(e, ref));
    inp.addEventListener('dblclick', () => { this.startEdit(); this.dirty = true; const n = inp.value.length; try { inp.setSelectionRange(n, n); } catch (_) {} }); // like Excel: double-click edits inside the cell (caret at the end, no word selected that the next key would wipe)
    inp.addEventListener('keydown', (e) => this.typeOver(e, inp), true);
    inp.addEventListener('mouseenter', (e) => { if (!(e.buttons & 1)) return; if (this.dragging) this.dragTo(ref); else if (this.selDragging) this.setRange(this.anchor, ref); });
    inp.addEventListener('input', () => { this.dirty = true; this.inEdit = true; inp.parentElement.classList.add('editing'); this.clearAnts(); this.point = null; this.fbar.value = inp.value; this.suggest(inp); this.highlight(); });
    inp.addEventListener('copy', (e) => this.copyRange(e, false));
    inp.addEventListener('cut', (e) => this.copyRange(e, true));
    inp.addEventListener('paste', (e) => this.pasteBlock(e));
    inp.addEventListener('scroll', () => { this.mirrorC.firstChild.style.transform = `translateX(${-inp.scrollLeft}px)`; });
    inp.addEventListener('blur', () => { this.point = null; this.clearHighlight(); this.hideSuggest(); this.commit(ref); });
    inp.addEventListener('keydown', (e) => this.key(e, ci, r));
    const h = this.sizes.rows[r];
    if (h) inp.style.height = `${h - 1}px`;
    td.appendChild(inp); tr.appendChild(td);
    this.inputs[ref] = inp;
  }

  addCols(n, quiet) {
    const to = Math.min(COLS.length, this.nc + n);
    for (let ci = this.nc; ci < to; ci++) {
      const col = document.createElement('col'); this.colEls.push(col); this.cg.appendChild(col);
      const th = document.createElement('th'); th.textContent = COLS[ci]; th.className = 'colhead'; th.dataset.c = ci;
      const rs = document.createElement('span'); rs.className = 'colrs'; rs.title = 'Drag to change the width. Double-click to fit the contents.';
      th.appendChild(rs);
      th.addEventListener('mousedown', (e) => { if (e.target === rs) return; e.preventDefault(); this.headerSelect('col', ci, e.shiftKey); });
      th.addEventListener('mouseenter', (e) => { if ((e.buttons & 1) && this.hdrDrag?.kind === 'col') this.headerSelect('col', ci, true); });
      rs.addEventListener('pointerdown', (e) => this.resizeStart(e, 'col', ci));
      rs.addEventListener('dblclick', () => this.autoFit('col', ci));
      this.head.appendChild(th);
      this.rowEls.forEach((tr, r) => this.makeCell(tr, ci, r));
      if (this.baseW) this.baseW[ci] = 96;
    }
    const added = to - this.nc;
    this.nc = to;
    if (!quiet && added) { this.sizes.nc = this.nc; this.afterGrow(); }
    return added;
  }

  addRows(n, quiet) {
    const to = Math.min(ROWS, this.nr + n);
    for (let r = this.nr; r < to; r++) {
      const tr = document.createElement('tr');
      this.rowEls.push(tr);
      const th = document.createElement('th'); th.textContent = r + 1; th.className = 'rowhead'; th.dataset.r = r;
      const rrs = document.createElement('span'); rrs.className = 'rowrs'; rrs.title = 'Drag to change the height. Double-click to reset.';
      th.appendChild(rrs);
      th.addEventListener('mousedown', (e) => { if (e.target === rrs) return; e.preventDefault(); this.headerSelect('row', r, e.shiftKey); });
      th.addEventListener('mouseenter', (e) => { if ((e.buttons & 1) && this.hdrDrag?.kind === 'row') this.headerSelect('row', r, true); });
      rrs.addEventListener('pointerdown', (e) => this.resizeStart(e, 'row', r));
      rrs.addEventListener('dblclick', () => this.autoFit('row', r));
      tr.appendChild(th);
      for (let ci = 0; ci < this.nc; ci++) this.makeCell(tr, ci, r);
      if (this.sizes.rows[r]) tr.style.height = `${this.sizes.rows[r]}px`;
      this.table.appendChild(tr);
    }
    const added = to - this.nr;
    this.nr = to;
    if (!quiet && added) { this.sizes.nr = this.nr; this.afterGrow(); }
    return added;
  }

  afterGrow() {
    this.refresh(); this.applySizes(); this.updateGrowBtns(); this.onSizes(this.sizes);
  }

  // makes sure the sheet on screen reaches column c and row r (0-based), e.g. before a paste or a fill
  ensure(c, r) {
    if (c >= this.nc) this.addCols(c + 1 - this.nc);
    if (r >= this.nr) this.addRows(r + 1 - this.nr);
  }

  updateGrowBtns() {
    if (!this.growC) return;
    this.growC.disabled = this.nc >= COLS.length;
    this.growR.disabled = this.nr >= ROWS;
    this.growC.textContent = this.nc >= COLS.length ? 'Columns: A–Z (max)' : `+ Column ${COLS[this.nc]}`;
    this.growR.textContent = this.nr >= ROWS ? `Rows: ${ROWS} (max)` : '+ 10 rows';
  }

  // ---- Excel habits ----
  // typing in a cell you reached with the keyboard replaces what was there, like Excel;
  // a cell you clicked on keeps its text and you type at the end (so going back to fix an answer never wipes it)
  typeOver(e, inp) {
    if (this.clickEdit === inp.dataset.ref && !this.range) {
      // clicked cell: the first letter or Backspace opens the formula, so you add to it or remove one letter (never wipes it)
      if (!this.inEdit && !this.dirty && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key.length === 1 || e.key === 'Backspace')) this.startEdit();
      return;
    }
    if (this.dirty || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || this.point) return;
    this.clearRange();
    inp.select();
  }

  headerSelect(kind, i, extend) {
    const last = { c: this.nc - 1, r: this.nr - 1 };
    let a, b;
    if (kind === 'all') { a = 'A1'; b = refName(last.c, last.r); }
    else if (kind === 'col') {
      const from = extend && this.hdrDrag?.kind === 'col' ? this.hdrDrag.i : i;
      if (!extend || this.hdrDrag?.kind !== 'col') this.hdrDrag = { kind, i };
      a = refName(Math.min(from, i), 0); b = refName(Math.max(from, i), last.r);
    } else {
      const from = extend && this.hdrDrag?.kind === 'row' ? this.hdrDrag.i : i;
      if (!extend || this.hdrDrag?.kind !== 'row') this.hdrDrag = { kind, i };
      a = refName(0, Math.min(from, i)); b = refName(last.c, Math.max(from, i));
    }
    const first = this.inputs[a];
    if (document.activeElement !== first) { this.keepRange = true; first.focus(); this.keepRange = false; }
    this.setRange(a, b);
  }

  // where a block of cells is inside the scrolling grid, in px
  boxOf(g) {
    const t1 = this.inputs[refName(g.c1, g.r1)].parentElement, t2 = this.inputs[refName(g.c2, g.r2)].parentElement;
    return { left: t1.offsetLeft, top: t1.offsetTop, width: t2.offsetLeft + t2.offsetWidth - t1.offsetLeft, height: t2.offsetTop + t2.offsetHeight - t1.offsetTop };
  }
  setBox(el, g) { const b = this.boxOf(g); Object.assign(el.style, { left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` }); }
  placeOverlays() {
    if (!this.wrap) return;
    if (this.clip && !this.ants.classList.contains('hidden')) this.setBox(this.ants, this.clip.g);
    const [c, r] = splitRef(this.sel);
    const g = this.range || { c1: c, r1: r, c2: c, r2: r };
    const b = this.boxOf(g);
    this.fillH.style.left = `${b.left + b.width - 4}px`; this.fillH.style.top = `${b.top + b.height - 4}px`;
    this.placePics?.();
  }
  showAnts(g) { this.ants.classList.remove('hidden'); this.setBox(this.ants, g); }
  clearAnts() { if (this.ants && !this.ants.classList.contains('hidden')) { this.ants.classList.add('hidden'); if (this.clip) this.clip.live = false; } }

  // column widths and row heights
  applySizes() {
    const custom = Object.keys(this.sizes.cols).length > 0;
    const def = (ci) => (ci === 0 ? 170 : null);
    this.colEls.forEach((col, i) => {
      if (i === 0) { col.style.width = '38px'; return; }
      const w = this.sizes.cols[i - 1] ?? (custom ? this.defaultColW(i - 1) : def(i - 1));
      col.style.width = w ? `${w}px` : '';
    });
    if (custom) {
      let total = 38; for (let ci = 0; ci < this.nc; ci++) total += this.sizes.cols[ci] ?? this.defaultColW(ci);
      this.table.style.width = `${total}px`; this.table.style.minWidth = '0';
    } else { this.table.style.width = ''; this.table.style.minWidth = ''; }
    this.rowEls.forEach((tr, r) => {
      const h = this.sizes.rows[r];
      tr.style.height = h ? `${h}px` : '';
      tr.querySelectorAll('input').forEach((i) => { i.style.height = h ? `${h - 1}px` : ''; });
    });
    this.placeOverlays();
  }
  defaultColW(ci) { return this.baseW?.[ci] ?? (ci === 0 ? 170 : 96); }
  // the widths the columns have right now, before the first one gets a custom size
  freezeWidths() {
    if (this.baseW) return;
    this.baseW = []; for (let ci = 0; ci < this.nc; ci++) this.baseW.push(this.table.rows[0].cells[ci + 1].offsetWidth);
  }
  resizeStart(e, kind, i) {
    e.preventDefault(); e.stopPropagation();
    const h = e.target; h.setPointerCapture(e.pointerId);
    document.documentElement.classList.add(kind === 'col' ? 'colresize' : 'rowresize');
    if (kind === 'col') this.freezeWidths();
    const x0 = e.clientX, y0 = e.clientY;
    const w0 = kind === 'col' ? (this.sizes.cols[i] ?? this.table.rows[0].cells[i + 1].offsetWidth) : (this.sizes.rows[i] ?? this.rowEls[i].offsetHeight);
    const move = (ev) => {
      if (kind === 'col') this.sizes.cols[i] = Math.round(Math.max(28, Math.min(900, w0 + ev.clientX - x0)));
      else this.sizes.rows[i] = Math.round(Math.max(18, Math.min(300, w0 + ev.clientY - y0)));
      this.applySizes();
    };
    const up = () => {
      h.removeEventListener('pointermove', move);
      document.documentElement.classList.remove('colresize', 'rowresize');
      this.onSizes(this.sizes);
    };
    h.addEventListener('pointermove', move);
    h.addEventListener('pointerup', up, { once: true });
    h.addEventListener('pointercancel', up, { once: true });
  }
  autoFit(kind, i) {
    if (kind === 'row') { delete this.sizes.rows[i]; this.applySizes(); this.onSizes(this.sizes); return; }
    this.freezeWidths();
    const ctx = (this.measure ||= document.createElement('canvas').getContext('2d'));
    ctx.font = getComputedStyle(this.inputs.A1).font || '13.5px sans-serif';
    let w = ctx.measureText(COLS[i]).width;
    for (let r = 0; r < this.nr; r++) {
      const inp = this.inputs[refName(i, r)];
      if (inp.value) w = Math.max(w, ctx.measureText(inp.value).width);
    }
    this.sizes.cols[i] = Math.round(Math.max(40, Math.min(900, w + 22)));
    this.applySizes(); this.onSizes(this.sizes);
  }

  // fill handle: drag the little square down or right to copy the cells along, like Excel
  fillStart(e) {
    e.preventDefault(); e.stopPropagation();
    this.fillH.setPointerCapture(e.pointerId);
    document.documentElement.classList.add('filldrag');
    const [c, r] = splitRef(this.sel);
    const src = this.range ? { ...this.range } : { c1: c, r1: r, c2: c, r2: r };
    let target = { ...src };
    const move = (ev) => {
      const el = document.elementsFromPoint(ev.clientX, ev.clientY).find((x) => x.dataset && x.dataset.ref && this.inputs[x.dataset.ref] === x);
      if (!el) return;
      const [tc, tr] = splitRef(el.dataset.ref);
      const down = Math.max(0, tr - src.r2), up = Math.max(0, src.r1 - tr), right = Math.max(0, tc - src.c2), left = Math.max(0, src.c1 - tc);
      target = { ...src };
      // like Excel, fill in one direction: the one you dragged furthest
      const best = Math.max(down, up, right, left);
      if (best === 0) target = { ...src };
      else if (best === down) target.r2 = tr; else if (best === up) target.r1 = tr; else if (best === right) target.c2 = tc; else target.c1 = tc;
      this.fillBox.classList.remove('hidden'); this.setBox(this.fillBox, target);
    };
    const up = () => {
      this.fillH.removeEventListener('pointermove', move);
      document.documentElement.classList.remove('filldrag');
      this.fillBox.classList.add('hidden');
      this.fill(src, target);
    };
    this.fillH.addEventListener('pointermove', move);
    this.fillH.addEventListener('pointerup', up, { once: true });
    this.fillH.addEventListener('pointercancel', up, { once: true });
  }
  fill(src, t) {
    if (t.c1 === src.c1 && t.c2 === src.c2 && t.r1 === src.r1 && t.r2 === src.r2) return;
    if (this.activeInput() === this.inputs[this.sel]) this.commit(this.sel);
    const h = src.r2 - src.r1 + 1, w = src.c2 - src.c1 + 1;
    const mod = (a, n) => ((a % n) + n) % n;
    for (let r = t.r1; r <= t.r2; r++) for (let c = t.c1; c <= t.c2; c++) {
      if (r >= src.r1 && r <= src.r2 && c >= src.c1 && c <= src.c2) continue;
      const sr = src.r1 + mod(r - src.r1, h), sc = src.c1 + mod(c - src.c1, w);
      const raw = this.model.get(refName(sc, sr));
      this.model.set(refName(c, r), raw.startsWith('=') ? shiftFormula(raw, c - sc, r - sr) : raw);
      const f = this.fmt[refName(sc, sr)];
      if (f) this.fmt[refName(c, r)] = { ...f }; else delete this.fmt[refName(c, r)];
    }
    this.onChange(this.model.raw); this.onFmt(this.fmt);
    this.refresh();
    this.setRange(refName(t.c1, t.r1), refName(t.c2, t.r2));
    this.inEdit = false; this.fbar.value = this.model.get(this.sel); this.inputs[this.sel].value = this.shown(this.sel);
  }

  clearBlock() {
    let changed = false;
    (this.range ? this.rangeRefs() : [this.sel]).forEach((ref) => { if (this.model.get(ref)) { this.model.set(ref, ''); changed = true; } });
    this.inEdit = false; this.dirty = false; this.inputs[this.sel].value = ''; this.fbar.value = '';
    if (changed) this.onChange(this.model.raw);
    this.refresh(); this.showStats();
  }

  // copy a block: plain text with tabs (pastes into Excel or Google Sheets); inside this sheet formulas move along like in Excel
  copyRange(e, cut) {
    if (this.dirty) return; // typing inside a cell: normal text copy
    e.preventDefault();
    e.clipboardData.setData('text/plain', this.copySel(cut));
  }

  // targets: the selected block, or the active cell
  targetBox() { const [c, r] = splitRef(this.sel); return this.range ? { ...this.range } : { c1: c, r1: r, c2: c, r2: r }; }
  targetRefs() { const g = this.targetBox(), out = []; for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) out.push(refName(c, r)); return out; }

  copySel(cut) {
    const [sc, sr] = splitRef(this.sel);
    const g = this.range ? { ...this.range } : { c1: sc, r1: sr, c2: sc, r2: sr }, rows = [];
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
    const refs = [];
    for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) refs.push(refName(c, r));
    // like Excel: cut cells stay until you paste, then they move
    this.clip = { text, c: g.c1, r: g.r1, g, cut, live: true, raw: refs.map((ref) => [ref, this.model.get(ref), this.fmt[ref] ? { ...this.fmt[ref] } : null]) };
    this.showAnts(g);
    return text;
  }

  pasteBlock(e) {
    const img = [...(e.clipboardData?.files || [])].find((f) => /^image\//.test(f.type));
    if (img && !this.dirty) { e.preventDefault(); this.insertPicture(img); return; }
    const text = (e.clipboardData && e.clipboardData.getData('text/plain')) || '';
    const own = this.clip && this.clip.text === text && (this.clip.live || !this.clip.cut);
    const multi = /[\t\n]/.test(text.replace(/\r?\n$/, ''));
    if (!own && !multi) { if (this.range) this.clearRange(); return; } // one value: normal paste into the cell
    e.preventDefault();
    this.pasteText(text);
  }

  // paste from the ribbon button (or the keyboard): cells copied here keep their formulas and formats
  pasteText(text) {
    const own = this.clip && this.clip.text === text && (this.clip.live || !this.clip.cut);
    const [c0, r0] = this.range ? [this.range.c1, this.range.r1] : splitRef(this.sel);
    let w = 0, h = 0;
    if (own) {
      const dc = c0 - this.clip.c, dr = r0 - this.clip.r, cut = this.clip.cut;
      const placed = new Set();
      if (cut) this.clip.raw.forEach(([ref]) => { this.model.set(ref, ''); delete this.fmt[ref]; }); // a cut moves the cells
      this.clip.raw.forEach(([ref, raw, f]) => {
        const [c, r] = splitRef(ref), nc = c + dc, nr = r + dr;
        if (nc >= COLS.length || nr >= ROWS) return;
        // copied formulas move their references along; moved (cut) formulas keep them, like in Excel
        this.model.set(refName(nc, nr), raw.startsWith('=') && !cut ? shiftFormula(raw, dc, dr) : raw);
        placed.add(refName(nc, nr));
        if (f) this.fmt[refName(nc, nr)] = { ...f }; else delete this.fmt[refName(nc, nr)];
        w = Math.max(w, nc - c0); h = Math.max(h, nr - r0);
      });
      if (cut) { this.clip = null; this.clearAnts(); }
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
    this.ensure(Math.min(COLS.length - 1, c0 + w), Math.min(ROWS - 1, r0 + h)); // a big paste makes the sheet bigger, like Excel
    this.onChange(this.model.raw);
    if (own) this.onFmt(this.fmt);
    this.inEdit = false; this.fbar.value = this.model.get(this.sel); this.inputs[this.sel].value = this.shown(this.sel);
    this.dirty = false;
    this.refresh();
    this.setRange(refName(c0, r0), refName(Math.min(this.nc - 1, c0 + w), Math.min(this.nr - 1, r0 + h)));
    // the pasted cells glow softly once, so it is easy to see where the copy landed
    for (let r = r0; r <= Math.min(this.nr - 1, r0 + h); r++) for (let c = c0; c <= Math.min(this.nc - 1, c0 + w); c++) {
      const td = this.inputs[refName(c, r)]?.parentElement; if (!td) continue;
      td.classList.remove('pasted'); void td.offsetWidth; td.classList.add('pasted'); setTimeout(() => td.classList.remove('pasted'), 800);
    }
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
    const re = /(^|[^A-Za-z0-9_.])(\$?[A-Za-z]\$?\d{1,3}(?::\$?[A-Za-z]\$?\d{1,3})?)(?![A-Za-z0-9_(.])/g;
    const colors = {}; let n = 0, html = '', last = 0, m;
    const escH = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    while ((m = re.exec(text))) {
      const refText = m[2], at = m.index + m[1].length;
      const k = refText.replace(/\$/g, '').toUpperCase();
      const [a, b] = k.split(':');
      const [c1, r1] = splitRef(a), [c2, r2] = splitRef(b || a);
      if (Math.max(r1, r2) >= this.nr || Math.max(c1, c2) >= this.nc) continue;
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
      // the coloured copy must use the same font, size and spacing as the real text, or the caret looks out of place
      const cs = getComputedStyle(el);
      Object.assign(mir.style, { font: cs.font, letterSpacing: cs.letterSpacing, paddingLeft: cs.paddingLeft, paddingRight: cs.paddingRight, textAlign: 'left',
        paddingTop: '0', paddingBottom: '0', boxSizing: 'border-box', display: 'flex', alignItems: 'center', left: `${el.offsetLeft + parseFloat(cs.borderLeftWidth || 0)}px`, top: `${el.offsetTop}px`, width: `${el.clientWidth}px`, height: `${el.offsetHeight}px`, right: 'auto', bottom: 'auto' });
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
    this.sel = ref; this.editing = ref; this.inEdit = false;
    if (!this.range) this.anchor = ref;
    const inp = this.inputs[ref];
    this.fbar.value = this.model.get(ref);
    inp.value = this.shown(ref); // like Excel: the cell keeps showing the result, the formula is in the bar on top
    if (!this.range) this.fref.textContent = ref;
    Object.values(this.inputs).forEach((i) => i.parentElement.classList.remove('sel', 'editing'));
    inp.parentElement.classList.add('sel');
    this.placeOverlays();
    this.onSelect?.();
    if (focusCell) requestAnimationFrame(() => { const n = inp.value.length; try { inp.setSelectionRange(n, n); } catch (_) {} }); // caret to the end, also after fast typing
  }

  // what a cell shows when it is not being edited: the result (or the formula when "Show formulas" is on)
  shown(ref) {
    const raw = this.model.get(ref);
    if (this.showF) return raw;
    let v; try { v = this.model.value(ref); } catch (e) { v = { error: e.code || '#ERROR!' }; }
    return fmtValue(v, raw, this.fmt[ref]);
  }
  // start editing the selected cell, like F2 or a double-click in Excel: the cell now shows the formula
  startEdit() {
    if (this.inEdit) return;
    this.inEdit = true;
    const inp = this.inputs[this.sel], raw = this.model.get(this.sel);
    inp.parentElement.classList.add('editing');
    if (inp.value !== raw) inp.value = raw;
    const cv = inp.parentElement.querySelector(':scope > .cv'); if (cv) cv.textContent = raw;
    const n = raw.length; try { inp.setSelectionRange(n, n); } catch (_) {}
  }
  // Esc: forget what was typed and show the result again
  cancelEdit() {
    this.inEdit = false; this.dirty = false; this.point = null;
    this.hideSuggest(); this.clearHighlight();
    this.fbar.value = this.model.get(this.sel);
    this.refresh();
  }

  commit(ref, keepDisplay) {
    const inp = this.inputs[ref];
    const before = this.model.get(ref);
    if (ref === this.sel && !this.inEdit && !this.dirty) { if (this.range) this.showStats(); this.refresh(); return; } // only selected, not edited: nothing to save
    if (ref === this.sel) this.inEdit = false;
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
      // all the arguments on one line, like Excel; the one being typed now is bold and coloured
      const args = FUNC_HELP[ctx.fn][0].split(', ');
      let cur = Math.min(ctx.arg, args.length - 1);
      if (args[cur] === '...') cur--; // past the listed ones in NPV/SUM etc.: keep marking the repeating one
      const shown = args.map((a, i) => (i === cur ? `<b class="argnow">${a}</b>` : `<span class="arg">${a}</span>`)).join('<span class="argsep">, </span>');
      html = `<div class="sighint"><div class="sigline">${ctx.fn}(${shown})</div><span class="sigdesc">${FUNC_HELP[ctx.fn][1]}</span></div>`;
    }
    this.pop.innerHTML = html;
    this.pop.classList.remove('hidden');
    const r = inp.getBoundingClientRect();
    // the argument hint sits above the cell and lets clicks through, so cells below stay clickable
    const hintOnly = !this.sugList.length;
    this.pop.classList.toggle('passive', hintOnly);
    this.pop.classList.toggle('sigonly', hintOnly);
    // the popup is fixed to the window, so a narrow spreadsheet column never cuts the one-line hint off
    const vw = document.documentElement.clientWidth;
    this.pop.style.left = Math.max(4, Math.min(r.left, vw - this.pop.offsetWidth - 4)) + 'px';
    this.pop.style.top = (hintOnly ? r.top - this.pop.offsetHeight - 4 : r.bottom + 2) + 'px';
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
    if (this.shortcut(e)) return;
    if (e.key === 'F2') { this.startEdit(); this.dirty = true; return; } // like Excel: F2 lets the arrows move inside the text
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (mod && !e.altKey && (k === 'b' || k === 'i' || k === 'u')) { e.preventDefault(); this.toggleFmt(k); this.onSelect?.(); return; }
    if (mod && (e.key === '`' || e.code === 'Backquote')) { e.preventDefault(); this.toggleShowFormulas(); this.onSelect?.(); return; }
    if (e.altKey && (e.key === '=' || e.code === 'Equal') && !mod) { e.preventDefault(); this.autoSum('SUM'); return; }
    if (e.key === 'Escape') { this.clearRange(); this.clearAnts(); }
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    // while you are typing in a cell, left and right move the cursor in the text; otherwise they move between cells
    if (arrows[e.key] && e.shiftKey && (!this.dirty || e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); this.extend(...arrows[e.key]); return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && !this.dirty && !this.inEdit && !(e.key === 'Backspace' && this.clickEdit === this.sel && !this.range)) { e.preventDefault(); this.clearAnts(); this.clearBlock(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a' && !this.dirty) { e.preventDefault(); this.setRange('A1', refName(this.nc - 1, this.nr - 1)); return; }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.shiftKey && !this.dirty && !this.inEdit) { e.preventDefault(); this.move(arrows[e.key][0], 0); return; }
    if (e.key === 'Enter') { e.preventDefault(); this.move(0, e.shiftKey ? -1 : 1); }
    else if (e.key === 'Tab') { e.preventDefault(); this.move(e.shiftKey ? -1 : 1, 0); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); this.move(0, 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); this.move(0, -1); }
    else if (e.key === 'Escape') this.cancelEdit();
  }

  // Excel keyboard shortcuts; returns true when the key was used
  shortcut(e) {
    const mod = e.ctrlKey || e.metaKey, k = e.key, kl = k.toLowerCase(), inp = this.inputs[this.sel], typing = this.dirty;
    const stop = () => { e.preventDefault(); e.stopPropagation(); return true; };
    if (e.key === 'F4' && inp.value.startsWith('=')) { stop(); this.dirty = true; this.cycleAbs(inp); return true; }
    if ((e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) && !typing) { stop(); this.openMenu?.(null); return true; }
    if (mod && e.key === 'Enter') { stop(); this.commit(this.sel); this.refocus(); return true; }
    if (!e.altKey && !e.shiftKey && ((mod && (kl === 'f' || kl === 'h' || kl === 'g')) || (!mod && k === 'F5'))) { stop(); if (typing) this.commit(this.sel); this.showFind(kl === 'h' ? 'replace' : kl === 'f' ? 'find' : 'goto'); return true; }
    if (!mod) {
      if (typing || e.altKey) return false;
      if (e.shiftKey && k === ' ') { stop(); this.selectRows(); return true; }
      if (k === 'Home' && !e.shiftKey) { stop(); this.goTo(refName(0, splitRef(this.sel)[1])); return true; }
      if (k === 'PageDown' || k === 'PageUp') { stop(); const [cc, rr] = splitRef(this.sel); this.goTo(refName(cc, Math.max(0, Math.min(this.nr - 1, rr + (k === 'PageDown' ? 20 : -20))))); return true; }
      return false;
    }
    if (e.altKey) return false;
    // these work even while typing, like in Excel
    if (!typing && (kl === 'z' && !e.shiftKey)) { stop(); this.undo(); return true; }
    if (!typing && (kl === 'y' || (kl === 'z' && e.shiftKey))) { stop(); this.redo(); return true; }
    if (typing) return false;
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (arrows[k]) {
      stop();
      if (e.shiftKey) { if (!this.range) this.anchor = this.sel; const to = this.edgeFrom(this.rangeEnd || this.sel, ...arrows[k]); this.setRange(this.anchor, to); }
      else this.goTo(this.edgeFrom(this.sel, ...arrows[k]));
      return true;
    }
    if (k === 'Home') { stop(); this.goTo('A1'); return true; }
    if (k === 'End') { stop(); this.goTo(this.lastUsed()); return true; }
    if (k === ' ') { stop(); this.selectCols(); return true; }
    if (k === '+' || e.code === 'NumpadAdd' || (e.shiftKey && e.code === 'Equal' && k !== '=')) { stop(); this.insertKey(false); return true; }
    if (k === '-' || e.code === 'NumpadSubtract') { stop(); this.insertKey(true); return true; }
    if (kl === 'd' && !e.shiftKey) { stop(); this.fillDir('down'); return true; }
    if (kl === 'r' && !e.shiftKey) { stop(); this.fillDir('right'); return true; }
    if (k === '1' && !e.shiftKey) { stop(); this.showRibbon?.(); return true; }
    if (k === '5' && !e.shiftKey) { stop(); this.toggleFmt('s'); return true; }
    if (e.shiftKey) {
      if (k === '$' || k === '¤' || e.code === 'Digit4') { stop(); this.setFmt({ nf: 'cur', sym: 'kr', dp: 2 }); return true; }
      if (k === '%' || e.code === 'Digit5') { stop(); this.setFmt({ nf: 'pct', dp: 0 }); return true; }
      if (k === '!' || e.code === 'Digit1') { stop(); this.setFmt({ nf: 'num', dp: 2 }); return true; }
      if (k === '~') { stop(); this.setFmt({ nf: null, dp: null, sym: null }); return true; }
      if (k === '^') { stop(); this.setFmt({ nf: 'sci', dp: 2 }); return true; }
      if (k === '&' || e.code === 'Digit7') { stop(); this.setBorders('out'); return true; }
      if (k === '_') { stop(); this.setBorders('none'); return true; }
    }
    return false;
  }

  move(dc, dr) {
    this.clearRange(); this.clickEdit = null;
    let [c, r] = splitRef(this.sel);
    // merged cells count as one cell: step out of the whole block, and land on a block's top-left cell
    const here = this.mergeAt(this.sel);
    if (here) { c = dc > 0 ? here.c2 : dc < 0 ? here.c1 : c; r = dr > 0 ? here.r2 : dr < 0 ? here.r1 : r; }
    let nc = Math.max(0, Math.min(this.nc - 1, c + dc)), nr = Math.max(0, Math.min(this.nr - 1, r + dr));
    const there = this.mergeAt(refName(nc, nr));
    if (there) { nc = there.c1; nr = there.r1; }
    const to = this.inputs[refName(nc, nr)];
    if (to === document.activeElement) this.commit(this.sel); // at the edge of the grid: keep the cell, but still save it
    else to.focus();
  }

  refresh() {
    for (const ref in this.inputs) {
      const inp = this.inputs[ref];
      inp.parentElement.classList.toggle('editing', ref === this.editing && !!this.inEdit);
      if (ref === this.editing && this.inEdit) continue;
      let v;
      try { v = this.model.value(ref); } catch (e) { v = { error: e.code || '#ERROR!' }; }
      const raw = this.model.get(ref), f = this.fmt[ref];
      inp.value = this.showF ? raw : fmtValue(v, raw, f);
      const td = inp.parentElement;
      if (td.firstElementChild?.classList?.contains('cv')) td.firstElementChild.textContent = inp.value;
      td.classList.toggle('num', typeof v === 'number');
      td.classList.toggle('formula', this.model.get(ref).startsWith('='));
      td.classList.toggle('error', !!(v && v.error));
    }
    this.paintAll();
  }

  // ---------- formats on screen ----------
  paint(ref) {
    const inp = this.inputs[ref]; if (!inp) return;
    const td = inp.parentElement, f = this.fmt[ref] || {};
    td.classList.toggle('fb', !!f.b); td.classList.toggle('fi', !!f.i); td.classList.toggle('fu', !!f.u); td.classList.toggle('fs', !!f.s);
    td.classList.toggle('al-l', f.al === 'l'); td.classList.toggle('al-c', f.al === 'c'); td.classList.toggle('al-r', f.al === 'r');
    td.style.verticalAlign = f.va === 't' ? 'top' : f.va === 'b' ? 'bottom' : f.va === 'm' ? 'middle' : '';
    td.classList.toggle('va', !!f.va); td.classList.toggle('va-t', f.va === 't'); td.classList.toggle('va-m', f.va === 'm'); td.classList.toggle('va-b', f.va === 'b');
    td.style.background = f.fill || '';
    inp.style.color = f.color || '';
    inp.style.fontFamily = f.font ? `"${f.font}", sans-serif` : '';
    inp.style.fontSize = f.fs ? `${f.fs}pt` : '';
    const line = (k) => (f[k] === 2 ? '2.5px solid var(--ink)' : f[k] ? '1.5px solid var(--ink)' : '');
    ['bt', 'bb', 'bl', 'br'].forEach((k) => { const v = line(k); if (v) td.style.setProperty(`--${k}`, v); else td.style.removeProperty(`--${k}`); });
    td.classList.toggle('bd', !!(f.bt || f.bb || f.bl || f.br));
    // wrapped text: the text is shown in a span that can break lines; the input sits on top for editing
    let cv = td.querySelector(':scope > .cv');
    if (f.wrap) {
      if (!cv) { cv = document.createElement('span'); cv.className = 'cv'; td.insertBefore(cv, inp); }
      cv.textContent = inp.value; cv.style.color = f.color || ''; cv.style.fontFamily = inp.style.fontFamily; cv.style.fontSize = inp.style.fontSize;
      td.classList.add('wrap');
    } else if (cv) { cv.remove(); td.classList.remove('wrap'); }
  }
  paintAll() {
    for (const ref in this.inputs) this.paint(ref);
    // merged cells: the top-left cell spans the block, the others are hidden
    for (const ref in this.inputs) { const td = this.inputs[ref].parentElement; if (td.colSpan !== 1 || td.rowSpan !== 1 || td.classList.contains('mhide')) { td.colSpan = 1; td.rowSpan = 1; td.classList.remove('mhide', 'merged'); } }
    this.merges.forEach((g) => {
      if (g.c2 >= this.nc || g.r2 >= this.nr) return;
      for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) this.inputs[refName(c, r)].parentElement.classList.add('mhide');
      const td = this.inputs[refName(g.c1, g.r1)].parentElement;
      td.classList.remove('mhide'); td.classList.add('merged'); td.colSpan = g.c2 - g.c1 + 1; td.rowSpan = g.r2 - g.r1 + 1;
    });
    this.placeOverlays?.();
  }
  mergeAt(ref) { const [c, r] = splitRef(ref); return this.merges.find((g) => c >= g.c1 && c <= g.c2 && r >= g.r1 && r <= g.r2) || null; }
  curFmt() { const m = this.mergeAt(this.sel); return this.fmt[m ? refName(m.c1, m.r1) : this.sel] || {}; }
  refocus() { const i = this.inputs[this.sel]; if (i && document.activeElement !== i) { this.keepRange = true; i.focus(); this.keepRange = false; } }

  // applies a change to every selected cell; a key set to null is removed
  setFmt(patch) {
    if (this.activeInput() === this.inputs[this.sel] && this.dirty) this.commit(this.sel);
    this.targetRefs().forEach((ref) => {
      const f = { ...(this.fmt[ref] || {}) };
      Object.entries(patch).forEach(([k, v]) => { if (v === null || v === undefined || v === false) delete f[k]; else f[k] = v; });
      const c = cleanFmt(f);
      if (Object.keys(c).length) this.fmt[ref] = c; else delete this.fmt[ref];
    });
    this.onFmt(); this.refresh(); this.refocus(); this.onSelect?.();
  }
  toggleFmt(k, v) {
    const cur = this.curFmt()[k];
    if (v === undefined) this.setFmt({ [k]: cur ? null : true });
    else this.setFmt({ [k]: cur === v ? null : v });
  }
  stepDecimals(d) {
    const f = this.curFmt();
    let nf = f.nf, dp = f.dp;
    if (!nf || dp === undefined) {
      const shown = this.inputs[this.sel].parentElement.querySelector('.cv')?.textContent ?? (() => { let v; try { v = this.model.value(this.sel); } catch (_) { v = ''; } return fmtValue(v, this.model.get(this.sel), f); })();
      const m = String(shown).match(/\.(\d+)/); dp = m ? m[1].length : 0;
      if (!nf) nf = /%\s*$/.test(String(shown)) ? 'pct' : 'num';
    }
    this.setFmt({ nf, dp: Math.max(0, Math.min(10, dp + d)) });
  }
  setBorders(mode) {
    const g = this.targetBox();
    const set = (ref, patch) => { const f = { ...(this.fmt[ref] || {}), ...patch }; Object.keys(f).forEach((k) => { if (f[k] === null) delete f[k]; }); const c = cleanFmt(f); if (Object.keys(c).length) this.fmt[ref] = c; else delete this.fmt[ref]; };
    for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) {
      const ref = refName(c, r), top = r === g.r1, bot = r === g.r2, lef = c === g.c1, rig = c === g.c2;
      if (mode === 'none') set(ref, { bt: null, bb: null, bl: null, br: null });
      else if (mode === 'all') set(ref, { bt: true, bb: true, bl: true, br: true });
      else if (mode === 'out' || mode === 'thick') { const w = mode === 'thick' ? 2 : true; set(ref, { ...(top ? { bt: w } : {}), ...(bot ? { bb: w } : {}), ...(lef ? { bl: w } : {}), ...(rig ? { br: w } : {}) }); }
      else if (mode === 'bottom' && bot) set(ref, { bb: true });
      else if (mode === 'dbl' && bot) set(ref, { bb: 2 });
      else if (mode === 'top' && top) set(ref, { bt: true });
      else if (mode === 'left' && lef) set(ref, { bl: true });
      else if (mode === 'right' && rig) set(ref, { br: true });
    }
    this.onFmt(); this.refresh(); this.refocus();
  }
  mergeCells(mode) {
    const g = this.targetBox();
    const overlap = (a) => !(a.c2 < g.c1 || a.c1 > g.c2 || a.r2 < g.r1 || a.r1 > g.r2);
    this.merges = this.merges.filter((a) => !overlap(a));
    if (mode !== 'un') {
      const blocks = mode === 'across' ? Array.from({ length: g.r2 - g.r1 + 1 }, (_, i) => ({ c1: g.c1, c2: g.c2, r1: g.r1 + i, r2: g.r1 + i })) : [g];
      const lost = [];
      blocks.forEach((b) => { for (let r = b.r1; r <= b.r2; r++) for (let c = b.c1; c <= b.c2; c++) if ((r !== b.r1 || c !== b.c1) && this.model.get(refName(c, r))) lost.push(refName(c, r)); });
      if (lost.length && !window.confirm('Merging keeps only the value in the upper-left cell. The other values are deleted. Merge anyway?')) { this.paintAll(); return; }
      lost.forEach((ref) => this.model.set(ref, ''));
      if (lost.length) this.onChange(this.model.raw);
      blocks.forEach((b) => { if (b.c2 > b.c1 || b.r2 > b.r1) this.merges.push(b); });
      if (mode === 'center') blocks.forEach((b) => { const k = refName(b.c1, b.r1); this.fmt[k] = cleanFmt({ ...(this.fmt[k] || {}), al: 'c' }); });
    }
    this.onFmt();
    this.clearRange();
    this.refresh();
    const tl = refName(g.c1, g.r1);
    this.keepRange = true; this.inputs[tl].focus(); this.keepRange = false;
    this.onSelect?.();
  }
  clearSel(mode) {
    const refs = this.targetRefs();
    if (mode !== 'fmt') { refs.forEach((ref) => this.model.set(ref, '')); this.inputs[this.sel].value = this.fbar.value = ''; this.onChange(this.model.raw); }
    if (mode !== 'content') { refs.forEach((ref) => delete this.fmt[ref]); this.onFmt(); }
    this.refresh(); this.showStats(); this.refocus();
  }
  resetFmt() { this.fmt = {}; this.merges = []; this.images = []; this.ink = []; this.renderPics?.(); this.drawInk?.(); this.onFmt(); this.refresh(); }
  toggleShowFormulas() { this.showF = !this.showF; this.el.classList.toggle('showf', this.showF); this.refresh(); this.refocus(); this.onSelect?.(); }

  // AutoSum: adds up the numbers right above the cell (or to its left), like Excel. With a block selected, the result goes under it.
  autoSum(fn = 'SUM') {
    const isNum = (c, r) => { let v; try { v = this.model.value(refName(c, r)); } catch (_) { return false; } return typeof v === 'number'; };
    let target, range;
    if (this.range) {
      const g = this.range;
      target = refName(g.c1, Math.min(this.nr - 1, g.r2 + 1));
      if (g.r2 + 1 >= this.nr) this.ensure(g.c1, g.r2 + 1);
      range = `${refName(g.c1, g.r1)}:${refName(g.c2, g.r2)}`;
      target = refName(g.c1, g.r2 + 1);
    } else {
      const [c, r] = splitRef(this.sel);
      target = this.sel;
      let r0 = r - 1; while (r0 >= 0 && isNum(c, r0)) r0--;
      if (r0 < r - 1) range = `${refName(c, r0 + 1)}:${refName(c, r - 1)}`;
      else { let c0 = c - 1; while (c0 >= 0 && isNum(c0, r)) c0--; if (c0 < c - 1) range = `${refName(c0 + 1, r)}:${refName(c - 1, r)}`; }
    }
    this.clearRange();
    const inp = this.inputs[target];
    this.keepRange = true; inp.focus(); this.keepRange = false;
    inp.value = `=${fn}(${range || ''}${range ? ')' : ''}`;
    this.fbar.value = inp.value; this.dirty = true; this.inEdit = true; inp.parentElement.classList.add('editing');
    const pos = range ? inp.value.length : inp.value.length;
    requestAnimationFrame(() => { try { inp.setSelectionRange(pos, pos); } catch (_) {} this.highlight(); if (!range) this.suggest(inp); });
  }
  // puts =FN( into the active cell (or adds FN( where the cursor is, inside a formula you are writing)
  insertFunction(fn) {
    const inp = this.inputs[this.sel];
    this.keepRange = true; inp.focus(); this.keepRange = false;
    const v = inp.value;
    if (this.dirty && v.startsWith('=')) {
      const pos = inp.selectionStart ?? v.length;
      inp.value = v.slice(0, pos) + fn + '(' + v.slice(pos);
      requestAnimationFrame(() => { const p = pos + fn.length + 1; try { inp.setSelectionRange(p, p); } catch (_) {} this.suggest(inp); this.highlight(); });
    } else {
      inp.value = `=${fn}(`;
      requestAnimationFrame(() => { const p = inp.value.length; try { inp.setSelectionRange(p, p); } catch (_) {} this.suggest(inp); this.highlight(); });
    }
    this.fbar.value = inp.value; this.dirty = true; this.inEdit = true; inp.parentElement.classList.add('editing');
  }

  // ---------- insert and delete rows / columns: everything below or to the right moves, formulas follow ----------
  insertAt(axis) { const g = this.targetBox(); this.shiftSheet(axis, axis === 'row' ? g.r1 : g.c1, axis === 'row' ? g.r2 - g.r1 + 1 : g.c2 - g.c1 + 1); }
  deleteAt(axis) { const g = this.targetBox(); this.shiftSheet(axis, axis === 'row' ? g.r1 : g.c1, -(axis === 'row' ? g.r2 - g.r1 + 1 : g.c2 - g.c1 + 1)); }
  shiftSheet(axis, at, n) {
    if (this.activeInput() === this.inputs[this.sel] && this.dirty) this.commit(this.sel);
    const max = axis === 'row' ? ROWS : COLS.length;
    const move = (ref) => {
      let [c, r] = splitRef(ref);
      let i = axis === 'row' ? r : c;
      if (n > 0) { if (i >= at) i += n; } else { if (i >= at - n) i += n; else if (i >= at) return null; }
      if (i >= max) return null;
      if (axis === 'row') r = i; else c = i;
      return refName(c, r);
    };
    const raw = {}, fmt = {};
    Object.entries(this.model.raw).forEach(([ref, v]) => { const to = move(ref); if (to) raw[to] = typeof v === 'string' && v.startsWith('=') ? adjustFormula(v, axis, at, n) : v; });
    Object.entries(this.fmt).forEach(([ref, f]) => { const to = move(ref); if (to) fmt[to] = f; });
    this.merges = this.merges.map((g) => {
      const a = move(refName(g.c1, g.r1)), b = move(refName(g.c2, g.r2));
      if (!a || !b) return null;
      const [c1, r1] = splitRef(a), [c2, r2] = splitRef(b);
      return { c1, r1, c2, r2 };
    }).filter(Boolean);
    const key = axis === 'row' ? 'rows' : 'cols', sz = {};
    Object.entries(this.sizes[key]).forEach(([i, v]) => { let j = +i; if (n > 0) { if (j >= at) j += n; } else { if (j >= at - n) j += n; else if (j >= at) return; } if (j < max) sz[j] = v; });
    this.sizes[key] = sz;
    this.model.raw = raw; this.model.cache = {}; this.fmt = fmt;
    this.clip = null; this.clearAnts();
    if (n > 0) { if (axis === 'row') this.addRows(n, true); else this.addCols(n, true); this.sizes[axis === 'row' ? 'nr' : 'nc'] = axis === 'row' ? this.nr : this.nc; }
    this.onChange(this.model.raw); this.onFmt(); this.onSizes(this.sizes);
    this.editing = null;
    this.applySizes(); this.updateGrowBtns(); this.refresh();
    this.inEdit = false; this.fbar.value = this.model.get(this.sel); this.inputs[this.sel].value = this.shown(this.sel);
    this.editing = this.sel;
  }

  setAll(raw) {
    this.model.raw = { ...raw }; this.model.cache = {};
    let c = 0, r = 0;
    Object.keys(this.model.raw).forEach((ref) => { const [cc, rr] = splitRef(ref); c = Math.max(c, cc); r = Math.max(r, rr); });
    this.ensure(c, r);
    this.refresh();
    this.record();
  }

  // ---------- undo and redo ----------
  snapshot() { return JSON.stringify([this.model.raw, this.fmt, this.merges, this.images || [], this.ink || []]); }
  record() {
    if (this.recordQueued) return;
    this.recordQueued = true;
    queueMicrotask(() => {
      this.recordQueued = false;
      const now = this.snapshot();
      if (now === this.hist[this.histAt]) return;
      this.hist = this.hist.slice(0, this.histAt + 1);
      this.hist.push(now);
      if (this.hist.length > 100) this.hist.shift();
      this.histAt = this.hist.length - 1;
    });
  }
  undo(step = -1) {
    if (this.activeInput() === this.inputs[this.sel] && this.dirty) this.commit(this.sel);
    const at = this.histAt + step;
    if (at < 0 || at >= this.hist.length) return false;
    this.histAt = at;
    const [raw, fmt, merges, images, ink] = JSON.parse(this.hist[at]);
    this.model.raw = raw; this.model.cache = {}; this.fmt = fmt; this.merges = merges; this.images = images || []; this.ink = ink || [];
    this.drawInk?.();
    this.renderPics?.();
    let c = 0, r = 0;
    Object.keys(raw).forEach((ref) => { const [cc, rr] = splitRef(ref); c = Math.max(c, cc); r = Math.max(r, rr); });
    this.ensure(c, r);
    this.saveRaw(this.model.raw); this.saveFmt();
    this.clip = null; this.clearAnts();
    this.editing = null; this.refresh();
    this.inEdit = false; this.fbar.value = this.model.get(this.sel); this.inputs[this.sel].value = this.shown(this.sel);
    this.editing = this.sel; this.dirty = false;
    if (this.range) this.showStats();
    this.onSelect?.();
    return true;
  }
  redo() { return this.undo(1); }

  // ---------- keyboard jumps, like Excel ----------
  filled(c, r) { return !!this.model.get(refName(c, r)); }
  // Ctrl+arrow: to the edge of the block of filled cells, or to the next filled cell, or to the end of the sheet
  edgeFrom(ref, dc, dr) {
    let [c, r] = splitRef(ref);
    const inside = (cc, rr) => cc >= 0 && rr >= 0 && cc < this.nc && rr < this.nr;
    if (!inside(c + dc, r + dr)) return ref;
    if (this.filled(c, r) && this.filled(c + dc, r + dr)) {
      while (inside(c + dc, r + dr) && this.filled(c + dc, r + dr)) { c += dc; r += dr; }
    } else {
      c += dc; r += dr;
      while (inside(c + dc, r + dr) && !this.filled(c, r)) { c += dc; r += dr; }
    }
    return refName(c, r);
  }
  showFind(tab) { showFind(this, tab); }
  sort(desc) { sortBlock(this, desc); }

  goTo(ref) {
    this.clearRange();
    const m = this.mergeAt(ref); if (m) ref = refName(m.c1, m.r1);
    const to = this.inputs[ref]; if (!to) return;
    if (to === document.activeElement) return;
    to.focus();
  }
  lastUsed() {
    let c = 0, r = 0;
    Object.keys(this.model.raw).forEach((ref) => { const [cc, rr] = splitRef(ref); c = Math.max(c, cc); r = Math.max(r, rr); });
    return refName(Math.min(c, this.nc - 1), Math.min(r, this.nr - 1));
  }
  // F4 while writing a formula: A1 → $A$1 → A$1 → $A1 → A1 for the reference at the cursor
  cycleAbs(inp) {
    const v = inp.value, pos = inp.selectionStart ?? v.length;
    const re = /(\$?)([A-Za-z])(\$?)(\d{1,3})(?![A-Za-z0-9_(])/g;
    let m, hit = null;
    while ((m = re.exec(v))) { if (m.index <= pos && pos <= m.index + m[0].length && !/[A-Za-z0-9_.]/.test(v[m.index - 1] || '')) { hit = m; break; } }
    if (!hit) { re.lastIndex = 0; let last = null; while ((m = re.exec(v))) { if (m.index + m[0].length <= pos && !/[A-Za-z0-9_.]/.test(v[m.index - 1] || '')) last = m; } hit = last; }
    if (!hit) return;
    const [, dc, col, dr, row] = hit;
    const next = !dc && !dr ? `$${col}$${row}` : dc && dr ? `${col}$${row}` : !dc && dr ? `$${col}${row}` : `${col}${row}`;
    inp.value = v.slice(0, hit.index) + next + v.slice(hit.index + hit[0].length);
    const end = hit.index + next.length;
    try { inp.setSelectionRange(end, end); } catch (_) {}
    this.fbar.value = inp.value; this.dirty = true; this.inEdit = true; inp.parentElement.classList.add('editing'); this.highlight();
  }
  // which rows / columns the selection covers completely
  fullRows() { const g = this.targetBox(); return g.c1 === 0 && g.c2 === this.nc - 1; }
  fullCols() { const g = this.targetBox(); return g.r1 === 0 && g.r2 === this.nr - 1; }
  selectCols() { const g = this.targetBox(); this.setRange(refName(g.c1, 0), refName(g.c2, this.nr - 1)); }
  selectRows() { const g = this.targetBox(); this.setRange(refName(0, g.r1), refName(this.nc - 1, g.r2)); }
  // Ctrl+D / Ctrl+R: copy the top row down (or the left column right); one cell copies the cell above / to the left
  fillDir(dir) {
    if (this.activeInput() === this.inputs[this.sel] && this.dirty) this.commit(this.sel);
    const g = this.targetBox();
    if (dir === 'down') {
      if (g.r2 > g.r1) this.fill({ c1: g.c1, c2: g.c2, r1: g.r1, r2: g.r1 }, g);
      else if (g.r1 > 0) { this.fill({ c1: g.c1, c2: g.c2, r1: g.r1 - 1, r2: g.r1 - 1 }, { ...g, r1: g.r1 - 1 }); if (g.c1 === g.c2) this.clearRange(); }
    } else {
      if (g.c2 > g.c1) this.fill({ c1: g.c1, c2: g.c1, r1: g.r1, r2: g.r2 }, g);
      else if (g.c1 > 0) { this.fill({ c1: g.c1 - 1, c2: g.c1 - 1, r1: g.r1, r2: g.r2 }, { ...g, c1: g.c1 - 1 }); if (g.r1 === g.r2) this.clearRange(); }
    }
  }
  // copy / cut / paste for the ribbon and the right-click menu (the system clipboard when the browser allows it)
  clipCopy(cut) { const t = this.copySel(cut); try { navigator.clipboard?.writeText(t).catch(() => {}); } catch (_) {} this.refocus(); }
  async clipPaste() {
    // a picture on the clipboard goes onto the sheet
    try {
      if (navigator.clipboard?.read) {
        const items = await navigator.clipboard.read();
        for (const it of items) { const t = it.types.find((x) => /^image\//.test(x)); if (t && !it.types.includes('text/plain')) { const b = await it.getType(t); return this.insertPicture(new File([b], 'pasted', { type: t })); } }
      }
    } catch (_) {}
    const own = this.clip && (this.clip.live || !this.clip.cut) ? this.clip.text : null;
    const go = (t) => { if (t != null && t !== '') this.pasteText(t); this.refocus(); };
    if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then((t) => go(t || own), () => go(own)); else go(own);
  }
  toast(t) { if (!this.msg) return; this.msg.textContent = t; clearTimeout(this.msgT); this.msgT = setTimeout(() => { this.msg.textContent = ''; }, 6000); }
  pickImport() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xlsm,.csv,.tsv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv';
    inp.addEventListener('change', () => { if (inp.files[0]) this.importFile(inp.files[0]); });
    inp.click();
  }
  // Import an Excel or CSV file: it replaces the cells of this sheet (Ctrl+Z brings the old ones back)
  async importFile(file) {
    if (this.activeInput() === this.inputs[this.sel] && this.dirty) this.commit(this.sel);
    let data;
    try {
      const { readSpreadsheetFile } = await import('./xlsximport.js');
      data = await readSpreadsheetFile(file, (names) => this.pickSheet(names));
    } catch (err) {
      this.toast(err && err.message === 'old-xls' ? 'This is an old .xls file. Save it as .xlsx in Excel first, then import it.' : 'Sorry, this file could not be read. Use an Excel .xlsx file or a .csv file.');
      return false;
    }
    if (!data) return false;
    const hasData = Object.keys(this.model.raw).length > 0;
    if (hasData && !window.confirm('Importing replaces what is in this sheet now. You can undo it with Ctrl+Z. Import the file?')) return false;
    this.model.raw = {}; this.model.cache = {};
    Object.entries(data.raw).forEach(([ref, v]) => this.model.set(ref, v));
    this.fmt = {}; Object.entries(data.fmt).forEach(([ref, f]) => { const c = cleanFmt(f); if (Object.keys(c).length) this.fmt[ref] = c; });
    this.merges = data.merges;
    if (data.sheet !== 'CSV') { this.sizes.cols = { ...data.sizes.cols }; this.sizes.rows = { ...data.sizes.rows }; } // a CSV file has no sizes: keep the ones you have
    let c = data.maxC, r = data.maxR;
    Object.keys(this.fmt).forEach((ref) => { const [cc, rr] = splitRef(ref); c = Math.max(c, cc); r = Math.max(r, rr); });
    this.merges.forEach((g) => { c = Math.max(c, g.c2); r = Math.max(r, g.r2); });
    this.clip = null; this.clearAnts(); this.clearRange();
    this.ensure(c, r);
    this.sizes.nc = this.nc; this.sizes.nr = this.nr;
    this.onChange(this.model.raw); this.onFmt(); this.onSizes(this.sizes);
    this.editing = null; this.applySizes(); this.refresh();
    this.inEdit = false; this.fbar.value = this.model.get(this.sel); this.inputs[this.sel].value = this.shown(this.sel); this.editing = this.sel;
    const n = Object.keys(data.raw).length;
    this.toast(`Imported ${n} cell${n === 1 ? '' : 's'}${data.sheets > 1 ? ` from the sheet “${data.sheet}”` : ''}.${data.skipped ? ` ${data.skipped === 1 ? '1 cell was' : `${data.skipped} cells were`} outside A–Z or rows 1–200, so ${data.skipped === 1 ? 'it was' : 'they were'} left out.` : ''}`);
    return true;
  }
  // a file with more sheets: the student picks one
  pickSheet(names) {
    return new Promise((res) => {
      const d = document.createElement('dialog'); d.className = 'smalldlg';
      d.innerHTML = '<div class="dlghead"><b>Which sheet do you want to import?</b><button class="btn small ghost" type="button" data-x>Cancel</button></div><div class="sheetpick"></div>';
      const box = d.querySelector('.sheetpick');
      names.forEach((nm, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost'; b.textContent = nm; b.addEventListener('click', () => { res(i); d.close(); }); box.appendChild(b); });
      d.querySelector('[data-x]').addEventListener('click', () => d.close());
      d.addEventListener('close', () => { res(-1); d.remove(); });
      document.body.appendChild(d); d.showModal();
    });
  }
  // drag a picture or an Excel / CSV file onto the sheet
  wireDrop() {
    const w = this.wrap;
    w.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); w.classList.add('dropping'); } });
    w.addEventListener('dragleave', (e) => { if (!w.contains(e.relatedTarget)) w.classList.remove('dropping'); });
    w.addEventListener('drop', (e) => {
      const f = e.dataTransfer?.files?.[0]; w.classList.remove('dropping');
      if (!f) return;
      e.preventDefault();
      if (/^image\//.test(f.type)) { const ref = document.elementFromPoint(e.clientX, e.clientY)?.closest('td')?.querySelector('input')?.dataset.ref; this.insertPicture(f, ref); }
      else this.importFile(f);
    });
  }

  // Ctrl++ and Ctrl+-: whole rows or columns when they are selected, otherwise ask which one
  insertKey(del) {
    if (this.fullRows()) return del ? this.deleteAt('row') : this.insertAt('row');
    if (this.fullCols()) return del ? this.deleteAt('col') : this.insertAt('col');
    this.openMenu?.(null, del ? 'delete' : 'insert');
  }

  valueOf(ref) {
    try { const v = this.model.value(ref.toUpperCase()); return v; } catch (e) { return { error: e.code }; }
  }
}

export { COLS, ROWS, shiftFormula, adjustFormula, splitRef, refName };
