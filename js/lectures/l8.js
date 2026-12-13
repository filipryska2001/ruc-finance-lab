// Lecture 8: hedging with derivatives (Ch 20).
import { n, s, p, ps } from '../core.js';
import { table, firm, firms2, person, withHints } from './h.js';

const recap = `
<h3>Forwards and futures</h3>
<div class="formulas">
  <div>A <b>forward</b> fixes today the price F for a trade at a later date. Payoff to the buyer (long) = S<sub>T</sub> − F per unit; to the seller (short) = F − S<sub>T</sub>.</div>
  <div>Hedged position = what you pay or receive in the market + the payoff on the forward = always F. The hedge removes both bad and good surprises.</div>
  <div><b>Futures</b> are standardised forwards that are settled every day (marking to market): daily gain to the buyer = (today's price − yesterday's price) × contract size × number of contracts.</div>
</div>
<h3>Options as insurance</h3>
<div class="formulas">
  <div><b>Call</b> (right to buy at the strike E): payoff = max(S<sub>T</sub> − E, 0). <b>Put</b> (right to sell at E): payoff = max(E − S<sub>T</sub>, 0).</div>
  <div>The <b>buyer</b> pays the premium and gets the payoff. The <b>seller (writer)</b> gets the premium and pays the payoff. Profit = payoff − premium for the buyer, the opposite for the writer.</div>
  <div>A buyer of raw materials hedges with a <b>call</b> (a cap on the price). A seller hedges with a <b>put</b> (a floor under the price).</div>
  <div><b>Long call + short put</b> at the same strike = a long forward at that strike (synthetic forward): payoff = S<sub>T</sub> − E in every case.</div>
</div>
<h3>Interest-rate swaps</h3>
<div class="formulas">
  <div>Two firms swap fixed for floating interest payments. A swap pays when the difference between the firms' <b>fixed</b> rates is not the same as the difference between their <b>floating</b> rates.</div>
  <div><b>Total gain</b> = | fixed-rate difference − floating-rate difference |. It is shared by the two firms and the dealer.</div>
  <div>Each firm borrows where it has its <b>comparative advantage</b> (where its disadvantage is smallest, or its advantage largest), then swaps into the type of loan it actually wants.</div>
</div>
<p class="tip">First decide who you are in the story: buyer or seller of the goods, buyer or writer of the option. Most mistakes in this lecture are sign mistakes.</p>
`;

const GOODS = [['barrels of oil', 'barrel'], ['tonnes of wheat', 'tonne'], ['tonnes of copper', 'tonne'], ['tonnes of coffee', 'tonne'], ['MWh of electricity', 'MWh']];

const synthetic = {
  id: 'synthetic-forward', title: 'Long call + short put', ch: 'Ch 20',
  gen(r) {
    const [g, u] = r.pick(GOODS), K = r.step(60, 400, 10), N = r.step(5, 100, 5) * 1000, f = firm(r);
    const lo = K - r.step(4, 20, 1), hi = K + r.step(4, 20, 1);
    return {
      text: `<p>${f} must buy ${n(N, 0)} ${g} in three months. To lock in its cost, it <b>buys call options</b> and <b>sells put options</b> on that quantity, both with a strike price of ${n(K, 0)} per ${u} and both expiring in three months. Ignore the option premiums.</p>
<p>What is the total payoff of the option position if the price ends at ${n(lo, 0)}? And at ${n(hi, 0)}? What does the firm effectively pay per ${u}, including the options, in the two cases?</p>`,
      how: `Two option positions at the same strike. Work out each payoff separately and mind who you are: you <b>own</b> the call (you get max(S − E, 0)) and you have <b>sold</b> the put (you pay max(E − S, 0)). Together they always give S − E, exactly like agreeing today to buy at the strike (a forward).`,
      vars: `E (strike) = ${n(K, 0)} · S<sub>T</sub> = the price in three months, ${n(lo, 0)} or ${n(hi, 0)} · quantity = ${n(N, 0)} · long call: + max(S − E, 0) · short put: − max(E − S, 0)`,
      data: [['Quantity', N], ['Strike price', K], ['Low price', lo], ['High price', hi]],
      answers: [
        { label: `Total payoff at ${n(lo, 0)}`, value: (lo - K) * N, kind: 'money', mistakes: [
          { value: 0, msg: 'The call is worthless, but you <b>sold</b> the put. The buyer of the put exercises it, and you must pay E − S per unit.' },
          { value: (K - lo) * N, msg: 'You sold the put, so its payoff is a loss for you: the sign is negative.' },
          { value: lo - K, msg: 'That is per unit. Multiply by the quantity.' }] },
        { label: `Total payoff at ${n(hi, 0)}`, value: (hi - K) * N, kind: 'money', mistakes: [{ value: hi - K, msg: 'That is per unit. Multiply by the quantity.' }] },
        { label: `Effective cost per ${u} (same in both cases)`, value: K, kind: 'money', mistakes: [{ value: lo, msg: 'Add what you lose on the put you sold: market price − option payoff per unit.' }, { value: hi, msg: 'Subtract what you gain on the call: market price − option payoff per unit.' }] },
      ],
      steps: [
        { t: `At ${n(lo, 0)}: call = max(${n(lo, 0)} − ${n(K, 0)}, 0) = 0; short put = −max(${n(K, 0)} − ${n(lo, 0)}, 0) = −${n(K - lo, 0)} per ${u}. Total = −${n(K - lo, 0)} × ${n(N, 0)}`, v: n((lo - K) * N, 0) },
        { t: `At ${n(hi, 0)}: call = ${n(hi - K, 0)}; short put = 0. Total = ${n(hi - K, 0)} × ${n(N, 0)}`, v: n((hi - K) * N, 0) },
        { t: `Effective cost = market price − option payoff: ${n(lo, 0)} + ${n(K - lo, 0)} = ${n(K, 0)} and ${n(hi, 0)} − ${n(hi - K, 0)} = ${n(K, 0)}`, v: n(K, 0) },
        { t: 'The position behaves like a forward contract to buy at the strike: the cost is locked in whatever happens.' },
      ],
    };
  },
};

const optionProfit = {
  id: 'option-profit', title: 'Profit for the buyer and the writer of an option', ch: 'Ch 20–21',
  gen(r) {
    const call = r.chance(0.5), K = r.step(20, 200, 5), prem = +(K * r.step(0.02, 0.08, 0.005)).toFixed(2), c = r.pick([5, 10, 20, 50]);
    const ST = +(K * (1 + r.pick([-0.2, -0.12, -0.05, 0.05, 0.12, 0.2]))).toFixed(0), who = person(r), f = firm(r);
    const pay = call ? Math.max(ST - K, 0) : Math.max(K - ST, 0), prof = (pay - prem) * 100 * c, be = call ? K + prem : K - prem;
    return {
      text: `<p>${who} buys ${c} ${call ? 'call' : 'put'} option contracts on shares in ${f}. Each contract covers 100 shares. The strike price is ${n(K, 0)} and the option costs ${n(prem)} per share. At expiry the share trades at ${n(ST, 0)}.</p>
<p>What is ${who}'s total profit or loss? What is the profit or loss of the person who wrote (sold) the options? At what share price would ${who} exactly break even?</p>`,
      how: `An option buyer's profit = payoff at expiry − premium paid. A ${call ? 'call pays max(S − E, 0): it is worth something only if the share ends <b>above</b> the strike' : 'put pays max(E − S, 0): it is worth something only if the share ends <b>below</b> the strike'}. The writer has the mirror image. Break-even is where the payoff just covers the premium.`,
      vars: `E = ${n(K, 0)} · S<sub>T</sub> = ${n(ST, 0)} · premium = ${n(prem)} per share · number of shares = ${c} contracts × 100 = ${n(c * 100, 0)}`,
      data: [['Contracts', c], ['Shares per contract', 100], ['Strike price', K], ['Premium per share', prem], ['Share price at expiry', ST]],
      answers: [
        { label: 'Buyer\'s total profit', value: prof, kind: 'money', mistakes: [
          { value: pay * 100 * c, msg: 'That is the payoff. Subtract the premium that was paid for the options.' },
          { value: ((call ? ST - K : K - ST) - prem) * 100 * c, msg: 'An option is a right, not an obligation. When it is out of the money the buyer lets it expire: the payoff is 0 and the loss is only the premium.' },
          { value: (pay - prem) * c, msg: 'Each contract covers 100 shares.' },
          { value: ((call ? Math.max(K - ST, 0) : Math.max(ST - K, 0)) - prem) * 100 * c, msg: `You used the payoff of a ${call ? 'put' : 'call'}. A ${call ? 'call pays when the price is above' : 'put pays when the price is below'} the strike.` }] },
        { label: 'Writer\'s total profit', value: -prof, kind: 'money', mistakes: [{ value: prem * 100 * c, msg: 'The writer keeps the premium but must also pay the payoff if the option is exercised.' }] },
        { label: 'Break-even share price', value: be, kind: 'money', mistakes: [{ value: call ? K - prem : K + prem, msg: call ? 'A call buyer needs the price to rise above the strike by the premium: E + premium.' : 'A put buyer needs the price to fall below the strike by the premium: E − premium.' }, { value: K, msg: 'At the strike the payoff is zero and the premium is still lost.' }] },
      ],
      steps: [
        { t: `Payoff per share = max(${call ? `${n(ST, 0)} − ${n(K, 0)}` : `${n(K, 0)} − ${n(ST, 0)}`}, 0) = ${n(pay, 0)}${pay === 0 ? ' (the option expires worthless)' : ''}` },
        { t: `Buyer: (${n(pay, 0)} − ${n(prem)}) × 100 × ${c}`, v: n(prof) },
        { t: 'Writer: the opposite', v: n(-prof) },
        { t: `Break-even: ${n(K, 0)} ${call ? '+' : '−'} ${n(prem)}`, v: n(be) },
      ],
    };
  },
};

const insure = {
  id: 'hedge-with-options', title: 'Insuring a price with options (floor or cap)', ch: 'Ch 20',
  gen(r) {
    const seller = r.chance(0.5), [g, u] = r.pick(GOODS), K = r.step(80, 400, 10), prem = +(K * r.step(0.02, 0.06, 0.01)).toFixed(1), Q = r.step(1, 40, 1) * 1000, f = firm(r);
    const lo = K - r.step(10, 40, 5), hi = K + r.step(10, 40, 5);
    const eff = (S) => (seller ? Math.max(S, K) - prem : Math.min(S, K) + prem);
    return {
      text: seller
        ? `<p>${f} will sell ${n(Q, 0)} ${g} in six months and is worried that the price will fall. It buys put options on the whole quantity with a strike of ${n(K, 0)} per ${u}, for a premium of ${n(prem)} per ${u}.</p><p>What does the firm receive per ${u}, net of the premium, if the price ends at ${n(lo, 0)}? And if it ends at ${n(hi, 0)}? What is the total net revenue in the low-price case?</p>`
        : `<p>${f} must buy ${n(Q, 0)} ${g} in six months and is worried that the price will rise. It buys call options on the whole quantity with a strike of ${n(K, 0)} per ${u}, for a premium of ${n(prem)} per ${u}.</p><p>What does the firm pay per ${u}, including the premium, if the price ends at ${n(hi, 0)}? And if it ends at ${n(lo, 0)}? What is the total cost in the high-price case?</p>`,
      how: seller
        ? `A seller fears low prices, so the insurance is a <b>put</b>: the right to sell at the strike. If the market is below the strike, use the put and get the strike; if it is above, ignore the put and sell in the market. Either way the premium has been paid. The put creates a <b>floor</b>.`
        : `A buyer fears high prices, so the insurance is a <b>call</b>: the right to buy at the strike. If the market is above the strike, use the call and pay the strike; if it is below, ignore the call and buy in the market. Either way the premium has been paid. The call creates a <b>cap</b>.`,
      vars: `E = ${n(K, 0)} · premium = ${n(prem)} per ${u} (paid in both cases) · quantity = ${n(Q, 0)} · S<sub>T</sub> = ${n(lo, 0)} or ${n(hi, 0)}`,
      data: [['Quantity', Q], ['Strike price', K], ['Premium per unit', prem], ['Low price', lo], ['High price', hi]],
      answers: seller ? [
        { label: `Net price received at ${n(lo, 0)}`, value: eff(lo), kind: 'money', mistakes: [{ value: K, msg: 'Subtract the premium paid for the put.' }, { value: lo - prem, msg: 'The put lets the firm sell at the strike instead of the low market price.' }] },
        { label: `Net price received at ${n(hi, 0)}`, value: eff(hi), kind: 'money', mistakes: [{ value: K - prem, msg: 'When the market price is above the strike the firm does not use the put: it sells at the market price.' }, { value: hi, msg: 'The premium was still paid.' }] },
        { label: 'Total net revenue in the low-price case', value: eff(lo) * Q, kind: 'money', mistakes: [] },
      ] : [
        { label: `Net price paid at ${n(hi, 0)}`, value: eff(hi), kind: 'money', mistakes: [{ value: K, msg: 'Add the premium paid for the call.' }, { value: hi + prem, msg: 'The call lets the firm buy at the strike instead of the high market price.' }] },
        { label: `Net price paid at ${n(lo, 0)}`, value: eff(lo), kind: 'money', mistakes: [{ value: K + prem, msg: 'When the market price is below the strike the firm does not use the call: it buys at the market price.' }, { value: lo, msg: 'The premium was still paid.' }] },
        { label: 'Total cost in the high-price case', value: eff(hi) * Q, kind: 'money', mistakes: [] },
      ],
      steps: seller ? [
        { t: `At ${n(lo, 0)}: exercise the put, sell at ${n(K, 0)}; net = ${n(K, 0)} − ${n(prem)}`, v: n(eff(lo)) },
        { t: `At ${n(hi, 0)}: let the put expire, sell at ${n(hi, 0)}; net = ${n(hi, 0)} − ${n(prem)}`, v: n(eff(hi)) },
        { t: `Total in the low case = ${n(eff(lo))} × ${n(Q, 0)}`, v: n(eff(lo) * Q) },
        { t: `The put gives a floor of ${n(K - prem)} per ${u} and keeps the upside.` },
      ] : [
        { t: `At ${n(hi, 0)}: exercise the call, buy at ${n(K, 0)}; net = ${n(K, 0)} + ${n(prem)}`, v: n(eff(hi)) },
        { t: `At ${n(lo, 0)}: let the call expire, buy at ${n(lo, 0)}; net = ${n(lo, 0)} + ${n(prem)}`, v: n(eff(lo)) },
        { t: `Total in the high case = ${n(eff(hi))} × ${n(Q, 0)}`, v: n(eff(hi) * Q) },
        { t: `The call gives a cap of ${n(K + prem)} per ${u} and keeps the benefit of low prices.` },
      ],
    };
  },
};

const forward = {
  id: 'forward-hedge', title: 'Hedging a currency payment with a forward', ch: 'Ch 20',
  gen(r) {
    const X = r.step(0.5, 20, 0.5) * 1e6, [cur, base] = r.pick([['USD', 6.9], ['EUR', 7.46], ['GBP', 8.7], ['CHF', 7.8]]);
    const F0 = +(base * r.step(0.97, 1.03, 0.005)).toFixed(2), ST = +(F0 * r.pick([0.92, 0.95, 0.97, 1.03, 1.06, 1.1])).toFixed(2), f = firm(r);
    return {
      text: `<p>${f} must pay a supplier ${n(X, 0)} ${cur} in three months. To avoid currency risk it enters a forward contract to buy the ${cur} in three months at ${n(F0)} DKK per ${cur}. Three months later the exchange rate turns out to be ${n(ST)} DKK per ${cur}.</p>
<p>What does the payment cost in DKK with the forward? What would it have cost without the hedge? What is the gain or loss on the forward contract itself?</p>`,
      how: `A forward fixes the price today, so with the hedge the cost is simply amount × forward rate, whatever happens later. The firm is the <b>buyer</b> (long) of the currency, so the forward gains when the currency ends up more expensive than the agreed rate: (S<sub>T</sub> − F) × amount.`,
      vars: `Amount = ${n(X, 0)} ${cur} · F (agreed rate) = ${n(F0)} · S<sub>T</sub> (actual rate later) = ${n(ST)} · position: long`,
      data: [['Amount in ' + cur, X], ['Forward rate', F0], ['Exchange rate in 3 months', ST]],
      answers: [
        { label: 'Cost in DKK with the forward', value: X * F0, kind: 'money', mistakes: [{ value: X * ST, msg: 'With the forward the firm pays the agreed forward rate, not the later market rate.' }] },
        { label: 'Cost in DKK without a hedge', value: X * ST, kind: 'money', mistakes: [] },
        { label: 'Gain (+) or loss (−) on the forward', value: X * (ST - F0), kind: 'money', mistakes: [{ value: X * (F0 - ST), msg: 'The firm buys the currency (long). It gains when the market rate ends above the forward rate: (S − F) × amount.' }] },
      ],
      steps: [
        { t: `With the forward: ${n(X, 0)} × ${n(F0)}`, v: n(X * F0) },
        { t: `Without: ${n(X, 0)} × ${n(ST)}`, v: n(X * ST) },
        { t: `Forward payoff = (${n(ST)} − ${n(F0)}) × ${n(X, 0)}`, v: n(X * (ST - F0)) },
        { t: ST > F0 ? 'The hedge paid off this time.' : 'This time the firm would have been better off unhedged. A hedge removes risk; it does not promise the best outcome.' },
      ],
    };
  },
};

const futures = {
  id: 'futures', title: 'Futures: marking to market', ch: 'Ch 20',
  gen(r) {
    const size = r.pick([100, 500, 1000, 5000]), c = r.int(2, 20), long = r.chance(0.5), P0 = r.step(40, 300, 0.5);
    const pr = [P0]; for (let i = 0; i < 3; i++) pr.push(+(pr[i] * (1 + r.step(-0.03, 0.03, 0.005))).toFixed(2));
    if (pr[2] === pr[1]) pr[2] = +(pr[1] + 0.5).toFixed(2);
    const sgn = long ? 1 : -1, who = person(r), d2 = sgn * (pr[2] - pr[1]) * size * c, tot = sgn * (pr[3] - pr[0]) * size * c;
    return {
      text: `<p>${who} ${long ? 'buys' : 'sells'} ${c} futures contracts at a price of ${n(pr[0])}. Each contract is for ${n(size, 0)} units. The settlement prices on the next three days are:</p>${table(['Day', '1', '2', '3'], [['Settlement price', n(pr[1]), n(pr[2]), n(pr[3])]])}
<p>What amount is added to (+) or taken from (−) ${who}'s account on day 2? What is the total gain or loss after day 3?</p>`,
      how: `Futures are settled every day. Each day the ${long ? 'buyer gains' : 'seller gains'} when the price ${long ? 'rises' : 'falls'}: daily cash flow = ${long ? '(today − yesterday)' : '(yesterday − today)'} × contract size × contracts. The total over several days is just the change from the starting price to the last price.`,
      vars: `Position: ${long ? 'long (bought)' : 'short (sold)'} · contracts = ${c} · contract size = ${n(size, 0)} · day 2 compares the day-2 price with the <b>day-1</b> price, not with the starting price`,
      data: [['Contracts', c], ['Contract size', size], ['Price at start', pr[0]], ['Day 1', pr[1]], ['Day 2', pr[2]], ['Day 3', pr[3]]],
      answers: [
        { label: 'Cash flow on day 2', value: d2, kind: 'money', mistakes: [
          { value: -d2, msg: long ? 'A buyer gains when the price rises.' : 'A seller gains when the price falls: the sign is the other way round.' },
          { value: sgn * (pr[2] - pr[0]) * size * c, msg: 'Marking to market compares each day with the day before, not with the starting price.' },
          { value: sgn * (pr[2] - pr[1]) * c, msg: 'Multiply by the contract size.' }] },
        { label: 'Total gain or loss after day 3', value: tot, kind: 'money', mistakes: [{ value: -tot, msg: long ? 'A buyer gains when the price rises.' : 'A seller gains when the price falls.' }] },
      ],
      steps: [
        { t: `Day 2: ${long ? '' : '−'}(${n(pr[2])} − ${n(pr[1])}) × ${n(size, 0)} × ${c}`, v: n(d2) },
        { t: `Total: ${long ? '' : '−'}(${n(pr[3])} − ${n(pr[0])}) × ${n(size, 0)} × ${c}`, v: n(tot) },
      ],
    };
  },
};

const swap = {
  id: 'swap', title: 'Interest-rate swap and comparative advantage', ch: 'Ch 20 · List 9a style',
  gen(r) {
    const [fa, fb] = firms2(r), fixA = r.step(0.03, 0.07, 0.0025), flA = r.step(0.0025, 0.01, 0.0025);
    const dFix = r.pick([0.01, 0.0125, 0.015, 0.02]), dFl = +(dFix - r.pick([0.005, 0.0075, 0.01])).toFixed(4);
    const fixB = +(fixA + dFix).toFixed(4), flB = +(flA + dFl).toFixed(4), total = dFix - dFl, dealer = r.pick([0.001, 0.002, 0.0025].filter((x) => x < total)), each = (total - dealer) / 2;
    const pp = (x) => +(x * 100).toFixed(3) + '%';
    return {
      text: `<p>Two firms can borrow on these terms:</p>${table(['', 'Fixed rate', 'Floating rate'], [[fa, pp(fixA), 'EURIBOR + ' + pp(flA)], [fb, pp(fixB), 'EURIBOR + ' + pp(flB)]])}
<p>${fa} would like a floating-rate loan and ${fb} would like a fixed-rate loan. A bank offers to arrange a swap and wants ${pp(dealer)} for itself. The two firms split the rest of the gain equally.</p>
<p>(a) What is the total gain from the swap? (b) How much does each firm save? (c) What fixed rate does ${fb} end up paying, all included? (d) What margin over EURIBOR does ${fa} end up paying?</p>`,
      how: `Compare the two firms market by market. ${fa} is cheaper in both, but its advantage is bigger in one market than in the other. That gap is the total gain: |difference in fixed rates − difference in floating rates|. Each firm borrows where it is relatively best and swaps into what it wants; each ends up paying its direct rate minus its share of the gain.`,
      vars: `Fixed-rate difference = ${pp(fixB)} − ${pp(fixA)} = ${pp(dFix)} · floating difference = ${pp(flB)} − ${pp(flA)} = ${pp(dFl)} · dealer's cut = ${pp(dealer)} · EURIBOR itself cancels out · direct alternatives: ${fb} fixed at ${pp(fixB)}, ${fa} floating at EURIBOR + ${pp(flA)}`,
      data: [['Firm', 'Fixed', 'Floating margin'], [fa, pp(fixA), pp(flA)], [fb, pp(fixB), pp(flB)], ['Bank fee', pp(dealer)]],
      answers: [
        { label: 'Total gain', value: total, kind: 'pct', mistakes: [{ value: dFix, msg: 'That is only the difference in the fixed market. Subtract the difference in the floating market.' }, { value: dFix + dFl, msg: 'Subtract the two differences, do not add them.' }] },
        { label: 'Saving for each firm', value: each, kind: 'pct', mistakes: [{ value: total / 2, msg: 'The bank takes its fee first; the firms split what is left.' }] },
        { label: `Fixed rate paid by ${fb}`, value: fixB - each, kind: 'pct', mistakes: [{ value: fixA, msg: `${fb} does not get ${fa}'s rate. It pays its own fixed rate minus its saving.` }, { value: fixB - total / 2, msg: 'Remember the bank fee before splitting.' }] },
        { label: `Margin over EURIBOR paid by ${fa}`, value: flA - each, kind: 'pct', mistakes: [{ value: flB - each, msg: `Start from ${fa}'s own floating margin.` }] },
      ],
      steps: [
        { t: `Fixed difference ${pp(dFix)}; floating difference ${pp(dFl)}. Total gain = ${pp(dFix)} − ${pp(dFl)}`, v: p(total, 3) },
        { t: `Each firm: (${pp(total)} − ${pp(dealer)}) / 2`, v: p(each, 3) },
        { t: `${fb}: ${pp(fixB)} − ${pp(each)}`, v: p(fixB - each, 3) },
        { t: `${fa}: EURIBOR + ${pp(flA)} − ${pp(each)}`, v: `EURIBOR ${flA - each >= 0 ? '+' : '−'} ${pp(Math.abs(flA - each))}` },
        { t: `How: ${fa} has its comparative advantage in the fixed market (it is ${pp(dFix)} cheaper there, but only ${pp(dFl)} cheaper in floating), so ${fa} borrows fixed, ${fb} borrows floating, and they swap the payments through the bank.` },
      ],
    };
  },
};

export default {
  id: 'l8', n: 8, title: 'Hedging with derivatives', chapters: 'Ch 20 · List 9a',
  recap,
  exercises: [forward, futures, optionProfit, insure, synthetic, swap].map(withHints),
};
