// Lecture 2: discounted cash flow valuation (Ch 5).
import { n, s, p, ps } from '../core.js';
import * as F from '../fin.js';
import { firm, person, withHints } from './h.js';

const recap = `
<h3>Annuities and perpetuities</h3>
<div class="formulas">
  <div><b>PV of an annuity</b>: PV = C × [1 − 1/(1 + r)<sup>t</sup>] / r &nbsp; Excel: <code>=PV(r, t, -C)</code></div>
  <div><b>FV of an annuity</b>: FV = C × [(1 + r)<sup>t</sup> − 1] / r &nbsp; Excel: <code>=FV(r, t, -C)</code></div>
  <div><b>Payment</b> on a loan: C = PV × r / [1 − 1/(1 + r)<sup>t</sup>] &nbsp; Excel: <code>=PMT(r, t, -PV)</code></div>
  <div><b>Annuity due</b> (payments at the start of each period) = ordinary annuity × (1 + r). Excel: put 1 as the last argument (type).</div>
  <div><b>Perpetuity</b>: PV = C / r. <b>Growing perpetuity</b>: PV = C<sub>1</sub> / (r − g)</div>
  <div><b>Growing annuity</b>: PV = C<sub>1</sub> / (r − g) × [1 − ((1 + g)/(1 + r))<sup>t</sup>]</div>
  <div><b>Delayed cash flows</b>: the formulas give the value one period <i>before</i> the first payment. If the first payment is at year k, discount that value back k − 1 years.</div>
</div>
<h3>Uneven cash flows</h3>
<div class="formulas">
  <div>PV = Σ CF<sub>t</sub> / (1 + r)<sup>t</sup> &nbsp; Excel: <code>=NPV(r, CF1:CFn)</code> (NPV starts discounting at year 1; add a year-0 cash flow separately)</div>
</div>
<h3>Compounding and effective rates</h3>
<div class="formulas">
  <div>A quoted rate (APR) q "compounded m times a year" means a rate of q/m per period.</div>
  <div><b>Effective annual rate</b>: EAR = (1 + q/m)<sup>m</sup> − 1 &nbsp; Excel: <code>=EFFECT(q, m)</code></div>
  <div><b>Continuous compounding</b>: EAR = e<sup>q</sup> − 1; FV = PV × e<sup>q·t</sup> &nbsp; Excel: <code>=EXP(q*t)</code></div>
  <div>To match another payment frequency k, convert the EAR: rate per period = (1 + EAR)<sup>1/k</sup> − 1</div>
  <div><b>Effective rate of a loan with fees</b>: find the rate that sets what you actually receive equal to the PV of what you pay: <code>=RATE(n, -payment, amount received)</code>, then EAR = (1 + r)<sup>12</sup> − 1 for monthly payments.</div>
</div>
<h3>Retirement problems</h3>
<div class="formulas">
  <div>Work backwards: (1) PV at retirement of the withdrawals (an annuity), (2) that amount is the FV target of the savings, (3) solve for the deposit with PMT.</div>
</div>
<p class="tip">Keep full precision in intermediate steps (use cell references, not rounded numbers). The official solutions round rates on the slides, so their answers can differ from Excel in the last digits.</p>
`;

const loanPmt = {
  id: 'loan-pmt', title: 'Loan payments (annuity)', ch: 'Ch 5',
  gen(r) {
    const L = r.step(10000, 400000, 1000), q = r.step(0.02, 0.10, 0.0025), yrs = r.pick([3, 4, 5, 10, 15, 20, 25, 30]);
    const nm = yrs * 12, rm = q / 12;
    const c = -F.pmt(rm, nm, L);
    const total = c * nm - L;
    const what = L > 60000 ? 'a flat' : 'a used car', who = person(r);
    return {
      text: `<p>${who} borrows ${n(L, 0)} from the bank to buy ${what}. The bank quotes ${ps(q)} per year, compounded monthly, and the loan is repaid in equal monthly instalments over ${yrs} years, starting one month from now.</p><p>How much is each instalment, and how much interest does ${who} pay in total over the life of the loan?</p>`,
      how: `Equal payments at regular intervals are an <b>annuity</b>. The money is received <b>today</b>, so the loan amount is the present value, and the unknown is the payment (PMT). Payments are monthly, so both the rate and the number of periods must be monthly.`,
      vars: `PV = ${n(L, 0)} (borrowed today) · r per period = ${ps(q)} / 12 ("compounded monthly" = quoted rate ÷ 12) · number of periods = ${yrs} × 12 = ${nm} · payments at the end of each month · unknown: the payment C`,
      data: [['Amount borrowed', L], ['Quoted yearly rate', ps(q)], ['Years', yrs], ['Instalments per year', 12]],
      answers: [
        { label: 'Monthly payment', value: c, kind: 'money', mistakes: [
          { value: -F.pmt(q, yrs, L) / 12, msg: 'You computed an annual payment and divided by 12. Use the monthly rate (APR/12) and the number of months.' },
          { value: -F.pmt(q, nm, L), msg: 'You used the annual rate with monthly periods. The monthly rate is APR/12.' },
          { value: -F.pmt(rm, yrs, L), msg: 'You used the monthly rate but the number of years as periods. Use years × 12 months.' },
          { value: -F.pmt(rm, nm, L, 0, 1), msg: 'That treats the loan as an annuity due. The first payment is one month from now, so it is an ordinary annuity (type 0).' },
          { value: -c, msg: "Right size, wrong sign: Excel's PMT is negative when the loan amount is positive. Write =PMT(r, n, -Loan) or put a minus in front." }] },
        { label: 'Total interest paid', value: total, kind: 'money', mistakes: [{ value: c * nm, msg: 'That is the total of all payments. Subtract the amount borrowed to get the interest.' }] },
      ],
      steps: [
        { t: `Monthly rate = ${ps(q)} / 12 = ${s(rm, 6)}; number of payments = ${yrs} × 12 = ${nm}` },
        { t: `Payment C = PV × r / [1 − 1/(1 + r)^n] = ${n(L, 0)} × ${s(rm, 6)} / [1 − 1/(1 + ${s(rm, 6)})^${nm}]`, x: `=PMT(${s(rm, 8)}, ${nm}, -${L})`, v: n(c) },
        { t: `Total interest = ${nm} × ${n(c)} − ${n(L, 0)}`, v: n(total) },
      ],
    };
  },
};

const savings = {
  id: 'savings', title: 'Saving with an annuity (ordinary or due)', ch: 'Ch 5',
  gen(r) {
    const C = r.step(500, 10000, 100), rr = r.step(0.02, 0.10, 0.0025), t = r.int(5, 40);
    const due = r.chance(0.5), who = person(r);
    const fo = -F.fv(rr, t, C), fd = fo * (1 + rr);
    const ans = due ? fd : fo;
    return {
      text: `<p>${who} decides to put ${n(C, 0)} into an investment account every year for ${t} years. Each amount goes in ${due ? 'at the <b>start</b> of the year, the first one today' : 'at the <b>end</b> of the year, the first one a year from now'}. The account earns ${ps(rr)} per year.</p><p>How much is in the account ${due ? 'at the end of year ' + t : 'right after the last deposit'}? And what are all the deposits together worth in today's money?</p>`,
      how: `The same amount every year is an <b>annuity</b>. "How much is in the account at the end" asks for its future value; "worth in today's money" asks for its present value. Then check the timing: deposits at the ${due ? 'start of each year make it an <b>annuity due</b>, which is the ordinary annuity × (1 + r)' : 'end of each year make it an <b>ordinary</b> annuity (the standard formulas)'}.`,
      vars: `C (payment) = ${n(C, 0)} · r = ${ps(rr)} per year · t = ${t} payments · timing: ${due ? 'start of year (type 1 in Excel)' : 'end of year (type 0)'} · unknowns: FV and PV`,
      data: [['Yearly deposit', C], ['Return on the account', ps(rr)], ['Number of years', t]],
      answers: [
        { label: 'Future value', value: ans, kind: 'money', mistakes: [
          due ? { value: fo, msg: 'Deposits come at the beginning of each year, so this is an annuity due: multiply the ordinary annuity by (1 + r), or use type = 1 in Excel.' }
              : { value: fd, msg: 'Deposits come at the end of each year: an ordinary annuity (type 0). You treated it as an annuity due.' },
          { value: C * t, msg: 'That is just the sum of the deposits, with no interest.' }] },
        { label: 'Present value today', value: ans / Math.pow(1 + rr, t), kind: 'money', mistakes: [
          { value: (due ? fo : fd) / Math.pow(1 + rr, t), msg: due ? 'Annuity due: PV = C × [1 − 1/(1+r)^t]/r × (1 + r).' : 'Ordinary annuity: no extra (1 + r) factor.' }] },
      ],
      steps: [
        { t: `FV of ordinary annuity = C × [(1 + r)^t − 1] / r = ${n(C, 0)} × [(1 + ${rr})^${t} − 1] / ${rr}`, x: `=FV(${rr}, ${t}, -${C})`, v: n(fo) },
        ...(due ? [{ t: `Annuity due: × (1 + r) = ${n(fo)} × ${1 + rr}`, x: `=FV(${rr}, ${t}, -${C}, 0, 1)`, v: n(fd) }] : []),
        { t: `PV today = FV / (1 + r)^t = ${n(ans)} / (1 + ${rr})^${t}`, x: `=PV(${rr}, ${t}, -${C}, 0, ${due ? 1 : 0})`, v: n(ans / Math.pow(1 + rr, t)) },
      ],
    };
  },
};

const missingCF = {
  id: 'missing-cf', title: 'Uneven cash flows: find the missing one', ch: 'Ch 5',
  gen(r) {
    const rr = r.step(0.04, 0.12, 0.005);
    const k = r.int(2, 3); // missing year (1-based)
    const cfs = [1, 2, 3, 4].map(() => r.step(800, 4000, 50));
    const miss = r.step(1500, 6000, 50);
    cfs[k - 1] = miss;
    const pv0 = Math.round(cfs.reduce((a, c, i) => a + c / Math.pow(1 + rr, i + 1), 0) / 100) * 100;
    const known = cfs.reduce((a, c, i) => (i === k - 1 ? a : a + c / Math.pow(1 + rr, i + 1)), 0);
    const ans = (pv0 - known) * Math.pow(1 + rr, k), f = firm(r);
    return {
      text: `<p>${f} is offered a four-year licence deal. The seller says the payments are worth ${n(pv0, 0)} today when discounted at ${ps(rr)}, but one amount is missing from the contract draft:</p>
<table class="data"><tr><th>Year</th>${cfs.map((_, i) => `<th>${i + 1}</th>`).join('')}</tr><tr><td>Cash flow</td>${cfs.map((c, i) => `<td>${i === k - 1 ? '?' : n(c, 0)}</td>`).join('')}</tr></table>
<p>How large must the payment in year ${k} be for the seller's claim to be true?</p>`,
      how: `Different amounts each year are <b>not</b> an annuity: each one is a separate lump sum, PV = CF / (1 + r)<sup>t</sup>, and the total PV is their sum. The total is known here, so the PV of the missing payment is what is left over. That leftover is in today's money and must be moved forward to its own year.`,
      vars: `Total PV = ${n(pv0, 0)} · r = ${ps(rr)} · known cash flows in years ${[1, 2, 3, 4].filter((y) => y !== k).join(', ')} · unknown: the cash flow in year ${k}, so its exponent is ${k}`,
      data: [['Value today', pv0], ['Discount rate', ps(rr)], ...cfs.map((c, i) => [`Payment year ${i + 1}`, i === k - 1 ? '' : c])],
      answers: [{ label: `Cash flow in year ${k}`, value: ans, kind: 'money', mistakes: [
        { value: pv0 - known, msg: `That is the missing amount in today's money. Move it forward to year ${k}: × (1 + r)^${k}.` }] }],
      steps: [
        { t: `PV of the known cash flows = ${cfs.map((c, i) => (i === k - 1 ? null : `${n(c, 0)}/${s(1 + rr, 4)}^${i + 1}`)).filter(Boolean).join(' + ')}`, x: `=NPV(${rr}, CF1:CF4) with the missing cell left empty`, v: n(known) },
        { t: `Shortfall today = ${n(pv0, 0)} − ${n(known)}`, v: n(pv0 - known) },
        { t: `Move it to year ${k}: ${n(pv0 - known)} × (1 + ${rr})^${k}`, v: n(ans) },
      ],
    };
  },
};

const ear = {
  id: 'ear', title: 'Effective annual rate (EAR) comparison', ch: 'Ch 5',
  gen(r) {
    const opts = [['monthly', 12], ['quarterly', 4], ['semi-annually', 2], ['daily', 365], ['weekly', 52], ['continuously', Infinity]];
    const [a, b] = r.shuffle(opts).slice(0, 2);
    const qa = r.step(0.03, 0.15, 0.001), qb = +(qa + r.step(-0.004, 0.004, 0.0005)).toFixed(4);
    const e = (q, m) => (m === Infinity ? Math.exp(q) - 1 : Math.pow(1 + q / m, m) - 1);
    const ea = e(qa, a[1]), eb = e(qb, b[1]);
    const howF = (q, m) => (m === Infinity ? `e^${q} − 1` : `(1 + ${q}/${m})^${m} − 1`);
    const xl = (q, m) => (m === Infinity ? `=EXP(${q})-1` : `=EFFECT(${q}, ${m})`);
    return {
      text: `<p>${person(r)} has savings to place and compares two accounts. Bank A advertises ${ps(qa)} per year, compounded ${a[0]}. Bank B advertises ${ps(qb)} per year, compounded ${b[0]}.</p><p>What does each account really pay over a full year (the effective annual rate)? Which one is the better place for the savings?</p>`,
      how: `Two quoted rates with different compounding cannot be compared directly. Convert each to an <b>effective annual rate</b>: EAR = (1 + q/m)<sup>m</sup> − 1, where m is how many times a year interest is added. "Continuously" is the limit case: EAR = e<sup>q</sup> − 1.`,
      vars: `Bank A: q = ${ps(qa)}, m = ${a[1] === Infinity ? 'continuous (use e^q)' : a[1] + ' (' + a[0] + ')'} · Bank B: q = ${ps(qb)}, m = ${b[1] === Infinity ? 'continuous (use e^q)' : b[1] + ' (' + b[0] + ')'}`,
      data: [['Bank A quoted rate', ps(qa)], ['Bank A compounding per year', a[1] === Infinity ? 'continuous' : a[1]], ['Bank B quoted rate', ps(qb)], ['Bank B compounding per year', b[1] === Infinity ? 'continuous' : b[1]]],
      answers: [
        { label: 'EAR Bank A (%)', value: ea, kind: 'pct', mistakes: [{ value: qa, msg: 'That is the quoted rate (APR). The EAR includes the effect of compounding within the year.' }] },
        { label: 'EAR Bank B (%)', value: eb, kind: 'pct', mistakes: [{ value: qb, msg: 'That is the quoted rate (APR). The EAR includes the effect of compounding within the year.' }] },
      ],
      steps: [
        { t: `EAR A = ${howF(qa, a[1])}`, x: xl(qa, a[1]), v: p(ea, 4) },
        { t: `EAR B = ${howF(qb, b[1])}`, x: xl(qb, b[1]), v: p(eb, 4) },
        { t: `A saver prefers the higher EAR: Bank ${ea > eb ? 'A' : 'B'}. (A borrower would prefer the lower one.)` },
      ],
    };
  },
};

const growing = {
  id: 'growing', title: 'Growing annuity and growing perpetuity', ch: 'Ch 5',
  gen(r) {
    const C = r.step(1000, 100000, 500), rr = r.step(0.05, 0.12, 0.0025), g = r.step(0.01, Math.min(0.06, rr - 0.02), 0.0025);
    if (r.chance(0.5)) {
      const t = r.int(10, 40);
      const v = C / (rr - g) * (1 - Math.pow((1 + g) / (1 + rr), t));
      const plain = -F.pv(rr, t, C);
      return {
        text: `<p>${firm(r)} signs a ${t}-year service contract with a customer. The customer pays ${n(C, 0)} at the end of the first year, and the contract says the yearly amount rises by ${ps(g)} each year after that. The firm discounts such contracts at ${ps(rr)}.</p><p>What is the contract worth today?</p>`,
        how: `Yearly payments that grow at a constant rate and then <b>stop</b> are a <b>growing annuity</b>: PV = C<sub>1</sub>/(r − g) × [1 − ((1 + g)/(1 + r))<sup>t</sup>]. Excel has no function for it, so type the formula (or list the payments and use NPV).`,
        vars: `C<sub>1</sub> = ${n(C, 0)} (the <b>first</b> payment, one year from now, so it is not grown again) · g = ${ps(g)} · r = ${ps(rr)} · t = ${t} payments`,
        data: [['First-year payment', C], ['Yearly increase', ps(g)], ['Discount rate', ps(rr)], ['Contract years', t]],
        answers: [{ label: 'PV of the growing annuity', value: v, kind: 'money', mistakes: [
          { value: plain, msg: 'You ignored the growth. Use the growing annuity formula: C₁/(r − g) × [1 − ((1+g)/(1+r))^t].' },
          { value: C / (rr - g), msg: 'That is a growing perpetuity. The payments stop after ' + t + ' years, so multiply by [1 − ((1+g)/(1+r))^t].' },
          { value: C * (1 + g) / (rr - g) * (1 - Math.pow((1 + g) / (1 + rr), t)), msg: 'C₁ is already the first payment; do not grow it once more.' }] }],
        steps: [
          { t: `PV = C₁ / (r − g) × [1 − ((1 + g)/(1 + r))^t] = ${n(C, 0)} / (${rr} − ${g}) × [1 − (${s(1 + g, 4)}/${s(1 + rr, 4)})^${t}]`, v: n(v) },
          { t: `In a spreadsheet you can also list the ${t} payments C₁(1+g)^(k−1) and use NPV(r, range).` },
        ],
      };
    }
    const D0 = C;
    const v = D0 * (1 + g) / (rr - g);
    return {
      text: `<p>A foundation owns a piece of land that is rented out. The tenant has <b>just paid</b> this year's rent of ${n(D0, 0)}. The rent is adjusted upwards by ${ps(g)} every year, and the lease is expected to run for ever. The foundation discounts at ${ps(rr)}.</p><p>What are all the future rent payments worth today?</p>`,
      how: `Payments that grow at a constant rate and <b>never stop</b> are a <b>growing perpetuity</b>: PV = C<sub>1</sub>/(r − g). The formula wants the <b>next</b> payment on top. A payment that was "just paid" is already gone, so grow it one year first.`,
      vars: `C<sub>0</sub> = ${n(D0, 0)} (just paid, not part of the value) · C<sub>1</sub> = C<sub>0</sub> × (1 + g) · g = ${ps(g)} · r = ${ps(rr)}`,
      data: [['Rent just paid', D0], ['Yearly rent increase', ps(g)], ['Discount rate', ps(rr)]],
      answers: [{ label: 'PV of the growing perpetuity', value: v, kind: 'money', mistakes: [
        { value: D0 / (rr - g), msg: 'The formula needs next year\'s cash flow: C₁ = C₀ × (1 + g). The one just paid is not part of the value.' },
        { value: D0 / rr, msg: 'That ignores growth. Growing perpetuity: C₁ / (r − g).' }] }],
      steps: [
        { t: `C₁ = C₀ × (1 + g) = ${n(D0, 0)} × ${1 + g}`, v: n(D0 * (1 + g)) },
        { t: `PV = C₁ / (r − g) = ${n(D0 * (1 + g))} / (${rr} − ${g})`, v: n(v) },
      ],
    };
  },
};

const perpetuity = {
  id: 'perpetuity', title: 'Delayed perpetuity', ch: 'Ch 5',
  gen(r) {
    const C = r.step(500, 20000, 100), rr = r.step(0.03, 0.12, 0.0025), k = r.int(2, 12);
    const atKm1 = C / rr, v = atKm1 / Math.pow(1 + rr, k - 1);
    return {
      text: `<p>${person(r)} wants to set up a scholarship that pays out ${n(C, 0)} every year, for ever. The first scholarship is to be paid ${k} years from now. The fund's money earns ${ps(rr)} per year.</p><p>How much must be put into the fund today?</p>`,
      how: `The same payment for ever is a <b>perpetuity</b>: PV = C / r. But that formula gives the value <b>one period before the first payment</b>. Here the first payment is not next year, so the result sits in the future and must be discounted back to today as a lump sum.`,
      vars: `C = ${n(C, 0)} · r = ${ps(rr)} · first payment at year ${k}, so C / r is a value at year ${k - 1} · discount that ${k - 1} years`,
      data: [['Yearly payout', C], ['Return on the fund', ps(rr)], ['First payout in year', k]],
      answers: [{ label: 'Value today', value: v, kind: 'money', mistakes: [
        { value: atKm1 / Math.pow(1 + rr, k), msg: `You discounted ${k} years. C/r gives the value one year <i>before</i> the first payment (at year ${k - 1}), so discount ${k - 1} years.` },
        { value: atKm1, msg: `C/r is the value at year ${k - 1}. Discount it back to today.` }] }],
      steps: [
        { t: `Value at year ${k - 1} (one year before the first payment) = C / r = ${n(C, 0)} / ${rr}`, v: n(atKm1) },
        { t: `Discount to today: ${n(atKm1)} / (1 + ${rr})^${k - 1}`, x: `=${s(atKm1, 4)}/(1+${rr})^${k - 1}`, v: n(v) },
      ],
    };
  },
};

const retirement = {
  id: 'retirement', title: 'Retirement: save, then withdraw', ch: 'Ch 5',
  gen(r) {
    const W = r.step(30000, 150000, 1000), N = r.int(15, 30), rr = r.step(0.04, 0.09, 0.0025);
    const age = r.int(25, 40), ret = r.pick([65, 66, 67]);
    const D = ret - age;
    const pvRet = -F.pv(rr, N, W);
    const dep = -F.pmt(rr, D, 0, pvRet), who = person(r);
    return {
      text: `<p>${who} is ${age} and plans to stop working at ${ret}. From then on ${who} wants ${n(W, 0)} a year to live on for ${N} years, taking out the first amount at age ${ret + 1}. To get there, ${who} will pay the same amount into a pension account at the end of every year, from age ${age + 1} up to and including age ${ret}. The account is expected to earn ${ps(rr)} per year the whole time.</p><p>How much must be in the account at age ${ret}, and how much must ${who} pay in each year?</p>`,
      how: `Two annuities joined at the retirement date, solved <b>backwards</b>. First the withdrawals: their <b>present value</b> at retirement is the amount needed. That amount is then the <b>future value</b> target of the savings annuity, and the unknown is the payment.`,
      vars: `Withdrawal annuity: C = ${n(W, 0)}, t = ${N}, r = ${ps(rr)} → PV at age ${ret} · Savings annuity: FV = that amount, t = ${ret} − ${age} = ${D} deposits, r = ${ps(rr)}, PV = 0 (nothing saved yet) → payment unknown`,
      data: [['Yearly amount in retirement', W], ['Years in retirement', N], ['Return on the account', ps(rr)], ['Age today', age], ['Retirement age', ret]],
      answers: [
        { label: `Amount needed at ${ret}`, value: pvRet, kind: 'money', mistakes: [
          { value: W * N, msg: 'That is the sum of the withdrawals without discounting. Use the PV of an annuity.' },
          { value: pvRet * (1 + rr), msg: 'The first withdrawal is one year after retiring, so it is an ordinary annuity valued at the retirement date (no × (1 + r)).' }] },
        { label: 'Annual deposit', value: dep, kind: 'money', mistakes: [
          { value: -F.pmt(rr, D, pvRet), msg: 'You treated the target as a present value. It is a future value: =PMT(r, years, 0, -target).' },
          { value: pvRet / D, msg: 'Dividing by the number of years ignores the interest the deposits earn.' }] },
      ],
      steps: [
        { t: `Value at age ${ret} of ${N} withdrawals = ${n(W, 0)} × [1 − 1/(1 + ${rr})^${N}] / ${rr}`, x: `=PV(${rr}, ${N}, -${W})`, v: n(pvRet) },
        { t: `That is the savings target (an FV) after ${ret} − ${age} = ${D} deposits: deposit = target × r / [(1 + r)^${D} − 1]`, x: `=PMT(${rr}, ${D}, 0, -${s(pvRet, 2)})`, v: n(dep) },
      ],
    };
  },
};

const changingRate = {
  id: 'changing-rate', title: 'Annuity with a rate that changes', ch: 'Ch 5',
  gen(r) {
    const C = r.step(500, 3000, 50), y1 = r.int(3, 8), y2 = r.int(5, 12), r1 = r.step(0.06, 0.12, 0.0025), r2 = r.step(0.03, 0.08, 0.0025);
    const n1 = y1 * 12, n2 = y2 * 12, m1 = r1 / 12, m2 = r2 / 12;
    const pvA = -F.pv(m1, n1, C);
    const pvB_at = -F.pv(m2, n2, C);
    const pvB = pvB_at / Math.pow(1 + m1, n1);
    const total = pvA + pvB, f = firm(r);
    return {
      text: `<p>${f} rents out a workshop for ${y1 + y2} years. The tenant pays ${n(C, 0)} at the end of every month. Because the tenant is new and unproven, the firm discounts the first ${y1} years at ${ps(r1)} per year, compounded monthly; after that it uses ${ps(r2)} per year, compounded monthly.</p><p>What is the lease worth today?</p>`,
      how: `Equal monthly payments are an annuity, but one annuity formula only works with <b>one</b> rate. Split it in two: the payments of the first period, and the payments of the second period. Value the second block at the moment it starts, then bring that single amount back to today through the first period at the <b>first</b> rate.`,
      vars: `C = ${n(C, 0)} per month · block 1: ${n1} payments at ${ps(r1)}/12 · block 2: ${n2} payments at ${ps(r2)}/12, valued at month ${n1} · then discounted ${n1} months at ${ps(r1)}/12`,
      data: [['Monthly rent', C], ['Yearly rate, first period', ps(r1)], ['Years, first period', y1], ['Yearly rate, second period', ps(r2)], ['Years, second period', y2]],
      answers: [{ label: 'Present value', value: total, kind: 'money', mistakes: [
        { value: pvA + pvB_at / Math.pow(1 + m2, n1), msg: `The later payments must be brought back through the first ${y1} years at the <i>first</i> rate (${ps(r1)}/12), not the second.` },
        { value: pvA + pvB_at, msg: `You forgot to discount the second part from year ${y1} back to today.` },
        { value: -F.pv(m1, n1 + n2, C), msg: 'The rate changes after ' + y1 + ' years; you used the first rate for the whole period.' }] }],
      steps: [
        { t: `First ${n1} payments at ${ps(r1)}/12: PV = ${n(C, 0)} × [1 − 1/(1 + ${s(m1, 6)})^${n1}] / ${s(m1, 6)}`, x: `=PV(${r1}/12, ${n1}, -${C})`, v: n(pvA) },
        { t: `Last ${n2} payments valued at year ${y1} with ${ps(r2)}/12`, x: `=PV(${r2}/12, ${n2}, -${C})`, v: n(pvB_at) },
        { t: `Discount that back ${n1} months at ${ps(r1)}/12: ${n(pvB_at)} / (1 + ${s(m1, 6)})^${n1}`, x: `=PV(${r1}/12, ${n1}, 0, -${s(pvB_at, 2)})`, v: n(pvB) },
        { t: `Total PV = ${n(pvA)} + ${n(pvB)}`, v: n(total) },
      ],
    };
  },
};

const feeLoan = {
  id: 'fee-loan', title: 'Effective rate of a loan with a fee', ch: 'Ch 5',
  gen(r) {
    const L = r.step(100000, 400000, 5000), q = r.step(0.03, 0.08, 0.0005), yrs = r.pick([15, 20, 25, 30]), fee = r.step(1000, 6000, 100);
    const nm = yrs * 12;
    const c = -F.pmt(q / 12, nm, L + fee);
    const rm = F.rate(nm, -c, L);
    const eff = Math.pow(1 + rm, 12) - 1;
    const plain = Math.pow(1 + q / 12, 12) - 1, who = person(r);
    return {
      text: `<p>${who} needs ${n(L, 0)} for a house and gets a ${yrs}-year loan at ${ps(q)} per year, compounded monthly, repaid in equal monthly instalments. The bank also charges a set-up fee of ${n(fee, 0)}. The fee is not paid in cash but added to the debt, so ${who} owes ${n(L + fee, 0)} from day one while only ${n(L, 0)} arrives in the account.</p><p>What is the monthly instalment, and what effective annual interest rate does ${who} really pay?</p>`,
      how: `Two separate annuity questions. (1) The instalment: an ordinary loan annuity on what is <b>owed</b>. (2) The true cost: the rate is now the unknown. Find the monthly rate that makes the present value of those instalments equal to what was actually <b>received</b> (RATE), then turn it into an effective annual rate with (1 + r)<sup>12</sup> − 1.`,
      vars: `For the instalment: PV = ${n(L + fee, 0)} (debt incl. fee), r = ${ps(q)}/12, periods = ${nm} · For the true rate: PV = ${n(L, 0)} (cash received), payment = the instalment, periods = ${nm}, unknown r per month`,
      data: [['Cash received', L], ['Set-up fee', fee], ['Quoted yearly rate', ps(q)], ['Years', yrs]],
      answers: [
        { label: 'Monthly payment', value: c, kind: 'money', mistakes: [{ value: -F.pmt(q / 12, nm, L), msg: 'The fee is added to the loan, so the payment is based on ' + n(L + fee, 0) + '.' }] },
        { label: 'Effective annual rate (%)', value: eff, kind: 'pct', mistakes: [
          { value: plain, msg: 'That is the EAR without the fee. Find the monthly rate where PV of the payments = the amount you actually receive, then annualise.' },
          { value: rm * 12, msg: 'That is the monthly rate × 12 (an APR). The effective annual rate is (1 + r_month)^12 − 1.' }] },
      ],
      steps: [
        { t: `Payment on the full balance ${n(L + fee, 0)} at ${ps(q)}/12 over ${nm} months`, x: `=PMT(${q}/12, ${nm}, -${L + fee})`, v: n(c) },
        { t: `Monthly rate that makes the PV of the payments equal to the ${n(L, 0)} you receive`, x: `=RATE(${nm}, -${s(c, 2)}, ${L})`, v: p(rm, 4) },
        { t: `EAR = (1 + ${s(rm, 6)})^12 − 1`, v: p(eff, 4) },
      ],
    };
  },
};

const balloon = {
  id: 'balloon', title: 'Loan with a balloon payment', ch: 'Ch 5',
  gen(r) {
    const L = r.step(50000, 500000, 5000), rm = r.step(0.003, 0.01, 0.0005), am = r.pick([180, 240, 300, 360]), by = r.pick([5, 7, 8, 10]);
    const bm = by * 12;
    const c = -F.pmt(rm, am, L);
    const bal = -F.pv(rm, am - bm, c), f = firm(r);
    return {
      text: `<p>${f} finances a new storage hall with a ${n(L, 0)} bank loan at ${ps(rm)} interest <b>per month</b>. The monthly instalments are set as if the loan ran for ${am} months, but the agreement ends after ${by} years: at that point the firm must pay off everything it still owes in one go.</p><p>What is the monthly instalment, and how large is the final pay-off (the balloon payment)?</p>`,
      how: `The instalment is an ordinary loan annuity over the <b>long</b> schedule. What is still owed at any time equals the <b>present value of the instalments not yet paid</b>, so the balloon is the PV of the remaining payments, valued at the date the agreement ends.`,
      vars: `PV = ${n(L, 0)} · r = ${ps(rm)} per month (already monthly, do not divide by 12) · schedule = ${am} months · paid before the balloon = ${by} × 12 = ${bm} · payments remaining = ${am} − ${bm} = ${am - bm}`,
      data: [['Loan', L], ['Interest per month', ps(rm)], ['Months in the payment schedule', am], ['Agreement ends after (years)', by]],
      answers: [
        { label: 'Monthly payment', value: c, kind: 'money' },
        { label: 'Balloon payment', value: bal, kind: 'money', mistakes: [
          { value: L - c * bm, msg: 'Part of each payment is interest, so you cannot just subtract the payments. The balance is the PV of the payments still remaining.' },
          { value: bal + c, msg: 'The balloon is the remaining balance right after payment ' + bm + '. You included one extra payment.' }] },
      ],
      steps: [
        { t: `Payment over ${am} months`, x: `=PMT(${rm}, ${am}, -${L})`, v: n(c) },
        { t: `After ${bm} payments, ${am - bm} payments remain. Balloon = PV of those payments at ${ps(rm)} per month`, x: `=PV(${rm}, ${am - bm}, -${s(c, 2)})`, v: n(bal) },
      ],
    };
  },
};

export default {
  id: 'l2', n: 2, title: 'Time value of money: DCF, annuities and perpetuities', chapters: 'Ch 5 · List 2',
  recap,
  exercises: [loanPmt, savings, missingCF, ear, growing, perpetuity, retirement, changingRate, feeLoan, balloon].map(withHints),
};
