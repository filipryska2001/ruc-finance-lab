// Random full exams in the style of the 2024 and 2025 papers: 4 problems, 100 points.
// buildExam(seed) always gives the same exam for the same seed.
import { rng, n, s, p, ps } from './core.js';
import * as F from './fin.js';
import { bond, bs, npv0, sum, table, cfTable, cfData, firm, person, firms2 } from './lectures/h.js';
import { mirr3 } from './lectures/l4.js';

const TAX = [0.2, 0.22, 0.25, 0.28, 0.3];
const pc = (x) => +(x * 100).toFixed(3) + '%';

// Give each part whole points that add up to the problem's total, in proportion to its weight.
function allot(parts, total) {
  const w = sum(parts.map((x) => x.w));
  let left = total;
  parts.forEach((x, i) => { x.points = i === parts.length - 1 ? left : Math.max(1, Math.round((x.w / w) * total)); left -= x.points; delete x.w; });
  if (parts[parts.length - 1].points < 1) { const big = parts.reduce((a, b) => (b.points > a.points ? b : a)); big.points -= 1 - parts[parts.length - 1].points; parts[parts.length - 1].points = 1; }
  return parts;
}
const explain = (w, text, model) => ({ w, text, explain: true, model: `<ul>${model.map((m) => `<li>${m}</li>`).join('')}</ul>` });

// ---------------------------------------------------------------- multiple choice
// The first option is the correct one; options are shuffled when the exam is built.
const MC = [
  ['According to standard corporate finance theory, what should the managers of a company aim for?', ['To maximise the market value of the owners\' equity', 'To maximise this year\'s accounting profit', 'To maximise the company\'s market share', 'To keep the company\'s debt as low as possible'], 'The goal is to maximise shareholder wealth, that is the current value of the shares. Profit, sales and low debt are not goals in themselves.'],
  ['A market is efficient in the semi-strong form. Which statement fits best?', ['Share prices already reflect all publicly available information', 'Share prices reflect all information, including what only insiders know', 'Studying charts of past prices gives reliable extra returns', 'Share prices never move unless new accounts are published'], 'Semi-strong form: all public information is in the price. Strong form would include private information; weak form only past prices.'],
  ['In a weak-form efficient market, which strategy should NOT be able to earn abnormal returns?', ['Buying shares because their price chart shows a rising pattern', 'Trading on inside information before it is announced', 'Analysing new annual reports faster than everybody else', 'None of these can ever work in any market'], 'Weak form says past prices are already reflected in today\'s price, so technical analysis does not pay.'],
  ['Which risk can an investor remove by holding many different shares?', ['Risk that is specific to a single company', 'Risk from changes in the general level of interest rates', 'Risk from a recession that hits the whole economy', 'All risk disappears in a large portfolio'], 'Diversification removes unsystematic (firm-specific) risk. Systematic (market) risk remains.'],
  ['What does the beta of a share measure?', ['How sensitive the share\'s return is to movements in the whole market', 'The total variation of the share\'s return', 'The share\'s return in excess of the risk-free rate', 'The part of the share\'s risk that disappears in a portfolio'], 'Beta measures systematic risk: the co-movement with the market. Total risk is measured by the standard deviation.'],
  ['According to the CAPM, which share should have the highest expected return?', ['The share with the highest beta', 'The share with the highest standard deviation', 'The share of the largest company', 'The share with the highest dividend'], 'Only systematic risk is rewarded, and beta measures it.'],
  ['A share plots above the security market line. What does that mean?', ['Its expected return is higher than its risk requires, so it is undervalued', 'Its expected return is too low for its risk, so it is overvalued', 'It has a beta above 1', 'It carries no systematic risk'], 'Above the SML = more return than the CAPM requires for that beta = the price is too low.'],
  ['Which description of the WACC is correct?', ['A weighted average of the cost of equity and the after-tax cost of debt, with market-value weights', 'The interest rate on the company\'s newest loan', 'The return shareholders require, regardless of how much debt there is', 'A rate that can be used for every project the company considers, whatever the risk'], 'WACC averages the costs of all financing sources. It only fits projects with the same risk as the firm.'],
  ['A company uses its overall WACC to evaluate every project. What is the likely result?', ['It tends to accept too many risky projects and reject too many safe ones', 'It tends to reject too many risky projects', 'All projects are evaluated correctly', 'The NPV of every project becomes zero'], 'Risky projects deserve a higher rate than the WACC and safe ones a lower rate.'],
  ['Why is the cost of debt multiplied by (1 − tax rate) in the WACC?', ['Because interest payments are deducted before corporate tax is calculated', 'Because lenders pay tax on behalf of the company', 'Because debt is always cheaper than equity', 'Because dividends are tax-deductible'], 'Interest reduces taxable income, so part of the interest is paid for by lower taxes.'],
  ['In a world without taxes and other frictions (Modigliani and Miller), what happens to the value of a firm when it replaces equity with debt?', ['Nothing: the value does not depend on the mix of debt and equity', 'The value rises because debt is cheaper than equity', 'The value falls because debt is risky', 'The value rises by the amount of debt issued'], 'M&M proposition I without taxes: financing only decides how the pie is divided, not its size.'],
  ['With corporate taxes (Modigliani and Miller), why does borrowing increase the value of the firm?', ['Interest is tax-deductible, which creates a tax shield', 'Lenders are less demanding than shareholders', 'Debt makes the firm\'s operations less risky', 'The cost of equity falls when debt is added'], 'V_L = V_U + t × D: the gain is the present value of the interest tax shield.'],
  ['What happens to the cost of equity when a firm takes on more debt (M&M proposition II)?', ['It rises, because shareholders carry more financial risk', 'It falls, because cheap debt lowers all costs', 'It stays the same', 'It becomes equal to the cost of debt'], 'Debt has first claim, so the remaining equity cash flow is riskier and shareholders ask for more.'],
  ['Why do real companies not finance themselves almost entirely with debt, even though interest is tax-deductible?', ['Expected costs of financial distress and bankruptcy grow with the amount of debt', 'Debt is illegal above a certain level', 'The tax shield becomes negative at high debt levels', 'Shareholders are not allowed to own levered firms'], 'The trade-off theory: tax benefits are balanced against distress and agency costs.'],
  ['In a perfect capital market, how does the choice of dividend policy affect shareholder wealth?', ['It does not: value comes from the firm\'s investments and cash flows', 'Higher dividends always raise the share price', 'Lower dividends always raise the share price', 'A stable dividend makes the cost of equity irrelevant'], 'Dividend irrelevance: a different pay-out only changes the split between dividends and capital gains.'],
  ['Two mutually exclusive projects are ranked differently by NPV and IRR. Which should the firm choose?', ['The one with the higher NPV', 'The one with the higher IRR', 'The one with the shorter payback', 'Neither can be chosen'], 'NPV measures the value created in money. IRR ignores scale and timing differences.'],
  ['What is a weakness of the payback rule?', ['It ignores cash flows after the cut-off date and (in its simple form) the time value of money', 'It cannot be calculated for projects with positive cash flows', 'It always prefers long-lived projects', 'It requires an estimate of the cost of capital'], 'Payback only looks at how fast the cost is recovered.'],
  ['A project has cash flows −100, +230, −132. What is special about it?', ['The sign changes twice, so there can be two IRRs', 'It has no NPV', 'Its IRR must be negative', 'Its payback period is longer than its life'], 'Non-conventional cash flows can give multiple IRRs; the NPV rule still works.'],
  ['Market interest rates rise. What happens to the price of an existing fixed-coupon bond?', ['It falls', 'It rises', 'It does not change, because the coupon is fixed', 'It jumps to its face value'], 'The fixed payments are discounted at a higher rate, so their present value falls.'],
  ['Two bonds have the same coupon and yield. One matures in 3 years, the other in 25. Which reacts more to a change in interest rates?', ['The 25-year bond', 'The 3-year bond', 'Both react by the same percentage', 'Neither reacts, because the yields are equal'], 'Longer maturity means more interest-rate risk.'],
  ['A bond sells for more than its face value. What must be true?', ['Its coupon rate is higher than the market yield', 'Its coupon rate is lower than the market yield', 'It is close to default', 'It has no coupons'], 'A premium bond pays more than the market requires, so investors pay extra for it.'],
  ['In the dividend growth model, what happens to the share price if the required return rises and nothing else changes?', ['The price falls', 'The price rises', 'The price is unchanged', 'The dividend falls by the same percentage'], 'P = D1 / (R − g): a larger R makes the denominator bigger.'],
  ['Which statement about an ordinary annuity and an annuity due with the same payments is correct?', ['The annuity due is worth more, because each payment comes one period earlier', 'The ordinary annuity is worth more', 'They always have the same present value', 'The annuity due has one payment fewer'], 'Annuity due = ordinary annuity × (1 + r).'],
  ['A bank quotes 12% per year, compounded monthly. What is true about the effective annual rate?', ['It is higher than 12%', 'It is exactly 12%', 'It is lower than 12%', 'It is 1%'], 'EAR = (1 + 0.12/12)^12 − 1 = 12.68%: interest is earned on interest during the year.'],
  ['What does the buyer of a call option have?', ['The right, but not the duty, to buy the asset at the exercise price', 'The duty to buy the asset at the exercise price', 'The right to sell the asset at the exercise price', 'The duty to sell the asset if the price falls'], 'A call is a right to buy; a put is a right to sell. Only the writer has an obligation.'],
  ['All else equal, what happens to the value of a call option when the volatility of the share increases?', ['It rises', 'It falls', 'It does not change', 'It becomes equal to the share price'], 'More volatility means a bigger upside while the downside stays limited to the premium.'],
  ['A company that must buy fuel in six months wants protection against rising prices but wants to benefit if prices fall. What fits best?', ['Buy call options on fuel', 'Sell fuel forward', 'Buy fuel forward', 'Sell call options on fuel'], 'A call caps the purchase price and can be left unused if prices fall. A forward would lock the price in both directions.'],
  ['Why is the geometric average return never above the arithmetic average?', ['Because it takes compounding into account, and ups and downs do not cancel out', 'Because it leaves out dividends', 'Because it is measured after inflation', 'Because it only uses positive returns'], 'A 50% loss needs a 100% gain to recover. The geometric mean captures that.'],
  ['What is the opportunity cost of capital for a project?', ['The return investors could expect from another investment with the same risk', 'The interest rate on the firm\'s bank account', 'The historical cost of the firm\'s assets', 'The accounting profit the project is expected to make'], 'A project must beat what the owners could earn elsewhere at the same risk.'],
  ['What does a positive NPV mean?', ['The project is expected to earn more than its cost of capital and so adds value', 'The project has a payback period under one year', 'The accounting profit is positive every year', 'The IRR is lower than the discount rate'], 'NPV > 0 means the present value of the cash flows exceeds the cost.'],
];

function mcProblem(r, points) {
  const qs = r.shuffle(MC).slice(0, 5).map(([q, opts, why]) => {
    const order = r.shuffle([0, 1, 2, 3]);
    return { q, opts: order.map((i) => opts[i]), correct: order.indexOf(0), why, points: points / 5 };
  });
  return { title: 'Warm-up with multiple-choice questions', mc: true, points, intro: '<p>For each question choose the best answer. No calculations are needed.</p>', questions: qs };
}

// ---------------------------------------------------------------- A: time value of money
function retirement(r) {
  const who = person(r), age = r.int(24, 36), ret = r.pick([60, 62, 65, 67]), N = r.pick([20, 25, 30]), W = r.step(90, 300, 10) * 1000;
  const r1 = r.pick([0.04, 0.05, 0.06, 0.07]), r2 = +(r1 + r.pick([-0.02, -0.01, 0.01, 0.02])).toFixed(2), S0 = r.step(20, 200, 10) * 1000, T = ret - age;
  const need = (k) => -F.pv(k, N, W), contrib = (k) => -F.pmt(k, T, -S0, need(k));
  const n1 = need(r1), c1 = contrib(r1), n2 = need(r2), c2 = contrib(r2), job = r.pick(['a nurse', 'an engineer', 'a teacher', 'a graphic designer', 'an accountant']);
  return {
    title: 'Planning for retirement',
    intro: `<p>${who} is ${age} years old, works as ${job} and wants to stop working at ${ret}. From then on ${who} would like to take out ${n(W, 0)} DKK at the end of every year for ${N} years. ${who} already has ${n(S0, 0)} DKK, which is invested today, and will add the same amount at the end of every year until retirement (${T} payments). The investments are expected to return ${ps(r1)} per year. Ignore taxes and inflation.</p>`,
    data: [['Age now', age], ['Retirement age', ret], ['Yearly withdrawal', W], ['Years of withdrawals', N], ['Savings today', S0], ['Expected return', ps(r1)], ['Alternative return', ps(r2)]],
    parts: [
      { w: 6, text: `How much must ${who} have in the account at age ${ret}?`, answers: [{ label: `Amount needed at ${ret}`, value: n1, kind: 'money', mistakes: [
        { value: W * N, msg: 'That is the plain sum of the withdrawals. The money left in the account keeps earning interest, so discount the withdrawals (PV of an annuity).' },
        { value: -F.pv(r1, N, W, 0, 1), msg: 'Withdrawals come at the end of each year: an ordinary annuity, not an annuity due.' }] }] },
      { w: 7, text: `What yearly contribution is needed to get there, given the ${n(S0, 0)} DKK already invested?`, answers: [{ label: 'Yearly contribution', value: c1, kind: 'money', mistakes: [
        { value: -F.pmt(r1, T, 0, n1), msg: 'You ignored the savings already invested. They grow for ' + T + ' years and cover part of the target.' },
        { value: -F.pmt(r1, T, 0, n1 - S0), msg: 'The existing savings grow before retirement. Subtract their future value, not today\'s amount.' },
        { value: (n1 - S0 * Math.pow(1 + r1, T)) / T, msg: 'The contributions earn interest too. Use the annuity formula (PMT), not a simple division.' }] }] },
      { w: 7, text: `Suppose the expected return is ${ps(r2)} instead of ${ps(r1)}. What is (i) the amount needed at ${ret} and (ii) the yearly contribution?`, answers: [
        { label: `Amount needed at ${ret} with ${ps(r2)}`, value: n2, kind: 'money', mistakes: [] },
        { label: `Yearly contribution with ${ps(r2)}`, value: c2, kind: 'money', mistakes: [{ value: -F.pmt(r2, T, -S0, n1), msg: 'The amount needed at retirement also changes with the new return. Use the new target.' }] }] },
      explain(5, `Explain in your own words why both numbers move the way they do when the return changes, and why starting at ${age} instead of ten years later matters so much.`, [
        `A ${r2 > r1 ? 'higher' : 'lower'} return means the money left in the account during retirement earns ${r2 > r1 ? 'more' : 'less'}, so a ${r2 > r1 ? 'smaller' : 'larger'} pot is enough.`,
        `Before retirement both the existing savings and each contribution grow ${r2 > r1 ? 'faster' : 'more slowly'}, so the yearly contribution ${r2 > r1 ? 'falls' : 'rises'}.`,
        'Compounding: early contributions earn interest on interest for many years, so one krone saved early is worth several saved late.',
        'Waiting ten years means fewer payments and less time to compound; the opportunity cost of the money not invested is the return it would have earned.']),
    ],
    steps: [
      { t: `Amount needed = PV of ${N} withdrawals of ${n(W, 0)} at ${ps(r1)}`, x: `=-PV(${r1}, ${N}, ${W})`, v: n(n1) },
      { t: `The savings grow to ${n(S0, 0)} × (1 + ${r1})^${T} = ${n(S0 * Math.pow(1 + r1, T))}. The contributions must cover the rest`, x: `=-PMT(${r1}, ${T}, -${S0}, ${n1.toFixed(2)})`, v: n(c1) },
      { t: `At ${ps(r2)}: amount needed`, x: `=-PV(${r2}, ${N}, ${W})`, v: n(n2) },
      { t: `At ${ps(r2)}: contribution`, x: `=-PMT(${r2}, ${T}, -${S0}, ${n2.toFixed(2)})`, v: n(c2) },
    ],
  };
}

function loan(r) {
  const who = person(r), L = r.step(50, 600, 10) * 1000, q = r.step(0.03, 0.09, 0.005), nm = r.pick([12, 24, 36, 48, 60]), eff = r.chance(0.5), k = r.pick([6, 12, 18, 24].filter((x) => x < nm));
  const rm = eff ? Math.pow(1 + q, 1 / 12) - 1 : q / 12, rmWrong = eff ? q / 12 : Math.pow(1 + q, 1 / 12) - 1;
  const c = -F.pmt(rm, nm, L), total = c * nm - L, bal = -F.pv(rm, nm - k, c), what = r.pick(['a car', 'a boat', 'a kitchen renovation', 'solar panels for the house']);
  return {
    title: 'A loan with monthly payments',
    intro: `<p>${who} borrows ${n(L, 0)} DKK for ${what}. The bank charges ${eff ? `an <b>effective</b> interest rate of ${ps(q)} per year` : `${ps(q)} per year, <b>compounded monthly</b>`}. The loan is repaid with ${nm} equal monthly payments, the first one a month from now.</p>`,
    data: [['Loan', L], [eff ? 'Effective annual rate' : 'Annual rate, compounded monthly', ps(q)], ['Number of monthly payments', nm], ['Payments made before pay-off', k]],
    parts: [
      { w: 4, text: 'What is the interest rate per month?', answers: [{ label: 'Monthly interest rate', value: rm, kind: 'pct', mistakes: [{ value: rmWrong, msg: eff ? 'The rate is an effective annual rate, so the monthly rate is (1 + rate)^(1/12) − 1, not rate / 12.' : '"Compounded monthly" means the monthly rate is simply the quoted rate / 12.' }] }] },
      { w: 7, text: 'What is the monthly payment?', answers: [{ label: 'Monthly payment', value: c, kind: 'money', mistakes: [
        { value: -F.pmt(rmWrong, nm, L), msg: eff ? 'You used rate / 12. With an effective annual rate the monthly rate is (1 + rate)^(1/12) − 1.' : 'You used the effective-rate conversion. "Compounded monthly" means rate / 12.' },
        { value: -F.pmt(q, nm / 12, L) / 12, msg: 'Do not compute a yearly payment and divide by 12. Use the monthly rate and the number of months.' }] }] },
      { w: 4, text: 'How much interest is paid in total over the life of the loan?', answers: [{ label: 'Total interest', value: total, kind: 'money', mistakes: [{ value: c * nm, msg: 'That is the sum of all payments. Subtract the amount borrowed.' }] }] },
      { w: 6, text: `Right after payment number ${k}, ${who} wants to pay off the rest of the loan in one go. How much is owed at that point?`, answers: [{ label: `Balance after ${k} payments`, value: bal, kind: 'money', mistakes: [
        { value: L - k * c, msg: 'Part of every payment is interest, so the debt falls by less than the payment. The balance is the present value of the remaining payments.' },
        { value: c * (nm - k), msg: 'That is the plain sum of the remaining payments. Discount them: the balance is their present value.' },
        { value: -F.pv(rm, k, c), msg: `Use the payments that remain (${nm - k}), not the ones already made.` }] }] },
      explain(4, 'Explain in your own words the difference between a rate "compounded monthly" and an "effective annual" rate, and which of the two makes a loan more expensive at the same stated percentage.', [
        'Compounded monthly: the stated rate is divided by 12 and charged every month, so interest is charged on interest during the year.',
        'The effective annual rate is what is really paid over a year: (1 + q/12)^12 − 1, which is higher than q.',
        'So at the same stated percentage, the "compounded monthly" loan is the more expensive one.',
        'To compare loans, always convert to effective annual rates.']),
    ],
    steps: [
      { t: eff ? `Monthly rate = (1 + ${q})^(1/12) − 1` : `Monthly rate = ${ps(q)} / 12`, v: p(rm, 4) },
      { t: 'Payment: an annuity with the loan as present value', x: `=-PMT(${rm.toFixed(8)}, ${nm}, ${L})`, v: n(c) },
      { t: `Total interest = ${nm} × ${n(c)} − ${n(L, 0)}`, v: n(total) },
      { t: `Balance after ${k} payments = PV of the remaining ${nm - k} payments`, x: `=-PV(${rm.toFixed(8)}, ${nm - k}, ${c.toFixed(2)})`, v: n(bal) },
    ],
  };
}

// ---------------------------------------------------------------- B: capital budgeting
function capbud(r) {
  const f = firm(r), I = r.pick([80, 100, 150, 200, 300, 500, 800]) * 1000, u = I / 100, T = r.pick([3, 4]), rd = (x) => Math.round(x / u) * u;
  const front = T === 3 ? [0.55, 0.4, 0.25] : [0.45, 0.35, 0.25, 0.2], back = T === 3 ? [0.15, 0.4, 0.8] : [0.12, 0.3, 0.42, 0.62];
  const A = [-I, ...front.map((x) => rd(I * (x + r.step(-0.04, 0.04, 0.01))))], B = [-I, ...back.map((x) => rd(I * (x + r.step(-0.04, 0.04, 0.01))))];
  const capm = r.chance(0.4), rf = r.step(0.01, 0.04, 0.005), mrp = r.step(0.04, 0.07, 0.005), beta = r.step(0.6, 1.6, 0.1);
  const k = capm ? rf + beta * mrp : r.step(0.04, 0.12, 0.01);
  const va = npv0(k, A), vb = npv0(k, B), ia = F.irr(A), ib = F.irr(B), best = Math.max(va, vb), names = r.pick([['Alfa', 'Beta'], ['North', 'South'], ['Red', 'Green']]);
  const doMirr = r.chance(0.45), clean = rd(I * r.step(0.1, 0.25, 0.05)), A2 = [...A.slice(0, T), A[T] + 0, -clean], m = doMirr ? mirr3(A2, k, k) : null;
  const parts = [];
  if (capm) parts.push({ w: 4, text: 'The firm has no debt. Which discount rate should it use for these projects?', answers: [{ label: 'Discount rate', value: k, kind: 'pct', mistakes: [{ value: rf + beta * (mrp - rf), msg: 'The market risk premium already is Rm − Rf. Do not subtract the risk-free rate again.' }, { value: beta * mrp, msg: 'Add the risk-free rate: R = Rf + β × premium.' }] }] });
  parts.push({ w: 7, text: 'Calculate the NPV of both projects.', answers: [
    { label: `NPV of ${names[0]}`, value: va, kind: 'money', mistakes: [{ value: va / (1 + k), msg: 'Keep the year-0 cost outside Excel\'s NPV function: =NPV(r, year 1 to last) + year 0.' }, { value: vb, msg: 'That is the other project.' }] },
    { label: `NPV of ${names[1]}`, value: vb, kind: 'money', mistakes: [{ value: vb / (1 + k), msg: 'Keep the year-0 cost outside Excel\'s NPV function.' }, { value: va, msg: 'That is the other project.' }] }] });
  parts.push({ w: 6, text: 'Calculate the IRR of both projects.', answers: [
    { label: `IRR of ${names[0]}`, value: ia, kind: 'pct', mistakes: [{ value: ib, msg: 'That is the other project.' }] },
    { label: `IRR of ${names[1]}`, value: ib, kind: 'pct', mistakes: [{ value: ia, msg: 'That is the other project.' }] }] });
  parts.push({ w: 3, text: 'Only one of the projects can be carried out. Give the NPV of the project the firm should choose.', answers: [{ label: 'NPV of the chosen project', value: best, kind: 'money', mistakes: [{ value: Math.min(va, vb), msg: 'Choose the project with the higher NPV, even if the other has the higher IRR.' }] }] });
  if (doMirr) parts.push({ w: 4, text: `New information: project ${names[0]} would need an extra year ${T + 1} in which the site is cleaned up at a cost of ${n(clean, 0)}. Because the last cash flow is now negative, calculate the MIRR of the revised project with the discounting approach (move the negative cash flow to year 0 at the discount rate).`, answers: [{ label: `MIRR of revised ${names[0]}`, value: m.disc, kind: 'pct', mistakes: [{ value: F.irr(A2), msg: 'That is the ordinary IRR. First discount the negative final cash flow to year 0, add it to the initial cost, then take the IRR.' }, { value: ia, msg: 'Include the clean-up cost, discounted to year 0, in the initial outlay.' }] }] });
  parts.push(explain(5, '"IRR is the best way to rank projects because it is a percentage and does not depend on the size of the investment." Do you agree? Explain in your own words, and say what the risk is of using the firm\'s WACC as the discount rate for any project.', [
    'Disagree. NPV measures the value created in money, which is what the owners care about.',
    'IRR can rank mutually exclusive projects wrongly when the size or the timing of the cash flows differs, and it assumes reinvestment at the IRR itself.',
    `Here ${va > vb ? names[0] : names[1]} has the higher NPV${(va > vb) !== (ia > ib) ? ` although ${ia > ib ? names[0] : names[1]} has the higher IRR` : ' and also the higher IRR'}.`,
    'With non-conventional cash flows there can be several IRRs or none.',
    'The WACC only fits projects with the same risk (and financing) as the firm as a whole. Using it for riskier projects makes them look too good; safe projects look too bad.']));
  return {
    title: 'Choosing between two investments',
    intro: `<p>${f} has two project ideas, ${names[0]} and ${names[1]}. Each costs ${n(I, 0)} DKK today and gives cash flows for ${T} years. Only one can be carried out. ${capm ? `The firm's shares have a beta of ${s(beta, 2)}, the risk-free rate is ${ps(rf)} and the market risk premium is ${ps(mrp)}.` : `The firm's weighted average cost of capital is ${ps(k)}.`}</p>${cfTable(names, [A, B])}`,
    data: [...(capm ? [['Beta', beta], ['Risk-free rate', ps(rf)], ['Market risk premium', ps(mrp)]] : [['WACC', ps(k)]]), ...cfData(names, [A, B]), ...(doMirr ? [['Clean-up cost, year ' + (T + 1), clean]] : [])],
    parts,
    steps: [
      ...(capm ? [{ t: `No debt, so WACC = cost of equity = ${ps(rf)} + ${s(beta, 2)} × ${ps(mrp)}`, v: p(k) }] : []),
      { t: `NPV of ${names[0]} = −${n(I, 0)} + ${A.slice(1).map((c, i) => `${n(c, 0)}/${s(1 + k, 4)}^${i + 1}`).join(' + ')}`, v: n(va) },
      { t: `NPV of ${names[1]} = −${n(I, 0)} + ${B.slice(1).map((c, i) => `${n(c, 0)}/${s(1 + k, 4)}^${i + 1}`).join(' + ')}`, v: n(vb) },
      { t: 'IRR of each: the rate where the NPV is zero', x: '=IRR(year 0 to last year)', v: `${p(ia)} and ${p(ib)}` },
      { t: `Choose ${va > vb ? names[0] : names[1]}: the higher NPV`, v: n(best) },
      ...(doMirr ? [{ t: `Revised ${names[0]}: ${n(-clean, 0)} / (1 + ${s(k, 4)})^${T + 1} = ${n(-clean / Math.pow(1 + k, T + 1))}; new year 0 = ${n(m.d[0])}; IRR of the adjusted cash flows`, v: p(m.disc) }] : []),
    ],
  };
}

// ---------------------------------------------------------------- C: bond and share valuation
function valuation(r) {
  const f = firm(r), T = r.int(6, 20), c = r.step(0.03, 0.07, 0.005), y = +(c + r.pick([-0.015, -0.01, 0.01, 0.015, 0.02])).toFixed(4), y2 = +(y + r.pick([-0.02, -0.015, 0.015, 0.02, 0.03])).toFixed(4);
  const P1 = bond(c, y, T), P2 = bond(c, y2, T);
  const next = r.chance(0.5), Dg = r.step(1, 9, 0.25), g = r.step(0.02, 0.05, 0.005), R = +(g + r.step(0.03, 0.06, 0.005)).toFixed(4);
  const D1 = next ? Dg : Dg * (1 + g), V = D1 / (R - g), mkt = Math.round(V * r.pick([0.85, 0.9, 0.95, 1.06, 1.12, 1.2]));
  const k = r.pick([2, 3]), g2 = +(g - r.pick([0.01, 0.015, 0.02])).toFixed(4);
  const divs = Array.from({ length: k }, (_, i) => D1 * Math.pow(1 + g, i)), Pk = divs[k - 1] * (1 + g2) / (R - g2), V2 = sum(divs.map((d, i) => d / Math.pow(1 + R, i + 1))) + Pk / Math.pow(1 + R, k);
  return {
    title: 'Valuing a bond and a share',
    intro: `<p>${f} wants to expand and is considering a new bond issue or a share issue.</p>
<p><b>Bond:</b> face value 1,000 DKK, annual coupon of ${ps(c)}, ${T} years to maturity. Investors require a yield to maturity of ${ps(y)} on similar bonds.</p>
<p><b>Share:</b> ${next ? `the dividend expected <b>next year</b> is ${n(Dg)} DKK` : `the company has <b>just paid</b> a dividend of ${n(Dg)} DKK`} per share. Dividends are expected to grow by ${ps(g)} per year for the foreseeable future, and shareholders require ${ps(R)} per year. The share trades at ${n(mkt, 0)} DKK.</p>`,
    data: [['Face value', 1000], ['Coupon rate', ps(c)], ['Years to maturity', T], ['Required yield', ps(y)], ['New yield', ps(y2)], [next ? 'Dividend next year' : 'Dividend just paid', Dg], ['Dividend growth', ps(g)], ['Required return on equity', ps(R)], ['Market price of share', mkt], ['Lower growth later', ps(g2)]],
    parts: [
      { w: 6, text: 'Calculate the price of the bond today. Is it trading at a discount, at par or at a premium?', answers: [{ label: 'Bond price', value: P1, kind: 'money', mistakes: [
        { value: bond(y, c, T), msg: 'You swapped the coupon rate and the yield. The coupon rate sets the payment; the yield is the discount rate.' },
        { value: -F.pv(y, T, c * 1000, 0), msg: 'Add the present value of the face value paid at maturity.' }] }] },
      { w: 5, text: `Market yields change so that investors now require ${ps(y2)}. Calculate the new price of the bond.`, answers: [{ label: `Bond price at ${ps(y2)}`, value: P2, kind: 'money', mistakes: [{ value: bond(y2, y2, T), msg: 'The coupon stays the same when the yield changes. Only the discount rate changes.' }] }] },
      { w: 6, text: `Use the dividend growth model to value one share, and compare with the market price of ${n(mkt, 0)} DKK: give your value minus the market price (positive means the share looks undervalued).`, answers: [
        { label: 'Value of one share', value: V, kind: 'money', mistakes: [next
          ? { value: Dg * (1 + g) / (R - g), msg: 'The dividend given is already next year\'s (D1). Do not grow it again.' }
          : { value: Dg / (R - g), msg: '"Just paid" is D0. The formula needs next year\'s dividend: D0 × (1 + g).' }] },
        { label: 'Value minus market price', value: V - mkt, kind: 'money', mistakes: [{ value: mkt - V, msg: 'Other way round: your value minus the market price.' }] }] },
      { w: 5, text: `You think the growth forecast is too optimistic. In your view dividends grow by ${ps(g)} only for the first ${k} years after the next dividend, and by ${ps(g2)} per year after that. More precisely: the dividends of years 1 to ${k} are D<sub>1</sub>${k === 2 ? ' and D<sub>1</sub>(1 + g)' : ', D<sub>1</sub>(1 + g) and D<sub>1</sub>(1 + g)²'}, and from year ${k + 1} they grow by ${ps(g2)}. What is the share worth?`, answers: [{ label: 'Share value with two growth stages', value: V2, kind: 'money', mistakes: [
        { value: D1 / (R - g2), msg: 'That uses the low growth from the start. The first dividends still grow at the higher rate; value them one by one and add the discounted terminal price.' },
        { value: sum(divs.map((d, i) => d / Math.pow(1 + R, i + 1))) + Pk, msg: `The terminal price is a year-${k} value. Discount it ${k} years.` }] }] },
      explain(3, 'Explain in your own words why the bond price moved in that direction when the yield changed, and whether the size of the change depends on the bond\'s maturity. How do growth and required return affect a share\'s value compared with a bond\'s?', [
        `The bond's payments are fixed. At a ${y2 > y ? 'higher' : 'lower'} required yield their present value is ${y2 > y ? 'lower' : 'higher'}, so the price ${y2 > y ? 'falls' : 'rises'}.`,
        'The longer the maturity, the more distant the payments and the stronger the effect: long bonds carry more interest-rate risk.',
        'A share has no maturity and its dividends can grow, so its value depends on R − g: small changes in the expected growth or the required return move the price a lot.',
        `Bond ${P1 < 1000 ? 'at a discount (yield above coupon)' : 'at a premium (yield below coupon)'}; share looks ${V > mkt ? 'undervalued' : 'overvalued'} under the model.`]),
    ],
    steps: [
      { t: `Bond: coupon ${n(c * 1000)} for ${T} years plus 1,000, discounted at ${ps(y)}`, x: `=-PV(${y}, ${T}, ${c * 1000}, 1000)`, v: `${n(P1)} (${P1 < 1000 ? 'discount' : 'premium'})` },
      { t: `At ${ps(y2)}`, x: `=-PV(${y2}, ${T}, ${c * 1000}, 1000)`, v: n(P2) },
      { t: `Share: D1 = ${next ? n(Dg) : `${n(Dg)} × (1 + ${g}) = ${n(D1, 4)}`}; value = D1 / (R − g) = ${n(D1, 4)} / (${R} − ${g})`, v: n(V) },
      { t: `Value − market price = ${n(V)} − ${n(mkt, 0)}`, v: `${n(V - mkt)} (${V > mkt ? 'undervalued' : 'overvalued'})` },
      { t: `Two stages: dividends ${divs.map((d, i) => `D${i + 1} = ${n(d, 4)}`).join(', ')}; D${k + 1} = ${n(divs[k - 1] * (1 + g2), 4)}; P${k} = D${k + 1} / (${R} − ${g2}) = ${n(Pk)}` },
      { t: `Value = ${divs.map((d, i) => `${n(d, 4)}/${s(1 + R, 4)}^${i + 1}`).join(' + ')} + ${n(Pk)}/${s(1 + R, 4)}^${k}`, v: n(V2) },
    ],
  };
}

// ---------------------------------------------------------------- D: CAPM and portfolios
function capmProblem(r) {
  const [fa, fb] = firms2(r), rf = r.step(0.015, 0.05, 0.005), rm = +(rf + r.step(0.04, 0.08, 0.005)).toFixed(4);
  const ba = r.step(1.1, 1.8, 0.1), bb = r.step(0.3, 0.9, 0.1), bc = r.step(1.2, 2.2, 0.1), reqA = rf + ba * (rm - rf), reqB = rf + bb * (rm - rf);
  const ea = +(reqA + r.pick([-0.02, -0.01, 0.01, 0.02])).toFixed(3), eb = +(reqB + r.pick([-0.015, -0.01, 0.01, 0.015])).toFixed(3), wa = r.pick([0.3, 0.4, 0.6, 0.7]);
  const bp = wa * ba + (1 - wa) * bb, ep = wa * ea + (1 - wa) * eb;
  return {
    title: 'Risk, required return and a portfolio',
    intro: `<p>You are an analyst and follow two shares. Your own forecasts for next year and the betas are:</p>${table(['Share', 'Forecast return', 'Beta'], [[fa, pc(ea), ba], [fb, pc(eb), bb]])}<p>The risk-free rate is ${pc(rf)} per year and the expected return on the market portfolio is ${pc(rm)} per year.</p>`,
    data: [['Share', 'Forecast return', 'Beta'], [fa, pc(ea), ba], [fb, pc(eb), bb], ['Risk-free rate', pc(rf)], ['Market return', pc(rm)], ['Beta of a third share', bc], ['Weight of first share', wa]],
    parts: [
      { w: 6, text: 'Calculate the return the CAPM requires for each share.', answers: [
        { label: `Required return, ${fa}`, value: reqA, kind: 'pct', mistakes: [{ value: rf + ba * rm, msg: 'Beta multiplies the market risk premium (Rm − Rf), not the market return itself.' }] },
        { label: `Required return, ${fb}`, value: reqB, kind: 'pct', mistakes: [{ value: rf + bb * rm, msg: 'Beta multiplies the market risk premium (Rm − Rf).' }] }] },
      { w: 4, text: 'Do the shares look overvalued or undervalued? For each, give your forecast minus the required return (positive means undervalued).', answers: [
        { label: `Forecast − required, ${fa}`, value: ea - reqA, kind: 'pct', mistakes: [{ value: reqA - ea, msg: 'Other way round: forecast minus required.' }] },
        { label: `Forecast − required, ${fb}`, value: eb - reqB, kind: 'pct', mistakes: [{ value: reqB - eb, msg: 'Other way round: forecast minus required.' }] }] },
      { w: 3, text: 'What is the market risk premium?', answers: [{ label: 'Market risk premium', value: rm - rf, kind: 'pct', mistakes: [{ value: rm, msg: 'That is the market return. The premium is the part above the risk-free rate.' }] }] },
      { w: 3, text: `A third share has a beta of ${bc}. What return does the CAPM require for it?`, answers: [{ label: 'Required return, third share', value: rf + bc * (rm - rf), kind: 'pct', mistakes: [{ value: rf + bc * rm, msg: 'Beta multiplies the market risk premium (Rm − Rf).' }] }] },
      { w: 5, text: `You put ${pc(wa)} of your money in ${fa} and ${pc(1 - wa)} in ${fb}. Calculate the portfolio beta and the portfolio's expected return based on your forecasts.`, answers: [
        { label: 'Portfolio beta', value: bp, kind: 'num', mistakes: [{ value: (ba + bb) / 2, msg: 'Weight the betas by the share of money in each.' }, { value: (1 - wa) * ba + wa * bb, msg: 'You swapped the weights.' }] },
        { label: 'Expected portfolio return', value: ep, kind: 'pct', mistakes: [{ value: rf + bp * (rm - rf), msg: 'That is the return the CAPM requires for the portfolio. The question asks for the expected return from your forecasts: the weighted average of the two forecast returns.' }, { value: (ea + eb) / 2, msg: 'Weight the returns by the share of money in each.' }] }] },
      explain(4, 'Explain in your own words what the market risk premium means, and compare the risk and expected return of your portfolio with those of the market.', [
        'The market risk premium is the extra return investors require for holding the market portfolio instead of the risk-free asset; it is the reward per unit of beta.',
        `The portfolio beta is ${s(bp, 2)}, ${bp > 1 ? 'above' : 'below'} the market's beta of 1, so the portfolio carries ${bp > 1 ? 'more' : 'less'} systematic risk than the market.`,
        `Its CAPM return would be ${p(rf + bp * (rm - rf))}, against a forecast of ${p(ep)} and a market return of ${pc(rm)}.`,
        'Only systematic risk (beta) is rewarded; firm-specific risk can be diversified away, and a two-share portfolio still has plenty of it.']),
    ],
    steps: [
      { t: `Market risk premium = ${pc(rm)} − ${pc(rf)}`, v: p(rm - rf) },
      { t: `${fa}: ${pc(rf)} + ${ba} × ${pc(rm - rf)}`, v: `${p(reqA)}; forecast ${pc(ea)} → ${ea > reqA ? 'undervalued' : 'overvalued'} (${p(ea - reqA)})` },
      { t: `${fb}: ${pc(rf)} + ${bb} × ${pc(rm - rf)}`, v: `${p(reqB)}; forecast ${pc(eb)} → ${eb > reqB ? 'undervalued' : 'overvalued'} (${p(eb - reqB)})` },
      { t: `Third share: ${pc(rf)} + ${bc} × ${pc(rm - rf)}`, v: p(rf + bc * (rm - rf)) },
      { t: `Portfolio beta = ${wa} × ${ba} + ${+(1 - wa).toFixed(2)} × ${bb}`, v: s(bp, 4) },
      { t: `Expected return = ${wa} × ${pc(ea)} + ${+(1 - wa).toFixed(2)} × ${pc(eb)}`, v: p(ep) },
    ],
  };
}

// ---------------------------------------------------------------- E: capital structure
function mmTax(r) {
  const f = firm(r), ebit = r.step(10, 90, 5), t = r.pick(TAX), ru = r.step(0.08, 0.16, 0.01), rd = +(ru - r.step(0.03, 0.06, 0.01)).toFixed(2);
  const vu = ebit * (1 - t) / ru, D = Math.max(10, Math.round(vu * r.step(0.2, 0.5, 0.05) / 10) * 10), vl = vu + t * D, E = vl - D, re = ru + (ru - rd) * (D / E) * (1 - t), wacc = E / vl * re + D / vl * rd * (1 - t);
  return {
    title: 'Borrowing for the first time',
    intro: `<p>${f} has never had interest-bearing debt. The board wants to know what borrowing would do to the value of the company and to the return shareholders require. Assume that the Modigliani–Miller propositions with corporate taxes hold.</p>
<ul><li>Expected EBIT: ${n(ebit, 0)} million DKK per year, for ever.</li><li>Corporate tax rate: ${ps(t)}.</li><li>Required return on equity today, with no debt: ${ps(ru)}.</li><li>Plan: issue ${n(D, 0)} million DKK of perpetual debt at ${ps(rd)} before tax and use the money to buy back shares.</li></ul><p>Give values in million DKK.</p>`,
    data: [['EBIT (m)', ebit], ['Tax rate', ps(t)], ['Required return, no debt', ps(ru)], ['New debt (m)', D], ['Cost of debt', ps(rd)]],
    parts: [
      { w: 7, text: 'Calculate the value of the company today (unlevered) and its yearly net income.', answers: [
        { label: 'Value with no debt, Vu', value: vu, kind: 'money', mistakes: [{ value: ebit / ru, msg: 'Use EBIT after tax: EBIT × (1 − t) / Ru.' }] },
        { label: 'Net income today', value: ebit * (1 - t), kind: 'money', mistakes: [{ value: ebit * t, msg: 'That is the tax. Net income = EBIT × (1 − t).' }] }] },
      { w: 8, text: 'After the debt issue: calculate the value of the levered company and the value of the tax shield.', answers: [
        { label: 'Value with debt, VL', value: vl, kind: 'money', mistakes: [{ value: vu + D, msg: 'The firm gains only the tax shield, t × D, not the whole debt.' }, { value: vu, msg: 'With corporate taxes debt adds value: + t × D.' }] },
        { label: 'Value of the tax shield', value: t * D, kind: 'money', mistakes: [{ value: t * rd * D, msg: 'That is one year\'s tax saving. As a perpetuity discounted at the cost of debt it is t × D.' }] }] },
      { w: 9, text: 'Calculate the value of the equity after the buy-back, the new cost of equity and the new WACC.', answers: [
        { label: 'Equity value', value: E, kind: 'money', mistakes: [{ value: vu - D, msg: 'Equity = VL − D. Shareholders keep the tax shield.' }] },
        { label: 'New cost of equity', value: re, kind: 'pct', mistakes: [
          { value: ru + (ru - rd) * (D / E), msg: 'With taxes, proposition II has a (1 − t) factor.' },
          { value: ru + (ru - rd) * (D / vl) * (1 - t), msg: 'The formula uses D/E, not D/V.' },
          { value: ru + (ru - rd) * (D / (vu - D)) * (1 - t), msg: 'Use the new equity value (VL − D) in D/E.' }] },
        { label: 'New WACC', value: wacc, kind: 'pct', mistakes: [{ value: E / vl * re + D / vl * rd, msg: 'Apply (1 − t) to the cost of debt.' }, { value: ru, msg: 'With taxes the WACC falls when debt is added.' }] }] },
      explain(5, 'The CEO concludes: "The tax shield makes the company more valuable, so we should keep adding debt." Discuss this in your own words. Why does the cost of equity rise, and which real-world factors does the model leave out?', [
        'Debt holders are paid first, so the cash flow left for shareholders becomes more variable: more financial risk, higher required return on equity.',
        'In the model the cheaper after-tax debt more than offsets this, so the WACC falls and the value rises by t × D.',
        'Left out: costs of financial distress and bankruptcy (direct and indirect), which grow with debt.',
        'Also: agency costs, loss of flexibility, the tax shield is worthless if there are no profits to shield, and personal taxes.',
        'Trade-off theory: there is an optimal, finite debt level where the marginal tax benefit equals the marginal distress cost.']),
    ],
    steps: [
      { t: `Vu = ${n(ebit, 0)} × (1 − ${t}) / ${ru}`, v: n(vu) },
      { t: `Net income = ${n(ebit, 0)} × (1 − ${t})`, v: n(ebit * (1 - t)) },
      { t: `Tax shield = t × D = ${t} × ${n(D, 0)}`, v: n(t * D) },
      { t: `VL = Vu + t × D = ${n(vu)} + ${n(t * D)}`, v: n(vl) },
      { t: `E = VL − D = ${n(vl)} − ${n(D, 0)}`, v: n(E) },
      { t: `Re = ${ps(ru)} + (${ps(ru)} − ${ps(rd)}) × (${n(D, 0)}/${n(E)}) × (1 − ${t})`, v: p(re) },
      { t: `WACC = ${s(E / vl, 4)} × ${p(re)} + ${s(D / vl, 4)} × ${ps(rd)} × (1 − ${t})`, v: p(wacc) },
    ],
  };
}

function mmSwap(r) {
  const f = firm(r), V = r.step(60, 600, 20), ru = r.step(0.08, 0.15, 0.01), D = Math.round(V * r.step(0.2, 0.6, 0.1) / 10) * 10, rd = +(ru - r.step(0.03, 0.06, 0.01)).toFixed(2), t = r.pick(TAX);
  const re0 = ru + (ru - rd) * D / (V - D), vl = V + t * D, E = vl - D, re1 = ru + (ru - rd) * (D / E) * (1 - t);
  return {
    title: 'A share buy-back financed with debt',
    intro: `<p>${f} operates in a perfect capital market as described by Modigliani and Miller. The company has no debt, its cost of equity is ${ps(ru)} per year and its total value is ${n(V, 0)} million DKK. It considers issuing ${n(D, 0)} million DKK of debt at ${ps(rd)} per year and using the money to buy back shares. Give values in million DKK.</p>`,
    data: [['Firm value, all equity (m)', V], ['Cost of equity today', ps(ru)], ['New debt (m)', D], ['Cost of debt', ps(rd)], ['Tax rate in the second case', ps(t)]],
    parts: [
      { w: 8, text: 'Assume a world with <b>no taxes</b>. After the buy-back, what is the value of the company, the value of the equity and the cost of equity?', answers: [
        { label: 'Firm value, no taxes', value: V, kind: 'money', mistakes: [{ value: V + D, msg: 'The borrowed money is paid out to shareholders. Without taxes the firm value does not change.' }] },
        { label: 'Equity value, no taxes', value: V - D, kind: 'money', mistakes: [] },
        { label: 'Cost of equity, no taxes', value: re0, kind: 'pct', mistakes: [{ value: ru, msg: 'Equity is riskier now: Re = Ru + (Ru − Rd) × D/E.' }, { value: ru + (ru - rd) * D / V, msg: 'Use D/E (debt over the new equity), not D/V.' }] }] },
      { w: 10, text: `Now assume a corporate tax rate of <b>${ps(t)}</b>. After the buy-back, what is the value of the company, the value of the equity and the cost of equity?`, answers: [
        { label: 'Firm value with taxes', value: vl, kind: 'money', mistakes: [{ value: V, msg: 'With taxes, add the tax shield t × D.' }, { value: V + D, msg: 'Add only the tax shield t × D, not the whole debt.' }] },
        { label: 'Equity value with taxes', value: E, kind: 'money', mistakes: [{ value: V - D, msg: 'Equity = VL − D, and VL includes the tax shield.' }] },
        { label: 'Cost of equity with taxes', value: re1, kind: 'pct', mistakes: [{ value: ru + (ru - rd) * (D / E), msg: 'Include the (1 − t) factor.' }, { value: re0, msg: 'That is the no-tax answer. Use the new equity value and the (1 − t) factor.' }] }] },
      explain(7, 'Compare the two cases and explain in your own words what this exercise teaches about capital structure.', [
        'Without taxes the value of the firm is unchanged: financing only decides how the cash flows are split between lenders and shareholders (proposition I).',
        'The cost of equity rises with leverage in both cases, because shareholders take more financial risk (proposition II); the WACC stays the same without taxes.',
        `With taxes the firm is worth ${n(t * D)} million more: the present value of the interest tax shield, t × D. The WACC falls.`,
        'So in the model debt only matters because of taxes. In reality distress costs limit how much debt is sensible.']),
    ],
    steps: [
      { t: `No taxes: V = ${n(V, 0)} (unchanged); E = ${n(V, 0)} − ${n(D, 0)}`, v: n(V - D) },
      { t: `No taxes: Re = ${ps(ru)} + (${ps(ru)} − ${ps(rd)}) × ${n(D, 0)}/${n(V - D, 0)}`, v: p(re0) },
      { t: `Taxes: VL = ${n(V, 0)} + ${t} × ${n(D, 0)}`, v: n(vl) },
      { t: `Taxes: E = ${n(vl)} − ${n(D, 0)}`, v: n(E) },
      { t: `Taxes: Re = ${ps(ru)} + (${ps(ru)} − ${ps(rd)}) × (${n(D, 0)}/${n(E)}) × (1 − ${t})`, v: p(re1) },
    ],
  };
}

function betaWacc(r) {
  const f = firm(r), be = r.step(0.9, 2, 0.1), de = r.pick([0.2, 0.25, 0.4, 0.5]), de2 = r.pick([0.75, 1, 1.25]), t = r.pick(TAX), rf = r.step(0.01, 0.04, 0.005), mrp = r.step(0.04, 0.07, 0.005), rd = +(rf + r.step(0.01, 0.03, 0.005)).toFixed(4);
  const fcf = r.step(2, 40, 1), bu = be / (1 + (1 - t) * de), b2 = bu * (1 + (1 - t) * de2), re = rf + b2 * mrp, wacc = re / (1 + de2) + rd * (1 - t) * de2 / (1 + de2), V = fcf / wacc;
  return {
    title: 'A new target capital structure',
    intro: `<p>The shares of ${f} have a beta of ${be}. That beta was measured while the company had a debt–equity ratio of ${de}. The management now wants a debt–equity ratio of ${de2}. The corporate tax rate is ${ps(t)}, the risk-free rate is ${ps(rf)}, the market risk premium is ${ps(mrp)} and the company can borrow at ${ps(rd)}. The company expects an after-tax free cash flow (EBIT after tax) of ${n(fcf, 0)} billion DKK per year, for ever.</p>`,
    data: [['Equity beta', be], ['Old debt-equity ratio', de], ['Target debt-equity ratio', de2], ['Tax rate', ps(t)], ['Risk-free rate', ps(rf)], ['Market risk premium', ps(mrp)], ['Borrowing rate', ps(rd)], ['After-tax cash flow (bn)', fcf]],
    parts: [
      { w: 6, text: 'Calculate the unlevered (asset) beta of the company.', answers: [{ label: 'Unlevered beta', value: bu, kind: 'num', mistakes: [{ value: be / (1 + de), msg: 'Include the tax factor: βu = βe / (1 + (1 − t) × D/E).' }, { value: be / (1 + (1 - t) * de2), msg: 'Unlever with the old debt–equity ratio, the one the beta was measured at.' }] }] },
      { w: 7, text: 'Calculate the equity beta and the cost of equity at the target capital structure.', answers: [
        { label: 'Equity beta at the target', value: b2, kind: 'num', mistakes: [{ value: be * (1 + (1 - t) * de2), msg: 'Relever the unlevered beta, not the old equity beta.' }] },
        { label: 'Cost of equity at the target', value: re, kind: 'pct', mistakes: [{ value: rf + be * mrp, msg: 'Use the relevered beta in the CAPM.' }, { value: rf + b2 * (mrp - rf), msg: 'The market risk premium is already Rm − Rf.' }] }] },
      { w: 7, text: 'Calculate the WACC at the target capital structure and the value of the company (in billion DKK).', answers: [
        { label: 'WACC', value: wacc, kind: 'pct', mistakes: [{ value: re / (1 + de2) + rd * de2 / (1 + de2), msg: 'Apply (1 − t) to the cost of debt.' }, { value: re * (1 - de2) + rd * (1 - t) * de2, msg: 'D/E is not the debt weight. D/V = x/(1 + x), E/V = 1/(1 + x).' }] },
        { label: 'Value of the company (bn)', value: V, kind: 'money', mistakes: [{ value: fcf / re, msg: 'Discount the firm\'s cash flow at the WACC, not at the cost of equity.' }] }] },
      explain(5, 'Explain in your own words why the beta has to be unlevered and relevered, and what happens to the cost of equity and the WACC when the company takes on more debt.', [
        'A measured equity beta contains business risk and the financial risk of the debt the firm had at that time.',
        'To change the debt level you first strip out the old financial risk (unlever), then add the financial risk of the new debt level (relever).',
        'More debt → higher equity beta → higher cost of equity.',
        'The WACC still falls with taxes, because more weight is put on cheap, tax-deductible debt (until distress costs become important).']),
    ],
    steps: [
      { t: `βu = ${be} / (1 + (1 − ${t}) × ${de})`, v: s(bu, 4) },
      { t: `New βe = ${s(bu, 4)} × (1 + (1 − ${t}) × ${de2})`, v: s(b2, 4) },
      { t: `Re = ${ps(rf)} + ${s(b2, 4)} × ${ps(mrp)}`, v: p(re) },
      { t: `E/V = 1/(1 + ${de2}) = ${s(1 / (1 + de2), 4)}; D/V = ${s(de2 / (1 + de2), 4)}; WACC = ${s(1 / (1 + de2), 4)} × ${p(re)} + ${s(de2 / (1 + de2), 4)} × ${ps(rd)} × (1 − ${t})`, v: p(wacc) },
      { t: `Value = ${n(fcf, 0)} / ${s(wacc, 5)}`, v: n(V) },
    ],
  };
}

// ---------------------------------------------------------------- F: options
function optionProblem(r) {
  const who = person(r), S = r.step(2, 40, 0.5), atm = r.chance(0.5), E = atm ? S : +(S * r.pick([0.9, 1.1, 1.2])).toFixed(1), T = r.pick([1, 2, 3, 5]), rf = r.step(0.01, 0.05, 0.005), sig = r.step(0.1, 0.4, 0.05), gr = r.step(0.06, 0.12, 0.01);
  const thing = r.pick(['a farm', 'a small hotel', 'a workshop building', 'a piece of land near the motorway']);
  const b = bs(S, E, rf, sig, T), ST = +(S * r.pick([0.7, 0.85, 1.3, 1.6])).toFixed(1), payoff = Math.max(ST - E, 0);
  return {
    title: 'An option to buy a property',
    intro: `<p>${who} is offered an option to buy ${thing}. The property is worth ${s(S, 1)} million DKK today. The option gives the right to buy it for ${s(E, 1)} million DKK in exactly ${T === 1 ? 'one year' : T + ' years'}. Similar properties have risen in value by ${ps(gr)} per year on average, and the standard deviation of their yearly returns is ${ps(sig)}. The risk-free rate is ${ps(rf)} per year, continuously compounded. Use the Black–Scholes model and give values in million DKK.</p>`,
    data: [['Value today (m)', S], ['Exercise price (m)', E], ['Years', T], ['Average yearly growth', ps(gr)], ['Standard deviation', ps(sig)], ['Risk-free rate', ps(rf)], ['Value at expiry (m)', ST]],
    parts: [
      { w: 8, text: 'Calculate d<sub>1</sub> and d<sub>2</sub>.', answers: [
        { label: 'd1', value: b.d1, kind: 'num', mistakes: [{ value: (Math.log(S / E) + (gr + sig * sig / 2) * T) / (sig * Math.sqrt(T)), msg: 'Use the risk-free rate. The historical growth of the property is not an input in Black–Scholes.' }, { value: (Math.log(S / E) + (rf + sig / 2) * T) / (sig * Math.sqrt(T)), msg: 'Square the standard deviation: (r + σ²/2).' }] },
        { label: 'd2', value: b.d2, kind: 'num', mistakes: [{ value: b.d1 - sig, msg: 'd2 = d1 − σ × √T. Do not forget √T.' }] }] },
      { w: 8, text: 'What is the option worth today?', answers: [{ label: 'Value of the option (m)', value: b.call, kind: 'num', mistakes: [
        { value: S * b.n1 - E * b.n2, msg: 'Discount the exercise price: E × e^(−rT) × N(d2).' },
        { value: bs(S, E, gr, sig, T).call, msg: 'Use the risk-free rate, not the historical growth rate.' },
        { value: b.put, msg: 'That is the value of a put. A right to buy is a call.' }] }] },
      { w: 4, text: 'What would a put option with the same terms (the right to sell the property at the same price) be worth?', answers: [{ label: 'Value of the put (m)', value: b.put, kind: 'num', mistakes: [{ value: b.call + E - S, msg: 'Parity uses the present value of the exercise price: P = C + E × e^(−rT) − S.' }] }] },
      { w: 5, text: `Suppose ${who} buys the call for the value you found, and the property is worth ${s(ST, 1)} million DKK at expiry. What is the profit or loss?`, answers: [{ label: 'Profit or loss (m)', value: payoff - b.call, kind: 'num', mistakes: [
        { value: ST - E - b.call, msg: 'An option is a right, not a duty. If exercising would lose money it is left unused, and the loss is only the price paid.' },
        { value: payoff, msg: 'Subtract what was paid for the option.' }] }] },
      explain(5, 'Explain in your own words which of the given numbers you did not use and why, and what happens to the value of the option if the uncertainty about the property\'s future value increases.', [
        `The ${ps(gr)} historical growth is not used: Black–Scholes prices the option by replication, so only S, E, T, r and σ matter.`,
        'Higher volatility raises the value of the option: the upside becomes larger while the downside stays limited to the price paid.',
        payoff === 0 ? 'At expiry the option is out of the money and is not exercised; the loss equals the premium.' : 'At expiry the option is in the money and is exercised; the profit is the payoff minus the premium.']),
    ],
    steps: [
      { t: `d1 = [ln(${s(S, 1)}/${s(E, 1)}) + (${rf} + ${sig}²/2) × ${T}] / (${sig} × √${T})`, v: s(b.d1, 4) },
      { t: `d2 = d1 − ${sig} × √${T}`, v: s(b.d2, 4) },
      { t: `N(d1) = ${s(b.n1, 4)}, N(d2) = ${s(b.n2, 4)}`, x: '=NORMSDIST(d1) and =NORMSDIST(d2)' },
      { t: `C = ${s(S, 1)} × ${s(b.n1, 4)} − ${s(E, 1)} × e^(−${rf} × ${T}) × ${s(b.n2, 4)}`, v: s(b.call, 4) },
      { t: `P = C + E × e^(−rT) − S = ${s(b.call, 4)} + ${s(E * Math.exp(-rf * T), 4)} − ${s(S, 1)}`, v: s(b.put, 4) },
      { t: `At expiry: payoff = max(${s(ST, 1)} − ${s(E, 1)}, 0) = ${s(payoff, 2)}; profit = ${s(payoff, 2)} − ${s(b.call, 4)}`, v: s(payoff - b.call, 4) },
    ],
  };
}

// ---------------------------------------------------------------- assembling an exam
const POOL = {
  A: (r) => (r.chance(0.5) ? retirement(r) : loan(r)),
  B: capbud, C: valuation, D: capmProblem,
  E: (r) => r.pick([mmTax, mmTax, mmSwap, betaWacc])(r),
  F: optionProblem,
};

export function buildExam(seed) {
  const r = rng(seed), style = r.chance(0.5) ? 2025 : 2024;
  const plan = style === 2025
    ? [[r.chance(0.5) ? 'A' : 'B', 25], [r.chance(0.5) ? 'C' : 'D', 25], [r.chance(0.2) ? 'F' : 'E', 30]]
    : [[r.chance(0.6) ? 'B' : 'A', 25], ['C', 25], ['D', 25], [r.chance(0.15) ? 'F' : 'E', 25]];
  const problems = style === 2025 ? [mcProblem(r, 20)] : [];
  plan.forEach(([k, pts]) => { const pr = POOL[k](r); pr.points = pts; allot(pr.parts, pts); pr.kind = k; problems.push(pr); });
  return { seed, style, problems };
}
