// Small helpers shared by the lecture and exam generators.
import { n } from '../core.js';
import * as F from '../fin.js';
import { helper } from '../refs/helper.js';

// Price of a coupon bond. c = coupon rate, y = yield (both per year), t = years, m = coupons per year.
export const bond = (c, y, t, face = 1000, m = 1) => -F.pv(y / m, t * m, (c * face) / m, face);

export const sum = (a) => a.reduce((x, y) => x + y, 0);

// NPV of cash flows that start at year 0.
export const npv0 = (r, cfs) => cfs.reduce((a, c, i) => a + c / Math.pow(1 + r, i), 0);

// HTML table for the problem text. First column is left-aligned.
export const table = (head, rows) => `<table class="data"><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;

// Cash-flow table for one or more projects: names = ['A','B'], cfs = [[...],[...]] starting at year 0.
export const cfTable = (names, cfs) => table(['Year', ...names], cfs[0].map((_, i) => [i, ...cfs.map((c) => n(c[i], 0))]));

// Spreadsheet rows for the same thing (label in A, values in B, C...).
export const cfData = (names, cfs) => [['Year', ...names], ...cfs[0].map((_, i) => [i, ...cfs.map((c) => c[i])])];

// "a/b^1 + c/b^2" style text
export const pvText = (cfs, r, start = 1) => cfs.map((c, i) => `${n(c, c % 1 ? 2 : 0)}/${+(1 + r).toFixed(4)}^${i + start}`).join(' + ');

// Invented company and people names so every version reads like a new case.
const FIRMS = ['Nordlys Energi A/S', 'Fjordline Foods', 'Birkely Møbler A/S', 'Havbrise Shipping', 'Kastanje Software', 'Lindegaard Pharma', 'Solsikke Bikes', 'Granit Byg A/S', 'Tangkrogen Robotics', 'Mosevang Dairy', 'Klitrose Hotels', 'Egeskov Tools', 'Vesterhav Wind', 'Rosenholm Media', 'Bøgelund Paper', 'Strandvejen Coffee', 'Hyldeblomst Drinks', 'Skovsø Logistics'];
const PEOPLE = ['Freja', 'Magnus', 'Ida', 'Oskar', 'Signe', 'Malthe', 'Alma', 'Viggo', 'Clara', 'Emil', 'Nora', 'Anton', 'Karla', 'Storm', 'Liva', 'Aksel'];
export const firm = (r) => r.pick(FIRMS);
export const person = (r) => r.pick(PEOPLE);
export const two = (r, arr) => r.shuffle(arr).slice(0, 2);
export const firms2 = (r) => two(r, FIRMS);

// Black–Scholes with continuous compounding. Returns d1, d2, call and put.
export function bs(S, E, r, sig, T) {
  const d1 = (Math.log(S / E) + (r + sig * sig / 2) * T) / (sig * Math.sqrt(T)), d2 = d1 - sig * Math.sqrt(T);
  const call = S * F.normsdist(d1) - E * Math.exp(-r * T) * F.normsdist(d2);
  return { d1, d2, n1: F.normsdist(d1), n2: F.normsdist(d2), call, put: call + E * Math.exp(-r * T) - S };
}

// Three hints, opened one at a time by the student. The app shows the hints of the first answer that is not yet right.
// 1 = which kind of problem and which formula (`how`), 2 = what is what (`vars`), 3 = how to set up the calculation, without results.
// Hint 3 is built from the solution steps that lead to that answer (matched through the step's result).
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmts = (v) => [n(v), n(v, 0), n(v, 4), (v * 100).toFixed(2) + '%', (v * 100).toFixed(4) + '%', ...[2, 3, 4, 5].map((d) => (+v.toFixed(d)).toLocaleString('en-US', { maximumFractionDigits: d }))];
const stepList = (steps) => `<ol>${steps.map((st) => `<li>${st.t}${st.x ? ` <code>${esc(st.x)}</code>` : ''}</li>`).join('')}</ol>`;
// ---- hint 3 from the model solution sheet (refs/l<n>.js), the same steps "Explain my mistake" checks against ----
const CELL = /(?<![A-Za-z0-9_$.])\$?([A-H])\$?(\d{1,3})(?::\$?([A-H])\$?(\d{1,3}))?(?![A-Za-z0-9_(])/g;
function cellsIn(f) {
  const out = []; String(f).replace(CELL, (m, c1, r1, c2, r2) => { if (!c2) { out.push(c1 + r1); return m; }
    for (let c = c1.charCodeAt(0); c <= c2.charCodeAt(0); c++) for (let r = +r1; r <= +r2; r++) out.push(String.fromCharCode(c) + r); return m; });
  return out;
}
function dataLabels(ex) {
  const raw = {}; ex.data.forEach((row, i) => row.forEach((v, c) => { if (v !== '' && v !== null && v !== undefined) raw['ABCDEFGH'[c] + (i + 1)] = v; }));
  const isTxt = (v) => typeof v === 'string' && v.trim() !== '' && !/^[-+]?[\d.,]+%?$/.test(v.trim());
  let hr = 0; for (let r = 1; r <= 12 && !hr; r++) if (isTxt(raw['A' + r]) && isTxt(raw['B' + r])) hr = r;
  const head = (c) => (hr && isTxt(raw[c + hr]) ? String(raw[c + hr]) : '');
  const label = (ref) => { const c = ref[0], r = +ref.slice(1), inT = hr && r > hr, left = raw['A' + r];
    if (c === 'A') return inT && head('A') ? `${head('A')} ${left}` : '';
    const leftNum = left !== undefined && !isTxt(left);
    const row = left === undefined ? '' : leftNum ? (inT && head('A') ? `${head('A')} ${left}` : '') : String(left);
    const col = inT && head(c) && (leftNum || raw['C' + r] !== undefined) ? head(c) : '';
    return row && col ? (leftNum ? `${col}, ${row}` : `${row}, ${col}`) : row || col; };
  return { raw, label };
}
// one hint 3 per answer: the model steps on the way to that answer that earlier answers did not need yet
export function refHints(ex, ref) {
  if (!ref || !ref.cells || !Array.isArray(ref.answers) || ref.answers.length !== ex.answers.length) return null;
  const { raw, label } = dataLabels(ex), order = Object.keys(ref.cells);
  const chain = (c0) => { const seen = new Set(), go = (c) => { if (seen.has(c) || ref.cells[c] === undefined) return; seen.add(c); cellsIn(ref.cells[c]).forEach(go); }; go(c0); return seen; };
  const done = new Map(); // cell -> how to name it in a later part
  const out = ref.answers.map((ans, ai) => {
    const mine = [...chain(ans)].filter((c) => !done.has(c)).sort((a, b) => order.indexOf(a) - order.indexOf(b));
    if (!mine.length) return null;
    const num = new Map(mine.map((c, i) => [c, i + 1])), told = new Set();
    const items = mine.map((c) => {
      const nm = String((ref.names || {})[c] || ''), k = nm.indexOf(':');
      const title = k > 0 ? `<b>${esc(nm.slice(0, k))}</b>:${esc(nm.slice(k + 1))}` : `<b>${esc(nm)}</b>`;
      const legend = [];
      const f = String(ref.cells[c]).replace(CELL, (m, c1, r1, c2) => {
        if (c2) { const all = cellsIn(m); if (all.every((q) => num.has(q))) return `[steps ${num.get(all[0])} to ${num.get(all[all.length - 1])}]`; if (all.every((q) => done.has(q) || num.has(q))) return `[${done.get(all[0]) || 'step ' + num.get(all[0])} … ${done.get(all[all.length - 1]) || 'step ' + num.get(all[all.length - 1])}]`; const a = all.filter((q) => raw[q] !== undefined && !told.has(q)); if (a.length) { a.forEach((q) => told.add(q)); const l1 = label(a[0]), l2 = label(a[a.length - 1]); if (l1) legend.push(`${m} = ${esc(l1)}${a.length > 1 && l2 ? ' … ' + esc(l2) : ''}`); } return m; }
        const q = c1 + r1;
        if (num.has(q)) return `[step ${num.get(q)}]`;
        if (done.has(q)) return `[${done.get(q)}]`;
        if (raw[q] !== undefined && !told.has(q)) { told.add(q); const l = label(q); if (l) legend.push(`${q} = ${esc(l)}`); }
        return m;
      });
      return `<li>${title} <code>${esc(f)}</code>${legend.length ? `<br><span class="muted small">${legend.join(' · ')}</span>` : ''}</li>`;
    });
    const lab = String(ex.answers[ai].label || `answer ${ai + 1}`).replace(/<[^>]+>/g, '');
    const short = lab.length > 40 ? `your answer ${ai + 1}` : `your ${lab.charAt(0).toLowerCase() + lab.slice(1)}`;
    mine.forEach((c) => { const nm = String((ref.names || {})[c] || ''), k = nm.indexOf(':'); done.set(c, c === ans ? short : (k > 0 ? nm.slice(0, k) : nm).slice(0, 50).toLowerCase()); });
    done.set(ans, short);
    return `<ol>${items.join('')}</ol>`;
  });
  return out;
}
// answers where Opus judges found the hand-written hint 3 better than the model-sheet one (19 Dec)
const OLD3 = new Set(["arbitrage:0", "binomial:1", "black-scholes:0", "bond-price:1", "changing-r:1", "changing-r:2", "ear:1", "futures:0", "futures:1", "hedge-with-options:0", "hedge-with-options:1", "mirr:0", "mirr:1", "mirr:2", "npv-operating:1", "parity-put:0", "parity-solve:0", "payback:0", "payback:1", "pi:2", "portfolio-beta:0", "synthetic-forward:0", "synthetic-forward:1", "two-year:4", "wacc-solve:0"]);
export function withHints(e, refs) {
  return { ...e, gen(rng) {
    const ex = e.gen(rng);
    const how = ex.how || 'Decide what is being asked for: a value today, a value in the future, a payment, a rate or a number of periods. The <b>Formulas</b> button lists the formulas of this lecture.';
    const vars = ex.vars || `The given numbers: ${ex.data.filter((d) => d[1] !== '' && d[1] != null).map((d) => `${esc(d[0])} = ${esc(d[1])}`).join(' · ')}`;
    const calc = ex.steps.filter((st) => st.x || st.v);
    let model = null;
    try { const f = refs && typeof refs === 'object' && refs[e.id]; if (f && globalThis.__HINT_REF !== 0) model = refHints(ex, f(ex, helper(ex))); } catch (_) { model = null; }
    let from = 0;
    ex.answers.forEach((a, ai) => {
      if (a.hints) return;
      const f = fmts(a.value);
      let idx = calc.findIndex((st, i) => i >= from && st.v && f.some((x) => String(st.v).includes(x)));
      if (idx < 0) idx = calc.findIndex((st, i) => i >= from && f.some((x) => st.t.includes(x)));
      const mine = idx < 0 ? calc.slice(from) : calc.slice(from, idx + 1);
      if (idx >= 0) from = idx + 1;
      const setup = a.setup || (!OLD3.has(`${e.id}:${ai}`) && model && model[ai]) || (mine.length ? stepList(mine) : stepList(calc));
      a.hints = [ai === 0 || ex.answers.length === 1 ? how : (a.how || `Build on the parts you already have. The idea behind the whole exercise: ${how}`), vars, `Set it up like this and do the calculation yourself:${setup}`];
    });
    ex.hints = ex.answers[0].hints;
    return ex;
  } };
}
