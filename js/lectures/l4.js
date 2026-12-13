// Lecture 4: NPV and other investment criteria (Ch 8).
import { n, s, p, ps } from '../core.js';
import * as F from '../fin.js';
import { sum, npv0, cfTable, cfData, firm, pvText, withHints } from './h.js';

const recap = `
<h3>Net present value</h3>
<div class="formulas">
  <div><b>NPV</b> = −Cost + Σ CF<sub>t</sub> / (1 + r)<sup>t</sup>. Accept if NPV &gt; 0. Excel: <code>=NPV(r, CF1:CFn) + CF0</code> (Excel's NPV starts discounting at year 1, so add the year-0 cash flow outside).</div>
  <div>The discount rate r is the required return for the project's risk (often the WACC, or a CAPM rate).</div>
</div>
<h3>IRR and its problems</h3>
<div class="formulas">
  <div><b>IRR</b>: the rate where NPV = 0. Accept if IRR &gt; required return. Excel: <code>=IRR(CF0:CFn)</code></div>
  <div><b>Mutually exclusive projects</b>: IRR can rank them wrongly (different size or timing). <b>Choose by NPV.</b></div>
  <div><b>Crossover rate</b>: the rate where two projects have the same NPV = the IRR of the <i>difference</i> between their cash flows.</div>
  <div><b>Non-conventional cash flows</b> (the sign changes more than once) can give several IRRs or none. Try IRR with different guesses: <code>=IRR(range, 0.5)</code>.</div>
  <div><b>MIRR</b>: first tidy the cash flows, then MIRR = (FV / PV)<sup>1/T</sup> − 1.<br>Discounting approach: move negative cash flows to year 0 at the discount rate, then take the IRR.<br>Reinvestment approach: compound all cash flows except the first to the last year at the reinvestment rate.<br>Combination: negatives to year 0 (discount rate), positives to the last year (reinvestment rate).</div>
</div>
<h3>Other rules</h3>
<div class="formulas">
  <div><b>Payback</b> = years until the cumulative cash flow covers the cost. Fraction of the last year = amount still missing / cash flow of that year.</div>
  <div><b>Discounted payback</b>: the same with each cash flow discounted first.</div>
  <div><b>Profitability index</b>: PI = PV of the future cash flows / initial cost. Accept if PI &gt; 1.</div>
  <div><b>Average accounting return</b>: AAR = average net income / average book value. With straight-line depreciation to zero, average book value = cost / 2.</div>
</div>
<p class="tip">On the exam: compute NPV and IRR for both projects, say which one each rule picks, and conclude with NPV because it measures value created in money.</p>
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
      how: `An investment today followed by cash flows in later years: discount every cash flow at the required return and add them up (NPV). The IRR is the discount rate that would make that NPV exactly zero.`,
      vars: `CF0 = −${n(-cfs[0], 0)} (the cost, negative) · CF1…CF${T} = the yearly cash flows · r = ${ps(k)} (required return)`,
      data: [['Required return', ps(k)], ...rows1(cfs)],
      answers: [
        { label: 'NPV', value: v, kind: 'money', mistakes: [
          { value: v / (1 + k), msg: 'You put the year-0 cost inside Excel\'s NPV function, which discounted everything one year too much. Use =NPV(r, year 1 to last) + year 0.' },
          { value: v - cfs[0], msg: 'That is the present value of the inflows. Subtract the initial cost to get the NPV.' },
          { value: sum(cfs), msg: 'You added the cash flows without discounting them.' }] },
        { label: 'IRR', value: irr, kind: 'pct', mistakes: [{ value: F.irr(cfs.slice(1)), msg: 'Include the year-0 cost in the IRR range.' }] },
      ],
      steps: [
        { t: `NPV = −${n(-cfs[0], 0)} + ${pvText(cfs.slice(1), k)}`, x: `=NPV(${k}, B3:B${T + 2}) + B2`, v: n(v) },
        { t: 'IRR: the rate that makes the NPV zero', x: `=IRR(B2:B${T + 2})`, v: p(irr) },
        { t: v > 0 ? `NPV is positive and the IRR (${p(irr)}) is above the required ${ps(k)}: <b>invest</b>.` : `NPV is negative and the IRR (${p(irr)}) is below the required ${ps(k)}: <b>do not invest</b>.` },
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
      how: `Payback asks "when is the cost recovered?", so build a running total (cumulative cash flow) and find the year it turns positive. For discounted payback, first divide each cash flow by (1 + r)<sup>t</sup>, then do the same.`,
      vars: `Cost = ${n(-cfs[0], 0)} · r = ${ps(k)} (only used for the discounted version) · fraction of the final year = amount still missing / that year's cash flow`,
      data: [['Required return', ps(k)], ...rows1(cfs)],
      answers: [
        { label: 'Payback (years)', value: pb, kind: 'years', mistakes: [
          { value: Math.ceil(pb), msg: 'Cash flows arrive evenly through the year, so include the fraction: years before recovery + amount missing / cash flow of the recovery year.' },
          { value: dp, msg: 'That is the discounted payback. The ordinary payback uses the cash flows without discounting.' }] },
        { label: 'Discounted payback (years)', value: dp, kind: 'years', mistakes: [
          { value: pb, msg: 'That is the ordinary payback. Discount each cash flow first.' },
          { value: Math.ceil(dp), msg: 'Include the fraction of the last year: missing amount / discounted cash flow of that year.' }] },
      ],
      steps: [
        { t: `Cumulative cash flow: ${cums.map((c, i) => `year ${i}: ${n(c, 0)}`).join(', ')}` },
        { t: `It turns positive in year ${Math.ceil(pb)}: payback = ${Math.ceil(pb) - 1} + ${n(-cums[Math.ceil(pb) - 1], 0)} / ${n(cfs[Math.ceil(pb)], 0)}`, v: s(pb, 2) + ' years' },
        { t: `Discounted cash flows: ${d.slice(1).map((c) => n(c)).join(', ')}` },
        { t: `Cumulative discounted: ${dcums.map((c) => n(c)).join(', ')}` },
        { t: `Discounted payback = ${Math.ceil(dp) - 1} + ${n(-dcums[Math.ceil(dp) - 1])} / ${n(d[Math.ceil(dp)])}`, v: s(dp, 2) + ' years' },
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
      how: `"Only one of two" means the projects are mutually exclusive. Compute NPV and IRR for each. If the two rules disagree, the NPV decides, because it measures the value created in money.`,
      vars: `CF0 = −${n(I, 0)} for both · r = ${ps(k)} · each column is one project's cash flows, year 1 to ${T}`,
      data: [['Discount rate', ps(k)], ...cfData(['A', 'B'], [A, B])],
      answers: [
        { label: 'NPV of A', value: va, kind: 'money', mistakes: [{ value: va / (1 + k), msg: 'Keep the year-0 cost outside Excel\'s NPV function: =NPV(r, year 1 to last) + year 0.' }, { value: vb, msg: 'That is the NPV of B.' }] },
        { label: 'NPV of B', value: vb, kind: 'money', mistakes: [{ value: vb / (1 + k), msg: 'Keep the year-0 cost outside Excel\'s NPV function.' }, { value: va, msg: 'That is the NPV of A.' }] },
        { label: 'IRR of A', value: ia, kind: 'pct', mistakes: [{ value: ib, msg: 'That is the IRR of B.' }] },
        { label: 'IRR of B', value: ib, kind: 'pct', mistakes: [{ value: ia, msg: 'That is the IRR of A.' }] },
        { label: 'NPV of the machine the firm should buy', value: best, kind: 'money', mistakes: [{ value: Math.min(va, vb), msg: 'Choose the project with the higher NPV, even if the other one has the higher IRR.' }] },
      ],
      steps: [
        { t: 'NPV of A', x: `=NPV(${k}, B4:B${T + 3}) + B3`, v: n(va) },
        { t: 'NPV of B', x: `=NPV(${k}, C4:C${T + 3}) + C3`, v: n(vb) },
        { t: 'IRR of A and B', x: `=IRR(B3:B${T + 3})  and  =IRR(C3:C${T + 3})`, v: `${p(ia)} and ${p(ib)}` },
        { t: `${conflict ? 'The rules disagree: ' + (ia > ib ? 'A' : 'B') + ' has the higher IRR but ' + (va > vb ? 'A' : 'B') + ' has the higher NPV. ' : 'Both rules point the same way. '}Choose <b>${va > vb ? 'A' : 'B'}</b>: it adds ${n(best)} of value. IRR can mislead because it ignores the timing and scale of the cash flows.` },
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
      how: `"Indifferent" means equal NPVs. NPV(A) = NPV(B) is the same as NPV(A − B) = 0, so subtract the cash flows year by year and take the IRR of the differences.`,
      vars: `Difference each year = A − B (year 0 is ${n(0, 0)} because the costs are equal) · crossover rate = IRR of those differences · no discount rate is given because that is what you are solving for`,
      data: cfData(['A', 'B'], [A, B]),
      answers: [
        { label: 'Crossover rate', value: x, kind: 'pct', mistakes: [
          { value: F.irr(A), msg: 'That is the IRR of plan A. The crossover rate is the IRR of the difference A − B.' },
          { value: F.irr(B), msg: 'That is the IRR of plan B. The crossover rate is the IRR of the difference A − B.' }] },
        { label: 'NPV of either plan at that rate', value: v, kind: 'money', mistakes: [] },
      ],
      steps: [
        { t: `Differences A − B: ${A.map((a, i) => n(a - B[i], 0)).join(', ')}` },
        { t: 'Crossover rate = IRR of the differences (put them in column D)', x: `=IRR(D2:D${T + 2})`, v: p(x) },
        { t: `NPV of A at ${p(x)} (B gives the same)`, v: n(v) },
        { t: `Below ${p(x)} plan B has the higher NPV (its late cash flows are worth more at low rates); above it plan A wins.` },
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
      how: `"Value per krone invested" is the profitability index: PV of the future cash flows divided by the cost. It uses the same PV as the NPV, only as a ratio instead of a difference.`,
      vars: `Cost = ${n(I, 0)} (year 0) · future cash flows = years 1 to ${T} · r = ${ps(k)}`,
      data: [['Required return', ps(k)], ...rows1(cfs)],
      answers: [
        { label: 'PV of future cash flows', value: pvIn, kind: 'money', mistakes: [{ value: pvIn - I, msg: 'That is the NPV. Here leave the cost out.' }] },
        { label: 'Profitability index', value: pvIn / I, kind: 'num', mistakes: [
          { value: (pvIn - I) / I, msg: 'That is NPV / cost. PI = PV of future cash flows / cost (so it is 1 higher).' },
          { value: I / pvIn, msg: 'Upside down: PV of future cash flows on top, cost below.' }] },
        { label: 'NPV', value: pvIn - I, kind: 'money', mistakes: [] },
      ],
      steps: [
        { t: `PV of years 1 to ${T}`, x: `=NPV(${k}, B3:B${T + 2})`, v: n(pvIn) },
        { t: `PI = ${n(pvIn)} / ${n(I, 0)}`, v: s(pvIn / I, 3) },
        { t: `NPV = ${n(pvIn)} − ${n(I, 0)}`, v: n(pvIn - I) },
        { t: `PI ${pvIn > I ? '> 1' : '< 1'} and NPV ${pvIn > I ? '> 0' : '< 0'} always agree: ${pvIn > I ? 'accept' : 'reject'}.` },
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
      how: `AAR is an accounting measure, not a cash-flow one: average <b>net income</b> divided by average <b>book value</b>. So first make an income statement (subtract depreciation and tax), then divide by the average of the starting and ending book value.`,
      vars: `Depreciation = ${n(I, 0)} / ${N} · profit before depreciation and tax = ${n(X, 0)} · tax = ${ps(t)} · book value goes from ${n(I, 0)} to 0, so the average is ${n(I / 2, 0)}`,
      data: [['Investment', I], ['Life (years)', N], ['Profit before depreciation and tax', X], ['Tax rate', ps(t)]],
      answers: [
        { label: 'Net income per year', value: ni, kind: 'money', mistakes: [
          { value: X * (1 - t), msg: 'Subtract depreciation before tax: net income = (profit − depreciation) × (1 − tax).' },
          { value: X - dep, msg: 'That is profit before tax. Multiply by (1 − tax rate).' }] },
        { label: 'AAR', value: a, kind: 'pct', mistakes: [
          { value: ni / I, msg: 'Divide by the <i>average</i> book value. With straight-line depreciation to zero that is cost / 2.' },
          { value: X * (1 - t) / (I / 2), msg: 'Use net income (after depreciation and tax) on top.' }] },
      ],
      steps: [
        { t: `Depreciation = ${n(I, 0)} / ${N} = ${n(dep, 0)}` },
        { t: `Net income = (${n(X, 0)} − ${n(dep, 0)}) × (1 − ${t})`, v: n(ni) },
        { t: `Average book value = (${n(I, 0)} + 0) / 2 = ${n(I / 2, 0)}` },
        { t: `AAR = ${n(ni)} / ${n(I / 2, 0)}`, v: p(a) },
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
      how: `A negative cash flow at the end makes the IRR unreliable, so tidy the cash flows first. Negative amounts are moved <b>back</b> to year 0 with the <b>discount</b> rate; positive amounts are moved <b>forward</b> to the last year with the <b>reinvestment</b> rate. Then MIRR = (FV / PV)<sup>1/T</sup> − 1.`,
      vars: `Discount rate = ${ps(k)} (for moving money back) · reinvestment rate = ${ps(re)} (for moving money forward) · T = ${T} · negatives: year 0 and year ${T}`,
      data: [['Discount rate', ps(k)], ['Reinvestment rate', ps(re)], ...rows1(cfs)],
      answers: [
        { label: 'MIRR, discounting approach', value: m.disc, kind: 'pct', mistakes: [{ value: F.irr(cfs), msg: 'That is the ordinary IRR. First move the negative final cash flow to year 0 at the discount rate, then take the IRR.' }] },
        { label: 'MIRR, reinvestment approach', value: m.reinv, kind: 'pct', mistakes: [{ value: m.comb, msg: 'That is the combination approach. Here every cash flow after year 0 (also the negative one) is compounded to the last year.' }] },
        { label: 'MIRR, combination approach', value: m.comb, kind: 'pct', mistakes: [{ value: m.reinv, msg: 'That is the reinvestment approach. Here the negative final cash flow is discounted to year 0 instead.' }] },
      ],
      steps: [
        { t: `<b>Discounting</b>: move ${n(cfs[T], 0)} to year 0: ${n(cfs[T], 0)} / (1 + ${k})^${T} = ${n(cfs[T] / Math.pow(1 + k, T))}. New year 0 = ${n(m.d[0])}, last year = 0. IRR of the new series`, v: p(m.disc) },
        { t: `<b>Reinvestment</b>: compound years 1 to ${T} to year ${T} at ${ps(re)}: FV = ${n(m.fvAll)}. MIRR = (${n(m.fvAll)} / ${n(I, 0)})^(1/${T}) − 1`, v: p(m.reinv) },
        { t: `<b>Combination</b>: PV of negatives = ${n(-m.pvNeg)}; FV of positives at ${ps(re)} = ${n(m.fvPos)}. MIRR = (${n(m.fvPos)} / ${n(-m.pvNeg)})^(1/${T}) − 1`, v: p(m.comb) },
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
      how: `Count the sign changes: minus, plus, minus = two changes, so up to two IRRs and the IRR rule cannot be trusted. Find both roots (Excel's IRR with a low and a high guess, or the quadratic formula) and decide with the NPV.`,
      vars: `CF0 = −${n(K, 0)} · CF1 = +${n(cfs[1], 0)} · CF2 = −${n(-cfs[2], 0)} · r = ${ps(k)} for the NPV`,
      data: [['Required return', ps(k)], ...rows1(cfs)],
      answers: [
        { label: 'Lower IRR', value: lo, kind: 'pct', mistakes: [{ value: hi, msg: 'That is the higher IRR. Try a lower guess: =IRR(range, 0).' }] },
        { label: 'Higher IRR', value: hi, kind: 'pct', mistakes: [{ value: lo, msg: 'That is the lower IRR. Try a higher guess: =IRR(range, 0.8).' }] },
        { label: `NPV at ${ps(k)}`, value: v, kind: 'money', mistakes: [{ value: v / (1 + k), msg: 'Keep the year-0 cash flow outside Excel\'s NPV function.' }] },
      ],
      steps: [
        { t: 'IRR with a low guess', x: '=IRR(B2:B4, 0)', v: p(lo) },
        { t: 'IRR with a high guess', x: '=IRR(B2:B4, 0.8)', v: p(hi) },
        { t: `By hand: with x = 1 + IRR, −${n(K, 0)}x² + ${n(cfs[1], 0)}x − ${n(-cfs[2], 0)} = 0, which gives x = ${s(1 + lo, 4)} or ${s(1 + hi, 4)}.` },
        { t: `NPV at ${ps(k)}`, x: `=NPV(${k}, B3:B4) + B2`, v: n(v) },
        { t: `The NPV is positive only for discount rates between the two IRRs. At ${ps(k)} it is ${v > 0 ? 'positive: accept' : 'negative: reject'}.` },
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
      how: `Turn the story into a timeline first. The same net cash flow every year is an <b>annuity</b>; the resale value is a <b>lump sum</b> at the end; the equipment is the cost at year 0. NPV = PV(annuity) + PV(lump sum) − cost.`,
      vars: `C (yearly net cash flow) = ${n(rev, 0)} − ${n(cost, 0)} = ${n(cf, 0)} · T = ${T} · FV at the end = ${n(S, 0)} (resale) · r = ${ps(k)} · cost = ${n(I, 0)}`,
      data: [['Equipment cost', I], ['Revenue per year', rev], ['Cash costs per year', cost], ['Years', T], ['Resale value', S], ['Return on similar businesses', ps(k)]],
      answers: [
        { label: 'NPV', value: v, kind: 'money', mistakes: [
          { value: -I - F.pv(k, T, cf, 0), msg: 'You left out the resale value at the end. Add its present value.' },
          { value: -I - F.pv(k, T, rev, S), msg: 'Use the net cash flow: revenues minus cash costs.' },
          { value: -I - F.pv(k, T, cf, 0) + S, msg: `The resale value arrives in year ${T}. Discount it.` }] },
        { label: 'IRR', value: F.irr(cfs), kind: 'pct', mistakes: [] },
      ],
      steps: [
        { t: `Net cash flow per year = ${n(rev, 0)} − ${n(cost, 0)} = ${n(cf, 0)}` },
        { t: `PV of the annuity plus the resale value`, x: `=-PV(${k}, ${T}, ${cf}, ${S})`, v: n(v + I) },
        { t: `NPV = ${n(v + I)} − ${n(I, 0)}`, v: n(v) },
        { t: 'IRR: the rate that makes this NPV zero', x: `=RATE(${T}, ${cf}, -${I}, ${S})`, v: p(F.irr(cfs)) },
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
      how: `No discount rate is given, so you must build it. A firm with no debt has WACC = cost of equity, and the cost of equity comes from the CAPM: R = Rf + β × (Rm − Rf). Then it is an ordinary NPV.`,
      vars: `Rf = ${ps(rf)} · β = ${s(beta, 2)} · ${giveRm ? `Rm = ${ps(rf + mrp)}, so the market risk premium is Rm − Rf = ${ps(mrp)}` : `market risk premium (Rm − Rf) = ${ps(mrp)}, already net of Rf`} · cash flows as in the table`,
      data: [['Beta', beta], ['Risk-free rate', ps(rf)], [giveRm ? 'Expected market return' : 'Market risk premium', ps(giveRm ? rf + mrp : mrp)], ...rows1(cfs)],
      answers: [
        { label: 'Discount rate', value: k, kind: 'pct', mistakes: giveRm
          ? [{ value: rf + beta * (rf + mrp), msg: 'You multiplied beta by the market return. Beta multiplies the risk premium: Rm − Rf.' }]
          : [{ value: rf + beta * (mrp - rf), msg: 'The market risk premium already is Rm − Rf. Do not subtract the risk-free rate again.' }, { value: beta * mrp, msg: 'Add the risk-free rate: R = Rf + β × premium.' }] },
        { label: 'NPV', value: v, kind: 'money', mistakes: [{ value: v / (1 + k), msg: 'Keep the year-0 cost outside Excel\'s NPV function.' }] },
      ],
      steps: [
        { t: `Cost of equity = ${ps(rf)} + ${s(beta, 2)} × ${ps(mrp)} (no debt, so this is also the WACC)`, v: p(k) },
        { t: `NPV = −${n(-cfs[0], 0)} + ${pvText(cfs.slice(1), k)}`, x: `=NPV(${+k.toFixed(5)}, B5:B${T + 4}) + B4`, v: n(v) },
        { t: v > 0 ? 'Positive NPV: accept.' : 'Negative NPV: reject.' },
      ],
    };
  },
};

export default {
  id: 'l4', n: 4, title: 'Capital budgeting: NPV, IRR and other rules', chapters: 'Ch 8 · List 4',
  recap,
  exercises: [npvIrr, twoProjects, paybackEx, pi, crossover, aar, operating, capmNpv, mirr, multiIrr].map(withHints),
};
