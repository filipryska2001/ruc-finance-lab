// "Explain my mistake", part 2: line the student's cells up with a model solution sheet.
// Each exercise has a reference sheet (js/refs/l<n>.js): the solution worked out step by step in cells, with a
// plain name for every step. We compare the student's cells with those steps:
//  1. a student cell whose value equals a step of the model is right;
//  2. otherwise we try to put a piece of the model (a step, or a part of a step) in place of a piece of the
//     student's formula. A change only counts when the student's own sheet then gives the right answer,
//     so every finding is checked on the real sheet, never guessed;
//  3. the student's piece and the model's piece are compared to say in plain words what is different:
//     a missing step, a part too many, the wrong number, the wrong operation, or a different method.
import { SheetModel, parseLiteral } from './sheet.js';
import { esc } from './core.js';
import { ast, ser, nodes, put, refsOf, chainOf, nf, dataOf } from './diagnose.js';

const isNum = (v) => typeof v === 'number' && isFinite(v);
const same = (u, v, rel = 1e-8) => isNum(u) && isNum(v) && Math.abs(u - v) <= rel * Math.max(1e-6, Math.abs(v));
const R = (v) => ({ k: 'ref', v });
const isRefCell = (s) => /^[A-Z]{1,2}\d+$/.test(s);

// a sheet where some cells can be given as a ready formula tree
class Sheet extends SheetModel {
  constructor(raw, over = {}) { super(null); this.raw = raw; this.over = over; }
  value(ref, stack = new Set()) {
    if (ref in this.cache) return this.cache[ref];
    if (stack.has(ref)) { const e = new Error('#CIRC!'); e.code = '#CIRC!'; throw e; }
    const raw = this.raw[ref];
    let out;
    const tree = this.over[ref] || (raw !== undefined && String(raw)[0] === '=' ? ast(raw) : null);
    if (tree) {
      stack.add(ref);
      try { out = this.evalAst(tree, stack); if (Array.isArray(out)) out = out[0]; if (typeof out === 'number' && !isFinite(out)) out = { error: '#NUM!' }; }
      catch (e) { out = { error: e.code || '#ERROR!' }; }
      stack.delete(ref);
    } else if (raw === undefined || raw === '') out = '';
    else if (String(raw)[0] === '=') out = { error: '#ERROR!' };
    else out = parseLiteral(raw);
    this.cache[ref] = out;
    return out;
  }
  num(ref) { try { const v = this.value(ref); return isNum(v) ? v : NaN; } catch (_) { return NaN; } }
  ev(n) { try { const v = this.evalAst(n, new Set()); return Array.isArray(v) ? NaN : v === undefined ? 0 : isNum(v) ? v : NaN; } catch (_) { return NaN; } }
}
const size = (n) => nodes(n).length;
// a formula tree written with numbers in place of cells: B1*(1+B2*B3) -> 5,500*(1+10.5%*33)
export function numText(n, S, pct = () => false) {
  const sub = (q) => {
    if (!q) return q;
    if (q.k === 'ref') { const v = S.num(q.v); return isNum(v) ? { k: 'ref', v: nf(v, pct(q.v, v)).replace(/,/g, '\u0001') } : q; }
    if (q.k === 'range') return q;
    if (q.k === 'bin') return { ...q, l: sub(q.l), r: sub(q.r) };
    if (q.k === 'neg' || q.k === 'pct') return { ...q, e: sub(q.e) };
    if (q.k === 'fn') return { ...q, args: q.args.map(sub) };
    return q;
  };
  return ser(sub(n)).replace(/, ?/g, '; ').replace(/\u0001/g, ',').replace(/\*/g, ' × ').replace(/\//g, ' / ');
}
// put a formula tree in place of every reference to one cell (null when the cell sits inside a range)
const subst = (n, c, t) => {
  if (!n) return n;
  if (n.k === 'ref') return n.v === c ? t : n;
  if (n.k === 'range') return refsOf(n).includes(c) ? null : n;
  if (n.k === 'bin') { const l = subst(n.l, c, t), r = subst(n.r, c, t); return l && r ? { ...n, l, r } : null; }
  if (n.k === 'neg' || n.k === 'pct') { const e = subst(n.e, c, t); return e ? { ...n, e } : null; }
  if (n.k === 'fn') { const args = n.args.map((x) => subst(x, c, t)); return args.every(Boolean) ? { ...n, args } : null; }
  return n;
};

// ---------- words ----------
const OPW = { '+': 'add', '-': 'subtract', '*': 'multiply', '/': 'divide', '^': 'raise to a power' };
const stepName = (t) => { const s = String(t || ''); const i = s.indexOf(':'); return i > 0 && i < 60 ? s.slice(0, i) : s; };
const stepHow = (t) => { const s = String(t || ''); const i = s.indexOf(':'); return i > 0 && i < 60 ? s.slice(i + 1).trim() : ''; };

// severity of a finding: a wrong method or a missing step is a bigger mistake than a wrong sign
export const SEVERITY = {
  method: 5, wrongfn: 4.5, missing: 4.4, extra: 4.2, dropr: 4.2, dropl: 4.2, add: 4.4, sub: 4.4, mul: 4.4, divx: 4.4, rsub: 4.4, grow: 4.4, disc: 4.4, tax: 4.4, untax: 4.4,
  minus1: 4.3, plus1: 4.3, oneminus: 4.3, inverse: 4.3, sqrt: 4.3, square: 4.3, avg: 4.3, max0: 4.3, discN: 4.4, growN: 4.4, expdisc: 4.4, expgrow: 4.4, power: 4.3, addpts: 4.3,
  unwrap: 4.2, round: 2.5, npv0: 4, times: 3.8, div: 3.8, x100: 2, root: 3.8, input: 3.5, wrongcell: 3.5, wrongnum: 3.5, swaprefs: 3.2, shift: 3.2, range: 3.5, period: 3.4, type: 3.2,
  offby1: 3.2, count: 3.2, op: 3.6, order: 3.4, brackets: 3, extraarg: 3, swap: 3, pct: 2, pct100: 2, typo: 1.5, typed: 1.5, sign: 1,
};
export const sev = (kind) => SEVERITY[kind] ?? 3;

// ---------- the values a model solution reaches: every step and every part of a step ----------
export function modelValues(data, ref) {
  const M = new Sheet({ ...data, ...ref.cells }), out = [];
  const add = (v) => { if (isNum(v)) out.push(v); };
  Object.keys(ref.cells).forEach((c) => { const root = ast(ref.cells[c]); if (root) nodes(root).forEach(({ n }) => {
    if (n.k === 'range' || n.k === 'empty') return;
    add(M.ev(n));
    if (n.k !== 'fn') return;
    // the parts a student may work out in cells of their own
    const A = n.args.map((x) => (x.k === 'range' ? refsOf(x).map((q) => M.num(q)) : M.ev(x)));
    if (n.name === 'NPV' && isNum(A[0])) { const r = A[0], cf = A.slice(1).flat(); let sum = 0; cf.forEach((x, i) => { const t = x / Math.pow(1 + r, i + 1); add(t); sum += t; add(sum); add(Math.pow(1 + r, i + 1)); add(1 / Math.pow(1 + r, i + 1)); }); }
    if (n.name === 'EFFECT' && isNum(A[0]) && isNum(A[1])) { add(A[0] / A[1]); add(1 + A[0] / A[1]); add(Math.pow(1 + A[0] / A[1], A[1])); }
    if (['PV', 'FV', 'PMT'].includes(n.name) && isNum(A[0]) && isNum(A[1])) { add(1 + A[0]); add(Math.pow(1 + A[0], A[1])); add(1 / Math.pow(1 + A[0], A[1])); add(Math.pow(1 + A[0], A[1]) - 1); add(1 - 1 / Math.pow(1 + A[0], A[1])); }
    if (n.name === 'IRR') { const cf = A.flat(); let s2 = 0; cf.forEach((x) => { s2 += x; add(s2); }); }
  }); });
  return out;
}
export { Sheet };
// how many cells on the way to the answer are not in line with the model, after a set of changes
// a helper cell that adds nothing: its number is just the number of a cell it points to (=D2, =B3*1, =D1^1).
// That is the mark of a skipped step, even though the number itself is one the model reaches.
// A plain copy of a given number (=B4) is fine: many solutions copy the data into a column.
export function idle(S, c, data, ref = null, strong = false) {
  const r = S.raw[c], t = S.over && S.over[c] ? S.over[c] : typeof r === 'string' && r[0] === '=' ? ast(r) : null;
  if (!t) return false;
  // a plain copy of a given number: fine when the model copies it too, a skipped step when it never does
  if (t.k === 'ref' && data[t.v] !== undefined) return !strong && !!ref && !Object.values(ref.cells).some((f) => String(f).replace(/\$/g, '').replace(/\s/g, '').toUpperCase() === '=' + t.v);
  if (t.k === 'ref') return !strong && t.v !== c;
  // a step that does nothing: x*1, x/1, x^1, x+0, x-0
  const unit = (n) => n && n.k === 'num' && n.v;
  return t.k === 'bin' && (((t.op === '*' || t.op === '/' || t.op === '^') && unit(t.r) === 1) || (t.op === '*' && unit(t.l) === 1) || ((t.op === '+' || t.op === '-') && t.r.k === 'num' && t.r.v === 0));
}
export function badAfter(raw, set, data, ref, ansRef) {
  try {
    const S = new Sheet({ ...raw, ...set }), mvals = modelValues(data, ref), out = [], seen = new Set();
    (function go(c) { if (seen.has(c)) return; seen.add(c); const r = S.raw[c]; if (typeof r === 'string' && r[0] === '=') { const t = ast(r); if (t) refsOf(t).forEach(go); } if (r !== undefined) out.push(c); })(ansRef);
    return out.filter((c) => c !== ansRef && !(data[c] !== undefined && String(S.raw[c]) === String(data[c])) && (idle(S, c, data, ref, true) || !mvals.some((q) => same(q, S.num(c))))).length;
  } catch (_) { return 99; }
}

// how far a repaired sheet is from the model: upstream cells that match no model step, plus parts of the
// changed formulas whose value is no number the model reaches. A lucky repair (the answer comes out right
// by chance) usually leaves such odd parts behind; the real fix does not.
// a formula that cancels itself out, such as B2*B3/B2 (= B3): a repair that leads there is a lucky match
export function cancels(tree, S) {
  return nodes(tree).some(({ n }) => {
    // FV or PV over 0 periods gives back the amount put in: the function does nothing
    if (n.k === 'fn' && (n.name === 'FV' || n.name === 'PV') && n.args[1] && S.ev(n.args[1]) === 0) return true;
    if (n.k !== 'bin' || (n.op !== '*' && n.op !== '/')) return false;
    const v = S.ev(n); if (!isNum(v) || v === 0 || Math.abs(v) === 1) return false;
    const ls = nodes(n).filter(({ n: q }) => q.k === 'ref');
    const rs = new Set(); ls.forEach(({ n: q }) => rs.add(q.v));
    // the same cell both multiplies and divides, and the part comes out as one of its own cells
    return ls.length > rs.size && ls.some(({ n: q }) => same(S.ev(q), v, 1e-12));
  });
}
export function dirtAfter(raw, set, data, ref, ansRef) {
  try {
    const S = new Sheet({ ...raw, ...set }), mvals = modelValues(data, ref), given = new Sheet(data);
    const gv = Object.keys(data).map((c) => given.num(c)).filter(isNum);
    const known = (v) => !isNum(v) || v === 0 || Math.abs(v) === 1 || gv.some((g) => same(g, v, 1e-12) || same(-g, v, 1e-12)) || mvals.some((q) => same(q, v) || same(-q, v));
    let d = badAfter(raw, set, data, ref, ansRef);
    Object.keys(set).forEach((c) => { const t = ast(set[c]); if (t && cancels(t, S)) d += 3; });
    // a repair that brings in a new cell holding 0 or 1 only switches a part of the formula off
    Object.keys(set).forEach((c) => { const t = ast(set[c]), t0 = typeof raw[c] === 'string' && raw[c][0] === '=' ? ast(raw[c]) : null; if (!t) return; const old = new Set(t0 ? refsOf(t0) : []); if (refsOf(t).some((x) => !old.has(x) && (S.num(x) === 0 || Math.abs(S.num(x)) === 1))) d += 3; });
    Object.keys(set).forEach((c) => { const t = ast(set[c]); if (!t) return; nodes(t).forEach(({ n }) => { if (n.k === 'ref' || n.k === 'num' || n.k === 'pct' || n.k === 'range' || n.k === 'empty' || n.k === 'str') return; if (!known(S.ev(n))) d++; }); });
    return d;
  } catch (_) { return 99; }
}

// ---------- main ----------
// ref: { cells, answers, names } from the exercise's reference sheet. cx: the context from diagnose.makeCx (labels).
export function alignFix({ raw, data, ansRef, ai, a, ref, cx, budgetMs = 900 * (globalThis.__XP_SLOW || 1) }) {
  const t0 = Date.now(), over = () => Date.now() - t0 > budgetMs;
  if (!ref || !ref.cells || !ref.answers || !ref.answers[ai] || !ansRef) return null;
  // the model sheet: the given data plus the model's cells
  const M = new Sheet({ ...data, ...ref.cells });
  const rAns = ref.answers[ai], target = M.num(rAns);
  if (!isNum(target) || !(Math.abs(target - a.value) <= 1e-6 * Math.max(1, Math.abs(a.value)) || Math.abs(target - a.value) <= 0.002 * Math.abs(a.value))) return null;
  const rcells = Object.keys(ref.cells);
  const deps = new Set(chainOf({ ...data, ...ref.cells }, rAns).filter((c) => ref.cells[c] !== undefined));
  const rv = {}; rcells.forEach((c) => { rv[c] = M.num(c); });
  const given = new Sheet(data), givenVals = Object.keys(data).map((c) => given.num(c)).filter(isNum);
  const trivial = (v) => !isNum(v) || v === 0 || Math.abs(v) === 1 || givenVals.some((g) => same(g, v, 1e-12));
  const okAns = (v) => isNum(v) && (Math.abs(v - target) <= 1e-7 * Math.max(1, Math.abs(target)) || (cx && cx.okAns(v)));
  // weak answers (a count, 0, a small whole number) are easy to hit by luck
  const weak = Math.abs(a.value) < 1e-9 || (Number.isInteger(a.value) && Math.abs(a.value) <= 20);

  // ----- which student cells show a step of the model? -----
  const matchOf = (S) => {
    const m = {}, back = {};
    Object.keys(S.raw).forEach((c) => {
      if (data[c] !== undefined && String(S.raw[c]) === String(data[c])) return;
      const v = S.num(c); if (trivial(v) || idle(S, c, data, ref)) return;
      const r = rcells.find((q) => same(rv[q], v) && !(back[q] && back[q] !== c));
      if (r) { m[c] = r; if (!back[r]) back[r] = c; }
    });
    // a formula cell that just repeats a given number (=B7) can stand for a model step with that value when
    // the model's piece is written with the student's cells; it does not count as a step done right
    Object.keys(S.raw).forEach((c) => {
      if (m[c] || String(S.raw[c] ?? '')[0] !== '=') return;
      const v = S.num(c); if (!isNum(v) || v === 0 || Math.abs(v) === 1) return;
      const r = rcells.find((q) => same(rv[q], v) && !back[q] && String(ref.cells[q])[0] === '=');
      if (r) back[r] = c;
    });
    return { m, back };
  };
  // the model's piece written with the student's own cells where they already hold the same step
  // extra: where the student has no cells for a block of model steps (a whole helper column), the model's
  // cells are added to the student's sheet at the same place, if that place is free
  const SR = new Sheet(raw);
  const tr = (n, back, depth = 0, extra = null) => {
    if (!n || depth > 12) return null;
    if (n.k === 'ref') { if (ref.cells[n.v] === undefined) return n; if (back[n.v]) return R(back[n.v]); const t = ast(ref.cells[n.v]); return t ? tr(t, back, depth + 1, extra) : null; }
    if (n.k === 'range') {
      const cs = refsOf(n); if (!cs.some((c) => ref.cells[c] !== undefined)) return n;
      // each cell of the block: the student's cell already holds the model's number, or it is free, or it is a
      // formula of the student's that gives another number (then it is rewritten)
      const okHere = (c) => back[c] === c || same(SR.num(c), rv[c], 1e-9);
      if (!extra || !cs.every((c) => okHere(c) || (ref.cells[c] !== undefined && !back[c] && (raw[c] === undefined || String(raw[c])[0] === '=') && !(data[c] !== undefined)))) return null;
      for (const c of cs) { if (extra[c] || okHere(c)) continue; const t = ast(ref.cells[c]), u = t && tr(t, back, depth + 1, extra); if (!u) return null; extra[c] = u; }
      return n;
    }
    if (n.k === 'bin') { const l = tr(n.l, back, depth, extra), r = tr(n.r, back, depth, extra); return l && r ? { ...n, l, r } : null; }
    if (n.k === 'neg' || n.k === 'pct') { const e = tr(n.e, back, depth, extra); return e ? { ...n, e } : null; }
    if (n.k === 'fn') {
      const args = [];
      for (const x of n.args) {
        if (x.k === 'range' && refsOf(x).some((c) => ref.cells[c] !== undefined)) {
          const cs = refsOf(x);
          if (/^COUNTA?$/.test(n.name) && n.args.length === 1) return { k: 'num', v: cs.length };
          // the student holds the same steps in a block of cells of their own: use that block
          const bs = cs.map((c) => back[c]);
          if (bs.every(Boolean) && cs.length > 1) {
            const rc = (c) => { const m = c.match(/^([A-Z]+)(\d+)$/); return [m[1], +m[2]]; }, [c0, r0] = rc(bs[0]), [c1, r1] = rc(bs[bs.length - 1]);
            const dir = c0 === c1 ? 'col' : r0 === r1 ? 'row' : '';
            if (dir && bs.every((b, i) => { const [cc, rr] = rc(b); return dir === 'col' ? cc === c0 && rr === r0 + i : rr === r0 && cc.charCodeAt(0) === c0.charCodeAt(0) + i; })) { args.push({ k: 'range', a: bs[0], b: bs[bs.length - 1] }); continue; }
          }
          // otherwise write the cells one by one, where the function takes a list
          if (!['SUM', 'PRODUCT', 'AVERAGE', 'MAX', 'MIN', 'NPV'].includes(n.name)) { const t = tr(x, back, depth, extra); if (!t) return null; args.push(t); continue; }
          for (const c of cs) { const t = tr(R(c), back, depth + 1, extra); if (!t) return null; args.push(t); }
          continue;
        }
        const t = tr(x, back, depth, extra); if (!t) return null; args.push(t);
      }
      return { ...n, args };
    }
    return n;
  };
  // all pieces of the model: every step and every part of a step, with its value
  const pieces = (back) => {
    const out = [], seen = new Set();
    rcells.forEach((c) => {
      const root = ast(ref.cells[c]); if (!root) return;
      nodes(root).forEach(({ n, path }) => {
        if (n.k === 'range' || n.k === 'empty') return;
        const v = M.ev(n); if (!isNum(v)) return;
        let extra = null, t = tr(n, back);
        if (!t) { extra = {}; t = tr(n, back, 0, extra); if (!t) return; }
        const key = ser(t) + '|' + v;
        if (seen.has(key)) return; seen.add(key);
        out.push({ v, node: t, owner: c, root: !path.length, inDeps: deps.has(c), size: size(t) + (extra ? Object.keys(extra).length * 2 : 0), extra });
      });
    });
    return out;
  };

  const S0 = new Sheet(raw);
  if (okAns(S0.num(ansRef))) return null;
  const cellAst = (S, c) => S.over[c] || (String(S.raw[c] ?? '')[0] === '=' ? ast(S.raw[c]) : null);

  // all ways to put one model piece in one place of one student cell
  function tries(S, back, onlyCells) {
    const out = [];
    const chain = chainOf(S.raw, ansRef).filter((c) => !(data[c] !== undefined && String(S.raw[c]) === String(data[c])));
    const { m } = matchOf(S);
    const ps = pieces(back);
    // a student cell that equals a part of a model step is a fine helper cell
    const helperOk = (v) => ps.some((p) => same(p.v, v));
    chain.forEach((c, ci) => {
      if (onlyCells && !onlyCells.includes(c)) return;
      if (m[c] && c !== ansRef) return;
      const v0 = S.num(c);
      if (c !== ansRef && isNum(v0) && helperOk(v0) && !idle(S, c, data, ref)) return;
      const root = cellAst(S, c);
      // the digits of ROUND say only how many decimals to keep: not a place to change
      const digits = new Set(); if (root) nodes(root).forEach(({ n }) => { if (n.k === 'fn' && /^ROUND/.test(n.name) && n.args[1]) digits.add(n.args[1]); });
      const places = root ? nodes(root).filter(({ n }) => n.k !== 'range' && n.k !== 'empty' && !digits.has(n)) : [{ n: { k: 'num', v: v0 }, path: [], typed: true }];
      places.forEach(({ n, path, typed }) => {
        const x0 = root ? S.ev(n) : v0;
        ps.forEach((p) => {
          if (same(p.v, x0, 1e-12)) return;
          if (n.k === 'ref' && p.node.k === 'ref' && p.node.v === n.v) return;
          if (p.node.k === 'ref' && p.node.v === c) return; // a cell cannot use itself
          // a piece that builds on this very cell (the cell holds an earlier step of the model): write the cell's own formula in its place
          const node = root && refsOf(p.node).includes(c) ? subst(p.node, c, root) : p.node;
          if (!node) return;
          if (n.k === 'ref' && p.node.k === 'num' && Math.abs(p.node.v) <= 1) return; // a cell swapped for 0 or 1 just switches a part off
          // the same through a cell or a comparison that gives 0 or 1
          if (isNum(x0) && Math.abs(x0) > 1e-12 && (p.v === 0 || (Math.abs(p.v) === 1 && p.node.k !== 'num' && Math.abs(x0) !== 1))) return;
          // a whole helper cell of the student's that is wrong: change that cell itself, not the place that uses it
          if (n.k === 'ref' && n.v !== c && chain.includes(n.v) && !m[n.v] && String(S.raw[n.v] ?? '')[0] === '=' && (!helperOk(S.num(n.v)) || idle(S, n.v, data, ref))) return;
          // the change covers up a wrong helper cell of the student's instead of fixing it there
          const hides = refsOf(n).some((x) => x !== c && chain.includes(x) && !m[x] && String(S.raw[x] ?? '')[0] === '=' && (!helperOk(S.num(x)) || idle(S, x, data, ref)) && !refsOf(node).includes(x));
          const newTree = root ? put(root, path, node) : node;
          if (root && cancels(newTree, S)) return;
          out.push({ cell: c, depth: ci, path, s: n, p: node === p.node ? p : { ...p, node, size: size(node) }, typed: !!typed, hides, newTree });
        });
      });
    });
    return out;
  }
  const applyT = (S, t) => new Sheet(S.raw, { ...S.over, ...(t.p.extra || {}), [t.cell]: t.newTree });
  const rank = (t) => (t.hides ? 100 : 0) + size(t.s) * 2 + Math.min(t.p.size, 9) * 0.3 + (t.p.inDeps ? 0 : 1.5) + (t.path.length === 0 && size(t.s) > 3 ? 2 : 0) + (size(t.s) > 2 && t.p.size === 1 ? 3 : 0);

  // the model step a cell shows: same value, the answer step first
  const stepAt = (S, c) => { const v = S.num(c); if (c === ansRef && okAns(v)) return rAns; return [rAns, ...[...deps].reverse(), ...rcells].find((q) => same(rv[q], v) && !trivial(rv[q])) || null; };
  // a cell is in line with the model when its value is a step of the model or a part of one
  const mvals = modelValues(data, ref);
  const okVal = (v) => isNum(v) && mvals.some((q) => same(q, v));
  const chainS = (S) => { const out = [], seen = new Set(); (function go(c) { if (seen.has(c)) return; seen.add(c); const t = cellAst(S, c); if (t) refsOf(t).forEach(go); if (S.raw[c] !== undefined || S.over[c]) out.push(c); })(ansRef); return out; };
  const badOf = (S) => chainS(S).filter((c) => c !== ansRef && !(data[c] !== undefined && String(S.raw[c]) === String(data[c])) && (idle(S, c, data, ref, true) || !okVal(S.num(c)))).length;
  const fixes = [];
  let S = S0;
  for (let round = 0; round < 4 && !over(); round++) {
    if (okAns(S.num(ansRef))) break;
    const { back } = matchOf(S);
    const all = tries(S, back);
    // A. one change that makes the answer right
    let hits = all.filter((t) => okAns(applyT(S, t).num(ansRef)));
    if (weak) hits = hits.filter((t) => { const S2 = applyT(S, t); return rcells.some((q) => same(rv[q], S2.num(t.cell)) && !trivial(rv[q])); });
    hits.forEach((t) => { t.bad = badOf(applyT(S, t)); });
    const clean = hits.filter((t) => t.bad === 0);
    const take = (h) => { S = applyT(S, h); fixes.push({ ...h, step: stepAt(S, h.cell) }); };
    if (clean.length) { clean.sort((x, y) => rank(x) - rank(y) || x.depth - y.depth); take(clean[0]); break; }
    // B. one change that makes the first wrong cell show a step of the model; then go on from there
    const order = chainS(S);
    const prog = all.filter((t) => t.cell !== ansRef).map((t) => { const S2 = applyT(S, t), v = S2.num(t.cell); const q = rcells.find((r) => deps.has(r) && same(rv[r], v) && !trivial(rv[r])); return q ? { ...t, hitStep: q } : null; }).filter(Boolean);
    if (prog.length) { prog.sort((x, y) => order.indexOf(x.cell) - order.indexOf(y.cell) || rank(x) - rank(y)); take(prog[0]); continue; }
    if (hits.length) { hits.sort((x, y) => x.bad - y.bad || rank(x) - rank(y) || x.depth - y.depth); take(hits[0]); }
    break;
  }
  fixes.bad = badOf(S);
  if (!fixes.length || !okAns(S.num(ansRef))) return null;
  // describe each change
  const out = fixes.map((t) => describe(t, raw, cx, ref, M));
  return { fixes: out, rightSoFar: matchOf(S0).m, bad: fixes.bad };
}

// ---------- words for one change ----------
const FINROLE = { rate: 'the interest rate per period', nper: 'the number of periods', pmt: 'a payment that comes <b>every</b> period', pv: 'the amount at the start (today)', fv: 'the amount at the end', type: '0 = payments at the end, 1 = at the start' };
const FINARGS = { PV: ['rate', 'nper', 'pmt', 'fv', 'type'], FV: ['rate', 'nper', 'pmt', 'pv', 'type'], PMT: ['rate', 'nper', 'pv', 'fv', 'type'], NPER: ['rate', 'pmt', 'pv', 'fv', 'type'], RATE: ['nper', 'pmt', 'pv', 'fv', 'type'] };
function describe(t, raw, cx, ref, M) {
  const S = new Sheet(raw);
  const say = (n) => (cx ? cx.say(n, raw) : `<code>${esc(ser(n))}</code>`);
  const code = (n) => `<code>${esc(ser(n))}</code>`;
  const E = (n) => S.ev(n);
  const eq = (x, y) => same(E(x), E(y), 1e-9);
  const leaf = (n) => n.k === 'ref' || n.k === 'num' || (n.k === 'neg' && (n.e.k === 'ref' || n.e.k === 'num')) || (n.k === 'pct' && n.e.k === 'num');
  const val = (n) => { const v = E(n); return isNum(v) ? nf(v) : '?'; };
  const numOf = (n) => { const t = numText(n, S, cx ? (r, v) => cx.pctLike(r, v, raw) : undefined); return refsOf(n).length && t !== ser(n) ? ` <code>${esc(t)}</code>` : ''; };
  const piece = (n) => (leaf(n) ? say(n) : `${code(n)} (that is${numOf(n)} = ${val(n)})`);
  // "raise to the power 1/8" in plain words: "take the 8th root"
  const ord = (k) => k + (k % 100 >= 11 && k % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th');
  const powWords = (o, sayIt) => { const v = E(o); if (isNum(v) && v > 0 && v < 1) { const k = Math.round(1 / v); if (k >= 2 && Math.abs(1 / v - k) < 1e-9) { const why = o.k === 'bin' && o.op === '/' && o.l.k === 'num' && o.l.v === 1 && o.r.k !== 'num' ? `, that is raise it to the power 1 / ${sayIt(o.r)}` : ''; return (k === 2 ? 'take the square root' : `take the ${ord(k)} root`) + why; } } if (isNum(v) && v === 2) return 'square it'; return `raise it to the power ${sayIt(o)}`; };
  // data cells a formula uses, also through the student's own helper cells
  const dataUsed = (n, seen = new Set()) => { const out = new Set(); refsOf(n).forEach((c) => { if (seen.has(c)) return; seen.add(c); const r = raw[c]; if (cx && cx.isGivenCell(c)) out.add(c); else if (typeof r === 'string' && r[0] === '=') { const a2 = ast(r); if (a2) dataUsed(a2, seen).forEach((x) => out.add(x)); } }); return out; };
  const lab = (c) => (cx ? cx.cell(c) : `<code>${c}</code>`);
  // a sum written as a+b+c or SUM(a, b, c): its parts
  const terms = (n) => { if (n.k === 'fn' && n.name === 'SUM' && n.args.every((x) => x.k !== 'range')) return n.args; if (n.k === 'bin' && n.op === '+') return [...terms(n.l), ...terms(n.r)]; return [n]; };
  function diff(s, p, depth = 0) {
    // a finance function where the step needs a plain calculation: a different method, whatever the numbers say
    const finOf = (n) => nodes(n).some(({ n: q }) => q.k === 'fn' && FINARGS[q.name]);
    // FV/PV with 0 periods just gives back the amount: the formula is no real start, so explain the method as a whole
    const idleFin = (n) => nodes(n).some(({ n: q }) => q.k === 'fn' && (q.name === 'FV' || q.name === 'PV') && q.args[1] && S.ev(q.args[1]) === 0);
    if (depth === 0 && finOf(s) && (!finOf(p) || (idleFin(s) && !idleFin(p)))) return method(s, p);
    // the same slip in every part of a sum
    const ts = terms(s), tp = terms(p);
    if (depth < 2 && ts.length >= 2 && ts.length === tp.length && !eq(ts[0], tp[0])) {
      const ds = ts.map((x, i) => (eq(x, tp[i]) ? null : diff(x, tp[i], depth + 1)));
      if (ds.every((d) => d && d.kind === ds[0].kind && d.kind !== 'method' && d.text.replace(/<[^>]+>|[A-Z]+\d+|[-\d.,%]|“[^”]*”/g, '') === ds[0].text.replace(/<[^>]+>|[A-Z]+\d+|[-\d.,%]|“[^”]*”/g, ''))) return { kind: ds[0].kind, text: `<b>The same slip in each of the ${ts.length} parts</b> that you add up. Take the first part: ${ds[0].text}` };
    }
    // both start from the same piece, but then do something different with it
    const wrap = (n) => { if (n.k === 'fn' && n.args.length === 1 && n.args[0].k !== 'range') return { x: n.args[0], how: `put it into <b>${n.name}</b>` }; if (n.k === 'bin' && !leaf(n.l) && leaf(n.r)) return { x: n.l, how: n.op === '^' ? powWords(n.r, say) : n.op === '*' ? `multiply it by ${say(n.r)}` : n.op === '/' ? `divide it by ${say(n.r)}` : n.op === '+' ? `add ${say(n.r)}` : `subtract ${say(n.r)}` }; return null; };
    const ws = wrap(s), wp = wrap(p);
    if (ws && wp && eq(ws.x, wp.x) && ws.how !== wp.how) return { kind: 'wrongfn', text: `<b>Right start, wrong next step.</b> You start from ${piece(ws.x)} and then ${ws.how}. This step must ${wp.how} instead: ${code(p)}.` };
    if (leaf(s) && leaf(p)) {
      if (same(E(s), -E(p), 1e-9)) return { kind: 'sign', text: `<b>Sign.</b> ${say(s)} needs the opposite sign here.` };
      if (s.k === 'num' && cx && lookalike(E(s), E(p))) return { kind: 'typo', text: `<b>Typing mistake.</b> You typed ${nf(E(s))}. This place needs ${say(p)}. Click the cell instead of typing the number.` };
      return { kind: 'input', text: `<b>Wrong number in this place.</b> You used ${say(s)}. This place needs ${say(p)}.` };
    }
    if (s.k === 'num' || (s.k === 'neg' && s.e.k === 'num')) return { kind: 'input', text: `You typed the number ${nf(E(s))} here. This place needs ${code(p)} = ${val(p)}${lookalike(E(s), E(p)) ? '. Your number looks like a mistyped or rounded copy of it: let the sheet work it out' : ''}.` };
    if (same(E(s), -E(p), 1e-9)) return { kind: 'sign', text: `<b>Sign.</b> ${code(s)} has the right size, but plus and minus are swapped. ${s.k === 'bin' && s.op === '-' ? 'Turn the subtraction around.' : 'Put a minus in front.'}` };
    const partOf = (big, small) => { if (big.k === 'bin') { if (eq(big.l, small)) return { side: 'l', other: big.r }; if (eq(big.r, small)) return { side: 'r', other: big.l }; } if (big.k === 'fn' && big.args.length && ['EXP', 'LN', 'SQRT', 'ABS'].includes(big.name) && eq(big.args[0], small)) return { fn: big.name }; return null; };
    const pin = partOf(p, s), sin = partOf(s, p);
    if (pin && pin.fn) return { kind: 'missing', text: `<b>A step is missing.</b> ${piece(s)} still has to go into <b>${pin.fn}</b>: ${code(p)}.` };
    if (pin) {
      const o = pin.other, op = p.op;
      const what = op === '*' ? `multiply it by ${piece(o)}` : op === '/' ? (pin.side === 'l' ? `divide it by ${piece(o)}` : `divide ${piece(o)} by it`) : op === '+' ? `add ${piece(o)}` : op === '-' ? (pin.side === 'l' ? `subtract ${piece(o)}` : `subtract it from ${piece(o)}`) : pin.side === 'l' ? powWords(o, piece) : `use it as the power: ${code(p)}`;
      return { kind: 'missing', text: `<b>A step is missing.</b> ${piece(s)} is only part of the way. You still need to ${what}.` };
    }
    // several steps missing: the student's piece sits deeper inside the model's piece
    if (!pin && !sin) {
      const walkIn = (big, d) => {
        if (d > 3 || !big) return null;
        if (eq(big, small0)) return [];
        if (big.k === 'bin') { for (const [side, kid, other] of [['l', big.l, big.r], ['r', big.r, big.l]]) { const w = walkIn(kid, d + 1); if (w) return [...w, { op: big.op, side, other, whole: big }]; } }
        if (big.k === 'fn' && big.args.length === 1 && ['EXP', 'LN', 'SQRT', 'ABS'].includes(big.name)) { const w = walkIn(big.args[0], d + 1); if (w) return [...w, { fn: big.name, whole: big }]; }
        return null;
      };
      const small0 = s, steps = walkIn(p, 0);
      if (steps && steps.length >= 2) {
        const say = (st) => st.fn ? `put it into <b>${st.fn}</b>` : st.op === '*' ? `multiply by ${piece(st.other)}` : st.op === '/' ? (st.side === 'l' ? `divide by ${piece(st.other)}` : `divide ${piece(st.other)} by it`) : st.op === '+' ? `add ${piece(st.other)}` : st.op === '-' ? (st.side === 'l' ? `subtract ${piece(st.other)}` : `subtract it from ${piece(st.other)}`) : st.side === 'l' ? powWords(st.other, piece) : `use it as the power`;
        return { kind: 'missing', text: `<b>${steps.length === 2 ? 'Two steps are' : 'Some steps are'} missing.</b> ${piece(s)} is only the start. Then you still need to: <ol>${steps.map((st) => `<li>${say(st)}</li>`).join('')}</ol>` };
      }
    }
    // several steps too many: the model's piece sits deeper inside the student's piece
    if (!pin && !sin && !leaf(s)) {
      const inside = (big, d) => d <= 3 && big && (eq(big, p) && ser(big) !== ser(s) ? big : big.k === 'bin' ? inside(big.l, d + 1) || inside(big.r, d + 1) : big.k === 'fn' && big.args.length === 1 ? inside(big.args[0], d + 1) : null);
      const core = inside(s, 0);
      if (core && core !== s && (core.k === 'ref' || size(core) >= 2) && refsOf(s).length > refsOf(core).length) return { kind: 'extra', text: `<b>Steps too many.</b> In ${code(s)} only ${piece(core)} is needed here. The rest around it (${esc(ser(s).replace(ser(core), '…'))}) should not be there.` };
    }
    if (sin && sin.fn) return { kind: 'extra', text: `<b>One step too many.</b> This place needs ${piece(p)} as it is, without ${sin.fn} around it.` };
    if (sin) {
      const ex = ser(sin.other, 4), keep = s.k === 'bin' ? (ser(s.r) === ser(sin.other) ? s.l : ser(s.l) === ser(sin.other) ? s.r : null) : null;
      const whole = t.cell && typeof raw[t.cell] === 'string' ? ast(raw[t.cell]) : null;
      const twice = s.op === '+' && ((keep && terms(keep).some((q) => ser(q) === ser(sin.other))) || (whole && terms(whole).filter((q) => ser(q) === ser(sin.other)).length >= 2));
      if (twice) return { kind: 'extra', text: `<b>Counted twice.</b> You add ${piece(sin.other)} two times. It belongs in the sum only once, so take one of them out.` };
      return { kind: 'extra', text: `<b>One step too many.</b> In ${code(s)} the part <code>${esc(s.op)} ${esc(ex)}</code> should not be there.${keep ? ` Keep only ${piece(keep)}.` : ` This place needs only ${piece(p)}.`}` };
    }
    if (s.k === 'bin' && p.k === 'bin') {
      const L = eq(s.l, p.l), Rr = eq(s.r, p.r), X1 = eq(s.l, p.r), X2 = eq(s.r, p.l);
      if (X1 && X2 && s.op === p.op) return { kind: 'order', text: `<b>The wrong way round.</b> ${code(s)} must be ${code(p)}.` };
      if (((L && Rr) || (X1 && X2)) && s.op !== p.op) return { kind: 'op', text: `<b>Wrong operation.</b> In ${code(s)} you ${OPW[s.op]}. Here you must ${OPW[p.op]}: ${code(p)}.` };
      if ((L || Rr) && depth < 3) {
        const [a1, b1] = L ? [s.r, p.r] : [s.l, p.l];
        const inner = diff(a1, b1, depth + 1);
        if (s.op === p.op) return inner;
        return { kind: inner.kind === 'method' ? 'method' : 'op', text: `<b>Wrong operation.</b> In ${code(s)} you ${OPW[s.op]}, but this step must ${OPW[p.op]}. ${inner.text}` };
      }
    }
    if (s.k === 'fn' && p.k === 'fn' && s.name !== p.name && s.args.length === p.args.length && s.args.every((x, i) => eq(x, p.args[i]))) return { kind: 'wrongfn', text: `<b>Wrong function.</b> You used <b>${s.name}</b>. This step needs <b>${p.name}</b>: ${code(p)}.` };
    if (s.k === 'fn' && p.k === 'fn' && s.name === p.name) {
      const d = p.args.map((x, i) => i).filter((i) => !s.args[i] || !eq(s.args[i], p.args[i]));
      if (d.length === 1 && s.args[d[0]] && depth < 3) return diff(s.args[d[0]], p.args[d[0]], depth + 1);
    }
    return method(s, p);
  }
  function method(s, p) {
    // a different method: say which numbers it uses that it should not, and which it leaves out
    const ds = dataUsed(s), dp = dataUsed(p), miss = [...dp].filter((c) => !ds.has(c)), extra = [...ds].filter((c) => !dp.has(c));
    const notes = [];
    if (!cx && s.k === 'fn' && FINARGS[s.name] && !(p.k === 'fn' && p.name === s.name)) notes.push(`${s.name} reads its numbers like this: ${s.args.map((x, i) => x.k === 'empty' ? '' : `${FINARGS[s.name][i] || 'place ' + (i + 1)} = ${say(x)}${FINROLE[FINARGS[s.name][i]] ? ` (${FINROLE[FINARGS[s.name][i]]})` : ''}`).filter(Boolean).join('; ')}. That does not fit this step.`);
    const finIn = (n) => nodes(n).map(({ n: q }) => q).find((q) => q.k === 'fn' && FINARGS[q.name]);
    const fs = finIn(s), fp = finIn(p);
    if (fs && !fp) notes.push(`${fs.name} works with compound interest (interest is added to the amount every period, and then earns interest itself). This step needs no ${fs.name}: it is a plain calculation.`);
    if (fs && fs.args[1] && E(fs.args[1]) === 0 && (fs.name === 'FV' || fs.name === 'PV')) notes.push(`With 0 as the number of periods, ${fs.name} just gives back the amount you put in, so the formula does nothing.`);
    if (miss.length && miss.length <= 3) notes.push(`It leaves out ${miss.map(lab).join(' and ')}, which this step needs.`);
    if (extra.length && extra.length <= 3) notes.push(`It uses ${extra.map(lab).join(' and ')}, which this step does not need.`);
    const inNum = (n) => { const t = numText(n, S, cx ? (r, v) => cx.pctLike(r, v, raw) : undefined); return refsOf(n).length && t !== ser(n) ? `, in numbers <code>${esc(t)}</code>,` : ','; };
    // the smallest part of the formula where the two differ: "the part X (= 1.2) should be Y (= 0.8)"
    const kids = (n) => (n.k === 'bin' ? [n.l, n.r] : n.k === 'neg' || n.k === 'pct' ? [n.e] : n.k === 'fn' ? n.args : []);
    const sameShape = (x, y) => x.k === y.k && (x.k !== 'bin' || x.op === y.op) && (x.k !== 'fn' || (x.name === y.name && x.args.length === y.args.length));
    const spot = (x, y) => { if (!sameShape(x, y)) return [x, y]; const kx = kids(x), ky = kids(y), d = kx.map((q, i) => (eq(q, ky[i]) ? -1 : i)).filter((i) => i >= 0); return d.length === 1 ? spot(kx[d[0]], ky[d[0]]) : [x, y]; };
    // several slips in one formula: the same shape, but two or three separate parts differ. Name each one.
    const spots = (x, y, d = 0) => { if (d > 6 || !sameShape(x, y)) return [[x, y]]; const kx = kids(x), ky = kids(y); return kx.flatMap((q, i) => (eq(q, ky[i]) ? [] : spots(q, ky[i], d + 1))); };
    const many = spots(s, p);
    if (globalThis.__XP_MULTI !== 0 && many.length >= 2 && many.length <= 3 && many.every(([a2, b2]) => size(a2) <= 6 && size(b2) <= 6)) {
      const one = ([a2, b2]) => (leaf(a2) && leaf(b2) ? (same(E(a2), -E(b2), 1e-9) ? `${say(a2)} needs the opposite sign` : `you use ${say(a2)}, but this place needs ${say(b2)}`) : `the part ${code(a2)}${inNum(a2).replace(/,$/, '')} should be ${code(b2)}${inNum(b2).replace(/,$/, '')}`);
      return { kind: 'method', text: `<b>${many.length === 2 ? 'Two' : 'Three'} separate slips in this formula.</b> Your formula gives ${val(s)}, but this step should give ${val(p)}. <ol>${many.map((m) => `<li>${one(m)}.</li>`).join('')}</ol>Fix all ${many.length}: each one alone is not enough.` };
    }
    const [ss, pp] = spot(s, p);
    if (ss !== s && size(ss) < size(s)) notes.unshift(`The problem is the part ${code(ss)}${inNum(ss).replace(/,$/, '')} which gives ${val(ss)}. Here the step needs ${code(pp)}${inNum(pp).replace(/,$/, '')} which gives ${val(pp)}.`);
    const opsOf = (n) => new Set(nodes(n).map(({ n: q }) => (q.k === 'bin' ? q.op : q.k === 'fn' ? q.name : '')).filter(Boolean));
    const os = opsOf(s), op = opsOf(p), WORD = { '^': 'a power (^)', '/': 'a division', '*': 'a multiplication', '-': 'a subtraction', '+': 'an addition' };
    if (ss === s || size(ss) >= size(s)) {
      const lost = [...op].filter((x) => !os.has(x)).map((x) => WORD[x] || `<b>${x}</b>`), more = [...os].filter((x) => !op.has(x) && !(fs && !fp && FINARGS[x])).map((x) => WORD[x] || `<b>${x}</b>`);
      if (lost.length && lost.length <= 2) notes.push(`This step needs ${lost.join(' and ')}, and your formula has none.`);
      if (more.length && more.length <= 2) notes.push(`Your formula has ${more.join(' and ')} that this step does not need.`);
    }
    const whole = !t.cell || same(E(s), S.num(t.cell), 1e-9);
    const head = `${whole ? 'Your formula gives' : `The part ${code(s)} of your formula gives`} ${val(s)}, but this step should give ${val(p)}.`;
    // name the slip from the numbers: off by an exact growth factor, a tax factor, 12 times, or one number too much
    const off = offBy(s, p);
    if (off) return { kind: 'method', text: `<b>${off.title}</b> ${head} ${off.text}${off.keep ? notes.filter((x) => /^The problem is the part/.test(x)).map((x) => ' ' + x).join('') : ''}` };
    const other = otherStep(s, p);
    if (other) return { kind: 'method', text: `<b>This step builds on the wrong number.</b> ${head} ${other}` };
    return { kind: 'method', text: `<b>A different method than this step needs.</b> ${head}${notes.length ? ' ' + notes.join(' ') : ''}` };
  }
  // the given numbers: rates (between 0 and 1) and counts (whole numbers)
  const givenCells = () => (cx ? Object.keys(raw).filter((c) => cx.isGivenCell(c) && isNum(S.num(c))) : []);
  function offBy(s, p) {
    const sv = E(s), pv = E(p);
    if (!isNum(sv) || !isNum(pv) || pv === 0 || sv === 0 || same(sv, pv, 1e-9)) return null;
    const q = sv / pv, gs = givenCells();
    const rates = gs.filter((c) => { const v = S.num(c); return v > 0 && v < 1; }), counts = gs.filter((c) => { const v = S.num(c); return v >= 2 && v <= 600 && Math.abs(v - Math.round(v)) < 1e-9; });
    counts.push(null);
    const hit = (f) => isNum(f) && Math.abs(f - 1) > 1e-4 && (same(q, f, 1e-7) ? 1 : same(q, 1 / f, 1e-7) ? -1 : 0);
    const big = q > 1 ? 'too big' : 'too small';
    const pctOf = (c) => lab(c);
    // 1. one period or n periods of growth
    for (const r of rates) {
      const rv = S.num(r);
      let h;
      for (const n of counts) {
        const nv = n ? S.num(n) : 2;
        h = hit(Math.pow(1 + rv, nv));
        if (h) return { title: `Off by exactly ${nf(nv)} periods of growth (or interest).`, text: `Your number is exactly (1 + ${pctOf(r)})^${nf(nv)} times ${big}${n ? ` (the ${nf(nv)} comes from ${lab(n)})` : ''}. ${q > 1 ? 'So the amount is not brought back to today: it still has to be divided by (1 + rate)^periods, or it should not be grown here.' : 'So the amount is discounted where it should not be, or it still has to grow by (1 + rate)^periods.'}`, keep: true };
        for (const m of [2, 4, 12]) {
          const once = Math.pow(1 + rv, nv), often = Math.pow(1 + rv / m, nv * m);
          if (hit(often / once) || hit(once / often)) {
            const word = { 2: 'twice a year', 4: 'four times a year', 12: 'every month' }[m];
            const sMore = (hit(often / once) && q > 1) || (hit(once / often) && q < 1);
            return { title: `Compounding: ${sMore ? `${word} instead of once a year` : `once a year instead of ${word}`}.`, text: `Your number fits interest added ${sMore ? word : 'once a year'}, but this step adds the interest ${sMore ? 'once a year' : word}. ${sMore ? `So use the yearly rate ${lab(r)} and the number of years, not rate / ${m} and years × ${m}.` : `So use the rate / ${m} and the number of years × ${m}.`}`, keep: false };
          }
        }
      }
    }
    return null;
  }
  // the formula builds on a helper cell that holds the number of ANOTHER step of the solution (another part's answer)
  function otherStep(s, p) {
    if (!cx || !ref || !ref.cells) return null;
    const data = Object.fromEntries(givenCells().map((c) => [c, raw[c]]));
    let Mm; try { Mm = new Sheet({ ...data, ...ref.cells }); } catch (_) { return null; }
    const pDeps = new Set(); refsOf(p).forEach((c) => chainOf({ ...data, ...ref.cells }, c).forEach((x) => pDeps.add(x)));
    const pVals = [...pDeps].map((c) => Mm.num(c)).filter(isNum);
    const pUses = new Set(); refsOf(p).forEach((c) => chainOf(raw, c).forEach((x) => pUses.add(x)));
    for (const c of refsOf(s)) {
      if (cx.isGivenCell(c) || String(raw[c])[0] !== '=' || pUses.has(c)) continue;
      const v = S.num(c);
      if (!isNum(v) || pVals.some((x) => same(x, v, 1e-9))) continue;
      const q = (ref.answers || []).find((m) => ref.cells[m] !== undefined && !pDeps.has(m) && same(Mm.num(m), v, 1e-9) && ref.names && ref.names[m]);
      if (q) { const L = lab(c), nm = stepName(ref.names[q]); return `Your formula starts from ${L}${L.toLowerCase().includes(nm.toLowerCase().slice(0, 12)) ? ', the result of another step' : `, which is the ${esc(nm.toLowerCase())}`}. This step does not use that number. Start from the numbers in the fix below.`; }
    }
    return null;
  }
  let r;
  if (t.typed) r = { kind: 'input', text: `You typed ${nf(t.s.v)} in this cell. It should be worked out with a formula: ${code(t.p.node)} = ${nf(t.p.v)}${lookalike(t.s.v, t.p.v) ? '. Your number looks like a mistyped or rounded copy of it' : ''}.` };
  else if (t.p.extra) {
    const cs = Object.keys(t.p.extra), nm = (c) => (ref.names && ref.names[c] ? stepName(ref.names[c]) : '');
    const fresh = cs.filter((c) => raw[c] === undefined), changed = cs.filter((c) => raw[c] !== undefined);
    const li = (c) => `<li><b>${c}</b>${raw[c] !== undefined ? ` <code>${esc(raw[c])}</code> = ${nf(S.num(c))} should be` : ''} <code>=${esc(ser(t.p.extra[c]))}</code>${raw[c] !== undefined ? ` = ${nf(new Sheet({ ...raw }, t.p.extra).num(c))}` : ''}</li>`;
    if (!fresh.length) r = { kind: 'input', text: `<b>Your helper cells are not right yet.</b> This step uses ${code(t.p.node)}, and ${changed.length > 1 ? 'these cells give other numbers than they should' : 'this cell gives another number than it should'}${nm(changed[0]) ? ` (${esc(nm(changed[0]))}${changed.length > 1 ? ' and so on' : ''})` : ''}: <ul>${changed.map(li).join('')}</ul>` };
    else r = { kind: 'missing', text: `<b>A step is missing.</b> This place needs ${cs.length > 1 ? `${cs.length} helper numbers` : 'a helper number'} that ${changed.length ? 'are not all on your sheet yet' : cs.length > 1 ? 'are not on your sheet yet' : 'is not on your sheet yet'}${nm(cs[0]) ? ` (${esc(nm(cs[0]))}${cs.length > 1 ? ' and so on' : ''})` : ''}. Work ${cs.length > 1 ? 'them' : 'it'} out first: <ul>${cs.map(li).join('')}</ul>Then use ${cs.length > 1 ? 'them' : 'it'}: ${code(t.p.node)}.${t.s.k !== 'empty' && !eq(t.s, t.p.node) && ser(t.s) !== ser(t.p.node) ? ` What you have now, ${code(t.s)}, is a different way that does not give this number.` : ''}` };
  } else r = diff(t.s, t.p.node);
  const st = t.step || t.p.owner;
  return { ...t, kind: r.kind, text: r.text, name: ref.names && ref.names[st], newRaw: '=' + ser(t.newTree), extraRaw: t.p.extra ? Object.fromEntries(Object.entries(t.p.extra).map(([c, n]) => [c, '=' + ser(n)])) : null };
}
// a hand-typed copy: the same digits rounded, or one digit wrong
function lookalike(u, v) {
  if (!isNum(u) || !isNum(v) || u === v || v === 0) return false;
  const q = Math.log10(Math.abs(u / v)); if (Math.abs(q - Math.round(q)) < 1e-9 && Math.abs(q) <= 3) return true;
  const sd = String(Math.abs(u)).replace(/e.*$/, '').replace('.', '').replace(/^0+/, '').length;
  if (sd >= 2 && Math.abs(u - v) <= 0.6 * Math.pow(10, Math.floor(Math.log10(Math.abs(u))) - sd + 1)) return true;
  const a = String(Math.abs(u)).replace('.', ''), b = String(+Math.abs(v).toPrecision(a.length)).replace('.', '');
  return a.length >= 3 && a.length === b.length && [...a].filter((ch, i) => ch !== b[i]).length === 1;
}

// the model's steps on the way to one answer, in order, each with the student's cell that shows it (or null)
// the model's step values with a short plain name each (the part before ':'), to name the student's helper cells
export function stepNamesOf(data, ref) {
  try {
    const M = new Sheet({ ...data, ...ref.cells }), out = [];
    Object.keys(ref.cells).forEach((q) => { const nm = ref.names && ref.names[q]; const v = M.num(q); if (!nm || !isNum(v)) return; const x = String(nm), i = x.indexOf(':'); const short = (i > 0 && i < 50 ? x.slice(0, i) : x).trim(); if (short.length <= 50) out.push({ v, name: short, uses: dataOf({ ...data, ...ref.cells }, q, data) }); });
    return out;
  } catch (_) { return []; }
}
export function stepPath(raw, data, ref, ai, ansRef = null) {
  try {
    const M = new Sheet({ ...data, ...ref.cells }), S = new Sheet(raw), rAns = ref.answers[ai];
    const order = Object.keys(ref.cells), deps = chainOf({ ...data, ...ref.cells }, rAns).filter((c) => ref.cells[c] !== undefined);
    deps.sort((x, y) => order.indexOf(x) - order.indexOf(y));
    const used = new Set(), mineChain = ansRef ? chainOf(raw, ansRef).filter((c) => data[c] === undefined) : [];
    return deps.map((q) => {
      const ok = (c) => data[c] === undefined && !used.has(c) && String(raw[c])[0] === '=' && same(S.num(c), v, 1e-9);
      // a cell on the way to the student's own answer first: another cell may show the same number by chance
      const v = M.num(q), mine = (mineChain.find(ok) || (mineChain.length ? null : Object.keys(raw).find(ok)));
      if (mine) used.add(mine);
      return { ref: q, name: ref.names && ref.names[q], formula: ref.cells[q], value: v, cell: mine || null };
    });
  } catch (_) { return []; }
}
