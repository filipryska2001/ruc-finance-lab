// Lecture 7: financial leverage and Modigliani–Miller (Ch 15).
import { n, s, p, ps } from '../core.js';
import { firm, firms2, person, withHints } from './h.js';

const recap = `
<h3>Leverage and shareholders</h3>
<div class="formulas">
  <div><b>EPS</b> = (EBIT − interest) × (1 − t) / number of shares. Leverage makes EPS and ROE swing more: better in good years, worse in bad ones.</div>
  <div><b>Break-even EBIT</b>: the EBIT where two capital structures give the same EPS. Set EBIT/N<sub>1</sub> = (EBIT − interest)/N<sub>2</sub>. Without taxes this is where the return on assets equals the interest rate.</div>
  <div><b>Homemade leverage</b>: an investor can copy a levered firm by borrowing personally and buying the unlevered firm (same debt–equity ratio as the firm), or undo leverage by lending. So capital structure cannot matter without taxes.</div>
</div>
<h3>M&amp;M without taxes</h3>
<div class="formulas">
  <div><b>Proposition I</b>: V<sub>L</sub> = V<sub>U</sub>. The value of the firm does not depend on how it is financed.</div>
  <div><b>Proposition II</b>: R<sub>E</sub> = R<sub>A</sub> + (R<sub>A</sub> − R<sub>D</sub>) × D/E. The WACC stays equal to R<sub>A</sub> (also written R<sub>U</sub> or R<sub>0</sub>).</div>
</div>
<h3>M&amp;M with corporate taxes</h3>
<div class="formulas">
  <div><b>Unlevered value</b>: V<sub>U</sub> = EBIT × (1 − t) / R<sub>U</sub> (a perpetuity)</div>
  <div><b>Proposition I</b>: V<sub>L</sub> = V<sub>U</sub> + t × D. The extra t × D is the present value of the interest tax shield (yearly shield = t × R<sub>D</sub> × D).</div>
  <div>Equity after borrowing: E = V<sub>L</sub> − D</div>
  <div><b>Proposition II</b>: R<sub>E</sub> = R<sub>U</sub> + (R<sub>U</sub> − R<sub>D</sub>) × (D/E) × (1 − t)</div>
  <div><b>WACC</b> = (E/V) × R<sub>E</sub> + (D/V) × R<sub>D</sub> × (1 − t). It falls as debt rises. Check: V<sub>L</sub> = EBIT(1 − t)/WACC.</div>
  <div><b>Beta</b>: β<sub>E</sub> = β<sub>U</sub> × [1 + (1 − t) × D/E]. Unlever with the old D/E, relever with the new one.</div>
</div>
<p class="tip">R<sub>U</sub> is the cost of capital of the firm <i>with no debt</i>. If the text says "the firm is all-equity and its cost of equity is 12%", that 12% is R<sub>U</sub>. After borrowing, the cost of equity is a new, higher number.</p>
`;

const TAX = [0.2, 0.22, 0.25, 0.28, 0.3, 0.35];

const homemade = {
  id: 'homemade', title: 'Homemade leverage', ch: 'Ch 15',
  gen(r) {
    const V = r.step(200, 900, 50) * 1000, dfrac = r.pick([0.25, 0.4, 0.5, 0.6]), D = V * dfrac, E = V - D, rd = r.step(0.04, 0.1, 0.01);
    const ebit = Math.round(V * r.step(0.1, 0.16, 0.005) / 100) * 100, X = r.pick([10, 20, 30, 50]) * 1000, [fu, fl] = firms2(r), who = person(r);
    const cash = (ebit - rd * D) * X / E, ret = cash / X, borrow = X * D / E, reU = ebit / V;
    return {
      text: `<p>${fu} and ${fl} are identical in every way except financing. ${fu} has no debt and its shares are worth ${n(V, 0)} in total. ${fl} has shares worth ${n(E, 0)} and debt worth ${n(D, 0)} at an interest rate of ${ps(rd)}. Both expect an EBIT of ${n(ebit, 0)} every year, pay out all earnings as dividends, and there are no taxes.</p>
<p>${who} owns shares in ${fl} worth ${n(X, 0)}.</p>
<p>(a) What cash flow and what rate of return does ${who} get each year? (b) How much would ${who} have to borrow personally (at ${ps(rd)}) to get exactly the same cash flow by buying shares in ${fu} instead? (c) What is the cost of equity of ${fu}?</p>`,
      how: `This is homemade leverage: an investor can copy a levered firm by borrowing personally and buying the unlevered firm. To copy it exactly, the investor's own debt-to-equity must equal the firm's D/E. The shareholder's cash flow is their share of what is left after interest.`,
      vars: `EBIT = ${n(ebit, 0)} · interest of the levered firm = ${ps(rd)} × ${n(D, 0)} · the investor owns ${n(X, 0)} / ${n(E, 0)} of the levered firm's equity · the firm's D/E = ${n(D, 0)} / ${n(E, 0)} = ${s(D / E, 3)} · no taxes`,
      data: [['Value of unlevered firm', V], ['Equity of levered firm', E], ['Debt of levered firm', D], ['Interest rate', ps(rd)], ['EBIT', ebit], ['Investor\'s holding', X]],
      answers: [
        { label: 'Yearly cash flow to the investor', value: cash, kind: 'money', mistakes: [
          { value: ebit * X / E, msg: 'Interest is paid first. Shareholders share EBIT − interest.' },
          { value: (ebit - rd * D) * X / V, msg: 'The investor owns a share of the equity, not of the whole firm: divide by the equity value.' }] },
        { label: 'Rate of return', value: ret, kind: 'pct', mistakes: [{ value: reU, msg: 'That is the return on the unlevered firm. The levered shares earn (EBIT − interest) / equity.' }] },
        { label: 'Amount to borrow', value: borrow, kind: 'money', mistakes: [
          { value: X * D / V, msg: 'Use the firm\'s debt–equity ratio (D/E), not debt/value: borrowing = own money × D/E.' },
          { value: D, msg: 'That is the firm\'s debt. The investor copies the ratio, scaled to their own money.' }] },
        { label: `Cost of equity of ${fu}`, value: reU, kind: 'pct', mistakes: [{ value: ret, msg: 'That is the levered firm\'s cost of equity. The unlevered firm earns EBIT / value.' }] },
      ],
      steps: [
        { t: `Net income of ${fl} = ${n(ebit, 0)} − ${ps(rd)} × ${n(D, 0)} = ${n(ebit - rd * D, 0)}` },
        { t: `Investor's share = ${n(X, 0)} / ${n(E, 0)}; cash flow = ${n(ebit - rd * D, 0)} × ${s(X / E, 4)}`, v: n(cash) },
        { t: `Return = ${n(cash)} / ${n(X, 0)}`, v: p(ret) },
        { t: `Copy the firm's D/E of ${s(D / E, 3)}: borrow ${n(X, 0)} × ${s(D / E, 3)}`, v: n(borrow) },
        { t: `Check: buy ${n(X + borrow, 0)} of ${fu} → ${n((X + borrow) * reU)} of earnings, minus interest ${n(borrow * rd)} = ${n((X + borrow) * reU - borrow * rd)}. Same cash flow.` },
        { t: `Cost of equity of ${fu} = EBIT / V = ${n(ebit, 0)} / ${n(V, 0)}`, v: p(reU) },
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
      text: `<p>${f} has no debt and ${n(N, 0)} shares outstanding at ${n(P, 0)} each. Management considers borrowing ${n(D, 0)} at ${ps(rd)} and using the money to buy back shares at the current price. Ignore taxes. Next year's EBIT is expected to be ${n(ebit, 0)}.</p>
<p>What is the earnings per share (EPS) under the current plan and under the debt plan, and at what EBIT would the two plans give the same EPS?</p>`,
      how: `Compare earnings per share under two financing plans. With debt there is interest to pay but fewer shares to share the earnings. The break-even EBIT is where the two EPS formulas are equal: EBIT/N<sub>1</sub> = (EBIT − interest)/N<sub>2</sub>.`,
      vars: `N<sub>1</sub> = ${n(N, 0)} shares now · shares bought back = ${n(D, 0)} / ${n(P, 0)} = ${n(D / P, 0)}, so N<sub>2</sub> = ${n(N2, 0)} · interest = ${ps(rd)} × ${n(D, 0)} = ${n(rd * D, 0)} · EBIT = ${n(ebit, 0)} · t = 0`,
      data: [['Shares outstanding', N], ['Share price', P], ['New debt', D], ['Interest rate', ps(rd)], ['Expected EBIT', ebit]],
      answers: [
        { label: 'EPS with no debt', value: e1, kind: 'money', mistakes: [] },
        { label: 'EPS with the debt plan', value: e2, kind: 'money', mistakes: [
          { value: (ebit - rd * D) / N, msg: 'The buy-back reduces the number of shares: debt / share price shares disappear.' },
          { value: ebit / N2, msg: 'Subtract the interest on the new debt before dividing.' }] },
        { label: 'Break-even EBIT', value: be, kind: 'money', mistakes: [{ value: rd * D, msg: 'That is just the interest. Solve EBIT/N1 = (EBIT − interest)/N2 for EBIT.' }] },
      ],
      steps: [
        { t: `No debt: EPS = ${n(ebit, 0)} / ${n(N, 0)}`, v: n(e1, 4) },
        { t: `Debt plan: shares = ${n(N, 0)} − ${n(D, 0)}/${n(P, 0)} = ${n(N2, 0)}; EPS = (${n(ebit, 0)} − ${n(rd * D, 0)}) / ${n(N2, 0)}`, v: n(e2, 4) },
        { t: `Break-even: EBIT/${n(N, 0)} = (EBIT − ${n(rd * D, 0)})/${n(N2, 0)} → EBIT = ${n(rd * D, 0)} × ${n(N, 0)} / (${n(N, 0)} − ${n(N2, 0)})`, v: n(be) },
        { t: `Expected EBIT is ${ebit > be ? 'above' : 'below'} break-even, so leverage ${ebit > be ? 'raises' : 'lowers'} EPS. (Break-even is where the firm earns exactly the interest rate on its assets: ${n(be, 0)} / ${n(N * P, 0)} = ${ps(rd)}.)` },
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
      text: `<p>${f} operates in a world without taxes. Its WACC is ${ps(ra)} and it can borrow at ${ps(rd)}. The firm is financed with ${ps(wd)} debt and ${ps(1 - wd)} equity.</p>
<p>(a) What is the cost of equity? (b) What would the cost of equity be with ${ps(wd2)} debt? (c) What is the WACC in that case?</p>`,
      how: `No taxes → M&amp;M: the WACC never changes with leverage, and it equals R<sub>A</sub>. The cost of equity rises with debt according to Proposition II: R<sub>E</sub> = R<sub>A</sub> + (R<sub>A</sub> − R<sub>D</sub>) × D/E. Note that the formula needs D/E, while the text gives shares of total value.`,
      vars: `R<sub>A</sub> = the WACC = ${ps(ra)} · R<sub>D</sub> = ${ps(rd)} · D/E = ${ps(wd)} / ${ps(1 - wd)} = ${s(de, 4)} (then ${ps(wd2)} / ${ps(1 - wd2)} = ${s(de2, 4)}) · t = 0`,
      data: [['WACC', ps(ra)], ['Borrowing rate', ps(rd)], ['Debt share now', ps(wd)], ['Debt share later', ps(wd2)]],
      answers: [
        { label: 'Cost of equity now', value: re, kind: 'pct', mistakes: [{ value: ra + (ra - rd) * wd, msg: 'The formula uses D/E, not D/V. Convert: D/E = debt share / equity share.' }] },
        { label: `Cost of equity with ${ps(wd2)} debt`, value: re2, kind: 'pct', mistakes: [{ value: ra + (ra - rd) * wd2, msg: 'Use D/E, not D/V.' }] },
        { label: 'WACC with more debt', value: ra, kind: 'pct', mistakes: [] },
      ],
      steps: [
        { t: `D/E = ${wd} / ${+(1 - wd).toFixed(2)} = ${s(de, 4)}; R<sub>E</sub> = ${ps(ra)} + (${ps(ra)} − ${ps(rd)}) × ${s(de, 4)}`, v: p(re) },
        { t: `D/E = ${wd2} / ${+(1 - wd2).toFixed(2)} = ${s(de2, 4)}; R<sub>E</sub> = ${ps(ra)} + (${ps(ra)} − ${ps(rd)}) × ${s(de2, 4)}`, v: p(re2) },
        { t: `WACC = ${+(1 - wd2).toFixed(2)} × ${p(re2)} + ${wd2} × ${ps(rd)}. Without taxes it never changes.`, v: p(ra) },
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
        text: `<p>${f} has no debt. It expects an EBIT of ${s(ebit, 1)} million every year for ever, pays ${ps(t)} in corporate tax, and its shareholders require ${ps(ru)}.</p><p>What is the yearly net income, and what is the firm worth (in millions)?</p>`,
        how: `An all-equity firm with a constant EBIT forever is a perpetuity. What the owners receive each year is EBIT after tax, and they discount it at their required return: V<sub>U</sub> = EBIT × (1 − t) / R<sub>U</sub>.`,
        vars: `EBIT = ${s(ebit, 1)} million · t = ${ps(t)} · R<sub>U</sub> = ${ps(ru)} (required return with no debt) · no interest, because there is no debt`,
        data: [['EBIT (m)', ebit], ['Tax rate', ps(t)], ['Required return of shareholders', ps(ru)]],
        answers: [
          { label: 'Net income (millions)', value: ebit * (1 - t), kind: 'money', mistakes: [{ value: ebit * t, msg: 'That is the tax. Net income = EBIT × (1 − t).' }] },
          { label: 'Firm value (millions)', value: vu, kind: 'money', mistakes: [{ value: ebit / ru, msg: 'Taxes come out first: use EBIT × (1 − t).' }] }],
        steps: [{ t: `Net income = ${s(ebit, 1)} × (1 − ${t})`, v: n(ebit * (1 - t)) }, { t: `V<sub>U</sub> = ${n(ebit * (1 - t))} / ${ru}`, v: n(vu) }],
      };
    }
    const E = r.step(10, 90, 5), e0 = E * ru, e1 = E * ru / (1 - t);
    return {
      text: `<p>${f} has no debt. Its shares are worth ${n(E, 0)} million in total and its WACC is ${ps(ru)}. Earnings are expected to stay the same for ever.</p><p>(a) What is the firm's EBIT if there are no taxes? (b) What is the EBIT if the corporate tax rate is ${ps(t)}? (Both in millions.)</p>`,
      how: `The same perpetuity formula as for firm value, V<sub>U</sub> = EBIT × (1 − t) / R<sub>U</sub>, but here the value is known and EBIT is the unknown. With no debt, firm value = equity value and WACC = R<sub>U</sub>.`,
      vars: `V<sub>U</sub> = ${n(E, 0)} million (equity = whole firm) · R<sub>U</sub> = WACC = ${ps(ru)} · t = 0 in (a), ${ps(t)} in (b) · unknown: EBIT`,
      data: [['Equity value (m)', E], ['WACC', ps(ru)], ['Tax rate in (b)', ps(t)]],
      answers: [
        { label: 'EBIT without taxes (millions)', value: e0, kind: 'money', mistakes: [] },
        { label: `EBIT with ${ps(t)} tax (millions)`, value: e1, kind: 'money', mistakes: [{ value: e0 * (1 - t), msg: 'EBIT must be larger with taxes, because the owners only keep (1 − t) of it. Divide by (1 − t).' }, { value: e0, msg: 'With taxes the owners get EBIT × (1 − t), so EBIT = V × R / (1 − t).' }] }],
      steps: [{ t: `No taxes: EBIT = V × R = ${n(E, 0)} × ${ru}`, v: n(e0) }, { t: `With taxes: EBIT × (1 − ${t}) = ${n(e0)} → EBIT = ${n(e0)} / ${+(1 - t).toFixed(2)}`, v: n(e1) }],
    };
  },
};

const taxShield = {
  id: 'tax-shield', title: 'The interest tax shield', ch: 'Ch 15',
  gen(r) {
    const D = r.step(20, 400, 10), rd = r.step(0.03, 0.08, 0.005), t = r.pick(TAX), ebit = Math.round(D * r.step(0.2, 0.5, 0.05)), f = firm(r);
    const niU = ebit * (1 - t), niL = (ebit - rd * D) * (1 - t), toAllU = niU, toAllL = niL + rd * D;
    return {
      text: `<p>${f} earns an EBIT of ${n(ebit, 0)} million a year and pays ${ps(t)} corporate tax. It has permanent debt of ${n(D, 0)} million at ${ps(rd)} interest.</p>
<p>(a) How much tax does the debt save each year? (b) What is the present value of all future tax savings? (c) How much cash goes to shareholders and lenders together each year? (All in millions.)</p>`,
      how: `Interest is deducted before tax, so each krone of interest saves t kroner of tax. Yearly saving = t × interest. Permanent debt makes this a perpetuity, discounted at the debt's own rate: (t × R<sub>D</sub> × D) / R<sub>D</sub> = t × D.`,
      vars: `D = ${n(D, 0)} · R<sub>D</sub> = ${ps(rd)} → interest = ${n(rd * D)} · t = ${ps(t)} · EBIT = ${n(ebit, 0)} (only needed for part c)`,
      data: [['EBIT (m)', ebit], ['Tax rate', ps(t)], ['Debt (m)', D], ['Interest rate', ps(rd)]],
      answers: [
        { label: 'Yearly tax saving (millions)', value: t * rd * D, kind: 'money', mistakes: [{ value: rd * D, msg: 'That is the interest. The saving is the tax rate × interest.' }, { value: rd * D * (1 - t), msg: 'That is the after-tax cost of the interest. The saving is t × interest.' }] },
        { label: 'PV of the tax shield (millions)', value: t * D, kind: 'money', mistakes: [{ value: t * rd * D, msg: 'That is one year. As a perpetuity discounted at the interest rate it is t × D.' }] },
        { label: 'Cash to shareholders + lenders (millions)', value: toAllL, kind: 'money', mistakes: [{ value: niL, msg: 'That is only the shareholders\' part. Add the interest paid to lenders.' }, { value: toAllU, msg: 'That is the amount without debt. With debt, add the tax saving.' }] },
      ],
      steps: [
        { t: `Interest = ${ps(rd)} × ${n(D, 0)} = ${n(rd * D)}; tax saving = ${t} × ${n(rd * D)}`, v: n(t * rd * D) },
        { t: `PV = ${n(t * rd * D)} / ${rd} = t × D = ${t} × ${n(D, 0)}`, v: n(t * D) },
        { t: `Net income = (${n(ebit, 0)} − ${n(rd * D)}) × (1 − ${t}) = ${n(niL)}; plus interest ${n(rd * D)}`, v: n(toAllL) },
        { t: `Without debt the investors would get only ${n(toAllU)}. The difference is the yearly tax saving of ${n(t * rd * D)}.` },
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
      text: `<p>${f} has a debt–equity ratio of ${de}, a WACC of ${ps(wacc)} and a pre-tax cost of debt of ${ps(rd)}. The corporate tax rate is ${ps(t)}.</p>
<p>(a) What is the cost of equity? (b) What would the cost of equity be if the firm had no debt? (c) What would the cost of equity be at a debt–equity ratio of ${de2}?</p>`,
      how: `A chain of three formulas. (a) The WACC formula with R<sub>E</sub> as the only unknown. (b) M&amp;M II with taxes, R<sub>E</sub> = R<sub>U</sub> + (R<sub>U</sub> − R<sub>D</sub>)(D/E)(1 − t), solved for R<sub>U</sub>. (c) The same formula forwards with the new D/E. You always have to go through R<sub>U</sub> to change the leverage.`,
      vars: `D/E = ${de} → E/V = ${s(1 / (1 + de), 4)}, D/V = ${s(de / (1 + de), 4)} · WACC = ${ps(wacc)} · R<sub>D</sub> = ${ps(rd)} (before tax) · t = ${ps(t)} · "no debt" cost of equity = R<sub>U</sub>`,
      data: [['Debt-equity ratio', de], ['WACC', ps(wacc)], ['Pre-tax cost of debt', ps(rd)], ['Tax rate', ps(t)], ['New debt-equity ratio', de2]],
      answers: [
        { label: 'Cost of equity now', value: re, kind: 'pct', mistakes: [{ value: (wacc - de / (1 + de) * rd) * (1 + de), msg: 'The debt cost in the WACC is after tax: R<sub>D</sub> × (1 − t).' }] },
        { label: 'Cost of equity with no debt (Ru)', value: ru, kind: 'pct', mistakes: [{ value: wacc, msg: 'With taxes the WACC is below R<sub>U</sub>. Solve M&M II for R<sub>U</sub>.' }, { value: (re + rd * de) / (1 + de), msg: 'Include the (1 − t) factor: R<sub>U</sub> = (R<sub>E</sub> + R<sub>D</sub>·(D/E)(1 − t)) / (1 + (D/E)(1 − t)).' }] },
        { label: `Cost of equity at D/E = ${de2}`, value: re2, kind: 'pct', mistakes: [{ value: ru + (ru - rd) * de2, msg: 'With taxes the formula has a (1 − t) factor.' }] },
      ],
      steps: [
        { t: `WACC = E/V × R<sub>E</sub> + D/V × R<sub>D</sub>(1 − t) → R<sub>E</sub> = (${ps(wacc)} − ${s(de / (1 + de), 4)} × ${ps(rd)} × ${+(1 - t).toFixed(2)}) / ${s(1 / (1 + de), 4)}`, v: p(re) },
        { t: `R<sub>E</sub> = R<sub>U</sub> + (R<sub>U</sub> − R<sub>D</sub>) × ${de} × ${+(1 - t).toFixed(2)} → R<sub>U</sub> = (R<sub>E</sub> + R<sub>D</sub> × ${s(de * (1 - t), 4)}) / (1 + ${s(de * (1 - t), 4)})`, v: p(ru) },
        { t: `New R<sub>E</sub> = ${p(ru)} + (${p(ru)} − ${ps(rd)}) × ${de2} × ${+(1 - t).toFixed(2)}`, v: p(re2) },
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
      text: `<p>${f} has never used debt. It expects an EBIT of ${n(ebit, 0)} million a year for ever, the corporate tax rate is ${ps(t)}, and its shareholders currently require ${ps(ru)}. The CEO now plans to issue ${n(D, 0)} million of permanent debt at ${ps(rd)} and use the money to buy back shares. Assume Modigliani–Miller with corporate taxes.</p>
<p>What is the value of the firm before and after the change, the value of the equity afterwards, the new cost of equity and the new WACC? (Values in millions.)</p>`,
      how: `The standard M&amp;M-with-taxes chain: (1) value with no debt = after-tax EBIT as a perpetuity, (2) add the tax shield t × D, (3) equity = firm value − debt, (4) M&amp;M II gives the new, higher cost of equity, (5) the WACC with the new market weights.`,
      vars: `EBIT = ${n(ebit, 0)} · t = ${ps(t)} · R<sub>U</sub> = ${ps(ru)} (what shareholders require <b>now</b>, with no debt) · D = ${n(D, 0)} · R<sub>D</sub> = ${ps(rd)} · D/E must use the <b>new</b> equity value`,
      data: [['EBIT (m)', ebit], ['Tax rate', ps(t)], ['Required return with no debt', ps(ru)], ['New debt (m)', D], ['Interest rate on debt', ps(rd)]],
      answers: [
        { label: 'Value with no debt, Vu', value: vu, kind: 'money', mistakes: [{ value: ebit / ru, msg: 'Use after-tax EBIT: EBIT × (1 − t) / R<sub>U</sub>.' }] },
        { label: 'Value after borrowing, VL', value: vl, kind: 'money', mistakes: [{ value: vu + D, msg: 'The firm does not gain the whole debt, only the tax shield: V<sub>L</sub> = V<sub>U</sub> + t × D.' }, { value: vu, msg: 'With corporate taxes debt adds value: + t × D.' }] },
        { label: 'Equity after the buy-back', value: E, kind: 'money', mistakes: [{ value: vu - D, msg: 'Equity = V<sub>L</sub> − D. Shareholders keep the tax shield.' }] },
        { label: 'New cost of equity', value: re, kind: 'pct', mistakes: [
          { value: ru + (ru - rd) * (D / E), msg: 'With taxes, M&M II has a (1 − t) factor.' },
          { value: ru + (ru - rd) * (D / vl) * (1 - t), msg: 'The formula uses D/E, not D/V.' },
          { value: ru + (ru - rd) * (D / (vu - D)) * (1 - t), msg: 'Use the new equity value (V<sub>L</sub> − D) in D/E.' }] },
        { label: 'New WACC', value: wacc, kind: 'pct', mistakes: [{ value: E / vl * re + D / vl * rd, msg: 'Apply (1 − t) to the cost of debt.' }, { value: ru, msg: 'With taxes the WACC falls when debt is added.' }] },
      ],
      steps: [
        { t: `V<sub>U</sub> = ${n(ebit, 0)} × (1 − ${t}) / ${ru}`, v: n(vu) },
        { t: `V<sub>L</sub> = V<sub>U</sub> + t × D = ${n(vu)} + ${t} × ${n(D, 0)}`, v: n(vl) },
        { t: `E = ${n(vl)} − ${n(D, 0)}`, v: n(E) },
        { t: `R<sub>E</sub> = ${ps(ru)} + (${ps(ru)} − ${ps(rd)}) × (${n(D, 0)} / ${n(E)}) × (1 − ${t})`, v: p(re) },
        { t: `WACC = ${s(E / vl, 4)} × ${p(re)} + ${s(D / vl, 4)} × ${ps(rd)} × (1 − ${t})`, v: p(wacc) },
        { t: `Check: EBIT(1 − t) / WACC = ${n(ebit * (1 - t))} / ${s(wacc, 4)} = ${n(ebit * (1 - t) / wacc)} = V<sub>L</sub>.` },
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
      text: `<p>${f} is financed only with equity. The firm is worth ${n(V, 0)} million and its cost of equity is ${ps(ru)}. It considers issuing ${n(D, 0)} million of debt at ${ps(rd)} to finance a share buy-back.</p>
<p>(a) In a world with <b>no taxes</b>: what is the firm value, the equity value and the cost of equity after the buy-back? (b) With a corporate tax rate of <b>${ps(t)}</b>: what is the firm value, the equity value and the cost of equity? (Values in millions.)</p>`,
      how: `The same deal judged under the two M&amp;M worlds. Without taxes the pie cannot change size: V stays the same and equity shrinks by exactly the debt. With taxes the firm gains the tax shield t × D. In both cases equity becomes riskier (Proposition II), with an extra (1 − t) in the tax case.`,
      vars: `V<sub>U</sub> = ${n(V, 0)} (today's all-equity value) · R<sub>U</sub> = ${ps(ru)} (today's cost of equity, no debt) · D = ${n(D, 0)} · R<sub>D</sub> = ${ps(rd)} · t = 0, then ${ps(t)}`,
      data: [['Firm value, all equity (m)', V], ['Cost of equity today', ps(ru)], ['New debt (m)', D], ['Cost of debt', ps(rd)], ['Tax rate in (b)', ps(t)]],
      answers: [
        { label: '(a) Firm value, no taxes', value: V, kind: 'money', mistakes: [{ value: V + D, msg: 'The borrowed money is paid out to shareholders in the buy-back. Without taxes the firm value does not change.' }] },
        { label: '(a) Equity value', value: V - D, kind: 'money', mistakes: [] },
        { label: '(a) Cost of equity', value: re0, kind: 'pct', mistakes: [{ value: ru, msg: 'Equity is now riskier. R<sub>E</sub> = R<sub>U</sub> + (R<sub>U</sub> − R<sub>D</sub>) × D/E.' }, { value: ru + (ru - rd) * D / V, msg: 'Use D/E (debt over the new equity), not D/V.' }] },
        { label: '(b) Firm value with taxes', value: vl, kind: 'money', mistakes: [{ value: V, msg: 'With taxes, add the tax shield t × D.' }, { value: V + D, msg: 'Add only the tax shield t × D, not the whole debt.' }] },
        { label: '(b) Equity value', value: E, kind: 'money', mistakes: [{ value: V - D, msg: 'Equity = V<sub>L</sub> − D, and V<sub>L</sub> includes the tax shield.' }] },
        { label: '(b) Cost of equity', value: re1, kind: 'pct', mistakes: [{ value: ru + (ru - rd) * (D / E), msg: 'Include the (1 − t) factor.' }, { value: re0, msg: 'That is the no-tax answer. With taxes use the new equity value and the (1 − t) factor.' }] },
      ],
      steps: [
        { t: `(a) V = ${n(V, 0)} (M&M I: unchanged). E = ${n(V, 0)} − ${n(D, 0)} = ${n(V - D, 0)}` },
        { t: `(a) R<sub>E</sub> = ${ps(ru)} + (${ps(ru)} − ${ps(rd)}) × ${n(D, 0)}/${n(V - D, 0)}`, v: p(re0) },
        { t: `(b) V<sub>L</sub> = ${n(V, 0)} + ${t} × ${n(D, 0)}`, v: n(vl) },
        { t: `(b) E = ${n(vl)} − ${n(D, 0)}`, v: n(E) },
        { t: `(b) R<sub>E</sub> = ${ps(ru)} + (${ps(ru)} − ${ps(rd)}) × (${n(D, 0)}/${n(E)}) × (1 − ${t})`, v: p(re1) },
        { t: `Lesson: without taxes financing only divides the pie differently; with taxes, debt makes the pie bigger by the tax shield (${n(t * D)} million).` },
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
      text: `<p>Shares in ${f} have a beta of ${be}, measured while the firm had a debt–equity ratio of ${de}. Management now wants a debt–equity ratio of ${de2}. The tax rate is ${ps(t)}, the risk-free rate is ${ps(rf)}, the market risk premium is ${ps(mrp)}, and the firm borrows at ${ps(rd)}.</p>
<p>What is the firm's asset (unlevered) beta, the equity beta at the new debt level, the new cost of equity and the new WACC?</p>`,
      how: `A measured equity beta contains the financial risk of the debt the firm had <b>at that time</b>. To move to another debt level: strip the old leverage out (unlever), put the new leverage in (relever), then CAPM for the cost of equity and the WACC formula with the new weights.`,
      vars: `β<sub>E</sub> = ${be} at the old D/E = ${de} · new D/E = ${de2} · t = ${ps(t)} · Rf = ${ps(rf)} · market risk premium = ${ps(mrp)} · R<sub>D</sub> = ${ps(rd)} before tax`,
      data: [['Equity beta', be], ['Old debt-equity ratio', de], ['New debt-equity ratio', de2], ['Tax rate', ps(t)], ['Risk-free rate', ps(rf)], ['Market risk premium', ps(mrp)], ['Borrowing rate', ps(rd)]],
      answers: [
        { label: 'Unlevered (asset) beta', value: bu, kind: 'num', mistakes: [{ value: be / (1 + de), msg: 'Include the tax factor: β<sub>U</sub> = β<sub>E</sub> / (1 + (1 − t) × D/E).' }, { value: be / (1 + (1 - t) * de2), msg: 'Unlever with the <b>old</b> debt–equity ratio, the one the beta was measured at.' }] },
        { label: 'Equity beta at the new D/E', value: b2, kind: 'num', mistakes: [{ value: be * (1 + (1 - t) * de2), msg: 'Relever the unlevered beta, not the old equity beta.' }] },
        { label: 'New cost of equity', value: re, kind: 'pct', mistakes: [{ value: rf + be * mrp, msg: 'Use the relevered beta in the CAPM.' }] },
        { label: 'New WACC', value: wacc, kind: 'pct', mistakes: [{ value: re / (1 + de2) + rd * de2 / (1 + de2), msg: 'Apply (1 − t) to the cost of debt.' }] },
      ],
      steps: [
        { t: `β<sub>U</sub> = ${be} / (1 + (1 − ${t}) × ${de})`, v: s(bu, 4) },
        { t: `New β<sub>E</sub> = ${s(bu, 4)} × (1 + (1 − ${t}) × ${de2})`, v: s(b2, 4) },
        { t: `R<sub>E</sub> = ${ps(rf)} + ${s(b2, 4)} × ${ps(mrp)}`, v: p(re) },
        { t: `Weights at D/E = ${de2}: E/V = ${s(1 / (1 + de2), 4)}, D/V = ${s(de2 / (1 + de2), 4)}; WACC = ${s(1 / (1 + de2), 4)} × ${p(re)} + ${s(de2 / (1 + de2), 4)} × ${ps(rd)} × (1 − ${t})`, v: p(wacc) },
      ],
    };
  },
};

export default {
  id: 'l7', n: 7, title: 'Leverage and Modigliani–Miller', chapters: 'Ch 15 · List 7',
  recap,
  exercises: [breakEven, homemade, mm2NoTax, unleveredEbit, taxShield, recap2, taxVsNoTax, mm2Tax, betaRelever].map(withHints),
};
