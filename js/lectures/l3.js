// Lecture 3: bond valuation (Ch 6) and equity valuation (Ch 7).
import { n, s, p, ps } from '../core.js';
import * as F from '../fin.js';
import { bond, sum, withHints } from './h.js';
import REFS from '../refs/l3.js';

const recap = `
<h3>Words you need</h3>
<div class="formulas">
  <div>A <b>bond</b> is a loan that investors give to a company or a state. <b>Face value</b> (or par): the amount paid back at the end, here 1,000. <b>Coupon</b>: the interest the bond pays each year = coupon rate × face value. <b>Maturity</b>: the number of years until the face value is paid back.</div>
  <div><b>Yield to maturity (YTM)</b>: the yearly return investors want from the bond today. You use it as the discount rate. It changes with the market. The coupon never changes.</div>
  <div>A <b>dividend</b> is the cash a company pays per share. <b>Required return (R)</b>: the yearly return investors want from the share. <b>g</b>: how fast the dividend grows per year.</div>
</div>
<h3>Chapter 6: Bonds</h3>
<div class="formulas">
  <div><b>Bond price</b> = what all future payments are worth today. That is the present value (PV) of the coupons (equal yearly payments, so an annuity) plus the PV of the face value: P = C × [1 − 1/(1 + r)<sup>T</sup>] / r + F / (1 + r)<sup>T</sup> &nbsp; Excel: <code>=-PV(r, T, C, F)</code></div>
  <div><b>Semi-annual coupons</b> (paid twice a year): count everything in half-years. Use half the coupon (C/2), half the yield (r/2) and twice the number of periods (2T). The YTM you report per year is 2 × the half-year rate.</div>
  <div>If the YTM is higher than the coupon rate, the bond pays too little interest, so it sells at a <b>discount</b> (price below 1,000). If the YTM is lower than the coupon rate, it sells at a <b>premium</b> (price above 1,000). If they are equal, the price is exactly 1,000 (par).</div>
  <div><b>Finding the yield to maturity</b>: you know the price and look for the rate that makes the PV of the payments equal to that price. Excel: <code>=RATE(T, C, -P, F)</code>. <b>Current yield</b> = annual coupon / price.</div>
  <div><b>Interest-rate risk</b>: when yields go up, bond prices go down, and the other way round. A bond with many years left moves much more than a short one. As the end date gets closer, the price moves towards 1,000 ("pull to par").</div>
  <div><b>Zero-coupon bond</b> (pays no coupons, only the face value at the end): P = F / (1 + r/2)<sup>2T</sup>. This course counts in half-years for zeros. The price rises every year. That rise counts as interest ("imputed interest"), and the company can deduct it from its taxable income.</div>
  <div><b>Fisher effect</b>: the <b>nominal</b> rate R is the rate you see at the bank. The <b>real</b> rate r is what you earn after prices have gone up (inflation h). (1 + R) = (1 + r)(1 + h), so r = (1 + R)/(1 + h) − 1.</div>
</div>
<h3>Chapter 7: Shares</h3>
<div class="formulas">
  <div><b>Same dividend forever</b> (zero growth): P<sub>0</sub> = D / R</div>
  <div><b>Dividend growth model (Gordon)</b>, for a dividend that grows at the same rate g forever: P<sub>0</sub> = D<sub>1</sub> / (R − g) = D<sub>0</sub>(1 + g) / (R − g). D<sub>0</sub> is the dividend just paid, D<sub>1</sub> is the dividend next year. It also works when g is negative (falling dividends). R must be larger than g.</div>
  <div>Price in year t: P<sub>t</sub> = D<sub>t+1</sub> / (R − g) = P<sub>0</sub>(1 + g)<sup>t</sup>. The price grows at the same rate as the dividend.</div>
  <div><b>Required return</b> has two parts: R = D<sub>1</sub>/P<sub>0</sub> + g. D<sub>1</sub>/P<sub>0</sub> is the <b>dividend yield</b> (cash you get, as a share of the price). g is the <b>capital-gains yield</b> (how much the price rises).</div>
  <div><b>Two-stage growth</b> (fast growth for T years, then slow growth forever): (1) write down each dividend of the fast years and discount it to today. (2) At year T, growth becomes constant, so use Gordon there: P<sub>T</sub> = D<sub>T+1</sub> / (R − g<sub>2</sub>). (3) Discount P<sub>T</sub> back T years and add it.</div>
  <div><b>Required return that changes over time</b>: start at the end, where the rate no longer changes, and use Gordon there. Then go backwards block by block. Discount each block with the rate that applies in those years.</div>
</div>
<p class="tip">The Gordon formula always has <b>next</b> year's dividend on top. If the text says "just paid", that dividend is D<sub>0</sub>. Multiply it by (1 + g) first to get D<sub>1</sub>.</p>
`;

const bondAnnual = {
  id: 'bond-price', title: 'Bond price and a change in the yield', ch: 'Ch 6',
  gen(r) {
    const c = r.step(0.03, 0.09, 0.005), T = r.int(5, 25);
    const y = +(c + r.pick([-0.02, -0.015, -0.01, -0.005, 0.005, 0.01, 0.015, 0.02])).toFixed(4);
    const y2 = +(y + r.pick(y > 0.025 ? [-0.015, -0.01, 0.01, 0.015, 0.02, 0.03] : [0.01, 0.015, 0.02, 0.03])).toFixed(4);
    const C = c * 1000, P = bond(c, y, T), P2 = bond(c, y2, T), ch = P2 / P - 1;
    return {
      text: `<p>A company has issued a ${T}-year bond with a face value of 1,000 and an annual coupon of ${ps(c)}. Investors require a yield to maturity of ${ps(y)} on similar bonds.</p>
<p>(a) What is the price of the bond? Is it at a premium or a discount?<br>(b) The market yield changes to ${ps(y2)}. What is the new price, and by how many percent did the price change?</p>`,
      how: `A bond pays the same coupon (interest) every year and the face value at the end. Its price is what those payments are worth today: the present value of the coupons (an annuity, because they are equal) plus the present value of the face value (one single amount). The <b>coupon rate</b> only tells you how big the payment is. The <b>yield</b> (the return investors want) is the rate you discount with.`,
      vars: `C (payment) = ${ps(c)} × 1,000 = ${n(C, 0)} · F (face value) = 1,000 · T = ${T} · r (discount rate) = the yield, ${ps(y)}, then ${ps(y2)}`,
      data: [['Face value', 1000], ['Coupon rate', ps(c)], ['Years to maturity', T], ['Required yield', ps(y)], ['New yield', ps(y2)]],
      answers: [
        { label: `Price at ${ps(y)}`, value: P, kind: 'money', mistakes: [
          { value: bond(y, c, T), msg: 'You swapped the coupon rate and the yield. The coupon rate decides the payment (coupon rate × 1,000). The yield is the rate you discount with.' },
          { value: -F.pv(y, T, C, 0), msg: 'That is only what the coupons are worth today. The bond also pays back 1,000 at the end. Add the present value of that 1,000.' },
          { value: 1000 / Math.pow(1 + y, T), msg: 'That is only what the 1,000 at the end is worth today. The bond also pays a coupon every year. Add the present value of the coupons.' },
          { value: bond(c, y, T, 1000, 2), msg: 'You priced it with semi-annual coupons. This bond pays once a year.' }] },
        { label: `Price at ${ps(y2)}`, value: P2, kind: 'money', mistakes: [
          { value: bond(y2, y2, T), msg: 'The coupon does not change when the market yield changes. Only the discount rate does.' }] },
        { label: 'Price change in %', value: ch, kind: 'pct', mistakes: [
          { value: P2 / P, msg: 'That is the ratio of the prices. Subtract 1 to get the percentage change.' },
          { value: P / P2 - 1, msg: 'Divide by the old price, not the new one: new/old − 1.' }] },
      ],
      steps: [
        { t: `First find the yearly coupon (the interest payment): ${ps(c)} × 1,000 = ${n(C, 0)} per year` },
        { t: `The price is what the coupons and the face value are worth today. Discount with the yield: ${n(C, 0)} × [1 − 1/(1 + ${y})^${T}] / ${y} + 1,000/(1 + ${y})^${T}`, x: `=-PV(${y}, ${T}, ${C}, 1000)`, v: n(P) },
        { t: `The yield (${ps(y)}) is ${y > c ? 'above' : 'below'} the coupon rate (${ps(c)}), so the bond sells at a <b>${y > c ? 'discount' : 'premium'}</b>.` },
        { t: `Price the bond again with the new yield of ${ps(y2)}. The coupon stays the same`, x: `=-PV(${y2}, ${T}, ${C}, 1000)`, v: n(P2) },
        { t: `Percentage change = new price / old price − 1 = ${n(P2)} / ${n(P)} − 1. The yield went ${y2 > y ? 'up' : 'down'}, so the price went ${y2 > y ? 'down' : 'up'}.`, v: p(ch) },
      ],
    };
  },
};

const bondSemi = {
  id: 'bond-semi', title: 'Bond with semi-annual coupons', ch: 'Ch 6',
  gen(r) {
    const c = r.step(0.04, 0.10, 0.005), T = r.int(4, 30);
    const y = +(c + r.pick([-0.02, -0.01, -0.005, 0.005, 0.01, 0.02])).toFixed(4);
    const P = bond(c, y, T, 1000, 2);
    return {
      text: `<p>A bond has a face value of 1,000, a coupon rate of ${ps(c)} paid <b>semi-annually</b>, and ${T} years to maturity. The yield to maturity is ${ps(y)} (quoted per year, compounded semi-annually). What is the price?</p>`,
      how: `The words "paid semi-annually" (twice a year) are the signal. It is the normal bond formula: present value of the coupons plus present value of the face value. But you count in half-years: half the coupon, half the yield, and twice as many periods.`,
      vars: `C per period = ${ps(c)} × 1,000 / 2 = ${n(c * 500)} · r per period = ${ps(y)} / 2 · number of periods = 2 × ${T} = ${2 * T} · F = 1,000`,
      data: [['Face value', 1000], ['Coupon rate (per year)', ps(c)], ['Years', T], ['YTM (per year)', ps(y)], ['Coupons per year', 2]],
      answers: [{ label: 'Bond price', value: P, kind: 'money', mistakes: [
        { value: bond(c, y, T), msg: 'You priced it as an annual bond. With semi-annual coupons use half the coupon, half the yield and twice the number of periods.' },
        { value: -F.pv(y / 2, T, c * 500, 1000), msg: 'You halved the rate and the coupon but kept the number of years as periods. There are 2 × years periods.' },
        { value: -F.pv(y / 2, 2 * T, c * 1000, 1000), msg: 'You forgot to halve the coupon. Each half-year pays coupon rate × 1,000 / 2.' },
        { value: -F.pv(y, 2 * T, c * 500, 1000), msg: 'You forgot to halve the yield. The rate per half-year is YTM / 2.' }] }],
      steps: [
        { t: `Coupons are paid twice a year, so count in half-years: coupon = ${ps(c)} × 1,000 / 2 = ${n(c * 500)}, rate = ${ps(y)} / 2 = ${ps(y / 2)}, periods = 2 × ${T} = ${2 * T}` },
        { t: 'Price = present value of all the half-year coupons + present value of the face value, using the half-year numbers', x: `=-PV(${+(y / 2).toFixed(6)}, ${2 * T}, ${+(c * 500).toFixed(2)}, 1000)`, v: n(P) },
      ],
    };
  },
};

const pullToPar = {
  id: 'pull-to-par', title: 'Price over time (pull to par)', ch: 'Ch 6',
  gen(r) {
    const c = r.step(0.04, 0.10, 0.01), prem = r.chance(0.5);
    const y = +(c + (prem ? -1 : 1) * r.pick([0.01, 0.02, 0.03])).toFixed(4);
    const T = r.int(10, 20), k = r.int(3, T - 4);
    const P0 = bond(c, y, T), Pk = bond(c, y, T - k), P1 = bond(c, y, 1);
    return {
      text: `<p>Bond ${prem ? 'X' : 'Y'} pays an annual coupon of ${ps(c)}, has a yield to maturity of ${ps(y)}, a face value of 1,000 and ${T} years to maturity. Assume the yield stays the same.</p>
<p>What is the price today, in ${k} years, and one year before maturity?</p>`,
      how: `You price the same bond three times with the bond formula. The coupon and the yield stay the same. The only thing that changes is how many years are <b>left</b> until the bond is paid back (maturity).`,
      vars: `C = ${n(c * 1000, 0)} · r = ${ps(y)} · F = 1,000 · T = years remaining: ${T} today, ${T - k} in ${k} years, 1 at the end`,
      data: [['Face value', 1000], ['Coupon rate', ps(c)], ['YTM', ps(y)], ['Years to maturity', T], ['Years from now', k]],
      answers: [
        { label: 'Price today', value: P0, kind: 'money', mistakes: [{ value: bond(y, c, T), msg: 'You swapped the coupon rate and the yield.' }] },
        { label: `Price in ${k} years`, value: Pk, kind: 'money', mistakes: [
          { value: bond(c, y, k), msg: `In ${k} years the bond has ${T} − ${k} = ${T - k} years left. You used ${k} as the remaining life.` },
          { value: P0 * Math.pow(1 + y, k), msg: 'Do not compound the price forward. Re-price the bond with the years that remain.' }] },
        { label: 'Price 1 year before maturity', value: P1, kind: 'money', mistakes: [{ value: 1000, msg: 'It equals 1,000 only at maturity. One year before, one coupon and the face value are still to come.' }] },
      ],
      steps: [
        { t: `Price today: the bond has ${T} years left`, x: `=-PV(${y}, ${T}, ${c * 1000}, 1000)`, v: n(P0) },
        { t: `Price in ${k} years: then only ${T} − ${k} = ${T - k} years are left, so use ${T - k} as the number of periods`, x: `=-PV(${y}, ${T - k}, ${c * 1000}, 1000)`, v: n(Pk) },
        { t: `One year before the end, only the last coupon and the face value are left. Discount them one year: (${n(c * 1000, 0)} + 1,000) / (1 + ${y})`, v: n(P1) },
        { t: `The price ${prem ? 'starts above 1,000 (a premium bond) and falls' : 'starts below 1,000 (a discount bond) and rises'} towards 1,000 as the end date gets closer. This is called the pull to par.` },
      ],
    };
  },
};

const rateRisk = {
  id: 'rate-risk', title: 'Interest-rate risk: short vs long bond', ch: 'Ch 6',
  gen(r) {
    const c = r.step(0.04, 0.10, 0.01), Ts = r.int(2, 5), Tl = r.pick([15, 20, 25, 30]);
    const d = r.pick([-0.02, -0.01, 0.01, 0.02]), y2 = +(c + d).toFixed(4);
    const Ps = bond(c, y2, Ts, 1000, 2), Pl = bond(c, y2, Tl, 1000, 2);
    return {
      text: `<p>Two bonds both pay a ${ps(c)} coupon semi-annually and both sell at par (1,000) today. Bond S has ${Ts} years to maturity and bond L has ${Tl} years.</p>
<p>Market yields suddenly ${d > 0 ? 'rise' : 'fall'} by ${ps(Math.abs(d))} to ${ps(y2)}. By how many percent does the price of each bond change?</p>`,
      how: `"Sells at par" means the price today is 1,000, and then the yield today equals the coupon rate. So you only need the new prices. Price each bond at the new yield (count in half-years, because coupons are paid twice a year). Then compare each new price with 1,000.`,
      vars: `C per half-year = ${n(c * 500)} · new r per half-year = ${ps(y2)} / 2 · periods = 2 × years (${2 * Ts} and ${2 * Tl}) · old price = 1,000`,
      data: [['Coupon rate', ps(c)], ['Old yield', ps(c)], ['New yield', ps(y2)], ['Years, bond S', Ts], ['Years, bond L', Tl], ['Face value', 1000]],
      answers: [
        { label: 'Price change of bond S (%)', value: Ps / 1000 - 1, kind: 'pct', mistakes: [
          { value: bond(c, y2, Ts) / 1000 - 1, msg: 'You used annual coupons. These bonds pay semi-annually: half the coupon, half the yield, twice the periods.' },
          { value: Pl / 1000 - 1, msg: 'That is the change for the long bond.' }] },
        { label: 'Price change of bond L (%)', value: Pl / 1000 - 1, kind: 'pct', mistakes: [
          { value: bond(c, y2, Tl) / 1000 - 1, msg: 'You used annual coupons. These bonds pay semi-annually.' }] },
      ],
      steps: [
        { t: 'Both bonds sell at par. That means the old price is 1,000 and the old yield equals the coupon rate. So you only need the new prices.' },
        { t: `New price of the short bond S at ${ps(y2)} (half-year numbers), then compare with 1,000`, x: `=-PV(${+(y2 / 2).toFixed(5)}, ${2 * Ts}, ${c * 500}, 1000)`, v: `${n(Ps)}, a change of ${p(Ps / 1000 - 1)}` },
        { t: `New price of the long bond L at ${ps(y2)} (half-year numbers), then compare with 1,000`, x: `=-PV(${+(y2 / 2).toFixed(5)}, ${2 * Tl}, ${c * 500}, 1000)`, v: `${n(Pl)}, a change of ${p(Pl / 1000 - 1)}` },
        { t: 'The long bond changes much more. The longer you have to wait for your money, the more the price reacts to a change in yields. This is interest-rate risk.' },
      ],
    };
  },
};

const ytm = {
  id: 'ytm', title: 'Yield to maturity and current yield', ch: 'Ch 6',
  gen(r) {
    const c = r.step(0.03, 0.09, 0.005), T = r.int(5, 20), semi = r.chance(0.5), m = semi ? 2 : 1;
    const P = +(Math.round(bond(c, c + r.step(-0.02, 0.025, 0.0025), T, 1000, m) * 100) / 100 + (r.chance(0.5) ? 1.5 : 0)).toFixed(2);
    const per = F.rate(T * m, c * 1000 / m, -P, 1000), y = per * m, cy = c * 1000 / P;
    return {
      text: `<p>A bond with a face value of 1,000 and a ${ps(c)} coupon paid ${semi ? 'semi-annually' : 'annually'} has ${T} years to maturity and sells for ${n(P)}.</p>
<p>What is the yield to maturity (quoted per year) and the current yield?</p>`,
      how: `Here you know the price and look for the rate. The rate that makes the bond's payments worth exactly the price is the yield to maturity. You cannot solve the bond formula for the rate by hand, so let the spreadsheet search for it with RATE. The current yield is much simpler: yearly coupon divided by price.`,
      vars: `PV = the price, ${n(P)} (negative in RATE) · payment = ${n(c * 1000 / m)} per period · FV = 1,000 · periods = ${T * m}`,
      data: [['Price', P], ['Face value', 1000], ['Coupon rate', ps(c)], ['Years', T], ['Coupons per year', m]],
      answers: [
        { label: 'Yield to maturity (per year)', value: y, kind: 'pct', mistakes: [
          ...(semi ? [{ value: per, msg: 'That is the yield per half-year. The quoted YTM is 2 × that rate.' },
            { value: F.rate(T, c * 1000, -P, 1000), msg: 'You treated the coupons as annual. Use half the coupon and 2 × years periods, then multiply the rate by 2.' }] : []),
          { value: cy, msg: 'That is the current yield (coupon / price). The yield to maturity also counts that the price moves to 1,000 by the end. Use RATE to find it.' },
          { value: c, msg: 'That is the coupon rate. The YTM equals the coupon rate only when the price is 1,000.' }] },
        { label: 'Current yield', value: cy, kind: 'pct', mistakes: [{ value: c, msg: 'Current yield = annual coupon / price, not coupon / face value.' }] },
      ],
      steps: [
        { t: `Let the spreadsheet search for the rate that makes the present value of ${semi ? `${2 * T} half-year coupons of ${n(c * 500)}` : `${T} coupons of ${n(c * 1000, 0)}`} plus 1,000 equal to ${n(P)}`, x: `=RATE(${T * m}, ${+(c * 1000 / m).toFixed(2)}, -${P}, 1000)`, v: p(per, 4) + (semi ? ' per half-year' : '') },
        ...(semi ? [{ t: `RATE gave a rate per half-year. The yield to maturity is given per year, so multiply by 2: 2 × ${p(per, 4)}`, v: p(y) }] : []),
        { t: `Current yield = yearly coupon / price = ${n(c * 1000, 0)} / ${n(P)}`, v: p(cy) },
      ],
    };
  },
};

const zeros = {
  id: 'zeros', title: 'Zero-coupon bonds: raising money', ch: 'Ch 6',
  gen(r) {
    const X = r.step(10, 60, 5) * 1e6, T = r.pick([10, 15, 20, 25, 30]), y = r.step(0.05, 0.10, 0.005), t = r.pick([0.22, 0.25, 0.28, 0.30, 0.35]);
    const P = 1000 / Math.pow(1 + y / 2, 2 * T), N = X / P, rep = N * 1000;
    const P1 = 1000 / Math.pow(1 + y / 2, 2 * T - 2), save = N * (P1 - P) * t;
    return {
      text: `<p>A company needs to raise ${n(X, 0)} and will issue ${T}-year zero-coupon bonds with a face value of 1,000. The required return is ${ps(y)} per year (semi-annual compounding, as in the course). The tax rate is ${ps(t)}.</p>
<p>(a) What is the price of one zero today? (b) How many zeros must be issued? (c) What is the total repayment at maturity? (d) What is the tax saving in the first year from the imputed interest?</p>`,
      how: `A zero-coupon bond pays no interest along the way. It only pays the face value at the end. So its price is the present value of one single amount (this course counts in half-years for zeros). The company gets only the price per bond, so number of bonds = money needed / price. The price goes up each year, and that rise counts as interest that lowers the tax bill.`,
      vars: `F = 1,000 · r per half-year = ${ps(y)} / 2 · periods = ${2 * T} · amount needed = ${n(X, 0)} · tax rate = ${ps(t)}`,
      data: [['Amount to raise', X], ['Years', T], ['Required return', ps(y)], ['Tax rate', ps(t)], ['Face value', 1000]],
      answers: [
        { label: 'Price of one zero', value: P, kind: 'money', mistakes: [{ value: 1000 / Math.pow(1 + y, T), msg: 'This course prices zeros with semi-annual compounding: 1,000 / (1 + r/2)^(2T).' }] },
        { label: 'Number of zeros', value: N, kind: 'num', mistakes: [{ value: X / 1000, msg: 'That is the number of bonds if they sold at 1,000 each. Zeros sell far below face value: divide by the price.' }] },
        { label: 'Total repayment at maturity', value: rep, kind: 'money', mistakes: [{ value: X, msg: 'The company receives that amount today, but it repays 1,000 per bond at maturity.' }] },
        { label: 'Tax saving in year 1', value: save, kind: 'money', mistakes: [
          { value: N * (P1 - P), msg: 'That is the imputed interest. The tax saving is the interest × the tax rate.' },
          { value: N * (1000 / Math.pow(1 + y / 2, 2 * T - 1) - P) * t, msg: 'One year is two half-year periods: price after one year = 1,000 / (1 + r/2)^(2T − 2).' }] },
      ],
      steps: [
        { t: `A zero only pays 1,000 at the end. Discount it in half-years: 1,000 / (1 + ${y}/2)^${2 * T}`, v: n(P) },
        { t: `Each zero brings in only its price today. Number of zeros = money needed / price = ${n(X, 0)} / ${n(P)}`, v: n(N, 0) },
        { t: 'At the end the company pays 1,000 for every zero: number × 1,000', v: n(rep, 0) },
        { t: `After one year there are two half-years fewer left: price = 1,000 / (1 + ${y}/2)^${2 * T - 2} = ${n(P1)}. The rise in price is the interest for the year (imputed interest): ${n(P1)} − ${n(P)} = ${n(P1 - P)} per bond` },
        { t: `The company can deduct this interest, so it saves tax: number of zeros × ${n(P1 - P)} × ${ps(t)}`, v: n(save) },
      ],
    };
  },
};

const fisher = {
  id: 'fisher', title: 'Fisher effect and saving in real terms', ch: 'Ch 6',
  gen(r) {
    const R = r.step(0.06, 0.12, 0.005), h = r.step(0.015, 0.045, 0.001), T = r.int(20, 40), X = r.step(0.5, 3, 0.25) * 1e6;
    const rr = (1 + R) / (1 + h) - 1, c = -F.pmt(rr, T, 0, X);
    return {
      text: `<p>You want ${n(X, 0)} <b>in today's purchasing power</b> when you retire in ${T} years. Your investments earn a nominal ${ps(R)} per year and inflation is expected to be ${ps(h)} per year.</p>
<p>What is the real rate of return, and how much must you save at the end of each year in real terms?</p>`,
      how: `"In today's purchasing power" means the target is a <b>real</b> amount: it is measured in what money can buy today. So you must also use the <b>real</b> rate (the return after inflation), which you get from the Fisher formula. After that it is a normal savings problem: you know the amount you want at the end (future value) and look for the yearly payment.`,
      vars: `R (nominal) = ${ps(R)} · h (inflation) = ${ps(h)} · FV = ${n(X, 0)} · T = ${T} · payment = unknown`,
      data: [['Target (real)', X], ['Years', T], ['Return on investments', ps(R)], ['Inflation', ps(h)]],
      answers: [
        { label: 'Real rate of return', value: rr, kind: 'pct', mistakes: [
          { value: R - h, msg: 'You subtracted inflation from the return. That is only a rough shortcut. The exact Fisher formula divides: (1 + R)/(1 + h) − 1.' },
          { value: (1 + R) * (1 + h) - 1, msg: 'You multiplied. To go from nominal to real you divide: (1 + R)/(1 + h) − 1.' }] },
        { label: 'Yearly saving (real)', value: c, kind: 'money', mistakes: [
          { value: -F.pmt(R, T, 0, X), msg: 'The target is in today\'s money (a real amount). So you must use the real rate (after inflation), not the nominal rate.' },
          { value: -F.pmt(R - h, T, 0, X), msg: 'You used the approximate real rate R − h. Use the exact one.' }] },
      ],
      steps: [
        { t: `First take inflation out of the return (Fisher). Real rate = (1 + ${R}) / (1 + ${h}) − 1`, v: p(rr, 4) },
        { t: `Now find the yearly saving that grows to the target. Use the real rate, because the target is in today's money: FV × r / [(1 + r)^T − 1]`, x: `=PMT(${+rr.toFixed(6)}, ${T}, 0, -${X})`, v: n(c) },
      ],
    };
  },
};

const gordon = {
  id: 'gordon', title: 'Dividend growth model: price and yields', ch: 'Ch 7',
  gen(r) {
    const neg = r.chance(0.25), D0 = r.step(0.5, 12, 0.25);
    const g = neg ? -r.step(0.02, 0.06, 0.01) : r.step(0.01, 0.07, 0.005);
    const R = +(Math.max(g, 0) + r.step(0.04, 0.10, 0.005)).toFixed(4), k = r.int(3, 10);
    const D1 = D0 * (1 + g), P0 = D1 / (R - g), Pk = P0 * Math.pow(1 + g, k);
    return {
      text: `<p>A company has just paid a dividend of ${n(D0)} per share. Dividends are expected to ${neg ? `<b>fall</b> by ${ps(-g)}` : `grow by ${ps(g)}`} per year forever, and investors require a return of ${ps(R)}.</p>
<p>What is the share price today, the dividend yield, the capital-gains yield, and the expected price in ${k} years?</p>`,
      how: `The dividend changes by the same percentage every year, forever. That is the signal for the dividend growth model (Gordon): P0 = D1 / (R − g). Look at the timing words. "Just paid" means the dividend is D0 (already gone), and you need D1 (next year) on top.`,
      vars: `D0 = ${n(D0)} (just paid) · g = ${ps(g)}${neg ? ' (negative, dividends fall)' : ''} · R = ${ps(R)} · D1 = D0 × (1 + g)`,
      data: [['Dividend just paid', D0], ['Dividend growth', ps(g)], ['Required return', ps(R)], ['Years ahead', k]],
      answers: [
        { label: 'Price today P0', value: P0, kind: 'money', mistakes: [
          { value: D0 / (R - g), msg: '"Just paid" means D0. The formula needs next year\'s dividend: D1 = D0 × (1 + g).' },
          { value: D1 / R, msg: 'You forgot the growth in the denominator: divide by (R − g).' },
          ...(neg ? [{ value: D0 * (1 - g) / (R + g), msg: 'Growth is negative here, so g is a negative number: D1 = D0 × (1 + g) is smaller than D0, and R − g becomes R plus the fall.' }] : [])] },
        { label: 'Dividend yield', value: D1 / P0, kind: 'pct', mistakes: [{ value: D0 / P0, msg: 'Dividend yield uses next year\'s dividend: D1 / P0.' }] },
        { label: 'Capital-gains yield', value: g, kind: 'pct', mistakes: [{ value: R, msg: 'That is the whole return. The capital-gains yield is only the part that comes from the price rising, and that equals g.' }] },
        { label: `Price in ${k} years`, value: Pk, kind: 'money', mistakes: [{ value: P0 * Math.pow(1 + R, k), msg: 'The price grows at the growth rate g, not at the required return R. The rest of the return is paid out as dividends.' }] },
      ],
      steps: [
        { t: `The dividend was just paid, so first find next year's dividend: D1 = ${n(D0)} × (1 + ${g < 0 ? `(${g})` : g})`, v: n(D1, 4) },
        { t: `Price today = next year's dividend / (required return − growth): P0 = ${n(D1, 4)} / (${R} − ${g < 0 ? `(${g})` : g})`, v: n(P0) },
        { t: `The return has two parts. Dividend yield (cash) = D1 / P0 = ${p(D1 / P0)}. Capital-gains yield (price change) = g = ${p(g)}. Together they give ${p(R)}, the required return.` },
        { t: `The price grows at the same rate as the dividend: P${k} = P0 × (1 + g)^${k}`, v: n(Pk) },
      ],
    };
  },
};

const HOWB = 'The dividend grows at the same rate forever, so use the dividend growth model (Gordon model): P0 = D1 / (R − g). D1 is next year\'s dividend. If you know the dividend just paid (D0), first find D1 = D0 × (1 + g). The model links four numbers: price, dividend, required return R and growth g. The text gives you three. Put them in and solve for the missing one.';
const dec = (x) => `${ps(x)} = ${+x.toFixed(6)}`;

const backOut = {
  id: 'gordon-solve', title: 'Dividend growth model: solve for D0, R or g', ch: 'Ch 7',
  gen(r) {
    const what = r.pick(['D0', 'R', 'g']);
    const D0t = r.step(0.8, 6, 0.05), gt = r.step(0.02, 0.06, 0.005), Rt = +(gt + r.step(0.04, 0.09, 0.005)).toFixed(4);
    const P = Math.round(D0t * (1 + gt) / (Rt - gt) * 100) / 100;
    if (what === 'D0') {
      const D1 = P * (Rt - gt), D0 = D1 / (1 + gt);
      return {
        text: `<p>A share sells for ${n(P)}. The required return is ${ps(Rt)} and dividends grow at ${ps(gt)} per year forever. What dividend was <b>just paid</b> (D<sub>0</sub>)?</p>`,
        how: HOWB, vars: `P0 = ${n(P)} (today's price) · R = ${ps(Rt)} · g = ${ps(gt)} · unknown: D0, the dividend already paid. Use the rates as decimals: ${dec(Rt)}, ${dec(gt)}.`,
        data: [['Share price', P], ['Required return', ps(Rt)], ['Dividend growth', ps(gt)]],
        answers: [{ label: 'Dividend just paid D0', value: D0, kind: 'money',
          setup: `<ol><li>Next year's dividend: D1 = P0 × (R − g) = ${n(P)} × (${Rt} − ${gt})</li><li>Go one year back to the dividend just paid: D0 = D1 / (1 + g) = D1 / (1 + ${gt})</li></ol>`,
          mistakes: [
            { value: D1, msg: 'That is next year\'s dividend D1. The question asks for the dividend just paid, one year earlier. Divide by (1 + g).' },
            { value: D1 * (1 + gt), msg: 'You went one year forward. D0 is one year BEFORE D1, so divide by (1 + g) instead of multiplying.' },
            { value: P * (Rt + gt) / (1 + gt), msg: 'The formula uses R minus g, not R plus g: D1 = P0 × (R − g).' },
            { value: P * Rt, msg: 'You left out the growth. Use D1 = P0 × (R − g), then D0 = D1 / (1 + g).' },
            { value: P * Rt / (1 + gt), msg: 'You left out the growth in the first step. Use D1 = P0 × (R − g), then D0 = D1 / (1 + g).' },
            { value: D0 * 100, msg: 'Use the rates as decimals: 9% is 0.09, not 9.' }] }],
        steps: [
          { t: `Rearrange the formula P0 = D1 / (R − g) to get next year's dividend: D1 = P0 × (R − g) = ${n(P)} × (${Rt} − ${gt})`, v: n(D1, 4) },
          { t: `The question asks for the dividend just paid, one year earlier. Divide by (1 + g): D0 = D1 / (1 + g) = ${n(D1, 4)} / ${+(1 + gt).toFixed(4)}`, v: n(D0) }],
      };
    }
    if (what === 'R') {
      const D1 = D0t * (1 + gt), R = D1 / P + gt;
      return {
        text: `<p>A share sells for ${n(P)}. It just paid a dividend of ${n(D0t)}, and dividends grow at ${ps(gt)} per year forever. What return do investors require?</p>`,
        how: HOWB, vars: `P0 = ${n(P)} · D0 = ${n(D0t)} (just paid, so D1 = D0 × (1 + g)) · g = ${ps(gt)} · unknown: R. Use the growth rate as a decimal: ${dec(gt)}.`,
        data: [['Share price', P], ['Dividend just paid', D0t], ['Dividend growth', ps(gt)]],
        answers: [{ label: 'Required return R', value: R, kind: 'pct',
          setup: `<ol><li>Next year's dividend: D1 = D0 × (1 + g) = ${n(D0t)} × (1 + ${gt})</li><li>Required return = dividend yield + growth: R = D1 / P0 + g = D1 / ${n(P)} + ${gt}</li></ol>`,
          mistakes: [
            { value: D0t / P + gt, msg: 'You used the dividend just paid (D0). The dividend yield needs next year\'s dividend: D1 = D0 × (1 + g). Then R = D1 / P0 + g.' },
            { value: D1 / P, msg: 'That is only the dividend yield (D1 / P0). The return also includes the growth of the price, which is g. Add g: R = D1 / P0 + g.' },
            { value: D0t / P, msg: 'That is only the dividend yield, and with the old dividend. Use D1 = D0 × (1 + g), then add g: R = D1 / P0 + g.' },
            { value: D1 / P - gt, msg: 'Add g, do not take it away: R = D1 / P0 + g.' }] }],
        steps: [
          { t: `The dividend was just paid, so first find next year's dividend: D1 = D0 × (1 + g) = ${n(D0t)} × (1 + ${gt})`, v: n(D1, 4) },
          { t: `Required return = dividend yield + growth: R = D1 / P0 + g = ${n(D1, 4)} / ${n(P)} + ${gt}`, v: p(R) }],
      };
    }
    const g = (P * Rt - D0t) / (P + D0t);
    return {
      text: `<p>A share sells for ${n(P)}. It just paid a dividend of ${n(D0t)} and investors require a return of ${ps(Rt)}. What growth rate of the dividend (the same every year, forever) does the market expect?</p>`,
      how: HOWB, vars: `P0 = ${n(P)} · D0 = ${n(D0t)} (just paid) · R = ${ps(Rt)} · unknown: g. Use the rate as a decimal: ${dec(Rt)}.`,
      data: [['Share price', P], ['Dividend just paid', D0t], ['Required return', ps(Rt)]],
      answers: [{ label: 'Growth rate g', value: g, kind: 'pct',
        setup: `<ol><li>Solve P0 = D0 × (1 + g) / (R − g) for g. You get g = (P0 × R − D0) / (P0 + D0)</li><li>Put in the numbers: g = (${n(P)} × ${Rt} − ${n(D0t)}) / (${n(P)} + ${n(D0t)})</li></ol>`,
        mistakes: [
          { value: Rt - D0t / P, msg: 'Not quite. Either you used D0 as if it were next year\'s dividend, or you forgot to add D0 in the bottom of the formula. The dividend was just paid, so the formula is g = (P0 × R − D0) / (P0 + D0).' },
          { value: (P * Rt - D0t) / (P - D0t), msg: 'Check the bottom of the formula: it is P0 + D0, not P0 − D0.' },
          { value: D0t / P, msg: 'That is the dividend yield, not the growth rate. Use g = (P0 × R − D0) / (P0 + D0).' }] }],
      steps: [
        { t: 'Start from P0 = D0 × (1 + g) / (R − g). Multiply both sides by (R − g): P0·R − P0·g = D0 + D0·g. Move all g terms to one side: P0·R − D0 = P0·g + D0·g = g × (P0 + D0). Divide by (P0 + D0): g = (P0·R − D0) / (P0 + D0)' },
        { t: `Put in the numbers: g = (${n(P)} × ${Rt} − ${n(D0t)}) / (${n(P)} + ${n(D0t)})`, v: p(g) },
      ],
    };
  },
};

const twoStage = {
  id: 'two-stage', title: 'Two-stage (supernormal) growth', ch: 'Ch 7',
  gen(r) {
    const D0 = r.step(0.5, 5, 0.25), g1 = r.step(0.12, 0.30, 0.01), T = r.int(2, 8), g2 = r.step(0.02, 0.07, 0.005);
    const R = +(g2 + r.step(0.04, 0.08, 0.005)).toFixed(4);
    const divs = Array.from({ length: T }, (_, i) => D0 * Math.pow(1 + g1, i + 1));
    const DT1 = divs[T - 1] * (1 + g2), PT = DT1 / (R - g2);
    const pvd = sum(divs.map((d, i) => d / Math.pow(1 + R, i + 1))), P0 = pvd + PT / Math.pow(1 + R, T);
    return {
      text: `<p>A fast-growing company just paid a dividend of ${n(D0)}. Dividends are expected to grow by ${ps(g1)} per year for the next ${T} years and by ${ps(g2)} per year after that, forever. The required return is ${ps(R)}.</p>
<p>What is the expected share price at the end of year ${T}, and what is the price today?</p>`,
      how: `The dividend first grows fast and later slowly. Gordon only works when growth is the same forever, so you cannot use it today. Split the problem in three: (1) write down the dividend of each fast year, (2) use Gordon at the year where growth <b>becomes</b> constant. That gives the share price at that year (the terminal price). (3) Discount the dividends and that price back to today and add them.`,
      vars: `D0 = ${n(D0)} · g1 = ${ps(g1)} for years 1 to ${T} · g2 = ${ps(g2)} from year ${T + 1} · R = ${ps(R)} · terminal price sits at year ${T}`,
      data: [['Dividend just paid', D0], ['Growth years 1 to ' + T, ps(g1)], ['Years of fast growth', T], ['Growth after', ps(g2)], ['Required return', ps(R)]],
      answers: [
        { label: `Price at year ${T}`, value: PT, kind: 'money', mistakes: [
          { value: divs[T - 1] / (R - g2), msg: `The price at year ${T} uses the dividend of year ${T + 1}: D${T} × (1 + g2).` },
          { value: divs[T - 1] * (1 + g1) / (R - g2), msg: `From year ${T + 1} the dividend grows at the low rate, so D${T + 1} = D${T} × (1 + ${ps(g2)}).` }] },
        { label: 'Price today', value: P0, kind: 'money', mistakes: [
          { value: PT / Math.pow(1 + R, T), msg: `You discounted the terminal price but left out the dividends of years 1 to ${T}.` },
          { value: pvd + PT, msg: `The terminal price is a year-${T} value. Discount it ${T} years.` },
          { value: pvd + PT / Math.pow(1 + R, T + 1), msg: `P${T} sits at year ${T}, so discount it ${T} years, not ${T + 1}.` }] },
      ],
      steps: [
        { t: `Write down the dividend of each fast year (each one is the one before × (1 + ${g1})): ${divs.map((d, i) => `D${i + 1} = ${n(d, 4)}`).join(', ')}` },
        { t: `From year ${T + 1} growth is constant, so Gordon works at year ${T}. It needs the dividend one year later: D${T + 1} = ${n(divs[T - 1], 4)} × (1 + ${g2}) = ${n(DT1, 4)}. Price at year ${T}: P${T} = ${n(DT1, 4)} / (${R} − ${g2})`, v: n(PT) },
        { t: `Discount the dividends of years 1 to ${T} to today at ${ps(R)}`, x: `=NPV(${R}, ${divs.map((d) => +d.toFixed(4)).join(', ')})`, v: n(pvd) },
        { t: `Price today = present value of the dividends + the year-${T} price discounted ${T} years: ${n(pvd)} + ${n(PT)} / (1 + ${R})^${T}`, v: n(P0) },
      ],
    };
  },
};

const changingR = {
  id: 'changing-r', title: 'Share price when the required return changes', ch: 'Ch 7',
  gen(r) {
    const D0 = r.step(0.4, 4, 0.05), g = r.step(0.03, 0.06, 0.005);
    const R3 = +(g + r.step(0.04, 0.06, 0.01)).toFixed(4), R2 = +(R3 + 0.02).toFixed(4), R1 = +(R2 + 0.02).toFixed(4);
    const D = (t) => D0 * Math.pow(1 + g, t);
    const P6 = D(7) / (R3 - g);
    const P3 = D(4) / (1 + R2) + D(5) / Math.pow(1 + R2, 2) + (D(6) + P6) / Math.pow(1 + R2, 3);
    const P0 = D(1) / (1 + R1) + D(2) / Math.pow(1 + R1, 2) + (D(3) + P3) / Math.pow(1 + R1, 3);
    return {
      text: `<p>A company just paid a dividend of ${n(D0)}, and dividends grow at ${ps(g)} per year forever. Because the company is young and risky, investors require ${ps(R1)} for the first three years, ${ps(R2)} for the next three years, and ${ps(R3)} after that.</p>
<p>What is the share price at year 6, at year 3 and today?</p>`,
      how: `The dividend grows at the same rate all the time, but the required return changes twice. Gordon needs one fixed rate, so it only works from year 6, when the rate stops changing. Work backwards: first the price at year 6 with Gordon. Then the price at year 3, using the rate for years 4 to 6. Then the price today, using the rate for years 1 to 3.`,
      vars: `D0 = ${n(D0)} · g = ${ps(g)} every year · R = ${ps(R1)} (years 1 to 3), ${ps(R2)} (years 4 to 6), ${ps(R3)} (after)`,
      data: [['Dividend just paid', D0], ['Dividend growth', ps(g)], ['R years 1-3', ps(R1)], ['R years 4-6', ps(R2)], ['R after year 6', ps(R3)]],
      answers: [
        { label: 'Price at year 6', value: P6, kind: 'money', mistakes: [{ value: D(6) / (R3 - g), msg: 'P6 uses the dividend of year 7: D0 × (1 + g)^7.' }] },
        { label: 'Price at year 3', value: P3, kind: 'money', mistakes: [{ value: D(4) / (R2 - g), msg: 'Gordon needs one fixed rate from then on. At year 3 the rate still changes later, so it does not work. Discount D4, D5, D6 and P6 with the rate for years 4 to 6.' }] },
        { label: 'Price today', value: P0, kind: 'money', mistakes: [{ value: D(1) / (R1 - g), msg: 'Gordon needs one fixed rate, but here the rate changes. Discount D1, D2, D3 and the price P3 with the rate for years 1 to 3.' }] },
      ],
      steps: [
        { t: `Write down the dividends D1 to D7 (each one is the one before × (1 + ${g})): ${[1, 2, 3, 4, 5, 6, 7].map((t) => n(D(t), 4)).join(', ')}` },
        { t: `After year 6 the rate no longer changes, so Gordon works there. Use the dividend of year 7: P6 = D7 / (R − g) = ${n(D(7), 4)} / (${R3} − ${g})`, v: n(P6) },
        { t: `Go back to year 3. Discount D4, D5, D6 and the price P6 with the rate for years 4 to 6: P3 = D4/(1 + ${R2}) + D5/(1 + ${R2})² + (D6 + P6)/(1 + ${R2})³`, x: `=NPV(${R2}, ${+D(4).toFixed(4)}, ${+D(5).toFixed(4)}, ${+D(6).toFixed(4)} + ${+P6.toFixed(4)})`, v: n(P3) },
        { t: `Go back to today. Discount D1, D2, D3 and the price P3 with the rate for years 1 to 3: P0 = D1/(1 + ${R1}) + D2/(1 + ${R1})² + (D3 + P3)/(1 + ${R1})³`, x: `=NPV(${R1}, ${+D(1).toFixed(4)}, ${+D(2).toFixed(4)}, ${+D(3).toFixed(4)} + ${+P3.toFixed(4)})`, v: n(P0) },
      ],
    };
  },
};

export default {
  id: 'l3', n: 3, title: 'Bonds, interest rates and equity valuation', chapters: 'Ch 6–7 · Lists 3a, 3b',
  recap,
  exercises: [bondAnnual, bondSemi, pullToPar, rateRisk, ytm, zeros, fisher, gordon, backOut, twoStage, changingR].map((e) => withHints(e, REFS)),
};
