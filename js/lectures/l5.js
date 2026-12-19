// Lecture 5: capital market history (Ch 11) and risk, return and the SML (Ch 12).
import { n, s, p, ps } from '../core.js';
import { sum, table, firm, firms2, person, withHints } from './h.js';
import REFS from '../refs/l5.js';

const recap = `
<h3>Chapter 11: Returns from history</h3>
<div class="formulas">
  <div><b>Return over a period</b> = (P<sub>1</sub> − P<sub>0</sub> + D) / P<sub>0</sub>. P<sub>0</sub> is the price you paid, P<sub>1</sub> is the price now, D is the dividend you received. It has two parts: capital-gains yield (price change) + dividend yield (cash received).</div>
  <div><b>Arithmetic mean</b> (the plain average) = add all the returns and divide by how many there are, T. &nbsp; Excel: <code>=AVERAGE(range)</code></div>
  <div><b>Sample variance</b> (how much the returns jump around) = Σ(R − mean)² / (T − 1) &nbsp; Excel: <code>=VAR(range)</code>. <b>Standard deviation</b> = √variance: <code>=STDEV(range)</code></div>
  <div><b>Geometric mean</b> = [(1 + R<sub>1</sub>)(1 + R<sub>2</sub>)…(1 + R<sub>T</sub>)]<sup>1/T</sup> − 1. This is what you really earned per year. It is never higher than the arithmetic mean.</div>
  <div><b>Real return</b> (return after inflation) = (1 + R)/(1 + h) − 1, where h is inflation. <b>Risk premium</b> (the extra return for taking risk) = return − risk-free return (Treasury bills).</div>
</div>
<h3>Chapter 12: Expected returns and the CAPM</h3>
<div class="formulas">
  <div><b>Expected return</b> from scenarios: E(R) = Σ p<sub>s</sub> × R<sub>s</sub>. Multiply each possible return by its probability and add them up.</div>
  <div><b>Variance</b> from scenarios: σ² = Σ p<sub>s</sub> × (R<sub>s</sub> − E(R))². Here you weight by the probabilities. You do not divide by T − 1. Standard deviation σ = √σ².</div>
  <div><b>Portfolio</b> (several investments held together): return in each state = Σ w<sub>i</sub> × R<sub>i,s</sub>, where w is the share of your money in each investment. Then treat the portfolio like one asset. E(R<sub>p</sub>) = Σ w<sub>i</sub> E(R<sub>i</sub>). But σ<sub>p</sub> is <i>not</i> the weighted average of the σ's.</div>
  <div><b>CAPM / SML</b>: E(R) = R<sub>f</sub> + β × (E(R<sub>m</sub>) − R<sub>f</sub>). R<sub>f</sub> is the risk-free rate, R<sub>m</sub> is the return on the whole market, and β (beta) says how strongly the share moves with the market. The bracket is the <b>market risk premium</b>. It is also the slope of the SML (the line that shows the fair return for each beta).</div>
  <div><b>Portfolio beta</b>: β<sub>p</sub> = Σ w<sub>i</sub> β<sub>i</sub>. The risk-free asset has β = 0. The market has β = 1.</div>
  <div><b>Over or undervalued?</b> If the expected return is above the CAPM return, the share lies above the SML. It is cheap (undervalued), so buy. If it is below, the share is expensive (overvalued).</div>
  <div><b>Two correctly priced assets</b> give the same reward for each unit of risk: (R<sub>1</sub> − R<sub>f</sub>)/β<sub>1</sub> = (R<sub>2</sub> − R<sub>f</sub>)/β<sub>2</sub>. Solve this for R<sub>f</sub>. The ratio itself is the market risk premium.</div>
  <div>Only <b>systematic</b> risk (market risk, measured by β) is rewarded. Unsystematic risk (risk of one single firm) disappears when you spread your money over many shares.</div>
</div>
<p class="tip">A list of past yearly returns is history: divide by T − 1. Scenarios with probabilities are about the future: weight by the probabilities. Mixing these two up is the most common mistake in this lecture.</p>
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
      text: `<p>Shares in ${f} gave these returns, year by year:</p>${table(['Year', ...a.map((_, i) => y0 + i)], [['Return', ...a.map(pct)]])}
<p>What was the average return? What was the variance of the returns, and what was the standard deviation?</p>`,
      how: `You have a list of <b>past</b> returns. That is a sample, so use the sample formulas. The mean (average) is the sum divided by T, the number of years. The variance shows how far the returns are from the mean: square each distance, add them up and divide by T − 1. The standard deviation is the square root of the variance. There are no probabilities in this problem.`,
      vars: `T = ${k} (the number of yearly returns) · R<sub>t</sub> = the return of each year, written as a decimal (8% is 0.08) · you divide by T − 1 = ${k - 1}`,
      data: a.map((x, i) => [`Return ${y0 + i}`, pct(x)]),
      answers: [
        { label: 'Average return', value: m, kind: 'pct', mistakes: [] },
        { label: 'Variance (as a decimal, e.g. 0.0321)', value: v, kind: 'num', dp: 4, mistakes: [
          { value: pvar(a), msg: `You divided by T = ${k}. These are past returns (a sample), so you must divide by T − 1 = ${k - 1}. In Excel use VAR, not VARP.` },
          { value: v * 10000, msg: 'You used whole percentages (8 instead of 0.08). That makes the variance 10,000 times too big. Use decimals, or type the returns with a % sign.' },
          { value: sd, msg: 'This is the standard deviation. The variance is the standard deviation squared.' }] },
        { label: 'Standard deviation', value: sd, kind: 'pct', mistakes: [
          { value: Math.sqrt(pvar(a)), msg: `You divided by T. These are past returns, so divide by T − 1 = ${k - 1}. In Excel that is STDEV.` },
          { value: v, msg: 'This is the variance. Take the square root to get the standard deviation.' }] },
      ],
      steps: [
        { t: `First find the mean (the plain average). Add the returns and divide by the number of years: (${a.map(pct).join(' + ')}) / ${k}`, x: `=AVERAGE(B1:B${k})`, v: p(m) },
        { t: `Next see how far each year is from the mean. Take each return minus the mean and square it: ${a.map((x) => s((x - m) ** 2, 5)).join(', ')}. Added together this is ${s(v * (k - 1), 5)}` },
        { t: `The variance is that sum divided by T − 1, because these are past returns (a sample): ${s(v * (k - 1), 5)} / (${k} − 1)`, x: `=VAR(B1:B${k})`, v: s(v, 5) },
        { t: 'The standard deviation is the square root of the variance. It shows the risk in the same unit as the returns (percent).', x: `=STDEV(B1:B${k})`, v: p(sd) },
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
<p>What is the arithmetic average return? What is the geometric average return? How much is the investment worth now?</p>`,
      how: `There are two kinds of average here. The arithmetic average is the plain average of the yearly returns. It is the best guess for one typical year. The geometric average is the one steady yearly growth rate that gives the same end value. To find it, you multiply the growth factors (1 + R) of all years, take the T-th root and subtract 1.`,
      vars: `T = ${k} years · the growth factors (1 + R) are ${a.map((x) => s(1 + x, 2)).join(' × ')} · the amount at the start is ${n(V, 0)}`,
      data: [['Invested', V], ...a.map((x, i) => [`Return year ${i + 1}`, pct(x)])],
      answers: [
        { label: 'Arithmetic average', value: m, kind: 'pct', mistakes: [{ value: g, msg: 'This is the geometric average. The arithmetic average is simpler: add the returns and divide by the number of years.' }] },
        { label: 'Geometric average', value: g, kind: 'pct', mistakes: [
          { value: m, msg: 'This is the arithmetic average. For the geometric average, multiply the (1 + R) factors, take the T-th root and subtract 1.' },
          { value: prod - 1, msg: `This is the total return over all ${k} years. You want the return per year. Take the ${k}th root of ${s(prod, 4)} first, then subtract 1.` }] },
        { label: 'Value today', value: V * prod, kind: 'money', mistakes: [{ value: V * Math.pow(1 + m, k), msg: 'You let the money grow at the arithmetic average. That gives too high a number. Use the real yearly returns, one after the other (or the geometric average).' }] },
      ],
      steps: [
        { t: `The arithmetic average is the plain average. Add the returns and divide by the number of years: (${a.map(pct).join(' + ')}) / ${k}`, v: p(m) },
        { t: `Now see how the money really grew. Each year it is multiplied by (1 + R). Multiply all the factors: ${a.map((x) => s(1 + x, 2)).join(' × ')} = ${s(prod, 4)}` },
        { t: `The geometric average is the steady yearly rate that gives the same total growth. Take the ${k}th root and subtract 1: ${s(prod, 4)}^(1/${k}) − 1`, v: p(g) },
        { t: `The value today is the starting amount times the total growth factor: ${n(V, 0)} × ${s(prod, 4)}`, v: n(V * prod) },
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
      text: `<p>Over the last ${k} years a share index returned ${a.map(pct).join(', ')}. In the same years, prices in the shops rose by ${pct(h)} per year on average (inflation). Treasury bills, which are safe government paper, returned ${pct(tb)} per year on average.</p>
<p>What was the average nominal return? What was the average real return? What was the average risk premium on shares?</p>`,
      how: `You compare the share return with three different things. The nominal return is the plain average, as it is. The real return shows how much more you can <b>buy</b>, so it removes <b>inflation</b>. Use the Fisher formula: you divide, you do not subtract. The risk premium is the extra return compared with a <b>safe</b> investment (Treasury bills). That one is a simple subtraction.`,
      vars: `R = the average of the ${k} returns (the nominal return) · h = inflation = ${pct(h)} · the risk-free return = Treasury bills = ${pct(tb)}`,
      data: [...a.map((x, i) => [`Return year ${i + 1}`, pct(x)]), ['Inflation', pct(h)], ['Treasury bill return', pct(tb)]],
      answers: [
        { label: 'Average nominal return', value: m, kind: 'pct', mistakes: [] },
        { label: 'Average real return', value: real, kind: 'pct', mistakes: [
          { value: m - h, msg: 'You subtracted inflation (R − h). That is only a rough shortcut. The exact Fisher formula is (1 + R)/(1 + h) − 1.' },
          { value: (1 + m) / (1 + tb) - 1, msg: 'You used the Treasury bill return. The real return removes inflation, so divide by (1 + inflation).' }] },
        { label: 'Average risk premium', value: prem, kind: 'pct', mistakes: [
          { value: m - h, msg: 'You subtracted inflation. The risk premium compares shares with the safe investment, so subtract the Treasury bill return.' },
          { value: real - tb, msg: 'You mixed a real return with a nominal one. Compare like with like: average nominal return − Treasury bill return.' }] },
      ],
      steps: [
        { t: `The nominal return is the plain average of the yearly returns: (${a.map(pct).join(' + ')}) / ${k}`, v: p(m) },
        { t: `The real return removes inflation. Divide the growth of your money by the growth of prices: (1 + ${s(m, 4)}) / (1 + ${h}) − 1`, v: p(real) },
        { t: `The risk premium is the extra return over the safe investment. Subtract the Treasury bill return: ${p(m)} − ${pct(tb)}`, v: p(prem) },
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
      text: `<p>One year ago ${who} bought ${N} shares in ${f} at ${n(P0)} each. During the year each share paid a dividend of ${n(D)}. Today the share trades at ${n(P1)}.</p>
<p>What was the dividend yield? What was the capital-gains yield? What was the total return in percent, and what was the total gain in money?</p>`,
      how: `A return over one year has two parts. The first part is the cash you received (the dividend). The second part is the change in the price (the capital gain or loss). You measure both against the price you <b>paid at the start</b>.`,
      vars: `P<sub>0</sub> = the price paid one year ago = ${n(P0)} · P<sub>1</sub> = the price today = ${n(P1)} · D = the dividend per share = ${n(D)} · number of shares = ${N} (you only need it for the gain in money)`,
      data: [['Shares', N], ['Purchase price', P0], ['Dividend per share', D], ['Price today', P1]],
      answers: [
        { label: 'Dividend yield', value: D / P0, kind: 'pct', mistakes: [{ value: D / P1, msg: 'You divided by today\'s price. Divide by the price at the start of the year, because that is what was paid.' }] },
        { label: 'Capital-gains yield', value: P1 / P0 - 1, kind: 'pct', mistakes: [{ value: 1 - P0 / P1, msg: 'You divided by today\'s price. Divide the price change by the starting price.' }] },
        { label: 'Total return', value: (P1 - P0 + D) / P0, kind: 'pct', mistakes: [] },
        { label: 'Total gain in money', value: N * (P1 - P0 + D), kind: 'money', mistakes: [{ value: N * (P1 - P0), msg: 'You only counted the price change. Add the dividends that were received too.' }, { value: P1 - P0 + D, msg: `This is the gain for one share. Multiply by ${N} shares.` }] },
      ],
      steps: [
        { t: `The dividend yield is the cash received compared with the price paid: ${n(D)} / ${n(P0)}`, v: p(D / P0) },
        { t: `The capital-gains yield is the price change compared with the price paid: (${n(P1)} − ${n(P0)}) / ${n(P0)}`, v: p(P1 / P0 - 1) },
        { t: 'The total return is the two parts added together.', v: p((P1 - P0 + D) / P0) },
        { t: `The gain in money is the gain per share times the number of shares: ${N} × (${n(P1)} − ${n(P0)} + ${n(D)})`, v: n(N * (P1 - P0 + D)) },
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
      text: `<p>An analyst has made a forecast for the shares of ${f} for next year. It shows what the return will be in each state of the economy, and how likely each state is:</p>${table(['State of the economy', 'Probability', 'Return'], names.map((nm, i) => [nm, pr[i], pct(x[i])]))}
<p>What is the expected return? What is the variance, and what is the standard deviation?</p>`,
      how: `These are <b>possible future</b> results with probabilities. They are not past data. So you weight every step by the probability. Expected return: multiply each return by its probability and add them up. Variance: take each return minus the expected return, square it, multiply by the probability and add them up. Do not divide by T − 1 here.`,
      vars: `p<sub>s</sub> = the probability of each state (${pr.join(', ')}; together they are 1) · R<sub>s</sub> = the return in that state`,
      data: [['State', 'Probability', 'Return'], ...names.map((nm, i) => [nm, pr[i], pct(x[i])])],
      answers: [
        { label: 'Expected return', value: m, kind: 'pct', mistakes: [{ value: eq, msg: 'You took the plain average, as if all states were equally likely. Multiply each return by its probability and add them up.' }] },
        { label: 'Variance (as a decimal, 4 decimals)', value: v, kind: 'num', dp: 4, mistakes: [
          { value: svar(x), msg: 'You divided by T − 1. That is the formula for past returns. With scenarios, multiply each squared distance by its probability and add them up.' },
          { value: pvar(x), msg: 'You gave every state the same weight. Multiply each squared distance by the probability of that state.' },
          { value: v * 10000, msg: 'You used whole percentages (8 instead of 0.08). That makes the variance 10,000 times too big. Use decimals.' }] },
        { label: 'Standard deviation', value: sd, kind: 'pct', mistakes: [{ value: v, msg: 'This is the variance. Take the square root to get the standard deviation.' }, { value: Math.sqrt(svar(x)), msg: 'Do not use STDEV here, because it ignores the probabilities. Multiply each squared distance by its probability, add them up, and then take the square root.' }] },
      ],
      steps: [
        { t: `The expected return is the average you expect, where likely states count more. Multiply each return by its probability and add: ${pr.map((q, i) => `${q} × ${pct(x[i])}`).join(' + ')}`, v: p(m) },
        { t: `The variance shows how far the returns can be from the expected return. For each state take (return − expected return), square it and multiply by the probability. Then add: ${pr.map((q, i) => `${q} × (${s(x[i], 2)} − ${s(m, 4)})²`).join(' + ')}`, v: s(v, 5) },
        { t: 'The standard deviation is the square root of the variance. It shows the risk in percent.', v: p(sd) },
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
      text: `<p>${who} holds a portfolio (several shares held together). ${pct(w[0])} of the money is in share A, ${pct(w[1])} in share B and ${pct(w[2])} in share C. The forecasts for next year are:</p>
${table(['State', 'Probability', 'A', 'B', 'C'], names.map((nm, i) => [nm, pr[i], pct(R[0][i]), pct(R[1][i]), pct(R[2][i])]))}
<p>What is the portfolio's return in a ${names[0].toLowerCase()}? What is its expected return, and what is its standard deviation?</p>`,
      how: `First turn the three shares into one. In each state, the portfolio return is the weighted average of the three returns. The weights are the shares of money in A, B and C. Now you have one return per state, just like for a single share. Then use the scenario formulas: weight by the probabilities to get the expected return and the variance.`,
      vars: `w = ${w.join(', ')} are the portfolio weights (how the money is split between the shares) · p = ${pr.join(', ')} are the probabilities (how likely each state is). These are two different things. Do not mix them up.`,
      data: [['State', 'Probability', 'A', 'B', 'C'], ...names.map((nm, i) => [nm, pr[i], pct(R[0][i]), pct(R[1][i]), pct(R[2][i])]), ['Weights', '', w[0], w[1], w[2]]],
      answers: [
        { label: `Portfolio return in a ${names[0].toLowerCase()}`, value: rp[0], kind: 'pct', mistakes: [{ value: mean([R[0][0], R[1][0], R[2][0]]), msg: 'You took the plain average of the three returns. The money is not split equally, so multiply each return by its portfolio weight.' }] },
        { label: 'Expected portfolio return', value: m, kind: 'pct', mistakes: [{ value: mean(rp), msg: 'You took the plain average over the states. Multiply the portfolio return in each state by the probability of that state.' }] },
        { label: 'Portfolio standard deviation', value: sd, kind: 'pct', mistakes: [
          { value: wsd, msg: 'You took the weighted average of the three standard deviations. That is too high, because the shares do not all move the same way (diversification). First find the portfolio return in each state. Then find the variance of those returns.' },
          { value: v, msg: 'This is the variance. Take the square root to get the standard deviation.' },
          { value: Math.sqrt(svar(rp)), msg: 'You divided by T − 1. With scenarios you multiply each squared distance by its probability instead.' }] },
      ],
      steps: [
        { t: `First find the portfolio return in each state. Multiply each share's return by its weight and add: ${w[0]} × A + ${w[1]} × B + ${w[2]} × C. This gives ${rp.map((x, i) => `${names[i]} ${p(x)}`).join(', ')}`, v: `${p(rp[0])} in a ${names[0].toLowerCase()}` },
        { t: `The expected portfolio return: multiply the return in each state by its probability and add: ${pr.map((q, i) => `${q} × ${p(rp[i])}`).join(' + ')}`, v: p(m) },
        { t: `The variance: for each state take (portfolio return − expected return), square it and multiply by the probability. Then add: ${pr.map((q, i) => `${q} × (${s(rp[i], 4)} − ${s(m, 4)})²`).join(' + ')}`, v: s(v, 5) },
        { t: 'The standard deviation is the square root of the variance.', v: p(sd) },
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
      text: `<p>An analyst follows two shares. The table shows the return she herself expects next year, and each share's beta:</p>${table(['Share', 'Forecast return', 'Beta'], [[fa, pct(ea), ba], [fb, pct(eb), bb]])}
<p>Government bills are safe and yield ${pct(rf)}. The market portfolio (all shares together) is expected to return ${pct(rm)}.</p>
<p>What return does the CAPM require for each share? What is the market risk premium? For each share, also give forecast − required. A positive number means the share is undervalued (cheap).</p>`,
      how: `The question "what return is fair for a share with this risk?" is answered by the CAPM: R = R<sub>f</sub> + β × (R<sub>m</sub> − R<sub>f</sub>). Start with the safe rate. Then add beta times the extra return of the market. After that, compare with the analyst's forecast. If she expects more than the CAPM requires, the share is cheap (undervalued, above the SML line).`,
      vars: `R<sub>f</sub> = the risk-free rate = ${pct(rf)} (government bills) · R<sub>m</sub> = the expected return of the market = ${pct(rm)}. This is a return, <i>not</i> the premium. · market risk premium = R<sub>m</sub> − R<sub>f</sub> · β = the beta of each share · the forecast returns do <b>not</b> go into the CAPM formula. You only compare with them at the end.`,
      data: [['Share', 'Forecast', 'Beta'], ['A: ' + fa, pct(ea), ba], ['B: ' + fb, pct(eb), bb], ['Risk-free rate', pct(rf)], ['Market return', pct(rm)]],
      answers: [
        { label: `Required return, ${fa}`, value: reqA, kind: 'pct', mistakes: [
          { value: rf + ba * rm, msg: 'You multiplied beta by the whole market return. Beta must be multiplied by the market risk premium, which is the market return minus the risk-free rate.' },
          { value: ba * (rm - rf), msg: 'You forgot the risk-free rate at the start. The formula is risk-free rate + beta × premium.' }] },
        { label: `Required return, ${fb}`, value: reqB, kind: 'pct', mistakes: [{ value: rf + bb * rm, msg: 'You multiplied beta by the whole market return. Beta must be multiplied by the market risk premium (market return − risk-free rate).' }] },
        { label: 'Market risk premium', value: rm - rf, kind: 'pct', mistakes: [{ value: rm, msg: 'This is the market return. The premium is only the part above the risk-free rate, so subtract the risk-free rate.' }] },
        { label: `Forecast − required, ${fa}`, value: ea - reqA, kind: 'pct', mistakes: [{ value: reqA - ea, msg: 'You subtracted the wrong way round. Take the forecast minus the required return.' }] },
        { label: `Forecast − required, ${fb}`, value: eb - reqB, kind: 'pct', mistakes: [{ value: reqB - eb, msg: 'You subtracted the wrong way round. Take the forecast minus the required return.' }] },
      ],
      steps: [
        { t: `First find the market risk premium. It is the extra return of the market over the safe rate: ${pct(rm)} − ${pct(rf)}`, v: p(rm - rf) },
        { t: `Required return for ${fa}: start with the safe rate and add beta times the premium: ${pct(rf)} + ${ba} × ${pct(rm - rf)}`, v: p(reqA) },
        { t: `Do the same for ${fb}: ${pct(rf)} + ${bb} × ${pct(rm - rf)}`, v: p(reqB) },
        { t: `Now compare. ${fa}: the forecast is ${pct(ea)} and the required return is ${p(reqA)}. So the share is <b>${ea > reqA ? 'undervalued' : 'overvalued'}</b> (it lies ${ea > reqA ? 'above' : 'below'} the SML). Forecast − required = ${pct(ea)} − ${p(reqA)}`, v: p(ea - reqA) },
        { t: `${fb}: the forecast is ${pct(eb)} and the required return is ${p(reqB)}. So the share is <b>${eb > reqB ? 'undervalued' : 'overvalued'}</b>. Forecast − required = ${pct(eb)} − ${p(reqB)}`, v: p(eb - reqB) },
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
      text: `<p>${who} has invested money like this:</p>${table(['Investment', 'Amount', 'Beta'], names.map((nm, i) => [nm, n(amounts[i], 0), i === 3 ? '?' : betas[i]]))}
<p>The risk-free rate is ${pct(rf)} and the market risk premium is ${pct(mrp)}.</p>
<p>What is the beta of the whole portfolio? What return does the CAPM expect for the portfolio? Is the portfolio more or less risky than the market?</p>`,
      how: `The beta of a portfolio is the weighted average of the betas. The weight of each investment is its share of the total <b>money</b>. You must know two betas by heart: a risk-free asset (like Treasury bills) has β = 0, and the market has β = 1. When you have the portfolio beta, put it into the CAPM to get the expected return.`,
      vars: `w<sub>i</sub> = amount in one investment / total amount (the total is ${n(tot, 0)}) · β of Treasury bills = 0 · R<sub>f</sub> = ${pct(rf)} · market risk premium = ${pct(mrp)}. This already is R<sub>m</sub> − R<sub>f</sub>, so do not subtract R<sub>f</sub> again.`,
      data: [['Investment', 'Amount', 'Beta'], ...names.map((nm, i) => [nm, amounts[i], i === 3 ? '' : betas[i]]), ['Risk-free rate', pct(rf)], ['Market risk premium', pct(mrp)]],
      answers: [
        { label: 'Portfolio beta', value: bp, kind: 'num', mistakes: [
          { value: mean(betas.slice(0, 3)), msg: 'You took the plain average of the three share betas. Weight each beta by the amount invested. Also include the Treasury bills, with a beta of 0.' },
          { value: sum(amounts.slice(0, 3).map((a, i) => a * betas[i])) / sum(amounts.slice(0, 3)), msg: 'You left the Treasury bills out. They are part of the portfolio. Their beta is 0, but their amount still counts in the total you divide by.' },
          { value: mean(betas), msg: 'You gave all four investments the same weight. Weight each beta by the amount invested.' }] },
        { label: 'Expected return of the portfolio', value: er, kind: 'pct', mistakes: [{ value: rf + bp * (mrp - rf), msg: 'You subtracted the risk-free rate from the premium. The market risk premium already is R<sub>m</sub> − R<sub>f</sub>, so use it as it is.' }] },
      ],
      steps: [
        { t: `First find the weights. Divide each amount by the total of ${n(tot, 0)}: ${w.map((x, i) => `${names[i]} ${p(x)}`).join(', ')}` },
        { t: `The portfolio beta is each weight times its beta, added together. Treasury bills have beta 0: ${w.map((x, i) => `${s(x, 4)} × ${betas[i]}`).join(' + ')}`, v: s(bp, 4) },
        { t: `Put the portfolio beta into the CAPM. Start with the safe rate and add beta times the premium: ${pct(rf)} + ${s(bp, 4)} × ${pct(mrp)}`, v: p(er) },
        { t: `The beta is ${bp > 1 ? 'above' : 'below'} 1. So the portfolio has ${bp > 1 ? 'more' : 'less'} market risk than the market itself, and its expected return is ${bp > 1 ? 'above' : 'below'} the market's ${p(rf + mrp)}.` },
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
      text: `<p>Shares in ${f} have an expected return of ${pct(er)} and a beta of ${beta}. The risk-free rate is ${pct(rf)}. You build a portfolio from this share and the risk-free asset (a safe investment).</p>
<p>(a) What part of the portfolio must be in ${f} to get a portfolio beta of ${target}? (b) What is the expected return of that portfolio? (c) What is the slope of the security market line (SML) that this share implies?</p>`,
      how: `You mix one risky share with the safe asset. The beta and the expected return of the mix are both weighted averages. The safe asset has β = 0, so the portfolio beta is simply w × β, where w is the part of the money in the share. The slope of the SML is the extra return you get for each unit of beta: (E(R) − R<sub>f</sub>) / β.`,
      vars: `w = the part of the money in the share (this is what you look for) · β = the share's beta = ${beta} · E(R) = the share's expected return = ${pct(er)} · R<sub>f</sub> = ${pct(rf)} · the beta you want for the portfolio = ${target}${w > 1 ? ' · a weight above 100% means you borrow money at the risk-free rate and put it in the share too' : ''}`,
      data: [['Expected return of the share', pct(er)], ['Beta of the share', beta], ['Risk-free rate', pct(rf)], ['Target portfolio beta', target]],
      answers: [
        { label: `Weight in ${f}`, value: w, kind: 'pct', mistakes: [{ value: 1 - w, msg: 'This is the part in the risk-free asset. The question asks for the part in the share.' }, { value: target * beta, msg: 'You multiplied. The portfolio beta is w × β, so w = the beta you want / the share\'s beta.' }] },
        { label: 'Expected return of the portfolio', value: w * er + (1 - w) * rf, kind: 'pct', mistakes: [{ value: w * er, msg: 'You only counted the share. The rest of the money, (1 − w), earns the risk-free rate (or costs it, if you borrow). Add (1 − w) × R<sub>f</sub>.' }] },
        { label: 'Slope of the SML', value: slope, kind: 'pct', mistakes: [{ value: er / beta, msg: 'You divided the whole return by beta. Subtract the risk-free rate first: (E(R) − R<sub>f</sub>) / β.' }, { value: er - rf, msg: 'This is the share\'s risk premium. Divide it by the share\'s beta to get the premium for one unit of beta.' }] },
      ],
      steps: [
        { t: `The safe asset has beta 0, so the portfolio beta is w × ${beta} + (1 − w) × 0. Set it equal to ${target} and solve for w: w = ${target} / ${beta}`, v: p(w) },
        { t: `The expected return is the weighted average of the share's return and the safe rate: ${s(w, 4)} × ${pct(er)} + (${s(1 - w, 4)}) × ${pct(rf)}`, v: p(w * er + (1 - w) * rf) },
        { t: `The slope is the extra return per unit of beta: (${pct(er)} − ${pct(rf)}) / ${beta}. This slope is the market risk premium.`, v: p(slope) },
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
      text: `<p>Two shares are both correctly priced according to the CAPM. ${fa} has a beta of ${b1} and an expected return of ${pct(e1)}. ${fb} has a beta of ${b2} and an expected return of ${pct(e2)}.</p>
<p>What is the market risk premium? What is the risk-free rate? What is the expected return on the market?</p>`,
      how: `"Correctly priced" means that both shares lie on the same straight line, the SML. Two points are enough to find a straight line. The slope of the line is the market risk premium: the difference in returns divided by the difference in betas. The line starts at the risk-free rate (where beta is 0).`,
      vars: `Point 1: β = ${b1}, E(R) = ${pct(e1)} · Point 2: β = ${b2}, E(R) = ${pct(e2)} · you look for R<sub>f</sub> (where the line starts) and R<sub>m</sub> − R<sub>f</sub> (the slope) · the market has β = 1`,
      data: [['Share', 'Beta', 'Expected return'], [fa, b1, pct(e1)], [fb, b2, pct(e2)]],
      answers: [
        { label: 'Market risk premium', value: prem, kind: 'pct', mistakes: [{ value: e1 - e2, msg: 'This is only the difference in returns. Divide it by the difference in betas to get the premium for one unit of beta.' }] },
        { label: 'Risk-free rate', value: rf2, kind: 'pct', mistakes: [] },
        { label: 'Expected market return', value: rf2 + prem, kind: 'pct', mistakes: [{ value: prem, msg: 'This is the premium. The market has β = 1, so the market return is the risk-free rate plus the premium.' }] },
      ],
      steps: [
        { t: `The premium is the slope of the line. Divide the difference in returns by the difference in betas: (${pct(e1)} − ${pct(e2)}) / (${b1} − ${b2})`, v: p(prem) },
        { t: `Now use the CAPM for share 1 and solve for the risk-free rate: R<sub>f</sub> = E(R<sub>1</sub>) − β<sub>1</sub> × premium = ${pct(e1)} − ${b1} × ${p(prem)}`, v: p(rf2) },
        { t: `The market has beta 1, so the market return is the risk-free rate plus the premium.`, v: p(rf2 + prem) },
      ],
    };
  },
};

const capmSolve = {
  id: 'capm-solve', title: 'CAPM: solve for the missing piece', ch: 'Ch 12',
  gen(r) {
    const rf = r.step(0.015, 0.05, 0.005), rm = +(rf + r.step(0.04, 0.08, 0.005)).toFixed(4), beta = r.step(0.5, 1.9, 0.05), f = firm(r);
    const er = +(rf + beta * (rm - rf)).toFixed(4), what = r.pick(['beta', 'rm', 'rf']);
    const HOW = `This is the CAPM formula, E(R) = R<sub>f</sub> + β × (R<sub>m</sub> − R<sub>f</sub>). It has four parts: the share's return, the risk-free rate, beta and the market return. The text gives you three of them. First decide which number is which. Then move the formula around to find the fourth.`;
    if (what === 'beta') {
      const b = (er - rf) / (rm - rf);
      return {
        text: `<p>Investors expect a return of ${pct(er)} from shares in ${f}, and the share is fairly priced. Risk-free bonds pay ${pct(rf)}. The market as a whole is expected to give ${pct(rm)}. What must the share's beta be?</p>`,
        how: HOW, vars: `E(R) = the share's expected return = ${pct(er)} · R<sub>f</sub> = the risk-free rate = ${pct(rf)} · R<sub>m</sub> = the market return = ${pct(rm)} · you look for β`,
        data: [['Expected return of the share', pct(er)], ['Risk-free rate', pct(rf)], ['Expected market return', pct(rm)]],
        answers: [{ label: 'Beta', value: b, kind: 'num', mistakes: [{ value: er / rm, msg: 'You divided the two returns directly. First subtract the risk-free rate from both: β = (E(R) − R<sub>f</sub>) / (R<sub>m</sub> − R<sub>f</sub>).' }, { value: (er - rf) / rm, msg: 'You divided by the whole market return. Divide by the market risk premium, which is R<sub>m</sub> − R<sub>f</sub>.' }] }],
        steps: [{ t: `Beta is the share's extra return divided by the market's extra return. "Extra" means above the risk-free rate: β = (E(R) − R<sub>f</sub>) / (R<sub>m</sub> − R<sub>f</sub>) = (${pct(er)} − ${pct(rf)}) / (${pct(rm)} − ${pct(rf)})`, v: s(b, 4) }],
      };
    }
    if (what === 'rm') {
      const m = rf + (er - rf) / beta;
      return {
        text: `<p>Shares in ${f} have a beta of ${beta} and are expected to return ${pct(er)}. The risk-free rate is ${pct(rf)}. The share is fairly priced. What is the expected return on the market, and what is the market risk premium?</p>`,
        how: HOW, vars: `E(R) = the share's expected return = ${pct(er)} · β = ${beta} · R<sub>f</sub> = the risk-free rate = ${pct(rf)} · you look for R<sub>m</sub>`,
        data: [['Expected return of the share', pct(er)], ['Beta', beta], ['Risk-free rate', pct(rf)]],
        answers: [
          { label: 'Expected market return', value: m, kind: 'pct', mistakes: [{ value: (er - rf) / beta, msg: 'This is the market risk premium. Add the risk-free rate to get the market return.' }, { value: er / beta, msg: 'You divided the whole return by beta. Take the risk-free rate out first: R<sub>m</sub> = R<sub>f</sub> + (E(R) − R<sub>f</sub>)/β.' }] },
          { label: 'Market risk premium', value: m - rf, kind: 'pct', mistakes: [] }],
        steps: [{ t: `The share's extra return over the safe rate is beta times the premium. So divide the extra return by beta to get the premium: (E(R) − R<sub>f</sub>) / β = (${pct(er)} − ${pct(rf)}) / ${beta}`, v: p(m - rf) }, { t: 'The market return is the risk-free rate plus the premium.', v: p(m) }],
      };
    }
    const b = beta === 1 ? 1.2 : beta, er2 = +(rf + b * (rm - rf)).toFixed(4), f0 = (er2 - b * rm) / (1 - b);
    return {
      text: `<p>Shares in ${f} have a beta of ${b} and an expected return of ${pct(er2)}. The market portfolio is expected to return ${pct(rm)}. The share is fairly priced. What is the risk-free rate?</p>`,
      how: HOW, vars: `E(R) = the share's expected return = ${pct(er2)} · β = ${b} · R<sub>m</sub> = the market return = ${pct(rm)} · you look for R<sub>f</sub>. Note that R<sub>f</sub> is in the formula twice.`,
      data: [['Expected return of the share', pct(er2)], ['Beta', b], ['Expected market return', pct(rm)]],
      answers: [{ label: 'Risk-free rate', value: f0, kind: 'pct', mistakes: [{ value: er2 - b * rm, msg: 'You stopped one step too early. R<sub>f</sub> is in the formula twice: E(R) = R<sub>f</sub> × (1 − β) + β × R<sub>m</sub>. So you must also divide by (1 − β).' }] }],
      steps: [{ t: 'R<sub>f</sub> is in the formula twice, so first collect it in one place: E(R) = R<sub>f</sub> + β(R<sub>m</sub> − R<sub>f</sub>) = R<sub>f</sub>(1 − β) + β·R<sub>m</sub>. Then R<sub>f</sub> = (E(R) − β·R<sub>m</sub>) / (1 − β)' }, { t: `Put in the numbers: R<sub>f</sub> = (${pct(er2)} − ${b} × ${pct(rm)}) / (1 − ${b})`, v: p(f0) }],
    };
  },
};

export default {
  id: 'l5', n: 5, title: 'Risk, return, diversification and the SML', chapters: 'Ch 11–12 · Lists 5a, 5b',
  recap,
  exercises: [holding, history, geo, realPremium, scenario, portfolio, capm, portBeta, mixRf, backOutRf, capmSolve].map((e) => withHints(e, REFS)),
};
