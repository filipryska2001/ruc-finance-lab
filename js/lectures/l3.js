// Lecture 3: bond valuation (Ch 6) and equity valuation (Ch 7).
import { n, s, p, ps } from '../core.js';
import * as F from '../fin.js';
import { bond, sum, withHints } from './h.js';

const recap = `
<h3>Chapter 6: Bonds</h3>
<div class="formulas">
  <div><b>Bond price</b> = PV of the coupons (an annuity) + PV of the face value: P = C × [1 − 1/(1 + r)<sup>T</sup>] / r + F / (1 + r)<sup>T</sup> &nbsp; Excel: <code>=-PV(r, T, C, F)</code></div>
  <div><b>Semi-annual coupons</b>: use C/2, r/2 and 2T periods. The quoted yield (YTM) is 2 × the half-year rate.</div>
  <div>YTM &gt; coupon rate → the bond sells at a <b>discount</b> (below par). YTM &lt; coupon rate → <b>premium</b>. YTM = coupon rate → price = par.</div>
  <div><b>Yield to maturity</b>: the rate that makes the PV equal to the price. Excel: <code>=RATE(T, C, -P, F)</code>. <b>Current yield</b> = annual coupon / price.</div>
  <div><b>Interest-rate risk</b>: when yields rise, prices fall. Longer maturity and lower coupons mean bigger price changes. As maturity approaches the price is pulled to par.</div>
  <div><b>Zero-coupon bond</b>: P = F / (1 + r/2)<sup>2T</sup> (this course uses the semi-annual convention). The yearly price increase is "imputed interest" and is tax-deductible for the issuer.</div>
  <div><b>Fisher effect</b>: (1 + R) = (1 + r)(1 + h), so real rate r = (1 + R)/(1 + h) − 1. R = nominal rate, h = inflation.</div>
</div>
<h3>Chapter 7: Shares</h3>
<div class="formulas">
  <div><b>Zero growth</b>: P<sub>0</sub> = D / R</div>
  <div><b>Dividend growth model (Gordon)</b>: P<sub>0</sub> = D<sub>1</sub> / (R − g) = D<sub>0</sub>(1 + g) / (R − g). Works for negative g too. Needs R &gt; g.</div>
  <div>Price at any time: P<sub>t</sub> = D<sub>t+1</sub> / (R − g) = P<sub>0</sub>(1 + g)<sup>t</sup></div>
  <div><b>Required return</b>: R = D<sub>1</sub>/P<sub>0</sub> + g = dividend yield + capital-gains yield</div>
  <div><b>Two-stage growth</b>: discount each dividend of the fast-growth years, then add the terminal price P<sub>T</sub> = D<sub>T+1</sub> / (R − g<sub>2</sub>) discounted T years.</div>
  <div><b>Changing required returns</b>: work backwards from the last stage, discounting each block at its own rate.</div>
</div>
<p class="tip">The Gordon formula always uses <b>next</b> year's dividend on top. If the text says "just paid", that is D<sub>0</sub> and you must multiply by (1 + g) first.</p>
`;

const bondAnnual = {
  id: 'bond-price', title: 'Bond price and a change in the yield', ch: 'Ch 6',
  gen(r) {
    const c = r.step(0.03, 0.09, 0.005), T = r.int(5, 25);
    const y = +(c + r.pick([-0.02, -0.015, -0.01, -0.005, 0.005, 0.01, 0.015, 0.02])).toFixed(4);
    const y2 = +(y + r.pick([-0.015, -0.01, 0.01, 0.015, 0.02, 0.03])).toFixed(4);
    const C = c * 1000, P = bond(c, y, T), P2 = bond(c, y2, T), ch = P2 / P - 1;
    return {
      text: `<p>A company has issued a ${T}-year bond with a face value of 1,000 and an annual coupon of ${ps(c)}. Investors require a yield to maturity of ${ps(y)} on similar bonds.</p>
<p>(a) What is the price of the bond? Is it at a premium or a discount?<br>(b) The market yield changes to ${ps(y2)}. What is the new price, and by how many percent did the price change?</p>`,
      how: `A bond is a fixed coupon every year plus the face value at the end, so its price is the PV of an annuity plus the PV of a lump sum. The <b>coupon rate</b> only tells you the payment. The <b>yield</b> (what investors require) is the discount rate.`,
      vars: `C (payment) = ${ps(c)} × 1,000 = ${n(C, 0)} · F (face value) = 1,000 · T = ${T} · r (discount rate) = the yield, ${ps(y)}, then ${ps(y2)}`,
      data: [['Face value', 1000], ['Coupon rate', ps(c)], ['Years to maturity', T], ['Required yield', ps(y)], ['New yield', ps(y2)]],
      answers: [
        { label: `Price at ${ps(y)}`, value: P, kind: 'money', mistakes: [
          { value: bond(y, c, T), msg: 'You swapped the coupon rate and the yield. The coupon rate sets the payment (coupon rate × 1,000); the yield is the discount rate.' },
          { value: -F.pv(y, T, C, 0), msg: 'That is only the present value of the coupons. Add the present value of the 1,000 face value paid at maturity.' },
          { value: 1000 / Math.pow(1 + y, T), msg: 'That is only the present value of the face value. Add the present value of the coupons (an annuity).' },
          { value: bond(c, y, T, 1000, 2), msg: 'You priced it with semi-annual coupons. This bond pays once a year.' }] },
        { label: `Price at ${ps(y2)}`, value: P2, kind: 'money', mistakes: [
          { value: bond(y2, y2, T), msg: 'The coupon does not change when the market yield changes. Only the discount rate does.' }] },
        { label: 'Price change in %', value: ch, kind: 'pct', mistakes: [
          { value: P2 / P, msg: 'That is the ratio of the prices. Subtract 1 to get the percentage change.' },
          { value: P / P2 - 1, msg: 'Divide by the old price, not the new one: new/old − 1.' }] },
      ],
      steps: [
        { t: `Coupon = ${ps(c)} × 1,000 = ${n(C, 0)} per year` },
        { t: `Price = ${n(C, 0)} × [1 − 1/(1 + ${y})^${T}] / ${y} + 1,000/(1 + ${y})^${T}`, x: `=-PV(${y}, ${T}, ${C}, 1000)`, v: n(P) },
        { t: `The yield (${ps(y)}) is ${y > c ? 'above' : 'below'} the coupon rate (${ps(c)}), so the bond sells at a <b>${y > c ? 'discount' : 'premium'}</b>.` },
        { t: `New price at ${ps(y2)}`, x: `=-PV(${y2}, ${T}, ${C}, 1000)`, v: n(P2) },
        { t: `Change = ${n(P2)} / ${n(P)} − 1. Yields ${y2 > y ? 'up' : 'down'}, price ${y2 > y ? 'down' : 'up'}.`, v: p(ch) },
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
      how: `Same bond formula (annuity of coupons + PV of face value), but everything is counted in half-years: half the coupon, half the yield, twice the periods.`,
      vars: `C per period = ${ps(c)} × 1,000 / 2 = ${n(c * 500)} · r per period = ${ps(y)} / 2 · number of periods = 2 × ${T} = ${2 * T} · F = 1,000`,
      data: [['Face value', 1000], ['Coupon rate (per year)', ps(c)], ['Years', T], ['YTM (per year)', ps(y)], ['Coupons per year', 2]],
      answers: [{ label: 'Bond price', value: P, kind: 'money', mistakes: [
        { value: bond(c, y, T), msg: 'You priced it as an annual bond. With semi-annual coupons use half the coupon, half the yield and twice the number of periods.' },
        { value: -F.pv(y / 2, T, c * 500, 1000), msg: 'You halved the rate and the coupon but kept the number of years as periods. There are 2 × years periods.' },
        { value: -F.pv(y / 2, 2 * T, c * 1000, 1000), msg: 'You forgot to halve the coupon. Each half-year pays coupon rate × 1,000 / 2.' },
        { value: -F.pv(y, 2 * T, c * 500, 1000), msg: 'You forgot to halve the yield. The rate per half-year is YTM / 2.' }] }],
      steps: [
        { t: `Per half-year: coupon = ${ps(c)} × 1,000 / 2 = ${n(c * 500)}, rate = ${ps(y)} / 2 = ${ps(y / 2)}, periods = 2 × ${T} = ${2 * T}` },
        { t: 'Price = PV of the coupons + PV of the face value', x: `=-PV(${+(y / 2).toFixed(6)}, ${2 * T}, ${+(c * 500).toFixed(2)}, 1000)`, v: n(P) },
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
      how: `Price the same bond several times with the bond formula. The only thing that changes is how many years are <b>left</b> until maturity.`,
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
        { t: `Today, ${T} years left`, x: `=-PV(${y}, ${T}, ${c * 1000}, 1000)`, v: n(P0) },
        { t: `In ${k} years, ${T - k} years left`, x: `=-PV(${y}, ${T - k}, ${c * 1000}, 1000)`, v: n(Pk) },
        { t: `One year left: (${n(c * 1000, 0)} + 1,000) / (1 + ${y})`, v: n(P1) },
        { t: `A ${prem ? 'premium' : 'discount'} bond ${prem ? 'falls' : 'rises'} towards 1,000 as maturity gets closer. This is the pull to par.` },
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
      how: `"Sells at par" tells you the old price is 1,000 and the old yield equals the coupon rate. Re-price each bond at the new yield with the semi-annual bond formula and compare with 1,000.`,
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
        { t: 'Both bonds sell at par, so the old yield equals the coupon rate and the old price is 1,000.' },
        { t: `Bond S at ${ps(y2)}`, x: `=-PV(${+(y2 / 2).toFixed(5)}, ${2 * Ts}, ${c * 500}, 1000)`, v: `${n(Ps)}, a change of ${p(Ps / 1000 - 1)}` },
        { t: `Bond L at ${ps(y2)}`, x: `=-PV(${+(y2 / 2).toFixed(5)}, ${2 * Tl}, ${c * 500}, 1000)`, v: `${n(Pl)}, a change of ${p(Pl / 1000 - 1)}` },
        { t: 'The long bond moves much more: longer maturity means more interest-rate risk.' },
      ],
    };
  },
};

const ytm = {
  id: 'ytm', title: 'Yield to maturity and current yield', ch: 'Ch 6',
  gen(r) {
    const c = r.step(0.03, 0.09, 0.005), T = r.int(5, 20), semi = r.chance(0.5), m = semi ? 2 : 1;
    const P = Math.round(bond(c, c + r.step(-0.02, 0.025, 0.0025), T, 1000, m) * 100) / 100 + (r.chance(0.5) ? 1.5 : 0);
    const per = F.rate(T * m, c * 1000 / m, -P, 1000), y = per * m, cy = c * 1000 / P;
    return {
      text: `<p>A bond with a face value of 1,000 and a ${ps(c)} coupon paid ${semi ? 'semi-annually' : 'annually'} has ${T} years to maturity and sells for ${n(P)}.</p>
<p>What is the yield to maturity (quoted per year) and the current yield?</p>`,
      how: `Here the price is known and the discount rate is the unknown: that rate is the yield to maturity. There is no formula to rearrange, so use RATE (or trial and error). Current yield is simply coupon / price.`,
      vars: `PV = the price, ${n(P)} (negative in RATE) · payment = ${n(c * 1000 / m)} per period · FV = 1,000 · periods = ${T * m}`,
      data: [['Price', P], ['Face value', 1000], ['Coupon rate', ps(c)], ['Years', T], ['Coupons per year', m]],
      answers: [
        { label: 'Yield to maturity (per year)', value: y, kind: 'pct', mistakes: [
          ...(semi ? [{ value: per, msg: 'That is the yield per half-year. The quoted YTM is 2 × that rate.' },
            { value: F.rate(T, c * 1000, -P, 1000), msg: 'You treated the coupons as annual. Use half the coupon and 2 × years periods, then multiply the rate by 2.' }] : []),
          { value: cy, msg: 'That is the current yield (coupon / price). The YTM also counts the gain or loss up to the face value. Use RATE.' },
          { value: c, msg: 'That is the coupon rate. The YTM equals the coupon rate only when the price is 1,000.' }] },
        { label: 'Current yield', value: cy, kind: 'pct', mistakes: [{ value: c, msg: 'Current yield = annual coupon / price, not coupon / face value.' }] },
      ],
      steps: [
        { t: `Find the rate that makes the PV of ${semi ? `${2 * T} half-year coupons of ${n(c * 500)}` : `${T} coupons of ${n(c * 1000, 0)}`} plus 1,000 equal to ${n(P)}`, x: `=RATE(${T * m}, ${+(c * 1000 / m).toFixed(2)}, -${P}, 1000)`, v: p(per, 4) + (semi ? ' per half-year' : '') },
        ...(semi ? [{ t: `Quoted YTM = 2 × ${p(per, 4)}`, v: p(y) }] : []),
        { t: `Current yield = ${n(c * 1000, 0)} / ${n(P)}`, v: p(cy) },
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
      how: `A zero pays no coupons, so its price is just the PV of the face value (a lump sum, semi-annual compounding in this course). Number of bonds = money needed / price. The price rise during a year counts as interest for tax.`,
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
        { t: `Price = 1,000 / (1 + ${y}/2)^${2 * T}`, v: n(P) },
        { t: `Number of zeros = ${n(X, 0)} / ${n(P)}`, v: n(N, 0) },
        { t: 'Repayment = number × 1,000', v: n(rep, 0) },
        { t: `Price after one year = 1,000 / (1 + ${y}/2)^${2 * T - 2} = ${n(P1)}. Imputed interest per bond = ${n(P1)} − ${n(P)} = ${n(P1 - P)}` },
        { t: `Tax saving = number × ${n(P1 - P)} × ${ps(t)}`, v: n(save) },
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
      how: `"In today's purchasing power" means the target is a <b>real</b> amount, so discount with the <b>real</b> rate from the Fisher formula. After that it is an ordinary savings annuity: FV known, find the payment.`,
      vars: `R (nominal) = ${ps(R)} · h (inflation) = ${ps(h)} · FV = ${n(X, 0)} · T = ${T} · payment = unknown`,
      data: [['Target (real)', X], ['Years', T], ['Return on investments', ps(R)], ['Inflation', ps(h)]],
      answers: [
        { label: 'Real rate of return', value: rr, kind: 'pct', mistakes: [
          { value: R - h, msg: 'R − h is only an approximation. The exact Fisher formula is (1 + R)/(1 + h) − 1.' },
          { value: (1 + R) * (1 + h) - 1, msg: 'You multiplied. To go from nominal to real you divide: (1 + R)/(1 + h) − 1.' }] },
        { label: 'Yearly saving (real)', value: c, kind: 'money', mistakes: [
          { value: -F.pmt(R, T, 0, X), msg: 'The target is in real terms, so the payments must be found with the real rate, not the nominal rate.' },
          { value: -F.pmt(R - h, T, 0, X), msg: 'You used the approximate real rate R − h. Use the exact one.' }] },
      ],
      steps: [
        { t: `Real rate = (1 + ${R}) / (1 + ${h}) − 1`, v: p(rr, 4) },
        { t: `Saving = FV × r / [(1 + r)^T − 1] with the real rate`, x: `=PMT(${+rr.toFixed(6)}, ${T}, 0, -${X})`, v: n(c) },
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
      how: `Dividends that change at a constant rate forever → the dividend growth model (a growing perpetuity): P0 = D1 / (R − g). Watch the timing word: "just paid" is D0.`,
      vars: `D0 = ${n(D0)} (just paid) · g = ${ps(g)}${neg ? ' (negative, dividends fall)' : ''} · R = ${ps(R)} · D1 = D0 × (1 + g)`,
      data: [['Dividend just paid', D0], ['Dividend growth', ps(g)], ['Required return', ps(R)], ['Years ahead', k]],
      answers: [
        { label: 'Price today P0', value: P0, kind: 'money', mistakes: [
          { value: D0 / (R - g), msg: '"Just paid" means D0. The formula needs next year\'s dividend: D1 = D0 × (1 + g).' },
          { value: D1 / R, msg: 'You forgot the growth in the denominator: divide by (R − g).' },
          ...(neg ? [{ value: D0 * (1 - g) / (R + g), msg: 'Growth is negative here, so g is a negative number: D1 = D0 × (1 + g) is smaller than D0, and R − g becomes R plus the fall.' }] : [])] },
        { label: 'Dividend yield', value: D1 / P0, kind: 'pct', mistakes: [{ value: D0 / P0, msg: 'Dividend yield uses next year\'s dividend: D1 / P0.' }] },
        { label: 'Capital-gains yield', value: g, kind: 'pct', mistakes: [{ value: R, msg: 'That is the total return. Capital-gains yield = g; dividend yield + g = R.' }] },
        { label: `Price in ${k} years`, value: Pk, kind: 'money', mistakes: [{ value: P0 * Math.pow(1 + R, k), msg: 'The price grows at g, not at R. The rest of the return comes as dividends.' }] },
      ],
      steps: [
        { t: `D1 = ${n(D0)} × (1 + ${g})`, v: n(D1, 4) },
        { t: `P0 = D1 / (R − g) = ${n(D1, 4)} / (${R} − ${g < 0 ? `(${g})` : g})`, v: n(P0) },
        { t: `Dividend yield = D1 / P0 = ${p(D1 / P0)}; capital-gains yield = g = ${p(g)}; together ${p(R)} = R` },
        { t: `P${k} = P0 × (1 + g)^${k}`, v: n(Pk) },
      ],
    };
  },
};

const HOWB = 'Constant growth forever → the dividend growth model P0 = D0(1 + g)/(R − g). Three of the four numbers are given; rearrange the formula for the missing one.';

const backOut = {
  id: 'gordon-solve', title: 'Dividend growth model: solve for D0, R or g', ch: 'Ch 7',
  gen(r) {
    const what = r.pick(['D0', 'R', 'g']);
    const D0t = r.step(0.8, 6, 0.05), gt = r.step(0.02, 0.06, 0.005), Rt = +(gt + r.step(0.04, 0.09, 0.005)).toFixed(4);
    const P = Math.round(D0t * (1 + gt) / (Rt - gt) * 100) / 100;
    if (what === 'D0') {
      const D0 = P * (Rt - gt) / (1 + gt);
      return {
        text: `<p>A share sells for ${n(P)}. The required return is ${ps(Rt)} and dividends grow at ${ps(gt)} per year forever. What dividend was <b>just paid</b> (D<sub>0</sub>)?</p>`,
        how: HOWB, vars: `P0 = ${n(P)} (today's price) · R = ${ps(Rt)} · g = ${ps(gt)} · unknown: D0, the dividend already paid`,
        data: [['Share price', P], ['Required return', ps(Rt)], ['Dividend growth', ps(gt)]],
        answers: [{ label: 'Dividend just paid D0', value: D0, kind: 'money', mistakes: [{ value: P * (Rt - gt), msg: 'That is next year\'s dividend D1. Divide by (1 + g) to get the one just paid.' }] }],
        steps: [{ t: `D1 = P0 × (R − g) = ${n(P)} × (${Rt} − ${gt})`, v: n(P * (Rt - gt), 4) }, { t: 'D0 = D1 / (1 + g)', v: n(D0) }],
      };
    }
    if (what === 'R') {
      const R = D0t * (1 + gt) / P + gt;
      return {
        text: `<p>A share sells for ${n(P)}. It just paid a dividend of ${n(D0t)}, and dividends grow at ${ps(gt)} per year forever. What return do investors require?</p>`,
        how: HOWB, vars: `P0 = ${n(P)} · D0 = ${n(D0t)} (just paid, so D1 = D0 × (1 + g)) · g = ${ps(gt)} · unknown: R`,
        data: [['Share price', P], ['Dividend just paid', D0t], ['Dividend growth', ps(gt)]],
        answers: [{ label: 'Required return R', value: R, kind: 'pct', mistakes: [
          { value: D0t / P + gt, msg: 'Use next year\'s dividend D1 = D0 × (1 + g) in the dividend yield.' },
          { value: D0t * (1 + gt) / P, msg: 'That is only the dividend yield. Add the growth rate (capital-gains yield).' }] }],
        steps: [{ t: `D1 = ${n(D0t)} × (1 + ${gt}) = ${n(D0t * (1 + gt), 4)}` }, { t: `R = D1 / P0 + g = ${n(D0t * (1 + gt), 4)} / ${n(P)} + ${gt}`, v: p(R) }],
      };
    }
    const g = (P * Rt - D0t) / (P + D0t);
    return {
      text: `<p>A share sells for ${n(P)}. It just paid a dividend of ${n(D0t)} and investors require a return of ${ps(Rt)}. What constant growth rate of dividends does the market expect?</p>`,
      how: HOWB, vars: `P0 = ${n(P)} · D0 = ${n(D0t)} (just paid) · R = ${ps(Rt)} · unknown: g`,
      data: [['Share price', P], ['Dividend just paid', D0t], ['Required return', ps(Rt)]],
      answers: [{ label: 'Growth rate g', value: g, kind: 'pct', mistakes: [{ value: Rt - D0t / P, msg: 'That would be right if the dividend given was next year\'s. It was just paid, so P0 = D0(1 + g)/(R − g). Solve that for g.' }] }],
      steps: [
        { t: 'P0 = D0(1 + g)/(R − g) → P0·R − P0·g = D0 + D0·g → g = (P0·R − D0) / (P0 + D0)' },
        { t: `g = (${n(P)} × ${Rt} − ${n(D0t)}) / (${n(P)} + ${n(D0t)})`, v: p(g) },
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
      how: `Growth is not constant from the start, so Gordon cannot be used today. Split the problem: (1) list the dividends of the fast years, (2) use Gordon at the point where growth <b>becomes</b> constant to get a terminal price, (3) discount everything to today.`,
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
        { t: `Dividends: ${divs.map((d, i) => `D${i + 1} = ${n(d, 4)}`).join(', ')}` },
        { t: `D${T + 1} = ${n(divs[T - 1], 4)} × (1 + ${g2}) = ${n(DT1, 4)}; P${T} = ${n(DT1, 4)} / (${R} − ${g2})`, v: n(PT) },
        { t: `PV of D1 to D${T} at ${ps(R)}`, x: `=NPV(${R}, D1:D${T})`, v: n(pvd) },
        { t: `P0 = ${n(pvd)} + ${n(PT)} / (1 + ${R})^${T}`, v: n(P0) },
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
      how: `Growth is constant but the discount rate is not, so Gordon only works from the point where the rate stops changing (year 6). Work backwards: P6 with Gordon, then discount block by block, each block at its own rate.`,
      vars: `D0 = ${n(D0)} · g = ${ps(g)} every year · R = ${ps(R1)} (years 1 to 3), ${ps(R2)} (years 4 to 6), ${ps(R3)} (after)`,
      data: [['Dividend just paid', D0], ['Dividend growth', ps(g)], ['R years 1-3', ps(R1)], ['R years 4-6', ps(R2)], ['R after year 6', ps(R3)]],
      answers: [
        { label: 'Price at year 6', value: P6, kind: 'money', mistakes: [{ value: D(6) / (R3 - g), msg: 'P6 uses the dividend of year 7: D0 × (1 + g)^7.' }] },
        { label: 'Price at year 3', value: P3, kind: 'money', mistakes: [{ value: D(4) / (R2 - g), msg: 'Gordon cannot be used at year 3 because the required return changes later. Discount D4, D5, D6 and P6 at the year 4 to 6 rate.' }] },
        { label: 'Price today', value: P0, kind: 'money', mistakes: [{ value: D(1) / (R1 - g), msg: 'Gordon with one rate does not work here. Discount D1, D2, D3 and P3 at the first rate.' }] },
      ],
      steps: [
        { t: `Dividends D1 to D7: ${[1, 2, 3, 4, 5, 6, 7].map((t) => n(D(t), 4)).join(', ')}` },
        { t: `P6 = D7 / (R − g) = ${n(D(7), 4)} / (${R3} − ${g})`, v: n(P6) },
        { t: `P3 = D4/(1 + ${R2}) + D5/(1 + ${R2})² + (D6 + P6)/(1 + ${R2})³`, x: `=NPV(${R2}, D4, D5, D6 + P6)`, v: n(P3) },
        { t: `P0 = D1/(1 + ${R1}) + D2/(1 + ${R1})² + (D3 + P3)/(1 + ${R1})³`, x: `=NPV(${R1}, D1, D2, D3 + P3)`, v: n(P0) },
      ],
    };
  },
};

export default {
  id: 'l3', n: 3, title: 'Bonds, interest rates and equity valuation', chapters: 'Ch 6–7 · Lists 3a, 3b',
  recap,
  exercises: [bondAnnual, bondSemi, pullToPar, rateRisk, ytm, zeros, fisher, gordon, backOut, twoStage, changingR].map(withHints),
};
