// Lecture 4: NPV and other investment criteria (Ch 8).
import { n, s, p, ps } from '../core.js';
import * as F from '../fin.js';
import { sum, npv0, cfTable, cfData, firm, pvText, withHints } from './h.js';
import REFS from '../refs/l4.js';

const recap = `
<h3>Words you need</h3>
<div class="formulas">
  <div>A <b>project</b> costs money today (year 0) and gives money back in later years. These amounts are the <b>cash flows</b>. Money out is negative, money in is positive.</div>
  <div>The <b>discount rate</b> (also: required return) is the yearly return the firm must earn on the project. Money that comes later is worth less today, so each cash flow is divided by (1 + r)<sup>t</sup>. That is called <b>discounting</b>.</div>
</div>
<h3>Net present value</h3>
<div class="formulas">
  <div><b>NPV</b> (net present value) = what all future cash flows are worth today, minus the cost: −Cost + Σ CF<sub>t</sub> / (1 + r)<sup>t</sup>. It tells you how much richer the project makes the firm, in money. Say yes if NPV is above 0. Excel: <code>=NPV(r, CF1:CFn) + CF0</code> (Excel's NPV starts discounting at year 1, so add the year-0 cash flow outside).</div>
  <div>The discount rate r must fit the risk of the project. Often it is the firm's WACC (its average cost of financing), or a rate from the CAPM.</div>
</div>
<h3>IRR and its problems</h3>
<div class="formulas">
  <div><b>IRR</b> (internal rate of return): the discount rate that makes the NPV exactly 0. You can read it as the yearly return the project itself gives. Say yes if the IRR is above the required return. Excel: <code>=IRR(CF0:CFn)</code></div>
  <div><b>Mutually exclusive projects</b> means you can only pick one. Then the IRR can point to the wrong one, because it does not see how big a project is or when the money comes. <b>Pick the one with the highest NPV.</b></div>
  <div><b>Crossover rate</b>: the discount rate at which two projects have the same NPV. Find it like this: subtract the cash flows of one project from the other, year by year, and take the IRR of those <i>differences</i>.</div>
  <div><b>Non-conventional cash flows</b>: the sign changes more than once (for example minus, plus, minus). Then there can be several IRRs or none, and the IRR rule cannot be trusted. Try IRR with different guesses: <code>=IRR(range, 0.5)</code>.</div>
  <div><b>MIRR</b> (modified IRR) fixes this. First tidy the cash flows so that money goes out only at the start and comes in only at the end. Then MIRR = (FV / PV)<sup>1/T</sup> − 1.<br><b>Discounting approach</b>: move every negative cash flow back to year 0 with the discount rate. Then take the normal IRR.<br><b>Reinvestment approach</b>: move every cash flow after year 0 forward to the last year with the reinvestment rate (the rate the firm earns on cash it gets early).<br><b>Combination approach</b>: negatives back to year 0 with the discount rate, positives forward to the last year with the reinvestment rate.</div>
</div>
<h3>Other rules</h3>
<div class="formulas">
  <div><b>Payback</b> = how many years it takes to get the cost back. Add up the cash flows year by year (the running total is the <b>cumulative</b> cash flow) until the cost is covered. For the part of the last year: amount still missing / cash flow of that year.</div>
  <div><b>Discounted payback</b>: the same, but discount each cash flow first. It is always longer than the normal payback.</div>
  <div><b>Profitability index</b>: PI = present value of the future cash flows / cost today. It shows the value you get per krone invested. Say yes if PI is above 1.</div>
  <div><b>Average accounting return</b>: AAR = average net income (profit after tax) / average book value (what the investment is worth in the accounts). If the cost is written off evenly down to zero (straight-line depreciation), the average book value is cost / 2.</div>
</div>
<p class="tip">On the exam: calculate NPV and IRR for both projects. Say which project each rule picks. Then choose with the NPV, because it shows the value created in money.</p>
`;

// conventional project: cost then inflows, as multiples of the cost
function project(r, years, lo = 0.22, hi = 0.55) {
  const I = r.pick([20, 40, 50, 75, 100, 120, 150, 200, 250, 400, 600, 900]) * 1000;
  const unit = I >= 200000 ? 5000 : 1000;
  const cfs = [-I, ...Array.from({ length: years }, () => Math.round(I * r.step(lo, hi, 0.01) / unit) * unit)];
  return cfs;
}
function payback(cfs) {
  let cum = cfs[0];
  for (let i = 1; i < cfs.length; i++) {
    if (cum + cfs[i] >= 0) return i - 1 + -cum / cfs[i];
    cum += cfs[i];
  }
  return NaN;
}
const disc = (cfs, r) => cfs.map((c, i) => c / Math.pow(1 + r, i));
const rows1 = (cfs) => cfs.map((c, i) => [`Year ${i}`, c]);

const npvIrr = {
  id: 'npv-irr', title: 'NPV and IRR of one project', ch: 'Ch 8',
  gen(r) {
    const T = r.int(3, 6), cfs = project(r, T, 0.18, 0.5), k = r.step(0.05, 0.16, 0.01), f = firm(r);
    const v = npv0(k, cfs), irr = F.irr(cfs);
    return {
      text: `<p>${f} can buy a new production line for ${n(-cfs[0], 0)} today. It is expected to bring in the net cash flows below at the end of each year, and then it is worn out. Projects with this risk must earn ${ps(k)} per year.</p>
${cfTable(['Cash flow'], [cfs])}<p>What is the NPV and the IRR? Should the firm invest?</p>`,
      how: `The firm pays an amount today and gets cash in later years. To see if that is worth it, bring every later cash flow back to today's value (discount it with the required return) and add everything up, including the cost. That sum is the NPV. The IRR is the discount rate that would make the NPV exactly zero. You can read it as the yearly return of the project.`,
      vars: `CF0 = −${n(-cfs[0], 0)} (the cost, negative) · CF1…CF${T} = the yearly cash flows · r = ${ps(k)} (required return)`,
      data: [['Required return', ps(k)], ...rows1(cfs)],
      answers: [
        { label: 'NPV', value: v, kind: 'money', mistakes: [
          { value: v / (1 + k), msg: 'You put the year-0 cost inside Excel\'s NPV function. Excel thinks the first number comes after one year, so everything was discounted one year too much. Write =NPV(r, year 1 to last) + year 0.' },
          { value: v - cfs[0], msg: 'That is what the future cash flows are worth today. You still have to subtract the cost to get the NPV.' },
          { value: sum(cfs), msg: 'You just added the cash flows. Money that comes later is worth less today, so divide each one by (1 + r)^year first.' }] },
        { label: 'IRR', value: irr, kind: 'pct', mistakes: [] },
      ],
      steps: [
        { t: `Bring each yearly cash flow back to today (divide by (1 + r) once for each year it is away), add them, and subtract the cost: NPV = −${n(-cfs[0], 0)} + ${pvText(cfs.slice(1), k)}`, x: `=NPV(${k}, B3:B${T + 2}) + B2`, v: n(v) },
        { t: 'Let the spreadsheet find the IRR: the discount rate that makes the NPV zero. Include the year-0 cost in the range', x: `=IRR(B2:B${T + 2})`, v: p(irr) },
        { t: v > 0 ? `The NPV is positive, so the project adds value. The IRR (${p(irr)}) is also above the required ${ps(k)}. Both rules say <b>invest</b>.` : `The NPV is negative, so the project destroys value. The IRR (${p(irr)}) is also below the required ${ps(k)}. Both rules say <b>do not invest</b>.` },
      ],
    };
  },
};

const paybackEx = {
  id: 'payback', title: 'Payback and discounted payback', ch: 'Ch 8',
  gen(r) {
    let cfs, k, dp;
    do { cfs = project(r, r.int(4, 6), 0.25, 0.5); k = r.step(0.06, 0.15, 0.01); dp = payback(disc(cfs, k)); } while (!isFinite(dp));
    const pb = payback(cfs), d = disc(cfs, k), f = firm(r);
    let cum = cfs[0]; const cums = cfs.map((c, i) => (i ? (cum += c) : cum));
    let dc = d[0]; const dcums = d.map((c, i) => (i ? (dc += c) : dc));
    return {
      text: `<p>The board of ${f} wants to know how fast an investment of ${n(-cfs[0], 0)} pays for itself. The expected cash flows are below, and the required return is ${ps(k)}. Cash flows arrive evenly through each year.</p>
${cfTable(['Cash flow'], [cfs])}<p>What is the payback period and the discounted payback period (in years)?</p>`,
      how: `Payback asks: after how many years has the firm got its money back? Make a running total of the cash flows, starting with the cost as a negative number. Find the year where the total becomes positive. For the discounted payback, first divide each cash flow by (1 + r)<sup>t</sup> and then do exactly the same.`,
      vars: `Cost = ${n(-cfs[0], 0)} · r = ${ps(k)} (only used for the discounted version) · fraction of the final year = amount still missing / that year's cash flow`,
      data: [['Required return', ps(k)], ...rows1(cfs)],
      answers: [
        { label: 'Payback (years)', value: pb, kind: 'years', mistakes: [
          { value: Math.ceil(pb), msg: 'You rounded up to a whole year. The money comes in evenly during the year, so count only the part of the last year you need: amount still missing / cash flow of that year.' },
          { value: dp, msg: 'That is the discounted payback. The normal payback uses the cash flows as they are, without discounting.' }] },
        { label: 'Discounted payback (years)', value: dp, kind: 'years', mistakes: [
          { value: pb, msg: 'That is the normal payback. For the discounted payback, first divide each cash flow by (1 + r)^year, then make the running total.' },
          { value: Math.ceil(dp), msg: 'You rounded up to a whole year. Count only the part of the last year you need: amount still missing / discounted cash flow of that year.' }] },
      ],
      steps: [
        { t: `Make a running total of the cash flows, starting with the cost: ${cums.map((c, i) => `year ${i}: ${n(c, 0)}`).join(', ')}` },
        { t: `The total becomes positive during year ${Math.ceil(pb)}. Payback = full years before that + amount still missing / cash flow of that year = ${Math.ceil(pb) - 1} + ${n(-cums[Math.ceil(pb) - 1], 0)} / ${n(cfs[Math.ceil(pb)], 0)}`, v: s(pb, 2) + ' years' },
        { t: `Now discount each cash flow (divide by (1 + ${k})^year): ${d.slice(1).map((c) => n(c)).join(', ')}` },
        { t: `Make the running total again, now with the discounted cash flows: ${dcums.map((c) => n(c)).join(', ')}` },
        { t: `Same rule as before. Discounted payback = full years + amount still missing / discounted cash flow of that year = ${Math.ceil(dp) - 1} + ${n(-dcums[Math.ceil(dp) - 1])} / ${n(d[Math.ceil(dp)])}`, v: s(dp, 2) + ' years' },
      ],
    };
  },
};

function pair(r) {
  const I = r.pick([50, 80, 100, 150, 200, 300, 500]) * 1000, u = I / 100;
  const rd = (x) => Math.round(x / u) * u;
  const T = r.pick([3, 4]);
  const front = T === 3 ? [0.55, 0.4, 0.25] : [0.45, 0.35, 0.25, 0.2];
  const back = T === 3 ? [0.15, 0.4, 0.8] : [0.12, 0.3, 0.42, 0.62];
  const A = [-I, ...front.map((x) => rd(I * (x + r.step(-0.04, 0.04, 0.01))))];
  const B = [-I, ...back.map((x) => rd(I * (x + r.step(-0.04, 0.04, 0.01))))];
  return { I, A, B, T };
}

const twoProjects = {
  id: 'mutually-exclusive', title: 'Two mutually exclusive projects', ch: 'Ch 8 · exam classic',
  gen(r) {
    const { I, A, B, T } = pair(r), k = r.step(0.04, 0.14, 0.01), f = firm(r);
    const va = npv0(k, A), vb = npv0(k, B), ia = F.irr(A), ib = F.irr(B), best = Math.max(va, vb);
    const conflict = (va > vb) !== (ia > ib);
    return {
      text: `<p>${f} has room for only one of two machines. Each costs ${n(I, 0)} today and lasts ${T} years. The finance team uses a discount rate of ${ps(k)}.</p>
${cfTable(['Machine A', 'Machine B'], [A, B])}<p>Calculate the NPV and IRR of each machine. Which one should the firm buy?</p>`,
      how: `"Only one of two" means the firm must choose (the projects are mutually exclusive). Calculate the NPV and the IRR for each machine. If the two rules point to different machines, follow the NPV. It shows how much value the machine adds in money, and that is what the owners care about.`,
      vars: `CF0 = −${n(I, 0)} for both · r = ${ps(k)} · each column is one project's cash flows, year 1 to ${T}`,
      data: [['Discount rate', ps(k)], ...cfData(['A', 'B'], [A, B])],
      answers: [
        { label: 'NPV of A', value: va, kind: 'money', mistakes: [{ value: va / (1 + k), msg: 'You put the year-0 cost inside Excel\'s NPV function, so everything was discounted one year too much. Write =NPV(r, year 1 to last) + year 0.' }, { value: vb, msg: 'That is the NPV of B.' }] },
        { label: 'NPV of B', value: vb, kind: 'money', mistakes: [{ value: vb / (1 + k), msg: 'You put the year-0 cost inside Excel\'s NPV function, so everything was discounted one year too much. Write =NPV(r, year 1 to last) + year 0.' }, { value: va, msg: 'That is the NPV of A.' }] },
        { label: 'IRR of A', value: ia, kind: 'pct', mistakes: [{ value: ib, msg: 'That is the IRR of B.' }] },
        { label: 'IRR of B', value: ib, kind: 'pct', mistakes: [{ value: ia, msg: 'That is the IRR of A.' }] },
        { label: 'NPV of the machine the firm should buy', value: best, kind: 'money', mistakes: [{ value: Math.min(va, vb), msg: 'That is the NPV of the other machine. Pick the machine with the higher NPV, even if the other one has the higher IRR.' }] },
      ],
      steps: [
        { t: 'NPV of machine A: discount its cash flows of years 1 and later, then add the (negative) cost of year 0', x: `=NPV(${k}, B4:B${T + 3}) + B3`, v: n(va) },
        { t: 'NPV of machine B in the same way', x: `=NPV(${k}, C4:C${T + 3}) + C3`, v: n(vb) },
        { t: 'IRR of machine A: the rate that makes its NPV zero. Include year 0 in the range', x: `=IRR(B3:B${T + 3})`, v: p(ia) },
        { t: 'IRR of machine B, the same way', x: `=IRR(C3:C${T + 3})`, v: p(ib) },
        { t: `${conflict ? 'The two rules disagree: ' + (ia > ib ? 'A' : 'B') + ' has the higher IRR, but ' + (va > vb ? 'A' : 'B') + ' has the higher NPV. ' : 'Both rules point to the same machine. '}Choose <b>${va > vb ? 'A' : 'B'}</b>, because it has the higher NPV: it adds ${n(best)} of value. The IRR can point to the wrong project, because it does not look at how much money is involved or when it comes.` },
      ],
    };
  },
};

const crossover = {
  id: 'crossover', title: 'Crossover rate of two projects', ch: 'Ch 8',
  gen(r) {
    let A, B, I, T, x;
    do { ({ I, A, B, T } = pair(r)); x = F.irr(A.map((a, i) => a - B[i]).slice(1)); } while (!(x > 0.01 && x < 0.6) || sum(B) <= sum(A));
    const v = npv0(x, A), f = firm(r);
    return {
      text: `<p>${f} compares two ways of entering a new market. Plan A pays back quickly; plan B pays more, but later. Both cost ${n(I, 0)}.</p>
${cfTable(['Plan A', 'Plan B'], [A, B])}<p>At which discount rate is the firm indifferent between the two plans (the crossover rate)? What is the NPV of each plan at that rate?</p>`,
      how: `"Indifferent" means both plans are equally good, so their NPVs are equal. If NPV(A) = NPV(B), then the NPV of the difference A − B is zero. A rate that makes an NPV zero is an IRR. So: subtract the cash flows year by year, and take the IRR of those differences.`,
      vars: `Difference each year = A − B (year 0 is ${n(0, 0)} because the costs are equal) · crossover rate = IRR of those differences · no discount rate is given because that is what you are solving for`,
      data: cfData(['A', 'B'], [A, B]),
      answers: [
        { label: 'Crossover rate', value: x, kind: 'pct', mistakes: [
          { value: F.irr(A), msg: 'That is the IRR of plan A alone. For the crossover rate, first subtract B from A year by year. Then take the IRR of those differences.' },
          { value: F.irr(B), msg: 'That is the IRR of plan B alone. For the crossover rate, first subtract B from A year by year. Then take the IRR of those differences.' }] },
        { label: 'NPV of either plan at that rate', value: v, kind: 'money', mistakes: [] },
      ],
      steps: [
        { t: `Subtract plan B from plan A, year by year: ${A.map((a, i) => n(a - B[i], 0)).join(', ')}` },
        { t: 'Put these differences in column D. The crossover rate is their IRR, because at that rate A and B have the same NPV', x: `=IRR(D2:D${T + 2})`, v: p(x) },
        { t: `Check: calculate the NPV of plan A with ${p(x)} as the discount rate. Plan B gives the same number`, v: n(v) },
        { t: `If the discount rate is below ${p(x)}, plan B has the higher NPV, because its late cash flows lose little value at low rates. If the rate is above ${p(x)}, plan A is better.` },
      ],
    };
  },
};

const pi = {
  id: 'pi', title: 'Profitability index', ch: 'Ch 8',
  gen(r) {
    const T = r.int(3, 5), cfs = project(r, T, 0.25, 0.55), k = r.step(0.06, 0.15, 0.01), f = firm(r);
    const pvIn = npv0(k, cfs) - cfs[0], I = -cfs[0];
    return {
      text: `<p>${f} has a limited investment budget and ranks projects by how much value they create per krone invested. One candidate costs ${n(I, 0)} and gives the cash flows below. The required return is ${ps(k)}.</p>
${cfTable(['Cash flow'], [cfs])}<p>What is the present value of the future cash flows, the profitability index, and the NPV?</p>`,
      how: `"Value per krone invested" is the profitability index (PI). Take what the future cash flows are worth today (their present value) and divide by the cost. The NPV uses the same two numbers, but subtracts them instead of dividing.`,
      vars: `Cost = ${n(I, 0)} (year 0) · future cash flows = years 1 to ${T} · r = ${ps(k)}`,
      data: [['Required return', ps(k)], ...rows1(cfs)],
      answers: [
        { label: 'PV of future cash flows', value: pvIn, kind: 'money', mistakes: [{ value: pvIn - I, msg: 'That is the NPV, because you subtracted the cost. Here the question is only what the future cash flows are worth today, so leave the cost out.' }] },
        { label: 'Profitability index', value: pvIn / I, kind: 'num', mistakes: [
          { value: (pvIn - I) / I, msg: 'You divided the NPV by the cost. The PI is the present value of the future cash flows (before subtracting the cost) divided by the cost. It is exactly 1 higher than your number.' },
          { value: I / pvIn, msg: 'The fraction is upside down. Put the present value of the future cash flows on top and the cost below.' }] },
        { label: 'NPV', value: pvIn - I, kind: 'money', mistakes: [] },
      ],
      steps: [
        { t: `Find what the cash flows of years 1 to ${T} are worth today. Leave the cost out for now`, x: `=NPV(${k}, B3:B${T + 2})`, v: n(pvIn) },
        { t: `Profitability index = that present value / cost = ${n(pvIn)} / ${n(I, 0)}`, v: s(pvIn / I, 3) },
        { t: `NPV = the same present value − cost = ${n(pvIn)} − ${n(I, 0)}`, v: n(pvIn - I) },
        { t: `The PI is ${pvIn > I ? 'above 1' : 'below 1'} and the NPV is ${pvIn > I ? 'above 0' : 'below 0'}. These two always say the same thing: ${pvIn > I ? 'say yes' : 'say no'} to the project.` },
      ],
    };
  },
};

const aar = {
  id: 'aar', title: 'Average accounting return', ch: 'Ch 8',
  gen(r) {
    const N = r.int(3, 8), I = N * r.step(20, 200, 10) * 1000, t = r.pick([0.22, 0.25, 0.28, 0.3]);
    const dep = I / N, X = Math.round((dep * r.step(1.3, 2.4, 0.1)) / 1000) * 1000, f = firm(r);
    const ni = (X - dep) * (1 - t), a = ni / (I / 2);
    return {
      text: `<p>${f} is thinking about opening a shop. Fitting it out costs ${n(I, 0)}, which is depreciated straight-line to zero over ${N} years. The shop is expected to earn ${n(X, 0)} per year before depreciation and tax. The tax rate is ${ps(t)}.</p>
<p>What is the yearly net income and the average accounting return (AAR)?</p>`,
      how: `The AAR uses numbers from the accounts, not cash flows. It is average <b>net income</b> (profit after depreciation and tax) divided by average <b>book value</b> (the value of the investment in the accounts). So first find the profit: subtract depreciation, then tax. Then divide by the average of the book value at the start and at the end.`,
      vars: `Depreciation = ${n(I, 0)} / ${N} · profit before depreciation and tax = ${n(X, 0)} · tax = ${ps(t)} · book value goes from ${n(I, 0)} to 0, so the average is ${n(I / 2, 0)}`,
      data: [['Investment', I], ['Life (years)', N], ['Profit before depreciation and tax', X], ['Tax rate', ps(t)]],
      answers: [
        { label: 'Net income per year', value: ni, kind: 'money', mistakes: [
          { value: X * (1 - t), msg: 'You forgot depreciation (the yearly write-off of the investment). Subtract it before tax: net income = (profit − depreciation) × (1 − tax rate).' },
          { value: X - dep, msg: 'That is the profit before tax. Net income is what is left after tax, so multiply by (1 − tax rate).' }] },
        { label: 'AAR', value: a, kind: 'pct', mistakes: [
          { value: ni / I, msg: 'You divided by the full cost. The AAR uses the <i>average</i> book value. The value falls evenly from the cost to zero, so the average is cost / 2.' },
          { value: X * (1 - t) / (I / 2), msg: 'On top you need net income: the profit after you subtract depreciation and then tax.' }] },
      ],
      steps: [
        { t: `Depreciation is the yearly write-off of the investment. Spread the cost evenly over the life: ${n(I, 0)} / ${N} = ${n(dep, 0)}` },
        { t: `Net income is the profit after depreciation and tax: (${n(X, 0)} − ${n(dep, 0)}) × (1 − ${t})`, v: n(ni) },
        { t: `The book value starts at the cost and ends at 0. The average is (${n(I, 0)} + 0) / 2 = ${n(I / 2, 0)}` },
        { t: `AAR = average net income / average book value = ${n(ni)} / ${n(I / 2, 0)}`, v: p(a) },
      ],
    };
  },
};

export function mirr3(cfs, k, re) {
  const T = cfs.length - 1;
  const d = cfs.map((c, i) => (i && c < 0 ? 0 : c)); d[0] += sum(cfs.map((c, i) => (i && c < 0 ? c / Math.pow(1 + k, i) : 0)));
  const fvAll = sum(cfs.slice(1).map((c, i) => c * Math.pow(1 + re, T - i - 1)));
  const pvNeg = sum(cfs.map((c, i) => (c < 0 ? c / Math.pow(1 + k, i) : 0)));
  const fvPos = sum(cfs.map((c, i) => (c > 0 ? c * Math.pow(1 + re, T - i) : 0)));
  return { d, disc: F.irr(d), fvAll, reinv: Math.pow(fvAll / -cfs[0], 1 / T) - 1, pvNeg, fvPos, comb: Math.pow(fvPos / -pvNeg, 1 / T) - 1 };
}

const mirr = {
  id: 'mirr', title: 'MIRR with a clean-up cost (three methods)', ch: 'Ch 8',
  gen(r) {
    const T = r.int(4, 5), base = project(r, T - 1, 0.3, 0.5), I = -base[0];
    const cfs = [...base, -Math.round(I * r.step(0.2, 0.45, 0.05) / 1000) * 1000];
    const k = r.step(0.08, 0.13, 0.01), re = +(k - r.pick([0.02, 0.03, 0.04])).toFixed(2), f = firm(r);
    const m = mirr3(cfs, k, re);
    return {
      text: `<p>${f} can open a gravel pit for ${n(I, 0)}. It gives cash flows for ${T - 1} years, and in year ${T} the site must be restored, which costs money. The discount rate is ${ps(k)} and cash can be reinvested at ${ps(re)}.</p>
${cfTable(['Cash flow'], [cfs])}<p>Because the last cash flow is negative, calculate the MIRR with all three methods.</p>`,
      how: `The last cash flow is negative, so the normal IRR cannot be trusted. Tidy the cash flows first. Money the firm pays is moved <b>back</b> to year 0 with the <b>discount</b> rate. Money the firm receives is moved <b>forward</b> to the last year with the <b>reinvestment</b> rate. Then you have one amount at the start (PV) and one at the end (FV), and MIRR = (FV / PV)<sup>1/T</sup> − 1. The three methods differ only in which cash flows they move.`,
      vars: `Discount rate = ${ps(k)} (for moving money back) · reinvestment rate = ${ps(re)} (for moving money forward) · T = ${T} · negatives: year 0 and year ${T}`,
      data: [['Discount rate', ps(k)], ['Reinvestment rate', ps(re)], ...rows1(cfs)],
      answers: [
        { label: 'MIRR, discounting approach', value: m.disc, kind: 'pct', mistakes: [{ value: F.irr(cfs), msg: 'That is the normal IRR. For this method, first move the negative last cash flow back to year 0 (divide it by (1 + discount rate)^years). Then take the IRR of the new cash flows.' }] },
        { label: 'MIRR, reinvestment approach', value: m.reinv, kind: 'pct', mistakes: [{ value: m.comb, msg: 'That is the answer of the combination approach. In the reinvestment approach you move every cash flow after year 0 forward to the last year, also the negative one.' }] },
        { label: 'MIRR, combination approach', value: m.comb, kind: 'pct', mistakes: [{ value: m.reinv, msg: 'That is the answer of the reinvestment approach. In the combination approach the negative last cash flow goes back to year 0 with the discount rate. Only the positive ones go forward.' }] },
      ],
      steps: [
        { t: `<b>Discounting approach</b>. Move the negative last cash flow back to year 0 with the discount rate: ${n(cfs[T], 0)} / (1 + ${k})^${T} = ${n(cfs[T] / Math.pow(1 + k, T))}. Add it to the cost: new year 0 = ${n(m.d[0])}. The last year becomes 0. Now take the normal IRR of the new cash flows`, v: p(m.disc) },
        { t: `<b>Reinvestment approach</b>. Move every cash flow of years 1 to ${T} forward to year ${T} with the reinvestment rate of ${ps(re)} (multiply by (1 + ${re})^years left). Their sum is FV = ${n(m.fvAll)}. Compare it with the cost: MIRR = (${n(m.fvAll)} / ${n(I, 0)})^(1/${T}) − 1`, v: p(m.reinv) },
        { t: `<b>Combination approach</b>. Negative cash flows go back to year 0 with the discount rate: together ${n(-m.pvNeg)}. Positive cash flows go forward to year ${T} with ${ps(re)}: together ${n(m.fvPos)}. MIRR = (${n(m.fvPos)} / ${n(-m.pvNeg)})^(1/${T}) − 1`, v: p(m.comb) },
      ],
    };
  },
};

const multiIrr = {
  id: 'multiple-irr', title: 'Two IRRs: non-conventional cash flows', ch: 'Ch 8',
  gen(r) {
    const r1 = r.pick([0.05, 0.08, 0.1, 0.12]), r2 = r.pick([0.25, 0.3, 0.4, 0.5, 0.6]), K = r.pick([10, 20, 50, 100]) * 1000;
    const cfs = [-K, Math.round(K * (2 + r1 + r2)), -Math.round(K * (1 + r1) * (1 + r2))];
    const k = r.pick([+(r1 - 0.03).toFixed(2), +((r1 + r2) / 2).toFixed(3), +(r1 + 0.05).toFixed(2)]);
    const v = npv0(k, cfs), f = firm(r);
    const A = -cfs[0], Bq = cfs[1], C = -cfs[2], dsc = Math.sqrt(Bq * Bq - 4 * A * C);
    const lo = (Bq - dsc) / (2 * A) - 1, hi = (Bq + dsc) / (2 * A) - 1;
    return {
      text: `<p>${f} is offered a short contract: pay ${n(K, 0)} now, receive ${n(cfs[1], 0)} in one year, and pay ${n(-cfs[2], 0)} in two years to dismantle the equipment. The required return is ${ps(k)}.</p>
<p>The sign of the cash flows changes twice, so there are two IRRs. Find both, and the NPV at the required return.</p>`,
      how: `Look at the signs of the cash flows: minus, plus, minus. The sign changes twice, so there can be two IRRs, and the IRR rule cannot be trusted. Find both: use the spreadsheet's IRR once with a low starting guess and once with a high one. Then decide with the NPV at the required return.`,
      vars: `CF0 = −${n(K, 0)} · CF1 = +${n(cfs[1], 0)} · CF2 = −${n(-cfs[2], 0)} · r = ${ps(k)} for the NPV`,
      data: [['Required return', ps(k)], ...rows1(cfs)],
      answers: [
        { label: 'Lower IRR', value: lo, kind: 'pct', mistakes: [{ value: hi, msg: 'That is the higher of the two IRRs. To find the lower one, give the spreadsheet a low starting guess: =IRR(range, 0).' }] },
        { label: 'Higher IRR', value: hi, kind: 'pct', mistakes: [{ value: lo, msg: 'That is the lower of the two IRRs. To find the higher one, give the spreadsheet a high starting guess: =IRR(range, 0.8).' }] },
        { label: `NPV at ${ps(k)}`, value: v, kind: 'money', mistakes: [{ value: v / (1 + k), msg: 'You put the year-0 cash flow inside Excel\'s NPV function, so everything was discounted one year too much. Write =NPV(r, year 1 to last) + year 0.' }] },
      ],
      steps: [
        { t: 'Ask for the IRR with a low starting guess (the second argument). The spreadsheet finds the IRR closest to the guess', x: '=IRR(B2:B4, 0)', v: p(lo) },
        { t: 'Ask again with a high starting guess to find the other IRR', x: '=IRR(B2:B4, 0.8)', v: p(hi) },
        { t: `You can also do it by hand. Call x = 1 + IRR and multiply the NPV equation by x². That gives a quadratic equation: −${n(K, 0)}x² + ${n(cfs[1], 0)}x − ${n(-cfs[2], 0)} = 0, which gives x = ${s(1 + lo, 4)} or ${s(1 + hi, 4)}.` },
        { t: `Now the NPV at the required return of ${ps(k)}, because the NPV decides`, x: `=NPV(${k}, B3:B4) + B2`, v: n(v) },
        { t: `For this contract the NPV is positive only when the discount rate lies between the two IRRs. At ${ps(k)} the NPV is ${v > 0 ? 'positive, so say yes' : 'negative, so say no'}.` },
      ],
    };
  },
};

const operating = {
  id: 'npv-operating', title: 'NPV from yearly revenues, costs and a resale value', ch: 'Ch 8',
  gen(r) {
    const T = r.int(5, 12), rev = r.step(15, 90, 1) * 1000, cost = Math.round(rev * r.step(0.5, 0.75, 0.05) / 500) * 500;
    const cf = rev - cost, k = r.step(0.07, 0.16, 0.01);
    const I = Math.round(cf * (1 - Math.pow(1 + k, -T)) / k * r.step(0.8, 1.15, 0.05) / 1000) * 1000;
    const S = Math.round(I * r.step(0.05, 0.2, 0.05) / 500) * 500, f = firm(r);
    const v = -I - F.pv(k, T, cf, S), cfs = [-I, ...Array.from({ length: T }, (_, i) => cf + (i === T - 1 ? S : 0))];
    return {
      text: `<p>${f} wants to start a small side business. The equipment costs ${n(I, 0)}. The business should bring in revenues of ${n(rev, 0)} and cash costs of ${n(cost, 0)} every year for ${T} years. After ${T} years the equipment can be sold for ${n(S, 0)}. Similar businesses earn ${ps(k)} per year. Ignore taxes.</p>
<p>What is the NPV and the IRR?</p>`,
      how: `First turn the story into a timeline. The business brings in the same net amount every year: that is an <b>annuity</b> (equal payments). The resale value is one single amount at the end. The equipment is the cost today. NPV = present value of the annuity + present value of the resale value − cost.`,
      vars: `C (yearly net cash flow) = ${n(rev, 0)} − ${n(cost, 0)} = ${n(cf, 0)} · T = ${T} · FV at the end = ${n(S, 0)} (resale) · r = ${ps(k)} · cost = ${n(I, 0)}`,
      data: [['Equipment cost', I], ['Revenue per year', rev], ['Cash costs per year', cost], ['Years', T], ['Resale value', S], ['Return on similar businesses', ps(k)]],
      answers: [
        { label: 'NPV', value: v, kind: 'money', mistakes: [
          { value: -I - F.pv(k, T, cf, 0), msg: 'You left out the money from selling the equipment at the end. Add what that amount is worth today.' },
          { value: -I - F.pv(k, T, rev, S), msg: 'You used the revenues as the yearly cash flow. The business also has costs. Use revenues minus cash costs.' },
          { value: -I - F.pv(k, T, cf, 0) + S, msg: `You added the resale value as if it came today. It comes in year ${T}, so discount it first: divide by (1 + r)^${T}.` }] },
        { label: 'IRR', value: F.irr(cfs), kind: 'pct', mistakes: [] },
      ],
      steps: [
        { t: `First find what the business really brings in each year: revenues − cash costs = ${n(rev, 0)} − ${n(cost, 0)} = ${n(cf, 0)}` },
        { t: `Find what the ${T} yearly cash flows (an annuity) and the resale value at the end are worth today. PV can do both at once: the resale value goes in as the future value`, x: `=-PV(${k}, ${T}, ${cf}, ${S})`, v: n(v + I) },
        { t: `Subtract the cost of the equipment: NPV = ${n(v + I)} − ${n(I, 0)}`, v: n(v) },
        { t: 'IRR: the rate that makes this NPV zero. With equal yearly cash flows RATE finds it (the cost goes in as a negative present value)', x: `=RATE(${T}, ${cf}, -${I}, ${S})`, v: p(F.irr(cfs)) },
      ],
    };
  },
};

const capmNpv = {
  id: 'npv-capm', title: 'NPV when you must find the discount rate first', ch: 'Ch 8 + 12 · exam style',
  gen(r) {
    const rf = r.step(0.01, 0.04, 0.005), mrp = r.step(0.04, 0.08, 0.005), beta = r.step(0.6, 1.8, 0.1);
    const k = rf + beta * mrp, cfs = project(r, r.int(2, 4), 0.3, 0.7), f = firm(r), T = cfs.length - 1;
    const v = npv0(k, cfs), giveRm = r.chance(0.5);
    return {
      text: `<p>${f} has no debt. Its shares have a beta of ${s(beta, 2)}. The risk-free rate is ${ps(rf)} and ${giveRm ? `the expected return on the market portfolio is ${ps(rf + mrp)}` : `the market risk premium is ${ps(mrp)}`}. The firm considers a project with the same risk as its existing business:</p>
${cfTable(['Cash flow'], [cfs])}<p>What discount rate should it use, and what is the NPV?</p>`,
      how: `The text gives no discount rate, so you must find it first. The firm has no debt, so its only financing is equity (the owners' money). Then the discount rate is the return the owners require. You get that from the CAPM: R = Rf + β × (Rm − Rf). After that it is a normal NPV.`,
      vars: `Rf = ${ps(rf)} · β = ${s(beta, 2)} · ${giveRm ? `Rm = ${ps(rf + mrp)}, so the market risk premium is Rm − Rf = ${ps(mrp)}` : `market risk premium (Rm − Rf) = ${ps(mrp)}, already net of Rf`} · cash flows as in the table`,
      data: [['Beta', beta], ['Risk-free rate', ps(rf)], [giveRm ? 'Expected market return' : 'Market risk premium', ps(giveRm ? rf + mrp : mrp)], ...rows1(cfs)],
      answers: [
        { label: 'Discount rate', value: k, kind: 'pct', mistakes: giveRm
          ? [{ value: rf + beta * (rf + mrp), msg: 'You multiplied beta by the whole market return. Beta is multiplied by the extra return of the market over the risk-free rate: Rm − Rf.' }]
          : [{ value: rf + beta * (mrp - rf), msg: 'The market risk premium is already the extra return over the risk-free rate (Rm − Rf). Do not subtract the risk-free rate again.' }, { value: beta * mrp, msg: 'You forgot the risk-free rate. The required return is the risk-free rate plus the reward for risk: R = Rf + β × premium.' }] },
        { label: 'NPV', value: v, kind: 'money', mistakes: [{ value: v / (1 + k), msg: 'You put the year-0 cost inside Excel\'s NPV function, so everything was discounted one year too much. Write =NPV(r, year 1 to last) + year 0.' }] },
      ],
      steps: [
        { t: `First the discount rate. The firm has no debt, so use the return the owners require (CAPM): risk-free rate + beta × market risk premium = ${ps(rf)} + ${s(beta, 2)} × ${ps(mrp)}`, v: p(k) },
        { t: `Now discount the cash flows with that rate and subtract the cost: NPV = −${n(-cfs[0], 0)} + ${pvText(cfs.slice(1), k)}`, x: `=NPV(${+k.toFixed(5)}, B5:B${T + 4}) + B4`, v: n(v) },
        { t: v > 0 ? 'The NPV is positive, so the project adds value: say yes.' : 'The NPV is negative, so the project destroys value: say no.' },
      ],
    };
  },
};

export default {
  id: 'l4', n: 4, title: 'Capital budgeting: NPV, IRR and other rules', chapters: 'Ch 8 · List 4',
  recap,
  exercises: [npvIrr, twoProjects, paybackEx, pi, crossover, aar, operating, capmNpv, mirr, multiIrr].map((e) => withHints(e, REFS)),
};
