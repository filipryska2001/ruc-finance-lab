// Lecture 9: options, put–call parity, binomial and Black–Scholes (Ch 21).
import { n, s, p, ps } from '../core.js';
import * as F from '../fin.js';
import { firm, person, bs, withHints } from './h.js';

const recap = `
<h3>Option basics</h3>
<div class="formulas">
  <div><b>Call</b>: right to buy at the exercise (strike) price E. Value at expiry = max(S − E, 0). <b>Put</b>: right to sell at E. Value at expiry = max(E − S, 0).</div>
  <div><b>Intrinsic value</b> = what the option would pay if exercised now. <b>Time (speculative) value</b> = option price − intrinsic value.</div>
  <div>In the money: call S &gt; E, put S &lt; E. Out of the money: the opposite. At the money: S = E.</div>
</div>
<h3>Put–call parity</h3>
<div class="formulas">
  <div><b>S + P = C + PV(E)</b>: a share plus a put is worth the same as a call plus the present value of the strike.</div>
  <div>Continuous compounding: PV(E) = E × e<sup>−rT</sup> &nbsp; Excel: <code>=E*EXP(-r*T)</code>. With a rate per period: PV(E) = E / (1 + r)<sup>t</sup>.</div>
  <div>T is in <b>years</b>: 3 months = 0.25, 90 days = 90/365.</div>
  <div>Rearranged: P = C + PV(E) − S; C = S + P − PV(E); S = C + PV(E) − P; PV(E) = S + P − C.</div>
  <div>If the two sides differ there is an arbitrage: buy the cheap side, sell the expensive side, and keep the difference today.</div>
</div>
<h3>One-period binomial model</h3>
<div class="formulas">
  <div>The share goes to S<sub>u</sub> or S<sub>d</sub>. Call payoffs: C<sub>u</sub> = max(S<sub>u</sub> − E, 0), C<sub>d</sub> = max(S<sub>d</sub> − E, 0).</div>
  <div><b>Delta</b> (shares per call) Δ = (C<sub>u</sub> − C<sub>d</sub>) / (S<sub>u</sub> − S<sub>d</sub>). <b>Borrowing</b> B = (Δ × S<sub>d</sub> − C<sub>d</sub>) / (1 + R<sub>f</sub>).</div>
  <div><b>Call value</b> C<sub>0</sub> = Δ × S<sub>0</sub> − B. The probabilities of up and down are not needed.</div>
</div>
<h3>Black–Scholes</h3>
<div class="formulas">
  <div>d<sub>1</sub> = [ln(S/E) + (r + σ²/2) × T] / (σ × √T) &nbsp;&nbsp; d<sub>2</sub> = d<sub>1</sub> − σ × √T</div>
  <div><b>C = S × N(d<sub>1</sub>) − E × e<sup>−rT</sup> × N(d<sub>2</sub>)</b> &nbsp; Excel: <code>=NORMSDIST(d)</code> for N(d), <code>=LN()</code>, <code>=SQRT()</code>, <code>=EXP()</code></div>
  <div>Put: from put–call parity, P = C + E × e<sup>−rT</sup> − S.</div>
  <div>Five inputs only: S (value of the underlying today), E, T (years), r (risk-free, continuous), σ (standard deviation of returns). If a <b>variance</b> is given, σ = √variance. The expected growth of the share is <b>not</b> an input.</div>
</div>
<p class="tip">Name the five inputs before you calculate. Typical traps: time given in months or days, variance instead of standard deviation, and extra information (expected return, past growth) that is not used.</p>
`;

const months = (r) => r.pick([1, 2, 3, 4, 6, 9, 12]);
const mtxt = (m) => (m === 12 ? 'one year' : m === 1 ? 'one month' : `${m} months`);

const parityPut = {
  id: 'parity-put', title: 'Put–call parity: price of the put', ch: 'Ch 21',
  gen(r) {
    const S = r.step(20, 200, 1), E = Math.round(S * r.step(0.9, 1.12, 0.01)), m = months(r), T = m / 12, rf = r.step(0.01, 0.06, 0.002), sig = r.step(0.2, 0.45, 0.05);
    const C = +bs(S, E, rf, sig, T).call.toFixed(2), pvE = E * Math.exp(-rf * T), P = C + pvE - S, f = firm(r);
    return {
      text: `<p>Shares in ${f} trade at ${n(S, 0)}. A call option on the share with an exercise price of ${n(E, 0)} and ${mtxt(m)} to expiry costs ${n(C)}. The risk-free rate is ${ps(rf)} per year, continuously compounded.</p>
<p>What should a put option with the same exercise price and expiry cost?</p>`,
      how: `A call and a put on the same share with the same strike and expiry are tied together by put–call parity: S + P = C + PV(E). Three of the four are known, so rearrange for the put. "Continuously compounded" tells you to discount the strike with e<sup>−rT</sup>.`,
      vars: `S = ${n(S, 0)} (share price today) · E = ${n(E, 0)} (exercise price) · C = ${n(C)} · r = ${ps(rf)} · T = ${m}/12 = ${s(T, 4)} years`,
      data: [['Share price', S], ['Exercise price', E], ['Call price', C], ['Risk-free rate (continuous)', ps(rf)], ['Months to expiry', m]],
      answers: [{ label: 'Put price', value: P, kind: 'money', mistakes: [
        { value: C + E - S, msg: 'Discount the exercise price: it is paid at expiry, so use E × e^(−rT).' },
        { value: C + E * Math.exp(-rf * m) - S, msg: 'T must be in years: months / 12.' },
        { value: S + pvE - C, msg: 'You swapped the share and the call. P = C + PV(E) − S.' },
        { value: C + E / Math.pow(1 + rf, T) - S, msg: 'The rate is continuously compounded: use e^(−rT), not 1/(1 + r)^T.' }] }],
      steps: [
        { t: `PV(E) = ${n(E, 0)} × e^(−${rf} × ${s(T, 4)})`, x: `=${E}*EXP(-${rf}*${m}/12)`, v: n(pvE, 4) },
        { t: `P = C + PV(E) − S = ${n(C)} + ${n(pvE, 4)} − ${n(S, 0)}`, v: n(P) },
      ],
    };
  },
};

const paritySolve = {
  id: 'parity-solve', title: 'Put–call parity: find the missing piece', ch: 'Ch 21',
  gen(r) {
    const S0 = r.step(30, 180, 1), E0 = Math.round(S0 * r.step(0.92, 1.1, 0.01)), m = months(r), T = m / 12, rf = r.step(0.01, 0.06, 0.002), b = bs(S0, E0, rf, r.step(0.2, 0.4, 0.05), T);
    const C = +b.call.toFixed(2), P = +b.put.toFixed(2), disc = Math.exp(-rf * T), f = firm(r), what = r.pick(['C', 'S', 'E']);
    const HOW = `Put–call parity, S + P = C + E × e<sup>−rT</sup>, links four prices. Identify which three you have and solve for the fourth.`;
    const base = [['Risk-free rate (continuous)', ps(rf)], ['Months to expiry', m]];
    if (what === 'C') {
      const v = S0 + P - E0 * disc;
      return {
        text: `<p>A put option on ${f} with an exercise price of ${n(E0, 0)} and ${mtxt(m)} to expiry sells for ${n(P)}. The share itself costs ${n(S0, 0)}, and the continuously compounded risk-free rate is ${ps(rf)} per year. What is the fair price of a call with the same terms?</p>`,
        how: HOW, vars: `S = ${n(S0, 0)} · P = ${n(P)} · E = ${n(E0, 0)} · r = ${ps(rf)} · T = ${s(T, 4)} years · unknown: C`,
        data: [['Share price', S0], ['Exercise price', E0], ['Put price', P], ...base],
        answers: [{ label: 'Call price', value: v, kind: 'money', mistakes: [{ value: S0 + P - E0, msg: 'Discount the exercise price with e^(−rT).' }, { value: P + E0 * disc - S0, msg: 'Signs: C = S + P − PV(E).' }] }],
        steps: [{ t: `PV(E) = ${n(E0, 0)} × e^(−${rf} × ${s(T, 4)})`, v: n(E0 * disc, 4) }, { t: `C = S + P − PV(E) = ${n(S0, 0)} + ${n(P)} − ${n(E0 * disc, 4)}`, v: n(v) }],
      };
    }
    if (what === 'S') {
      const v = C + E0 * disc - P;
      return {
        text: `<p>Options on ${f} with an exercise price of ${n(E0, 0)} and ${mtxt(m)} to expiry are priced at ${n(C)} for the call and ${n(P)} for the put. The continuously compounded risk-free rate is ${ps(rf)} per year. If there is no arbitrage, what must the share price be?</p>`,
        how: HOW, vars: `C = ${n(C)} · P = ${n(P)} · E = ${n(E0, 0)} · r = ${ps(rf)} · T = ${s(T, 4)} years · unknown: S`,
        data: [['Call price', C], ['Put price', P], ['Exercise price', E0], ...base],
        answers: [{ label: 'Share price', value: v, kind: 'money', mistakes: [{ value: C + E0 - P, msg: 'Discount the exercise price with e^(−rT).' }, { value: P + E0 * disc - C, msg: 'Signs: S = C + PV(E) − P.' }] }],
        steps: [{ t: `PV(E) = ${n(E0, 0)} × e^(−${rf} × ${s(T, 4)})`, v: n(E0 * disc, 4) }, { t: `S = C + PV(E) − P = ${n(C)} + ${n(E0 * disc, 4)} − ${n(P)}`, v: n(v) }],
      };
    }
    const v = (S0 + P - C) / disc;
    return {
      text: `<p>Shares in ${f} trade at ${n(S0, 0)}. A call and a put on the share, with the same exercise price and ${mtxt(m)} to expiry, cost ${n(C)} and ${n(P)}. The continuously compounded risk-free rate is ${ps(rf)} per year. What exercise price do the two options have?</p>`,
      how: HOW, vars: `S = ${n(S0, 0)} · C = ${n(C)} · P = ${n(P)} · r = ${ps(rf)} · T = ${s(T, 4)} years · unknown: E (parity gives its present value; move it forward with e<sup>+rT</sup>)`,
      data: [['Share price', S0], ['Call price', C], ['Put price', P], ...base],
      answers: [{ label: 'Exercise price', value: v, kind: 'money', mistakes: [{ value: S0 + P - C, msg: 'That is the present value of the exercise price. Multiply by e^(rT) to get E itself.' }] }],
      steps: [{ t: `PV(E) = S + P − C = ${n(S0, 0)} + ${n(P)} − ${n(C)}`, v: n(S0 + P - C) }, { t: `E = PV(E) × e^(${rf} × ${s(T, 4)})`, v: n(v) }],
    };
  },
};

const parityMonthly = {
  id: 'parity-monthly', title: 'Put–call parity with a monthly interest rate', ch: 'Ch 21',
  gen(r) {
    const S = r.step(30, 150, 1), E = Math.round(S * r.step(1, 1.2, 0.02)), m = r.pick([2, 3, 4, 6, 9]), rm = r.step(0.002, 0.008, 0.001);
    const C = +bs(S, E, 12 * Math.log(1 + rm), 0.3, m / 12).call.toFixed(2), pvE = E / Math.pow(1 + rm, m), P = C + pvE - S, f = firm(r);
    return {
      text: `<p>A share in ${f} sells for ${n(S, 0)}. A ${m}-month call option with an exercise price of ${n(E, 0)} sells for ${n(C)}. The risk-free interest rate is ${ps(rm)} <b>per month</b>.</p>
<p>What is the present value of the exercise price, and what is the price of a ${m}-month put with the same exercise price?</p>`,
      how: `Still put–call parity, S + P = C + PV(E). The only new thing is the discounting: the rate is given per month (ordinary compounding), so PV(E) = E / (1 + r)<sup>months</sup> instead of e<sup>−rT</sup>.`,
      vars: `S = ${n(S, 0)} · E = ${n(E, 0)} · C = ${n(C)} · r = ${ps(rm)} per month · t = ${m} months (rate and time are in the same unit, so no conversion to years)`,
      data: [['Share price', S], ['Exercise price', E], ['Call price', C], ['Risk-free rate per month', ps(rm)], ['Months', m]],
      answers: [
        { label: 'PV of the exercise price', value: pvE, kind: 'money', mistakes: [{ value: E / (1 + rm), msg: `Discount for all ${m} months: (1 + r)^${m}.` }, { value: E * Math.exp(-rm * m / 12), msg: 'The rate is per month, and the time is in months. Do not divide by 12.' }] },
        { label: 'Put price', value: P, kind: 'money', mistakes: [{ value: C + E - S, msg: 'Use the present value of the exercise price.' }] },
      ],
      steps: [
        { t: `PV(E) = ${n(E, 0)} / (1 + ${rm})^${m}`, v: n(pvE, 4) },
        { t: `P = C + PV(E) − S = ${n(C)} + ${n(pvE, 4)} − ${n(S, 0)}`, v: n(P) },
      ],
    };
  },
};

const arbitrage = {
  id: 'arbitrage', title: 'Mispriced options: arbitrage profit', ch: 'Ch 21',
  gen(r) {
    const S = r.step(40, 160, 1), E = Math.round(S * r.step(0.95, 1.08, 0.01)), m = months(r), T = m / 12, rf = r.step(0.01, 0.05, 0.002), b = bs(S, E, rf, 0.3, T);
    const C = +b.call.toFixed(2), fair = C + E * Math.exp(-rf * T) - S, off = r.pick([-1.5, -1, -0.6, 0.6, 1, 1.5]), Pm = Math.max(0.2, +(fair + off).toFixed(2)), profit = Math.abs(Pm - fair), f = firm(r);
    const cheap = Pm < fair;
    return {
      text: `<p>On the options market you see these prices for ${f}: share ${n(S, 0)}, call ${n(C)}, put ${n(Pm)}. Both options have an exercise price of ${n(E, 0)} and expire in ${mtxt(m)}. You can borrow and lend at ${ps(rf)} per year, continuously compounded.</p>
<p>What should the put cost according to put–call parity? How much risk-free profit per share can you lock in today?</p>`,
      how: `Test whether the market prices fit put–call parity. Compute the put price that parity implies and compare with the quoted put. If they differ, buy the cheap side and sell the expensive side; the payoffs at expiry cancel, and the difference is yours today.`,
      vars: `S = ${n(S, 0)} · C = ${n(C)} · quoted P = ${n(Pm)} · E = ${n(E, 0)} · r = ${ps(rf)} · T = ${s(T, 4)} years`,
      data: [['Share price', S], ['Call price', C], ['Put price in the market', Pm], ['Exercise price', E], ['Risk-free rate (continuous)', ps(rf)], ['Months to expiry', m]],
      answers: [
        { label: 'Put price according to parity', value: fair, kind: 'money', mistakes: [{ value: C + E - S, msg: 'Discount the exercise price with e^(−rT).' }] },
        { label: 'Arbitrage profit per share today', value: profit, kind: 'money', mistakes: [] },
      ],
      steps: [
        { t: `Fair put = C + E × e^(−rT) − S = ${n(C)} + ${n(E * Math.exp(-rf * T), 4)} − ${n(S, 0)}`, v: n(fair) },
        { t: `Market put ${n(Pm)} vs fair ${n(fair)}: difference`, v: n(profit) },
        { t: cheap ? `The put is too cheap. Buy the put and the share, sell the call, and borrow PV(E). At expiry the share + put − call is worth exactly E, which repays the loan.` : `The put is too expensive. Sell the put and short the share, buy the call, and lend PV(E). At expiry the positions cancel exactly.` },
      ],
    };
  },
};

const binomial = {
  id: 'binomial', title: 'One-period binomial call', ch: 'Ch 21',
  gen(r) {
    const S = r.step(40, 200, 5), up = r.step(1.15, 1.4, 0.05), dn = r.step(0.7, 0.95, 0.05), rf = r.step(0.02, 0.1, 0.01);
    const Su = Math.round(S * up), Sd = Math.round(S * dn), E = Math.round((Sd + (Su - Sd) * r.step(0.2, 0.7, 0.1)) / 5) * 5 || S, f = firm(r);
    const Cu = Math.max(Su - E, 0), Cd = Math.max(Sd - E, 0), delta = (Cu - Cd) / (Su - Sd), B = (delta * Sd - Cd) / (1 + rf), C0 = delta * S - B;
    const q = r.step(0.4, 0.7, 0.05);
    return {
      text: `<p>Shares in ${f} trade at ${n(S, 0)} today. In one year the price will be either ${n(Su, 0)} or ${n(Sd, 0)}; analysts think the high price has a probability of ${ps(q)}. The risk-free rate is ${ps(rf)} per year. Consider a one-year call option with an exercise price of ${n(E, 0)}.</p>
<p>How many shares are needed to copy one call (the delta)? How much must be borrowed in the copying portfolio? What is the call worth today?</p>`,
      how: `Two possible outcomes → the binomial model. Build a portfolio of Δ shares plus a risk-free loan that pays exactly the same as the call in both outcomes; the call must cost the same as that portfolio. The stated probability is <b>not used</b>: the price follows from copying, not from expectations.`,
      vars: `S<sub>0</sub> = ${n(S, 0)} · S<sub>u</sub> = ${n(Su, 0)}, S<sub>d</sub> = ${n(Sd, 0)} · E = ${n(E, 0)} · R<sub>f</sub> = ${ps(rf)} (one period, ordinary compounding) · C<sub>u</sub> = max(${n(Su, 0)} − ${n(E, 0)}, 0), C<sub>d</sub> = max(${n(Sd, 0)} − ${n(E, 0)}, 0) · the ${ps(q)} probability is a distractor`,
      data: [['Share price today', S], ['High price', Su], ['Low price', Sd], ['Probability of high price', ps(q)], ['Risk-free rate', ps(rf)], ['Exercise price', E]],
      answers: [
        { label: 'Delta (shares per call)', value: delta, kind: 'num', mistakes: [{ value: (Su - Sd) / (Cu - Cd), msg: 'Upside down: Δ = (Cu − Cd) / (Su − Sd).' }] },
        { label: 'Amount borrowed', value: B, kind: 'money', mistakes: [{ value: delta * Sd - Cd, msg: 'That is what is repaid in one year. Discount it one year at the risk-free rate.' }] },
        { label: 'Call value today', value: C0, kind: 'money', mistakes: [
          { value: (q * Cu + (1 - q) * Cd) / (1 + rf), msg: 'You used the analysts\' probability. Option pricing does not use it: copy the option with shares and borrowing instead.' },
          { value: Math.max(S - E, 0), msg: 'That is the intrinsic value today. The option is worth more because of what can happen during the year.' },
          { value: delta * S - (delta * Sd - Cd), msg: 'Discount the loan repayment to today before subtracting.' }] },
      ],
      steps: [
        { t: `Call payoffs: up = max(${n(Su, 0)} − ${n(E, 0)}, 0) = ${n(Cu, 0)}; down = max(${n(Sd, 0)} − ${n(E, 0)}, 0) = ${n(Cd, 0)}` },
        { t: `Δ = (${n(Cu, 0)} − ${n(Cd, 0)}) / (${n(Su, 0)} − ${n(Sd, 0)})`, v: s(delta, 4) },
        { t: `Borrow B = (Δ × S<sub>d</sub> − C<sub>d</sub>) / (1 + R<sub>f</sub>) = (${s(delta, 4)} × ${n(Sd, 0)} − ${n(Cd, 0)}) / ${1 + rf}`, v: n(B) },
        { t: `C<sub>0</sub> = Δ × S<sub>0</sub> − B = ${s(delta, 4)} × ${n(S, 0)} − ${n(B)}`, v: n(C0) },
      ],
    };
  },
};

function bsSteps(S, E, rf, sig, T, b, Stxt = n(S, S % 1 ? 2 : 0), Etxt = n(E, E % 1 ? 2 : 0)) {
  return [
    { t: `d1 = [ln(${Stxt}/${Etxt}) + (${rf} + ${s(sig, 4)}²/2) × ${s(T, 4)}] / (${s(sig, 4)} × √${s(T, 4)})`, x: `=(LN(S/E)+(r+sigma^2/2)*T)/(sigma*SQRT(T))`, v: s(b.d1, 4) },
    { t: `d2 = d1 − σ√T = ${s(b.d1, 4)} − ${s(sig * Math.sqrt(T), 4)}`, v: s(b.d2, 4) },
    { t: `N(d1) = ${s(b.n1, 4)}, N(d2) = ${s(b.n2, 4)}`, x: '=NORMSDIST(d1) and =NORMSDIST(d2)' },
    { t: `C = S × N(d1) − E × e^(−rT) × N(d2) = ${Stxt} × ${s(b.n1, 4)} − ${Etxt} × ${s(Math.exp(-rf * T), 4)} × ${s(b.n2, 4)}`, v: n(b.call) },
  ];
}

const blackScholes = {
  id: 'black-scholes', title: 'Black–Scholes: call and put', ch: 'Ch 21',
  gen(r) {
    const S = r.step(20, 150, 0.5), E = Math.round(S * r.step(0.85, 1.15, 0.05)), days = r.chance(0.4), m = months(r), d = r.pick([30, 45, 60, 90, 120, 180, 199]);
    const T = days ? d / 365 : m / 12, rf = r.step(0.01, 0.07, 0.005), sig = r.step(0.15, 0.55, 0.05), b = bs(S, E, rf, sig, T), f = firm(r);
    const wrongT = bs(S, E, rf, sig, days ? d : m);
    return {
      text: `<p>Shares in ${f} trade at ${n(S)}. You want to value a European call option with an exercise price of ${n(E, 0)} that expires in ${days ? d + ' days' : mtxt(m)}. The risk-free rate is ${ps(rf)} per year (continuously compounded) and the standard deviation of the share's returns is ${ps(sig)} per year.</p>
<p>Calculate d<sub>1</sub>, d<sub>2</sub>, the value of the call, and the value of a put with the same terms. Use NORMSDIST for N(d).</p>`,
      how: `"Value an option" with a volatility and a continuous risk-free rate → Black–Scholes. Name the five inputs (S, E, T, r, σ), compute d1 and d2, look up N(d1) and N(d2), then the call formula. The put comes from put–call parity.`,
      vars: `S = ${n(S)} · E = ${n(E, 0)} · T = ${days ? `${d}/365` : `${m}/12`} = ${s(T, 4)} years · r = ${ps(rf)} · σ = ${ps(sig)} (already a standard deviation)`,
      data: [['Share price S', S], ['Exercise price E', E], [days ? 'Days to expiry' : 'Months to expiry', days ? d : m], ['Risk-free rate r', ps(rf)], ['Standard deviation', ps(sig)]],
      answers: [
        { label: 'd1', value: b.d1, kind: 'num', mistakes: [
          { value: wrongT.d1, msg: `T must be in years: ${days ? 'days / 365' : 'months / 12'}.` },
          { value: (Math.log(S / E) + (rf + sig / 2) * T) / (sig * Math.sqrt(T)), msg: 'Square the standard deviation in the numerator: (r + σ²/2).' },
          { value: (Math.log(E / S) + (rf + sig * sig / 2) * T) / (sig * Math.sqrt(T)), msg: 'It is ln(S/E): share price on top.' }] },
        { label: 'd2', value: b.d2, kind: 'num', mistakes: [{ value: b.d1 - sig, msg: 'd2 = d1 − σ × √T. Do not forget √T.' }] },
        { label: 'Call value', value: b.call, kind: 'money', mistakes: [
          { value: S * b.n1 - E * b.n2, msg: 'Discount the exercise price: E × e^(−rT) × N(d2).' },
          { value: wrongT.call, msg: 'T must be in years.' }] },
        { label: 'Put value', value: b.put, kind: 'money', mistakes: [{ value: b.call + E - S, msg: 'Parity uses the present value of E: P = C + E × e^(−rT) − S.' }] },
      ],
      steps: [...bsSteps(S, E, rf, sig, T, b), { t: `P = C + E × e^(−rT) − S = ${n(b.call)} + ${n(E * Math.exp(-rf * T), 4)} − ${n(S)}`, v: n(b.put) }],
    };
  },
};

const realOption = {
  id: 'real-option', title: 'A real option with information you do not need', ch: 'Ch 21 · exam style',
  gen(r) {
    const S = r.step(0.8, 12, 0.1), E = +(S * r.step(0.95, 1.2, 0.05)).toFixed(2), T = r.pick([1, 2, 3]), rf = r.step(0.01, 0.06, 0.005), sig = r.step(0.1, 0.35, 0.05), gr = r.step(0.06, 0.15, 0.01), who = person(r);
    const thing = r.pick(['a plot of building land', 'a small vineyard', 'an old warehouse by the harbour', 'a forest property']);
    const b = bs(S, E, rf, sig, T), wrong = bs(S, E, gr, sig, T), ST = +(S * r.pick([0.7, 0.8, 1.3, 1.5])).toFixed(2), payoff = Math.max(ST - E, 0);
    return {
      text: `<p>${who} is offered an option to buy ${thing}. The property is worth ${s(S, 2)} million today. The option gives the right to buy it for ${s(E, 2)} million in exactly ${T === 1 ? 'one year' : T + ' years'}. Property values in the area have risen by ${ps(gr)} a year on average, with a standard deviation of ${ps(sig)} per year. The risk-free rate is ${ps(rf)}, continuously compounded.</p>
<p>(a) What is the option worth today (in millions)? (b) If the property turns out to be worth ${s(ST, 2)} million at expiry and ${who} paid the price from (a), what is the profit or loss (in millions)?</p>`,
      how: `A right to buy something at a fixed price on a future date is a <b>call option</b>, even when the "share" is a property. Use Black–Scholes with the property value as S and the purchase price as E. The historical growth rate is not an input: Black–Scholes only uses S, E, T, r and σ.`,
      vars: `S = ${s(S, 2)} (value today) · E = ${s(E, 2)} (agreed purchase price) · T = ${T} · r = ${ps(rf)} · σ = ${ps(sig)} · the ${ps(gr)} average growth is <b>not used</b>`,
      data: [['Value today (m)', S], ['Purchase price in the option (m)', E], ['Years', T], ['Average yearly growth', ps(gr)], ['Standard deviation', ps(sig)], ['Risk-free rate', ps(rf)], ['Value at expiry (m)', ST]],
      answers: [
        { label: 'Option value today (millions)', value: b.call, kind: 'num', mistakes: [
          { value: wrong.call, msg: 'You used the historical growth rate as the interest rate. Black–Scholes uses the risk-free rate; the expected growth of the asset does not enter.' },
          { value: Math.max(S - E, 0), msg: 'That is only the intrinsic value. Use Black–Scholes to include the time value.' },
          { value: b.put, msg: 'That is the put value. A right to buy is a call.' }] },
        { label: 'Profit or loss at expiry (millions)', value: payoff - b.call, kind: 'num', mistakes: [
          { value: ST - E - b.call, msg: 'If the property is worth less than the purchase price the option is simply not used. The loss is limited to the price paid for the option.' },
          { value: payoff, msg: 'Subtract what was paid for the option.' }] },
      ],
      steps: [...bsSteps(S, E, rf, sig, T, b, s(S, 2), s(E, 2)),
        { t: `At expiry: payoff = max(${s(ST, 2)} − ${s(E, 2)}, 0) = ${s(payoff, 2)}${payoff === 0 ? ' (the option is not exercised)' : ''}; profit = ${s(payoff, 2)} − ${s(b.call, 4)}`, v: s(payoff - b.call, 4) }],
    };
  },
};

const execOptions = {
  id: 'executive-options', title: 'Executive share options (variance given)', ch: 'Ch 21',
  gen(r) {
    const S = r.step(15, 120, 0.5), T = r.int(3, 7), rf = r.step(0.01, 0.06, 0.005), sig0 = r.step(0.18, 0.4, 0.01), vr = +(sig0 * sig0).toFixed(4), sig = Math.sqrt(vr), N = r.step(0.1, 3, 0.1) * 1e6, f = firm(r);
    const b = bs(S, S, rf, sig, T), wrong = bs(S, S, rf, vr, T);
    return {
      text: `<p>The new CEO of ${f} receives ${n(N, 0)} share options as part of the pay package. The options are granted at the money: the exercise price equals today's share price of ${n(S)}. They can be exercised in ${T} years. The risk-free rate is ${ps(rf)} (continuously compounded) and the <b>variance</b> of the share's yearly returns is ${vr}.</p>
<p>What is one option worth, and what is the total value of the grant?</p>`,
      how: `Employee share options are call options, valued with Black–Scholes. Two things to notice in the text: "at the money" means E = S, so ln(S/E) = 0; and the text gives a <b>variance</b>, while the formula needs the standard deviation σ = √variance.`,
      vars: `S = E = ${n(S)} · T = ${T} · r = ${ps(rf)} · σ² = ${vr} → σ = √${vr} = ${s(sig, 4)} · number of options = ${n(N, 0)}`,
      data: [['Share price', S], ['Exercise price', S], ['Years', T], ['Risk-free rate', ps(rf)], ['Variance of returns', vr], ['Number of options', N]],
      answers: [
        { label: 'Value of one option', value: b.call, kind: 'money', mistakes: [{ value: wrong.call, msg: 'The number given is the variance. Take the square root to get σ before using it in d1 and d2.' }, { value: 0, msg: 'At the money the intrinsic value is zero, but the option still has time value. Use Black–Scholes.' }] },
        { label: 'Total value of the grant', value: b.call * N, kind: 'money', mistakes: [] },
      ],
      steps: [{ t: `σ = √${vr}`, v: s(sig, 4) }, ...bsSteps(S, S, rf, sig, T, b), { t: `Total = ${n(b.call)} × ${n(N, 0)}`, v: n(b.call * N) }],
    };
  },
};

const intrinsic = {
  id: 'intrinsic', title: 'Intrinsic value and time value', ch: 'Ch 21',
  gen(r) {
    const S = r.step(30, 150, 1), Ec = S + r.pick([-12, -8, -5, 4, 7]), Ep = S + r.pick([-7, -4, 5, 8, 12]), b1 = bs(S, Ec, 0.03, 0.3, 0.5), b2 = bs(S, Ep, 0.03, 0.3, 0.5);
    const C = +b1.call.toFixed(2), P = +b2.put.toFixed(2), ic = Math.max(S - Ec, 0), ip = Math.max(Ep - S, 0), f = firm(r);
    return {
      text: `<p>Shares in ${f} trade at ${n(S, 0)}. A call with an exercise price of ${n(Ec, 0)} costs ${n(C)}, and a put with an exercise price of ${n(Ep, 0)} costs ${n(P)}. Both expire in six months.</p>
<p>For each option, what is the intrinsic value and the time value?</p>`,
      how: `Split each option price into two parts. Intrinsic value = what you would get by exercising right now (never negative): a call gains when S is above E, a put when S is below E. Time value = price − intrinsic value: what buyers pay for the chance that things improve before expiry.`,
      vars: `S = ${n(S, 0)} · call: E = ${n(Ec, 0)}, price ${n(C)} (${S > Ec ? 'in' : 'out of'} the money) · put: E = ${n(Ep, 0)}, price ${n(P)} (${S < Ep ? 'in' : 'out of'} the money)`,
      data: [['Share price', S], ['Call exercise price', Ec], ['Call price', C], ['Put exercise price', Ep], ['Put price', P]],
      answers: [
        { label: 'Intrinsic value of the call', value: ic, kind: 'money', mistakes: [{ value: S - Ec, msg: 'Intrinsic value cannot be negative. If exercising would lose money, it is 0.' }, { value: Math.max(Ec - S, 0), msg: 'A call is the right to buy: it has intrinsic value when S is above E.' }] },
        { label: 'Time value of the call', value: C - ic, kind: 'money', mistakes: [{ value: C - (S - Ec), msg: 'Use an intrinsic value of 0 when the option is out of the money.' }] },
        { label: 'Intrinsic value of the put', value: ip, kind: 'money', mistakes: [{ value: Ep - S, msg: 'Intrinsic value cannot be negative.' }, { value: Math.max(S - Ep, 0), msg: 'A put is the right to sell: it has intrinsic value when S is below E.' }] },
        { label: 'Time value of the put', value: P - ip, kind: 'money', mistakes: [] },
      ],
      steps: [
        { t: `Call: intrinsic = max(${n(S, 0)} − ${n(Ec, 0)}, 0)`, v: n(ic) },
        { t: `Call: time value = ${n(C)} − ${n(ic)}`, v: n(C - ic) },
        { t: `Put: intrinsic = max(${n(Ep, 0)} − ${n(S, 0)}, 0)`, v: n(ip) },
        { t: `Put: time value = ${n(P)} − ${n(ip)}`, v: n(P - ip) },
      ],
    };
  },
};

export default {
  id: 'l9', n: 9, title: 'Options: put–call parity, binomial, Black–Scholes', chapters: 'Ch 21 · List 9b',
  recap,
  exercises: [intrinsic, parityPut, paritySolve, parityMonthly, arbitrage, binomial, blackScholes, realOption, execOptions].map(withHints),
};
