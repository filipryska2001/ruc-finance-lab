// Lecture 2: discounted cash flow valuation (Ch 5).
import { n, s, p, ps } from '../core.js';
import * as F from '../fin.js';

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
    const what = L > 60000 ? 'mortgage' : 'car loan';
    return {
      text: `<p>You take a ${what} of ${n(L, 0)} at ${ps(q)} per year, compounded monthly, repaid with equal monthly payments over ${yrs} years (first payment one month from now). What is the monthly payment, and how much interest do you pay in total?</p>`,
      data: [['Loan', L], ['Annual rate (APR)', ps(q)], ['Years', yrs], ['Payments per year', 12]],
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
    const due = r.chance(0.5);
    const fo = -F.fv(rr, t, C), fd = fo * (1 + rr);
    const ans = due ? fd : fo;
    return {
      text: `<p>You deposit ${n(C, 0)} ${due ? 'at the <b>beginning</b>' : 'at the <b>end</b>'} of each year for ${t} years into an account paying ${ps(rr)} per year. How much is in the account right after ${due ? 'the end of year ' + t : 'the last deposit'}? What is the present value today of the same deposits?</p>`,
      data: [['Deposit C', C], ['Rate r', ps(rr)], ['Years t', t]],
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
    const ans = (pv0 - known) * Math.pow(1 + rr, k);
    return {
      text: `<p>An investment has a present value of ${n(pv0, 0)} at a discount rate of ${ps(rr)}. It pays these cash flows at the end of each year:</p>
<table class="data"><tr><th>Year</th>${cfs.map((_, i) => `<th>${i + 1}</th>`).join('')}</tr><tr><td>Cash flow</td>${cfs.map((c, i) => `<td>${i === k - 1 ? '?' : n(c, 0)}</td>`).join('')}</tr></table>
<p>What is the missing cash flow in year ${k}?</p>`,
      data: [['PV', pv0], ['Rate', ps(rr)], ...cfs.map((c, i) => [`CF year ${i + 1}`, i === k - 1 ? '' : c])],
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
    const how = (q, m) => (m === Infinity ? `e^${q} − 1` : `(1 + ${q}/${m})^${m} − 1`);
    const xl = (q, m) => (m === Infinity ? `=EXP(${q})-1` : `=EFFECT(${q}, ${m})`);
    return {
      text: `<p>Bank A offers ${ps(qa)} compounded ${a[0]}. Bank B offers ${ps(qb)} compounded ${b[0]}. Compute the effective annual rate of each. Which is better for a saver?</p>`,
      data: [['Bank A rate', ps(qa)], ['Bank A periods/year', a[1] === Infinity ? 'continuous' : a[1]], ['Bank B rate', ps(qb)], ['Bank B periods/year', b[1] === Infinity ? 'continuous' : b[1]]],
      answers: [
        { label: 'EAR Bank A (%)', value: ea, kind: 'pct', mistakes: [{ value: qa, msg: 'That is the quoted rate (APR). The EAR includes the effect of compounding within the year.' }] },
        { label: 'EAR Bank B (%)', value: eb, kind: 'pct', mistakes: [{ value: qb, msg: 'That is the quoted rate (APR). The EAR includes the effect of compounding within the year.' }] },
      ],
      steps: [
        { t: `EAR A = ${how(qa, a[1])}`, x: xl(qa, a[1]), v: p(ea, 4) },
        { t: `EAR B = ${how(qb, b[1])}`, x: xl(qb, b[1]), v: p(eb, 4) },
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
        text: `<p>A job pays ${n(C, 0)} at the end of the first year. The payment grows by ${ps(g)} a year for a total of ${t} payments. With a discount rate of ${ps(rr)}, what is the present value?</p>`,
        data: [['First payment C1', C], ['Growth g', ps(g)], ['Discount rate r', ps(rr)], ['Payments t', t]],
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
      text: `<p>A cash flow of ${n(D0, 0)} was <b>just paid</b>. It will grow by ${ps(g)} a year forever. With a discount rate of ${ps(rr)}, what is the present value of all future cash flows?</p>`,
      data: [['Cash flow just paid C0', D0], ['Growth g', ps(g)], ['Discount rate r', ps(rr)]],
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
      text: `<p>A preference share pays ${n(C, 0)} a year forever. The first payment is in ${k} years. The required return is ${ps(rr)}. What is the value today?</p>`,
      data: [['Payment C', C], ['Rate r', ps(rr)], ['First payment in year', k]],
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
    const dep = -F.pmt(rr, D, 0, pvRet);
    return {
      text: `<p>You are ${age} today and retire at ${ret}. You want to withdraw ${n(W, 0)} a year for ${N} years, the first withdrawal one year after retiring (at ${ret + 1}). You save with equal deposits at the end of each year, the first at age ${age + 1} and the last at ${ret}. The account earns ${ps(rr)} per year.</p><p>How much do you need at ${ret}, and how much must you deposit each year?</p>`,
      data: [['Withdrawal per year', W], ['Withdrawal years', N], ['Rate', ps(rr)], ['Age today', age], ['Retirement age', ret], ['Saving years', D]],
      answers: [
        { label: `Amount needed at ${ret}`, value: pvRet, kind: 'money', mistakes: [
          { value: W * N, msg: 'That is the sum of the withdrawals without discounting. Use the PV of an annuity.' },
          { value: pvRet * (1 + rr), msg: 'The first withdrawal is one year after retiring, so it is an ordinary annuity valued at the retirement date (no × (1 + r)).' }] },
        { label: 'Annual deposit', value: dep, kind: 'money', mistakes: [
          { value: -F.pmt(rr, D, pvRet), msg: 'You treated the target as a present value. It is a future value: =PMT(r, years, 0, -target).' },
          { value: pvRet / D, msg: 'Dividing by the number of years ignores the interest the deposits earn.' }] },
      ],
      steps: [
        { t: `PV at ${ret} of ${N} withdrawals = ${n(W, 0)} × [1 − 1/(1 + ${rr})^${N}] / ${rr}`, x: `=PV(${rr}, ${N}, -${W})`, v: n(pvRet) },
        { t: `That is the savings target (an FV) after ${D} deposits: deposit = target × r / [(1 + r)^${D} − 1]`, x: `=PMT(${rr}, ${D}, 0, -${s(pvRet, 2)})`, v: n(dep) },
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
    const total = pvA + pvB;
    return {
      text: `<p>An annuity pays ${n(C, 0)} at the end of every month for ${y1 + y2} years. The discount rate is ${ps(r1)} compounded monthly for the first ${y1} years and ${ps(r2)} compounded monthly after that. What is the present value?</p>`,
      data: [['Monthly payment', C], ['Rate first period', ps(r1)], ['Years first period', y1], ['Rate second period', ps(r2)], ['Years second period', y2]],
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
    const plain = Math.pow(1 + q / 12, 12) - 1;
    return {
      text: `<p>You borrow ${n(L, 0)} for ${yrs} years at ${ps(q)} compounded monthly. The bank charges a fee of ${n(fee, 0)}, which is added to the loan, so you owe ${n(L + fee, 0)} but only receive ${n(L, 0)}. Find the monthly payment and the effective annual rate you really pay.</p>`,
      data: [['Amount received', L], ['Fee', fee], ['APR', ps(q)], ['Years', yrs]],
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
    const bal = -F.pv(rm, am - bm, c);
    return {
      text: `<p>A ${n(L, 0)} loan carries ${ps(rm)} interest per month. Payments are calculated as if the loan were repaid over ${am} months, but the whole remaining balance (a balloon payment) is due after ${by} years. Find the monthly payment and the balloon payment.</p>`,
      data: [['Loan', L], ['Monthly rate', ps(rm)], ['Amortisation months', am], ['Balloon after years', by]],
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
  exercises: [loanPmt, savings, missingCF, ear, growing, perpetuity, retirement, changingRate, feeLoan, balloon],
};
