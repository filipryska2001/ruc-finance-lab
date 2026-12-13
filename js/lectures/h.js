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

// Three hints per exercise, opened one at a time by the student:
// 1 = which kind of problem and which formula, 2 = what is what, 3 = how to set up the calculation (no results).
// Generators give `how` and `vars`; hint 3 is `setup` if given, otherwise the solution steps without their results.
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function withHints(e) {
  return { ...e, gen(rng) {
    const ex = e.gen(rng);
    if (!ex.hints) {
      const setup = ex.setup || `<ol>${ex.steps.filter((st) => st.x || st.v).map((st) => `<li>${st.t}${st.x ? ` <code>${esc(st.x)}</code>` : ''}</li>`).join('')}</ol>`;
      ex.hints = [ex.how || 'Read the question again and decide what is being asked for: a value today, a value in the future, a payment, a rate or a number of periods. The formula recap (button at the top) lists the formulas for this lecture.',
        ex.vars || `The given numbers are: ${ex.data.filter((d) => d[1] !== '' && d[1] != null).map((d) => `${esc(d[0])} = ${esc(d[1])}`).join(' · ')}`,
        `Set it up like this, then do the calculation yourself:${setup}`];
    }
    return ex;
  } };
}
