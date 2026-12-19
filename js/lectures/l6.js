// Lecture 6: cost of capital (Ch 13).
import { n, s, p, ps } from '../core.js';
import * as F from '../fin.js';
import { table, firm, sum, withHints } from './h.js';
import REFS from '../refs/l6.js';

const recap = `
<h3>The parts</h3>
<div class="formulas">
  <div><b>Cost of equity</b> (the return shareholders require), <b>dividend growth model</b>: R<sub>E</sub> = D<sub>1</sub>/P<sub>0</sub> + g = D<sub>0</sub>(1 + g)/P<sub>0</sub> + g. D<sub>0</sub> is the dividend just paid, D<sub>1</sub> is next year's dividend, P<sub>0</sub> is the share price today and g is the yearly growth of the dividend.</div>
  <div><b>Cost of equity, CAPM / SML</b>: R<sub>E</sub> = R<sub>f</sub> + β × (R<sub>m</sub> − R<sub>f</sub>). R<sub>f</sub> is the risk-free rate, R<sub>m</sub> is the market return and β (beta) is the share's market risk.</div>
  <div><b>Cost of debt</b> R<sub>D</sub> (the return lenders require today) = the yield to maturity on the firm's existing bonds. It is not the coupon rate. Excel: <code>=RATE(periods, coupon, -price, face)</code>. Multiply by 2 for bonds that pay twice a year. After tax: R<sub>D</sub> × (1 − t), where t is the tax rate.</div>
  <div><b>Cost of preference shares</b>: R<sub>P</sub> = dividend / price. A preference share pays the same dividend for ever (a perpetuity).</div>
</div>
<h3>WACC</h3>
<div class="formulas">
  <div><b>WACC</b> (weighted average cost of capital: what the firm's money costs on average) = (E/V) × R<sub>E</sub> + (P/V) × R<sub>P</sub> + (D/V) × R<sub>D</sub> × (1 − t). E is equity, P is preference shares, D is debt and V = E + P + D is the total.</div>
  <div>The weights use <b>market values</b> (what things are worth today): E = shares × price. D = number of bonds × face value × price in % of face value. P = preference shares × price.</div>
  <div>If you get a debt–equity ratio x = D/E: think of E as 1 and D as x. Then D/V = x/(1 + x) and E/V = 1/(1 + x).</div>
  <div>Only debt gets the (1 − t). Interest lowers the tax bill. Dividends do not.</div>
</div>
<h3>Using it</h3>
<div class="formulas">
  <div>The WACC is only right for projects with the <b>same risk as the firm</b>. For other projects, use a rate that fits the project's own risk. For example the CAPM with the project's beta, or the WACC plus or minus an adjustment.</div>
  <div>Accept a project if its expected return is higher than its own required return (it lies above the SML).</div>
  <div><b>Flotation costs</b> (fees for issuing new shares or bonds): weighted average f<sub>A</sub> = (E/V) × f<sub>E</sub> + (D/V) × f<sub>D</sub>. Amount to raise = cost / (1 − f<sub>A</sub>). Use this larger amount as the cost at the start when you find the NPV.</div>
</div>
<p class="tip">Read carefully. Is the cost of debt given before or after tax? Is a rate the market return (R<sub>m</sub>) or the market risk premium (R<sub>m</sub> − R<sub>f</sub>)? These two questions are the classic traps.</p>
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
      text: `<p>${f} has ${desc}. Shareholders require a return of ${ps(re)}. The firm can borrow at ${ps(rd)} before tax. The corporate tax rate is ${ps(t)}.</p>
<p>What are the weights of equity and debt? What is the WACC?</p>`,
      how: `The question is: what does the firm's money cost on average? That is the WACC (weighted average cost of capital). Take the cost of each source of money and multiply it by its share of the total. Debt is cheaper after tax, because interest lowers the tax bill, so multiply the cost of debt by (1 − t). ${mode === 'de' ? 'Here you get a debt–equity ratio. First turn it into weights: if D/E = x, think of E as 1 and D as x. Then the total V is 1 + x.' : ''}`,
      vars: `R<sub>E</sub> = the return shareholders require = ${ps(re)} · R<sub>D</sub> = the borrowing rate = ${ps(rd)} (before tax) · t = the tax rate = ${ps(t)} · ${mode === 'de' ? `D/E = ${s(de, 2)}, so D/V = ${s(de, 2)}/${s(1 + de, 2)}` : mode === 'dv' ? `D/V = ${ps(dvp)} and E/V = ${ps(1 - dvp)}` : `E = ${n(E, 0)}, D = ${n(D, 0)}, V = ${n(E + D, 0)}`}`,
      data: [mode === 'de' ? ['Debt-equity ratio', de] : mode === 'dv' ? ['Debt share of financing', ps(dvp)] : ['Equity (market value, m)', E], ...(mode === 'amounts' ? [['Debt (market value, m)', D]] : []), ['Required return on equity', ps(re)], ['Borrowing rate before tax', ps(rd)], ['Tax rate', ps(t)]],
      answers: [
        { label: 'Weight of equity (E/V)', value: we, kind: 'pct', mistakes: mode === 'de' ? [{ value: 1 - de, msg: 'You used D/E as if it was the debt weight. It is not. D/E compares debt with equity, not with the total. With D/E = x, the equity weight is E/V = 1/(1 + x).' }, { value: 1 / de, msg: 'You took 1 divided by D/E. The equity weight is E/V = 1/(1 + D/E). Do not forget the "1 +".' }] : [] },
        { label: 'Weight of debt (D/V)', value: wd, kind: 'pct', mistakes: mode === 'de' ? [{ value: de, msg: 'This is D/E (debt compared with equity). The weight must be debt compared with the total: D/V = x/(1 + x).' }] : [] },
        { label: 'WACC', value: wacc, kind: 'pct', mistakes: [
          { value: we * re + wd * rd, msg: 'You forgot the tax saving on debt. Interest lowers the tax bill, so multiply the cost of debt by (1 − t).' },
          { value: (we * re + wd * rd) * (1 - t), msg: 'You multiplied everything by (1 − t). Only the debt part gets (1 − t). Dividends to shareholders do not lower the tax bill.' },
          { value: wd * re + we * rd * (1 - t), msg: 'You swapped the two weights. The equity weight goes with the cost of equity, and the debt weight goes with the cost of debt.' }] },
      ],
      steps: [
        { t: mode === 'de' ? `First turn D/E into weights. Think of E as 1 and D as ${s(de, 2)}, so the total is ${s(1 + de, 2)}. D/V = ${s(de, 2)} / (1 + ${s(de, 2)}) = ${p(wd)}; E/V = 1 / (1 + ${s(de, 2)}) = ${p(we)}` : mode === 'dv' ? `The weights are given. Debt is D/V = ${p(wd)}, and the rest is equity: E/V = ${p(we)}` : `First find the total value: V = ${n(E + D, 0)}. Then each weight is its part of the total: E/V = ${p(we)}; D/V = ${p(wd)}` },
        { t: `Now multiply each cost by its weight and add. Debt also gets (1 − t) because of the tax saving: WACC = ${s(we, 4)} × ${ps(re)} + ${s(wd, 4)} × ${ps(rd)} × (1 − ${t})`, v: p(wacc) },
      ],
    };
  },
};

const waccSolve = {
  id: 'wacc-solve', title: 'WACC backwards: find the cost of equity or debt', ch: 'Ch 13',
  gen(r) {
    const de = r.step(0.4, 1.5, 0.05), t = r.pick(TAX), ret = r.step(0.1, 0.16, 0.005), rdt = r.step(0.04, 0.08, 0.005), f = firm(r);
    const wd = de / (1 + de), we = 1 - wd, wacc = +(we * ret + wd * rdt * (1 - t)).toFixed(3), which = r.pick(['re', 'rd']);
    const HOW = `This is the WACC formula, but one part is missing. The WACC is the average cost of the firm's money: equity weight × cost of equity + debt weight × cost of debt after tax. First turn D/E into weights. Then put in the numbers you know and solve for the missing cost. Check carefully if the cost of debt is given before or after tax.`;
    if (which === 're') {
      const after = r.chance(0.5), rdGiven = after ? +(rdt * (1 - t)).toFixed(4) : rdt, ad = after ? rdGiven : rdt * (1 - t), re = (wacc - wd * ad) / we;
      return {
        text: `<p>${f} has a WACC of ${ps(wacc)} and a debt–equity ratio of ${s(de, 2)}. Its ${after ? '<b>after-tax</b>' : '<b>pre-tax</b>'} cost of debt is ${ps(rdGiven)}. The tax rate is ${ps(t)}. What is the cost of equity?</p>`,
        how: HOW, vars: `WACC = ${ps(wacc)} · D/E = ${s(de, 2)}, so E/V = ${p(we)} and D/V = ${p(wd)} · cost of debt = ${ps(rdGiven)} ${after ? '(this is already after tax, so do <b>not</b> multiply by 1 − t again)' : '(this is before tax, so multiply it by 1 − t)'} · you look for R<sub>E</sub>, the cost of equity`,
        data: [['WACC', ps(wacc)], ['Debt-equity ratio', de], [after ? 'After-tax cost of debt' : 'Pre-tax cost of debt', ps(rdGiven)], ['Tax rate', ps(t)]],
        answers: [{ label: 'Cost of equity', value: re, kind: 'pct', mistakes: [
          after ? { value: (wacc - wd * rdGiven * (1 - t)) / we, msg: 'You multiplied the cost of debt by (1 − t). But the text gives it after tax already. Use it as it is.' } : { value: (wacc - wd * rdGiven) / we, msg: 'The cost of debt is given before tax. In the WACC it must be after tax, so multiply it by (1 − t).' },
          { value: wacc - wd * ad, msg: 'You stopped one step too early. What is left is equity weight × cost of equity. Divide by the equity weight E/V to get the cost of equity.' }] }],
        steps: [
          { t: `First turn D/E into weights. Think of E as 1 and D as ${s(de, 2)}: E/V = 1/(1 + ${s(de, 2)}) = ${s(we, 4)}; D/V = ${s(wd, 4)}` },
          { t: `Next find the cost of debt after tax: ${after ? ps(rdGiven) + ' (given in the text)' : `${ps(rdGiven)} × (1 − ${t}) = ${p(ad)}`}` },
          { t: `Take the debt part out of the WACC. What is left belongs to equity, so divide by the equity weight: R<sub>E</sub> = (WACC − D/V × after-tax R<sub>D</sub>) / (E/V) = (${ps(wacc)} − ${s(wd, 4)} × ${p(ad)}) / ${s(we, 4)}`, v: p(re) },
        ],
      };
    }
    const rd = (wacc - we * ret) / (wd * (1 - t));
    return {
      text: `<p>${f} has a WACC of ${ps(wacc)}, a debt–equity ratio of ${s(de, 2)} and a cost of equity of ${ps(ret)}. The tax rate is ${ps(t)}. What is the firm's <b>pre-tax</b> cost of debt?</p>`,
      how: HOW, vars: `WACC = ${ps(wacc)} · D/E = ${s(de, 2)}, so E/V = ${p(we)} and D/V = ${p(wd)} · R<sub>E</sub> = the cost of equity = ${ps(ret)} · t = the tax rate = ${ps(t)} · you look for R<sub>D</sub> before tax`,
      data: [['WACC', ps(wacc)], ['Debt-equity ratio', de], ['Cost of equity', ps(ret)], ['Tax rate', ps(t)]],
      answers: [{ label: 'Pre-tax cost of debt', value: rd, kind: 'pct', mistakes: [{ value: rd * (1 - t), msg: 'This is the cost of debt after tax. The question asks for the cost before tax, so divide by (1 − t).' }] }],
      steps: [
        { t: `First turn D/E into weights: E/V = ${s(we, 4)}; D/V = ${s(wd, 4)}` },
        { t: `Take the equity part out of the WACC. What is left belongs to debt, so divide by the debt weight. This gives the cost of debt after tax: (${ps(wacc)} − ${s(we, 4)} × ${ps(ret)}) / ${s(wd, 4)}`, v: p(rd * (1 - t)) },
        { t: `The question asks for the cost before tax. Divide by (1 − t): ${p(rd * (1 - t))} / (1 − ${t})`, v: p(rd) },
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
      text: `<p>You want to find the cost of equity of ${f}. The share trades at ${n(P)}. The latest dividend was ${n(D0)}, and dividends have been growing steadily by ${ps(g)} a year. The share's beta is ${beta}. Treasury bills (safe government paper) yield ${ps(rf)}. The market portfolio is expected to return ${ps(rm)}.</p>
<p>What is the cost of equity with the dividend growth model? What is it with the CAPM? What is the average of the two?</p>`,
      how: `The cost of equity is the return shareholders require. There are two usual ways to find it, and each way uses different numbers. The dividend way uses the price, the dividend and the growth: R = D<sub>1</sub>/P<sub>0</sub> + g. The risk way (CAPM) uses beta, the risk-free rate and the market return. So first sort the numbers in the text into the two groups.`,
      vars: `Dividend model: P<sub>0</sub> = the price today = ${n(P)}, D<sub>0</sub> = the latest dividend = ${n(D0)} (already paid, so next year's dividend is D<sub>1</sub> = D<sub>0</sub> × (1 + g)), g = the growth = ${ps(g)} · CAPM: β = ${beta}, R<sub>f</sub> = the risk-free rate = ${ps(rf)}, R<sub>m</sub> = the market return = ${ps(rm)} (this is a return, so the premium is R<sub>m</sub> − R<sub>f</sub>)`,
      data: [['Share price', P], ['Latest dividend', D0], ['Dividend growth', ps(g)], ['Beta', beta], ['Treasury bill yield', ps(rf)], ['Expected market return', ps(rm)]],
      answers: [
        { label: 'Cost of equity, dividend growth model', value: dgm, kind: 'pct', mistakes: [{ value: D0 / P + g, msg: 'You used the dividend that was already paid. The formula needs next year\'s dividend: D<sub>1</sub> = D<sub>0</sub> × (1 + g).' }, { value: D0 * (1 + g) / P, msg: 'This is only the dividend yield (dividend / price). Shareholders also get growth, so add g.' }] },
        { label: 'Cost of equity, CAPM', value: sml, kind: 'pct', mistakes: [{ value: rf + beta * rm, msg: 'You multiplied beta by the whole market return. Beta must be multiplied by the market risk premium, which is R<sub>m</sub> − R<sub>f</sub>.' }] },
        { label: 'Average of the two', value: (dgm + sml) / 2, kind: 'pct', mistakes: [] },
      ],
      steps: [
        { t: `Dividend model: first grow the latest dividend one year. Then divide by the price and add the growth: ${n(D0)} × (1 + ${g}) / ${n(P)} + ${g}`, v: p(dgm) },
        { t: `CAPM: start with the safe rate and add beta times the extra return of the market: ${ps(rf)} + ${beta} × (${ps(rm)} − ${ps(rf)})`, v: p(sml) },
        { t: `The two answers are different because the two models look at different things. One looks at steady dividend growth. The other looks at beta and the market premium. A common choice is to use the average: ${p((dgm + sml) / 2)}.` },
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
      text: `<p>Some years ago ${f} issued bonds with a coupon rate of ${ps(c)}, paid twice a year (semi-annually), and a face value of 1,000. The bonds now have ${T} years left and trade at ${q}% of face value. The firm also has preference shares. They pay a fixed dividend of ${n(dp)} per year and trade at ${n(pp)}. The tax rate is ${ps(t)}.</p>
<p>What is the cost of debt before tax? What is the cost of debt after tax? What is the cost of preference shares?</p>`,
      how: `The cost of debt is the return lenders require <b>today</b>. That is the yield to maturity of the firm's bonds (the return you get if you buy the bond at today's price and keep it to the end). Find it with RATE and today's price. Do not use the coupon rate, because it was fixed when the bond was issued. A preference share pays the same dividend for ever (a perpetuity), so its cost is dividend / price.`,
      vars: `Bond: price today = ${q}% × 1,000 = ${n(q * 10, 0)} · coupon each half-year = ${n(c * 500)} · number of half-years = ${2 * T} · face value = 1,000 · the yearly yield = 2 × the half-year rate · Preference share: dividend D = ${n(dp)}, price P = ${n(pp)}`,
      data: [['Coupon rate', ps(c)], ['Years left', T], ['Bond price (% of face)', q], ['Face value', 1000], ['Tax rate', ps(t)], ['Preference dividend', dp], ['Preference share price', pp]],
      answers: [
        { label: 'Pre-tax cost of debt (per year)', value: y, kind: 'pct', mistakes: [
          { value: per, msg: 'This is the yield for one half-year. The answer must be per year, so multiply by 2.' },
          { value: c, msg: 'This is the coupon rate. It was fixed when the bond was issued. The cost of debt is the yield to maturity at today\'s price. Use RATE.' },
          { value: F.rate(T, c * 1000, -q * 10, 1000), msg: 'You treated the coupons as yearly. They are paid twice a year. Use half the coupon and 2 × the years, then multiply the rate by 2.' },
          { value: c * 100 / q, msg: 'This is the current yield (coupon / price). It leaves out the gain or loss up to the face value. Use RATE to get the yield to maturity.' }] },
        { label: 'After-tax cost of debt', value: y * (1 - t), kind: 'pct', mistakes: [{ value: y * t, msg: 'You multiplied by t. That gives the tax saving, not the cost. Multiply by (1 − t).' }] },
        { label: 'Cost of preference shares', value: dp / pp, kind: 'pct', mistakes: [{ value: dp / pp * (1 - t), msg: 'You used (1 − t). Preference dividends do not lower the tax bill, so there is no (1 − t) here.' }, { value: dp / 100, msg: 'You divided by 100. Divide the dividend by the market price of the share.' }] },
      ],
      steps: [
        { t: 'First find the yield for one half-year. It is the rate that makes the coupons and the face value worth exactly today\'s price.', x: `=RATE(${2 * T}, ${+(c * 500).toFixed(2)}, -${q * 10}, 1000)`, v: p(per, 4) },
        { t: `There are two half-years in a year, so the cost of debt per year is 2 × ${p(per, 4)}`, v: p(y) },
        { t: `Interest lowers the tax bill. So the cost after tax is ${p(y)} × (1 − ${t})`, v: p(y * (1 - t)) },
        { t: `A preference share pays the same dividend for ever. Its cost is the dividend divided by the price: ${n(dp)} / ${n(pp)}`, v: p(dp / pp) },
      ],
    };
  },
};

const waccFull = {
  id: 'wacc-market', title: 'Full WACC from market data', ch: 'Ch 13 · List 6 style',
  gen(r) {
    const nb = r.step(2000, 20000, 1000), c = r.step(0.04, 0.08, 0.005), T = r.pick([10, 15, 20, 25]), q = r.step(90, 108, 1);
    const ns = r.step(100, 900, 50) * 1000, ps0 = r.step(20, 90, 1), beta = r.step(0.8, 1.5, 0.05);
    const np = r.step(5, 40, 5) * 1000, pp = r.step(70, 110, 1), dp = r.step(4, 7, 0.5);
    const rf = r.step(0.02, 0.05, 0.005), mrp = r.step(0.05, 0.08, 0.005), t = r.pick(TAX), f = firm(r);
    const D = nb * 1000 * q / 100, E = ns * ps0, P = np * pp, V = D + E + P;
    const re = rf + beta * mrp, rd = 2 * F.rate(2 * T, c * 500, -q * 10, 1000), rp = dp / pp;
    const wacc = E / V * re + P / V * rp + D / V * rd * (1 - t);
    const bookD = nb * 1000;
    return {
      text: `<p>${f} gets its money from three sources:</p>
${table(['Source', 'Details'], [['Bonds', `${n(nb, 0)} bonds, face value 1,000, ${ps(c)} coupon paid twice a year, ${T} years to maturity, trading at ${q}% of face value`], ['Ordinary shares', `${n(ns, 0)} shares at ${n(ps0)}; beta ${beta}`], ['Preference shares', `${n(np, 0)} shares at ${n(pp)}, paying a dividend of ${n(dp)} per year`]])}
<p>The risk-free rate is ${ps(rf)}, the market risk premium is ${ps(mrp)} and the tax rate is ${ps(t)}.</p>
<p>What is the total market value of the firm? What does each source cost? What is the WACC?</p>`,
      how: `A full WACC takes four steps. (1) Find what each source is worth today: number × market price. (2) Find the weights: each value divided by the total. (3) Find a cost for each source: the CAPM for shares, the yield to maturity for bonds, and dividend / price for preference shares. (4) Multiply each cost by its weight and add. Only debt gets (1 − t).`,
      vars: `D (debt) = ${n(nb, 0)} × 1,000 × ${q}% · E (equity) = ${n(ns, 0)} × ${n(ps0)} · P (preference shares) = ${n(np, 0)} × ${n(pp)} · cost of equity: R<sub>f</sub> = ${ps(rf)}, β = ${beta}, premium = ${ps(mrp)} (already R<sub>m</sub> − R<sub>f</sub>) · cost of debt: the yield from price ${n(q * 10, 0)}, half-year coupon ${n(c * 500)} and ${2 * T} half-years · cost of preference shares = ${n(dp)} / ${n(pp)}`,
      data: [['Number of bonds', nb], ['Coupon rate', ps(c)], ['Years to maturity', T], ['Bond price (% of face)', q], ['Number of shares', ns], ['Share price', ps0], ['Beta', beta], ['Preference shares', np], ['Preference share price', pp], ['Preference dividend', dp], ['Risk-free rate', ps(rf)], ['Market risk premium', ps(mrp)], ['Tax rate', ps(t)]],
      answers: [
        { label: 'Total market value V', value: V, kind: 'money', mistakes: [{ value: bookD + E + P, msg: 'You used the face value of the bonds. Use what they are worth today: number × 1,000 × price in % of face value.' }] },
        { label: 'Cost of equity', value: re, kind: 'pct', mistakes: [{ value: rf + beta * (mrp - rf), msg: 'You subtracted the risk-free rate from the premium. The market risk premium already is R<sub>m</sub> − R<sub>f</sub>, so use it as it is.' }] },
        { label: 'Pre-tax cost of debt', value: rd, kind: 'pct', mistakes: [{ value: rd / 2, msg: 'This is the yield for one half-year. Multiply by 2 to get the yearly rate.' }, { value: c, msg: 'This is the coupon rate. The cost of debt is the yield to maturity at today\'s price. Use RATE.' }] },
        { label: 'Cost of preference shares', value: rp, kind: 'pct', mistakes: [] },
        { label: 'WACC', value: wacc, kind: 'pct', mistakes: [
          { value: E / V * re + P / V * rp + D / V * rd, msg: 'You forgot the tax saving on debt. Multiply the cost of debt by (1 − t).' },
          { value: (E / V * re + P / V * rp + D / V * rd) * (1 - t), msg: 'You multiplied everything by (1 − t). Only the debt part gets (1 − t).' },
          { value: E / V * re + P / V * rp + D / V * c * (1 - t), msg: 'You used the coupon rate as the cost of debt. Use the bond\'s yield to maturity instead.' }] },
      ],
      steps: [
        { t: `First find what each source is worth today (number × price): D = ${n(D, 0)}; E = ${n(E, 0)}; P = ${n(P, 0)}. Add them to get the total: V = ${n(V, 0)}` },
        { t: `The weight of each source is its value divided by the total: D/V = ${p(D / V)}, E/V = ${p(E / V)}, P/V = ${p(P / V)}` },
        { t: `Cost of equity with the CAPM. Start with the safe rate and add beta times the premium: R<sub>E</sub> = ${ps(rf)} + ${beta} × ${ps(mrp)}`, v: p(re) },
        { t: 'Cost of debt: find the half-year yield of the bond with RATE and multiply by 2 to get a yearly rate.', x: `=2*RATE(${2 * T}, ${+(c * 500).toFixed(2)}, -${q * 10}, 1000)`, v: p(rd) },
        { t: `Cost of preference shares: the dividend divided by the price: R<sub>P</sub> = ${n(dp)} / ${n(pp)}`, v: p(rp) },
        { t: `Now multiply each cost by its weight and add. Only debt gets (1 − t): WACC = ${s(E / V, 4)} × ${p(re)} + ${s(P / V, 4)} × ${p(rp)} + ${s(D / V, 4)} × ${p(rd)} × (1 − ${t})`, v: p(wacc) },
      ],
    };
  },
};

const hurdle = {
  id: 'project-hurdle', title: 'Project hurdle rates: CAPM vs one WACC for all', ch: 'Ch 13',
  gen(r) {
    const rf = r.step(0.02, 0.05, 0.005), mrp = r.step(0.05, 0.07, 0.005), wacc = +(rf + mrp * r.step(0.95, 1.15, 0.05)).toFixed(3), f = firm(r);
    const betas = [r.step(0.5, 0.8, 0.05), r.step(0.85, 1.05, 0.05), r.step(1.3, 1.5, 0.05), r.step(1.55, 1.9, 0.05)];
    // an expected return exactly equal to the WACC would make part (c) a tie, so move it by 0.1%
    const exp = betas.map((b) => +(rf + b * mrp + r.pick([-0.015, -0.01, 0.01, 0.015])).toFixed(3)).map((e) => (e === wacc ? +(e + 0.001).toFixed(3) : e));
    const req = betas.map((b) => rf + b * mrp), names = ['W', 'X', 'Y', 'Z'];
    const okC = exp.filter((e, i) => e > req[i]).length, okW = exp.filter((e) => e > wacc).length;
    return {
      text: `<p>${f} is looking at four projects in different lines of business. The firm's overall WACC is ${ps(wacc)}. The risk-free rate is ${ps(rf)} and the market risk premium is ${ps(mrp)}.</p>
${table(['Project', 'Beta', 'Expected return'], names.map((nm, i) => [nm, betas[i], ps(exp[i])]))}
<p>(a) What return does the CAPM require for project ${names[0]} and for project ${names[3]}? (b) How many of the four projects should be accepted when each one is judged by its own risk? (c) How many would be accepted if the firm used its WACC for all of them?</p>`,
      how: `The projects have different risks (different betas). So one rate for the whole firm does not fit them. Give each project its own required return with the CAPM: risk-free rate + the project's beta × the premium. Accept a project if its expected return is higher than its required return. Then do it again with the WACC as the only limit, and see which decisions change.`,
      vars: `R<sub>f</sub> = the risk-free rate = ${ps(rf)} · market risk premium = ${ps(mrp)} (already R<sub>m</sub> − R<sub>f</sub>) · β = each project's own beta · the WACC of ${ps(wacc)} is only used in part (c)`,
      data: [['Project', 'Beta', 'Expected return'], ...names.map((nm, i) => [nm, betas[i], ps(exp[i])]), ['Risk-free rate', ps(rf)], ['Market risk premium', ps(mrp)], ['Firm WACC', ps(wacc)]],
      answers: [
        { label: `Required return, project ${names[0]}`, value: req[0], kind: 'pct', mistakes: [{ value: wacc, msg: 'This is the firm\'s WACC. This project has its own risk, so use the CAPM with the project\'s own beta.' }] },
        { label: `Required return, project ${names[3]}`, value: req[3], kind: 'pct', mistakes: [{ value: wacc, msg: 'This is the firm\'s WACC. Use the CAPM with this project\'s own beta.' }] },
        { label: 'Projects accepted with CAPM rates', value: okC, kind: 'num', mistakes: [{ value: okW, msg: 'This is the count when you use the WACC. Here, compare each expected return with the project\'s own CAPM rate.' }] },
        { label: 'Projects accepted with the firm WACC', value: okW, kind: 'num', mistakes: [] },
      ],
      steps: [
        ...names.map((nm, i) => ({ t: `${nm}: required = ${ps(rf)} + ${betas[i]} × ${ps(mrp)} = ${p(req[i])}; expected ${ps(exp[i])}, so <b>${exp[i] > req[i] ? 'accept' : 'reject'}</b>; with WACC ${ps(wacc)}: ${exp[i] > wacc ? 'accept' : 'reject'}${(exp[i] > req[i]) !== (exp[i] > wacc) ? ' (wrong decision)' : ''}` })),
        { t: `With the CAPM rates ${okC} projects are accepted. With the WACC ${okW} are accepted. One WACC for all projects tends to say no to safe projects and yes to risky ones.` },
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
      text: `<p>${f} is thinking about a project. It would save ${s(C, 1)} million after tax in its first year. After that the savings would grow by ${ps(g)} a year for ever. The firm has a debt–equity ratio of ${s(de, 1)}, a cost of equity of ${ps(re)} and an <b>after-tax</b> cost of debt of ${ps(rda)}. The project is riskier than the firm's normal business, so management adds ${ps(adj)} to the WACC.</p>
<p>What is the WACC? What discount rate should be used for the project? What is the most the firm should pay for the project (in millions)?</p>`,
      how: `There are two parts. First the rate: find the WACC from the weights, then add the extra for risk. Then the value: savings that grow by the same percent every year for ever are a <b>growing perpetuity</b>. Its value today is PV = C<sub>1</sub> / (r − g), where C<sub>1</sub> is the first year's saving, r is the discount rate and g is the growth. The project is worth doing as long as it costs less than this value.`,
      vars: `C<sub>1</sub> = the saving in the first year = ${s(C, 1)} million (already after tax) · g = the growth = ${ps(g)} · D/E = ${s(de, 1)} · R<sub>E</sub> = the cost of equity = ${ps(re)} · cost of debt after tax = ${ps(rda)} (do not take tax off again) · extra for risk = ${ps(adj)}`,
      data: [['First-year saving (m)', C], ['Growth', ps(g)], ['Debt-equity ratio', de], ['Cost of equity', ps(re)], ['After-tax cost of debt', ps(rda)], ['Risk adjustment', ps(adj)]],
      answers: [
        { label: 'WACC', value: wacc, kind: 'pct', mistakes: [{ value: re * (1 - de) + rda * de, msg: 'You used D/E as if it was the debt weight. It is not. With D/E = x, the weights are D/V = x/(1 + x) and E/V = 1/(1 + x).' }] },
        { label: 'Discount rate for the project', value: k, kind: 'pct', mistakes: [{ value: wacc - adj, msg: 'You subtracted the adjustment. A riskier project needs a higher rate, so add it.' }] },
        { label: 'Maximum price (millions)', value: pv, kind: 'money', mistakes: [
          { value: C / k, msg: 'You divided by r only. The savings grow every year, so divide by (r − g).' },
          { value: C / (wacc - g), msg: 'You used the plain WACC. The project is riskier, so use the rate with the risk adjustment added.' },
          { value: C * (1 + g) / (k - g), msg: 'You grew the saving one more year. The amount in the text already is the first year\'s saving (C<sub>1</sub>), so use it as it is.' }] },
      ],
      steps: [
        { t: `First turn D/E into weights. Think of E as 1 and D as ${s(de, 1)}: E/V = 1/(1 + ${s(de, 1)}) = ${s(1 / (1 + de), 4)}; D/V = ${s(de / (1 + de), 4)}` },
        { t: `Multiply each cost by its weight and add. The cost of debt is already after tax: WACC = ${s(1 / (1 + de), 4)} × ${ps(re)} + ${s(de / (1 + de), 4)} × ${ps(rda)}`, v: p(wacc) },
        { t: `The project is riskier than the firm, so add the extra for risk: ${p(wacc)} + ${ps(adj)}`, v: p(k) },
        { t: `The savings grow for ever, so use the growing perpetuity formula. Divide the first saving by (rate − growth): PV = ${s(C, 1)} / (${s(k, 4)} − ${g})`, v: n(pv) + ' million' },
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
      text: `<p>${f} needs ${n(I, 0)} million for a new plant. It will raise the money from outside investors and keep its debt–equity ratio at ${s(de, 1)}. Issuing new shares costs ${ps(fe)} of the amount raised in fees. Issuing new bonds costs ${ps(fd)}. The cost of equity is ${ps(re)}. New bonds would be issued at par (at face value) with a ${ps(rd)} coupon. The tax rate is ${ps(t)}. The plant is expected to give an after-tax cash flow of ${s(cf, 1)} million a year for ever.</p>
<p>What is the weighted average flotation cost? How much money must be raised? What is the WACC? What is the NPV (in millions)?</p>`,
      how: `Flotation costs are the fees for issuing new shares and bonds. Because of the fees, the firm must raise <b>more</b> money than it needs. First find the average fee: weight the two fee percentages by the shares of equity and debt. Then find the amount to raise: need / (1 − f<sub>A</sub>). The discount rate is the normal WACC. The fees go into the cost, not into the rate. The same cash flow every year for ever is a perpetuity, so its value today is C / r.`,
      vars: `Money needed = ${n(I, 0)} · D/E = ${s(de, 1)}, so E/V = ${p(we)} and D/V = ${p(wd)} · fee for shares f<sub>E</sub> = ${ps(fe)}, fee for bonds f<sub>D</sub> = ${ps(fd)} · R<sub>E</sub> = the cost of equity = ${ps(re)} · R<sub>D</sub> = the cost of debt = ${ps(rd)} (bonds at par, so the coupon rate is also the yield; this is before tax) · C = the yearly cash flow = ${s(cf, 1)}`,
      data: [['Amount needed (m)', I], ['Debt-equity ratio', de], ['Issue cost, shares', ps(fe)], ['Issue cost, bonds', ps(fd)], ['Cost of equity', ps(re)], ['Bond coupon (at par)', ps(rd)], ['Tax rate', ps(t)], ['Yearly cash flow (m)', cf]],
      answers: [
        { label: 'Weighted flotation cost', value: fa, kind: 'pct', mistakes: [{ value: (fe + fd) / 2, msg: 'You took the plain average of the two fees. The firm does not use equal amounts of shares and bonds. Weight the fees by E/V and D/V.' }, { value: wd * fe + we * fd, msg: 'You swapped the weights. The share fee goes with the equity weight, and the bond fee goes with the debt weight.' }] },
        { label: 'Amount to raise (millions)', value: cost, kind: 'money', mistakes: [{ value: I * (1 + fa), msg: 'You multiplied by (1 + f). The fee is a part of the amount raised, not of the amount needed. So divide: need / (1 − f).' }] },
        { label: 'WACC', value: wacc, kind: 'pct', mistakes: [{ value: we * re + wd * rd, msg: 'You forgot the tax saving on debt. Multiply the cost of debt by (1 − t).' }] },
        { label: 'NPV (millions)', value: v, kind: 'money', mistakes: [{ value: cf / wacc - I, msg: 'You subtracted only the money needed. Because of the fees the firm must raise more. Subtract the larger amount (need / (1 − f)).' }] },
      ],
      steps: [
        { t: `First find the average fee. Weight the share fee by the equity weight and the bond fee by the debt weight: f<sub>A</sub> = ${s(we, 4)} × ${ps(fe)} + ${s(wd, 4)} × ${ps(fd)}`, v: p(fa) },
        { t: `The fee is taken out of the money raised. So the firm must raise more than it needs: ${n(I, 0)} / (1 − ${s(fa, 4)})`, v: n(cost) },
        { t: `Find the WACC. Multiply each cost by its weight, and give debt the (1 − t): WACC = ${s(we, 4)} × ${ps(re)} + ${s(wd, 4)} × ${ps(rd)} × (1 − ${t})`, v: p(wacc) },
        { t: `The cash flow comes every year for ever, so its value today is cash flow / WACC. Then subtract the amount raised: NPV = ${s(cf, 1)} / ${s(wacc, 4)} − ${n(cost)}`, v: n(v) },
      ],
    };
  },
};

export default {
  id: 'l6', n: 6, title: 'Cost of capital and WACC', chapters: 'Ch 13 · List 6',
  recap,
  exercises: [waccBasic, reTwoWays, debtPref, waccSolve, waccFull, hurdle, riskAdj, flotation].map((e) => withHints(e, REFS)),
};
