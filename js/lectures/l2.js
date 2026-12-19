// Lecture 2: discounted cash flow valuation (Ch 5).
import { n, s, p, ps } from '../core.js';
import * as F from '../fin.js';
import { firm, person, withHints } from './h.js';
import REFS from '../refs/l2.js';
// plain number for Excel formulas (no thousand separators)
const xl = (v, d = 2) => +Number(v).toFixed(d);

const recap = `
<h3>Annuities and perpetuities</h3>
<div class="formulas">
  <div>An <b>annuity</b> is the same payment C every period for a fixed number of periods t (a loan instalment, a yearly deposit). A <b>perpetuity</b> is the same payment for ever.</div>
  <div><b>PV of an annuity</b> (what all the payments are worth today): PV = C × [1 − 1/(1 + r)<sup>t</sup>] / r &nbsp; Excel: <code>=PV(r, t, -C)</code></div>
  <div><b>FV of an annuity</b> (what the payments have grown to at the end): FV = C × [(1 + r)<sup>t</sup> − 1] / r &nbsp; Excel: <code>=FV(r, t, -C)</code></div>
  <div><b>Payment</b> on a loan: C = PV × r / [1 − 1/(1 + r)<sup>t</sup>] &nbsp; Excel: <code>=PMT(r, t, -PV)</code></div>
  <div><b>Ordinary annuity</b>: payments at the <b>end</b> of each period (the normal case). <b>Annuity due</b>: payments at the <b>start</b> of each period. Annuity due = ordinary annuity × (1 + r). In Excel: put 1 as the last argument (type).</div>
  <div><b>Perpetuity</b>: PV = C / r. <b>Growing perpetuity</b>: PV = C<sub>1</sub> / (r − g)</div>
  <div><b>Growing annuity</b>: PV = C<sub>1</sub> / (r − g) × [1 − ((1 + g)/(1 + r))<sup>t</sup>]</div>
  <div><b>Payments that start later</b>: the formulas give the value one period <i>before</i> the first payment. If the first payment comes in year k, the formula gives a value in year k − 1. Move it back to today: divide by (1 + r)<sup>k−1</sup>.</div>
</div>
<h3>Uneven cash flows</h3>
<div class="formulas">
  <div>PV = Σ CF<sub>t</sub> / (1 + r)<sup>t</sup> &nbsp; Excel: <code>=NPV(r, CF1:CFn)</code> Each cash flow is moved back to today on its own, then you add them up. Excel's NPV treats the first number as year 1. Add a year-0 cash flow outside the function.</div>
</div>
<h3>Compounding and effective rates</h3>
<div class="formulas">
  <div>A quoted yearly rate q (also called APR) "compounded m times a year" means: interest is added m times a year, at q/m each time. "Compounded monthly" means q/12 per month.</div>
  <div><b>Effective annual rate</b> (what you really earn or pay over a full year): EAR = (1 + q/m)<sup>m</sup> − 1 &nbsp; Excel: <code>=EFFECT(q, m)</code></div>
  <div><b>Continuous compounding</b> (interest is added all the time): EAR = e<sup>q</sup> − 1; FV = PV × e<sup>q·t</sup> &nbsp; Excel: <code>=EXP(q*t)</code></div>
  <div>If you know the EAR and need the rate for a shorter period (k periods per year): rate per period = (1 + EAR)<sup>1/k</sup> − 1</div>
  <div><b>True rate of a loan with fees</b>: compare the money you really receive with the payments you make. Find the rate per month with <code>=RATE(n, -payment, amount received)</code>. Then make it yearly: EAR = (1 + r)<sup>12</sup> − 1.</div>
</div>
<h3>Retirement problems</h3>
<div class="formulas">
  <div>Work backwards in three steps. (1) Find how much must be in the account on the day you retire: the PV of the yearly withdrawals (an annuity). (2) That amount is the goal (the FV) of your savings. (3) Find the yearly deposit that reaches the goal, with PMT.</div>
</div>
<p class="tip">Do not round numbers in the middle of a calculation. Point to the cell with the result instead of typing a rounded number. The official solutions sometimes round rates on the slides, so their last digits can differ a little from Excel.</p>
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
      how: `The same payment every month is an <b>annuity</b>. The borrowed money arrives <b>today</b>, so the loan is the present value (PV). The payment is the unknown, so use PMT. Payments are monthly. So the rate must be per month and the number of periods must be counted in months.`,
      vars: `PV (the amount today) = ${n(L, 0)}, the money borrowed · r (rate per month) = ${ps(q)} / 12, because "compounded monthly" means the yearly rate divided by 12 · number of periods = ${yrs} × 12 = ${nm} months · payments come at the end of each month · unknown: the payment C`,
      data: [['Amount borrowed', L], ['Quoted yearly rate', ps(q)], ['Years', yrs], ['Instalments per year', 12]],
      answers: [
        { label: 'Monthly payment', value: c, kind: 'money', mistakes: [
          { value: -F.pmt(q, yrs, L) / 12, msg: 'You found a yearly payment and divided it by 12. That is not the same thing. Use the monthly rate (yearly rate / 12) and the number of months inside the formula.' },
          { value: -F.pmt(q, nm, L), msg: 'You used the yearly rate together with months. Rate and periods must match. Divide the yearly rate by 12 to get the monthly rate.' },
          { value: -F.pmt(rm, yrs, L), msg: 'You used the monthly rate but counted the periods in years. Rate and periods must match. Use years × 12 months.' },
          { value: -F.pmt(rm, nm, L, 0, 1), msg: 'You treated the payments as if they come at the start of each month (type 1). The first payment is one month from now, so payments come at the end. Use type 0 or leave it out.' },
          { value: -c, msg: "The size is right but the sign is wrong. Excel's PMT gives a negative number when the loan is typed as positive. Write =PMT(r, n, -Loan) or put a minus in front." }] },
        { label: 'Total interest paid', value: total, kind: 'money', mistakes: [{ value: c * nm, msg: 'That is the sum of all the payments. Part of it only pays back the loan. Subtract the amount borrowed. What is left is the interest.' }] },
      ],
      steps: [
        { t: `Payments are monthly, so first make everything monthly. Monthly rate = ${ps(q)} / 12 = ${s(rm, 6)}. Number of payments = ${yrs} × 12 = ${nm}` },
        { t: `Now find the monthly payment that pays back the loan with interest over ${nm} months. Payment C = PV × r / [1 − 1/(1 + r)^n] = ${n(L, 0)} × ${s(rm, 6)} / [1 − 1/(1 + ${s(rm, 6)})^${nm}]`, x: `=PMT(${xl(rm, 8)}, ${nm}, -${L})`, v: n(c) },
        { t: `Add up all the payments and subtract what was borrowed. The rest is interest. Total interest = ${nm} × ${n(c)} − ${n(L, 0)}`, v: n(total) },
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
      how: `The same amount every year is an <b>annuity</b>. "How much is in the account at the end" asks for the future value (FV). "Worth in today's money" asks for the present value (PV). Then look at <b>when</b> the money goes in. ${due ? 'Here it goes in at the start of each year. That is called an <b>annuity due</b>. Every deposit earns one extra year of interest, so it is the normal annuity × (1 + r).' : 'Here it goes in at the end of each year. That is the normal case (an <b>ordinary</b> annuity), so the standard formulas work.'}`,
      vars: `C (the yearly deposit) = ${n(C, 0)} · r (the yearly return) = ${ps(rr)} · t (number of deposits) = ${t} · timing: ${due ? 'start of each year (type 1 in Excel)' : 'end of each year (type 0 in Excel)'} · unknowns: FV (value at the end) and PV (value today)`,
      data: [['Yearly deposit', C], ['Return on the account', ps(rr)], ['Number of years', t]],
      answers: [
        { label: 'Future value', value: ans, kind: 'money', mistakes: [
          due ? { value: fo, msg: 'You treated the deposits as if they go in at the end of each year. They go in at the start, so each one earns one more year of interest. Multiply your result by (1 + r), or use type = 1 in Excel.' }
              : { value: fd, msg: 'You treated the deposits as if they go in at the start of each year. They go in at the end. Use type 0 in Excel (or leave it out), with no extra × (1 + r).' },
          { value: C * t, msg: 'That is only the deposits added together. The account also earns interest. Use the future value of an annuity.' }] },
        { label: 'Present value today', value: ans / Math.pow(1 + rr, t), kind: 'money', mistakes: [
          { value: (due ? fo : fd) / Math.pow(1 + rr, t), msg: due ? 'The deposits go in at the start of each year. So multiply the normal annuity value by (1 + r): PV = C × [1 − 1/(1+r)^t]/r × (1 + r).' : 'The deposits go in at the end of each year. That is the normal case, so do not multiply by an extra (1 + r).' }] },
      ],
      steps: [
        { t: `First find what the deposits grow to if they go in at the end of each year (the normal annuity). FV = C × [(1 + r)^t − 1] / r = ${n(C, 0)} × [(1 + ${rr})^${t} − 1] / ${rr}`, x: `=FV(${rr}, ${t}, -${C})`, v: n(fo) },
        ...(due ? [{ t: `Here the deposits go in at the start of each year. So every deposit earns one more year of interest. Multiply by (1 + r): ${n(fo)} × ${1 + rr}`, x: `=FV(${rr}, ${t}, -${C}, 0, 1)`, v: n(fd) }] : []),
        { t: `To get the value in today's money, move the end amount back ${t} years. PV today = FV / (1 + r)^t = ${n(ans)} / (1 + ${rr})^${t}`, x: `=PV(${rr}, ${t}, -${C}, 0, ${due ? 1 : 0})`, v: n(ans / Math.pow(1 + rr, t)) },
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
      how: `The amounts are different each year, so this is <b>not</b> an annuity. Treat each payment as a single amount and move it back to today: PV = CF / (1 + r)<sup>t</sup>. The total value today is the sum of these. Here the total is known. So the value today of the missing payment is the total minus the others. That leftover is in today's money. Move it forward to its own year to get the payment.`,
      vars: `Total PV (value today of all four payments) = ${n(pv0, 0)} · r (the discount rate) = ${ps(rr)} · known payments in years ${[1, 2, 3, 4].filter((y) => y !== k).join(', ')} · unknown: the payment in year ${k}, so it is moved ${k} years`,
      data: [['Value today', pv0], ['Discount rate', ps(rr)], ...cfs.map((c, i) => [`Payment year ${i + 1}`, i === k - 1 ? '' : c])],
      answers: [{ label: `Cash flow in year ${k}`, value: ans, kind: 'money', mistakes: [
        { value: pv0 - known, msg: `That is the missing amount in today's money. The payment happens in year ${k}, so it is bigger. Move it forward ${k} years: multiply by (1 + r)^${k}.` }] }],
      steps: [
        { t: `Move each known payment back to today and add them up. Put 0 for the missing year, so the other payments keep their years. PV of the known payments = ${cfs.map((c, i) => (i === k - 1 ? null : `${n(c, 0)}/${s(1 + rr, 4)}^${i + 1}`)).filter(Boolean).join(' + ')}`, x: `=NPV(${rr}, ${cfs.map((c, i) => (i === k - 1 ? 0 : c)).join(', ')})`, v: n(known) },
        { t: `The total should be ${n(pv0, 0)}. The part that is missing must come from the unknown payment. Missing value today = ${n(pv0, 0)} − ${n(known)}`, v: n(pv0 - known) },
        { t: `That amount is in today's money. The payment happens in year ${k}, so move it forward ${k} years: ${n(pv0 - known)} × (1 + ${rr})^${k}`, v: n(ans) },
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
      how: `The two banks add interest at different times of the year, so you cannot compare the advertised rates directly. Turn each one into an <b>effective annual rate</b> (EAR). That is what you really earn over a full year. EAR = (1 + q/m)<sup>m</sup> − 1. Here q is the advertised yearly rate and m is how many times a year interest is added. "Continuously" means interest is added all the time. Then EAR = e<sup>q</sup> − 1.`,
      vars: `q = the advertised yearly rate · m = times per year interest is added · Bank A: q = ${ps(qa)}, m = ${a[1] === Infinity ? 'continuous (use e^q)' : a[1] + ' (' + a[0] + ')'} · Bank B: q = ${ps(qb)}, m = ${b[1] === Infinity ? 'continuous (use e^q)' : b[1] + ' (' + b[0] + ')'}`,
      data: [['Bank A quoted rate', ps(qa)], ['Bank A compounding per year', a[1] === Infinity ? 'continuous' : a[1]], ['Bank B quoted rate', ps(qb)], ['Bank B compounding per year', b[1] === Infinity ? 'continuous' : b[1]]],
      answers: [
        { label: 'EAR Bank A (%)', value: ea, kind: 'pct', mistakes: [{ value: qa, msg: 'That is the advertised rate. Interest is added several times a year, and it earns interest too. So the real yearly rate (EAR) is a little higher. Use (1 + q/m)^m − 1.' }] },
        { label: 'EAR Bank B (%)', value: eb, kind: 'pct', mistakes: [{ value: qb, msg: 'That is the advertised rate. Interest is added several times a year, and it earns interest too. So the real yearly rate (EAR) is a little higher. Use (1 + q/m)^m − 1.' }] },
      ],
      steps: [
        { t: `Turn Bank A's rate into what you really earn in a full year. EAR A = ${howF(qa, a[1])}`, x: xl(qa, a[1]), v: p(ea, 4) },
        { t: `Do the same for Bank B. EAR B = ${howF(qb, b[1])}`, x: xl(qb, b[1]), v: p(eb, 4) },
        { t: `When you save, you want the higher EAR. So choose Bank ${ea > eb ? 'A' : 'B'}. (If you were borrowing, you would want the lower one.)` },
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
        how: `The payments grow by the same percentage every year and then <b>stop</b> after a fixed number of years. That is a <b>growing annuity</b>. Its value today is PV = C<sub>1</sub>/(r − g) × [1 − ((1 + g)/(1 + r))<sup>t</sup>]. Excel has no function for this. Type the formula yourself, or list all the payments and use NPV.`,
        vars: `C<sub>1</sub> (the <b>first</b> payment, one year from now) = ${n(C, 0)}. Do not grow it again · g (yearly growth of the payment) = ${ps(g)} · r (the discount rate) = ${ps(rr)} · t (number of payments) = ${t}`,
        data: [['First-year payment', C], ['Yearly increase', ps(g)], ['Discount rate', ps(rr)], ['Contract years', t]],
        answers: [{ label: 'PV of the growing annuity', value: v, kind: 'money', mistakes: [
          { value: plain, msg: 'You treated the payment as the same every year. But it grows each year. Use the growing annuity formula: C₁/(r − g) × [1 − ((1+g)/(1+r))^t].' },
          { value: C / (rr - g), msg: 'That is the value if the payments went on for ever. They stop after ' + t + ' years. So multiply by [1 − ((1+g)/(1+r))^t].' },
          { value: C * (1 + g) / (rr - g) * (1 - Math.pow((1 + g) / (1 + rr), t)), msg: 'You grew the first payment by one more year. The amount in the text is already the first payment. Use it as it is.' }] }],
        steps: [
          { t: `The payments grow by ${ps(g)} a year and stop after ${t} years. Put the first payment, the growth and the discount rate into the growing annuity formula. PV = C₁ / (r − g) × [1 − ((1 + g)/(1 + r))^t] = ${n(C, 0)} / (${rr} − ${g}) × [1 − (${s(1 + g, 4)}/${s(1 + rr, 4)})^${t}]`, v: n(v) },
          { t: `Another way in the spreadsheet: write out all ${t} payments (each one is the one before × (1 + g)) and use NPV(r, range). You get the same answer.` },
        ],
      };
    }
    const D0 = C;
    const v = D0 * (1 + g) / (rr - g);
    return {
      text: `<p>A foundation owns a piece of land that is rented out. The tenant has <b>just paid</b> this year's rent of ${n(D0, 0)}. The rent is adjusted upwards by ${ps(g)} every year, and the lease is expected to run for ever. The foundation discounts at ${ps(rr)}.</p><p>What are all the future rent payments worth today?</p>`,
      how: `The payments grow by the same percentage every year and <b>never stop</b>. That is a <b>growing perpetuity</b>. Its value today is PV = C<sub>1</sub>/(r − g). On top you need the <b>next</b> payment. A payment that was "just paid" is already gone. So first grow it by one year to get the next one.`,
      vars: `C<sub>0</sub> (the payment just made) = ${n(D0, 0)}. It is already paid, so it is not part of the value · C<sub>1</sub> (the next payment) = C<sub>0</sub> × (1 + g) · g (yearly growth) = ${ps(g)} · r (the discount rate) = ${ps(rr)}`,
      data: [['Rent just paid', D0], ['Yearly rent increase', ps(g)], ['Discount rate', ps(rr)]],
      answers: [{ label: 'PV of the growing perpetuity', value: v, kind: 'money', mistakes: [
        { value: D0 / (rr - g), msg: 'You used the rent that was just paid. It is already gone. The formula needs next year\'s rent: C₁ = C₀ × (1 + g).' },
        { value: D0 / rr, msg: 'You treated the rent as the same every year. But it grows. Use next year\'s rent on top and divide by (r − g).' }] }],
      steps: [
        { t: `The rent just paid is gone. Find next year's rent by adding one year of growth. C₁ = C₀ × (1 + g) = ${n(D0, 0)} × ${1 + g}`, v: n(D0 * (1 + g)) },
        { t: `The rent grows for ever, so use the growing perpetuity formula. PV = C₁ / (r − g) = ${n(D0 * (1 + g))} / (${rr} − ${g})`, v: n(v) },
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
      how: `The same payment every year for ever is a <b>perpetuity</b>. Its value is PV = C / r. But watch the timing. The formula gives the value <b>one year before the first payment</b>. Here the first payment is not next year. So C / r is a value in the future. Move it back to today as a single amount.`,
      vars: `C (the yearly payment) = ${n(C, 0)} · r (the yearly return) = ${ps(rr)} · the first payment comes in year ${k}, so C / r is a value in year ${k - 1} · move that back ${k - 1} years to today`,
      data: [['Yearly payout', C], ['Return on the fund', ps(rr)], ['First payout in year', k]],
      answers: [{ label: 'Value today', value: v, kind: 'money', mistakes: [
        { value: atKm1 / Math.pow(1 + rr, k), msg: `You moved the value back ${k} years. That is one year too many. C/r gives the value one year <i>before</i> the first payment, which is year ${k - 1}. So move it back ${k - 1} years.` },
        { value: atKm1, msg: `C/r is the value in year ${k - 1}, not today. Move it back to today: divide by (1 + r)^${k - 1}.` }] }],
      steps: [
        { t: `Use the perpetuity formula. It gives the value one year before the first payment, so in year ${k - 1}. Value in year ${k - 1} = C / r = ${n(C, 0)} / ${rr}`, v: n(atKm1) },
        { t: `That amount is ${k - 1} years away. Move it back to today: ${n(atKm1)} / (1 + ${rr})^${k - 1}`, x: `=${xl(atKm1, 4)}/(1+${rr})^${k - 1}`, v: n(v) },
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
      how: `There are two annuities here: first years of saving, then years of taking money out. They meet on the day of retirement. Solve it <b>backwards</b>. Step 1: the money taken out. Its value on the retirement day (a present value, PV) is the amount needed in the account. Step 2: that amount is the goal of the saving years (a future value, FV). The unknown is the yearly deposit, so use PMT.`,
      vars: `Taking money out: C (yearly amount) = ${n(W, 0)}, t (number of years) = ${N}, r = ${ps(rr)}. This gives the PV at age ${ret} · Saving: FV (the goal) = that amount, t = ${ret} − ${age} = ${D} deposits, r = ${ps(rr)}, PV = 0 because nothing is saved yet. The yearly deposit is unknown`,
      data: [['Yearly amount in retirement', W], ['Years in retirement', N], ['Return on the account', ps(rr)], ['Age today', age], ['Retirement age', ret]],
      answers: [
        { label: `Amount needed at ${ret}`, value: pvRet, kind: 'money', mistakes: [
          { value: W * N, msg: 'You just added up the yearly amounts. But the money left in the account keeps earning interest, so less is needed. Use the present value of an annuity.' },
          { value: pvRet * (1 + rr), msg: 'You multiplied by an extra (1 + r). The first amount is taken out one year after retiring. That is the normal case (payments at the end of each year), so no extra factor is needed.' }] },
        { label: 'Annual deposit', value: dep, kind: 'money', mistakes: [
          { value: -F.pmt(rr, D, pvRet), msg: 'You put the goal in as an amount today (PV). But it is an amount in the future (FV): the money must be there on the retirement day. Use =PMT(r, years, 0, -goal).' },
          { value: pvRet / D, msg: 'You divided the goal by the number of years. But the deposits earn interest along the way. So each deposit can be smaller. Use PMT.' }] },
      ],
      steps: [
        { t: `Start at the end. How much must be in the account at age ${ret} to pay ${n(W, 0)} a year for ${N} years? That is the present value of an annuity. Value at age ${ret} = ${n(W, 0)} × [1 − 1/(1 + ${rr})^${N}] / ${rr}`, x: `=PV(${rr}, ${N}, -${W})`, v: n(pvRet) },
        { t: `Now the saving years. That amount is the goal, a future value. There are ${ret} − ${age} = ${D} yearly deposits. Find the deposit that reaches the goal: deposit = goal × r / [(1 + r)^${D} − 1]`, x: `=PMT(${rr}, ${D}, 0, -${xl(pvRet, 2)})`, v: n(dep) },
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
      how: `The same payment every month is an annuity. But one annuity formula only works with <b>one</b> rate, and here the rate changes. So split the payments in two blocks: the first period and the second period. Find the value of the second block at the moment it starts. That gives one single amount in the future. Then move that amount back to today through the first period, using the <b>first</b> rate.`,
      vars: `C (the monthly payment) = ${n(C, 0)} · block 1: ${n1} payments, monthly rate ${ps(r1)}/12 · block 2: ${n2} payments, monthly rate ${ps(r2)}/12, valued at month ${n1} · then moved back ${n1} months at ${ps(r1)}/12`,
      data: [['Monthly rent', C], ['Yearly rate, first period', ps(r1)], ['Years, first period', y1], ['Yearly rate, second period', ps(r2)], ['Years, second period', y2]],
      answers: [{ label: 'Present value', value: total, kind: 'money', mistakes: [
        { value: pvA + pvB_at / Math.pow(1 + m2, n1), msg: `You moved the second block back to today with the second rate. During the first ${y1} years the <i>first</i> rate applies. Use ${ps(r1)}/12 for that move.` },
        { value: pvA + pvB_at, msg: `You added the second block as it is. But its value is at year ${y1}, not today. Move it back to today first.` },
        { value: -F.pv(m1, n1 + n2, C), msg: 'You used the first rate for all the years. The rate changes after ' + y1 + ' years. Split the payments in two blocks.' }] }],
      steps: [
        { t: `Block 1: the first ${n1} monthly payments. Find their value today with the monthly rate ${ps(r1)}/12. PV = ${n(C, 0)} × [1 − 1/(1 + ${s(m1, 6)})^${n1}] / ${s(m1, 6)}`, x: `=PV(${r1}/12, ${n1}, -${C})`, v: n(pvA) },
        { t: `Block 2: the last ${n2} monthly payments. Find their value at the moment they start (year ${y1}), with the monthly rate ${ps(r2)}/12`, x: `=PV(${r2}/12, ${n2}, -${C})`, v: n(pvB_at) },
        { t: `That value is ${n1} months in the future. Move it back to today with the first rate, ${ps(r1)}/12: ${n(pvB_at)} / (1 + ${s(m1, 6)})^${n1}`, x: `=PV(${r1}/12, ${n1}, 0, -${xl(pvB_at, 2)})`, v: n(pvB) },
        { t: `Add the two blocks. Both are now in today's money. Total PV = ${n(pvA)} + ${n(pvB)}`, v: n(total) },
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
      how: `There are two questions here. (1) The instalment. This is a normal loan payment, worked out on the amount <b>owed</b> (loan plus fee). (2) The true cost. Now the rate is the unknown. You pay those instalments, but you only <b>received</b> the loan without the fee. Find the monthly rate that links the two, with RATE. Then turn it into a yearly rate (the effective annual rate, EAR) with (1 + r)<sup>12</sup> − 1.`,
      vars: `For the instalment: PV (amount owed, with the fee) = ${n(L + fee, 0)}, r (rate per month) = ${ps(q)}/12, periods = ${nm} months · For the true rate: PV (cash really received) = ${n(L, 0)}, payment = the instalment, periods = ${nm} months, unknown: r per month`,
      data: [['Cash received', L], ['Set-up fee', fee], ['Quoted yearly rate', ps(q)], ['Years', yrs]],
      answers: [
        { label: 'Monthly payment', value: c, kind: 'money', mistakes: [{ value: -F.pmt(q / 12, nm, L), msg: 'You left out the fee. The fee is added to the debt, so the bank works out the payment on ' + n(L + fee, 0) + '.' }] },
        { label: 'Effective annual rate (%)', value: eff, kind: 'pct', mistakes: [
          { value: plain, msg: 'That is the yearly rate without the fee. The fee makes the loan more expensive. Use RATE with the payment and the money really received. Then make the monthly rate yearly.' },
          { value: rm * 12, msg: 'You multiplied the monthly rate by 12. That leaves out interest on interest. The effective annual rate is (1 + monthly rate)^12 − 1.' }] },
      ],
      steps: [
        { t: `First the instalment. The debt is the loan plus the fee: ${n(L + fee, 0)}. Find the monthly payment at ${ps(q)}/12 over ${nm} months`, x: `=PMT(${q}/12, ${nm}, -${L + fee})`, v: n(c) },
        { t: `Now the true cost. Only ${n(L, 0)} arrived in the account, but the payments are as above. Find the monthly rate that fits these two numbers`, x: `=RATE(${nm}, -${xl(c, 2)}, ${L})`, v: p(rm, 4) },
        { t: `Turn the monthly rate into a yearly rate, with interest on interest. EAR = (1 + ${s(rm, 6)})^12 − 1`, v: p(eff, 4) },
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
      how: `The instalment is a normal loan payment, worked out over the <b>long</b> schedule. For the final pay-off, use this rule: what you still owe at any time is the <b>value of the payments you have not made yet</b>. So the balloon (the big final payment) is the present value (PV) of the remaining instalments, at the date the agreement ends.`,
      vars: `PV (the loan today) = ${n(L, 0)} · r = ${ps(rm)} per month. It is already monthly, so do not divide by 12 · schedule = ${am} months · payments made before the balloon = ${by} × 12 = ${bm} · payments left = ${am} − ${bm} = ${am - bm}`,
      data: [['Loan', L], ['Interest per month', ps(rm)], ['Months in the payment schedule', am], ['Agreement ends after (years)', by]],
      answers: [
        { label: 'Monthly payment', value: c, kind: 'money' },
        { label: 'Balloon payment', value: bal, kind: 'money', mistakes: [
          { value: L - c * bm, msg: 'You subtracted all the payments from the loan. But part of each payment is interest, so the debt falls more slowly. What is still owed is the present value of the payments that are left.' },
          { value: bal + c, msg: 'You counted one payment too many. The balloon is what is owed right after payment ' + bm + '.' }] },
      ],
      steps: [
        { t: `First the monthly instalment. It is set as if the loan ran for ${am} months. Use the loan payment formula`, x: `=PMT(${rm}, ${am}, -${L})`, v: n(c) },
        { t: `After ${by} years, ${bm} payments are made and ${am - bm} are left. What the firm still owes is the value of those ${am - bm} payments at that date. Balloon = PV of the remaining payments at ${ps(rm)} per month`, x: `=PV(${rm}, ${am - bm}, -${xl(c, 2)})`, v: n(bal) },
      ],
    };
  },
};

export default {
  id: 'l2', n: 2, title: 'Time value of money: DCF, annuities and perpetuities', chapters: 'Ch 5 · List 2',
  recap,
  exercises: [loanPmt, savings, missingCF, ear, growing, perpetuity, retirement, changingRate, feeLoan, balloon].map((e) => withHints(e, REFS)),
};
