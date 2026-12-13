// Lecture 6: cost of capital (Ch 13).
import { n, s, p, ps } from '../core.js';
import * as F from '../fin.js';
import { table, firm, sum, withHints } from './h.js';

const recap = `
<h3>The parts</h3>
<div class="formulas">
  <div><b>Cost of equity, dividend growth model</b>: R<sub>E</sub> = D<sub>1</sub>/P<sub>0</sub> + g = D<sub>0</sub>(1 + g)/P<sub>0</sub> + g</div>
  <div><b>Cost of equity, CAPM / SML</b>: R<sub>E</sub> = R<sub>f</sub> + β × (R<sub>m</sub> − R<sub>f</sub>)</div>
  <div><b>Cost of debt</b> R<sub>D</sub> = the yield to maturity on the firm's existing bonds (not the coupon rate). Excel: <code>=RATE(periods, coupon, -price, face)</code>, × 2 for semi-annual bonds. After tax: R<sub>D</sub> × (1 − t).</div>
  <div><b>Cost of preference shares</b>: R<sub>P</sub> = dividend / price (a perpetuity)</div>
</div>
<h3>WACC</h3>
<div class="formulas">
  <div><b>WACC</b> = (E/V) × R<sub>E</sub> + (P/V) × R<sub>P</sub> + (D/V) × R<sub>D</sub> × (1 − t), with V = E + P + D</div>
  <div>Weights use <b>market values</b>: E = shares × price; D = number of bonds × face value × price in % of par; P = preference shares × price.</div>
  <div>From a debt–equity ratio x = D/E: D/V = x/(1 + x) and E/V = 1/(1 + x).</div>
  <div>Only debt gets the (1 − t), because interest is tax-deductible and dividends are not.</div>
</div>
<h3>Using it</h3>
<div class="formulas">
  <div>The WACC is right only for projects with the <b>same risk as the firm</b>. For other projects use a rate that fits the project's own risk, e.g. CAPM with the project's beta, or WACC ± an adjustment.</div>
  <div>Accept a project if its expected return is above its own required return (it plots above the SML).</div>
  <div><b>Flotation costs</b>: weighted average f<sub>A</sub> = (E/V) × f<sub>E</sub> + (D/V) × f<sub>D</sub>. Amount to raise = cost / (1 − f<sub>A</sub>). Use this larger amount as the initial cost in the NPV.</div>
</div>
<p class="tip">Read carefully whether a debt cost is before or after tax, and whether a rate is the market return (R<sub>m</sub>) or the market risk premium (R<sub>m</sub> − R<sub>f</sub>). These two are the classic traps.</p>
`;

const TAX = [0.2, 0.22, 0.25, 0.28, 0.3];

const waccBasic = {
  id: 'wacc', title: 'WACC from a capital structure', ch: 'Ch 13',
  gen(r) {
    const re = r.step(0.09, 0.16, 0.005), rd = r.step(0.03, 0.08, 0.005), t = r.pick(TAX), f = firm(r);
    const mode = r.pick(['de', 'dv', 'amounts']);
    const de = r.step(0.3, 1.6, 0.05), dvp = r.step(0.2, 0.6, 0.05), E = r.step(40, 400, 10), D = r.step(20, 300, 10);
    const wd = mode === 'de' ? de / (1 + de) : mode === 'dv' ? dvp : D / (D + E), we = 1 - wd;
    const wacc = we * re + wd * rd * (1 - t);
    const desc = mode === 'de' ? `a target debt–equity ratio of ${s(de, 2)}` : mode === 'dv' ? `${ps(dvp)} of its financing from debt and the rest from equity` : `equity with a market value of ${n(E, 0)} million and debt with a market value of ${n(D, 0)} million`;
    return {
      text: `<p>${f} has ${desc}. Shareholders require ${ps(re)}, and the firm can borrow at ${ps(rd)} before tax. The corporate tax rate is ${ps(t)}.</p>
<p>What are the weights of equity and debt, and what is the WACC?</p>`,
      how: `"What does the firm's financing cost on average?" is the WACC: each source's cost times its share of the total, with the debt cost reduced by the tax saving. ${mode === 'de' ? 'A debt–equity ratio must first be turned into weights: with D/E = x, think of E = 1 and D = x, so V = 1 + x.' : ''}`,
      vars: `R<sub>E</sub> = ${ps(re)} · R<sub>D</sub> = ${ps(rd)} (before tax) · t = ${ps(t)} · ${mode === 'de' ? `D/E = ${s(de, 2)} → D/V = ${s(de, 2)}/${s(1 + de, 2)}` : mode === 'dv' ? `D/V = ${ps(dvp)}, E/V = ${ps(1 - dvp)}` : `E = ${n(E, 0)}, D = ${n(D, 0)}, V = ${n(E + D, 0)}`}`,
      data: [mode === 'de' ? ['Debt-equity ratio', de] : mode === 'dv' ? ['Debt share of financing', ps(dvp)] : ['Equity (market value, m)', E], ...(mode === 'amounts' ? [['Debt (market value, m)', D]] : []), ['Required return on equity', ps(re)], ['Borrowing rate before tax', ps(rd)], ['Tax rate', ps(t)]],
      answers: [
        { label: 'Weight of equity (E/V)', value: we, kind: 'pct', mistakes: mode === 'de' ? [{ value: 1 - de, msg: 'D/E is not the debt weight. With D/E = x: E/V = 1/(1 + x).' }, { value: 1 / de, msg: 'E/V = 1/(1 + D/E).' }] : [] },
        { label: 'Weight of debt (D/V)', value: wd, kind: 'pct', mistakes: mode === 'de' ? [{ value: de, msg: 'That is D/E. As a share of total value: D/V = x/(1 + x).' }] : [] },
        { label: 'WACC', value: wacc, kind: 'pct', mistakes: [
          { value: we * re + wd * rd, msg: 'You forgot the tax saving on debt: multiply the cost of debt by (1 − t).' },
          { value: (we * re + wd * rd) * (1 - t), msg: 'Only the debt part gets (1 − t). Dividends to shareholders are not tax-deductible.' },
          { value: wd * re + we * rd * (1 - t), msg: 'You swapped the weights of debt and equity.' }] },
      ],
      steps: [
        { t: mode === 'de' ? `D/V = ${s(de, 2)} / (1 + ${s(de, 2)}) = ${p(wd)}; E/V = 1 / (1 + ${s(de, 2)}) = ${p(we)}` : mode === 'dv' ? `D/V = ${p(wd)}, E/V = ${p(we)}` : `V = ${n(E + D, 0)}; E/V = ${p(we)}; D/V = ${p(wd)}` },
        { t: `WACC = ${s(we, 4)} × ${ps(re)} + ${s(wd, 4)} × ${ps(rd)} × (1 − ${t})`, v: p(wacc) },
      ],
    };
  },
};

const waccSolve = {
  id: 'wacc-solve', title: 'WACC backwards: find the cost of equity or debt', ch: 'Ch 13',
  gen(r) {
    const de = r.step(0.4, 1.5, 0.05), t = r.pick(TAX), ret = r.step(0.1, 0.16, 0.005), rdt = r.step(0.04, 0.08, 0.005), f = firm(r);
    const wd = de / (1 + de), we = 1 - wd, wacc = +(we * ret + wd * rdt * (1 - t)).toFixed(3), which = r.pick(['re', 'rd']);
    const HOW = `The WACC formula with one unknown. Turn D/E into weights, fill in what you know, and solve for the missing cost. Check whether a debt cost is before or after tax.`;
    if (which === 're') {
      const after = r.chance(0.5), rdGiven = after ? +(rdt * (1 - t)).toFixed(4) : rdt, ad = after ? rdGiven : rdt * (1 - t), re = (wacc - wd * ad) / we;
      return {
        text: `<p>${f} has a WACC of ${ps(wacc)} and a debt–equity ratio of ${s(de, 2)}. Its ${after ? '<b>after-tax</b>' : '<b>pre-tax</b>'} cost of debt is ${ps(rdGiven)}. The tax rate is ${ps(t)}. What is the cost of equity?</p>`,
        how: HOW, vars: `WACC = ${ps(wacc)} · D/E = ${s(de, 2)} → E/V = ${p(we)}, D/V = ${p(wd)} · cost of debt = ${ps(rdGiven)} ${after ? '(already after tax, so do <b>not</b> multiply by 1 − t again)' : '(before tax, multiply by 1 − t)'} · unknown: R<sub>E</sub>`,
        data: [['WACC', ps(wacc)], ['Debt-equity ratio', de], [after ? 'After-tax cost of debt' : 'Pre-tax cost of debt', ps(rdGiven)], ['Tax rate', ps(t)]],
        answers: [{ label: 'Cost of equity', value: re, kind: 'pct', mistakes: [
          after ? { value: (wacc - wd * rdGiven * (1 - t)) / we, msg: 'The debt cost given is already after tax. Do not multiply by (1 − t) again.' } : { value: (wacc - wd * rdGiven) / we, msg: 'The debt cost is before tax. Multiply it by (1 − t) in the WACC.' },
          { value: wacc - wd * ad, msg: 'Divide by the equity weight E/V at the end.' }] }],
        steps: [
          { t: `Weights: E/V = 1/(1 + ${s(de, 2)}) = ${s(we, 4)}; D/V = ${s(wd, 4)}` },
          { t: `After-tax cost of debt = ${after ? ps(rdGiven) + ' (given)' : `${ps(rdGiven)} × (1 − ${t}) = ${p(ad)}`}` },
          { t: `R<sub>E</sub> = (WACC − D/V × after-tax R<sub>D</sub>) / (E/V) = (${ps(wacc)} − ${s(wd, 4)} × ${p(ad)}) / ${s(we, 4)}`, v: p(re) },
        ],
      };
    }
    const rd = (wacc - we * ret) / (wd * (1 - t));
    return {
      text: `<p>${f} has a WACC of ${ps(wacc)}, a debt–equity ratio of ${s(de, 2)} and a cost of equity of ${ps(ret)}. The tax rate is ${ps(t)}. What is the firm's <b>pre-tax</b> cost of debt?</p>`,
      how: HOW, vars: `WACC = ${ps(wacc)} · D/E = ${s(de, 2)} → E/V = ${p(we)}, D/V = ${p(wd)} · R<sub>E</sub> = ${ps(ret)} · t = ${ps(t)} · unknown: R<sub>D</sub> before tax`,
      data: [['WACC', ps(wacc)], ['Debt-equity ratio', de], ['Cost of equity', ps(ret)], ['Tax rate', ps(t)]],
      answers: [{ label: 'Pre-tax cost of debt', value: rd, kind: 'pct', mistakes: [{ value: rd * (1 - t), msg: 'That is the after-tax cost. Divide by (1 − t) to get the pre-tax cost.' }] }],
      steps: [
        { t: `Weights: E/V = ${s(we, 4)}; D/V = ${s(wd, 4)}` },
        { t: `After-tax R<sub>D</sub> = (${ps(wacc)} − ${s(we, 4)} × ${ps(ret)}) / ${s(wd, 4)}`, v: p(rd * (1 - t)) },
        { t: `Pre-tax R<sub>D</sub> = ${p(rd * (1 - t))} / (1 − ${t})`, v: p(rd) },
      ],
    };
  },
};

const reTwoWays = {
  id: 'cost-of-equity', title: 'Cost of equity two ways: dividends vs CAPM', ch: 'Ch 13',
  gen(r) {
    const D0 = r.step(0.5, 6, 0.1), g = r.step(0.02, 0.06, 0.005), P = r.step(25, 150, 1), beta = r.step(0.7, 1.6, 0.05);
    const rf = r.step(0.015, 0.05, 0.005), rm = +(rf + r.step(0.045, 0.08, 0.005)).toFixed(4), f = firm(r);
    const dgm = D0 * (1 + g) / P + g, sml = rf + beta * (rm - rf);
    return {
      text: `<p>You are estimating the cost of equity of ${f}. The share trades at ${n(P)}, the latest dividend was ${n(D0)} and dividends have been growing steadily by ${ps(g)} a year. The share's beta is ${beta}. Treasury bills yield ${ps(rf)} and the market portfolio is expected to return ${ps(rm)}.</p>
<p>What is the cost of equity with the dividend growth model, with the CAPM, and the average of the two?</p>`,
      how: `There are two standard routes to a cost of equity and each uses different inputs. Dividend route: price, dividend and growth (R = D1/P0 + g). Risk route: beta, risk-free rate and market return (CAPM). Sort the numbers into the right route first.`,
      vars: `Dividend model: P0 = ${n(P)}, D0 = ${n(D0)} (latest, so D1 = D0 × (1 + g)), g = ${ps(g)} · CAPM: β = ${beta}, Rf = ${ps(rf)}, Rm = ${ps(rm)} (a return, so the premium is Rm − Rf)`,
      data: [['Share price', P], ['Latest dividend', D0], ['Dividend growth', ps(g)], ['Beta', beta], ['Treasury bill yield', ps(rf)], ['Expected market return', ps(rm)]],
      answers: [
        { label: 'Cost of equity, dividend growth model', value: dgm, kind: 'pct', mistakes: [{ value: D0 / P + g, msg: 'Use next year\'s dividend: D1 = D0 × (1 + g).' }, { value: D0 * (1 + g) / P, msg: 'Add the growth rate g to the dividend yield.' }] },
        { label: 'Cost of equity, CAPM', value: sml, kind: 'pct', mistakes: [{ value: rf + beta * rm, msg: 'Beta multiplies the market risk premium (Rm − Rf), not the market return.' }] },
        { label: 'Average of the two', value: (dgm + sml) / 2, kind: 'pct', mistakes: [] },
      ],
      steps: [
        { t: `Dividend model: ${n(D0)} × (1 + ${g}) / ${n(P)} + ${g}`, v: p(dgm) },
        { t: `CAPM: ${ps(rf)} + ${beta} × (${ps(rm)} − ${ps(rf)})`, v: p(sml) },
        { t: `The two estimates differ because they rest on different assumptions (constant dividend growth vs. beta and the market premium). A common choice is the average: ${p((dgm + sml) / 2)}.` },
      ],
    };
  },
};

const debtPref = {
  id: 'cost-of-debt', title: 'Cost of debt from a bond, and preference shares', ch: 'Ch 13',
  gen(r) {
    const c = r.step(0.04, 0.09, 0.005), T = r.int(5, 25), q = r.step(88, 112, 1), t = r.pick(TAX), f = firm(r);
    const per = F.rate(2 * T, c * 500, -q * 10, 1000), y = 2 * per;
    const dp = r.step(3, 8, 0.5), pp = r.step(60, 120, 1);
    return {
      text: `<p>${f} issued bonds some years ago with a coupon rate of ${ps(c)}, paid semi-annually, and a face value of 1,000. They now have ${T} years left and trade at ${q}% of face value. The firm also has preference shares that pay a fixed dividend of ${n(dp)} per year and trade at ${n(pp)}. The tax rate is ${ps(t)}.</p>
<p>What is the pre-tax cost of debt, the after-tax cost of debt, and the cost of preference shares?</p>`,
      how: `The cost of debt is what investors demand <b>today</b>: the yield to maturity of the existing bonds, found with RATE from today's price (not the coupon rate, which was fixed at issue). A preference share is a perpetuity, so its cost is dividend / price.`,
      vars: `Bond: price = ${q}% × 1,000 = ${n(q * 10, 0)} · coupon per half-year = ${n(c * 500)} · periods = ${2 * T} · face = 1,000 · YTM per year = 2 × the half-year rate · Preference share: D = ${n(dp)}, P = ${n(pp)}`,
      data: [['Coupon rate', ps(c)], ['Years left', T], ['Bond price (% of face)', q], ['Face value', 1000], ['Tax rate', ps(t)], ['Preference dividend', dp], ['Preference share price', pp]],
      answers: [
        { label: 'Pre-tax cost of debt (per year)', value: y, kind: 'pct', mistakes: [
          { value: per, msg: 'That is the yield per half-year. Multiply by 2.' },
          { value: c, msg: 'That is the coupon rate. The cost of debt is the yield to maturity at today\'s price.' },
          { value: F.rate(T, c * 1000, -q * 10, 1000), msg: 'The coupons are semi-annual: use half the coupon and 2 × years, then multiply the rate by 2.' },
          { value: c * 100 / q, msg: 'That is the current yield. Use RATE to get the yield to maturity.' }] },
        { label: 'After-tax cost of debt', value: y * (1 - t), kind: 'pct', mistakes: [{ value: y * t, msg: 'Multiply by (1 − t), not by t.' }] },
        { label: 'Cost of preference shares', value: dp / pp, kind: 'pct', mistakes: [{ value: dp / pp * (1 - t), msg: 'Preference dividends are not tax-deductible, so there is no (1 − t).' }, { value: dp / 100, msg: 'Divide the dividend by the market price, not by 100.' }] },
      ],
      steps: [
        { t: 'Half-year yield', x: `=RATE(${2 * T}, ${+(c * 500).toFixed(2)}, -${q * 10}, 1000)`, v: p(per, 4) },
        { t: `Pre-tax cost of debt = 2 × ${p(per, 4)}`, v: p(y) },
        { t: `After tax = ${p(y)} × (1 − ${t})`, v: p(y * (1 - t)) },
        { t: `Preference shares: ${n(dp)} / ${n(pp)}`, v: p(dp / pp) },
      ],
    };
  },
};

const waccFull = {
  id: 'wacc-market', title: 'Full WACC from market data', ch: 'Ch 13 · List 6 style',
  gen(r) {
    const nb = r.step(200, 2000, 100), c = r.step(0.04, 0.08, 0.005), T = r.pick([10, 15, 20, 25]), q = r.step(90, 108, 1);
    const ns = r.step(100, 900, 50) * 1000, ps0 = r.step(20, 90, 1), beta = r.step(0.8, 1.5, 0.05);
    const np = r.step(5, 40, 5) * 1000, pp = r.step(70, 110, 1), dp = r.step(4, 7, 0.5);
    const rf = r.step(0.02, 0.05, 0.005), mrp = r.step(0.05, 0.08, 0.005), t = r.pick(TAX), f = firm(r);
    const D = nb * 1000 * q / 100, E = ns * ps0, P = np * pp, V = D + E + P;
    const re = rf + beta * mrp, rd = 2 * F.rate(2 * T, c * 500, -q * 10, 1000), rp = dp / pp;
    const wacc = E / V * re + P / V * rp + D / V * rd * (1 - t);
    const bookD = nb * 1000;
    return {
      text: `<p>${f} is financed as follows:</p>
${table(['Source', 'Details'], [['Bonds', `${n(nb, 0)} bonds, face value 1,000, ${ps(c)} coupon paid semi-annually, ${T} years to maturity, trading at ${q}% of face value`], ['Ordinary shares', `${n(ns, 0)} shares at ${n(ps0)}; beta ${beta}`], ['Preference shares', `${n(np, 0)} shares at ${n(pp)}, paying a dividend of ${n(dp)} per year`]])}
<p>The risk-free rate is ${ps(rf)}, the market risk premium is ${ps(mrp)} and the tax rate is ${ps(t)}.</p>
<p>What is the total market value of the firm, the cost of each source, and the WACC?</p>`,
      how: `A full WACC in four moves: (1) market value of each source = number × market price, (2) weights = each value / total, (3) a cost for each source (CAPM for shares, YTM for bonds, dividend/price for preference shares), (4) weighted average with (1 − t) on debt only.`,
      vars: `D = ${n(nb, 0)} × 1,000 × ${q}% · E = ${n(ns, 0)} × ${n(ps0)} · P = ${n(np, 0)} × ${n(pp)} · R<sub>E</sub>: Rf = ${ps(rf)}, β = ${beta}, premium = ${ps(mrp)} · R<sub>D</sub>: YTM from price ${n(q * 10, 0)}, half-year coupon ${n(c * 500)}, ${2 * T} periods · R<sub>P</sub> = ${n(dp)} / ${n(pp)}`,
      data: [['Number of bonds', nb], ['Coupon rate', ps(c)], ['Years to maturity', T], ['Bond price (% of face)', q], ['Number of shares', ns], ['Share price', ps0], ['Beta', beta], ['Preference shares', np], ['Preference share price', pp], ['Preference dividend', dp], ['Risk-free rate', ps(rf)], ['Market risk premium', ps(mrp)], ['Tax rate', ps(t)]],
      answers: [
        { label: 'Total market value V', value: V, kind: 'money', mistakes: [{ value: bookD + E + P, msg: 'Use the market value of the bonds: number × 1,000 × price in % of face.' }] },
        { label: 'Cost of equity', value: re, kind: 'pct', mistakes: [{ value: rf + beta * (mrp - rf), msg: 'The market risk premium is already Rm − Rf.' }] },
        { label: 'Pre-tax cost of debt', value: rd, kind: 'pct', mistakes: [{ value: rd / 2, msg: 'That is the half-year yield. Multiply by 2.' }, { value: c, msg: 'Use the yield to maturity, not the coupon rate.' }] },
        { label: 'Cost of preference shares', value: rp, kind: 'pct', mistakes: [] },
        { label: 'WACC', value: wacc, kind: 'pct', mistakes: [
          { value: E / V * re + P / V * rp + D / V * rd, msg: 'Apply (1 − t) to the cost of debt.' },
          { value: (E / V * re + P / V * rp + D / V * rd) * (1 - t), msg: 'Only debt gets (1 − t).' },
          { value: E / V * re + P / V * rp + D / V * c * (1 - t), msg: 'Use the bond\'s yield to maturity as the cost of debt, not its coupon rate.' }] },
      ],
      steps: [
        { t: `D = ${n(D, 0)}; E = ${n(E, 0)}; P = ${n(P, 0)}; V = ${n(V, 0)}` },
        { t: `Weights: D/V = ${p(D / V)}, E/V = ${p(E / V)}, P/V = ${p(P / V)}` },
        { t: `R<sub>E</sub> = ${ps(rf)} + ${beta} × ${ps(mrp)}`, v: p(re) },
        { t: 'R<sub>D</sub> = 2 × half-year YTM', x: `=2*RATE(${2 * T}, ${+(c * 500).toFixed(2)}, -${q * 10}, 1000)`, v: p(rd) },
        { t: `R<sub>P</sub> = ${n(dp)} / ${n(pp)}`, v: p(rp) },
        { t: `WACC = ${s(E / V, 4)} × ${p(re)} + ${s(P / V, 4)} × ${p(rp)} + ${s(D / V, 4)} × ${p(rd)} × (1 − ${t})`, v: p(wacc) },
      ],
    };
  },
};

const hurdle = {
  id: 'project-hurdle', title: 'Project hurdle rates: CAPM vs one WACC for all', ch: 'Ch 13',
  gen(r) {
    const rf = r.step(0.02, 0.05, 0.005), mrp = r.step(0.05, 0.07, 0.005), wacc = +(rf + mrp * r.step(0.95, 1.15, 0.05)).toFixed(3), f = firm(r);
    const betas = [r.step(0.5, 0.8, 0.05), r.step(0.85, 1.05, 0.05), r.step(1.3, 1.5, 0.05), r.step(1.55, 1.9, 0.05)];
    const exp = betas.map((b) => +(rf + b * mrp + r.pick([-0.015, -0.01, 0.01, 0.015])).toFixed(3));
    const req = betas.map((b) => rf + b * mrp), names = ['W', 'X', 'Y', 'Z'];
    const okC = exp.filter((e, i) => e > req[i]).length, okW = exp.filter((e) => e > wacc).length;
    return {
      text: `<p>${f} is looking at four projects in different lines of business. The firm's overall WACC is ${ps(wacc)}. The risk-free rate is ${ps(rf)} and the market risk premium is ${ps(mrp)}.</p>
${table(['Project', 'Beta', 'Expected return'], names.map((nm, i) => [nm, betas[i], ps(exp[i])]))}
<p>(a) What return does the CAPM require for project ${names[0]} and for project ${names[3]}? (b) How many of the four projects should be accepted when each is judged by its own risk? (c) How many would be accepted if the firm used its WACC for all of them?</p>`,
      how: `The projects have different risks (betas), so one company-wide rate is wrong for them. Give each project its own required return from the CAPM and accept it if its expected return is higher. Then repeat with the WACC as the single cut-off to see which decisions change.`,
      vars: `Rf = ${ps(rf)} · market risk premium = ${ps(mrp)} · β = each project's own beta · the WACC of ${ps(wacc)} is only used in (c)`,
      data: [['Project', 'Beta', 'Expected return'], ...names.map((nm, i) => [nm, betas[i], ps(exp[i])]), ['Risk-free rate', ps(rf)], ['Market risk premium', ps(mrp)], ['Firm WACC', ps(wacc)]],
      answers: [
        { label: `Required return, project ${names[0]}`, value: req[0], kind: 'pct', mistakes: [{ value: wacc, msg: 'That is the firm\'s WACC. This project has its own risk: use the CAPM with its beta.' }] },
        { label: `Required return, project ${names[3]}`, value: req[3], kind: 'pct', mistakes: [{ value: wacc, msg: 'Use the CAPM with this project\'s beta.' }] },
        { label: 'Projects accepted with CAPM rates', value: okC, kind: 'num', mistakes: [{ value: okW, msg: 'That is the count using the WACC. Compare each expected return with its own CAPM rate.' }] },
        { label: 'Projects accepted with the firm WACC', value: okW, kind: 'num', mistakes: [] },
      ],
      steps: [
        ...names.map((nm, i) => ({ t: `${nm}: required = ${ps(rf)} + ${betas[i]} × ${ps(mrp)} = ${p(req[i])}; expected ${ps(exp[i])} → <b>${exp[i] > req[i] ? 'accept' : 'reject'}</b>; with WACC ${ps(wacc)}: ${exp[i] > wacc ? 'accept' : 'reject'}${(exp[i] > req[i]) !== (exp[i] > wacc) ? ' (wrong decision)' : ''}` })),
        { t: `With CAPM rates ${okC} are accepted; with the WACC ${okW}. Using one WACC tends to reject safe projects and accept risky ones.` },
      ],
    };
  },
};

const riskAdj = {
  id: 'risk-adjusted', title: 'Growing savings valued with a risk-adjusted WACC', ch: 'Ch 13',
  gen(r) {
    const C = r.step(0.5, 5, 0.1), g = r.step(0.02, 0.05, 0.005), de = r.step(0.4, 1.2, 0.1), re = r.step(0.11, 0.16, 0.005), rda = r.step(0.03, 0.06, 0.002), adj = r.pick([0.01, 0.02, 0.03]), f = firm(r);
    const wacc = re / (1 + de) + rda * de / (1 + de), k = wacc + adj, pv = C / (k - g);
    return {
      text: `<p>${f} is considering a project that would save ${s(C, 1)} million after tax in its first year, and the savings would then grow by ${ps(g)} a year for ever. The firm has a debt–equity ratio of ${s(de, 1)}, a cost of equity of ${ps(re)} and an <b>after-tax</b> cost of debt of ${ps(rda)}. Because the project is riskier than the firm's normal business, management adds ${ps(adj)} to the WACC.</p>
<p>What is the WACC, the project's discount rate, and the most the firm should pay for the project (in millions)?</p>`,
      how: `Two steps. Rate: WACC from the weights, plus the risk adjustment. Value: savings that grow at a constant rate forever are a <b>growing perpetuity</b>, PV = C1 / (r − g). The project is worth taking as long as it costs less than that PV.`,
      vars: `C1 = ${s(C, 1)} million (first year, already after tax) · g = ${ps(g)} · D/E = ${s(de, 1)} · R<sub>E</sub> = ${ps(re)} · after-tax R<sub>D</sub> = ${ps(rda)} (no further tax adjustment) · risk add-on = ${ps(adj)}`,
      data: [['First-year saving (m)', C], ['Growth', ps(g)], ['Debt-equity ratio', de], ['Cost of equity', ps(re)], ['After-tax cost of debt', ps(rda)], ['Risk adjustment', ps(adj)]],
      answers: [
        { label: 'WACC', value: wacc, kind: 'pct', mistakes: [{ value: re * (1 - de) + rda * de, msg: 'D/E is not the debt weight. D/V = x/(1 + x), E/V = 1/(1 + x).' }] },
        { label: 'Discount rate for the project', value: k, kind: 'pct', mistakes: [{ value: wacc - adj, msg: 'A riskier project needs a higher rate: add the adjustment.' }] },
        { label: 'Maximum price (millions)', value: pv, kind: 'money', mistakes: [
          { value: C / k, msg: 'The savings grow, so divide by (r − g).' },
          { value: C / (wacc - g), msg: 'Use the risk-adjusted rate, not the plain WACC.' },
          { value: C * (1 + g) / (k - g), msg: 'The amount given is already the first year\'s saving (C1). Do not grow it again.' }] },
      ],
      steps: [
        { t: `E/V = 1/(1 + ${s(de, 1)}) = ${s(1 / (1 + de), 4)}; D/V = ${s(de / (1 + de), 4)}` },
        { t: `WACC = ${s(1 / (1 + de), 4)} × ${ps(re)} + ${s(de / (1 + de), 4)} × ${ps(rda)}`, v: p(wacc) },
        { t: `Project rate = ${p(wacc)} + ${ps(adj)}`, v: p(k) },
        { t: `PV = ${s(C, 1)} / (${s(k, 4)} − ${g})`, v: n(pv) + ' million' },
      ],
    };
  },
};

const flotation = {
  id: 'flotation', title: 'Flotation costs and NPV', ch: 'Ch 13',
  gen(r) {
    const I = r.step(10, 90, 5), de = r.step(0.3, 1, 0.1), fe = r.step(0.06, 0.12, 0.01), fd = r.step(0.02, 0.05, 0.01);
    const re = r.step(0.12, 0.18, 0.01), rd = r.step(0.05, 0.09, 0.005), t = r.pick(TAX), f = firm(r);
    const we = 1 / (1 + de), wd = 1 - we, fa = we * fe + wd * fd, cost = I / (1 - fa), wacc = we * re + wd * rd * (1 - t);
    const cf = +(I * wacc * r.step(0.95, 1.4, 0.05)).toFixed(1), v = cf / wacc - cost;
    return {
      text: `<p>${f} needs ${n(I, 0)} million for a new plant and will raise the money from outside investors, keeping its debt–equity ratio at ${s(de, 1)}. New shares cost ${ps(fe)} of the amount raised in issue fees and new bonds cost ${ps(fd)}. The cost of equity is ${ps(re)}, new bonds would be issued at par with a ${ps(rd)} coupon, and the tax rate is ${ps(t)}. The plant is expected to give an after-tax cash flow of ${s(cf, 1)} million a year for ever.</p>
<p>What is the weighted average flotation cost, the amount that must be raised, the WACC, and the NPV (in millions)?</p>`,
      how: `Issue fees mean the firm must raise <b>more</b> than it needs. Average the two fee percentages with the capital-structure weights, then gross up: amount raised = need / (1 − f<sub>A</sub>). The discount rate is the ordinary WACC (fees go in the cost, not in the rate). A constant cash flow forever is a perpetuity: PV = C / r.`,
      vars: `Need = ${n(I, 0)} · D/E = ${s(de, 1)} → E/V = ${p(we)}, D/V = ${p(wd)} · f<sub>E</sub> = ${ps(fe)}, f<sub>D</sub> = ${ps(fd)} · R<sub>E</sub> = ${ps(re)} · R<sub>D</sub> = ${ps(rd)} (bonds at par, so coupon = yield; before tax) · C = ${s(cf, 1)} per year`,
      data: [['Amount needed (m)', I], ['Debt-equity ratio', de], ['Issue cost, shares', ps(fe)], ['Issue cost, bonds', ps(fd)], ['Cost of equity', ps(re)], ['Bond coupon (at par)', ps(rd)], ['Tax rate', ps(t)], ['Yearly cash flow (m)', cf]],
      answers: [
        { label: 'Weighted flotation cost', value: fa, kind: 'pct', mistakes: [{ value: (fe + fd) / 2, msg: 'Weight the two costs by E/V and D/V, not equally.' }, { value: wd * fe + we * fd, msg: 'You swapped the weights.' }] },
        { label: 'Amount to raise (millions)', value: cost, kind: 'money', mistakes: [{ value: I * (1 + fa), msg: 'Divide by (1 − f), do not multiply by (1 + f). The fee is a share of the amount raised.' }] },
        { label: 'WACC', value: wacc, kind: 'pct', mistakes: [{ value: we * re + wd * rd, msg: 'Apply (1 − t) to the cost of debt.' }] },
        { label: 'NPV (millions)', value: v, kind: 'money', mistakes: [{ value: cf / wacc - I, msg: 'Use the grossed-up amount (including flotation costs) as the initial cost.' }] },
      ],
      steps: [
        { t: `f<sub>A</sub> = ${s(we, 4)} × ${ps(fe)} + ${s(wd, 4)} × ${ps(fd)}`, v: p(fa) },
        { t: `Amount to raise = ${n(I, 0)} / (1 − ${s(fa, 4)})`, v: n(cost) },
        { t: `WACC = ${s(we, 4)} × ${ps(re)} + ${s(wd, 4)} × ${ps(rd)} × (1 − ${t})`, v: p(wacc) },
        { t: `NPV = ${s(cf, 1)} / ${s(wacc, 4)} − ${n(cost)}`, v: n(v) },
      ],
    };
  },
};

export default {
  id: 'l6', n: 6, title: 'Cost of capital and WACC', chapters: 'Ch 13 · List 6',
  recap,
  exercises: [waccBasic, reTwoWays, debtPref, waccSolve, waccFull, hurdle, riskAdj, flotation].map(withHints),
};
