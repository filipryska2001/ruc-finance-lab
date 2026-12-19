// Lecture 8: hedging with derivatives (Ch 20).
import { n, s, p, ps } from '../core.js';
import { table, firm, firms2, person, withHints } from './h.js';
import REFS from '../refs/l8.js';

const recap = `
<h3>The words you need</h3>
<div class="formulas">
  <div><b>Hedging</b> means protecting yourself against a price that may move the wrong way.</div>
  <div><b>S<sub>T</sub></b> is the market price on the future date. <b>F</b> is a price that was agreed today for that date. <b>E</b> is the strike price of an option (the fixed price in the option).</div>
  <div>The <b>payoff</b> is the money a contract gives you at the end. <b>Long</b> means you have agreed to buy. <b>Short</b> means you have agreed to sell.</div>
</div>
<h3>Forwards and futures</h3>
<div class="formulas">
  <div>A <b>forward</b> is an agreement made today to trade at a fixed price F on a later date. Payoff to the buyer (long) = S<sub>T</sub> − F per unit. Payoff to the seller (short) = F − S<sub>T</sub>.</div>
  <div>With a forward you always end up paying (or getting) F. What you pay in the market plus the payoff on the forward adds up to F. The hedge takes away bad surprises, but also good ones.</div>
  <div><b>Futures</b> are forwards with standard sizes that are settled every day. This is called marking to market. Daily gain to the buyer = (today's price − yesterday's price) × contract size × number of contracts.</div>
</div>
<h3>Options as insurance</h3>
<div class="formulas">
  <div>A <b>call</b> is the right to buy at the strike price E. Payoff = max(S<sub>T</sub> − E, 0). A <b>put</b> is the right to sell at E. Payoff = max(E − S<sub>T</sub>, 0). "max(…, 0)" means the payoff is never below zero, because you do not have to use the option.</div>
  <div>The <b>buyer</b> pays a price for the option (the premium) and gets the payoff. The <b>seller</b> (also called the writer) gets the premium and must pay the payoff. Buyer's profit = payoff − premium. The seller's profit is the opposite.</div>
  <div>If you must <b>buy</b> goods later, you fear high prices. Buy a <b>call</b>. It sets a highest price (a cap). If you will <b>sell</b> goods later, you fear low prices. Buy a <b>put</b>. It sets a lowest price (a floor).</div>
  <div><b>Buy a call + sell a put</b> with the same strike works like a forward to buy at the strike. The payoff is S<sub>T</sub> − E in every case. This is called a synthetic forward.</div>
</div>
<h3>Interest-rate swaps</h3>
<div class="formulas">
  <div>In a swap, two firms exchange interest payments: one pays a fixed rate, the other a floating rate (a rate that moves with the market, such as EURIBOR). A swap is worth doing when the gap between the firms' <b>fixed</b> rates is not the same as the gap between their <b>floating</b> rates.</div>
  <div><b>Total gain</b> = | gap in fixed rates − gap in floating rates |. The two firms and the bank share this gain.</div>
  <div>Each firm borrows in the market where it is <b>relatively</b> best. This is called its comparative advantage. Then the firms swap payments, so each gets the type of loan it really wants.</div>
</div>
<p class="tip">First decide who you are in the story. Do you buy or sell the goods? Did you buy the option or sell it? Most mistakes in this lecture are a wrong plus or minus sign.</p>
`;

const GOODS = [['barrels of oil', 'barrel'], ['tonnes of wheat', 'tonne'], ['tonnes of copper', 'tonne'], ['tonnes of coffee', 'tonne'], ['MWh of electricity', 'MWh']];

const synthetic = {
  id: 'synthetic-forward', title: 'Long call + short put', ch: 'Ch 20',
  gen(r) {
    const [g, u] = r.pick(GOODS), K = r.step(60, 400, 10), N = r.step(5, 100, 5) * 1000, f = firm(r);
    const lo = K - r.step(4, 20, 1), hi = K + r.step(4, 20, 1);
    return {
      text: `<p>${f} must buy ${n(N, 0)} ${g} in three months. It wants to fix its cost today. So it <b>buys call options</b> and <b>sells put options</b> on that amount. Both options have a strike price (the fixed price in the option) of ${n(K, 0)} per ${u}, and both end in three months. Ignore what the options cost.</p>
<p>What is the total payoff of the two options if the price ends at ${n(lo, 0)}? And if it ends at ${n(hi, 0)}? What does the firm really pay per ${u} in the two cases, when you count the options too?</p>`,
      how: `There are two options with the same strike price. Work out the payoff of each one on its own, and think about which side you are on. You <b>own</b> the call (the right to buy), so you get max(S − E, 0). You have <b>sold</b> the put (the right to sell), so you must pay max(E − S, 0). Together they always give S − E. That is the same as agreeing today to buy at the strike price, which is a forward.`,
      vars: `E (strike price) = ${n(K, 0)} · S<sub>T</sub> (market price in three months) = ${n(lo, 0)} or ${n(hi, 0)} · amount = ${n(N, 0)} · the call you bought gives + max(S − E, 0) · the put you sold gives − max(E − S, 0)`,
      data: [['Quantity', N], ['Strike price', K], ['Low price', lo], ['High price', hi]],
      answers: [
        { label: `Total payoff at ${n(lo, 0)}`, value: (lo - K) * N, kind: 'money', mistakes: [
          { value: 0, msg: 'The call is worth nothing here, that part is right. But you also <b>sold</b> a put. The buyer of the put uses it when the price is low, and you must pay E − S per unit.' },
          { value: (K - lo) * N, msg: 'The size is right, but the sign is wrong. You sold the put, so you pay its payoff. For you it is a loss, so the number is negative.' },
          { value: lo - K, msg: 'That is the payoff for one unit. Multiply it by the amount the firm buys.' }] },
        { label: `Total payoff at ${n(hi, 0)}`, value: (hi - K) * N, kind: 'money', mistakes: [{ value: hi - K, msg: 'That is the payoff for one unit. Multiply it by the amount the firm buys.' }] },
        { label: `Effective cost per ${u} (same in both cases)`, value: K, kind: 'money', mistakes: [{ value: lo, msg: 'That is only the market price. You also lose money on the put you sold. Add that loss: market price − option payoff per unit.' }, { value: hi, msg: 'That is only the market price. You also earn money on the call. Take that gain off: market price − option payoff per unit.' }] },
      ],
      steps: [
        { t: `Price ${n(lo, 0)} is below the strike. The call gives max(${n(lo, 0)} − ${n(K, 0)}, 0) = 0, because you would not buy at a price above the market. The put you sold costs you max(${n(K, 0)} − ${n(lo, 0)}, 0) = ${n(K - lo, 0)} per ${u}. Total = −${n(K - lo, 0)} × ${n(N, 0)}`, v: n((lo - K) * N, 0) },
        { t: `Price ${n(hi, 0)} is above the strike. The call gives ${n(hi - K, 0)} per ${u}. The put is not used, so it costs you 0. Total = ${n(hi - K, 0)} × ${n(N, 0)}`, v: n((hi - K) * N, 0) },
        { t: `What the firm really pays is the market price minus the option payoff. Low case: ${n(lo, 0)} + ${n(K - lo, 0)} = ${n(K, 0)}. High case: ${n(hi, 0)} − ${n(hi - K, 0)} = ${n(K, 0)}`, v: n(K, 0) },
        { t: 'The two options together work like a forward contract to buy at the strike price. The cost is fixed, whatever the market does.' },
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
      text: `<p>${who} buys ${c} ${call ? 'call' : 'put'} option contracts on shares in ${f}. One contract is for 100 shares. The strike price (the fixed price in the option) is ${n(K, 0)}. The option costs ${n(prem)} per share. On the last day of the option the share costs ${n(ST, 0)}.</p>
<p>What is ${who}'s total profit or loss? What is the profit or loss of the person who sold (wrote) the options? At what share price would ${who} get exactly zero profit (break even)?</p>`,
      how: `The buyer of an option pays a price for it (the premium) and gets the payoff at the end. So the buyer's profit = payoff − premium. ${call ? 'A call is the right to buy at the strike price. It pays max(S − E, 0), so it is only worth something if the share ends <b>above</b> the strike' : 'A put is the right to sell at the strike price. It pays max(E − S, 0), so it is only worth something if the share ends <b>below</b> the strike'}. The seller gets the exact opposite of the buyer. Break-even is the share price where the payoff is just as big as the premium.`,
      vars: `E (strike price) = ${n(K, 0)} · S<sub>T</sub> (share price at the end) = ${n(ST, 0)} · premium (price of the option) = ${n(prem)} per share · number of shares = ${c} contracts × 100 = ${n(c * 100, 0)}`,
      data: [['Contracts', c], ['Shares per contract', 100], ['Strike price', K], ['Premium per share', prem], ['Share price at expiry', ST]],
      answers: [
        { label: 'Buyer\'s total profit', value: prof, kind: 'money', mistakes: [
          { value: pay * 100 * c, msg: 'That is the payoff of the options. The buyer also paid for them. Subtract the premium (the price of the option) to get the profit.' },
          { value: ((call ? ST - K : K - ST) - prem) * 100 * c, msg: 'You let the payoff go below zero. An option is a right, not a duty. If using it would lose money, the buyer does not use it. Then the payoff is 0 and the buyer only loses the premium.' },
          { value: (pay - prem) * c, msg: 'You forgot the size of a contract. Each contract is for 100 shares, so multiply by 100 too.' },
          { value: ((call ? Math.max(K - ST, 0) : Math.max(ST - K, 0)) - prem) * 100 * c, msg: `You used the payoff of a ${call ? 'put' : 'call'}. This is a ${call ? 'call' : 'put'}. A ${call ? 'call pays when the share price is above' : 'put pays when the share price is below'} the strike price.` }] },
        { label: 'Writer\'s total profit', value: -prof, kind: 'money', mistakes: [{ value: prem * 100 * c, msg: 'That is only the premium the seller received. If the buyer uses the option, the seller must also pay the payoff. The seller\'s profit is the opposite of the buyer\'s.' }] },
        { label: 'Break-even share price', value: be, kind: 'money', mistakes: [{ value: call ? K - prem : K + prem, msg: call ? 'You went the wrong way. A call earns money when the price is above the strike. To win back the premium, the price must be E + premium.' : 'You went the wrong way. A put earns money when the price is below the strike. To win back the premium, the price must be E − premium.' }, { value: K, msg: 'At the strike price the payoff is zero, but the buyer has still paid the premium. The price must move further to cover it.' }] },
      ],
      steps: [
        { t: `First find the payoff for one share. This is a ${call ? 'call' : 'put'}, so payoff = max(${call ? `${n(ST, 0)} − ${n(K, 0)}` : `${n(K, 0)} − ${n(ST, 0)}`}, 0) = ${n(pay, 0)}${pay === 0 ? '. The option is not used, so it is worth nothing' : ''}` },
        { t: `The buyer gets the payoff but paid the premium. Take the premium off and multiply by all the shares: (${n(pay, 0)} − ${n(prem)}) × 100 × ${c}`, v: n(prof) },
        { t: 'What the buyer wins, the seller loses. So the seller\'s profit is the same number with the opposite sign', v: n(-prof) },
        { t: `Break-even is where the payoff equals the premium. That is the strike ${call ? 'plus' : 'minus'} the premium: ${n(K, 0)} ${call ? '+' : '−'} ${n(prem)}`, v: n(be) },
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
        ? `<p>${f} will sell ${n(Q, 0)} ${g} in six months. It is afraid that the price will fall. So it buys put options (the right to sell at a fixed price) on the whole amount. The strike price is ${n(K, 0)} per ${u}. Each option costs ${n(prem)} per ${u}.</p><p>What does the firm get per ${u}, after the cost of the option, if the price ends at ${n(lo, 0)}? And if it ends at ${n(hi, 0)}? What is the total income, after the cost of the options, in the low-price case?</p>`
        : `<p>${f} must buy ${n(Q, 0)} ${g} in six months. It is afraid that the price will rise. So it buys call options (the right to buy at a fixed price) on the whole amount. The strike price is ${n(K, 0)} per ${u}. Each option costs ${n(prem)} per ${u}.</p><p>What does the firm pay per ${u}, with the cost of the option included, if the price ends at ${n(hi, 0)}? And if it ends at ${n(lo, 0)}? What is the total cost in the high-price case?</p>`,
      how: seller
        ? `A seller is afraid of low prices. The insurance is a <b>put</b>, which is the right to sell at the strike price. If the market price is below the strike, use the put and sell at the strike. If the market price is above the strike, do not use the put and sell in the market. In both cases the firm has paid for the option (the premium), so take it off. The put gives a lowest price, called a <b>floor</b>.`
        : `A buyer is afraid of high prices. The insurance is a <b>call</b>, which is the right to buy at the strike price. If the market price is above the strike, use the call and buy at the strike. If the market price is below the strike, do not use the call and buy in the market. In both cases the firm has paid for the option (the premium), so add it. The call gives a highest price, called a <b>cap</b>.`,
      vars: `E (strike price) = ${n(K, 0)} · premium (price of the option) = ${n(prem)} per ${u}, paid in both cases · amount = ${n(Q, 0)} · S<sub>T</sub> (market price at the end) = ${n(lo, 0)} or ${n(hi, 0)}`,
      data: [['Quantity', Q], ['Strike price', K], ['Premium per unit', prem], ['Low price', lo], ['High price', hi]],
      answers: seller ? [
        { label: `Net price received at ${n(lo, 0)}`, value: eff(lo), kind: 'money', mistakes: [{ value: K, msg: 'You forgot the cost of the option. The firm paid a premium for the put. Subtract it from the price it gets.' }, { value: lo - prem, msg: 'You used the low market price. The put gives the firm the right to sell at the strike price, which is higher. So the firm uses the put.' }] },
        { label: `Net price received at ${n(hi, 0)}`, value: eff(hi), kind: 'money', mistakes: [{ value: K - prem, msg: 'You let the firm sell at the strike price. Here the market price is higher than the strike. The firm does not use the put and sells at the market price.' }, { value: hi, msg: 'You forgot the cost of the option. The firm paid the premium even though it does not use the put. Subtract it.' }] },
        { label: 'Total net revenue in the low-price case', value: eff(lo) * Q, kind: 'money', mistakes: [] },
      ] : [
        { label: `Net price paid at ${n(hi, 0)}`, value: eff(hi), kind: 'money', mistakes: [{ value: K, msg: 'You forgot the cost of the option. The firm paid a premium for the call. Add it to the price it pays.' }, { value: hi + prem, msg: 'You used the high market price. The call gives the firm the right to buy at the strike price, which is lower. So the firm uses the call.' }] },
        { label: `Net price paid at ${n(lo, 0)}`, value: eff(lo), kind: 'money', mistakes: [{ value: K + prem, msg: 'You let the firm buy at the strike price. Here the market price is lower than the strike. The firm does not use the call and buys at the market price.' }, { value: lo, msg: 'You forgot the cost of the option. The firm paid the premium even though it does not use the call. Add it.' }] },
        { label: 'Total cost in the high-price case', value: eff(hi) * Q, kind: 'money', mistakes: [] },
      ],
      steps: seller ? [
        { t: `At ${n(lo, 0)} the market price is below the strike. The firm uses the put and sells at ${n(K, 0)}. Then take off the cost of the option: ${n(K, 0)} − ${n(prem)}`, v: n(eff(lo)) },
        { t: `At ${n(hi, 0)} the market price is above the strike. The firm does not use the put and sells at ${n(hi, 0)}. It still paid for the option: ${n(hi, 0)} − ${n(prem)}`, v: n(eff(hi)) },
        { t: `For the total, multiply the price per ${u} in the low case by the amount sold: ${n(eff(lo))} × ${n(Q, 0)}`, v: n(eff(lo) * Q) },
        { t: `The put makes sure the firm never gets less than ${n(K - prem)} per ${u} (a floor). The firm still gains if the price is high.` },
      ] : [
        { t: `At ${n(hi, 0)} the market price is above the strike. The firm uses the call and buys at ${n(K, 0)}. Then add the cost of the option: ${n(K, 0)} + ${n(prem)}`, v: n(eff(hi)) },
        { t: `At ${n(lo, 0)} the market price is below the strike. The firm does not use the call and buys at ${n(lo, 0)}. It still paid for the option: ${n(lo, 0)} + ${n(prem)}`, v: n(eff(lo)) },
        { t: `For the total, multiply the price per ${u} in the high case by the amount bought: ${n(eff(hi))} × ${n(Q, 0)}`, v: n(eff(hi) * Q) },
        { t: `The call makes sure the firm never pays more than ${n(K + prem)} per ${u} (a cap). The firm still gains if the price is low.` },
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
      text: `<p>${f} must pay a supplier ${n(X, 0)} ${cur} in three months. It does not want to depend on the exchange rate. So it makes a forward contract today: it will buy the ${cur} in three months at a fixed rate of ${n(F0)} DKK per ${cur}. Three months later the real exchange rate is ${n(ST)} DKK per ${cur}.</p>
<p>What does the payment cost in DKK with the forward? What would it have cost without the forward? How much did the firm gain or lose on the forward contract itself?</p>`,
      how: `A forward fixes the price today. So with the forward, the cost is simply the amount × the forward rate, whatever happens later. The firm is the <b>buyer</b> of the currency (this is called being long). A buyer gains on the forward when the currency becomes more expensive than the agreed rate. The gain is (S<sub>T</sub> − F) × amount.`,
      vars: `Amount = ${n(X, 0)} ${cur} · F (the rate agreed today) = ${n(F0)} · S<sub>T</sub> (the real rate three months later) = ${n(ST)} · the firm buys the currency, so it is long`,
      data: [['Amount in ' + cur, X], ['Forward rate', F0], ['Exchange rate in 3 months', ST]],
      answers: [
        { label: 'Cost in DKK with the forward', value: X * F0, kind: 'money', mistakes: [{ value: X * ST, msg: 'You used the market rate three months later. With the forward, the firm pays the rate it agreed today. Use the forward rate.' }] },
        { label: 'Cost in DKK without a hedge', value: X * ST, kind: 'money', mistakes: [] },
        { label: 'Gain (+) or loss (−) on the forward', value: X * (ST - F0), kind: 'money', mistakes: [{ value: X * (F0 - ST), msg: 'The size is right, but the sign is wrong. The firm buys the currency. It gains when the market rate ends above the agreed rate: (S − F) × amount.' }] },
      ],
      steps: [
        { t: `With the forward the firm pays the agreed rate, whatever the market does: ${n(X, 0)} × ${n(F0)}`, v: n(X * F0) },
        { t: `Without the forward the firm would pay the market rate three months later: ${n(X, 0)} × ${n(ST)}`, v: n(X * ST) },
        { t: `The gain on the forward is the difference between the market rate and the agreed rate, times the amount: (${n(ST)} − ${n(F0)}) × ${n(X, 0)}`, v: n(X * (ST - F0)) },
        { t: ST > F0 ? 'The currency became more expensive, so the forward saved the firm money this time.' : 'The currency became cheaper, so this time the firm would have paid less without the forward. A hedge takes away risk. It does not promise the best result.' },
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
      text: `<p>${who} ${long ? 'buys' : 'sells'} ${c} futures contracts at a price of ${n(pr[0])}. One contract is for ${n(size, 0)} units. At the end of each of the next three days, the futures price is:</p>${table(['Day', '1', '2', '3'], [['Settlement price', n(pr[1]), n(pr[2]), n(pr[3])]])}
<p>How much money is added to (+) or taken from (−) ${who}'s account on day 2? What is the total gain or loss after day 3?</p>`,
      how: `Futures are settled every day. This is called marking to market: each day the gain or loss of that day is paid in or out. ${long ? 'A buyer gains when the price rises' : 'A seller gains when the price falls'}. Money for one day = ${long ? '(today\'s price − yesterday\'s price)' : '(yesterday\'s price − today\'s price)'} × contract size × number of contracts. The total over several days is the change from the first price to the last price.`,
      vars: `${who} has ${long ? 'bought (this is called long)' : 'sold (this is called short)'} · number of contracts = ${c} · contract size = ${n(size, 0)} units · for day 2, compare the day-2 price with the <b>day-1</b> price, not with the starting price`,
      data: [['Contracts', c], ['Contract size', size], ['Price at start', pr[0]], ['Day 1', pr[1]], ['Day 2', pr[2]], ['Day 3', pr[3]]],
      answers: [
        { label: 'Cash flow on day 2', value: d2, kind: 'money', mistakes: [
          { value: -d2, msg: long ? 'The size is right, but the sign is wrong. A buyer gains when the price goes up and loses when it goes down.' : 'The size is right, but the sign is wrong. A seller gains when the price goes down and loses when it goes up.' },
          { value: sgn * (pr[2] - pr[0]) * size * c, msg: 'You compared day 2 with the starting price. Futures are settled every day, so day 1 is already paid. Compare day 2 with day 1 only.' },
          { value: sgn * (pr[2] - pr[1]) * c, msg: 'You forgot the contract size. Each contract is for many units, so multiply by the contract size too.' }] },
        { label: 'Total gain or loss after day 3', value: tot, kind: 'money', mistakes: [{ value: -tot, msg: long ? 'The size is right, but the sign is wrong. A buyer gains when the price goes up.' : 'The size is right, but the sign is wrong. A seller gains when the price goes down.' }] },
      ],
      steps: [
        { t: `For day 2, take the price change from day 1 to day 2${long ? '' : ' and turn the sign, because a seller gains when the price falls'}. Multiply by the contract size and the number of contracts: ${long ? '' : '−'}(${n(pr[2])} − ${n(pr[1])}) × ${n(size, 0)} × ${c}`, v: n(d2) },
        { t: `For the total, the daily amounts add up to the change from the starting price to the day-3 price: ${long ? '' : '−'}(${n(pr[3])} − ${n(pr[0])}) × ${n(size, 0)} × ${c}`, v: n(tot) },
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
      text: `<p>Two firms can borrow at these interest rates. A fixed rate stays the same. A floating rate moves with a market rate called EURIBOR.</p>${table(['', 'Fixed rate', 'Floating rate'], [[fa, pp(fixA), 'EURIBOR + ' + pp(flA)], [fb, pp(fixB), 'EURIBOR + ' + pp(flB)]])}
<p>${fa} wants a loan with a floating rate. ${fb} wants a loan with a fixed rate. A bank offers to set up a swap (an exchange of interest payments) and wants ${pp(dealer)} for itself. The two firms share the rest of the gain equally.</p>
<p>(a) What is the total gain from the swap? (b) How much does each firm save? (c) What fixed rate does ${fb} pay in the end, with everything included? (d) How much above EURIBOR does ${fa} pay in the end?</p>`,
      how: `Compare the two firms in each market. ${fa} borrows cheaper in both markets, but it is not cheaper by the same amount in both. The difference between the two gaps is the total gain: |gap in fixed rates − gap in floating rates|. Each firm borrows where it is relatively best, and then they swap payments so each gets the kind of loan it wants. In the end each firm pays the rate it could get on its own, minus its share of the gain.`,
      vars: `Gap in fixed rates = ${pp(fixB)} − ${pp(fixA)} = ${pp(dFix)} · gap in floating rates = ${pp(flB)} − ${pp(flA)} = ${pp(dFl)} · the bank takes ${pp(dealer)} · EURIBOR is the same for both firms, so it drops out · on its own, ${fb} would pay a fixed ${pp(fixB)} and ${fa} would pay EURIBOR + ${pp(flA)}`,
      data: [['Firm', 'Fixed', 'Floating margin'], [fa, pp(fixA), pp(flA)], [fb, pp(fixB), pp(flB)], ['Bank fee', pp(dealer)]],
      answers: [
        { label: 'Total gain', value: total, kind: 'pct', mistakes: [{ value: dFix, msg: 'That is only the gap between the two fixed rates. The gain is the difference between the two gaps. Subtract the gap between the floating rates.' }, { value: dFix + dFl, msg: 'You added the two gaps. The gain comes from the gaps being different, so subtract one from the other.' }] },
        { label: 'Saving for each firm', value: each, kind: 'pct', mistakes: [{ value: total / 2, msg: 'You forgot the bank. The bank takes its part of the gain first. The two firms share what is left.' }] },
        { label: `Fixed rate paid by ${fb}`, value: fixB - each, kind: 'pct', mistakes: [{ value: fixA, msg: `That is the fixed rate of ${fa}. ${fb} does not get that rate. It pays its own fixed rate minus its saving.` }, { value: fixB - total / 2, msg: 'You gave the firm half of the whole gain. The bank takes its part first, so the saving for each firm is smaller.' }] },
        { label: `Margin over EURIBOR paid by ${fa}`, value: flA - each, kind: 'pct', mistakes: [{ value: flB - each, msg: `You started from the floating rate of ${fb}. Start from the rate ${fa} could get on its own, and take off its saving.` }] },
      ],
      steps: [
        { t: `First find the two gaps. In the fixed market ${fb} pays ${pp(dFix)} more. In the floating market it pays ${pp(dFl)} more. The gain is the difference between the gaps: ${pp(dFix)} − ${pp(dFl)}`, v: p(total, 3) },
        { t: `The bank takes its part first. The two firms share the rest equally: (${pp(total)} − ${pp(dealer)}) / 2`, v: p(each, 3) },
        { t: `${fb} wants a fixed rate. On its own it would pay ${pp(fixB)}. With the swap it saves its share: ${pp(fixB)} − ${pp(each)}`, v: p(fixB - each, 3) },
        { t: `${fa} wants a floating rate. On its own it would pay EURIBOR + ${pp(flA)}. With the swap it saves its share: EURIBOR + ${pp(flA)} − ${pp(each)}`, v: `${p(flA - each, 3)}, so it pays EURIBOR ${flA - each >= 0 ? '+' : '−'} ${pp(Math.abs(flA - each))}` },
        { t: `How it is done: ${fa} is ${pp(dFix)} cheaper in the fixed market but only ${pp(dFl)} cheaper in the floating market. So ${fa} is relatively best at fixed loans (its comparative advantage). ${fa} borrows fixed, ${fb} borrows floating, and they swap the payments through the bank.` },
      ],
    };
  },
};

export default {
  id: 'l8', n: 8, title: 'Hedging with derivatives', chapters: 'Ch 20 · List 9a',
  recap,
  exercises: [forward, futures, optionProfit, insure, synthetic, swap].map((e) => withHints(e, REFS)),
};
