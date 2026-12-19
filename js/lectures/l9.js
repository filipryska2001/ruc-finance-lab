// Lecture 9: options, put–call parity, binomial and Black–Scholes (Ch 21).
import { n, s, p, ps } from '../core.js';
import * as F from '../fin.js';
import { firm, person, bs, withHints } from './h.js';
import REFS from '../refs/l9.js';

const recap = `
<h3>Option basics</h3>
<div class="formulas">
  <div>An <b>option</b> is a right, not a duty. You pay a price for it today (the premium). Later you choose if you want to use it.</div>
  <div><b>Call</b>: the right to <b>buy</b> a share at a fixed price E (the exercise price, also called the strike). Value at expiry = max(S − E, 0). You use it only if the share price S is above E.</div>
  <div><b>Put</b>: the right to <b>sell</b> a share at the fixed price E. Value at expiry = max(E − S, 0). You use it only if the share price S is below E.</div>
  <div><b>Intrinsic value</b> = what the option would pay if you used it right now. It is never below 0. <b>Time value</b> = option price − intrinsic value. It is what people pay for the chance that things get better before expiry.</div>
  <div>"In the money" means using the option now would pay something: call when S &gt; E, put when S &lt; E. "Out of the money" is the opposite. "At the money" means S = E.</div>
</div>
<h3>Put–call parity</h3>
<div class="formulas">
  <div><b>S + P = C + PV(E)</b>. In words: a share plus a put costs the same as a call plus the money you must set aside today to pay E at expiry.</div>
  <div>PV(E) is the present value of E (what E is worth today). With continuous compounding: PV(E) = E × e<sup>−rT</sup> &nbsp; Excel: <code>=E*EXP(-r*T)</code>. With a rate per period: PV(E) = E / (1 + r)<sup>t</sup>.</div>
  <div>T is counted in <b>years</b>: 3 months = 3/12 = 0.25, and 90 days = 90/365.</div>
  <div>Move the letters around to find the one you miss: P = C + PV(E) − S; C = S + P − PV(E); S = C + PV(E) − P; PV(E) = S + P − C.</div>
  <div>If the two sides are not equal, there is free money (an arbitrage): buy the cheap side, sell the expensive side, and keep the difference today.</div>
</div>
<h3>One-period binomial model</h3>
<div class="formulas">
  <div>The share can end at only two prices: a high one S<sub>u</sub> or a low one S<sub>d</sub>. First find what the call pays in each case: C<sub>u</sub> = max(S<sub>u</sub> − E, 0) and C<sub>d</sub> = max(S<sub>d</sub> − E, 0).</div>
  <div><b>Delta</b> (how many shares copy one call): Δ = (C<sub>u</sub> − C<sub>d</sub>) / (S<sub>u</sub> − S<sub>d</sub>).</div>
  <div><b>Loan</b> (how much you borrow to copy the call): B = (Δ × S<sub>d</sub> − C<sub>d</sub>) / (1 + R<sub>f</sub>).</div>
  <div><b>Call value today</b>: C<sub>0</sub> = Δ × S<sub>0</sub> − B. You do not need the chances of up and down.</div>
</div>
<h3>Black–Scholes</h3>
<div class="formulas">
  <div>Step 1: d<sub>1</sub> = [ln(S/E) + (r + σ²/2) × T] / (σ × √T). Step 2: d<sub>2</sub> = d<sub>1</sub> − σ × √T.</div>
  <div>Step 3: look up N(d<sub>1</sub>) and N(d<sub>2</sub>) with <code>=NORMSDIST(d)</code>. Step 4: <b>C = S × N(d<sub>1</sub>) − E × e<sup>−rT</sup> × N(d<sub>2</sub>)</b>. Other Excel functions you need: <code>=LN()</code>, <code>=SQRT()</code>, <code>=EXP()</code>.</div>
  <div>Put: use put–call parity, P = C + E × e<sup>−rT</sup> − S.</div>
  <div>The formula uses only five numbers: S (what the asset is worth today), E (the exercise price), T (time in years), r (the risk-free rate, continuous) and σ (the standard deviation of the returns, a measure of how much the price jumps around).</div>
  <div>If the text gives a <b>variance</b>, take the square root first: σ = √variance. How fast the share is expected to grow is <b>not</b> used.</div>
</div>
<p class="tip">Write down the five numbers S, E, T, r and σ before you calculate. Watch out for three traps: time given in months or days, a variance in place of a standard deviation, and extra numbers (expected return, past growth) that you do not need.</p>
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
      how: `You know the price of a call and want the price of a put on the same share, with the same exercise price and the same expiry. These two prices are tied together by put–call parity: S + P = C + PV(E). You know three of the four parts, so you can solve for the put. The words "continuously compounded" tell you how to find PV(E), the value today of the exercise price: E × e<sup>−rT</sup>.`,
      vars: `S = ${n(S, 0)} (the share price today) · E = ${n(E, 0)} (the exercise price, the fixed price in the option) · C = ${n(C)} (the price of the call) · r = ${ps(rf)} (the risk-free rate) · T = ${m}/12 = ${s(T, 4)} years (the time to expiry) · P = the put price you are looking for`,
      data: [['Share price', S], ['Exercise price', E], ['Call price', C], ['Risk-free rate (continuous)', ps(rf)], ['Months to expiry', m]],
      answers: [{ label: 'Put price', value: P, kind: 'money', mistakes: [
        { value: C + E - S, msg: 'You used the exercise price E as it is. But E is paid later, at expiry, so it is worth less today. Use its present value: E × e^(−rT).' },
        { value: C + E * Math.exp(-rf * m) - S, msg: 'You used the number of months as T. The rate is per year, so the time must be in years too: T = months / 12.' },
        { value: S + pvE - C, msg: 'You mixed up the share and the call. The call is added and the share is subtracted: P = C + PV(E) − S.' },
        { value: C + E / Math.pow(1 + rf, T) - S, msg: 'The text says the rate is continuously compounded. Then you discount with e^(−rT), not with 1/(1 + r)^T.' }] }],
      steps: [
        { t: `First find what the exercise price is worth today, because it is only paid at expiry. Time in years is ${m}/12 = ${s(T, 4)}. PV(E) = ${n(E, 0)} × e^(−${rf} × ${s(T, 4)})`, x: `=${E}*EXP(-${rf}*${m}/12)`, v: n(pvE, 4) },
        { t: `Then use put–call parity, solved for the put: P = C + PV(E) − S = ${n(C)} + ${n(pvE, 4)} − ${n(S, 0)}`, v: n(P) },
      ],
    };
  },
};

const paritySolve = {
  id: 'parity-solve', title: 'Put–call parity: find the missing piece', ch: 'Ch 21',
  gen(r) {
    const S0 = r.step(30, 180, 1), E0 = Math.round(S0 * r.step(0.92, 1.1, 0.01)), m = months(r), T = m / 12, rf = r.step(0.01, 0.06, 0.002), b = bs(S0, E0, rf, r.step(0.2, 0.4, 0.05), T);
    const C = +b.call.toFixed(2), P = +b.put.toFixed(2), disc = Math.exp(-rf * T), f = firm(r), what = r.pick(['C', 'S', 'E']);
    const HOW = `A call, a put, the share and the exercise price always fit together in one formula, put–call parity: S + P = C + E × e<sup>−rT</sup>. Find out which three of the four you have. Then move the letters around to get the one that is missing.`;
    const base = [['Risk-free rate (continuous)', ps(rf)], ['Months to expiry', m]];
    if (what === 'C') {
      const v = S0 + P - E0 * disc;
      return {
        text: `<p>A put option on ${f} with an exercise price of ${n(E0, 0)} and ${mtxt(m)} to expiry sells for ${n(P)}. The share itself costs ${n(S0, 0)}, and the continuously compounded risk-free rate is ${ps(rf)} per year. What is the fair price of a call with the same terms?</p>`,
        how: HOW, vars: `S = ${n(S0, 0)} (share price) · P = ${n(P)} (put price) · E = ${n(E0, 0)} (exercise price) · r = ${ps(rf)} (risk-free rate) · T = ${m}/12 = ${s(T, 4)} years · you are looking for C, the call price`,
        data: [['Share price', S0], ['Exercise price', E0], ['Put price', P], ...base],
        answers: [{ label: 'Call price', value: v, kind: 'money', mistakes: [{ value: S0 + P - E0, msg: 'You used the exercise price E as it is. It is paid later, so first find its value today: E × e^(−rT).' }, { value: P + E0 * disc - S0, msg: 'The plus and minus signs are mixed up. The share and the put are added, and the value today of E is subtracted: C = S + P − PV(E).' }] }],
        steps: [{ t: `First find what the exercise price is worth today: PV(E) = ${n(E0, 0)} × e^(−${rf} × ${s(T, 4)})`, v: n(E0 * disc, 4) }, { t: `Then solve put–call parity for the call: C = S + P − PV(E) = ${n(S0, 0)} + ${n(P)} − ${n(E0 * disc, 4)}`, v: n(v) }],
      };
    }
    if (what === 'S') {
      const v = C + E0 * disc - P;
      return {
        text: `<p>Options on ${f} with an exercise price of ${n(E0, 0)} and ${mtxt(m)} to expiry are priced at ${n(C)} for the call and ${n(P)} for the put. The continuously compounded risk-free rate is ${ps(rf)} per year. If there is no arbitrage, what must the share price be?</p>`,
        how: HOW, vars: `C = ${n(C)} (call price) · P = ${n(P)} (put price) · E = ${n(E0, 0)} (exercise price) · r = ${ps(rf)} (risk-free rate) · T = ${m}/12 = ${s(T, 4)} years · you are looking for S, the share price`,
        data: [['Call price', C], ['Put price', P], ['Exercise price', E0], ...base],
        answers: [{ label: 'Share price', value: v, kind: 'money', mistakes: [{ value: C + E0 - P, msg: 'You used the exercise price E as it is. It is paid later, so first find its value today: E × e^(−rT).' }, { value: P + E0 * disc - C, msg: 'The plus and minus signs are mixed up. The call and the value today of E are added, and the put is subtracted: S = C + PV(E) − P.' }] }],
        steps: [{ t: `First find what the exercise price is worth today: PV(E) = ${n(E0, 0)} × e^(−${rf} × ${s(T, 4)})`, v: n(E0 * disc, 4) }, { t: `Then solve put–call parity for the share: S = C + PV(E) − P = ${n(C)} + ${n(E0 * disc, 4)} − ${n(P)}`, v: n(v) }],
      };
    }
    const v = (S0 + P - C) / disc;
    return {
      text: `<p>Shares in ${f} trade at ${n(S0, 0)}. A call and a put on the share, with the same exercise price and ${mtxt(m)} to expiry, cost ${n(C)} and ${n(P)}. The continuously compounded risk-free rate is ${ps(rf)} per year. What exercise price do the two options have?</p>`,
      how: HOW, vars: `S = ${n(S0, 0)} (share price) · C = ${n(C)} (call price) · P = ${n(P)} (put price) · r = ${ps(rf)} (risk-free rate) · T = ${m}/12 = ${s(T, 4)} years · you are looking for E, the exercise price. Parity first gives you the value of E today. Multiply that by e<sup>rT</sup> to get E itself.`,
      data: [['Share price', S0], ['Call price', C], ['Put price', P], ...base],
      answers: [{ label: 'Exercise price', value: v, kind: 'money', mistakes: [{ value: S0 + P - C, msg: 'That is what the exercise price is worth today (its present value). The exercise price itself is paid at expiry, so it is a bit bigger: multiply by e^(rT).' }] }],
      steps: [{ t: `Solve put–call parity for the value today of the exercise price: PV(E) = S + P − C = ${n(S0, 0)} + ${n(P)} − ${n(C)}`, v: n(S0 + P - C) }, { t: `E is paid at expiry, so move that value forward in time: E = PV(E) × e^(${rf} × ${s(T, 4)})`, v: n(v) }],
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
      how: `This is put–call parity again: S + P = C + PV(E). Only one thing is different. The interest rate is given per month, with ordinary (not continuous) compounding. So you find the value today of the exercise price like this: PV(E) = E / (1 + r)<sup>months</sup>. You do not use e<sup>−rT</sup> here.`,
      vars: `S = ${n(S, 0)} (share price) · E = ${n(E, 0)} (exercise price) · C = ${n(C)} (call price) · r = ${ps(rm)} per month · t = ${m} months. The rate is per month and the time is in months, so they already fit. Do not change the time to years.`,
      data: [['Share price', S], ['Exercise price', E], ['Call price', C], ['Risk-free rate per month', ps(rm)], ['Months', m]],
      answers: [
        { label: 'PV of the exercise price', value: pvE, kind: 'money', mistakes: [{ value: E / (1 + rm), msg: `You moved the money back only one month. There are ${m} months until expiry, so divide by (1 + r)^${m}.` }, { value: E * Math.exp(-rm * m / 12), msg: 'You changed the months to years and used e. Here the rate is already per month, so keep the time in months and divide by (1 + r)^months.' }] },
        { label: 'Put price', value: P, kind: 'money', mistakes: [{ value: C + E - S, msg: 'You used the exercise price as it is. It is paid later, so use what it is worth today: the present value you found in the first answer.' }] },
      ],
      steps: [
        { t: `First find what the exercise price is worth today. It is paid in ${m} months, so move it back ${m} months: PV(E) = ${n(E, 0)} / (1 + ${rm})^${m}`, v: n(pvE, 4) },
        { t: `Then use put–call parity, solved for the put: P = C + PV(E) − S = ${n(C)} + ${n(pvE, 4)} − ${n(S, 0)}`, v: n(P) },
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
      how: `Check if the prices in the market fit together. Use put–call parity to find what the put <b>should</b> cost. Then compare with what the put costs in the market. If the two numbers are different, someone can earn money with no risk (this is called arbitrage). The profit per share is the difference between the two put prices.`,
      vars: `S = ${n(S, 0)} (share price) · C = ${n(C)} (call price) · P in the market = ${n(Pm)} (only used for the comparison at the end) · E = ${n(E, 0)} (exercise price) · r = ${ps(rf)} (risk-free rate) · T = ${m}/12 = ${s(T, 4)} years`,
      data: [['Share price', S], ['Call price', C], ['Put price in the market', Pm], ['Exercise price', E], ['Risk-free rate (continuous)', ps(rf)], ['Months to expiry', m]],
      answers: [
        { label: 'Put price according to parity', value: fair, kind: 'money', mistakes: [{ value: C + E - S, msg: 'You used the exercise price E as it is. It is paid later, so first find its value today: E × e^(−rT).' }] },
        { label: 'Arbitrage profit per share today', value: profit, kind: 'money', mistakes: [] },
      ],
      steps: [
        { t: `Find what the put should cost with put–call parity. The value today of E is ${n(E, 0)} × e^(−${rf} × ${s(T, 4)}) = ${n(E * Math.exp(-rf * T), 4)}. Fair put = C + PV(E) − S = ${n(C)} + ${n(E * Math.exp(-rf * T), 4)} − ${n(S, 0)}`, v: n(fair) },
        { t: `Compare with the market. The put costs ${n(Pm)} in the market and should cost ${n(fair)}. The profit per share is the difference between the two`, v: n(profit) },
        { t: cheap ? `The put is too cheap in the market. So you buy the put and the share, sell the call, and borrow the value today of E. At expiry your share, put and sold call are together worth exactly E. That pays back the loan, and you keep the profit from today.` : `The put is too expensive in the market. So you sell the put, sell the share short (sell a borrowed share), buy the call, and put the value today of E in the bank. At expiry everything cancels out, and you keep the profit from today.` },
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
      how: `The share can end at only two prices. That is the sign of the binomial model. The idea is to copy the call: you buy some shares (Δ of them) and borrow some money, so that this package pays exactly the same as the call in both cases. Then the call must cost the same as the package. The chance of the high price given in the text is <b>not used</b>.`,
      vars: `S<sub>0</sub> = ${n(S, 0)} (share price today) · S<sub>u</sub> = ${n(Su, 0)} (the high price) · S<sub>d</sub> = ${n(Sd, 0)} (the low price) · E = ${n(E, 0)} (exercise price) · R<sub>f</sub> = ${ps(rf)} (risk-free rate for the one year, ordinary compounding) · C<sub>u</sub> = max(${n(Su, 0)} − ${n(E, 0)}, 0) is what the call pays at the high price · C<sub>d</sub> = max(${n(Sd, 0)} − ${n(E, 0)}, 0) is what it pays at the low price · the ${ps(q)} chance is there to trick you, leave it out`,
      data: [['Share price today', S], ['High price', Su], ['Low price', Sd], ['Probability of high price', ps(q)], ['Risk-free rate', ps(rf)], ['Exercise price', E]],
      answers: [
        { label: 'Delta (shares per call)', value: delta, kind: 'num', mistakes: [{ value: (Su - Sd) / (Cu - Cd), msg: 'You turned the fraction upside down. The difference between the two call payoffs goes on top, and the difference between the two share prices goes below: Δ = (Cu − Cd) / (Su − Sd).' }] },
        { label: 'Amount borrowed', value: B, kind: 'money', mistakes: [{ value: delta * Sd - Cd, msg: 'That is the amount you pay back in one year. The question asks how much you borrow today. Divide by (1 + risk-free rate) to move it back one year.' }] },
        { label: 'Call value today', value: C0, kind: 'money', mistakes: [
          { value: (q * Cu + (1 - q) * Cd) / (1 + rf), msg: 'You used the chance of the high price from the text. You do not need it to price an option. Copy the call with shares and a loan: C = Δ × S − loan.' },
          { value: Math.max(S - E, 0), msg: 'That is what the call would pay if you used it today (the intrinsic value). The call is worth more than that, because the share price can still go up during the year.' },
          { value: delta * S - (delta * Sd - Cd), msg: 'You subtracted the amount paid back in one year. Subtract the loan as it is today: first divide the payback by (1 + risk-free rate).' }] },
      ],
      steps: [
        { t: `First find what the call pays in each case. High price: max(${n(Su, 0)} − ${n(E, 0)}, 0) = ${n(Cu, 0)}. Low price: max(${n(Sd, 0)} − ${n(E, 0)}, 0) = ${n(Cd, 0)}` },
        { t: `Find how many shares copy one call. Divide the gap between the two call payoffs by the gap between the two share prices: Δ = (${n(Cu, 0)} − ${n(Cd, 0)}) / (${n(Su, 0)} − ${n(Sd, 0)})`, v: s(delta, 4) },
        { t: `Find the loan. In the low case the shares are worth Δ × S<sub>d</sub>, but the call only pays C<sub>d</sub>. The loan payback must take away the rest, and you divide by (1 + R<sub>f</sub>) to get the amount today: B = (${s(delta, 4)} × ${n(Sd, 0)} − ${n(Cd, 0)}) / ${1 + rf}`, v: n(B) },
        { t: `The call costs the same as the package of shares minus the loan: C<sub>0</sub> = Δ × S<sub>0</sub> − B = ${s(delta, 4)} × ${n(S, 0)} − ${n(B)}`, v: n(C0) },
      ],
    };
  },
};

// Tx and sigx: how T and σ are written in the Excel formula (for example 90/365 or SQRT(0.09)).
const xn = (v) => String(+(+v).toFixed(8));
function bsSteps(S, E, rf, sig, T, b, Stxt = n(S, S % 1 ? 2 : 0), Etxt = n(E, E % 1 ? 2 : 0), Tx = xn(T), sigx = xn(sig)) {
  return [
    { t: `Step 1, find d1. Put S, E, r, σ and T (in years) into the formula: d1 = [ln(${Stxt}/${Etxt}) + (${rf} + ${s(sig, 4)}²/2) × ${s(T, 4)}] / (${s(sig, 4)} × √${s(T, 4)})`, x: `=(LN(${xn(S)}/${xn(E)})+(${xn(rf)}+${sigx}^2/2)*${Tx})/(${sigx}*SQRT(${Tx}))`, v: s(b.d1, 4) },
    { t: `Step 2, find d2. Take d1 and subtract σ × √T: d2 = ${s(b.d1, 4)} − ${s(sig * Math.sqrt(T), 4)}`, v: s(b.d2, 4) },
    { t: `Step 3, turn d1 and d2 into N(d1) and N(d2) with the normal distribution function: N(d1) = ${s(b.n1, 4)} and N(d2) = ${s(b.n2, 4)}. For N(d2) type <code>=NORMSDIST(${s(b.d2, 4)})</code>. For N(d1)`, x: `=NORMSDIST(${s(b.d1, 4)})` },
    { t: `Step 4, the call value. Here e^(−rT) = ${s(Math.exp(-rf * T), 4)} moves the exercise price back to today: C = S × N(d1) − E × e^(−rT) × N(d2) = ${Stxt} × ${s(b.n1, 4)} − ${Etxt} × ${s(Math.exp(-rf * T), 4)} × ${s(b.n2, 4)}`, v: n(b.call) },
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
      how: `You must find what an option is worth, and the text gives a standard deviation and a continuously compounded risk-free rate. That is the sign for the Black–Scholes formula. Work in four steps: write down the five numbers (S, E, T, r, σ), find d1 and d2, turn them into N(d1) and N(d2), and put everything in the call formula. For the put, use put–call parity at the end.`,
      vars: `S = ${n(S)} (share price today) · E = ${n(E, 0)} (exercise price) · T = ${days ? `${d}/365` : `${m}/12`} = ${s(T, 4)} years (time to expiry, must be in years) · r = ${ps(rf)} (risk-free rate) · σ = ${ps(sig)} (the standard deviation, so you can use it as it is)`,
      data: [['Share price S', S], ['Exercise price E', E], [days ? 'Days to expiry' : 'Months to expiry', days ? d : m], ['Risk-free rate r', ps(rf)], ['Standard deviation', ps(sig)]],
      answers: [
        { label: 'd1', value: b.d1, kind: 'num', mistakes: [
          { value: wrongT.d1, msg: `You used the number of ${days ? 'days' : 'months'} as T. The rate and the standard deviation are per year, so the time must be in years too: T = ${days ? 'days / 365' : 'months / 12'}.` },
          { value: (Math.log(S / E) + (rf + sig / 2) * T) / (sig * Math.sqrt(T)), msg: 'In the top part of d1 the standard deviation must be squared (multiplied by itself) before you divide by 2: (r + σ²/2).' },
          { value: (Math.log(E / S) + (rf + sig * sig / 2) * T) / (sig * Math.sqrt(T)), msg: 'You divided E by S inside the ln. It is the other way round: the share price goes on top, ln(S/E).' }] },
        { label: 'd2', value: b.d2, kind: 'num', mistakes: [{ value: b.d1 - sig, msg: 'You subtracted only σ. You must subtract σ times the square root of T: d2 = d1 − σ × √T.' }] },
        { label: 'Call value', value: b.call, kind: 'money', mistakes: [
          { value: S * b.n1 - E * b.n2, msg: 'You forgot e^(−rT). The exercise price is paid later, so it must be moved back to today: E × e^(−rT) × N(d2).' },
          { value: wrongT.call, msg: `You used the number of ${days ? 'days' : 'months'} as T. T must be in years: ${days ? 'days / 365' : 'months / 12'}.` }] },
        { label: 'Put value', value: b.put, kind: 'money', mistakes: [{ value: b.call + E - S, msg: 'You used the exercise price E as it is. Put–call parity needs what E is worth today: P = C + E × e^(−rT) − S.' }] },
      ],
      steps: [...bsSteps(S, E, rf, sig, T, b, undefined, undefined, days ? `${d}/365` : `${m}/12`), { t: `Step 5, the put. Use put–call parity with the call you just found: P = C + E × e^(−rT) − S = ${n(b.call)} + ${n(E * Math.exp(-rf * T), 4)} − ${n(S)}`, v: n(b.put) }],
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
      how: `The right to buy something at a fixed price on a later date is a <b>call option</b>. It does not matter that it is a property and not a share. So use the Black–Scholes formula. The value of the property today plays the role of S, and the agreed price plays the role of E. The text also tells you how fast prices have grown. You do not need that number: Black–Scholes only uses S, E, T, r and σ.`,
      vars: `S = ${s(S, 2)} (what the property is worth today) · E = ${s(E, 2)} (the price agreed in the option) · T = ${T} (years until the option can be used) · r = ${ps(rf)} (risk-free rate) · σ = ${ps(sig)} (standard deviation) · the ${ps(gr)} average growth is <b>not used</b>`,
      data: [['Value today (m)', S], ['Purchase price in the option (m)', E], ['Years', T], ['Average yearly growth', ps(gr)], ['Standard deviation', ps(sig)], ['Risk-free rate', ps(rf)], ['Value at expiry (m)', ST]],
      answers: [
        { label: 'Option value today (millions)', value: b.call, kind: 'num', mistakes: [
          { value: wrong.call, msg: 'You used the past growth of property prices as the interest rate. Black–Scholes uses the risk-free rate. How fast the property is expected to grow is not part of the formula.' },
          { value: Math.max(S - E, 0), msg: 'That is only what the option would pay if it was used today (the intrinsic value). The option is worth more, because the property can still rise in value. Use the Black–Scholes formula.' },
          { value: b.put, msg: 'That is the value of a put (a right to sell). Here the option is a right to buy, so it is a call.' }] },
        { label: 'Profit or loss at expiry (millions)', value: payoff - b.call, kind: 'num', mistakes: [
          { value: ST - E - b.call, msg: 'The property ends up worth less than the agreed price. Then nobody would use the option, because it is a right and not a duty. So the payoff is 0, and the loss is only the price paid for the option.' },
          { value: payoff, msg: 'That is what the option pays at expiry. To get the profit, subtract the price that was paid for the option at the start.' }] },
      ],
      steps: [...bsSteps(S, E, rf, sig, T, b, s(S, 2), s(E, 2)),
        { t: `At expiry, compare the value of the property with the agreed price. The option pays max(${s(ST, 2)} − ${s(E, 2)}, 0) = ${s(payoff, 2)}${payoff === 0 ? ' (the option is not used)' : ''}. Profit = what it pays minus what it cost = ${s(payoff, 2)} − ${s(b.call, 4)}`, v: s(payoff - b.call, 4) }],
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
      how: `Share options given to a manager are call options (a right to buy shares at a fixed price). You find their value with the Black–Scholes formula. Notice two things in the text. First, "at the money" means the exercise price is the same as the share price, so E = S and ln(S/E) = 0. Second, the text gives a <b>variance</b>. The formula needs the standard deviation, which is the square root of the variance: σ = √variance.`,
      vars: `S = ${n(S)} (share price today) · E = ${n(S)} (exercise price, the same as S) · T = ${T} years · r = ${ps(rf)} (risk-free rate) · variance σ² = ${vr}, so σ = √${vr} = ${s(sig, 4)} · number of options = ${n(N, 0)} (only needed for the total at the end)`,
      data: [['Share price', S], ['Exercise price', S], ['Years', T], ['Risk-free rate', ps(rf)], ['Variance of returns', vr], ['Number of options', N]],
      answers: [
        { label: 'Value of one option', value: b.call, kind: 'money', mistakes: [{ value: wrong.call, msg: 'You used the variance as if it was σ. First take the square root of the variance to get the standard deviation σ. Then use σ in d1 and d2.' }, { value: 0, msg: 'It is true that the option would pay nothing if it was used today, because E = S. But the share price can rise over the years, so the option is still worth something. Use the Black–Scholes formula.' }] },
        { label: 'Total value of the grant', value: b.call * N, kind: 'money', mistakes: [] },
      ],
      steps: [{ t: `The text gives the variance. The formula needs the standard deviation, so take the square root first: σ = √${vr}`, v: s(sig, 4) }, ...bsSteps(S, S, rf, sig, T, b, undefined, undefined, undefined, `SQRT(${vr})`), { t: `That was the value of one option. Multiply by the number of options to get the whole grant: ${n(b.call)} × ${n(N, 0)}`, v: n(b.call * N) }],
    };
  },
};

const intrinsic = {
  id: 'intrinsic', title: 'Intrinsic value and time value', ch: 'Ch 21',
  gen(r) {
    const S = r.step(30, 150, 1), Ec = S + r.pick([-12, -8, -5, 4, 7]), Ep = S + r.pick([-7, -4, 5, 8, 12]), b1 = bs(S, Ec, 0.03, 0.3, 0.5), b2 = bs(S, Ep, 0.03, 0.3, 0.5);
    // a market put is never priced below its intrinsic value (it could be exercised at once), so keep some time value
    const C = +b1.call.toFixed(2), P = +Math.max(b2.put, Math.max(Ep - S, 0) + 0.05).toFixed(2), ic = Math.max(S - Ec, 0), ip = Math.max(Ep - S, 0), f = firm(r);
    return {
      text: `<p>Shares in ${f} trade at ${n(S, 0)}. A call with an exercise price of ${n(Ec, 0)} costs ${n(C)}, and a put with an exercise price of ${n(Ep, 0)} costs ${n(P)}. Both expire in six months.</p>
<p>For each option, what is the intrinsic value and the time value?</p>`,
      how: `The price of an option has two parts. The first part is the intrinsic value: what you would get if you used the option right now. It can never be below 0, because you can always choose not to use it. A call pays when the share price S is above the exercise price E. A put pays when S is below E. The second part is the time value: option price minus intrinsic value. It is what buyers pay for the chance that things get better before expiry.`,
      vars: `S = ${n(S, 0)} (share price today) · call: exercise price E = ${n(Ec, 0)}, option price ${n(C)}. ${S > Ec ? 'S is above E, so the call is in the money' : 'S is below E, so the call is out of the money'} · put: exercise price E = ${n(Ep, 0)}, option price ${n(P)}. ${S < Ep ? 'S is below E, so the put is in the money' : 'S is above E, so the put is out of the money'}`,
      data: [['Share price', S], ['Call exercise price', Ec], ['Call price', C], ['Put exercise price', Ep], ['Put price', P]],
      answers: [
        { label: 'Intrinsic value of the call', value: ic, kind: 'money', mistakes: [{ value: S - Ec, msg: 'The intrinsic value can never be below 0. If using the option now would lose money, you just do not use it, and the value is 0.' }, { value: Math.max(Ec - S, 0), msg: 'You used the rule for a put. A call is the right to buy at E, so it pays when the share price is above E: max(S − E, 0).' }] },
        { label: 'Time value of the call', value: C - ic, kind: 'money', mistakes: [{ value: C - (S - Ec), msg: 'You subtracted a negative intrinsic value. When the call is out of the money (S below E), its intrinsic value is 0, so the whole price is time value.' }] },
        { label: 'Intrinsic value of the put', value: ip, kind: 'money', mistakes: [{ value: Ep - S, msg: 'The intrinsic value can never be below 0. If using the option now would lose money, you just do not use it, and the value is 0.' }, { value: Math.max(S - Ep, 0), msg: 'You used the rule for a call. A put is the right to sell at E, so it pays when the share price is below E: max(E − S, 0).' }] },
        { label: 'Time value of the put', value: P - ip, kind: 'money', mistakes: [] },
      ],
      steps: [
        { t: `Call: what would it pay if you used it now? You buy at E and the share is worth S, so intrinsic value = max(${n(S, 0)} − ${n(Ec, 0)}, 0)`, v: n(ic) },
        { t: `Call: the rest of the price is time value. Option price minus intrinsic value = ${n(C)} − ${n(ic)}`, v: n(C - ic) },
        { t: `Put: what would it pay if you used it now? You sell at E and the share is worth S, so intrinsic value = max(${n(Ep, 0)} − ${n(S, 0)}, 0)`, v: n(ip) },
        { t: `Put: the rest of the price is time value. Option price minus intrinsic value = ${n(P)} − ${n(ip)}`, v: n(P - ip) },
      ],
    };
  },
};

export default {
  id: 'l9', n: 9, title: 'Options: put–call parity, binomial, Black–Scholes', chapters: 'Ch 21 · List 9b',
  recap,
  exercises: [intrinsic, parityPut, paritySolve, parityMonthly, arbitrage, binomial, blackScholes, realOption, execOptions].map((e) => withHints(e, REFS)),
};
