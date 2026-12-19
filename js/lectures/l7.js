// Lecture 7: financial leverage and Modigliani–Miller (Ch 15).
import { n, s, p, ps } from '../core.js';
import { firm, firms2, person, withHints } from './h.js';
import REFS from '../refs/l7.js';

const recap = `
<h3>The words you need</h3>
<div class="formulas">
  <div><b>Leverage</b> means that a firm uses debt (borrowed money) as well as equity (the owners' money).</div>
  <div><b>EBIT</b> is the profit before interest and tax are paid. <b>D</b> is the value of the debt, <b>E</b> is the value of the equity, and <b>V</b> = D + E is the value of the whole firm.</div>
  <div><b>R<sub>D</sub></b> is the interest rate on the debt. <b>R<sub>E</sub></b> is the return the shareholders require (cost of equity). <b>R<sub>U</sub></b> is the cost of equity the firm has when it has <i>no</i> debt (also written R<sub>A</sub> or R<sub>0</sub>). <b>t</b> is the corporate tax rate.</div>
</div>
<h3>Leverage and shareholders</h3>
<div class="formulas">
  <div><b>EPS</b> (earnings per share) = (EBIT − interest) × (1 − t) / number of shares. Debt makes EPS swing more: higher in good years, lower in bad years.</div>
  <div><b>Break-even EBIT</b>: the EBIT where two ways of financing give the same EPS. Set EBIT/N<sub>1</sub> = (EBIT − interest)/N<sub>2</sub> and solve for EBIT. N is the number of shares in each plan.</div>
  <div><b>Homemade leverage</b>: an investor can copy a firm with debt. Borrow privately and buy shares in the firm without debt, with the same debt–equity ratio as the firm. Because investors can do this themselves, the firm's choice of financing cannot change its value when there are no taxes.</div>
</div>
<h3>M&amp;M without taxes</h3>
<div class="formulas">
  <div><b>Proposition I</b>: V<sub>L</sub> = V<sub>U</sub>. The firm is worth the same with debt (L = levered) and without debt (U = unlevered).</div>
  <div><b>Proposition II</b>: R<sub>E</sub> = R<sub>A</sub> + (R<sub>A</sub> − R<sub>D</sub>) × D/E. More debt makes the shares riskier, so shareholders ask for more. The WACC stays the same and equals R<sub>A</sub>.</div>
</div>
<h3>M&amp;M with corporate taxes</h3>
<div class="formulas">
  <div><b>Value with no debt</b>: V<sub>U</sub> = EBIT × (1 − t) / R<sub>U</sub>. The same after-tax profit every year for ever is a perpetuity, so you divide by the rate.</div>
  <div><b>Proposition I</b>: V<sub>L</sub> = V<sub>U</sub> + t × D. Interest is deducted before tax, so debt saves tax. The yearly saving is t × R<sub>D</sub> × D, and all future savings are worth t × D today. This is called the tax shield.</div>
  <div>Equity after borrowing: E = V<sub>L</sub> − D</div>
  <div><b>Proposition II</b>: R<sub>E</sub> = R<sub>U</sub> + (R<sub>U</sub> − R<sub>D</sub>) × (D/E) × (1 − t)</div>
  <div><b>WACC</b> = (E/V) × R<sub>E</sub> + (D/V) × R<sub>D</sub> × (1 − t). It falls when debt rises. Check: V<sub>L</sub> = EBIT(1 − t)/WACC.</div>
  <div><b>Beta</b>: β<sub>E</sub> = β<sub>U</sub> × [1 + (1 − t) × D/E]. To move to a new debt level, first take the old debt out with the old D/E (unlever). Then put the new debt in with the new D/E (relever).</div>
</div>
<p class="tip">R<sub>U</sub> is the cost of capital of the firm <i>with no debt</i>. If the text says "the firm has no debt and its cost of equity is 12%", that 12% is R<sub>U</sub>. After the firm borrows, the cost of equity is a new and higher number.</p>
`;

const TAX = [0.2, 0.22, 0.25, 0.28, 0.3, 0.35];

const homemade = {
  id: 'homemade', title: 'Homemade leverage', ch: 'Ch 15',
  gen(r) {
    const V = r.step(200, 900, 50) * 1000, dfrac = r.pick([0.25, 0.4, 0.5, 0.6]), D = V * dfrac, E = V - D, rd = r.step(0.04, 0.1, 0.01);
    const ebit = Math.round(V * r.step(0.1, 0.16, 0.005) / 100) * 100, X = r.pick([10, 20, 30, 50]) * 1000, [fu, fl] = firms2(r), who = person(r);
    const cash = (ebit - rd * D) * X / E, ret = cash / X, borrow = X * D / E, reU = ebit / V;
    return {
      text: `<p>${fu} and ${fl} are the same in every way, except for how they are financed. ${fu} has no debt. Its shares are worth ${n(V, 0)} in total. ${fl} has shares worth ${n(E, 0)} and debt worth ${n(D, 0)}. The interest rate on the debt is ${ps(rd)}. Both firms expect an EBIT (profit before interest and tax) of ${n(ebit, 0)} every year. They pay out all profit to the shareholders, and there are no taxes.</p>
<p>${who} owns shares in ${fl} worth ${n(X, 0)}.</p>
<p>(a) How much cash does ${who} get each year, and what rate of return is that? (b) ${who} could buy shares in ${fu} instead. How much would ${who} have to borrow privately (at ${ps(rd)}) to get exactly the same yearly cash? (c) What is the cost of equity of ${fu}?</p>`,
      how: `This is homemade leverage. An investor can copy a firm that has debt: borrow money privately and buy shares in the firm that has no debt. To copy it exactly, you must borrow in the same proportion as the firm, so your own debt divided by your own money equals the firm's D/E (debt divided by equity). A shareholder gets a share of what is left after the firm has paid interest.`,
      vars: `EBIT = ${n(ebit, 0)} (profit before interest) · interest of the firm with debt = ${ps(rd)} × ${n(D, 0)} · the investor owns ${n(X, 0)} / ${n(E, 0)} of that firm's equity · the firm's D/E = ${n(D, 0)} / ${n(E, 0)} = ${s(D / E, 3)} · there are no taxes`,
      data: [['Value of unlevered firm', V], ['Equity of levered firm', E], ['Debt of levered firm', D], ['Interest rate', ps(rd)], ['EBIT', ebit], ['Investor\'s holding', X]],
      answers: [
        { label: 'Yearly cash flow to the investor', value: cash, kind: 'money', mistakes: [
          { value: ebit * X / E, msg: 'You shared out the whole EBIT. The firm pays interest to the lenders first. The shareholders only share what is left: EBIT − interest.' },
          { value: (ebit - rd * D) * X / V, msg: 'You divided by the value of the whole firm. The investor owns a part of the equity (the shares) only, so divide the holding by the equity value.' }] },
        { label: 'Rate of return', value: ret, kind: 'pct', mistakes: [{ value: reU, msg: 'That is the return on the firm without debt. The investor owns shares in the firm with debt. Those shares earn (EBIT − interest) / equity.' }] },
        { label: 'Amount to borrow', value: borrow, kind: 'money', mistakes: [
          { value: X * D / V, msg: 'You used debt divided by the whole firm value. To copy the firm you need its debt–equity ratio (D/E). Borrow your own money × D/E.' },
          { value: D, msg: 'That is the debt of the whole firm. The investor is much smaller. Copy the firm\'s ratio instead: own money × D/E.' }] },
        { label: `Cost of equity of ${fu}`, value: reU, kind: 'pct', mistakes: [{ value: ret, msg: 'That is the cost of equity of the firm with debt. The firm without debt pays no interest, so its shareholders earn EBIT / firm value.' }] },
      ],
      steps: [
        { t: `First find what is left for the shareholders of ${fl} after interest. Net income = ${n(ebit, 0)} − ${ps(rd)} × ${n(D, 0)} = ${n(ebit - rd * D, 0)}` },
        { t: `The investor owns ${n(X, 0)} out of ${n(E, 0)} of the shares, so the investor gets that share of the net income: ${n(ebit - rd * D, 0)} × ${s(X / E, 4)}`, v: n(cash) },
        { t: `The return is the cash received divided by the money invested: ${n(cash)} / ${n(X, 0)}`, v: p(ret) },
        { t: `To copy the firm, borrow in the same proportion as the firm. Its D/E is ${s(D / E, 3)}, so borrow ${n(X, 0)} × ${s(D / E, 3)}`, v: n(borrow) },
        { t: `Check that it works: buy ${n(X + borrow, 0)} of shares in ${fu}. They earn ${n((X + borrow) * reU)}. Pay interest of ${n(borrow * rd)} on your loan. You keep ${n((X + borrow) * reU - borrow * rd)}, the same cash as before.` },
        { t: `${fu} has no debt, so its shareholders get the whole EBIT. Cost of equity = EBIT / V = ${n(ebit, 0)} / ${n(V, 0)}`, v: p(reU) },
      ],
    };
  },
};

const breakEven = {
  id: 'break-even-ebit', title: 'EPS and break-even EBIT', ch: 'Ch 15',
  gen(r) {
    const N = r.step(100, 800, 50) * 1000, P = r.step(20, 80, 5), fr = r.pick([0.2, 0.25, 0.4, 0.5]), rd = r.step(0.04, 0.1, 0.01), f = firm(r);
    const D = fr * N * P, N2 = N * (1 - fr), be = rd * D * N / (N - N2);
    const ebit = Math.round(be * r.pick([0.6, 0.8, 1.25, 1.5]) / 1000) * 1000;
    const e1 = ebit / N, e2 = (ebit - rd * D) / N2;
    return {
      text: `<p>${f} has no debt. It has ${n(N, 0)} shares, and each share costs ${n(P, 0)}. The managers think about a new plan: borrow ${n(D, 0)} at ${ps(rd)} interest and use the money to buy back shares at today's price. Ignore taxes. Next year's EBIT (profit before interest and tax) is expected to be ${n(ebit, 0)}.</p>
<p>What are the earnings per share (EPS) with no debt? What is the EPS with the debt plan? At what EBIT do the two plans give the same EPS?</p>`,
      how: `You compare earnings per share (EPS, the profit for each share) under two ways of financing the firm. With debt, the firm must pay interest, but there are fewer shares to share the profit. The break-even EBIT is the profit level where both plans give the same EPS. Set the two EPS formulas equal: EBIT/N<sub>1</sub> = (EBIT − interest)/N<sub>2</sub>.`,
      vars: `N<sub>1</sub> = ${n(N, 0)} shares today · shares bought back = ${n(D, 0)} / ${n(P, 0)} = ${n(D / P, 0)}, so N<sub>2</sub> = ${n(N2, 0)} shares in the debt plan · interest = ${ps(rd)} × ${n(D, 0)} = ${n(rd * D, 0)} · EBIT = ${n(ebit, 0)} · tax rate t = 0`,
      data: [['Shares outstanding', N], ['Share price', P], ['New debt', D], ['Interest rate', ps(rd)], ['Expected EBIT', ebit]],
      answers: [
        { label: 'EPS with no debt', value: e1, kind: 'money', mistakes: [] },
        { label: 'EPS with the debt plan', value: e2, kind: 'money', mistakes: [
          { value: (ebit - rd * D) / N, msg: 'You divided by the old number of shares. The firm buys back shares with the borrowed money, so there are fewer shares. Shares bought back = debt / share price.' },
          { value: ebit / N2, msg: 'You forgot the interest. With the debt plan the firm pays interest on the new debt first. Subtract it from EBIT before you divide by the shares.' }] },
        { label: 'Break-even EBIT', value: be, kind: 'money', mistakes: [{ value: rd * D, msg: 'That is only the yearly interest. Break-even is where the EPS is the same in both plans. Solve EBIT/N1 = (EBIT − interest)/N2 for EBIT.' }] },
      ],
      steps: [
        { t: `With no debt there is no interest, so all of EBIT is shared by all the shares. EPS = ${n(ebit, 0)} / ${n(N, 0)}`, v: n(e1, 4) },
        { t: `With the debt plan, first count the shares that are left: ${n(N, 0)} − ${n(D, 0)}/${n(P, 0)} = ${n(N2, 0)}. Then subtract the interest and divide: EPS = (${n(ebit, 0)} − ${n(rd * D, 0)}) / ${n(N2, 0)}`, v: n(e2, 4) },
        { t: `Break-even means both EPS are equal: EBIT/${n(N, 0)} = (EBIT − ${n(rd * D, 0)})/${n(N2, 0)}. Solve for EBIT: EBIT = ${n(rd * D, 0)} × ${n(N, 0)} / (${n(N, 0)} − ${n(N2, 0)})`, v: n(be) },
        { t: `The expected EBIT is ${ebit > be ? 'above' : 'below'} the break-even level, so debt ${ebit > be ? 'raises' : 'lowers'} the EPS here. At break-even the firm earns exactly the interest rate on its assets: ${n(be, 0)} / ${n(N * P, 0)} = ${ps(rd)}.` },
      ],
    };
  },
};

const mm2NoTax = {
  id: 'mm2-no-tax', title: 'M&M II without taxes: cost of equity', ch: 'Ch 15',
  gen(r) {
    const ra = r.step(0.08, 0.15, 0.005), rd = +(ra - r.step(0.02, 0.06, 0.005)).toFixed(4), wd = r.pick([0.2, 0.25, 0.3, 0.4, 0.5]), wd2 = r.pick([0.6, 0.7, 0.75]), f = firm(r);
    const de = wd / (1 - wd), de2 = wd2 / (1 - wd2), re = ra + (ra - rd) * de, re2 = ra + (ra - rd) * de2;
    return {
      text: `<p>${f} is in a world without taxes. Its WACC (the average cost of all its financing) is ${ps(ra)}. It can borrow at ${ps(rd)}. Today ${ps(wd)} of the firm is financed with debt and ${ps(1 - wd)} with equity.</p>
<p>(a) What is the cost of equity (the return shareholders require)? (b) What would the cost of equity be if ${ps(wd2)} of the firm was financed with debt? (c) What is the WACC in that case?</p>`,
      how: `There are no taxes, so use Modigliani–Miller without taxes. The WACC does not change when the firm takes on more debt. It always equals R<sub>A</sub>, the return on the firm's assets. The cost of equity goes up with debt: R<sub>E</sub> = R<sub>A</sub> + (R<sub>A</sub> − R<sub>D</sub>) × D/E. Watch out: the formula needs D/E (debt divided by equity), but the text gives debt as a share of the whole firm.`,
      vars: `R<sub>A</sub> = the WACC = ${ps(ra)} · R<sub>D</sub> (interest rate on debt) = ${ps(rd)} · D/E = ${ps(wd)} / ${ps(1 - wd)} = ${s(de, 4)} today, and ${ps(wd2)} / ${ps(1 - wd2)} = ${s(de2, 4)} later · tax rate t = 0`,
      data: [['WACC', ps(ra)], ['Borrowing rate', ps(rd)], ['Debt share now', ps(wd)], ['Debt share later', ps(wd2)]],
      answers: [
        { label: 'Cost of equity now', value: re, kind: 'pct', mistakes: [{ value: ra + (ra - rd) * wd, msg: 'You used the debt share of the whole firm (D/V). The formula needs debt divided by equity (D/E). Find it as debt share / equity share.' }] },
        { label: `Cost of equity with ${ps(wd2)} debt`, value: re2, kind: 'pct', mistakes: [{ value: ra + (ra - rd) * wd2, msg: 'You used the debt share of the whole firm (D/V). The formula needs D/E: debt share / equity share.' }] },
        { label: 'WACC with more debt', value: ra, kind: 'pct', mistakes: [] },
      ],
      steps: [
        { t: `First turn the shares of financing into D/E: ${wd} / ${+(1 - wd).toFixed(2)} = ${s(de, 4)}. Then put it in the formula: R<sub>E</sub> = ${ps(ra)} + (${ps(ra)} − ${ps(rd)}) × ${s(de, 4)}`, v: p(re) },
        { t: `Do the same with more debt. D/E = ${wd2} / ${+(1 - wd2).toFixed(2)} = ${s(de2, 4)}, so R<sub>E</sub> = ${ps(ra)} + (${ps(ra)} − ${ps(rd)}) × ${s(de2, 4)}`, v: p(re2) },
        { t: `Now check the WACC: ${+(1 - wd2).toFixed(2)} × ${p(re2)} + ${wd2} × ${ps(rd)}. Equity costs more, but there is less of it, and the two effects cancel. Without taxes the WACC never changes.`, v: p(ra) },
      ],
    };
  },
};

const unleveredEbit = {
  id: 'unlevered-value', title: 'Value of an all-equity firm (and its EBIT)', ch: 'Ch 15',
  gen(r) {
    const ru = r.step(0.08, 0.16, 0.005), t = r.pick(TAX), f = firm(r), fwd = r.chance(0.5);
    if (fwd) {
      const ebit = r.step(2, 60, 0.5), vu = ebit * (1 - t) / ru;
      return {
        text: `<p>${f} has no debt. It expects an EBIT (profit before interest and tax) of ${s(ebit, 1)} million every year, for ever. It pays ${ps(t)} in corporate tax. Its shareholders require a return of ${ps(ru)}.</p><p>What is the net income each year, and what is the firm worth? (Both in millions.)</p>`,
        how: `The firm has no debt and earns the same profit every year for ever. A fixed amount for ever is a perpetuity, and its value is the amount divided by the rate. The owners get the profit after tax each year. So the value is V<sub>U</sub> = EBIT × (1 − t) / R<sub>U</sub>.`,
        vars: `EBIT = ${s(ebit, 1)} million · t (tax rate) = ${ps(t)} · R<sub>U</sub> = ${ps(ru)} (the return shareholders require when there is no debt) · there is no interest, because there is no debt`,
        data: [['EBIT (m)', ebit], ['Tax rate', ps(t)], ['Required return of shareholders', ps(ru)]],
        answers: [
          { label: 'Net income (millions)', value: ebit * (1 - t), kind: 'money', mistakes: [{ value: ebit * t, msg: 'That is the tax the firm pays. Net income is what is left after tax: EBIT × (1 − t).' }] },
          { label: 'Firm value (millions)', value: vu, kind: 'money', mistakes: [{ value: ebit / ru, msg: 'You divided the profit before tax. The owners only get what is left after tax, so use EBIT × (1 − t) on top.' }] }],
        steps: [{ t: `First take the tax off the profit. There is no interest, so net income = ${s(ebit, 1)} × (1 − ${t})`, v: n(ebit * (1 - t)) }, { t: `The owners get this amount every year for ever (a perpetuity). Divide it by the return they require: V<sub>U</sub> = ${n(ebit * (1 - t))} / ${ru}`, v: n(vu) }],
      };
    }
    const E = r.step(10, 90, 5), e0 = E * ru, e1 = E * ru / (1 - t);
    return {
      text: `<p>${f} has no debt. All its shares together are worth ${n(E, 0)} million, and its WACC (the average cost of its financing) is ${ps(ru)}. Its profit is expected to stay the same for ever.</p><p>(a) What is the firm's EBIT (profit before interest and tax) if there are no taxes? (b) What is the EBIT if the corporate tax rate is ${ps(t)}? (Both in millions.)</p>`,
      how: `Use the same formula as for the value of a firm without debt: V<sub>U</sub> = EBIT × (1 − t) / R<sub>U</sub>. Here you know the value, and EBIT is the unknown, so turn the formula around. With no debt, the value of the firm equals the value of the shares, and the WACC equals R<sub>U</sub>.`,
      vars: `V<sub>U</sub> = ${n(E, 0)} million (the shares are the whole firm) · R<sub>U</sub> = WACC = ${ps(ru)} · t (tax rate) = 0 in (a) and ${ps(t)} in (b) · unknown: EBIT`,
      data: [['Equity value (m)', E], ['WACC', ps(ru)], ['Tax rate in (b)', ps(t)]],
      answers: [
        { label: 'EBIT without taxes (millions)', value: e0, kind: 'money', mistakes: [] },
        { label: `EBIT with ${ps(t)} tax (millions)`, value: e1, kind: 'money', mistakes: [{ value: e0 * (1 - t), msg: 'You multiplied by (1 − t), which makes EBIT smaller. With taxes the owners keep only (1 − t) of EBIT, so EBIT must be bigger to give the same value. Divide by (1 − t).' }, { value: e0, msg: 'That is the answer without taxes. With taxes the owners get EBIT × (1 − t), so EBIT = V × R / (1 − t).' }] }],
      steps: [{ t: `Without taxes the owners get the whole EBIT, and value = EBIT / R. Turn it around: EBIT = V × R = ${n(E, 0)} × ${ru}`, v: n(e0) }, { t: `With taxes the owners must still get ${n(e0)} after tax. So EBIT × (1 − ${t}) = ${n(e0)}, which gives EBIT = ${n(e0)} / ${+(1 - t).toFixed(2)}`, v: n(e1) }],
    };
  },
};

const taxShield = {
  id: 'tax-shield', title: 'The interest tax shield', ch: 'Ch 15',
  gen(r) {
    const D = r.step(20, 400, 10), rd = r.step(0.03, 0.08, 0.005), t = r.pick(TAX), ebit = Math.round(D * r.step(0.2, 0.5, 0.05)), f = firm(r);
    const niU = ebit * (1 - t), niL = (ebit - rd * D) * (1 - t), toAllU = niU, toAllL = niL + rd * D;
    return {
      text: `<p>${f} earns an EBIT (profit before interest and tax) of ${n(ebit, 0)} million a year. It pays ${ps(t)} corporate tax. It has a debt of ${n(D, 0)} million that it will keep for ever, at ${ps(rd)} interest.</p>
<p>(a) How much tax does the debt save each year? (b) What are all the future tax savings worth today? (c) How much cash goes to shareholders and lenders together each year? (All in millions.)</p>`,
      how: `Interest is taken off the profit before tax is calculated. So every krone of interest saves t kroner of tax. The saving each year is t × interest. This is called the tax shield. The debt stays for ever, so the saving comes every year for ever (a perpetuity). Its value today is the yearly saving divided by the interest rate: (t × R<sub>D</sub> × D) / R<sub>D</sub> = t × D.`,
      vars: `D (debt) = ${n(D, 0)} · R<sub>D</sub> (interest rate) = ${ps(rd)}, so interest = ${n(rd * D)} · t (tax rate) = ${ps(t)} · EBIT = ${n(ebit, 0)} (you only need it for part c)`,
      data: [['EBIT (m)', ebit], ['Tax rate', ps(t)], ['Debt (m)', D], ['Interest rate', ps(rd)]],
      answers: [
        { label: 'Yearly tax saving (millions)', value: t * rd * D, kind: 'money', mistakes: [{ value: rd * D, msg: 'That is the interest the firm pays. The tax saved is only a part of it: tax rate × interest.' }, { value: rd * D * (1 - t), msg: 'That is what the interest costs the firm after the tax saving. The saving itself is t × interest.' }] },
        { label: 'PV of the tax shield (millions)', value: t * D, kind: 'money', mistakes: [{ value: t * rd * D, msg: 'That is the saving for one year. The saving comes every year for ever. Divide it by the interest rate, which gives t × D.' }] },
        { label: 'Cash to shareholders + lenders (millions)', value: toAllL, kind: 'money', mistakes: [{ value: niL, msg: 'That is only what the shareholders get (net income). The lenders also get cash: add the interest.' }, { value: toAllU, msg: 'That is the cash if the firm had no debt. With debt the firm pays less tax, so the investors get more. Add the yearly tax saving.' }] },
      ],
      steps: [
        { t: `First find the interest: ${ps(rd)} × ${n(D, 0)} = ${n(rd * D)}. The firm does not pay tax on this amount, so the tax saved is ${t} × ${n(rd * D)}`, v: n(t * rd * D) },
        { t: `The saving comes every year for ever. Its value today (present value, PV) is the saving divided by the interest rate: ${n(t * rd * D)} / ${rd}. This is the same as t × D = ${t} × ${n(D, 0)}`, v: n(t * D) },
        { t: `Shareholders get the net income: (${n(ebit, 0)} − ${n(rd * D)}) × (1 − ${t}) = ${n(niL)}. Lenders get the interest of ${n(rd * D)}. Add the two`, v: n(toAllL) },
        { t: `Without debt the investors would only get ${n(toAllU)}. The difference is the yearly tax saving of ${n(t * rd * D)}.` },
      ],
    };
  },
};

const mm2Tax = {
  id: 'mm2-tax', title: 'M&M II with taxes: unlever, then relever', ch: 'Ch 15',
  gen(r) {
    const ru0 = r.step(0.1, 0.17, 0.005), rd = +(ru0 - r.step(0.03, 0.07, 0.005)).toFixed(4), t = r.pick(TAX), de = r.pick([0.5, 0.75, 1, 1.5]), de2 = r.pick([0.25, 2, 2.5].filter((x) => x !== de)), f = firm(r);
    const reT = ru0 + (ru0 - rd) * de * (1 - t), wacc = +(reT / (1 + de) + rd * (1 - t) * de / (1 + de)).toFixed(4);
    const re = (wacc - de / (1 + de) * rd * (1 - t)) * (1 + de), ru = (re + rd * de * (1 - t)) / (1 + de * (1 - t)), re2 = ru + (ru - rd) * de2 * (1 - t);
    return {
      text: `<p>${f} has a debt–equity ratio of ${de}. Its WACC (the average cost of its financing) is ${ps(wacc)}. Its cost of debt before tax is ${ps(rd)}. The corporate tax rate is ${ps(t)}.</p>
<p>(a) What is the cost of equity (the return shareholders require)? (b) What would the cost of equity be if the firm had no debt? (c) What would the cost of equity be with a debt–equity ratio of ${de2}?</p>`,
      how: `You need three formulas, one after the other. (a) Take the WACC formula and solve it for R<sub>E</sub>, the only unknown. (b) Take M&amp;M II with taxes, R<sub>E</sub> = R<sub>U</sub> + (R<sub>U</sub> − R<sub>D</sub>)(D/E)(1 − t), and solve it for R<sub>U</sub>, the cost of equity with no debt. (c) Use the same formula the normal way with the new D/E. To change the amount of debt you must always go through R<sub>U</sub> first.`,
      vars: `D/E = ${de}, so equity is E/V = ${s(1 / (1 + de), 4)} of the firm and debt is D/V = ${s(de / (1 + de), 4)} · WACC = ${ps(wacc)} · R<sub>D</sub> = ${ps(rd)} (before tax) · t (tax rate) = ${ps(t)} · the cost of equity "with no debt" is R<sub>U</sub>`,
      data: [['Debt-equity ratio', de], ['WACC', ps(wacc)], ['Pre-tax cost of debt', ps(rd)], ['Tax rate', ps(t)], ['New debt-equity ratio', de2]],
      answers: [
        { label: 'Cost of equity now', value: re, kind: 'pct', mistakes: [{ value: (wacc - de / (1 + de) * rd) * (1 + de), msg: 'You used the cost of debt before tax. Interest saves tax, so the WACC uses the cost of debt after tax: R<sub>D</sub> × (1 − t).' }] },
        { label: 'Cost of equity with no debt (Ru)', value: ru, kind: 'pct', mistakes: [{ value: wacc, msg: 'That is the WACC. With taxes the WACC is lower than R<sub>U</sub>, because debt saves tax. Solve the M&M II formula for R<sub>U</sub> instead.' }, { value: (re + rd * de) / (1 + de), msg: 'You left out the tax factor (1 − t). The formula is R<sub>U</sub> = (R<sub>E</sub> + R<sub>D</sub> × (D/E) × (1 − t)) / (1 + (D/E) × (1 − t)).' }] },
        { label: `Cost of equity at D/E = ${de2}`, value: re2, kind: 'pct', mistakes: [{ value: ru + (ru - rd) * de2, msg: 'You left out the tax factor. With taxes the formula ends with × (1 − t).' }] },
      ],
      steps: [
        { t: `Start from WACC = E/V × R<sub>E</sub> + D/V × R<sub>D</sub> × (1 − t). You know everything except R<sub>E</sub>, so solve for it: R<sub>E</sub> = (${ps(wacc)} − ${s(de / (1 + de), 4)} × ${ps(rd)} × ${+(1 - t).toFixed(2)}) / ${s(1 / (1 + de), 4)}`, v: p(re) },
        { t: `Now take the debt out. M&amp;M II says R<sub>E</sub> = R<sub>U</sub> + (R<sub>U</sub> − R<sub>D</sub>) × ${de} × ${+(1 - t).toFixed(2)}. Solve it for R<sub>U</sub>: R<sub>U</sub> = (R<sub>E</sub> + R<sub>D</sub> × ${s(de * (1 - t), 4)}) / (1 + ${s(de * (1 - t), 4)})`, v: p(ru) },
        { t: `Now put the new debt in. Use the same formula with D/E = ${de2}: R<sub>E</sub> = ${p(ru)} + (${p(ru)} − ${ps(rd)}) × ${de2} × ${+(1 - t).toFixed(2)}`, v: p(re2) },
      ],
    };
  },
};

const recap2 = {
  id: 'recapitalisation', title: 'Borrowing to buy back shares (M&M with taxes)', ch: 'Ch 15 · exam classic',
  gen(r) {
    const ebit = r.step(5, 80, 1), t = r.pick(TAX), ru = r.step(0.08, 0.2, 0.01), rd = +(ru - r.step(0.03, 0.07, 0.01)).toFixed(2), f = firm(r);
    const vu = ebit * (1 - t) / ru, D = Math.round(vu * r.step(0.15, 0.5, 0.05) / 5) * 5 || 5, vl = vu + t * D, E = vl - D;
    const re = ru + (ru - rd) * (D / E) * (1 - t), wacc = E / vl * re + D / vl * rd * (1 - t);
    return {
      text: `<p>${f} has never had any debt. It expects an EBIT (profit before interest and tax) of ${n(ebit, 0)} million a year, for ever. The corporate tax rate is ${ps(t)}. Today its shareholders require a return of ${ps(ru)}. The CEO now plans to borrow ${n(D, 0)} million at ${ps(rd)} interest, keep this debt for ever, and use the money to buy back shares. Assume Modigliani–Miller with corporate taxes.</p>
<p>What is the firm worth before the change and after it? What is the equity worth afterwards? What are the new cost of equity and the new WACC? (Values in millions.)</p>`,
      how: `This is the standard Modigliani–Miller problem with taxes. Go through five steps in this order. (1) Value with no debt: the profit after tax every year for ever, divided by the required return. (2) Add the tax shield t × D, which is what the tax savings from the debt are worth. (3) Equity = firm value − debt. (4) M&amp;M II gives the new cost of equity. It is higher, because debt makes the shares riskier. (5) The WACC, using the new values of equity and debt as weights.`,
      vars: `EBIT = ${n(ebit, 0)} · t (tax rate) = ${ps(t)} · R<sub>U</sub> = ${ps(ru)} (what shareholders require <b>now</b>, while there is no debt) · D (new debt) = ${n(D, 0)} · R<sub>D</sub> (interest rate) = ${ps(rd)} · in D/E you must use the <b>new</b> equity value`,
      data: [['EBIT (m)', ebit], ['Tax rate', ps(t)], ['Required return with no debt', ps(ru)], ['New debt (m)', D], ['Interest rate on debt', ps(rd)]],
      answers: [
        { label: 'Value with no debt, Vu', value: vu, kind: 'money', mistakes: [{ value: ebit / ru, msg: 'You divided the profit before tax. The owners only get the profit after tax. Use EBIT × (1 − t) / R<sub>U</sub>.' }] },
        { label: 'Value after borrowing, VL', value: vl, kind: 'money', mistakes: [{ value: vu + D, msg: 'You added the whole debt. The borrowed money is paid out to shareholders, so it does not stay in the firm. The firm only gains the tax saving: V<sub>L</sub> = V<sub>U</sub> + t × D.' }, { value: vu, msg: 'That is the value with no debt. With corporate taxes, debt saves tax and that adds value. Add t × D.' }] },
        { label: 'Equity after the buy-back', value: E, kind: 'money', mistakes: [{ value: vu - D, msg: 'You subtracted the debt from the old firm value. The firm is now worth V<sub>L</sub>, which includes the tax saving. Equity = V<sub>L</sub> − D.' }] },
        { label: 'New cost of equity', value: re, kind: 'pct', mistakes: [
          { value: ru + (ru - rd) * (D / E), msg: 'You left out the tax factor. With taxes the M&M II formula ends with × (1 − t).' },
          { value: ru + (ru - rd) * (D / vl) * (1 - t), msg: 'You divided the debt by the whole firm value (D/V). The formula needs debt divided by equity (D/E).' },
          { value: ru + (ru - rd) * (D / (vu - D)) * (1 - t), msg: 'You used the wrong equity value in D/E. Use the new equity, which is V<sub>L</sub> − D.' }] },
        { label: 'New WACC', value: wacc, kind: 'pct', mistakes: [{ value: E / vl * re + D / vl * rd, msg: 'You used the cost of debt before tax. Interest saves tax, so multiply the cost of debt by (1 − t).' }, { value: ru, msg: 'That is the old cost of capital. With taxes the WACC falls when the firm adds debt, because debt saves tax.' }] },
      ],
      steps: [
        { t: `Start with the firm as it is today, with no debt. The owners get the profit after tax every year for ever, so divide it by their required return: V<sub>U</sub> = ${n(ebit, 0)} × (1 − ${t}) / ${ru}`, v: n(vu) },
        { t: `The new debt saves tax every year. All those savings are worth t × D today. Add this to the value: V<sub>L</sub> = V<sub>U</sub> + t × D = ${n(vu)} + ${t} × ${n(D, 0)}`, v: n(vl) },
        { t: `The firm is owned by lenders and shareholders together. Take the lenders' part away to get the equity: E = ${n(vl)} − ${n(D, 0)}`, v: n(E) },
        { t: `Debt makes the shares riskier, so shareholders now require more. Use M&amp;M II with taxes: R<sub>E</sub> = ${ps(ru)} + (${ps(ru)} − ${ps(rd)}) × (${n(D, 0)} / ${n(E)}) × (1 − ${t})`, v: p(re) },
        { t: `The WACC is the average cost of equity and debt, weighted by their shares of the firm value. Debt costs less after tax: WACC = ${s(E / vl, 4)} × ${p(re)} + ${s(D / vl, 4)} × ${ps(rd)} × (1 − ${t})`, v: p(wacc) },
        { t: `Check your work: EBIT × (1 − t) / WACC = ${n(ebit * (1 - t))} / ${s(wacc, 4)} = ${n(ebit * (1 - t) / wacc)}. This equals V<sub>L</sub>, so the numbers fit together.` },
      ],
    };
  },
};

const taxVsNoTax = {
  id: 'tax-vs-no-tax', title: 'Debt-for-equity swap: no taxes vs taxes', ch: 'Ch 15 · exam classic',
  gen(r) {
    const V = r.step(50, 500, 10), ru = r.step(0.08, 0.15, 0.01), D = Math.round(V * r.step(0.2, 0.6, 0.1) / 5) * 5, rd = +(ru - r.step(0.03, 0.06, 0.01)).toFixed(2), t = r.pick(TAX), f = firm(r);
    const re0 = ru + (ru - rd) * D / (V - D), vl = V + t * D, E = vl - D, re1 = ru + (ru - rd) * (D / E) * (1 - t);
    return {
      text: `<p>${f} is financed only with equity (it has no debt). The firm is worth ${n(V, 0)} million and its cost of equity is ${ps(ru)}. It thinks about borrowing ${n(D, 0)} million at ${ps(rd)} interest and using the money to buy back shares.</p>
<p>(a) In a world with <b>no taxes</b>: after the buy-back, what is the firm worth, what is the equity worth, and what is the cost of equity? (b) With a corporate tax rate of <b>${ps(t)}</b>: what is the firm worth, what is the equity worth, and what is the cost of equity? (Values in millions.)</p>`,
      how: `You look at the same deal in two worlds. Without taxes, the firm value cannot change. The firm is worth the same, and the equity shrinks by exactly the amount of the debt. With taxes, debt saves tax, so the firm gains the tax shield t × D. In both worlds the shares become riskier, so the cost of equity rises (M&amp;M II). With taxes the formula has an extra (1 − t).`,
      vars: `V<sub>U</sub> = ${n(V, 0)} (the value today, with no debt) · R<sub>U</sub> = ${ps(ru)} (the cost of equity today, with no debt) · D (new debt) = ${n(D, 0)} · R<sub>D</sub> (interest rate) = ${ps(rd)} · t (tax rate) = 0 in (a), then ${ps(t)} in (b)`,
      data: [['Firm value, all equity (m)', V], ['Cost of equity today', ps(ru)], ['New debt (m)', D], ['Cost of debt', ps(rd)], ['Tax rate in (b)', ps(t)]],
      answers: [
        { label: '(a) Firm value, no taxes', value: V, kind: 'money', mistakes: [{ value: V + D, msg: 'You added the debt to the value. The borrowed money does not stay in the firm. It is paid to shareholders for their shares. Without taxes the firm value does not change.' }] },
        { label: '(a) Equity value', value: V - D, kind: 'money', mistakes: [] },
        { label: '(a) Cost of equity', value: re0, kind: 'pct', mistakes: [{ value: ru, msg: 'That is the old cost of equity. With debt the shares are riskier, so shareholders require more: R<sub>E</sub> = R<sub>U</sub> + (R<sub>U</sub> − R<sub>D</sub>) × D/E.' }, { value: ru + (ru - rd) * D / V, msg: 'You divided the debt by the firm value (D/V). The formula needs debt divided by the new equity (D/E).' }] },
        { label: '(b) Firm value with taxes', value: vl, kind: 'money', mistakes: [{ value: V, msg: 'That is the value without taxes. With taxes, debt saves tax and that adds value. Add the tax shield t × D.' }, { value: V + D, msg: 'You added the whole debt. Only the tax saving adds value. Add t × D, not D.' }] },
        { label: '(b) Equity value', value: E, kind: 'money', mistakes: [{ value: V - D, msg: 'You used the old firm value. With taxes the firm is worth V<sub>L</sub>, which includes the tax saving. Equity = V<sub>L</sub> − D.' }] },
        { label: '(b) Cost of equity', value: re1, kind: 'pct', mistakes: [{ value: ru + (ru - rd) * (D / E), msg: 'You left out the tax factor. With taxes the formula ends with × (1 − t).' }, { value: re0, msg: 'That is the answer without taxes. With taxes, use the new equity value in D/E and multiply by (1 − t).' }] },
      ],
      steps: [
        { t: `(a) Without taxes the firm value stays the same (M&amp;M I): V = ${n(V, 0)}. The debt replaces part of the equity, so E = ${n(V, 0)} − ${n(D, 0)} = ${n(V - D, 0)}` },
        { t: `(a) The shares are now riskier, so use M&amp;M II: R<sub>E</sub> = ${ps(ru)} + (${ps(ru)} − ${ps(rd)}) × ${n(D, 0)}/${n(V - D, 0)}`, v: p(re0) },
        { t: `(b) With taxes, debt saves tax. The savings are worth t × D, so add them: V<sub>L</sub> = ${n(V, 0)} + ${t} × ${n(D, 0)}`, v: n(vl) },
        { t: `(b) Take the debt away from the new firm value to get the equity: E = ${n(vl)} − ${n(D, 0)}`, v: n(E) },
        { t: `(b) Use M&amp;M II with taxes, with the new equity value and the extra (1 − t): R<sub>E</sub> = ${ps(ru)} + (${ps(ru)} − ${ps(rd)}) × (${n(D, 0)}/${n(E)}) × (1 − ${t})`, v: p(re1) },
        { t: `What you learn: without taxes, financing only changes who gets which part of the firm. With taxes, debt makes the whole firm worth more, by the tax shield of ${n(t * D)} million.` },
      ],
    };
  },
};

const betaRelever = {
  id: 'beta', title: 'Unlever and relever beta, then WACC', ch: 'Ch 15 + 13',
  gen(r) {
    const be = r.step(0.9, 2, 0.05), de = r.pick([0.2, 0.25, 0.4, 0.5, 0.6]), de2 = r.pick([0.8, 1, 1.25, 1.5]), t = r.pick(TAX), rf = r.step(0.01, 0.04, 0.005), mrp = r.step(0.04, 0.07, 0.005), rd = +(rf + r.step(0.01, 0.03, 0.005)).toFixed(4), f = firm(r);
    const bu = be / (1 + (1 - t) * de), b2 = bu * (1 + (1 - t) * de2), re = rf + b2 * mrp, wacc = re / (1 + de2) + rd * (1 - t) * de2 / (1 + de2);
    return {
      text: `<p>The shares of ${f} have a beta of ${be}. Beta shows how much a share moves with the market. This beta was measured while the firm had a debt–equity ratio of ${de}. The managers now want a debt–equity ratio of ${de2}. The tax rate is ${ps(t)}, the risk-free rate is ${ps(rf)}, the market risk premium is ${ps(mrp)}, and the firm borrows at ${ps(rd)}.</p>
<p>What is the firm's beta with no debt (the asset beta)? What is the equity beta at the new debt level? What are the new cost of equity and the new WACC?</p>`,
      how: `A measured share beta includes the extra risk from the debt the firm had <b>at that time</b>. To move to a new debt level, do it in four steps. First take the old debt out of the beta (unlever). Then put the new debt in (relever). Then use the CAPM, R<sub>E</sub> = R<sub>f</sub> + β × market risk premium, to get the cost of equity. Last, use the WACC formula with the new weights.`,
      vars: `β<sub>E</sub> = ${be}, measured at the old D/E = ${de} · new D/E = ${de2} · t (tax rate) = ${ps(t)} · R<sub>f</sub> (risk-free rate) = ${ps(rf)} · market risk premium = ${ps(mrp)} (the extra return of the market over the risk-free rate) · R<sub>D</sub> = ${ps(rd)} before tax`,
      data: [['Equity beta', be], ['Old debt-equity ratio', de], ['New debt-equity ratio', de2], ['Tax rate', ps(t)], ['Risk-free rate', ps(rf)], ['Market risk premium', ps(mrp)], ['Borrowing rate', ps(rd)]],
      answers: [
        { label: 'Unlevered (asset) beta', value: bu, kind: 'num', mistakes: [{ value: be / (1 + de), msg: 'You left out the tax factor. The formula is β<sub>U</sub> = β<sub>E</sub> / (1 + (1 − t) × D/E).' }, { value: be / (1 + (1 - t) * de2), msg: 'You used the new debt–equity ratio. The beta was measured with the <b>old</b> ratio, so take the debt out with the old one.' }] },
        { label: 'Equity beta at the new D/E', value: b2, kind: 'num', mistakes: [{ value: be * (1 + (1 - t) * de2), msg: 'You started from the old share beta, which still includes the old debt. Start from the beta with no debt (β<sub>U</sub>) and put the new debt in.' }] },
        { label: 'New cost of equity', value: re, kind: 'pct', mistakes: [{ value: rf + be * mrp, msg: 'You used the old beta in the CAPM. The debt level has changed, so use the new beta you just found.' }] },
        { label: 'New WACC', value: wacc, kind: 'pct', mistakes: [{ value: re / (1 + de2) + rd * de2 / (1 + de2), msg: 'You used the cost of debt before tax. Interest saves tax, so multiply the cost of debt by (1 − t).' }] },
      ],
      steps: [
        { t: `First take the old debt out of the beta, using the old D/E: β<sub>U</sub> = ${be} / (1 + (1 − ${t}) × ${de})`, v: s(bu, 4) },
        { t: `Then put the new debt in, using the new D/E: new β<sub>E</sub> = ${s(bu, 4)} × (1 + (1 − ${t}) × ${de2})`, v: s(b2, 4) },
        { t: `Use the CAPM with the new beta to get what shareholders require: R<sub>E</sub> = ${ps(rf)} + ${s(b2, 4)} × ${ps(mrp)}`, v: p(re) },
        { t: `Turn D/E = ${de2} into weights: equity is E/V = ${s(1 / (1 + de2), 4)} of the firm and debt is D/V = ${s(de2 / (1 + de2), 4)}. Then take the weighted average, with debt after tax: WACC = ${s(1 / (1 + de2), 4)} × ${p(re)} + ${s(de2 / (1 + de2), 4)} × ${ps(rd)} × (1 − ${t})`, v: p(wacc) },
      ],
    };
  },
};

export default {
  id: 'l7', n: 7, title: 'Leverage and Modigliani–Miller', chapters: 'Ch 15 · List 7',
  recap,
  exercises: [breakEven, homemade, mm2NoTax, unleveredEbit, taxShield, recap2, taxVsNoTax, mm2Tax, betaRelever].map((e) => withHints(e, REFS)),
};
