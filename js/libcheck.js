// Mistake library + step check.
// js/mistakes/l<n>.js holds, for each exercise, the typical wrong ways to do one step of the model solution
// (js/refs/l<n>.js), each with a checked explanation: { step: 'D5', wrong: '=formula in model cells', why, fix }.
// A student's cell is matched to a library mistake by its number: the wrong formula, worked out on the model sheet
// with the same question numbers, gives exactly the number in the student's cell. The match must still hold when the
// question numbers are moved a little, so a number that is equal by chance does not count.
import { SheetModel } from './sheet.js';
import { chainOf, ast, ser } from './diagnose.js';

const isNum = (v) => typeof v === 'number' && isFinite(v);
const same = (u, v, rel = 1e-9) => isNum(u) && isNum(v) && Math.abs(u - v) <= rel * Math.max(1e-6, Math.abs(v));
const val = (raw, c) => { try { return new SheetModel(raw).value(c); } catch (_) { return NaN; } };

// the question numbers moved a little (same rule as the repair check in explain.js)
function moved(data, seed) {
  let k = seed; const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647);
  const pd = {};
  Object.keys(data).forEach((c) => {
    const r = String(data[c]), pct = /%\s*$/.test(r), v = parseFloat(r.replace('%', ''));
    if (!isFinite(v) || !/^\s*-?[\d.]+\s*%?\s*$/.test(r)) { pd[c] = r; return; }
    if (!pct && Number.isInteger(v) && Math.abs(v) < 100) { pd[c] = r; return; }
    const nv = v * (1 + 0.02 + 0.06 * rnd()); pd[c] = pct ? `${+nv.toFixed(6)}%` : String(+nv.toPrecision(10));
  });
  return pd;
}

// the library entries for one answer that the student's sheet shows, in the order of the solution's steps
export function libMatch({ raw, data, ref, ai, ansRef }) {
  if (!ref || !Array.isArray(ref.lib) || !ref.lib.length || !ref.answers || !ref.answers[ai]) return null;
  if (Object.keys(data).some((c) => String(raw[c] ?? '') !== String(data[c]))) return null; // data moved: no fair test
  const base = { ...data, ...ref.cells }, rAns = ref.answers[ai];
  const order = Object.keys(ref.cells), deps = new Set(chainOf(base, rAns));
  const mine = chainOf(raw, ansRef).filter((c) => data[c] === undefined && String(raw[c] ?? '')[0] === '=');
  const S = new SheetModel(raw), M = new SheetModel(base);
  const sv = Object.fromEntries(mine.map((c) => [c, (() => { try { return S.value(c); } catch (_) { return NaN; } })()]));
  const pds = [moved(data, 7), moved(data, 13)];
  const svP = pds.map((pd) => { const S2 = new SheetModel({ ...raw, ...pd }); return Object.fromEntries(mine.map((c) => [c, (() => { try { return S2.value(c); } catch (_) { return NaN; } })()])); });
  const MP = pds.map((pd) => new SheetModel({ ...base, ...pd }));
  const rightVal = (v, vp) => order.some((R) => { try { return same(M.value(R), v) && MP.every((m, i) => same(m.value(R), vp[i], 1e-7)); } catch (_) { return false; } });
  const hits = [], usedCell = new Set(), usedStep = new Set();
  const overOf = (e) => (e.over && typeof e.over === 'object' ? e.over : { [e.step]: e.wrong });
  const entries = ref.lib.filter((e) => e && deps.has(e.step) && (typeof e.wrong === 'string' || (e.over && typeof e.over[e.step] === 'string'))).sort((x, y) => order.indexOf(x.step) - order.indexOf(y.step));
  for (const e of entries) {
    if (usedStep.has(e.step)) continue;
    const over = overOf(e);
    const wv = val({ ...base, ...over }, e.step), cv = M.value(e.step);
    if (!isNum(wv) || same(wv, cv, 1e-7)) continue;
    // a student cell that shows this wrong number, with these and with moved question numbers
    const cs = mine.filter((q) => !usedCell.has(q) && same(sv[q], wv) && pds.every((pd, i) => same(svP[i][q], val({ ...base, ...pd, ...over }, e.step), 1e-7)));
    if (!cs.length) continue;
    // the wrong number is also the RIGHT number of another step: the student's cell for that step shows it too, so
    // only a cell that builds on another such cell (a copy one step too far) is the mistake
    let c = cs[0];
    if (rightVal(wv, pds.map((pd) => val({ ...base, ...pd, ...over }, e.step)))) {
      const down = cs.filter((q) => cs.some((o) => o !== q && chainOf(raw, q).includes(o)));
      if (!down.length) continue;
      c = down[down.length - 1];
    }
    hits.push({ ...e, cell: c, value: wv, right: cv }); usedCell.add(c); usedStep.add(e.step);
  }
  if (!hits.length) return null;
  // the whole answer explained: the model with all these mistakes gives exactly the student's answer
  const all = Object.assign({}, ...hits.map(overOf));
  const full = same(val({ ...base, ...all }, rAns), val(raw, ansRef)) && pds.every((pd) => same(val({ ...base, ...pd, ...all }, rAns), val({ ...raw, ...pd }, ansRef), 1e-7));
  return { hits, full };
}

// the model formula of a step, written with the student's own cells where they show the same step, else worked
// out from the question's numbers
const inside = (n, R) => { const a = String(n.a || '').replace(/\$/g, ''), b = String(n.b || '').replace(/\$/g, ''); if (!a || !b) return false; const c = R.charCodeAt(0), r = +R.slice(1); return c >= Math.min(a.charCodeAt(0), b.charCodeAt(0)) && c <= Math.max(a.charCodeAt(0), b.charCodeAt(0)) && r >= Math.min(+a.slice(1), +b.slice(1)) && r <= Math.max(+a.slice(1), +b.slice(1)); };
export function mapFormula(ref, data, raw, step, avoid) {
  try {
    const base = { ...data, ...ref.cells }, M = new SheetModel(base), S = new SheetModel(raw);
    const cand = Object.keys(raw).filter((c) => data[c] === undefined && String(raw[c])[0] === '=' && (!avoid || (c !== avoid && !chainOf(raw, c).includes(avoid))));
    const svals = Object.fromEntries(cand.map((c) => [c, (() => { try { return S.value(c); } catch (_) { return NaN; } })()]));
    const go = (n, d) => {
      if (d > 8) throw 0;
      if (n.k === 'ref') { const R = n.v.replace(/\$/g, ''); if (ref.cells[R] === undefined || data[R] !== undefined) return n; const v = M.value(R); const c = cand.find((q) => same(svals[q], v)); if (c) return { k: 'ref', v: c }; const t = ast(String(ref.cells[R])); if (!t) throw 0; return go(t, d + 1); }
      if (n.k === 'range') { const inRange = Object.keys(ref.cells).some((R) => data[R] === undefined && inside(n, R)); if (inRange) throw 0; return n; }
      if (n.k === 'bin') return { ...n, l: go(n.l, d), r: go(n.r, d) };
      if (n.k === 'neg' || n.k === 'pct') return { ...n, e: go(n.e, d) };
      if (n.k === 'fn') return { ...n, args: n.args.map((x) => go(x, d)) };
      return n;
    };
    const t = ast(String(ref.cells[step])); if (!t) return null;
    const f = '=' + ser(go(t, 0));
    return f.length <= 140 ? f : null;
  } catch (_) { return null; }
}
