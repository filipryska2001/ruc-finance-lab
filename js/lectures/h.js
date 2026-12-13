// Small helpers shared by the lecture and exam generators.
import { n } from '../core.js';
import * as F from '../fin.js';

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
export function withHints(e) {
  return { ...e, gen(rng) {
    const ex = e.gen(rng);
    const how = ex.how || 'Decide what is being asked for: a value today, a value in the future, a payment, a rate or a number of periods. The <b>Formulas</b> button lists the formulas of this lecture.';
    const vars = ex.vars || `The given numbers: ${ex.data.filter((d) => d[1] !== '' && d[1] != null).map((d) => `${esc(d[0])} = ${esc(d[1])}`).join(' · ')}`;
    const calc = ex.steps.filter((st) => st.x || st.v);
    let from = 0;
    ex.answers.forEach((a, ai) => {
      if (a.hints) return;
      const f = fmts(a.value);
      let idx = calc.findIndex((st, i) => i >= from && st.v && f.some((x) => String(st.v).includes(x)));
      if (idx < 0) idx = calc.findIndex((st, i) => i >= from && f.some((x) => st.t.includes(x)));
      const mine = idx < 0 ? calc.slice(from) : calc.slice(from, idx + 1);
      if (idx >= 0) from = idx + 1;
      const setup = a.setup || (mine.length ? stepList(mine) : stepList(calc));
      a.hints = [ai === 0 || ex.answers.length === 1 ? how : (a.how || `Build on the parts you already have. The idea behind the whole exercise: ${how}`), vars, `Set it up like this and do the calculation yourself:${setup}`];
    });
    ex.hints = ex.answers[0].hints;
    return ex;
  } };
}
