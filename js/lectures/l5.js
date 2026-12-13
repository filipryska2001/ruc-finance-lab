// Lecture 5: capital market history (Ch 11) and risk, return and the SML (Ch 12).
import { n, s, p, ps } from '../core.js';
import { sum, table, firm, firms2, person, withHints } from './h.js';

const recap = `
<h3>Chapter 11: Returns from history</h3>
<div class="formulas">
  <div><b>Return over a period</b> = (P<sub>1</sub> − P<sub>0</sub> + D) / P<sub>0</sub> = capital-gains yield + dividend yield</div>
  <div><b>Arithmetic mean</b> = ΣR / T &nbsp; Excel: <code>=AVERAGE(range)</code></div>
  <div><b>Sample variance</b> = Σ(R − mean)² / (T − 1) &nbsp; Excel: <code>=VAR(range)</code>. <b>Standard deviation</b> = √variance: <code>=STDEV(range)</code></div>
  <div><b>Geometric mean</b> = [(1 + R<sub>1</sub>)(1 + R<sub>2</sub>)…(1 + R<sub>T</sub>)]<sup>1/T</sup> − 1. It is what you actually earned per year, and it is never above the arithmetic mean.</div>
  <div><b>Real return</b> = (1 + R)/(1 + h) − 1. <b>Risk premium</b> = return − risk-free (T-bill) return.</div>
</div>
<h3>Chapter 12: Expected returns and the CAPM</h3>
<div class="formulas">
  <div><b>Expected return</b> from scenarios: E(R) = Σ p<sub>s</sub> × R<sub>s</sub></div>
  <div><b>Variance</b> from scenarios: σ² = Σ p<sub>s</sub> × (R<sub>s</sub> − E(R))² (weighted by probability, no T − 1 here). σ = √σ²</div>
  <div><b>Portfolio</b>: return in each state = Σ w<sub>i</sub> × R<sub>i,s</sub>. Then treat the portfolio like one asset. E(R<sub>p</sub>) = Σ w<sub>i</sub> E(R<sub>i</sub>), but σ<sub>p</sub> is <i>not</i> the weighted average of the σ's.</div>
  <div><b>CAPM / SML</b>: E(R) = R<sub>f</sub> + β × (E(R<sub>m</sub>) − R<sub>f</sub>). The bracket is the <b>market risk premium</b> and the slope of the SML.</div>
  <div><b>Portfolio beta</b>: β<sub>p</sub> = Σ w<sub>i</sub> β<sub>i</sub>. The risk-free asset has β = 0, the market has β = 1.</div>
  <div><b>Over or undervalued?</b> Expected return above the CAPM return → the share plots above the SML → undervalued (buy). Below → overvalued.</div>
  <div><b>Two correctly priced assets</b> have the same reward-to-risk ratio: (R<sub>1</sub> − R<sub>f</sub>)/β<sub>1</sub> = (R<sub>2</sub> − R<sub>f</sub>)/β<sub>2</sub>. Solve for R<sub>f</sub>; the ratio itself is the market risk premium.</div>
  <div>Only <b>systematic</b> risk (β) is rewarded. Unsystematic risk can be diversified away.</div>
</div>
<p class="tip">History (a list of past yearly returns) → divide by T − 1. Scenarios with probabilities → weight by the probabilities. This is the most common mix-up in this lecture.</p>
`;

const pct = (x) => +(x * 100).toFixed(2) + '%';
const series = (r, k, lo = -0.2, hi = 0.35) => Array.from({ length: k }, () => r.step(lo, hi, 0.01));
const mean = (a) => sum(a) / a.length;
const svar = (a) => { const m = mean(a); return sum(a.map((x) => (x - m) ** 2)) / (a.length - 1); };
const pvar = (a) => svar(a) * (a.length - 1) / a.length;

const history = {
  id: 'mean-sd', title: 'Average return and volatility from past returns', ch: 'Ch 11',
  gen(r) {
    const k = r.int(4, 6), a = series(r, k), f = firm(r), y0 = r.int(2015, 2020);
    const m = mean(a), v = svar(a), sd = Math.sqrt(v);
    return {
      text: `<p>Shares in ${f} gave these yearly returns:</p>${table(['Year', ...a.map((_, i) => y0 + i)], [['Return', ...a.map(pct)]])}
<p>What was the average return, the variance and the standard deviation of the returns?</p>`,
      how: `A list of <b>past</b> returns is a sample, so use the sample formulas: mean = sum / T, variance = sum of squared deviations / (T − 1), standard deviation = √variance. There are no probabilities here.`,
      vars: `T = ${k} observations · R<sub>t</sub> = each yearly return (as a decimal) · divide by T − 1 = ${k - 1}`,
      data: a.map((x, i) => [`Return ${y0 + i}`, pct(x)]),
      answers: [
        { label: 'Average return', value: m, kind: 'pct', mistakes: [] },
        { label: 'Variance (as a decimal, e.g. 0.0321)', value: v, kind: 'num', mistakes: [
          { value: pvar(a), msg: `You divided by T = ${k}. For historical (sample) returns divide by T − 1 = ${k - 1}. In Excel use VAR, not VARP.` },
          { value: v * 10000, msg: 'You worked in whole percentages, which makes the variance 10,000 times too big. Use decimals (0.08 for 8%) or enter the returns with a % sign.' },
          { value: sd, msg: 'That is the standard deviation. The variance is its square.' }] },
        { label: 'Standard deviation', value: sd, kind: 'pct', mistakes: [
          { value: Math.sqrt(pvar(a)), msg: `You divided by T. Use T − 1 = ${k - 1} for historical returns (STDEV in Excel).` },
          { value: v, msg: 'That is the variance. Take the square root.' }] },
      ],
      steps: [
        { t: `Mean = (${a.map(pct).join(' + ')}) / ${k}`, x: `=AVERAGE(B1:B${k})`, v: p(m) },
        { t: `Squared deviations from the mean: ${a.map((x) => s((x - m) ** 2, 5)).join(', ')}; sum = ${s(v * (k - 1), 5)}` },
        { t: `Variance = ${s(v * (k - 1), 5)} / (${k} − 1)`, x: `=VAR(B1:B${k})`, v: s(v, 5) },
        { t: 'Standard deviation = √variance', x: `=STDEV(B1:B${k})`, v: p(sd) },
      ],
    };
  },
};

const geo = {
  id: 'geometric', title: 'Arithmetic vs geometric average', ch: 'Ch 11',
  gen(r) {
    const k = r.int(4, 6), a = series(r, k, -0.25, 0.4), V = r.step(10, 100, 5) * 1000, who = person(r);
    const m = mean(a), prod = a.reduce((x, y) => x * (1 + y), 1), g = Math.pow(prod, 1 / k) - 1;
    return {
      text: `<p>${who} put ${n(V, 0)} into an equity fund ${k} years ago and has not touched it since. The fund's yearly returns were ${a.map(pct).join(', ')}.</p>
<p>What is the arithmetic average return, the geometric average return, and how much is the investment worth now?</p>`,
      how: `Two different "averages". Arithmetic = the plain average of the yearly returns (best guess for one typical year). Geometric = the constant yearly growth rate that gives the same end value, so it uses the <b>product</b> of the (1 + R) factors.`,
      vars: `T = ${k} · growth factors (1 + R) = ${a.map((x) => s(1 + x, 2)).join(' × ')} · start value = ${n(V, 0)}`,
      data: [['Invested', V], ...a.map((x, i) => [`Return year ${i + 1}`, pct(x)])],
      answers: [
        { label: 'Arithmetic average', value: m, kind: 'pct', mistakes: [{ value: g, msg: 'That is the geometric average. The arithmetic one is the plain average of the returns.' }] },
        { label: 'Geometric average', value: g, kind: 'pct', mistakes: [
          { value: m, msg: 'That is the arithmetic average. For the geometric one multiply the (1 + R) factors, take the T-th root and subtract 1.' },
          { value: prod - 1, msg: `That is the total return over all ${k} years. Take the ${k}th root of ${s(prod, 4)} before subtracting 1.` }] },
        { label: 'Value today', value: V * prod, kind: 'money', mistakes: [{ value: V * Math.pow(1 + m, k), msg: 'Growing the money at the arithmetic average overstates the result. Use the actual yearly returns (or the geometric average).' }] },
      ],
      steps: [
        { t: `Arithmetic = (${a.map(pct).join(' + ')}) / ${k}`, v: p(m) },
        { t: `Product of (1 + R): ${a.map((x) => s(1 + x, 2)).join(' × ')} = ${s(prod, 4)}` },
        { t: `Geometric = ${s(prod, 4)}^(1/${k}) − 1`, v: p(g) },
        { t: `Value today = ${n(V, 0)} × ${s(prod, 4)}`, v: n(V * prod) },
      ],
    };
  },
};

const realPremium = {
  id: 'real-premium', title: 'Real return and risk premium', ch: 'Ch 11',
  gen(r) {
    const k = r.int(4, 5), a = series(r, k, -0.12, 0.3), h = r.step(0.015, 0.05, 0.005), tb = +(h + r.step(0.002, 0.02, 0.001)).toFixed(3);
    const m = mean(a), real = (1 + m) / (1 + h) - 1, prem = m - tb;
    return {
      text: `<p>Over the last ${k} years a share index returned ${a.map(pct).join(', ')}. In the same period inflation averaged ${pct(h)} per year and Treasury bills returned ${pct(tb)} per year on average.</p>
<p>What was the average nominal return, the average real return, and the average risk premium on shares?</p>`,
      how: `Three different comparisons. Nominal = the plain average. Real = corrected for <b>inflation</b> with the Fisher formula (divide, do not subtract). Risk premium = extra return over the <b>risk-free</b> investment (Treasury bills), a simple difference.`,
      vars: `R = average of the ${k} returns · h (inflation) = ${pct(h)} · risk-free return = T-bills, ${pct(tb)}`,
      data: [...a.map((x, i) => [`Return year ${i + 1}`, pct(x)]), ['Inflation', pct(h)], ['Treasury bill return', pct(tb)]],
      answers: [
        { label: 'Average nominal return', value: m, kind: 'pct', mistakes: [] },
        { label: 'Average real return', value: real, kind: 'pct', mistakes: [
          { value: m - h, msg: 'R − h is the approximation. The exact Fisher formula is (1 + R)/(1 + h) − 1.' },
          { value: (1 + m) / (1 + tb) - 1, msg: 'The real return corrects for inflation, not for the T-bill rate.' }] },
        { label: 'Average risk premium', value: prem, kind: 'pct', mistakes: [
          { value: m - h, msg: 'The risk premium is measured against the risk-free return (T-bills), not against inflation.' },
          { value: real - tb, msg: 'Compare nominal with nominal: average nominal return − T-bill return.' }] },
      ],
      steps: [
        { t: `Nominal average = ${p(m)}` },
        { t: `Real = (1 + ${s(m, 4)}) / (1 + ${h}) − 1`, v: p(real) },
        { t: `Risk premium = ${p(m)} − ${pct(tb)}`, v: p(prem) },
      ],
    };
  },
};

const holding = {
  id: 'holding-return', title: 'Return on a share: dividend and capital gain', ch: 'Ch 11',
  gen(r) {
    const P0 = r.step(20, 300, 1), P1 = Math.round(P0 * r.step(0.8, 1.3, 0.01) * 100) / 100, D = Math.round(P0 * r.step(0.01, 0.06, 0.005) * 100) / 100, N = r.pick([50, 100, 200, 500]);
    const who = person(r), f = firm(r);
    return {
      text: `<p>One year ago ${who} bought ${N} shares in ${f} at ${n(P0)} each. During the year each share paid a dividend of ${n(D)}, and today the share trades at ${n(P1)}.</p>
<p>What was the dividend yield, the capital-gains yield, the total return in percent, and the total gain in money?</p>`,
      how: `A one-year return has two parts: the cash received (dividend) and the change in price (capital gain). Both are measured against what was <b>paid at the start</b>.`,
      vars: `P0 (price paid) = ${n(P0)} · P1 (price now) = ${n(P1)} · D = ${n(D)} · number of shares = ${N} (only matters for the money amount)`,
      data: [['Shares', N], ['Purchase price', P0], ['Dividend per share', D], ['Price today', P1]],
      answers: [
        { label: 'Dividend yield', value: D / P0, kind: 'pct', mistakes: [{ value: D / P1, msg: 'Divide by the price at the start of the year (what was paid), not today\'s price.' }] },
        { label: 'Capital-gains yield', value: P1 / P0 - 1, kind: 'pct', mistakes: [{ value: 1 - P0 / P1, msg: 'Divide the price change by the starting price.' }] },
        { label: 'Total return', value: (P1 - P0 + D) / P0, kind: 'pct', mistakes: [] },
        { label: 'Total gain in money', value: N * (P1 - P0 + D), kind: 'money', mistakes: [{ value: N * (P1 - P0), msg: 'Include the dividends received.' }, { value: P1 - P0 + D, msg: `That is per share. Multiply by ${N} shares.` }] },
      ],
      steps: [
        { t: `Dividend yield = ${n(D)} / ${n(P0)}`, v: p(D / P0) },
        { t: `Capital-gains yield = (${n(P1)} − ${n(P0)}) / ${n(P0)}`, v: p(P1 / P0 - 1) },
        { t: 'Total return = the two added together', v: p((P1 - P0 + D) / P0) },
        { t: `Gain in money = ${N} × (${n(P1)} − ${n(P0)} + ${n(D)})`, v: n(N * (P1 - P0 + D)) },
      ],
    };
  },
};

function states(r, k) {
  const sets = k === 2 ? [[0.3, 0.7], [0.4, 0.6], [0.5, 0.5], [0.25, 0.75]] : k === 3 ? [[0.25, 0.5, 0.25], [0.2, 0.5, 0.3], [0.3, 0.4, 0.3], [0.15, 0.6, 0.25], [0.1, 0.6, 0.3]] : [[0.1, 0.4, 0.35, 0.15], [0.05, 0.45, 0.35, 0.15], [0.2, 0.3, 0.3, 0.2]];
  const names = k === 2 ? ['Boom', 'Recession'] : k === 3 ? ['Boom', 'Normal', 'Recession'] : ['Boom', 'Good', 'Weak', 'Recession'];
  return { pr: r.pick(sets), names };
}
// returns that fall from boom to recession, with a sensitivity
const stateRets = (r, k, sens) => Array.from({ length: k }, (_, i) => +((0.08 + sens * (0.22 - (0.44 * i) / (k - 1))) + r.step(-0.03, 0.03, 0.01)).toFixed(2));
const ev = (pr, x) => sum(pr.map((q, i) => q * x[i]));
const vr = (pr, x) => { const m = ev(pr, x); return sum(pr.map((q, i) => q * (x[i] - m) ** 2)); };

const scenario = {
  id: 'scenario', title: 'Expected return and risk from scenarios', ch: 'Ch 12',
  gen(r) {
    const k = r.pick([2, 3, 3]), { pr, names } = states(r, k), x = stateRets(r, k, r.step(0.5, 2, 0.25)), f = firm(r);
    const m = ev(pr, x), v = vr(pr, x), sd = Math.sqrt(v), eq = mean(x);
    return {
      text: `<p>An analyst has made a forecast for the shares of ${f} next year:</p>${table(['State of the economy', 'Probability', 'Return'], names.map((nm, i) => [nm, pr[i], pct(x[i])]))}
<p>What is the expected return, the variance and the standard deviation?</p>`,
      how: `These are <b>possible future</b> outcomes with probabilities, not past data. So every step is weighted by the probability: E(R) = Σ p × R, variance = Σ p × (R − E(R))². Do not divide by T − 1.`,
      vars: `p<sub>s</sub> = the probabilities (${pr.join(', ')}; they sum to 1) · R<sub>s</sub> = the return in each state`,
      data: [['State', 'Probability', 'Return'], ...names.map((nm, i) => [nm, pr[i], pct(x[i])])],
      answers: [
        { label: 'Expected return', value: m, kind: 'pct', mistakes: [{ value: eq, msg: 'You took a plain average. Weight each return by its probability.' }] },
        { label: 'Variance (as a decimal)', value: v, kind: 'num', mistakes: [
          { value: svar(x), msg: 'That is the sample variance (÷ T − 1). With scenarios, weight each squared deviation by its probability instead.' },
          { value: pvar(x), msg: 'You gave every state the same weight. Multiply each squared deviation by its probability.' },
          { value: v * 10000, msg: 'You worked in whole percentages. Use decimals so the variance is not 10,000 times too big.' }] },
        { label: 'Standard deviation', value: sd, kind: 'pct', mistakes: [{ value: v, msg: 'That is the variance. Take the square root.' }, { value: Math.sqrt(svar(x)), msg: 'Do not use STDEV here: it ignores the probabilities. Weight the squared deviations by probability, sum, then take the root.' }] },
      ],
      steps: [
        { t: `E(R) = ${pr.map((q, i) => `${q} × ${pct(x[i])}`).join(' + ')}`, v: p(m) },
        { t: `Variance = ${pr.map((q, i) => `${q} × (${s(x[i], 2)} − ${s(m, 4)})²`).join(' + ')}`, v: s(v, 5) },
        { t: 'Standard deviation = √variance', v: p(sd) },
      ],
    };
  },
};

const portfolio = {
  id: 'portfolio-scenario', title: 'Portfolio of three shares across scenarios', ch: 'Ch 12',
  gen(r) {
    const k = r.pick([3, 4]), { pr, names } = states(r, k);
    const R = [stateRets(r, k, 0.5), stateRets(r, k, 1.6), stateRets(r, k, 1)];
    const w = r.pick([[0.3, 0.4, 0.3], [0.5, 0.25, 0.25], [0.2, 0.3, 0.5], [0.4, 0.4, 0.2], [0.25, 0.5, 0.25]]);
    const rp = names.map((_, i) => sum(w.map((wi, j) => wi * R[j][i])));
    const m = ev(pr, rp), v = vr(pr, rp), sd = Math.sqrt(v), who = person(r);
    const wsd = sum(w.map((wi, j) => wi * Math.sqrt(vr(pr, R[j]))));
    return {
      text: `<p>${who} holds a portfolio with ${pct(w[0])} in share A, ${pct(w[1])} in share B and ${pct(w[2])} in share C. The forecasts are:</p>
${table(['State', 'Probability', 'A', 'B', 'C'], names.map((nm, i) => [nm, pr[i], pct(R[0][i]), pct(R[1][i]), pct(R[2][i])]))}
<p>What is the portfolio's return in a ${names[0].toLowerCase()}, its expected return, and its standard deviation?</p>`,
      how: `First collapse the three shares into one: in each state the portfolio return is the weighted average of the three returns. Then you have one "asset" with one return per state, and the scenario formulas (probability-weighted mean and variance) apply.`,
      vars: `w = ${w.join(', ')} (portfolio weights, across the shares) · p = ${pr.join(', ')} (probabilities, across the states). Do not mix the two up.`,
      data: [['State', 'Probability', 'A', 'B', 'C'], ...names.map((nm, i) => [nm, pr[i], pct(R[0][i]), pct(R[1][i]), pct(R[2][i])]), ['Weights', '', w[0], w[1], w[2]]],
      answers: [
        { label: `Portfolio return in a ${names[0].toLowerCase()}`, value: rp[0], kind: 'pct', mistakes: [{ value: mean([R[0][0], R[1][0], R[2][0]]), msg: 'Weight the three returns by the portfolio weights, not equally.' }] },
        { label: 'Expected portfolio return', value: m, kind: 'pct', mistakes: [{ value: mean(rp), msg: 'Weight the state returns by their probabilities.' }] },
        { label: 'Portfolio standard deviation', value: sd, kind: 'pct', mistakes: [
          { value: wsd, msg: 'You averaged the three standard deviations. That ignores diversification. Compute the portfolio return in each state first, then its variance.' },
          { value: v, msg: 'That is the variance. Take the square root.' },
          { value: Math.sqrt(svar(rp)), msg: 'Weight the squared deviations by the probabilities (no T − 1 with scenarios).' }] },
      ],
      steps: [
        { t: `Portfolio return per state = ${w[0]} × A + ${w[1]} × B + ${w[2]} × C: ${rp.map((x, i) => `${names[i]} ${p(x)}`).join(', ')}` },
        { t: `E(Rp) = ${pr.map((q, i) => `${q} × ${p(rp[i])}`).join(' + ')}`, v: p(m) },
        { t: `Variance = ${pr.map((q, i) => `${q} × (${s(rp[i], 4)} − ${s(m, 4)})²`).join(' + ')}`, v: s(v, 5) },
        { t: 'Standard deviation = √variance', v: p(sd) },
      ],
    };
  },
};

const capm = {
  id: 'capm', title: 'CAPM: required return, over or undervalued', ch: 'Ch 12 · exam classic',
  gen(r) {
    const rf = r.step(0.01, 0.05, 0.005), rm = +(rf + r.step(0.04, 0.08, 0.005)).toFixed(4), [fa, fb] = firms2(r);
    const ba = r.step(1.1, 1.9, 0.1), bb = r.step(0.3, 0.9, 0.1);
    const reqA = rf + ba * (rm - rf), reqB = rf + bb * (rm - rf);
    const ea = +(reqA + r.pick([-0.02, -0.01, 0.01, 0.02])).toFixed(3), eb = +(reqB + r.pick([-0.015, -0.01, 0.01, 0.015])).toFixed(3);
    return {
      text: `<p>An analyst follows two shares. Her own forecasts of next year's returns and the betas are:</p>${table(['Share', 'Forecast return', 'Beta'], [[fa, pct(ea), ba], [fb, pct(eb), bb]])}
<p>Government bills yield ${pct(rf)} and the market portfolio is expected to return ${pct(rm)}.</p>
<p>What return does the CAPM require for each share, and what is the market risk premium? For each share, give forecast − required (positive means undervalued).</p>`,
      how: `"What return should a share with this risk give?" is the CAPM: R = Rf + β × (Rm − Rf). Then compare with the analyst's forecast: if the forecast is higher than required, the share is cheap (undervalued, above the SML).`,
      vars: `Rf = ${pct(rf)} (government bills) · Rm = ${pct(rm)} (the market's expected return, <i>not</i> the premium) · market risk premium = Rm − Rf · β = each share's beta · the forecast returns are <b>not</b> used inside the CAPM`,
      data: [['Share', 'Forecast', 'Beta'], ['A: ' + fa, pct(ea), ba], ['B: ' + fb, pct(eb), bb], ['Risk-free rate', pct(rf)], ['Market return', pct(rm)]],
      answers: [
        { label: `Required return, ${fa}`, value: reqA, kind: 'pct', mistakes: [
          { value: rf + ba * rm, msg: 'Beta multiplies the market risk premium (Rm − Rf), not the market return itself.' },
          { value: ba * (rm - rf), msg: 'Add the risk-free rate.' }] },
        { label: `Required return, ${fb}`, value: reqB, kind: 'pct', mistakes: [{ value: rf + bb * rm, msg: 'Beta multiplies the market risk premium (Rm − Rf).' }] },
        { label: 'Market risk premium', value: rm - rf, kind: 'pct', mistakes: [{ value: rm, msg: 'That is the market return. The premium is the part above the risk-free rate.' }] },
        { label: `Forecast − required, ${fa}`, value: ea - reqA, kind: 'pct', mistakes: [{ value: reqA - ea, msg: 'Other way round: forecast minus required.' }] },
        { label: `Forecast − required, ${fb}`, value: eb - reqB, kind: 'pct', mistakes: [{ value: reqB - eb, msg: 'Other way round: forecast minus required.' }] },
      ],
      steps: [
        { t: `Market risk premium = ${pct(rm)} − ${pct(rf)}`, v: p(rm - rf) },
        { t: `${fa}: ${pct(rf)} + ${ba} × ${pct(rm - rf)}`, v: p(reqA) },
        { t: `${fb}: ${pct(rf)} + ${bb} × ${pct(rm - rf)}`, v: p(reqB) },
        { t: `${fa}: forecast ${pct(ea)} vs required ${p(reqA)} → <b>${ea > reqA ? 'undervalued' : 'overvalued'}</b> (${ea > reqA ? 'above' : 'below'} the SML).` },
        { t: `${fb}: forecast ${pct(eb)} vs required ${p(reqB)} → <b>${eb > reqB ? 'undervalued' : 'overvalued'}</b>.` },
      ],
    };
  },
};

const portBeta = {
  id: 'portfolio-beta', title: 'Portfolio beta and expected return', ch: 'Ch 12 · exam classic',
  gen(r) {
    const amounts = [r.step(10, 80, 5), r.step(10, 80, 5), r.step(10, 60, 5), r.step(5, 40, 5)].map((x) => x * 1000);
    const betas = [r.step(1.1, 1.9, 0.05), r.step(0.4, 1.0, 0.05), r.step(0.8, 1.5, 0.05), 0];
    const rf = r.step(0.01, 0.045, 0.005), mrp = r.step(0.04, 0.08, 0.005), who = person(r);
    const tot = sum(amounts), w = amounts.map((a) => a / tot), bp = sum(w.map((x, i) => x * betas[i])), er = rf + bp * mrp;
    const names = ['Tech share', 'Utility share', 'Bank share', 'Treasury bills'];
    return {
      text: `<p>${who} has invested as follows:</p>${table(['Investment', 'Amount', 'Beta'], names.map((nm, i) => [nm, n(amounts[i], 0), i === 3 ? '?' : betas[i]]))}
<p>The risk-free rate is ${pct(rf)} and the market risk premium is ${pct(mrp)}.</p>
<p>What is the portfolio beta and the portfolio's expected return according to the CAPM? Is the portfolio more or less risky than the market?</p>`,
      how: `Portfolio beta is the weighted average of the betas, where the weights are the shares of <b>money</b> in each investment. You must know two betas by heart: risk-free assets have β = 0 and the market has β = 1. Then the CAPM gives the expected return.`,
      vars: `w<sub>i</sub> = amount / total (total = ${n(tot, 0)}) · β of Treasury bills = 0 · Rf = ${pct(rf)} · market risk premium = ${pct(mrp)} (already Rm − Rf)`,
      data: [['Investment', 'Amount', 'Beta'], ...names.map((nm, i) => [nm, amounts[i], i === 3 ? '' : betas[i]]), ['Risk-free rate', pct(rf)], ['Market risk premium', pct(mrp)]],
      answers: [
        { label: 'Portfolio beta', value: bp, kind: 'num', mistakes: [
          { value: mean(betas.slice(0, 3)), msg: 'Weight the betas by the amounts invested, and include the Treasury bills with a beta of 0.' },
          { value: sum(amounts.slice(0, 3).map((a, i) => a * betas[i])) / sum(amounts.slice(0, 3)), msg: 'The Treasury bills are part of the portfolio. They have a beta of 0 but their weight still counts in the total.' },
          { value: mean(betas), msg: 'Weight by the amounts invested, not equally.' }] },
        { label: 'Expected return of the portfolio', value: er, kind: 'pct', mistakes: [{ value: rf + bp * (mrp - rf), msg: 'The market risk premium is already Rm − Rf. Do not subtract Rf again.' }] },
      ],
      steps: [
        { t: `Weights: ${w.map((x, i) => `${names[i]} ${p(x)}`).join(', ')}` },
        { t: `βp = ${w.map((x, i) => `${s(x, 4)} × ${betas[i]}`).join(' + ')}`, v: s(bp, 4) },
        { t: `E(Rp) = ${pct(rf)} + ${s(bp, 4)} × ${pct(mrp)}`, v: p(er) },
        { t: `β ${bp > 1 ? 'above' : 'below'} 1: the portfolio carries ${bp > 1 ? 'more' : 'less'} systematic risk than the market, so its expected return is ${bp > 1 ? 'above' : 'below'} the market's ${p(rf + mrp)}.` },
      ],
    };
  },
};

const mixRf = {
  id: 'mix-riskfree', title: 'Mixing a share with the risk-free asset', ch: 'Ch 12',
  gen(r) {
    const rf = r.step(0.02, 0.05, 0.005), beta = r.step(1.1, 1.8, 0.05), mrp = r.step(0.05, 0.08, 0.005), er = +(rf + beta * mrp).toFixed(4);
    const target = r.pick([0.5, 0.75, 1, 1.5, 2]), w = target / beta, f = firm(r), slope = (er - rf) / beta;
    return {
      text: `<p>Shares in ${f} have an expected return of ${pct(er)} and a beta of ${beta}. The risk-free rate is ${pct(rf)}. You build a portfolio of this share and the risk-free asset.</p>
<p>(a) What share of the portfolio must be in ${f} for the portfolio beta to be ${target}? (b) What is the expected return of that portfolio? (c) What is the slope of the security market line implied by this share?</p>`,
      how: `A mix of one risky asset and the risk-free asset: both the beta and the expected return are weighted averages, and the risk-free asset has β = 0. So β<sub>p</sub> = w × β. The slope of the SML is the reward per unit of beta: (E(R) − Rf) / β.`,
      vars: `w = weight in the share (unknown) · β = ${beta} · E(R) = ${pct(er)} · Rf = ${pct(rf)} · target β<sub>p</sub> = ${target}${w > 1 ? ' · a weight above 100% means borrowing at the risk-free rate' : ''}`,
      data: [['Expected return of the share', pct(er)], ['Beta of the share', beta], ['Risk-free rate', pct(rf)], ['Target portfolio beta', target]],
      answers: [
        { label: `Weight in ${f}`, value: w, kind: 'pct', mistakes: [{ value: 1 - w, msg: 'That is the weight in the risk-free asset.' }, { value: target * beta, msg: 'βp = w × β, so w = target / β.' }] },
        { label: 'Expected return of the portfolio', value: w * er + (1 - w) * rf, kind: 'pct', mistakes: [{ value: w * er, msg: 'Add the part invested in (or borrowed at) the risk-free rate: (1 − w) × Rf.' }] },
        { label: 'Slope of the SML', value: slope, kind: 'pct', mistakes: [{ value: er / beta, msg: 'Subtract the risk-free rate first: (E(R) − Rf) / β.' }, { value: er - rf, msg: 'That is the share\'s risk premium. Divide by its beta to get the premium per unit of beta.' }] },
      ],
      steps: [
        { t: `βp = w × ${beta} + (1 − w) × 0 = ${target} → w = ${target} / ${beta}`, v: p(w) },
        { t: `E(Rp) = ${s(w, 4)} × ${pct(er)} + (${s(1 - w, 4)}) × ${pct(rf)}`, v: p(w * er + (1 - w) * rf) },
        { t: `Slope = (${pct(er)} − ${pct(rf)}) / ${beta}. This is the market risk premium.`, v: p(slope) },
      ],
    };
  },
};

const backOutRf = {
  id: 'two-assets', title: 'Find the risk-free rate and market return from two shares', ch: 'Ch 12',
  gen(r) {
    const rf = r.step(0.02, 0.06, 0.001), mrp = r.step(0.04, 0.08, 0.001), [fa, fb] = firms2(r);
    const b1 = r.step(1.1, 1.8, 0.05), b2 = r.step(0.4, 0.95, 0.05);
    const e1 = +(rf + b1 * mrp).toFixed(3), e2 = +(rf + b2 * mrp).toFixed(3);
    const prem = (e1 - e2) / (b1 - b2), rf2 = e1 - b1 * prem;
    return {
      text: `<p>Both of these shares are correctly priced according to the CAPM. ${fa} has a beta of ${b1} and an expected return of ${pct(e1)}. ${fb} has a beta of ${b2} and an expected return of ${pct(e2)}.</p>
<p>What is the market risk premium, the risk-free rate and the expected return on the market?</p>`,
      how: `"Correctly priced" means both shares lie on the same line (the SML). Two points fix a straight line: the slope is the market risk premium = difference in returns / difference in betas, and the intercept is the risk-free rate.`,
      vars: `Point 1: (β = ${b1}, E(R) = ${pct(e1)}) · Point 2: (β = ${b2}, E(R) = ${pct(e2)}) · unknowns: Rf (intercept) and Rm − Rf (slope) · the market has β = 1`,
      data: [['Share', 'Beta', 'Expected return'], [fa, b1, pct(e1)], [fb, b2, pct(e2)]],
      answers: [
        { label: 'Market risk premium', value: prem, kind: 'pct', mistakes: [{ value: e1 - e2, msg: 'Divide the difference in returns by the difference in betas.' }] },
        { label: 'Risk-free rate', value: rf2, kind: 'pct', mistakes: [] },
        { label: 'Expected market return', value: rf2 + prem, kind: 'pct', mistakes: [{ value: prem, msg: 'That is the premium. The market return is Rf + premium (the market has β = 1).' }] },
      ],
      steps: [
        { t: `Slope = (${pct(e1)} − ${pct(e2)}) / (${b1} − ${b2})`, v: p(prem) },
        { t: `Rf = E(R1) − β1 × premium = ${pct(e1)} − ${b1} × ${p(prem)}`, v: p(rf2) },
        { t: `Rm = Rf + premium`, v: p(rf2 + prem) },
      ],
    };
  },
};

const capmSolve = {
  id: 'capm-solve', title: 'CAPM: solve for the missing piece', ch: 'Ch 12',
  gen(r) {
    const rf = r.step(0.015, 0.05, 0.005), rm = +(rf + r.step(0.04, 0.08, 0.005)).toFixed(4), beta = r.step(0.5, 1.9, 0.05), f = firm(r);
    const er = +(rf + beta * (rm - rf)).toFixed(4), what = r.pick(['beta', 'rm', 'rf']);
    const HOW = `One equation, E(R) = Rf + β × (Rm − Rf), with four quantities. Three are in the text; identify them, then rearrange for the fourth.`;
    if (what === 'beta') {
      const b = (er - rf) / (rm - rf);
      return {
        text: `<p>Investors expect ${pct(er)} from shares in ${f}, and the share is fairly priced. Risk-free bonds pay ${pct(rf)} and the market as a whole is expected to give ${pct(rm)}. What must the share's beta be?</p>`,
        how: HOW, vars: `E(R) = ${pct(er)} · Rf = ${pct(rf)} · Rm = ${pct(rm)} · unknown: β`,
        data: [['Expected return of the share', pct(er)], ['Risk-free rate', pct(rf)], ['Expected market return', pct(rm)]],
        answers: [{ label: 'Beta', value: b, kind: 'num', mistakes: [{ value: er / rm, msg: 'Take the risk-free rate out of both: β = (E(R) − Rf) / (Rm − Rf).' }, { value: (er - rf) / rm, msg: 'Divide by the market risk premium (Rm − Rf), not the market return.' }] }],
        steps: [{ t: `β = (E(R) − Rf) / (Rm − Rf) = (${pct(er)} − ${pct(rf)}) / (${pct(rm)} − ${pct(rf)})`, v: s(b, 4) }],
      };
    }
    if (what === 'rm') {
      const m = rf + (er - rf) / beta;
      return {
        text: `<p>Shares in ${f} have a beta of ${beta} and are expected to return ${pct(er)}. The risk-free rate is ${pct(rf)}. If the share is fairly priced, what is the expected return on the market, and what is the market risk premium?</p>`,
        how: HOW, vars: `E(R) = ${pct(er)} · β = ${beta} · Rf = ${pct(rf)} · unknown: Rm`,
        data: [['Expected return of the share', pct(er)], ['Beta', beta], ['Risk-free rate', pct(rf)]],
        answers: [
          { label: 'Expected market return', value: m, kind: 'pct', mistakes: [{ value: (er - rf) / beta, msg: 'That is the market risk premium. Add the risk-free rate to get the market return.' }, { value: er / beta, msg: 'Remove the risk-free rate before dividing by beta: Rm = Rf + (E(R) − Rf)/β.' }] },
          { label: 'Market risk premium', value: m - rf, kind: 'pct', mistakes: [] }],
        steps: [{ t: `Premium = (E(R) − Rf) / β = (${pct(er)} − ${pct(rf)}) / ${beta}`, v: p(m - rf) }, { t: 'Rm = Rf + premium', v: p(m) }],
      };
    }
    const b = beta === 1 ? 1.2 : beta, er2 = +(rf + b * (rm - rf)).toFixed(4), f0 = (er2 - b * rm) / (1 - b);
    return {
      text: `<p>Shares in ${f} have a beta of ${b} and an expected return of ${pct(er2)}. The market portfolio is expected to return ${pct(rm)}. If the share is fairly priced, what is the risk-free rate?</p>`,
      how: HOW, vars: `E(R) = ${pct(er2)} · β = ${b} · Rm = ${pct(rm)} · unknown: Rf (it appears twice in the formula)`,
      data: [['Expected return of the share', pct(er2)], ['Beta', b], ['Expected market return', pct(rm)]],
      answers: [{ label: 'Risk-free rate', value: f0, kind: 'pct', mistakes: [{ value: er2 - b * rm, msg: 'Rf appears twice: E(R) = Rf(1 − β) + β·Rm. Divide by (1 − β).' }] }],
      steps: [{ t: 'E(R) = Rf + β(Rm − Rf) = Rf(1 − β) + β·Rm → Rf = (E(R) − β·Rm) / (1 − β)' }, { t: `Rf = (${pct(er2)} − ${b} × ${pct(rm)}) / (1 − ${b})`, v: p(f0) }],
    };
  },
};

export default {
  id: 'l5', n: 5, title: 'Risk, return, diversification and the SML', chapters: 'Ch 11–12 · Lists 5a, 5b',
  recap,
  exercises: [holding, history, geo, realPremium, scenario, portfolio, capm, portBeta, mixRf, backOutRf, capmSolve].map(withHints),
};
