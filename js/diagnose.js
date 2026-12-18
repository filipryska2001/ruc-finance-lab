// Finds the mistake in the student's own formulas by trying small repairs.
// Idea: take the cells that lead to the answer and change ONE small thing at a time, the way a teacher would
// ("what if these two numbers were swapped?", "what if this had a minus?", "what if the rate was per month?").
// A change only counts when the sheet then gives the right answer. So every finding is checked, never guessed.
// Several mistakes in one sheet are found one after the other: a repair may first make a helper cell match a step
// of the solution, and the search then goes on from the repaired sheet until the answer is right.
import { SheetModel, parse, parseLiteral, FUNC_HELP } from './sheet.js';
import { esc, close } from './core.js';

// ---------- formula tree helpers ----------
const PREC = { '<': 1, '>': 1, '=': 1, '<=': 1, '>=': 1, '<>': 1, '+': 2, '-': 2, '*': 3, '/': 3, '^': 4 };
export function ser(n, pp = 0, right = false) {
  switch (n.k) {
    case 'num': return n.v < 0 ? `(${n.v})` : String(n.v);
    case 'ref': return n.v;
    case 'range': return `${n.a}:${n.b}`;
    case 'empty': return '';
    case 'neg': { const s = '-' + ser(n.e, 5); return pp > 5 ? `(${s})` : s; }
    case 'pct': return ser(n.e, 6) + '%';
    case 'fn': return `${n.name}(${n.args.map((a) => ser(a)).join(', ')})`;
    case 'bin': { const p = PREC[n.op], s = ser(n.l, p, false) + n.op + ser(n.r, p, true); return p < pp || (p === pp && right) ? `(${s})` : s; }
  }
  return '';
}
const astMemo = new Map();
export function ast(raw) {
  const key = String(raw);
  if (astMemo.has(key)) return astMemo.get(key);
  let out = null;
  try { out = parse(key.replace(/^\s*=/, '')); } catch (e) { out = null; }
  if (astMemo.size > 20000) astMemo.clear();
  astMemo.set(key, out);
  return out;
}
const kids = (n) => (n.k === 'bin' ? [['l', n.l], ['r', n.r]] : n.k === 'neg' || n.k === 'pct' ? [['e', n.e]] : n.k === 'fn' ? n.args.map((a, i) => [i, a]) : []);
// every node with its path and what it sits in (a function argument, the power of ^, ...)
export function nodes(root) {
  const out = [];
  (function go(n, path, ctx) {
    out.push({ n, path, ctx });
    kids(n).forEach(([key, c]) => {
      let cc;
      if (n.k === 'fn') cc = { fn: n, i: key, direct: true };
      else if (n.k === 'neg' || n.k === 'pct') cc = { ...ctx, direct: false, under: n.k };
      else cc = { fn: ctx.fn, i: ctx.i, direct: false, bin: n, side: key, exp: n.op === '^' && key === 'r' };
      go(c, [...path, key], cc);
    });
  })(root, [], { root: true });
  return out;
}
export function put(n, path, nn) {
  if (!path.length) return nn;
  const [k, ...rest] = path;
  if (n.k === 'fn') { const args = n.args.slice(); args[k] = put(args[k], rest, nn); return { ...n, args }; }
  return { ...n, [k]: put(n[k], rest, nn) };
}
const N = (v) => (v < 0 ? { k: 'neg', e: { k: 'num', v: -v } } : { k: 'num', v });
const R = (v) => ({ k: 'ref', v });
const B = (op, l, r) => ({ k: 'bin', op, l, r });
const neg = (n) => (n.k === 'neg' ? n.e : { k: 'neg', e: n });
export function refsOf(a) {
  const out = new Set();
  if (!a) return [];
  nodes(a).forEach(({ n }) => {
    if (n.k === 'ref') out.add(n.v);
    if (n.k === 'range') {
      const c1 = n.a.charCodeAt(0), c2 = n.b.charCodeAt(0), r1 = +n.a.slice(1), r2 = +n.b.slice(1);
      if (Math.max(r1, r2) > 200) return;
      for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) out.add(String.fromCharCode(c) + r);
    }
  });
  return [...out];
}

// a sheet that reuses parsed formulas (thousands of trial sheets are evaluated)
export class Trial extends SheetModel {
  constructor(raw) { super(null); this.raw = raw; }
  value(ref, stack = new Set()) {
    if (ref in this.cache) return this.cache[ref];
    if (stack.has(ref)) { const e = new Error('#CIRC!'); e.code = '#CIRC!'; throw e; }
    const raw = this.raw[ref];
    let out;
    if (raw === undefined || raw === '') out = '';
    else if (String(raw)[0] === '=') {
      const a = ast(raw);
      if (!a) out = { error: '#ERROR!' };
      else {
        stack.add(ref);
        try { out = this.evalAst(a, stack); if (Array.isArray(out)) out = out[0]; if (typeof out === 'number' && !isFinite(out)) out = { error: '#NUM!' }; }
        catch (e) { out = { error: e.code || '#ERROR!' }; }
        stack.delete(ref);
      }
    } else out = parseLiteral(raw);
    this.cache[ref] = out;
    return out;
  }
}
const val = (raw, ref) => { try { return new Trial(raw).value(ref); } catch (_) { return { error: '#CIRC!' }; } };
const isNum = (v) => typeof v === 'number' && isFinite(v);
const tight = (u, v) => isNum(u) && Math.abs(u - v) <= 1e-9 * Math.max(1e-6, Math.abs(v));

// ---------- words ----------
const FINS = ['PV', 'FV', 'PMT', 'NPER', 'RATE'];
const FINDS = {
  PV: 'what money is worth <b>today</b> (present value)', FV: 'what money grows to at a <b>later date</b> (future value)',
  PMT: 'the size of a <b>regular payment</b>', NPER: 'the <b>number of periods</b>', RATE: 'the <b>interest rate</b> per period',
  NPV: 'the value today of a list of cash flows', IRR: 'the <b>rate</b> that makes the NPV zero',
  EFFECT: 'the <b>effective</b> yearly rate (what you really earn in a year)', NOMINAL: 'the <b>quoted</b> yearly rate',
  AVERAGE: 'the <b>average</b> of the numbers', SUM: 'the <b>sum</b> of the numbers', MIN: 'the <b>smallest</b> number', MAX: 'the <b>largest</b> number',
  'VAR.S': 'the variance of a <b>sample</b> (divides by n − 1)', VAR: 'the variance of a <b>sample</b> (divides by n − 1)', 'VAR.P': 'the variance of a whole <b>population</b> (divides by n)', VARP: 'the variance of a whole <b>population</b> (divides by n)',
  'STDEV.S': 'the standard deviation of a <b>sample</b> (divides by n − 1)', STDEV: 'the standard deviation of a <b>sample</b> (divides by n − 1)', 'STDEV.P': 'the standard deviation of a whole <b>population</b> (divides by n)',
  LN: 'the natural logarithm', LOG: 'the logarithm with base 10', LOG10: 'the logarithm with base 10', EXP: 'e raised to a power', SQRT: 'the square root',
};
const FAMILIES = [['PV', 'FV', 'PMT', 'NPER', 'RATE'], ['AVERAGE', 'SUM'], ['VAR.S', 'VAR.P'], ['VAR', 'VAR.P'], ['VAR', 'VARP'], ['STDEV.S', 'STDEV.P'], ['STDEV', 'STDEV.P'], ['STDEV.S', 'VAR.S'], ['STDEV', 'VAR'], ['STDEV.P', 'VAR.P'], ['EFFECT', 'NOMINAL'], ['LN', 'LOG', 'LOG10', 'EXP'], ['MIN', 'MAX'], ['NORMSDIST', 'NORM.S.DIST']];
const ROLE = {
  rate: 'the interest rate for one period', nper: 'the number of periods', pmt: 'the payment each period', pv: 'the amount today', fv: 'the amount at the end',
  type: 'when payments come: 0 = end of the period, 1 = start', nominal_rate: 'the quoted yearly rate', effect_rate: 'the effective yearly rate', npery: 'how many times a year interest is added',
  values: 'the cash flows, starting with year 0', guess: 'a first guess for the rate', number: 'the number', power: 'the power', value1: 'the cash flows from year 1 on',
};
const PERIOD = { 12: 'month', 4: 'quarter', 2: 'half-year', 52: 'week', 365: 'day' };
const argNames = (fn) => (FUNC_HELP[fn]?.[0] || '').split(',').map((x) => x.trim().replace(/[[\].]/g, '')).filter(Boolean);
const roleName = (ctx) => { if (!ctx.fn) return null; const nm = argNames(ctx.fn.name); if (ctx.fn.name === 'NPV') return ctx.i === 0 ? 'rate' : 'value1'; return nm[ctx.i] || null; };
const sig = (fn) => `<code>${fn}(${FUNC_HELP[fn]?.[0] || '…'})</code>`;
export const nf = (x, pct) => {
  if (!isNum(x)) return String(x && x.error ? x.error : x);
  if (pct) return +(x * 100).toFixed(4) + '%';
  const a = Math.abs(x);
  if (a >= 1000) return x.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (a === 0) return '0';
  if (a < 0.0001) return x.toExponential(3);
  return String(+x.toPrecision(a < 1 ? 5 : 7)).replace(/(\.\d*?[1-9])0+$/, '$1');
};

// ---------- the context of one explanation ----------
// raw: all cells of the student, data: the given cells, ansRef: the answer cell, a: the answer {value, kind, dp},
// targets: values of the solution steps [{value, tol, exact, text}]
// the question's data cells a cell is built from, also through helper cells, as a sorted text "B1,B3"
export function dataOf(raw, c, data, seen = new Set()) {
  const out = new Set();
  (function go(q) { if (seen.has(q)) return; seen.add(q); const r = raw[q]; if (data[q] !== undefined && !(typeof r === 'string' && r[0] === '=')) { out.add(q); return; } if (typeof r === 'string' && r[0] === '=') (String(r).toUpperCase().match(/\$?[A-Z]\$?\d+(?::\$?[A-Z]\$?\d+)?/g) || []).forEach((t) => { const m = t.replace(/\$/g, '').split(':'); if (m.length === 1) go(m[0]); else { const [a, b] = m, c1 = a.charCodeAt(0), c2 = b.charCodeAt(0), r1 = +a.slice(1), r2 = +b.slice(1); for (let cc = Math.min(c1, c2); cc <= Math.max(c1, c2); cc++) for (let rr = Math.min(r1, r2); rr <= Math.max(r1, r2); rr++) go(String.fromCharCode(cc) + rr); } }); })(c);
  return [...out].sort().join(',');
}
export function makeCx({ raw, data, ansRef, a, targets, soft, text, stepNames }) {
  const dataModel = new Trial(data);
  // the header row of a table: the first row whose cells in A and B are both words (like "Year | A | B");
  // a row such as "Discount rate | 12%" above it is data, not a header
  const isTxt = (v) => typeof v === 'string' && v.trim() !== '' && !isNum(parseLiteral(v));
  const hr = (() => { for (let r = 1; r <= 12; r++) if (isTxt(data['A' + r]) && isTxt(data['B' + r])) return r; return 0; })();
  const head = (c) => (hr && isTxt(data[c + hr]) ? data[c + hr] : '');
  const dataLabel = (ref) => {
    const c = ref[0], r = +ref.slice(1), inTable = hr && r > hr;
    if (c === 'A') return inTable && head('A') && isNum(parseLiteral(data[ref])) ? `${head('A')} ${data[ref]}` : '';
    const left = data['A' + r], leftNum = left !== undefined && isNum(parseLiteral(left));
    const row = left === undefined ? '' : leftNum ? (inTable && head('A') ? `${head('A')} ${left}` : '') : String(left);
    // a column name only inside the table, and only where the row has more than one value column
    const col = inTable && head(c) && (leftNum || data['C' + r] !== undefined) ? head(c) : '';
    return row && col ? (leftNum ? `${col}, ${row}` : `${row}, ${col}`) : row || col;
  };
  const givens = [];
  Object.keys(data).forEach((ref) => { const v = dataModel.value(ref); if (isNum(v)) givens.push({ ref, v, label: dataLabel(ref), pct: /%\s*$/.test(String(data[ref])) }); });
  const cx = { raw, data, ansRef, a, targets, givens };
  cx.isGivenCell = (ref, r = raw) => data[ref] !== undefined && String(r[ref]) === String(data[ref]);
  cx.isFormula = (ref, r = raw) => typeof r[ref] === 'string' && r[ref][0] === '=';
  // the label of a cell or a number: from the question's data, else the student's own text to the left of the cell
  cx.label = (ref, v, r = raw) => {
    if (ref && cx.isGivenCell(ref, r)) return dataLabel(ref);
    if (isNum(v)) { const g = givens.filter((q) => tight(q.v, v) && q.label); if (g.length && g.every((q) => q.label === g[0].label)) return g[0].label; }
    if (ref && ref[0] > 'A' && data[String.fromCharCode(ref.charCodeAt(0) - 1) + ref.slice(1)] === undefined) { const t = r[String.fromCharCode(ref.charCodeAt(0) - 1) + ref.slice(1)]; if (typeof t === 'string' && t[0] !== '=' && !isNum(parseLiteral(t)) && t.length <= 40) return t; }
    return '';
  };
  cx.pctLike = (ref, v, r = raw) => (ref && /%\s*$/.test(String(r[ref] ?? ''))) || givens.some((q) => q.pct && tight(q.v, v));
  // "B2 (7.25%, “Quoted yearly rate”)"
  // a cell is shown as its number first, then what it is and where it sits: 14,500 (amount lent, cell B1)
  const low = (t) => (t && /^[A-Z][a-z]+(\s|$)/.test(t) && !/[A-Z]/.test(t.slice(1)) ? t[0].toLowerCase() + t.slice(1) : t); // keep names like "Tangkrogen Robotics"
  // for showing only (never for the search's own choices): a helper cell of the student's that holds a step of
  // the model solution is named after that step
  const dataOfCell = (r, c) => { try { return dataOf(r, c, data); } catch (_) { return '?'; } };
  const stepName = (ref, v, r) => { if (!ref || !stepNames || !isNum(v) || Math.abs(v) < 1e-12 || !cx.isFormula(ref, r)) return ''; const mine = dataOfCell(r, ref), m = stepNames.filter((q) => tight(q.v, v) && (!q.uses || q.uses === mine)); return m.length && m.every((q) => q.name === m[0].name) ? m[0].name : ''; };
  // a formula cell of the student's is named after the step it shows; a number of the question with the same value
  // names it only when the formula points to that number (=B4), not by chance (15,000 cash from assets ≠ 15,000 interest)
  const cellLabel = (ref, v, r) => {
    if (!ref || !cx.isFormula(ref, r) || globalThis.__XP_LBL === 0) return cx.label(ref, v, r) || stepName(ref, v, r);
    const sn = stepName(ref, v, r); if (sn) return sn;
    const g = isNum(v) ? givens.filter((q) => tight(q.v, v) && q.label) : [];
    if (g.length && !g.some((q) => new RegExp(`(^|[^A-Z$])\\$?${q.ref[0]}\\$?${q.ref.slice(1)}(?!\\d)`).test(String(r[ref]).toUpperCase()))) return '';
    return cx.label(ref, v, r);
  };
  cx.cell = (ref, r = raw) => { const v = val(r, ref), lb = cellLabel(ref, v, r), shown = typeof v === 'number' ? nf(v, cx.pctLike(ref, v, r)) : 'empty'; return `<b>${shown}</b> (${lb ? `${esc(low(lb))}, ` : ''}cell <code>${ref}</code>)`; };
  cx.num = (v) => { const lb = cx.label(null, v); return `${nf(v, cx.pctLike(null, v))}${lb ? ` (“${esc(lb)}”)` : ''}`; };
  cx.say = (n, r = raw) => {
    if (n.k === 'ref') return cx.cell(n.v, r);
    let v; try { v = new Trial(r).evalAst(n, new Set()); } catch (_) { v = NaN; }
    if (n.k === 'num' || (n.k === 'pct' && n.e.k === 'num')) return n.k === 'pct' ? `${n.e.v}%${cx.label(null, v) ? ` (“${esc(cx.label(null, v))}”)` : ''}` : cx.num(v);
    if (n.k === 'neg' && n.e.k === 'num') return nf(v, cx.pctLike(null, -v));
    if (n.k === 'neg' && n.e.k === 'ref') return `<code>${esc(ser(n))}</code> (${nf(v, cx.pctLike(null, -v))})`;
    if (n.k === 'range') return `<code>${ser(n)}</code>`;
    return `<code>${esc(ser(n))}</code>${isNum(v) ? ` (= ${nf(v)})` : ''}`;
  };
  cx.okAns = (v) => isNum(v) && (tight(v, a.value) || (a.kind === 'pct' && tight(v / 100, a.value) && sigDigits(+v.toPrecision(9)) >= 3));
  cx.okLoose = (v) => isNum(v) && (close(v, a.value, a.kind, a.dp) || (a.kind === 'pct' && close(v / 100, a.value, a.kind, a.dp)));
  cx.softs = soft || [];
  const words = String(text || '');
  const HINT = { 12: /month/i, 2: /half|semi/i, 4: /quarter/i, 52: /week/i, 365: /\bdays?\b|daily/i };
  cx.mOK = (m) => HINT[m].test(words) || givens.some((g) => g.v === m && /per year|a year|compounding/i.test(g.label));
  cx.soft = (v) => isNum(v) && (soft || []).some((q) => Math.abs(v - q.v) <= Math.max(q.tol >= 0.5 ? 0 : q.tol, 1e-9 * Math.abs(q.v)));
  cx.hit = (v) => (isNum(v) ? targets.find((t) => (t.exact !== undefined ? tight(v, t.exact) : Math.abs(v - t.value) <= Math.max(t.tol, 1e-9 * Math.abs(t.value)))) : undefined);
  return cx;
}

// the cells the answer is built from, deepest first
export function chainOf(raw, ansRef) {
  const out = [], seen = new Set();
  (function go(ref) {
    if (seen.has(ref) || raw[ref] === undefined) return; seen.add(ref);
    if (typeof raw[ref] === 'string' && raw[ref][0] === '=') refsOf(ast(raw[ref])).forEach(go);
    out.push(ref);
  })(ansRef);
  return out;
}

// ---------- all the small repairs of one sheet ----------
// what a repair does, written without the cell's own pieces (□), so the same repair can be found in a cell built the same way
function sigOf(nn, orig, row) {
  if (orig.has(nn)) return '□';
  switch (nn.k) {
    case 'num': return String(nn.v);
    case 'ref': return row ? nn.v[0] + '[' + (+nn.v.slice(1) - row) + ']' : nn.v;
    case 'range': return nn.a + ':' + nn.b;
    case 'empty': return '';
    case 'neg': return '-(' + sigOf(nn.e, orig, row) + ')';
    case 'pct': return sigOf(nn.e, orig, row) + '%';
    case 'fn': return nn.name + '(' + nn.args.map((a) => sigOf(a, orig, row)).join(',') + ')';
    case 'bin': return '(' + sigOf(nn.l, orig, row) + nn.op + sigOf(nn.r, orig, row) + ')';
  }
  return '?';
}
const shapeOf = (n) => (n.k === 'num' ? '#' : n.k === 'ref' ? '@' : n.k === 'range' ? '@:@' : n.k === 'empty' ? '' : n.k === 'neg' ? '-' + shapeOf(n.e) : n.k === 'pct' ? shapeOf(n.e) + '%' : n.k === 'fn' ? n.name + '(' + n.args.map(shapeOf).join(',') + ')' : '(' + shapeOf(n.l) + n.op + shapeOf(n.r) + ')');
const MS = [12, 2, 4, 52, 365];
const lookalike = (u, v) => {
  if (!isNum(u) || !isNum(v) || u === v || v === 0 || u === 0) return false;
  const q = Math.log10(Math.abs(u / v));
  if (Math.abs(q - Math.round(q)) < 1e-9 && Math.abs(q) <= 3) return true; // a zero too many or too few, or the comma moved
  const s = String(Math.abs(u)).replace('.', ''), t = String(Math.abs(v)).replace('.', '');
  if (s.length < 4 || Math.abs(s.length - t.length) > 1) return false;
  if (s.length === t.length) { const d = [...s].map((ch, i) => (ch !== t[i] ? i : -1)).filter((i) => i >= 0); return d.length === 1 || (d.length === 2 && d[1] === d[0] + 1 && s[d[0]] === t[d[1]] && s[d[1]] === t[d[0]]); }
  const [lo, hi] = s.length < t.length ? [s, t] : [t, s];
  for (let i = 0; i < hi.length; i++) if (hi.slice(0, i) + hi.slice(i + 1) === lo) return true;
  return false;
};

const sigDigits = (u) => String(Math.abs(u)).replace(/e.*$/, '').replace('.', '').replace(/^0+/, '').length || 1;
// a hand-typed copy of v: the same digits rounded or cut off, or with the decimal point moved
const copyOf = (u, v, cellTyped) => isNum(u) && isNum(v) && v !== 0 && u !== 0 && (cellTyped || sigDigits(u) >= 2) && ![1, 2, 10, 100].includes(Math.abs(u)) && (lookalike(u, +v.toPrecision(Math.min(15, sigDigits(u)))) || (Math.abs(u - v) <= 0.6 * Math.pow(10, Math.floor(Math.log10(Math.abs(u))) - sigDigits(u) + 1) && u !== v));
const round = (x) => { const a = Math.abs(x); return a === 0 || sigDigits(+a.toPrecision(12)) <= 2; };
function editsOf(cx, raw, opts = {}) {
  const out = [], seenRaw = new Map();
  const chain = chainOf(raw, cx.ansRef), model = new Trial(raw);
  const V = (ref) => { try { return model.value(ref); } catch (_) { return { error: '#CIRC!' }; } };
  const E = (n) => { try { const v = model.evalAst(n, new Set()); return Array.isArray(v) ? NaN : v === undefined ? 0 : v; } catch (_) { return NaN; } };
  const numCells = Object.keys(raw).filter((r) => isNum(V(r)));
  const strongT = cx.targets.filter((t) => t.strong);
  chain.forEach((ref) => {
    const cur = V(ref);
    if (ref !== cx.ansRef && isNum(cur) && !cx.givens.some((g) => tight(g.v, cur)) && ((cx.hit(cur) || {}).strong || cx.softs.some((q) => sigDigits(q.v) >= 3 && Math.abs(cur - q.v) <= Math.max(q.tol >= 0.5 ? 0 : q.tol, 1e-9 * Math.abs(q.v)))) && !opts.all) return; // this cell already shows a value of the solution
    // a repair must not lean on an empty cell, or switch a part of the formula off with ×1, /1, ^1, +0 or −0: such changes can hit any answer by luck
    const facts = (a) => { const o = { idle: 0, unit: 0, refs: new Set() }; if (!a) return o; nodes(a).forEach(({ n }) => {
      if (n.k === 'ref') o.refs.add(n.v);
      if (n.k === 'num' && (n.v === 0 || n.v === 1)) o.unit++;
      if (n.k === 'bin') { const one = (x) => x.k === 'num' && x.v === 1, zero = (x) => x.k === 'num' && x.v === 0; if ((['*', '/', '^'].includes(n.op) && one(n.r)) || (n.op === '*' && one(n.l)) || (['+', '-'].includes(n.op) && zero(n.r)) || (n.op === '+' && zero(n.l)) || ((n.op === '*' || n.op === '/') && (zero(n.l) || (n.op === '*' && zero(n.r))))) o.idle++; }
    }); return o; };
    const was = facts(cx.isFormula(ref, raw) ? ast(String(raw[ref])) : null);
    const junk = (newRaw, kind) => { const a = ast(newRaw); if (!a) return false; const f = facts(a);
      if (f.idle > was.idle) return true;
      if (kind === 'wrongcell' && f.unit < was.unit) return true;
      for (const r of f.refs) if (!isNum(V(r)) && !(V(r) && V(r).error)) return true;
      return false; };
    const add = (kind, cost, newRaw, say, extra = {}) => {
      if (extra.m && !cx.mOK(extra.m)) cost += 1.3;
      const meta = typeof newRaw === 'object' ? newRaw : null;
      newRaw = String(newRaw);
      const key = ref + '|' + newRaw;
      if (newRaw === String(raw[ref])) return;
      if (newRaw[0] === '=' && junk(newRaw, kind)) return;
      const e = { ref, kind, cost, raw: newRaw, set: { [ref]: newRaw }, say, light: cost <= 1.6, ...extra };
      if (meta && meta.p) { const pre = kind + '|' + meta.p.join('.') + '|'; e.tags = [pre + sigOf(meta.nn, meta.orig, 0), pre + sigOf(meta.nn, meta.orig, +ref.slice(1))]; }
      if (seenRaw.has(key)) { const i = seenRaw.get(key); if (out[i].cost > cost) out[i] = e; return; }
      seenRaw.set(key, out.length); out.push(e);
    };
    if (!cx.isFormula(ref, raw)) {
      // a number typed by hand
      if (!isNum(cur) || cx.isGivenCell(ref, raw)) return;
      const lbOf = () => cx.label(ref, cur, raw), me = () => `<code>${ref}</code>`;
      const isGivenValue = cx.givens.some((g) => tight(g.v, cur));
      cx.givens.forEach((g) => {
        if (tight(g.v, cur)) return;
        const like = lookalike(cur, g.v);
        if (isGivenValue && !like) add('wrongnum', 2.5, String(g.v), () => `${me()} holds ${cx.num(cur)}. This calculation needs ${cx.num(g.v)} there.`);
        else if (like) add('typo', 1.5, String(g.v), () => `<b>Typing mistake.</b> ${me()} holds ${nf(cur)}, but the question says ${cx.num(g.v)}. Fix the number in the cell.`);
      });
      if (!isGivenValue) {
        add('pct', 1.5, String(cur / 100), () => `${me()} holds ${nf(cur)}. A percentage must be typed as ${nf(cur)}% or ${nf(cur / 100)}. As it stands, Excel reads it as ${nf(cur * 100)}%.`);
        cx.softs.forEach((q) => { if (copyOf(cur, q.v, true) && !strongT.some((t) => tight(t.value, q.v))) add('typed', 1.8, String(q.v), () => `${me()} holds ${nf(cur)}, typed by hand. The solution has ${nf(q.v)} at this point. Your number looks like a mistyped or rounded copy of it. Let the sheet work this number out with a formula, so no digits are lost.`, { loose: true }); });
        if (chain.filter((r2) => !cx.isFormula(r2, raw) && !cx.isGivenCell(r2, raw) && isNum(V(r2)) && !cx.givens.some((g) => tight(g.v, V(r2)))).length === 1) cx.softs.forEach((q) => { if (!copyOf(cur, q.v, true) && !tight(q.v, cur) && !cx.givens.some((g) => tight(g.v, q.v))) add('typed', 2.5, String(q.v), () => `${me()} holds ${nf(cur)}, typed by hand. This number is not in the question, and I cannot see how you worked it out. The solution has ${nf(q.v)} at this point. Work it out with a formula in the cell, so each step can be checked.`, { loose: true, guess: true }); });
        strongT.forEach((t) => add('typed', copyOf(cur, t.exact ?? t.value, true) ? 1.8 : 2.6, String(t.exact ?? t.value), () => `${me()} holds ${nf(cur)}, typed by hand. The solution has ${nf(t.exact ?? t.value)} at this point${t.text ? ` (${t.text})` : ''}. ${copyOf(cur, t.exact ?? t.value, true) ? 'Your number looks like a mistyped or rounded copy of it. ' : ''}Let the sheet work this number out with a formula, so no digits are lost.`, { loose: true }));
      }
      add('sign', 1, String(-cur), () => `${me()} (${nf(cur)}${lbOf() ? `, “${esc(lbOf())}”` : ''}) needs the opposite sign here.`);
      return;
    }
    const root = ast(raw[ref]);
    if (!root) return;
    const all = nodes(root);
    const orig = new Set(all.map((q) => q.n));
    const mk = (path, nn) => Object.assign(new String('=' + ser(put(root, path, nn))), { p: path, nn, orig });
    const rowsUsed = new Set(refsOf(root).map((r) => r.slice(1)));
    const leaves = all.filter((q) => q.n.k === 'ref' || q.n.k === 'num');
    for (let i = 0; i < leaves.length && leaves.length <= 12; i++) for (let j = i + 1; j < leaves.length; j++) {
      const x = leaves[i], y = leaves[j];
      if (ser(x.n) === ser(y.n) || (x.n.k === 'num' && y.n.k === 'num')) continue;
      add('swaprefs', 1.4, '=' + ser(put(put(root, x.path, y.n), y.path, x.n)), () => `<b>Two numbers have changed places.</b> ${cx.say(x.n, raw)} stands where ${cx.say(y.n, raw)} should be, and the other way round. Swap the two in your formula.`);
    }
    const where = (ctx) => { const rn = roleName(ctx); return rn && ctx.fn ? ` in the <b>${rn}</b> place of ${ctx.fn.name}` : ''; };
    {
      const toks = String(raw[ref]).slice(1).match(/\$?[A-Za-z]\$?\d+(?::\$?[A-Za-z]\$?\d+)?|[A-Za-z][A-Za-z0-9_.]*|\d*\.?\d+(?:e[+-]?\d+)?|<=|>=|<>|[-+*/^(),;%<>=]/gi) || [];
      const base = ser(root), opnd = (t) => /^[\w$.:]+$/.test(t), rule = 'Excel works in a fixed order: first powers (^), then × and ÷, then + and −.';
      if (toks.length >= 3 && toks.length <= 45 && toks.join('') === String(raw[ref]).slice(1).replace(/\s/g, '')) for (let i = 0; i < toks.length; i++) {
        if (!(opnd(toks[i]) || toks[i] === '(' || toks[i] === '-') || (toks[i + 1] === '(' && opnd(toks[i]) && false)) continue;
        if (i > 0 && opnd(toks[i - 1]) && toks[i] === '(') continue; // do not split a function name from its bracket
        let depth = 0;
        for (let j = i; j < toks.length; j++) {
          const t = toks[j];
          if (t === '(') depth++; else if (t === ')') depth--;
          if (depth < 0) break;
          if (depth === 0 && (t === ',' || t === ';')) break;
          if (depth !== 0 || j === i || !(opnd(t) || t === ')' || t === '%')) continue;
          if (toks[j + 1] === '(' && opnd(t)) continue;
          const span = toks.slice(i, j + 1).join(''), txt = '=' + toks.slice(0, i).join('') + '(' + span + ')' + toks.slice(j + 1).join('');
          const a2 = ast(txt); if (!a2) continue;
          const s2 = ser(a2); if (s2 === base) continue;
          add('brackets', 1.3, '=' + s2, () => `<b>Brackets.</b> ${rule} So without brackets Excel does not keep <code>${esc(span)}</code> together. Put it in brackets: <code>${esc(txt)}</code>.`);
        }
      }
    }
    if (!opts.lightOnly) [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([dc, dr]) => {
      let any = 0, bad = false;
      const txt = String(raw[ref]).replace(/(\$?)([A-Za-z])(\$?)(\d+)(?![\d(])/g, (m0, a1, c, a2, r) => {
        const nc = a1 ? c : String.fromCharCode(c.toUpperCase().charCodeAt(0) + dc), nr = a2 ? +r : +r + dr;
        if (nc < 'A' || nc > 'Z' || nr < 1) { bad = true; return m0; }
        if (!a1 && dc || !a2 && dr) any++;
        return a1 + nc + a2 + nr;
      });
      if (bad || any < 2 || !ast(txt) || /:/.test(txt)) return;
      const dirs = dr ? (dr > 0 ? 'one row too high' : 'one row too low') : (dc > 0 ? 'one column too far left' : 'one column too far right');
      add('shift', 1.9, '=' + ser(ast(txt)), () => `<b>The formula points ${dirs}.</b> Every cell it uses is shifted by one. It should be <code>${esc(txt)}</code>. This often happens when a formula is copied or filled from the cell next to it: check each cell it points to.`);
    });
    all.forEach(({ n, path, ctx }) => {
      // the digits of ROUND only say how many decimals to keep: never a place for a finance mistake
      if (ctx.fn && /^ROUND/.test(ctx.fn.name) && ctx.direct && ctx.fn.args[1] === n) return;
      if (n.k === 'fn' && /^ROUND(UP|DOWN)?$/.test(n.name) && n.args.length === 2) add('round', 0.9, mk(path, n.args[0]), () => `<b>Rounded too early.</b> ${n.name}(…, ${esc(ser(n.args[1]))}) cuts the number to ${esc(ser(n.args[1]))} decimals, and every later step then works with the cut number. Keep all decimals in your cells: use <code>${esc(ser(n.args[0]))}</code> without ${n.name}. Round only the number you write down at the end.`);
      const leaf = n.k === 'num' || n.k === 'ref' || (n.k === 'pct' && n.e.k === 'num');
      const v = n.k === 'range' || n.k === 'empty' ? NaN : E(n), role = ctx.direct ? roleName(ctx) : null, inFin = ctx.fn && FINS.includes(ctx.fn.name);
      const D = () => cx.say(n, raw);
      // ----- sign -----
      if ((leaf && ctx.under !== 'neg') || (n.k === 'neg') || (ctx.direct && inFin && n.k !== 'empty' && n.k !== 'range') || ctx.root) {
        const sumRight = ctx.bin && (ctx.bin.op === '+' || ctx.bin.op === '-') && ctx.side === 'r' && !ctx.direct;
        if (!(leaf && n.k === 'num' && n.v === 0) && !sumRight) add('sign', ctx.root ? (n.k === 'bin' && n.op === '-' ? 1.25 : all.some((q) => q.n.k === 'fn' && FINS.includes(q.n.name)) ? 1.1 : 1.8) : inFin && (ctx.direct || ctx.under === 'neg' || n.k === 'neg') ? 1 : 1.7, mk(path, neg(n)), () => {
          if (ctx.root) return `<b>Sign.</b> The size of your result is right, but plus and minus are swapped. ${nodes(root).some((q) => q.n.k === 'fn' && ['PV', 'FV', 'PMT'].includes(q.n.name)) ? 'Excel\'s PV, FV and PMT give a negative number when the other amount is typed as positive. Put a minus in front of the function, or type the amount as a negative number.' : 'Put a minus in front, or turn the subtraction around.'}`;
          if (inFin) { const base = n.k === 'neg' ? n.e : n, isNeg = n.k === 'neg'; return `<b>Sign.</b> ${ctx.fn.name} thinks in money in and money out: money you <b>pay</b> is typed with a minus, money you <b>receive</b> with a plus. ${cx.say(base, raw)}${where(ctx)} ${isNeg ? 'has a minus, but here it must be without the minus' : `needs a minus in front: <code>-${esc(ser(base, 5))}</code>`}.${['RATE', 'NPER'].includes(ctx.fn.name) ? ` ${ctx.fn.name} can only find an answer when the amounts have opposite signs: one is paid, the other is received.` : ''}`; }
          return `<b>Sign.</b> ${cx.say(n.k === 'neg' ? n.e : n, raw)} ${n.k === 'neg' ? 'should not have a minus here' : 'needs a minus in front here'}.`;
        });
      }
      if (leaf && isNum(v)) {
        const isRate = role === 'rate' || role === 'nominal_rate', isN = role === 'nper';
        // ----- percent typed as a whole number -----
        const typedHere = n.k !== 'ref' || (!cx.isFormula(n.v, raw) && !cx.isGivenCell(n.v, raw));
        if (Math.abs(v) >= 0.5 && typedHere) add('pct', 1.5, mk(path, n.k === 'num' ? { k: 'pct', e: n } : B('/', n, N(100))), () => `<b>Percent.</b> ${D()}${where(ctx)} is used as a whole number. A percentage must be typed as ${nf(v)}% or ${nf(v / 100)}. As it stands, Excel reads it as ${nf(v * 100)}%.`);
        if (Math.abs(v) < 0.5 && !opts.lightOnly) add('pct100', 2, mk(path, B('*', n, N(100))), () => `${D()}${where(ctx)} is a decimal here, but this formula works with whole percentage points. Use ${nf(v * 100)} at this place, or change the whole formula to decimals.`);
        const twins = all.filter((q) => q.n.k === n.k && ser(q.n) === ser(n));
        if (twins.length > 1 && twins[0].n === n) {
          const allAt = (f) => '=' + ser(twins.reduce((r0, q) => put(r0, q.path, f(q.n)), root));
          if (Math.abs(v) >= 0.5 && typedHere) add('pct', 1.45, allAt((q) => (q.k === 'num' ? { k: 'pct', e: q } : B('/', q, N(100)))), () => `<b>Percent.</b> ${D()} is used as a whole number, in ${twins.length} places of this formula. A percentage must be typed as ${nf(v)}% or ${nf(v / 100)}. As it stands, Excel reads it as ${nf(v * 100)}%.`);
          if (!opts.lightOnly) numCells.forEach((r2) => { const v2 = V(r2); if (r2 === ref || tight(v2, v) || (n.k === 'ref' && n.v === r2)) return; add('wrongcell', 2.05, allAt(() => R(r2)), () => `<b>Wrong ${n.k === 'ref' ? 'cell' : 'number'}.</b> You used ${D()} in ${twins.length} places of this formula. These places need ${cx.cell(r2, raw)}.`); });
        }
        // ----- rate per period, number of periods -----
        const lbl = cx.label(n.k === 'ref' ? n.v : null, v, raw), ratey = isRate || cx.pctLike(n.k === 'ref' ? n.v : null, v, raw) || /rate|return|yield|interest/i.test(lbl);
        const unit = (m) => new RegExp(PERIOD[m].replace('half-year', 'half|semi'), 'i').test(lbl);
        MS.forEach((m) => {
          const per = PERIOD[m], timey = isN || ctx.exp || /year|period/i.test(lbl);
          if (unit(m)) add('period', 1.3, mk(path, B('/', n, N(m))), () => `<b>Months, days or years?</b> ${D()}${where(ctx)} is a number of ${per}s. This formula counts time in <b>years</b>, like the yearly rate does. Turn it into years first: divide by ${m}.`, { m });
          add('period', isRate ? 1.5 : ratey ? 2 : 2.7, mk(path, B('/', n, N(m))), () => (isRate || Math.abs(v) < 1
            ? `<b>Rate and periods must match.</b> ${D()}${where(ctx)} is a rate for a whole <b>year</b>. But one period here is a ${per}. Divide the yearly rate by ${m}.`
            : `${D()}${where(ctx)} must be divided by ${m} here (there are ${m} ${per}s in a year).`), { m });
          add('period', isN ? 1.5 : timey || ratey ? 2 : 2.7, mk(path, B('*', n, N(m))), () => (isN || ctx.exp
            ? `<b>Count the periods.</b> ${D()}${where(ctx)} is the number of <b>years</b>. But one period here is a ${per}, so you need years × ${m}.`
            : Math.abs(v) < 1 && !isRate ? `${D()}${where(ctx)} is a rate for one ${per}. Here you need the rate for the whole year: × ${m}.`
              : isRate ? `${D()}${where(ctx)} is divided too much: the rate must be ${m} times bigger here. One period here is longer than you think.` : `${D()}${where(ctx)} must be multiplied by ${m} here (there are ${m} ${per}s in a year).`), { m });
        });
        // ----- the wrong number or the wrong cell -----
        if (!opts.lightOnly) {
          const myLabel = cx.label(n.k === 'ref' ? n.v : null, v, raw);
          numCells.forEach((r2) => {
            if (r2 === ref || (n.k === 'ref' && n.v === r2)) return;
            const v2 = V(r2); if (tight(v2, v)) return;
            const near = n.k === 'ref' && (Math.abs(n.v.charCodeAt(0) - r2.charCodeAt(0)) + Math.abs(+n.v.slice(1) - +r2.slice(1)) === 1);
            if (ctx.bin && (ctx.bin.op === '-' || ctx.bin.op === '/') && ser(ctx.side === 'l' ? ctx.bin.r : ctx.bin.l) === r2) return; // x − x or x / x explains nothing
            const like = n.k !== 'ref' && lookalike(v, v2), sameRow = (rowsUsed.has(r2.slice(1)) ? 0.05 : 0) + (cx.isGivenCell(r2, raw) ? 0.1 : 0) - (n.k === 'ref' && cx.isFormula(n.v, raw) && cx.isGivenCell(r2, raw) ? 1 : 0);
            add(like ? 'typo' : 'wrongcell', (like ? 1.5 : near ? 1.8 : 2) - sameRow, mk(path, R(r2)), () => {
              const l2 = cx.label(r2, v2, raw), tg = cx.hit(v2);
              if (like) return `<b>Typing mistake.</b> You typed ${nf(v)}${where(ctx)}. The number is ${cx.cell(r2, raw)}. Click the cell instead of typing the number. Then it cannot go wrong.`;
              return `<b>Wrong ${n.k === 'ref' ? 'cell' : 'number'}.</b> You used ${D()}${where(ctx)}. This place needs ${cx.cell(r2, raw)}${!l2 && tg && tg.text ? `, your result for: ${tg.text}` : ''}.${myLabel && l2 && near ? ' The two cells sit next to each other, so it is easy to click the wrong one.' : ''}`;
            });
          });
          cx.givens.forEach((g) => {
            if (tight(g.v, v) || numCells.some((r2) => tight(V(r2), g.v))) return;
            const like = n.k !== 'ref' && lookalike(v, g.v);
            add(like ? 'typo' : 'wrongnum', like ? 1.5 : 2.2, mk(path, N(g.v)), () => (like
              ? `<b>Typing mistake.</b> You typed ${nf(v)}${where(ctx)}, but the question says ${cx.num(g.v)}.`
              : `<b>Wrong number.</b> You used ${D()}${where(ctx)}. This place needs ${cx.num(g.v)} from the question.`));
          });
          if (n.k !== 'ref') [...strongT, ...cx.softs.map((q) => ({ value: q.v }))].forEach((t) => { if (!tight(t.exact ?? t.value, v) && !cx.givens.some((g) => tight(g.v, v)) && copyOf(v, t.exact ?? t.value)) add('typed', 1.8, mk(path, N(t.exact ?? t.value)), () => `You typed ${nf(v)} into the formula${where(ctx)}. The solution has ${nf(t.exact ?? t.value)} at this point${t.text ? ` (${t.text})` : ''}. Point to the cell with that result instead of typing the number, so no digits are lost.`, { loose: true }); });
        }
      }
      if (ctx.direct && inFin && !leaf && isNum(v) && ['rate', 'nper', 'pmt'].includes(role)) MS.forEach((m) => {
        const per = PERIOD[m];
        if (role !== 'nper') add('period', 1.5, mk(path, B('/', n, N(m))), () => (role === 'rate'
          ? `<b>Rate and periods must match.</b> ${D()}${where(ctx)} is a rate for a whole <b>year</b>. But one period here is a ${per}. Divide the yearly rate by ${m}.`
          : `<b>Payment per period.</b> ${D()}${where(ctx)} is the payment for a whole <b>year</b>. But one period here is a ${per}, so each payment is the yearly amount divided by ${m}.`), { m });
        if (role !== 'pmt') add('period', 1.5, mk(path, B('*', n, N(m))), () => (role === 'nper'
          ? `<b>Count the periods.</b> ${D()}${where(ctx)} is the number of <b>years</b>. But one period here is a ${per}, so you need years × ${m}.`
          : `${D()}${where(ctx)} is divided too much: the rate must be ${m} times bigger here.`), { m });
      });
      if (leaf && isNum(v) && role === 'pmt' && inFin) MS.forEach((m) => add('period', 1.5, mk(path, B('/', n, N(m))), () => `<b>Payment per period.</b> ${D()}${where(ctx)} is the payment for a whole <b>year</b>. But one period here is a ${PERIOD[m]}, so each payment is the yearly amount divided by ${m}.`, { m }));
      // ----- growth that must happen several times -----
      if (n.k === 'bin' && (n.op === '+' || n.op === '-') && n.l.k === 'num' && n.l.v === 1 && !(ctx.bin && ctx.bin.op === '^' && ctx.side === 'l') && !opts.lightOnly) {
        const pw = [...numCells.filter((r2) => { const x = V(r2); return r2 !== ref && Number.isInteger(x) && x >= 2 && x <= 600; }).map((r2) => ({ n: R(r2), s: () => cx.cell(r2, raw), c: 2.3 })), ...[2, 3, 4, 5, 6].map((k) => ({ n: N(k), s: () => String(k), c: 2.6 }))];
        pw.forEach((x) => add('power', x.c, mk(path, B('^', n, x.n)), () => `<b>The growth happens more than once.</b> <code>${esc(ser(n))}</code> is the change over <b>one</b> period. Over several periods it must be raised to a power: <code>(${esc(ser(n))})^${esc(ser(x.n))}</code>, with ${x.s()} as the number of periods.`));
      }
      if (n.k === 'num' && [12, 2, 4, 52, 365, 360].includes(n.v) && !opts.lightOnly) [12, 2, 4, 52, 365].forEach((m) => { if (m !== n.v) add('period', 2, mk(path, N(m)), () => `<b>Wrong number of periods in a year.</b> You used ${n.v}${n.v === 360 ? '' : ` (${PERIOD[n.v]}s in a year)`}. Here the time is counted in ${PERIOD[m]}s, so use ${m}.`); });
      if (leaf && isNum(v) && !ctx.root && !opts.lightOnly && Math.abs(v) < 1 && v !== 0) {
        add('plus1', 2.2, mk(path, B('+', N(1), n)), () => `<b>1 + rate.</b> ${D()}${where(ctx)} is only the rate. This place needs the growth factor <b>1 + rate</b>: <code>(1+${esc(ser(n))})</code>. Dividing or multiplying by the bare rate gives a very different number.`);
        add('oneminus', 2.2, mk(path, B('-', N(1), n)), () => `<b>1 − rate.</b> ${D()}${where(ctx)} is the share that is taken away. This place needs the share that is <b>left</b>: <code>(1-${esc(ser(n))})</code>.`);
      }
      if (ctx.exp && isNum(v) && Math.abs(v) > 1 && !opts.lightOnly) add('root', 1.8, mk(path, B('/', N(1), n)), () => `<b>Root, not power.</b> <code>^${esc(ser(n, 5))}</code> lets the number grow ${nf(v)} times over. Here you go the other way: from the growth over ${nf(v)} periods back to <b>one</b> period. That is a root: <code>^(1/${esc(ser(n, 4, true))})</code>.`);
      if (n.k === 'num' && Number.isInteger(n.v) && n.v >= 2 && n.v <= 60 && !ctx.exp && role !== 'nper' && !opts.lightOnly) [n.v - 1, n.v + 1].forEach((k) => add('count', 2.3, mk(path, N(k)), () => `<b>Count again.</b> You typed ${n.v} in <code>${esc(ser(ctx.bin || ctx.fn || n))}</code>. It should be ${k}. ${ctx.bin && ctx.bin.op === '/' && ctx.side === 'r' ? (k < n.v ? 'For the variance of past returns (a sample) you divide by the number of returns <b>minus 1</b>. For an average, count how many numbers you really added.' : 'Count how many numbers you added: divide by exactly that many.') : 'Count the items or the periods once more.'}`));
      // ----- one period too many or too few -----
      if ((role === 'nper' || ctx.exp) && isNum(v) && Math.abs(v - Math.round(v)) < 1e-9 && !opts.lightOnly) {
        add('offby1', 2, mk(path, B('-', n, N(1))), () => `<b>One period too many.</b> ${D()}${where(ctx)} should be one lower. Count how many periods the money really moves.`);
        add('offby1', 2, mk(path, B('+', n, N(1))), () => `<b>One period too few.</b> ${D()}${where(ctx)} should be one higher. Count how many periods the money really moves.`);
      }
      if (n.k === 'fn') {
        const names = argNames(n.name), fin = FINS.includes(n.name);
        // ----- two arguments in each other's places -----
        for (let i = 0; i < n.args.length; i++) for (let j = i + 1; j < n.args.length; j++) {
          if (n.args[i].k === 'empty' && n.args[j].k === 'empty') continue;
          if (!fin && !['EFFECT', 'NOMINAL', 'POWER', 'LOG', 'NPV', 'ROUND'].includes(n.name)) continue;
          const args = n.args.slice(); [args[i], args[j]] = [args[j], args[i]];
          const ni = n.name === 'NPV' ? (i === 0 ? 'rate' : 'value') : names[i] || `place ${i + 1}`, nj = n.name === 'NPV' ? 'value' : names[j] || `place ${j + 1}`;
          add('swap', 1, mk(path, { ...n, args }), () => `<b>Right numbers, wrong places.</b> ${n.name} reads its numbers in a fixed order: ${sig(n.name)}. You put ${cx.say(n.args[i], raw)} as <b>${ni}</b>${ROLE[ni] ? ` (${ROLE[ni]})` : ''} and ${cx.say(n.args[j], raw)} as <b>${nj}</b>${ROLE[nj] ? ` (${ROLE[nj]})` : ''}. It is the other way round: swap these two.`);
        }
        // ----- the wrong function -----
        FAMILIES.filter((f) => f.includes(n.name)).forEach((f) => f.forEach((g) => {
          if (g === n.name) return;
          add('wrongfn', 1.5, mk(path, { ...n, name: g }), () => `<b>Wrong function.</b> You used <b>${n.name}</b>. ${n.name} gives ${FINDS[n.name] || 'something else'}. This step asks for ${FINDS[g] || 'another thing'}, so use <b>${g}</b>.${fin ? ` The numbers inside the brackets can stay where they are: ${sig(g)}.` : ''}`);
        }));
        if (fin) {
          // ----- payments at the start or the end -----
          const tI = 4, tv = n.args[tI] && n.args[tI].k !== 'empty' ? E(n.args[tI]) : 0;
          const args = n.args.slice(); while (args.length < tI) args.push(N(0));
          args[tI] = N(tv ? 0 : 1);
          add('type', 1.5, mk(path, { ...n, args: tv ? n.args.slice(0, tI) : args }), () => (tv
            ? `<b>When do the payments come?</b> Your ${n.name} ends with type = 1. That tells Excel the payments come at the <b>start</b> of each period. Here they come at the <b>end</b>, so use 0 or leave the last number out.`
            : `<b>When do the payments come?</b> Here the payments come at the <b>start</b> of each period. Excel assumes the end unless you say so. Add 1 as the fifth number (type): ${sig(n.name)}.`));
          // ----- a number that should not be there -----
          if (!opts.lightOnly) [2, 3].forEach((i) => { if (n.args[i] && n.args[i].k !== 'empty' && E(n.args[i]) !== 0 && n.args.some((q, k) => k >= 2 && k <= 3 && k !== i && q.k !== 'empty')) { const a2 = n.args.slice(); a2[i] = N(0); add('extra', 2, mk(path, { ...n, args: a2 }), () => `<b>One number too many.</b> ${cx.say(n.args[i], raw)} sits in the <b>${names[i]}</b> place of ${n.name} (${ROLE[names[i]]}). In this step there is no such amount, so put 0 there.`); } });
        }
        // ----- NPV with year 0 inside, ranges one cell off -----
        if (n.name === 'NPV' && n.args.length >= 2) {
          const first = n.args[1];
          if (first.k === 'range' && first.a[0] === first.b[0] && +first.a.slice(1) < +first.b.slice(1)) {
            const c = first.a[0], r1 = +first.a.slice(1), rest = { k: 'range', a: c + (r1 + 1), b: first.b };
            const a2 = n.args.slice(); a2[1] = r1 + 1 === +first.b.slice(1) ? R(first.b) : rest;
            add('npv0', 1.2, mk(path, B('+', { ...n, args: a2 }, R(c + r1))), () => `<b>Year 0 is inside NPV.</b> Excel's NPV thinks the first number in the range arrives after <b>one year</b>. Your range ${ser(first)} starts with ${cx.cell(c + r1, raw)}, the amount of today. So every amount is moved back one year too many. Start the range one cell later and add today's amount outside: <code>=NPV(rate, ${ser(a2[1])}) + ${c + r1}</code>.`);
          } else if (first.k !== 'range' && n.args.length >= 3) {
            add('npv0', 1.2, mk(path, B('+', { ...n, args: [n.args[0], ...n.args.slice(2)] }, first)), () => `<b>Year 0 is inside NPV.</b> Excel's NPV thinks its first amount arrives after <b>one year</b>. You put ${cx.say(first, raw)}, the amount of today, as the first one. Keep it outside: <code>=NPV(rate, later years) + year 0</code>.`);
          }
        }
        n.args.forEach((ar, i) => {
          if (ar.k !== 'range') return;
          const c1 = ar.a[0], c2 = ar.b[0], r1 = +ar.a.slice(1), r2 = +ar.b.slice(1);
          if (c1 !== c2 || r1 > r2) return;
          const tryR = (na, nb, txt) => { if (na < 1 || nb < na) return; const a2 = n.args.slice(); a2[i] = na === nb ? R(c1 + na) : { k: 'range', a: c1 + na, b: c1 + nb }; add('range', nb - na < r2 - r1 ? 2.4 : 1.6, mk(path, { ...n, args: a2 }), () => `<b>The range is one cell off.</b> ${n.name} uses <code>${ser(ar)}</code>. ${txt(c1 + na, c1 + nb)}${n.name === 'IRR' ? ' IRR needs every cash flow, also the amount paid at the start (year 0).' : ''}`); };
          tryR(r1 - 1, r2, (x) => `It leaves out ${cx.cell(x, raw)}. Start the range one cell earlier: <code>${c1 + (r1 - 1)}:${ar.b}</code>.`);
          tryR(r1 + 1, r2, (x, y) => `It also takes in ${cx.cell(ar.a, raw)}, and that cell does not belong to it. Use <code>${x === y ? x : x + ':' + y}</code>.`);
          tryR(r1, r2 + 1, (x, y) => `It stops one cell too early and leaves out ${cx.cell(y, raw)}. Use <code>${ar.a}:${y}</code>.`);
          tryR(r1, r2 - 1, (x, y) => `It goes one cell too far and takes in ${cx.cell(ar.b, raw)}. Use <code>${x === y ? x : x + ':' + y}</code>.`);
        });
        // ----- a function too many -----
        if (n.args.length === 1 && n.args[0].k !== 'range' && !opts.lightOnly) add('unwrap', 2, mk(path, n.args[0]), () => `<b>${n.name} should not be here.</b> ${n.name} gives ${FINDS[n.name] || 'another number'}. This step needs the number inside it as it is: <code>${esc(ser(n.args[0]))}</code>.`);
      }
      if (n.k === 'bin') {
        const L = () => cx.say(n.l, raw), Rr = () => cx.say(n.r, raw);
        // ----- wrong order -----
        if (n.op === '-') add('order', 1.2, mk(path, B('-', n.r, n.l)), () => `<b>Subtraction the wrong way round.</b> You take ${L()} minus ${Rr()}. It must be ${Rr()} minus ${L()}.`);
        if (n.op === '/') add('order', 1.2, mk(path, B('/', n.r, n.l)), () => `<b>Division the wrong way round.</b> You divide ${L()} by ${Rr()}. It must be ${Rr()} divided by ${L()}.`);
        // ----- wrong operator -----
        const alt = { '+': ['-', '*'], '-': ['+', '/'], '*': ['/', '+', '^'], '/': ['*', '-'], '^': ['*'] }[n.op] || [];
        const word = { '+': 'add', '-': 'subtract', '*': 'multiply', '/': 'divide', '^': 'raise to a power' };
        alt.forEach((op, k) => add('op', op === '^' || n.op === '^' ? 1.6 : k ? 2.2 : 1.6, mk(path, B(op, n.l, n.r)), () => (op === '^'
          ? `<b>Multiplying is not the same as growing.</b> In <code>${esc(ser(n))}</code> you multiply by ${Rr()}. Money that grows every period needs a <b>power</b> (^): <code>${esc(ser(B(op, n.l, n.r)))}</code>. Times ${nf(E(n.r))} would add the same amount each period. To the power ${nf(E(n.r))} lets the interest earn interest too.`
          : `<b>Wrong operation.</b> In <code>${esc(ser(n))}</code> you ${word[n.op]}. Here you must ${word[op]}: <code>${esc(ser(B(op, n.l, n.r)))}</code>.`)));
        if (n.op === '*' && !opts.lightOnly) [[n.l, n.r], [n.r, n.l]].forEach(([x, y]) => { if (y.k === 'bin' && y.op === '+' && y.l.k === 'num' && y.l.v === 1) add('addpts', 1.8, mk(path, B('+', x, y.r)), () => `<b>Add, do not multiply.</b> <code>${esc(ser(n))}</code> makes ${cx.say(x, raw)} bigger by ${cx.say(y.r, raw)} <b>of itself</b>. Here ${cx.say(y.r, raw)} must simply be added on top: <code>${esc(ser(B('+', x, y.r)))}</code>.`); });
        // ----- a part too many -----
        if (!opts.lightOnly && PREC[n.op] >= 2) {
          add('dropr', 2.2, mk(path, n.l), () => `<b>One part too many.</b> In <code>${esc(ser(n))}</code> the part <code>${n.op}${esc(ser(n.r, PREC[n.op], true))}</code> (${Rr()}) should not be there in this step.`);
          if (n.op === '+' || n.op === '*') add('dropl', 2.4, mk(path, n.r), () => `<b>One part too many.</b> In <code>${esc(ser(n))}</code> the part ${L()} should not be there in this step.`);
        }
      }
      // ----- a missing step around the whole formula or around one part of a sum -----
      const factor = !ctx.root && ctx.bin && (ctx.bin.op === '*' || ctx.bin.op === '/') && (n.k === 'ref' || n.k === 'num');
      const term = ctx.root || (ctx.bin && (ctx.bin.op === '+' || ctx.bin.op === '-')) || (ctx.direct && ctx.fn) || factor;
      if (term && !opts.lightOnly && n.k !== 'range' && n.k !== 'empty' && isNum(v)) {
        const me = ctx.root ? 'your result' : `the part <code>${esc(ser(n))}</code>`, Me = ctx.root ? 'Your result' : `The part <code>${esc(ser(n))}</code>`;
        const W = (kind, cost, nn, say, xr) => (isNum(v) && [0, 1, -1].includes(v) && kind !== 'max0') ? null : add(kind, cost + (ctx.root ? 0 : 0.3), mk(path, nn), say, { wrap: true, risky: !!xr, inner: !ctx.root });
        const one = N(1);
        if (!factor) {
        W('minus1', 2, B('-', n, one), () => `<b>Subtract 1 at the end.</b> ${Me} is a growth factor like 1.08. It says how many times bigger the money gets. The rate is only the part above 1, so take away 1.`);
        W('plus1', 2.2, B('+', n, one), () => `<b>Add 1.</b> ${Me} is a rate like 0.08. This place needs the growth factor 1 + rate, like 1.08.`);
        W('oneminus', 2.2, B('-', one, n), () => `<b>You found the other part.</b> ${Me} and the right number add up to 1. Take 1 minus ${me}.`);
        W('inverse', 2.2, B('/', one, n), () => `<b>Upside down.</b> ${Me} is the right fraction turned upside down. Swap what is above and below the division.`);
        if (ctx.root && v < 0) W('max0', 2, { k: 'fn', name: 'MAX', args: [n, N(0)] }, () => `<b>Never below zero.</b> Your result is negative. But nobody is forced to use an option that loses money: then it is simply worth 0. Take the larger of your result and 0: <code>=MAX(${esc(ser(n))}, 0)</code>.`);
        if (ctx.root && n.k === 'bin' && n.op === '+') { let k = 1, q = n; while (q.k === 'bin' && q.op === '+') { k++; q = q.l; } W('avg', 2, B('/', n, N(k)), () => `<b>An average also divides.</b> You added ${k} numbers. For their average, divide the sum by ${k}: <code>=(${esc(ser(n))})/${k}</code>.`); }
        W('sqrt', 2, { k: 'fn', name: 'SQRT', args: [n] }, () => `<b>Take the square root.</b> ${Me} is a <b>variance</b> (squared numbers). The standard deviation is its square root: <code>=SQRT(…)</code>.`);
        W('square', 2.2, B('^', n, N(2)), () => `<b>Square it.</b> ${Me} is a standard deviation. This place needs the variance, which is the standard deviation squared (^2).`);
        MS.forEach((m) => { if (!cx.mOK(m)) return; W('times', 2.4, B('*', n, N(m)), () => `<b>Make it yearly.</b> ${Me} is for one ${PERIOD[m]}. Multiply by ${m} to get the number for a whole year.`); W('div', 2.4, B('/', n, N(m)), () => `<b>Too big by a factor ${m}.</b> ${Me} is for a whole year. Divide by ${m} to get it for one ${PERIOD[m]}.`); });
        if (ctx.root) { W('x100', 2.4, B('/', n, N(100)), () => `<b>100 times too big.</b> Your result is in whole percentage points. Type rates as 6% or 0.06 inside the formula, not as 6.`); }
        }
        const xs = [...numCells.filter((r2) => r2 !== ref).map((r2) => ({ n: R(r2), v: V(r2), s: () => cx.cell(r2, raw), ref: r2 })), ...cx.givens.filter((g) => !numCells.some((r2) => tight(V(r2), g.v))).map((g) => ({ n: N(g.v), v: g.v, s: () => cx.num(g.v) }))];
        const mine = new Set(refsOf(n)), mineAll = new Set(refsOf(root));
        if (!factor || ctx.bin.op === '*') {
          const rates = numCells.filter((r2) => r2 !== ref && !cx.isFormula(r2, raw) && cx.pctLike(r2, V(r2), raw) && Math.abs(V(r2)) < 1 && V(r2) !== 0).slice(0, 5);
          const times = [...numCells.filter((r2) => r2 !== ref && V(r2) > 0 && V(r2) <= 600 && !cx.pctLike(r2, V(r2), raw)).slice(0, 24).map((r2) => ({ n: R(r2), int: Number.isInteger(V(r2)) && V(r2) >= 2 })), ...[2, 3, 4, 5].map((k) => ({ n: N(k), int: true, lit: true }))];
          rates.forEach((rr) => times.forEach((tt) => {
            const rt = B('*', R(rr), tt.n), why = () => `with ${cx.cell(rr, raw)} as the rate and ${tt.lit ? tt.n.v : cx.cell(tt.n.v, raw)} as the time`;
            if (!tt.lit) {
              W('expdisc', 2.3, B('*', n, { k: 'fn', name: 'EXP', args: [neg(rt)] }), () => `<b>Bring it back to today.</b> ${Me} is money at a <b>later</b> date. It is worth less today. With continuous interest you move it back by multiplying with e^(−rate × time): <code>${esc(ser(n, 3))}*EXP(-${esc(ser(rt))})</code>, ${why()}.`);
              W('expgrow', 2.4, B('*', n, { k: 'fn', name: 'EXP', args: [rt] }), () => `<b>Move it forward in time.</b> ${Me} is money of <b>today</b>. This place needs the amount at the later date. With continuous interest you multiply with e^(rate × time): <code>${esc(ser(n, 3))}*EXP(${esc(ser(rt))})</code>, ${why()}.`);
            }
            if (tt.int) {
              const f = B('^', B('+', one, R(rr)), tt.n);
              W('discN', 2.35, B('/', n, f), () => `<b>Bring it back to today.</b> ${Me} is money at a <b>later</b> date. Move it back in time: divide by (1 + rate) once for every period, <code>${esc(ser(n, 3))}/${esc(ser(f, 4))}</code>, ${why()}.`);
              W('growN', 2.35, B('*', n, f), () => `<b>Move it forward in time.</b> ${Me} is money of an <b>earlier</b> date. Let it grow: multiply by (1 + rate) once for every period, <code>${esc(ser(n, 3))}*${esc(ser(f, 4))}</code>, ${why()}.`);
            }
          }));
        }
        xs.forEach((x) => {
          if (x.ref && cx.isFormula(x.ref, raw) && !ctx.root && !ctx.direct && !factor) return;
          if (factor && (mineAll.has(x.ref) || tight(x.v, v))) return;
          const X = x.s, small = Math.abs(x.v) < 1;
          W('add', 2.3, B('+', n, x.n), () => `<b>A part is missing.</b> ${X()} must still be added to ${me}${factor ? `, before you multiply or divide: <code>(${esc(ser(n))}+${esc(ser(x.n))})</code>` : ''}.`, round(x.v));
          W('rsub', 2.4, B('-', x.n, n), () => `<b>A part is missing.</b> This place needs ${X()} minus ${ctx.root ? 'your result' : `<code>${esc(ser(n))}</code>`}: <code>${esc(ser(B('-', x.n, n)))}</code>.`, round(x.v));
          if (factor) { W('sub', 2.3, B('-', n, x.n), () => `<b>A part is missing.</b> ${X()} must still be subtracted from ${me}, before you multiply or divide: <code>(${esc(ser(n))}-${esc(ser(x.n))})</code>.`, round(x.v)); return; }
          W('sub', 2.3, B('-', n, x.n), () => `<b>A part is missing.</b> ${X()} must still be subtracted from ${me}.`, round(x.v));
          W('mul', 2.3, B('*', n, x.n), () => `<b>A step is missing.</b> ${Me} must still be multiplied by ${X()}.`, round(x.v));
          W('divx', 2.3, B('/', n, x.n), () => `<b>A step is missing.</b> ${Me} must still be divided by ${X()}.`, round(x.v));
          if (small && !mine.has(x.ref)) {
            W('grow', 2.3, B('*', n, B('+', one, x.n)), () => `<b>One step is missing.</b> ${Me} must still be multiplied by (1 + ${X()}). That moves the amount one period forward, or lets it grow one more time.`);
            W('disc', 2.3, B('/', n, B('+', one, x.n)), () => `<b>One step is missing.</b> ${Me} must still be divided by (1 + ${X()}). That moves the amount one period back in time.`);
            W('untax', 2.3, B('/', n, B('-', one, x.n)), () => `<b>One step is missing.</b> ${Me} must still be divided by (1 − ${X()}). ${Me} is what is left <b>after</b> this share is taken away. To get back to the amount before, divide by (1 − the share).`);
            W('tax', 2.3, B('*', n, B('-', one, x.n)), () => `<b>One step is missing.</b> ${Me} must still be multiplied by (1 − ${X()}). ${/tax/i.test(cx.label(x.ref, x.v, raw)) ? 'Tax takes this share away. What is left is the share (1 − tax rate).' : 'Only the part that is left after taking this share away counts here.'}`);
          }
        });
      }
    });
  });
  // the same mistake repeated in cells that are built the same way (a column of yearly rows, for example)
  const groups = {};
  chain.forEach((ref) => { if (cx.isFormula(ref, raw) && ast(raw[ref])) (groups[shapeOf(ast(raw[ref]))] ||= []).push(ref); });
  Object.values(groups).filter((g) => g.length >= 2 && g.length <= 12).forEach((g) => {
    const by = g.map((ref) => out.filter((e) => e.ref === ref && e.tags));
    if (by.some((l) => !l.length)) return;
    by[0].forEach((e0) => {
      const mates = by.slice(1).map((l) => l.find((e) => e.kind === e0.kind && (e.tags[0] === e0.tags[0] || e.tags[1] === e0.tags[1])));
      if (mates.some((m) => !m)) return;
      const set = { ...e0.set }; mates.forEach((m) => Object.assign(set, m.set));
      const others = g.slice(1);
      out.push({ ...e0, set, cost: e0.cost + 0.05, also: others, say: () => `${e0.say()} <b>The same mistake is in ${others.length === 1 ? 'cell' : 'cells'} ${others.join(', ')}.</b> ${others.length === 1 ? 'It is' : 'They are'} built the same way, so fix ${others.length === 1 ? 'it' : 'them'} too.` });
    });
  });
  return out;
}

// ---------- the search ----------
const apply = (raw, e) => ({ ...raw, ...e.set });
export function findFixes(cx, budgetMs = 700 * (globalThis.__XP_SLOW || 1)) {
  const t0 = Date.now(), over = () => Date.now() - t0 > budgetMs;
  const ok = (raw, loose) => { const v = val(raw, cx.ansRef); return loose ? cx.okLoose(v) : cx.okAns(v); };
  const rank = (e) => e.cost + (e.ref === cx.ansRef ? 0 : 0.5);
  const best = (list) => list.slice().sort((x, y) => rank(x) - rank(y))[0];
  // with several mistakes at once there is more room for a lucky match, so only solid repairs may be combined
  const solid = (e) => !e.risky && !e.loose && !['wrongnum', 'dropr', 'dropl', 'pct100', 'count', 'typed'].includes(e.kind);
  // a missing step that brings in one more cell fits many answers, so in a pair it needs a very plain partner
  const loosew = (e) => e.wrap && !['minus1', 'plus1w', 'oneminus', 'max0', 'sqrt', 'sq', 'inv'].includes(e.kind);
  const free = (e) => ['wrongcell', 'swaprefs', 'shift', 'typo'].includes(e.kind);
  // a second, independent check: the repaired helper cell now shows a value of the solution
  const twice = (raw, e) => e.ref !== cx.ansRef && !cx.hit(val(raw, e.ref)) && (cx.hit(val(apply(raw, e), e.ref)) || {}).strong;
  // an answer like "2 projects" is a count: many wrong sheets give it by luck, so one check is not enough
  const weak = Number.isInteger(cx.a.value) && Math.abs(cx.a.value) <= 20 && chainOf(cx.raw, cx.ansRef).some((r) => /\b(IF|MAX|MIN|COUNT)\(|[<>]/i.test(String(cx.raw[r])));
  const single = (raw, depth) => {
    const eds = editsOf(cx, raw).filter((e) => depth === 0 || solid(e));
    let hits = eds.filter((e) => ok(apply(raw, e), e.loose) && !(e.risky && e.inner && e.ref !== cx.ansRef));
    // an answer of exactly 0 is easy to hit by luck: only plain repairs count
    if (Math.abs(cx.a.value) < 1e-9) hits = hits.filter((e) => e.kind === 'max0' || (!e.wrap && !['wrongcell', 'wrongnum', 'shift', 'swaprefs', 'typed', 'dropl', 'dropr'].includes(e.kind)));
    const sure = hits.filter((e) => twice(raw, e));
    if (weak) hits = hits.filter((e) => sure.includes(e) || e.cost <= 1.3);
    return { eds, hit: sure.length ? { ...best(sure), sure: true } : hits.length ? best(hits) : null };
  };
  function search(raw, depth) {
    if (ok(raw)) return [];
    const { eds, hit } = single(raw, depth);
    if (hit) return [hit];
    if (depth >= 3 || over() || weak) return null;
    // one change makes a helper cell show a value of the solution: take it and go on from there
    const order = chainOf(raw, cx.ansRef), inter = [], per = {};
    eds.forEach((e) => {
      if (e.ref === cx.ansRef || !solid(e) || cx.hit(val(raw, e.ref))) return;
      const t = cx.hit(val(apply(raw, e), e.ref));
      if (t && t.strong) inter.push({ ...e, target: t });
    });
    inter.sort((x, y) => order.indexOf(x.ref) - order.indexOf(y.ref) || x.cost - y.cost);
    for (const e of inter) {
      if ((per[e.ref] = (per[e.ref] || 0) + 1) > 2 || over()) continue;
      const rest = search(apply(raw, e), depth + 1);
      if (rest && rest.every(solid)) return [e, ...rest];
    }
    return null;
  }
  const score = (e) => rank(e) + (e.risky ? 0.6 : 0) + (e.guess ? 0.3 : 0);
  const cheap = (f) => f && (f.length > 1 || f[0].sure || score(f[0]) <= 2.45);
  let fixes = search(cx.raw, 0), done = !!fixes;
  // two small changes at the same time: collect what works and keep the simplest pair
  if (!cheap(fixes) && !over() && !weak) {
    const first = editsOf(cx, cx.raw).filter((e) => e.cost <= 2.05 && !e.wrap && solid(e)).sort((x, y) => x.cost - y.cost), pairs = [];
    for (const e1 of first) {
      if (over() || (pairs.length >= 12 && e1.cost > 1.6)) break;
      const r1 = apply(cx.raw, e1);
      for (const e2 of editsOf(cx, r1).filter((e) => e.cost <= (e1.cost <= 1.6 ? 2.45 : 2.05) && (e1.cost <= 1.6 || !e.wrap) && solid(e) && !(free(e1) && free(e)) && !(loosew(e) && e1.cost > 1.3) && !(loosew(e1) && e.cost > 1.3))) if (ok(apply(r1, e2))) pairs.push([e1, e2]);
    }
    const tot = (pr) => rank(pr[0]) + rank(pr[1]) - (pr[0].ref === pr[1].ref ? 0 : 0.5);
    if (pairs.length) { const bp = pairs.sort((x, y) => tot(x) - tot(y))[0]; if (!fixes || tot(bp) < score(fixes[0]) - 0.3) { fixes = bp; done = true; } }
  }
  // nothing leads all the way: keep a single safe finding about a helper cell
  let partial = null;
  if (!fixes) {
    const cand = editsOf(cx, cx.raw).filter((e) => e.ref !== cx.ansRef && e.cost <= 2 && !e.wrap && e.kind !== 'shift' && !/\b(IF|MAX|MIN)\(/i.test(String(cx.raw[e.ref])) && solid(e) && !cx.hit(val(cx.raw, e.ref)))
      .map((e) => ({ ...e, target: cx.hit(val(apply(cx.raw, e), e.ref)) })).filter((e) => e.target && e.target.strong);
    if (cand.length) partial = best(cand);
  }
  if (fixes) { const order = chainOf(cx.raw, cx.ansRef); fixes = fixes.map((f, i) => ({ f, i })).sort((x, y) => order.indexOf(x.f.ref) - order.indexOf(y.f.ref) || x.i - y.i).map((x) => x.f); }
  return { fixes: fixes || [], done, partial };
}

// a repaired formula made plain for a beginner: x*1, x/1, x+0, x+B3-B3, -1+1, AVERAGE(x, x) and (2*6) go away.
// The caller checks that the cell still gives the same number.
export function tidy(raw) {
  const t = ast(raw); if (!t) return raw;
  const isN = (n, v) => n && n.k === 'num' && n.v === v;
  const key = (n) => ser(n);
  const go = (n) => {
    if (!n) return n;
    if (n.k === 'bin') {
      const l = go(n.l), r = go(n.r);
      if (l.k === 'num' && r.k === 'num' && (n.op === '*' || n.op === '+' || n.op === '-')) { const v = n.op === '*' ? l.v * r.v : n.op === '+' ? l.v + r.v : l.v - r.v; if (v >= 0 && Number.isInteger(v)) return { k: 'num', v }; }
      if (n.op === '*' && isN(r, 1)) return l;
      if (n.op === '*' && isN(l, 1)) return r;
      if (n.op === '/' && isN(r, 1)) return l;
      if ((n.op === '+' || n.op === '-') && isN(r, 0)) return l;
      if (n.op === '+' && isN(l, 0)) return r;
      // (x - a) + a, (x + a) - a, (x - 1) + 1
      if ((n.op === '+' || n.op === '-') && l.k === 'bin' && (l.op === '+' || l.op === '-') && l.op !== n.op && key(l.r) === key(r)) return l.l;
      // x + (a - a)
      if ((n.op === '+' || n.op === '-') && r.k === 'bin' && r.op === '-' && key(r.l) === key(r.r)) return l;
      // x + -y, x - -y
      if ((n.op === '+' || n.op === '-') && r.k === 'neg') return { ...n, op: n.op === '+' ? '-' : '+', l, r: r.e };
      // x * a / a
      if (n.op === '/' && l.k === 'bin' && l.op === '*' && key(l.r) === key(r)) return l.l;
      return { ...n, l, r };
    }
    if (n.k === 'neg') { const e = go(n.e); return e.k === 'neg' ? e.e : { ...n, e }; }
    if (n.k === 'pct') return { ...n, e: go(n.e) };
    if (n.k === 'fn') {
      const args = n.args.map(go);
      if ((n.name === 'AVERAGE' || n.name === 'MAX' || n.name === 'MIN') && args.length >= 2 && args.every((x) => x.k !== 'range' && key(x) === key(args[0]))) return args[0];
      return { ...n, args };
    }
    return n;
  };
  try { return '=' + ser(go(t)); } catch (_) { return raw; }
}
