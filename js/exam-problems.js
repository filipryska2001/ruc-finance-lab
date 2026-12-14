// Random full exams in the style of the 2024, 2025 and spring 2026 papers: 4 problems, 100 points.
// buildExam(seed) always gives the same exam for the same seed.
import { rng, n, s, p, ps, esc } from './core.js';
import * as F from './fin.js';
import { bond, bs, npv0, sum, table, cfTable, cfData, firm, person, firms2 } from './lectures/h.js';
import L1 from './lectures/l1.js';
import L2 from './lectures/l2.js';
import L3 from './lectures/l3.js';
import L4, { mirr3 } from './lectures/l4.js';
import L5 from './lectures/l5.js';
import L6 from './lectures/l6.js';
import L7 from './lectures/l7.js';
import L8 from './lectures/l8.js';
import L9 from './lectures/l9.js';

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
const xl = (v, d = 2) => +Number(v).toFixed(d);
const stepList = (steps) => `<ol>${steps.map((st) => `<li>${st.t}${st.x ? ` <code>${esc(st.x)}</code>` : ''}</li>`).join('')}</ol>`;
// Turn a problem's H list into three hints per part. H[i] = [which formula, what is what, steps to show or own text].
// For an explanation part H[i] is simply a list of up to three prompts.
// Hint 3 shows how to set up the calculation. Results of earlier questions are replaced by their names, so a hint never gives away an answer.
function mask(html, answers) {
  const names = new Map();
  answers.forEach((a) => {
    const v = a.value, f = a.kind === 'pct' ? [p(v), p(v, 4), String(xl(v, 8)), String(xl(v, 6)), String(xl(v, 4))] : [n(v), n(v, 4), v.toFixed(2), s(v, 4), n(v, 0)];
    f.forEach((x) => { if (x.replace(/\D/g, '').length >= (x.endsWith('%') ? 3 : 4) && !names.has(x)) names.set(x, a.label); });
  });
  if (!names.size) return html;
  const keys = [...names.keys()].sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return html.replace(new RegExp(`(?<![\\d.,])(?:${keys.join('|')})(?!\\d|,\\d{3})`, 'g'), (m) => `[your result: ${names.get(m)}]`);
}
function hinted(pr) {
  const H = pr.H; delete pr.H;
  if (!H) return pr;
  pr.parts.forEach((part, i) => {
    const h = H[i];
    if (part.explain) { part.hints = h.slice(0, 3); return; }
    const third = typeof h[2] === 'string' ? h[2] : stepList(h[2].map((j) => pr.steps[j]));
    const known = [...pr.parts.slice(0, i).flatMap((x) => x.answers || []), ...part.answers.slice(0, -1)];
    part.hints = [h[0], h[1], `Set it up like this and do the calculation yourself:${mask(third, known)}`];
  });
  return pr;
}
const explain = (w, text, model) => ({ w, text, explain: true, model: `<ul>${model.map((m) => `<li>${m}</li>`).join('')}</ul>` });

// ---------------------------------------------------------------- multiple choice
// The first option is the correct one; options are shuffled when the exam is built.
const MC = [
  ['According to standard corporate finance theory, what should the managers of a company aim for?', ['To maximise the market value of the owners\' equity', 'To maximise this year\'s accounting profit', 'To maximise the company\'s market share', 'To keep the company\'s debt as low as possible'], 'The goal is to maximise shareholder wealth, that is the current value of the shares. Profit, sales and low debt are not goals in themselves.'],
  ['A market is efficient in the semi-strong form. Which statement fits best?', ['Share prices already reflect all publicly available information', 'Share prices reflect all information, including what only insiders know', 'Studying charts of past prices gives reliable extra returns', 'Share prices never move unless new accounts are published'], 'Semi-strong form: all public information is in the price. Strong form would also include private information. Weak form covers only past prices.'],
  ['In a weak-form efficient market, which strategy should NOT be able to earn abnormal returns?', ['Buying shares because their price chart shows a rising pattern', 'Trading on inside information before it is announced', 'Analysing new annual reports faster than everybody else', 'None of these can ever work in any market'], 'Weak form says past prices are already reflected in today\'s price, so studying price charts (technical analysis) does not pay.'],
  ['Which risk can an investor remove by holding many different shares?', ['Risk that is specific to a single company', 'Risk from changes in the general level of interest rates', 'Risk from a recession that hits the whole economy', 'All risk disappears in a large portfolio'], 'Spreading your money over many shares (diversification) removes the risk that belongs to single firms (unsystematic risk). The risk of the whole market (systematic risk) remains.'],
  ['What does the beta of a share measure?', ['How sensitive the share\'s return is to movements in the whole market', 'The total variation of the share\'s return', 'The share\'s return in excess of the risk-free rate', 'The part of the share\'s risk that disappears in a portfolio'], 'Beta measures systematic risk, that is how much the share moves together with the market. Total risk is measured by the standard deviation.'],
  ['According to the CAPM, which share should have the highest expected return?', ['The share with the highest beta', 'The share with the highest standard deviation', 'The share of the largest company', 'The share with the highest dividend'], 'Investors are only paid for market-wide (systematic) risk, and beta measures it.'],
  ['A share plots above the security market line. What does that mean?', ['Its expected return is higher than its risk requires, so it is undervalued', 'Its expected return is too low for its risk, so it is overvalued', 'It has a beta above 1', 'It carries no systematic risk'], 'Above the line, the share gives more return than the CAPM requires for its beta. So its price is too low.'],
  ['Which description of the WACC is correct?', ['A weighted average of the cost of equity and the after-tax cost of debt, with market-value weights', 'The interest rate on the company\'s newest loan', 'The return shareholders require, regardless of how much debt there is', 'A rate that can be used for every project the company considers, whatever the risk'], 'WACC averages the costs of all financing sources. It only fits projects with the same risk as the firm.'],
  ['A company uses its overall WACC to evaluate every project. What is the likely result?', ['It tends to accept too many risky projects and reject too many safe ones', 'It tends to reject too many risky projects', 'All projects are evaluated correctly', 'The NPV of every project becomes zero'], 'Risky projects deserve a higher rate than the WACC and safe ones a lower rate.'],
  ['Why is the cost of debt multiplied by (1 − tax rate) in the WACC?', ['Because interest payments are deducted before corporate tax is calculated', 'Because lenders pay tax on behalf of the company', 'Because debt is always cheaper than equity', 'Because dividends are tax-deductible'], 'Interest reduces taxable income, so part of the interest is paid for by lower taxes.'],
  ['In a world without taxes and other frictions (Modigliani and Miller), what happens to the value of a firm when it replaces equity with debt?', ['Nothing: the value does not depend on the mix of debt and equity', 'The value rises because debt is cheaper than equity', 'The value falls because debt is risky', 'The value rises by the amount of debt issued'], 'M&M proposition I without taxes: financing only decides how the pie is divided, not its size.'],
  ['With corporate taxes (Modigliani and Miller), why does borrowing increase the value of the firm?', ['Interest is tax-deductible, which creates a tax shield', 'Lenders are less demanding than shareholders', 'Debt makes the firm\'s operations less risky', 'The cost of equity falls when debt is added'], 'V_L = V_U + t × D. The gain is the value today of the tax saved on interest (the tax shield).'],
  ['What happens to the cost of equity when a firm takes on more debt (M&M proposition II)?', ['It rises, because shareholders carry more financial risk', 'It falls, because cheap debt lowers all costs', 'It stays the same', 'It becomes equal to the cost of debt'], 'Debt has first claim, so the remaining equity cash flow is riskier and shareholders ask for more.'],
  ['Why do real companies not finance themselves almost entirely with debt, even though interest is tax-deductible?', ['Expected costs of financial distress and bankruptcy grow with the amount of debt', 'Debt is illegal above a certain level', 'The tax shield becomes negative at high debt levels', 'Shareholders are not allowed to own levered firms'], 'This is the trade-off theory. The tax saving from debt is weighed against the costs of getting into financial trouble.'],
  ['In a perfect capital market, how does the choice of dividend policy affect shareholder wealth?', ['It does not: value comes from the firm\'s investments and cash flows', 'Higher dividends always raise the share price', 'Lower dividends always raise the share price', 'A stable dividend makes the cost of equity irrelevant'], 'Dividends do not matter here. A different pay-out only changes how the return is split between dividends and a higher share price.'],
  ['Two mutually exclusive projects are ranked differently by NPV and IRR. Which should the firm choose?', ['The one with the higher NPV', 'The one with the higher IRR', 'The one with the shorter payback', 'Neither can be chosen'], 'NPV measures the value created in money. IRR ignores scale and timing differences.'],
  ['What is a weakness of the payback rule?', ['It ignores cash flows after the cut-off date and (in its simple form) the time value of money', 'It cannot be calculated for projects with positive cash flows', 'It always prefers long-lived projects', 'It requires an estimate of the cost of capital'], 'Payback only looks at how fast the cost is recovered.'],
  ['A project has cash flows −100, +230, −132. What is special about it?', ['The sign changes twice, so there can be two IRRs', 'It has no NPV', 'Its IRR must be negative', 'Its payback period is longer than its life'], 'When the sign of the cash flows changes more than once, there can be more than one IRR. The NPV rule still works.'],
  ['Market interest rates rise. What happens to the price of an existing fixed-coupon bond?', ['It falls', 'It rises', 'It does not change, because the coupon is fixed', 'It jumps to its face value'], 'The fixed payments are discounted at a higher rate, so their present value falls.'],
  ['Two bonds have the same coupon and yield. One matures in 3 years, the other in 25. Which reacts more to a change in interest rates?', ['The 25-year bond', 'The 3-year bond', 'Both react by the same percentage', 'Neither reacts, because the yields are equal'], 'Longer maturity means more interest-rate risk.'],
  ['A bond sells for more than its face value. What must be true?', ['Its coupon rate is higher than the market yield', 'Its coupon rate is lower than the market yield', 'It is close to default', 'It has no coupons'], 'The bond pays a higher coupon than the market requires, so investors pay extra for it (a premium bond).'],
  ['In the dividend growth model, what happens to the share price if the required return rises and nothing else changes?', ['The price falls', 'The price rises', 'The price is unchanged', 'The dividend falls by the same percentage'], 'P = D1 / (R − g): a larger R makes the denominator bigger.'],
  ['Which statement about an ordinary annuity and an annuity due with the same payments is correct?', ['The annuity due is worth more, because each payment comes one period earlier', 'The ordinary annuity is worth more', 'They always have the same present value', 'The annuity due has one payment fewer'], 'Annuity due = ordinary annuity × (1 + r).'],
  ['A bank quotes 12% per year, compounded monthly. What is true about the effective annual rate?', ['It is higher than 12%', 'It is exactly 12%', 'It is lower than 12%', 'It is 1%'], 'Effective annual rate = (1 + 0.12/12)^12 − 1 = 12.68%. Interest is earned on interest during the year.'],
  ['What does the buyer of a call option have?', ['The right, but not the duty, to buy the asset at the exercise price', 'The duty to buy the asset at the exercise price', 'The right to sell the asset at the exercise price', 'The duty to sell the asset if the price falls'], 'A call is a right to buy. A put is a right to sell. Only the seller of the option (the writer) has a duty.'],
  ['All else equal, what happens to the value of a call option when the volatility of the share increases?', ['It rises', 'It falls', 'It does not change', 'It becomes equal to the share price'], 'More volatility (bigger price swings) means a bigger possible gain. The possible loss stays limited to the price paid for the option.'],
  ['A company that must buy fuel in six months wants protection against rising prices but wants to benefit if prices fall. What fits best?', ['Buy call options on fuel', 'Sell fuel forward', 'Buy fuel forward', 'Sell call options on fuel'], 'A call caps the purchase price and can be left unused if prices fall. A forward would lock the price in both directions.'],
  ['Why is the geometric average return never above the arithmetic average?', ['Because it takes compounding into account, and ups and downs do not cancel out', 'Because it leaves out dividends', 'Because it is measured after inflation', 'Because it only uses positive returns'], 'A 50% loss needs a 100% gain to recover. The geometric mean captures that.'],
  ['What is the opportunity cost of capital for a project?', ['The return investors could expect from another investment with the same risk', 'The interest rate on the firm\'s bank account', 'The historical cost of the firm\'s assets', 'The accounting profit the project is expected to make'], 'A project must beat what the owners could earn elsewhere at the same risk.'],
  ['What does a positive NPV mean?', ['The project is expected to earn more than its cost of capital and so adds value', 'The project has a payback period under one year', 'The accounting profit is positive every year', 'The IRR is lower than the discount rate'], 'NPV above zero means the cash flows are worth more today than the project costs.'],
];

// Lecture and two hints for each of the questions above, in the same order.
const MCX = [
  [1, `Think about who owns the company and what they want from it.`, `Profit this year, sales and low debt can all be pushed up in ways that hurt the owners. Which option is about value for the owners?`],
  [5, `There are three forms of market efficiency: weak (past prices), semi-strong (all public information) and strong (all information, also secret).`, `Rule out the options that talk about inside information or about price charts.`],
  [5, `Weak form says: everything that past prices can tell you is already in today's price.`, `Which option is a strategy that only uses past prices?`],
  [5, `Split risk into two kinds: risk that hits one firm only, and risk that hits the whole market.`, `A recession and interest rates hit almost every firm. Can you get away from those by holding more shares?`],
  [5, `Beta compares a share with the market as a whole.`, `The total ups and downs of a share are measured by the standard deviation, not by beta. Rule that option out.`],
  [5, `In the CAPM the expected return depends on one risk number only.`, `Size, dividends and total risk (standard deviation) are not in the formula R = Rf + β × (Rm − Rf).`],
  [5, `The security market line shows the return a share should give for its beta.`, `Above the line means more return than the risk requires. Would investors call such a share cheap or expensive?`],
  [6, `WACC stands for weighted average cost of capital. An average of what?`, `Rule out the options that mention only one source of money, or that claim it fits every project.`],
  [6, `The WACC fits projects with the same risk as the firm as a whole.`, `A very risky project should have a higher rate than the WACC. With the WACC it looks better than it is. What happens to safe projects?`],
  [6, `Think about how interest is treated when a firm works out its taxable profit.`, `Dividends are paid after tax, interest before tax. Which option says that?`],
  [7, `M&M without taxes is often explained with a pie: cutting it in another way does not change its size.`, `Rule out the options where the value changes.`],
  [7, `With taxes there is one difference between paying interest and paying dividends.`, `The formula is VL = Vu + t × D. What does t × D stand for?`],
  [7, `Lenders are paid first. What does that do to the risk of what is left for shareholders?`, `More risk means shareholders want more return. Rule out the options where the cost of equity falls or stays the same.`],
  [7, `The tax saving is the good side of debt. What is the bad side for a firm that owes a lot?`, `This is the trade-off theory: the tax saving is weighed against something that grows with debt.`],
  [7, `In a perfect market a shareholder who wants cash can sell a few shares, and one who does not can buy more.`, `So the pay-out only changes the form of the return (dividend or a higher price). Where does value really come from?`],
  [4, `One of the two rules measures value in money, the other gives a percentage.`, `A high percentage on a small project can be worth less than a lower percentage on a big one.`],
  [4, `Payback only asks: how fast do I get my money back?`, `What does the rule do with cash flows that come after that date? And does it discount?`],
  [4, `Look at the signs of the cash flows: minus, plus, minus.`, `Each change of sign can give one more IRR.`],
  [3, `The bond pays fixed amounts. Its price is their value today.`, `A higher discount rate always makes a value today smaller.`],
  [3, `Money that comes far in the future is hit harder by a change in the discount rate.`, `Which bond has most of its payments far in the future?`],
  [3, `Compare what the bond pays (the coupon rate) with what the market asks for (the yield).`, `If the bond pays more than the market asks for, investors are willing to pay extra for it.`],
  [3, `Write down P = D1 / (R − g) and look at the bottom of the fraction.`, `A bigger bottom gives a smaller result.`],
  [2, `In an annuity due every payment comes at the start of the period, so one period earlier.`, `Money that comes earlier is worth more today.`],
  [2, `Monthly compounding means 1% is added every month, and later months also earn interest on the earlier interest.`, `So the true yearly rate must be a bit different from the quoted 12%. In which direction?`],
  [9, `A call is about buying. A put is about selling.`, `The buyer of an option has a right and can walk away. Only the seller of the option has a duty.`],
  [9, `The holder of a call gains when the price ends high, and loses only the price paid when it ends low.`, `Bigger swings make the good outcomes better, while the bad outcome stays the same.`],
  [8, `The company needs protection against high prices only. It wants to keep the gain from low prices.`, `A forward locks the price in both directions. Selling something does not protect a buyer. What is left?`],
  [5, `Try it: +100% one year and −50% the next. The arithmetic average is +25%. How much money do you really have left?`, `The geometric average is the yearly growth rate you really got.`],
  [4, `Opportunity cost means: what do you give up by choosing this?`, `Investors could put their money into something else with the same risk. What would they expect to earn there?`],
  [4, `NPV is the value today of the cash flows minus the cost.`, `If that is positive, the project gives more than the required return.`],
];
MC.forEach((q, i) => { q.lec = MCX[i][0]; q.hints = MCX[i].slice(1); });

// More questions. Format: lecture, question, options (the first is correct), explanation, hints.
[
  [1, 'Why is depreciation added back when you calculate operating cash flow?', ['It is a cost in the accounts, but no cash leaves the firm', 'It is income that the accounts leave out', 'It is paid to the tax office later in the year', 'It is only added back in a year with a loss'], 'Depreciation spreads the price of an asset over its life. The cash was paid when the asset was bought, so the yearly depreciation is a cost on paper only.',
    [`Ask yourself: does the firm pay anybody when it books depreciation?`, `Operating cash flow counts cash only. A cost that exists on paper only must be put back.`]],
  [1, 'A firm has a current ratio of 0.8. What does that tell you?', ['Its short-term debts are larger than its short-term assets', 'It earns 0.8 DKK of profit per krone of sales', 'Its total debt is 80% of its assets', 'It sells its whole inventory 0.8 times a year'], 'Current ratio = current assets / current liabilities. Below 1 means the bills that are due within a year are larger than the assets that turn into cash within a year.',
    [`The current ratio compares two items from the balance sheet that both have the word "current" in their name.`, `It measures the ability to pay short-term bills. It says nothing about profit or about total debt.`]],
  [1, 'The Du Pont identity splits the return on equity (ROE) into three parts. Which three?', ['Profit margin, total asset turnover and equity multiplier', 'Profit margin, dividend yield and growth rate', 'Current ratio, quick ratio and cash ratio', 'EBIT, interest and taxes'], 'ROE = profit margin × total asset turnover × equity multiplier. It shows if a high ROE comes from good margins, from using assets well or from a lot of debt.',
    [`The three parts answer three questions: how much profit per krone of sales, how many sales per krone of assets, and how many assets per krone of equity.`, `The ratios with "current", "quick" and "cash" measure something else: the ability to pay bills.`]],
  [1, 'The equity of a firm is 40 million DKK in the balance sheet. On the stock exchange all its shares together are worth 90 million DKK. Which value matters most for a financial decision today?', ['The market value, because it shows what the equity is worth now', 'The book value, because an auditor has checked it', 'The average of the two values', 'Neither of them, only sales matter'], 'Book values show what was paid in the past. Market values show what investors pay today, based on the cash flows they expect.',
    [`Book values look back at what was once paid. Market values look forward.`, `Finance asks what something is worth today.`]],
  [1, 'You put money in the bank for 10 years at the same yearly rate. When do you end up with more?', ['With compound interest, because you also earn interest on earlier interest', 'With simple interest, because it is always paid on the full amount', 'Both give the same amount after 10 years', 'It cannot be said without knowing the amount'], 'Simple interest pays interest on the first amount only. Compound interest also pays interest on the interest you already earned, so the amount grows faster.',
    [`With simple interest you get the same amount of interest every year.`, `With compound interest the interest of year 1 itself earns interest in year 2. Is that more or less money?`]],
  [2, 'A perpetuity pays 100 DKK per year for ever. The interest rate rises from 4% to 5%. What happens to its value today?', ['It falls from 2,500 to 2,000 DKK', 'It rises from 2,000 to 2,500 DKK', 'It stays the same, because the payment is fixed', 'It cannot be valued, because it never ends'], 'Value of a perpetuity = payment / rate. 100 / 0.04 = 2,500 and 100 / 0.05 = 2,000.',
    [`The value of a perpetuity is the yearly payment divided by the interest rate.`, `Dividing by a bigger number gives a smaller result.`]],
  [2, 'You will receive 10,000 DKK. The interest rate is positive. Which statement is correct?', ['It is worth more if you get it today than if you get it in three years', 'It is worth the same whenever you get it', 'It is worth more if you get it in three years', 'Its value today does not depend on the interest rate'], 'Money you have today can be invested and grows. So a later payment is worth less today: PV = FV / (1 + r)^t.',
    [`What could you do with the money during the three years if you had it today?`, `Discounting makes an amount smaller the longer you have to wait for it.`]],
  [2, 'A loan is paid back with equal monthly payments. How does the split of each payment change over time?', ['The interest part gets smaller and the repayment part gets bigger', 'The interest part gets bigger and the repayment part gets smaller', 'Both parts are the same in every payment', 'The first payments contain no interest'], 'Interest is charged on what is still owed. The debt falls with every payment, so less and less of each payment is interest.',
    [`Interest is always calculated on the debt that is left.`, `The debt is largest at the start. When is the interest part largest then?`]],
  [3, 'What is special about a zero-coupon bond?', ['It pays no coupons, so it sells below its face value', 'It has no risk at all', 'It never has to be paid back', 'Its price is always equal to its face value'], 'The only payment is the face value at the end. The investor earns a return because the price today is lower than the face value.',
    [`"Zero coupon" means there are no yearly interest payments.`, `If you got nothing along the way and paid the full face value, you would earn nothing. So what must the price be?`]],
  [3, 'The interest rate on your account is 5% and prices rise by 2% per year. About how fast does your buying power grow?', ['About 3% per year', 'About 7% per year', 'About 10% per year', 'About 2.5% per year'], 'This is the Fisher effect: real rate = (1 + nominal) / (1 + inflation) − 1 = 1.05 / 1.02 − 1 = 2.94%.',
    [`Your money grows by 5%, but everything you want to buy becomes 2% more expensive.`, `Inflation takes away from the return. Rule out every option above 5%.`]],
  [6, 'Which weights should be used for equity and debt in the WACC?', ['Their market values today', 'Their book values from the balance sheet', 'Equal weights of 50% each', 'The values from the year the firm was founded'], 'The WACC is what it costs to raise money today. So the weights are what the equity and the debt are worth in the market today.',
    [`The WACC should describe the firm as investors see it today.`, `Balance sheet numbers show what was paid in the past. Rule out the options that look back.`]],
  [6, 'A firm has bonds that are traded in the market. What is the best estimate of its cost of new debt before tax?', ['The yield to maturity on its bonds today', 'The coupon rate on its bonds', 'The dividend yield on its shares', 'The risk-free rate'], 'The yield to maturity is the return lenders ask for today. The coupon rate only shows what lenders asked for when the bond was issued.',
    [`The cost of debt is the return lenders want today for lending to this firm.`, `The coupon rate was fixed in the past. Which number changes when the market changes?`]],
  [8, 'What is the main reason for a company to hedge with derivatives?', ['To reduce the risk from prices it cannot control', 'To raise its expected profit', 'To avoid paying corporate tax', 'To get a higher beta'], 'Hedging locks in or limits a price, an exchange rate or an interest rate. It makes results more stable. It does not make the firm earn more on average.',
    [`Hedging works like insurance.`, `Insurance does not make you richer on average. What does it give you?`]],
  [8, 'A farmer has sold wheat forward at a fixed price. At delivery the market price is higher than the forward price. What is true?', ['The farmer gets the forward price and misses the extra gain', 'The farmer gets the higher market price', 'The contract is cancelled', 'The farmer gets both prices'], 'A forward is a duty for both sides. The price is fixed, whatever the market does. The farmer was protected against a fall and gave up the gain from a rise.',
    [`A forward fixes the price for both sides. Nobody can walk away.`, `The farmer wanted safety. What did the farmer give up to get it?`]],
  [8, 'How is a futures contract different from a forward contract?', ['It is traded on an exchange, and gains and losses are settled every day', 'It gives a right but no duty', 'It can only be used for currencies', 'It has no delivery date'], 'Futures are standard contracts on an exchange. Each day the gain or loss is moved between the accounts of buyer and seller (marking to market). A forward is a private deal that is settled at the end.',
    [`Both contracts fix a price for a later date. The difference is in where they are traded and when money changes hands.`, `A contract that gives a right but no duty is an option. Rule that one out.`]],
  [8, 'Two companies agree on an interest-rate swap. What do they exchange?', ['Interest payments, for example fixed against floating', 'The amounts they have borrowed', 'Their shares', 'Their bank accounts'], 'In an interest-rate swap each side pays the other side\'s kind of interest. The loans themselves stay where they are.',
    [`The name says what is swapped.`, `The loan amounts are the same on both sides, so there is no point in exchanging them.`]],
  [8, 'A company owns a stock of oil. It wants a lowest selling price, but it still wants to gain if the price rises. What fits best?', ['Buy put options on oil', 'Sell the oil forward', 'Buy call options on oil', 'Sell put options on oil'], 'A put is a right to sell at a fixed price. It works as a floor under the selling price. If the price rises, the put is left unused and the oil is sold at the higher market price.',
    [`The company is a seller. Which option is a right to sell?`, `A forward would also fix the price, but in both directions. The company wants to keep the gain.`]],
  [9, 'Put–call parity is a fixed link between four things. Which four?', ['The share price, a call, a put and the present value of the exercise price', 'The share price, the dividend, the beta and the risk-free rate', 'A call, a put, the WACC and the tax rate', 'The share price, the coupon, the yield and the face value'], 'S + P = C + PV(E). A share plus a put pays the same at expiry as a call plus the exercise price saved at the risk-free rate.',
    [`The name gives you two of the four.`, `Beta, WACC and coupons have nothing to do with options. Rule those options out.`]],
  [9, 'A call option has an exercise price of 100 DKK. Just before it expires the share trades at 90 DKK. What is the option worth?', ['Almost nothing, because nobody wants to buy at 100 what costs 90 in the market', '10 DKK, the difference between the two prices', '90 DKK, the share price', '100 DKK, the exercise price'], 'The value at expiry is max(S − E, 0) = max(90 − 100, 0) = 0. The option is out of the money.',
    [`A call is a right to buy at the exercise price.`, `Would you use a right to buy at 100 if you can buy at 90 in the market?`]],
  [9, 'What is the most the buyer of a put option can lose?', ['The price paid for the option', 'The exercise price', 'The share price', 'There is no limit to the loss'], 'The buyer has a right, not a duty. In the worst case the option is left unused, and only the price paid for it (the premium) is lost.',
    [`The buyer of an option can always walk away.`, `If the buyer walks away, which money is gone?`]],
  [9, 'All else equal, what happens to the value of a put option when the share price rises?', ['It falls', 'It rises', 'It does not change', 'It becomes equal to the value of a call'], 'A put is a right to sell at a fixed price. That right is worth less when the share can be sold for more in the market.',
    [`A put is a right to sell at a fixed price.`, `If the market price goes up, is a fixed selling price more or less attractive?`]],
].forEach(([lec, q, opts, why, hints]) => { const x = [q, opts, why]; x.lec = lec; x.hints = hints; MC.push(x); });

// Questions in the style of the spring 2026 paper (own wording).
[
  [1, 'What is the best way to describe the difference between net income and the cash flow from assets?', ['Net income follows accounting rules and can include costs that are not paid in cash; cash flow from assets counts the money that really comes in and goes out', 'They are the same number as long as the firm pays no dividends', 'Cash flow from assets leaves out money spent on new machines and buildings', 'Net income is only used by banks, cash flow only by other firms'], 'Net income is built on accrual accounting: depreciation and sales on credit count even when no cash moves. Cash flow from assets = operating cash flow − net capital spending − change in net working capital. It is the cash left for lenders and owners.',
    [`Think of depreciation and of a sale where the customer pays later. Do they change net income? Do they move cash?`, `Rule out the options that call the two numbers the same, or that tie them to one kind of firm.`]],
  [2, 'You will receive one payment in 8 years. Which change, on its own, makes it worth MORE today?', ['A lower discount rate', 'A higher discount rate', 'Receiving the money 2 years later', 'Higher inflation that pushes up the discount rate'], 'PV = FV / (1 + r)^t. A smaller r or a smaller t makes the bottom of the fraction smaller and the value today bigger.',
    [`Write PV = FV / (1 + r)^t and look at what is on the bottom of the fraction.`, `What makes (1 + r)^t smaller: a lower r or a higher r?`]],
  [3, 'Look at the dividend growth model P0 = D1 / (R − g). Which statement is correct?', ['With the same R and g, a higher expected dividend next year gives a higher share value', 'A higher growth rate g gives a lower share value, all else the same', 'The model works best when g is larger than R', 'The model assumes that dividends stop after some years'], 'D1 is on the top of the fraction, so a larger D1 gives a larger value. A larger g makes R − g smaller and the value larger. The model needs g below R and assumes growth for ever.',
    [`Which numbers are on the top of the fraction and which on the bottom?`, `What happens to the fraction if g gets close to R, or bigger than R?`]],
  [7, 'A firm takes on more debt. Which statement best describes what this means for its shareholders?', ['Their shares become riskier, and up to a point the tax saving on interest can raise the value of the firm', 'Their required return falls, because debt is cheaper than equity', 'Once the firm has some debt, more borrowing no longer changes the risk of bankruptcy', 'Nothing changes for shareholders as long as the firm picks good projects'], 'More debt means interest must be paid before shareholders get anything, so their return swings more (M&M proposition II). Interest is tax-deductible, which adds value, but too much debt raises the risk of financial distress (trade-off theory).',
    [`Who is paid first, lenders or shareholders? What does that do to the risk of the shares?`, `Debt has one good side (tax) and one bad side. Which option mentions both?`]],
  [8, 'A shipping company hedges its fuel costs with derivatives. Hedging does not raise its expected profit. Why can it still be good for the shareholders?', ['Steadier cash flows make financial trouble less likely and let the firm keep investing in good projects', 'Hedging always raises the expected cash flows', 'Hedging removes every kind of risk, also risk from the whole market', 'It lets the managers bet on fuel prices without adding any risk'], 'A hedge works like insurance. It removes some swings in cash flow, so the firm is less likely to run short of money in a bad year and does not have to drop good investments.',
    [`Hedging works like insurance. What does insurance give you, if not more money on average?`, `Rule out the options that say "always" or "every kind of risk".`]],
  [9, 'A share trades at 112 DKK. A call option on it has an exercise price of 100 DKK and expires in six months. Which statement is correct?', ['The call is in the money, and its price today is normally above 12 DKK', 'The call is out of the money', 'The call is at the money', 'The call is in the money, and its price today is exactly 12 DKK'], 'Using a call today would pay 112 − 100 = 12, so it is in the money. Before expiry the price is usually higher than 12, because the share can still rise (time value).',
    [`A call pays share price minus exercise price. Is that positive here?`, `Before expiry, is there still a chance the share rises further? What is that chance worth?`]],
  [9, 'All else equal, what happens to the price of a call option when the time to expiry is longer?', ['It rises, because the share has more time to move up and the exercise price is paid later', 'It falls, because the share may fall in the meantime', 'It does not change, only the share price matters', 'It falls to zero, because nobody waits that long'], 'More time gives more chances for a big rise, and the holder can still walk away from a fall. The exercise price is also paid later, so its value today is lower.',
    [`The holder of a call can walk away. Does extra time help or hurt someone who can walk away?`, `The exercise price is paid at expiry. Is money paid later worth more or less today?`]],
  [2, 'Two friends save the same amount each year at the same return until they are 65. One starts at 30, the other at 40. Why does the early starter end up with much more than just ten extra payments?', ['The early payments earn interest on interest for many more years', 'The early starter gets a higher interest rate', 'Late payments are taxed harder', 'The difference is only the ten extra payments'], 'Compounding: early money earns a return, and that return earns a return too. Over many years this grows much faster than the payments themselves.',
    [`How many years does a krone paid in at 30 grow, compared with one paid in at 40?`, `The return of one year also earns a return the next year. What is that called?`]],
].forEach(([lec, q, opts, why, hints]) => { const x = [q, opts, why]; x.lec = lec; x.hints = hints; MC.push(x); });

// Five questions from five different lectures. Lectures that the calculation problems do not cover come first.
function mcProblem(r, points, covered = []) {
  const all = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]), lecs = [...all.filter((l) => !covered.includes(l)), ...all.filter((l) => covered.includes(l))].slice(0, 5);
  const qs = r.shuffle(lecs).map((lec) => {
    const [q, opts, why] = r.pick(MC.filter((x) => x.lec === lec)), src = MC.find((x) => x[0] === q);
    const order = r.shuffle([0, 1, 2, 3]);
    return { q, opts: order.map((i) => opts[i]), correct: order.indexOf(0), why, points: points / 5, lecture: lec, hints: src.hints.slice() };
  });
  return { title: 'Warm-up with multiple-choice questions', pool: 'mc', lectures: lecs.slice().sort(), mc: true, points, intro: '<p>For each question choose the best answer. No calculations are needed.</p>', questions: qs };
}

// ---------------------------------------------------------------- A: time value of money
function retirement(r) {
  const who = person(r), age = r.int(24, 36), ret = r.pick([60, 62, 65, 67]), N = r.pick([20, 25, 30]), W = r.step(90, 300, 10) * 1000;
  const r1 = r.pick([0.04, 0.05, 0.06, 0.07]), r2 = +(r1 + r.pick([-0.02, -0.01, 0.01, 0.02])).toFixed(2), S0 = r.step(20, 200, 10) * 1000, T = ret - age;
  const need = (k) => -F.pv(k, N, W), contrib = (k) => -F.pmt(k, T, -S0, need(k));
  const n1 = need(r1), c1 = contrib(r1), n2 = need(r2), c2 = contrib(r2), job = r.pick(['a nurse', 'an engineer', 'a teacher', 'a graphic designer', 'an accountant']);
  return {
    title: 'Planning for retirement', pool: 'retirement', lectures: [2],
    H: [
      [`You need a pot of money that pays out the same amount every year for ${N} years. Equal payments at equal distances are an <b>annuity</b>. You want what all those payments are worth on the day ${who} retires, so use the present value of an annuity: <code>=-PV(rate, number of payments, payment)</code>.`,
        `Rate = ${ps(r1)} · number of payments = ${N} · payment = ${n(W, 0)}. The savings of today and the age are not needed in this part.`, [0]],
      [`Now the pot from the first part is a target in the future. ${who} pays in the same amount every year to reach it. That is again an annuity, but this time you solve for the payment: <code>=-PMT(rate, number of payments, -value today, value in the future)</code>.`,
        `Rate = ${ps(r1)} · number of payments = ${ret} − ${age} = ${T} · value today = the ${n(S0, 0)} already saved (it grows by itself) · value in the future = the amount needed at ${ret} from the first part.`, [1]],
      [`Nothing new here. Do both earlier calculations again with the other return. Start with the amount needed at ${ret}, because the contribution depends on it.`,
        `Only the rate changes, to ${ps(r2)}. The ${N} withdrawals of ${n(W, 0)}, the ${T} contributions and the ${n(S0, 0)} saved today stay the same.`, [2, 3]],
      [`Think about the money that waits in the account. If it earns more while it waits, do you need to start with more or with less?`, `Compare one krone paid in at ${age} with one krone paid in ten years later. For how many years does each of them earn interest?`, `Use the words "interest on interest" (compounding) and say what it does over ${T} years.`],
    ],
    intro: `<p>${who} is ${age} years old, works as ${job} and wants to stop working at ${ret}. From then on ${who} would like to take out ${n(W, 0)} DKK at the end of every year for ${N} years. ${who} already has ${n(S0, 0)} DKK, which is invested today, and will add the same amount at the end of every year until retirement (${T} payments). The investments are expected to return ${ps(r1)} per year. Ignore taxes and inflation.</p>`,
    data: [['Age now', age], ['Retirement age', ret], ['Yearly withdrawal', W], ['Years of withdrawals', N], ['Savings today', S0], ['Expected return', ps(r1)], ['Alternative return', ps(r2)]],
    parts: [
      { w: 6, text: `How much must ${who} have in the account at age ${ret}?`, answers: [{ label: `Amount needed at ${ret}`, value: n1, kind: 'money', mistakes: [
        { value: W * N, msg: 'That is the plain sum of the withdrawals. The money left in the account keeps earning interest, so discount the withdrawals (PV of an annuity).' },
        { value: -F.pv(r1, N, W, 0, 1), msg: 'You treated the withdrawals as if they come at the start of each year (annuity due). They come at the end of each year, so use an ordinary annuity.' }] }] },
      { w: 7, text: `What yearly contribution is needed to get there, given the ${n(S0, 0)} DKK already invested?`, answers: [{ label: 'Yearly contribution', value: c1, kind: 'money', mistakes: [
        { value: -F.pmt(r1, T, 0, n1), msg: 'You ignored the savings already invested. They grow for ' + T + ' years and cover part of the target.' },
        { value: -F.pmt(r1, T, 0, n1 - S0), msg: 'The existing savings grow before retirement. Subtract their future value, not today\'s amount.' },
        { value: (n1 - S0 * Math.pow(1 + r1, T)) / T, msg: 'You divided the missing amount by the number of years. The contributions earn interest too, so use the annuity formula (PMT).' }] }] },
      { w: 7, text: `Suppose the expected return is ${ps(r2)} instead of ${ps(r1)}. What is (i) the amount needed at ${ret} and (ii) the yearly contribution?`, answers: [
        { label: `Amount needed at ${ret} with ${ps(r2)}`, value: n2, kind: 'money', mistakes: [] },
        { label: `Yearly contribution with ${ps(r2)}`, value: c2, kind: 'money', mistakes: [{ value: -F.pmt(r2, T, -S0, n1), msg: 'The amount needed at retirement also changes with the new return. Use the new target.' }] }] },
      explain(5, `Explain in your own words why both numbers move the way they do when the return changes, and why starting at ${age} instead of ten years later matters so much.`, [
        `A ${r2 > r1 ? 'higher' : 'lower'} return means the money left in the account during retirement earns ${r2 > r1 ? 'more' : 'less'}, so a ${r2 > r1 ? 'smaller' : 'larger'} pot is enough.`,
        `Before retirement both the existing savings and each contribution grow ${r2 > r1 ? 'faster' : 'more slowly'}, so the yearly contribution ${r2 > r1 ? 'falls' : 'rises'}.`,
        'Compounding means you earn interest on your interest. Early contributions do that for many years, so one krone saved early is worth several saved late.',
        'Waiting ten years means fewer payments and less time to grow. The money you did not invest also misses the return it would have earned (the opportunity cost).']),
    ],
    steps: [
      { t: `First find how much money must be in the account on the day you retire. That is the value today (PV) of ${N} withdrawals of ${n(W, 0)} at ${ps(r1)}`, x: `=-PV(${r1}, ${N}, ${W})`, v: n(n1) },
      { t: `The money already saved grows by itself to ${n(S0, 0)} × (1 + ${r1})^${T} = ${n(S0 * Math.pow(1 + r1, T))}. The yearly contributions only have to cover the rest of the target`, x: `=-PMT(${r1}, ${T}, -${S0}, ${n1.toFixed(2)})`, v: n(c1) },
      { t: `Now do the first step again with the new return of ${ps(r2)}. The amount needed at retirement changes`, x: `=-PV(${r2}, ${N}, ${W})`, v: n(n2) },
      { t: `Then find the yearly contribution again with ${ps(r2)} and the new target`, x: `=-PMT(${r2}, ${T}, -${S0}, ${n2.toFixed(2)})`, v: n(c2) },
    ],
  };
}

function loan(r) {
  const who = person(r), L = r.step(50, 600, 10) * 1000, q = r.step(0.03, 0.09, 0.005), nm = r.pick([12, 24, 36, 48, 60]), eff = r.chance(0.5), k = r.pick([6, 12, 18, 24].filter((x) => x < nm));
  const rm = eff ? Math.pow(1 + q, 1 / 12) - 1 : q / 12, rmWrong = eff ? q / 12 : Math.pow(1 + q, 1 / 12) - 1;
  const c = -F.pmt(rm, nm, L), total = c * nm - L, bal = -F.pv(rm, nm - k, c), what = r.pick(['a car', 'a boat', 'a kitchen renovation', 'solar panels for the house']);
  return {
    title: 'A loan with monthly payments', pool: 'loan', lectures: [2],
    H: [
      [`The payments are monthly, so you need an interest rate per month. Read the wording of the rate carefully. "Compounded monthly" means: divide the yearly rate by 12. "Effective annual rate" means: take the 12th root, (1 + rate)^(1/12) − 1.`,
        `The yearly rate is ${ps(q)}. Here it is ${eff ? 'an effective annual rate' : 'a rate that is compounded monthly'}. A year has 12 months.`, [0]],
      [`Equal monthly payments that pay back a loan are an <b>annuity</b>. The loan is the value today (PV). You solve for the payment: <code>=-PMT(rate, number of payments, loan)</code>.`,
        `Rate = the monthly rate from the first part · number of payments = ${nm} · value today = the loan of ${n(L, 0)}.`, [1]],
      [`No special formula is needed. Add up everything that is paid to the bank and take away what was borrowed. What is left is interest.`,
        `Number of payments = ${nm} · size of each payment = your answer from the part before · amount borrowed = ${n(L, 0)}.`, [2]],
      [`What you owe at any time is the value today of the payments that are still left. So this is the present value of an annuity again, only with fewer payments: <code>=-PV(rate, payments left, payment)</code>.`,
        `Payments left = ${nm} − ${k} = ${nm - k} · rate = the monthly rate · payment = the monthly payment you found.`, [3]],
      [`Ask how often interest is added in each of the two cases. What happens to interest that was added earlier in the year?`, `Try it with 12%: 1% is added every month. What does 100 DKK become after 12 months? Is that more than 112?`],
    ],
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
        { value: c * (nm - k), msg: 'That is the plain sum of the remaining payments. Part of each payment is interest, so discount them. The balance is their present value.' },
        { value: -F.pv(rm, k, c), msg: `Use the payments that remain (${nm - k}), not the ones already made.` }] }] },
      explain(4, 'Explain in your own words the difference between a rate "compounded monthly" and an "effective annual" rate, and which of the two makes a loan more expensive at the same stated percentage.', [
        'Compounded monthly: the stated rate is divided by 12 and charged every month, so interest is charged on interest during the year.',
        'The effective annual rate is what is really paid over a year: (1 + q/12)^12 − 1, which is higher than q.',
        'So at the same stated percentage, the "compounded monthly" loan is the more expensive one.',
        'To compare loans, always convert to effective annual rates.']),
    ],
    steps: [
      { t: eff ? `The rate is an effective annual rate (what you really pay over a year), so the monthly rate = (1 + ${q})^(1/12) − 1` : `"Compounded monthly" means the yearly rate is split into 12 equal parts, so the monthly rate = ${ps(q)} / 12`, v: p(rm, 4) },
      { t: 'The loan is paid back in equal monthly payments (an annuity). The loan amount is the present value, so solve for the payment', x: `=-PMT(${rm.toFixed(8)}, ${nm}, ${L})`, v: n(c) },
      { t: `Total interest is everything you pay minus what you borrowed = ${nm} × ${n(c)} − ${n(L, 0)}`, v: n(total) },
      { t: `What you still owe after ${k} payments is the value today (PV) of the ${nm - k} payments that remain`, x: `=-PV(${rm.toFixed(8)}, ${nm - k}, ${c.toFixed(2)})`, v: n(bal) },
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
    { label: `NPV of ${names[0]}`, value: va, kind: 'money', mistakes: [{ value: va / (1 + k), msg: 'You put the year-0 cost inside Excel\'s NPV function, so it was discounted one year too many. Write =NPV(r, year 1 to last) + year 0.' }, { value: vb, msg: 'That is the answer for the other project. Check which project the question asks for.' }] },
    { label: `NPV of ${names[1]}`, value: vb, kind: 'money', mistakes: [{ value: vb / (1 + k), msg: 'You put the year-0 cost inside Excel\'s NPV function, so it was discounted one year too many. Add it outside the function.' }, { value: va, msg: 'That is the answer for the other project. Check which project the question asks for.' }] }] });
  parts.push({ w: 6, text: 'Calculate the IRR of both projects.', answers: [
    { label: `IRR of ${names[0]}`, value: ia, kind: 'pct', mistakes: [{ value: ib, msg: 'That is the answer for the other project. Check which project the question asks for.' }] },
    { label: `IRR of ${names[1]}`, value: ib, kind: 'pct', mistakes: [{ value: ia, msg: 'That is the answer for the other project. Check which project the question asks for.' }] }] });
  parts.push({ w: 3, text: 'Only one of the projects can be carried out. Give the NPV of the project the firm should choose.', answers: [{ label: 'NPV of the chosen project', value: best, kind: 'money', mistakes: [{ value: Math.min(va, vb), msg: 'Choose the project with the higher NPV, even if the other has the higher IRR.' }] }] });
  if (doMirr) parts.push({ w: 4, text: `New information: project ${names[0]} would need an extra year ${T + 1} in which the site is cleaned up at a cost of ${n(clean, 0)}. Because the last cash flow is now negative, calculate the MIRR of the revised project with the discounting approach (move the negative cash flow to year 0 at the discount rate).`, answers: [{ label: `MIRR of revised ${names[0]}`, value: m.disc, kind: 'pct', mistakes: [{ value: F.irr(A2), msg: 'That is the ordinary IRR. First discount the negative final cash flow to year 0, add it to the initial cost, then take the IRR.' }, { value: ia, msg: 'Include the clean-up cost, discounted to year 0, in the initial outlay.' }] }] });
  parts.push(explain(5, '"IRR is the best way to rank projects because it is a percentage and does not depend on the size of the investment." Do you agree? Explain in your own words, and say what the risk is of using the firm\'s WACC as the discount rate for any project.', [
    'Disagree. NPV measures the value created in money, which is what the owners care about.',
    'IRR can rank projects wrongly when only one can be chosen and their size or timing differs. It also assumes that the cash flows are reinvested at the IRR itself.',
    `Here ${va > vb ? names[0] : names[1]} has the higher NPV${(va > vb) !== (ia > ib) ? ` although ${ia > ib ? names[0] : names[1]} has the higher IRR` : ' and also the higher IRR'}.`,
    'When the cash flows change sign more than once, there can be several IRRs or none.',
    'The WACC only fits projects with the same risk (and financing) as the firm as a whole. Using it for riskier projects makes them look too good, and safe projects look too bad.']));
  return {
    title: 'Choosing between two investments', pool: 'two-projects', lectures: capm ? [4, 5] : [4],
    H: [
      ...(capm ? [[`The firm has no debt, so the discount rate is the return its shareholders require. You know a beta, a risk-free rate and a market risk premium. That points to the <b>CAPM</b>: R = Rf + β × market risk premium.`,
        `Rf (risk-free rate) = ${ps(rf)} · β (beta) = ${s(beta, 2)} · market risk premium = ${ps(mrp)}. The premium already is Rm − Rf, so do not subtract Rf again.`, [0]]] : []),
      [`Each project is a cost today followed by cash flows in later years. The <b>NPV</b> is the value today of all later cash flows minus the cost. In Excel: <code>=NPV(rate, year 1 to last year) + year 0</code>.`,
        `Rate = ${capm ? 'the discount rate from the first part' : `the WACC of ${ps(k)}`} · year 0 = −${n(I, 0)} for both projects · the later cash flows are in the table, one column per project.`, [(capm ? 1 : 0), (capm ? 1 : 0) + 1]],
      [`The <b>IRR</b> is the discount rate that makes the NPV exactly zero. It cannot be solved by hand. Use <code>=IRR(year 0 to last year)</code> on the cash flows of each project.`,
        `Use the whole column of each project, with the negative year 0 first. You do not need the discount rate here.`, [(capm ? 1 : 0) + 2]],
      [`Only one project can be done (they are mutually exclusive). Then the rule is: take the project with the higher NPV, because NPV is value in money for the owners.`,
        `You already have both NPVs. The IRRs do not decide this.`, [(capm ? 1 : 0) + 3]],
      ...(doMirr ? [[`The cash flows now change sign twice (minus, plus, minus), so the normal IRR cannot be trusted. The <b>MIRR</b> fixes this. With the discounting approach you move the negative cash flow at the end back to year 0 and then take the IRR of the new cash flows.`,
        `Clean-up cost = ${n(clean, 0)} in year ${T + 1} · discount rate = ${p(k)} · the other cash flows of ${names[0]} stay as they are.`, [(capm ? 1 : 0) + 4]]] : []),
      [`Think of a small project with a very high IRR and a big project with a lower IRR. Which of them makes the owners richer?`, `The WACC fits the risk of the firm as a whole. What goes wrong if a project is much riskier, or much safer, than the firm?`],
    ],
    intro: `<p>${f} has two project ideas, ${names[0]} and ${names[1]}. Each costs ${n(I, 0)} DKK today and gives cash flows for ${T} years. Only one can be carried out. ${capm ? `The firm's shares have a beta of ${s(beta, 2)}, the risk-free rate is ${ps(rf)} and the market risk premium is ${ps(mrp)}.` : `The firm's weighted average cost of capital is ${ps(k)}.`}</p>${cfTable(names, [A, B])}`,
    data: [...(capm ? [['Beta', beta], ['Risk-free rate', ps(rf)], ['Market risk premium', ps(mrp)]] : [['WACC', ps(k)]]), ...cfData(names, [A, B]), ...(doMirr ? [['Clean-up cost, year ' + (T + 1), clean]] : [])],
    parts,
    steps: [
      ...(capm ? [{ t: `The firm has no debt, so its cost of capital is the return shareholders require (CAPM) = ${ps(rf)} + ${s(beta, 2)} × ${ps(mrp)}`, v: p(k) }] : []),
      { t: `Discount each cash flow back to today and subtract the cost. NPV of ${names[0]} = −${n(I, 0)} + ${A.slice(1).map((c, i) => `${n(c, 0)}/${s(1 + k, 4)}^${i + 1}`).join(' + ')}`, v: n(va) },
      { t: `Do the same for the other project. NPV of ${names[1]} = −${n(I, 0)} + ${B.slice(1).map((c, i) => `${n(c, 0)}/${s(1 + k, 4)}^${i + 1}`).join(' + ')}`, v: n(vb) },
      { t: `The IRR of each project is the discount rate that makes its NPV exactly zero. With the data pasted into the sheet, use the column of ${names[0]} (and C${(capm ? 3 : 1) + 2}:C${(capm ? 3 : 1) + 2 + T} for ${names[1]})`, x: `=IRR(B${(capm ? 3 : 1) + 2}:B${(capm ? 3 : 1) + 2 + T})`, v: `${p(ia)} and ${p(ib)}` },
      { t: `Choose ${va > vb ? names[0] : names[1]}. It has the higher NPV, so it adds the most value in money`, v: n(best) },
      ...(doMirr ? [{ t: `Revised ${names[0]}. Move the negative last cash flow back to today: ${n(-clean, 0)} / (1 + ${s(k, 4)})^${T + 1} = ${n(-clean / Math.pow(1 + k, T + 1))}; new year 0 = ${n(m.d[0])}; IRR of the adjusted cash flows`, v: p(m.disc) }] : []),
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
    title: 'Valuing a bond and a share', pool: 'bond-and-share', lectures: [3],
    H: [
      [`A bond pays the same coupon every year and its face value at the end. Its price is the value today of all these payments. In Excel: <code>=-PV(yield, years, coupon, face value)</code>.`,
        `Coupon in DKK = coupon rate × face value = ${ps(c)} × 1,000 · rate to discount with = the required yield of ${ps(y)} · years = ${T} · face value = 1,000. Do not mix up the coupon rate and the yield.`, [0]],
      [`It is the same bond and the same formula. Only the rate you discount with has changed.`,
        `New yield = ${ps(y2)}. The coupon, the years and the face value stay as before.`, [1]],
      [`The dividends grow by the same rate for ever. That is the <b>dividend growth model</b>: P = D1 / (R − g). D1 is the dividend one year from now.`,
        `${next ? `The ${n(Dg)} is next year's dividend, so it already is D1.` : `The ${n(Dg)} was just paid, so it is D0. You need D1 = D0 × (1 + g).`} · g (growth) = ${ps(g)} · R (required return) = ${ps(R)} · market price = ${n(mkt, 0)}.`, [2, 3]],
      [`The growth rate changes after some years, so one formula is not enough. This is <b>two-stage growth</b>. Value the first dividends one by one. Then use the growth model for the share price at the end of the fast years. Then discount everything back to today.`,
        `Fast growth = ${ps(g)} for the dividends of years 1 to ${k} · slow growth = ${ps(g2)} from year ${k + 1} · R = ${ps(R)} · D1 is the same as in the part before.`, [4, 5]],
      [`The coupons are fixed. What happens to the value today of fixed payments when you discount them at a different rate?`, `Which is hit harder by a change in the rate: money you get in 2 years or money you get in 20 years?`, `A share has no end date. Look at the bottom of P = D1 / (R − g) and ask what a small change in R or g does to it.`],
    ],
    intro: `<p>${f} wants to expand and is considering a new bond issue or a share issue.</p>
<p><b>Bond:</b> face value 1,000 DKK, annual coupon of ${ps(c)}, ${T} years to maturity. Investors require a yield to maturity of ${ps(y)} on similar bonds.</p>
<p><b>Share:</b> ${next ? `the dividend expected <b>next year</b> is ${n(Dg)} DKK` : `the company has <b>just paid</b> a dividend of ${n(Dg)} DKK`} per share. Dividends are expected to grow by ${ps(g)} per year for the foreseeable future, and shareholders require ${ps(R)} per year. The share trades at ${n(mkt, 0)} DKK.</p>`,
    data: [['Face value', 1000], ['Coupon rate', ps(c)], ['Years to maturity', T], ['Required yield', ps(y)], ['New yield', ps(y2)], [next ? 'Dividend next year' : 'Dividend just paid', Dg], ['Dividend growth', ps(g)], ['Required return on equity', ps(R)], ['Market price of share', mkt], ['Lower growth later', ps(g2)]],
    parts: [
      { w: 6, text: 'Calculate the price of the bond today. Is it trading at a discount, at par or at a premium?', answers: [{ label: 'Bond price', value: P1, kind: 'money', mistakes: [
        { value: bond(y, c, T), msg: 'You swapped the coupon rate and the yield. The coupon rate decides the yearly payment. The yield is the rate you discount with.' },
        { value: -F.pv(y, T, c * 1000, 0), msg: 'You valued only the coupons. The bond also pays back its face value at the end, so add the present value of that.' }] }] },
      { w: 5, text: `Market yields change so that investors now require ${ps(y2)}. Calculate the new price of the bond.`, answers: [{ label: `Bond price at ${ps(y2)}`, value: P2, kind: 'money', mistakes: [{ value: bond(y2, y2, T), msg: 'The coupon stays the same when the yield changes. Only the discount rate changes.' }] }] },
      { w: 6, text: `Use the dividend growth model to value one share, and compare with the market price of ${n(mkt, 0)} DKK: give your value minus the market price (positive means the share looks undervalued).`, answers: [
        { label: 'Value of one share', value: V, kind: 'money', mistakes: [next
          ? { value: Dg * (1 + g) / (R - g), msg: 'The dividend given is already next year\'s (D1). Do not grow it again.' }
          : { value: Dg / (R - g), msg: '"Just paid" is D0. The formula needs next year\'s dividend: D0 × (1 + g).' }] },
        { label: 'Value minus market price', value: V - mkt, kind: 'money', mistakes: [{ value: mkt - V, msg: 'You took the market price minus your value. The question asks for your value minus the market price.' }] }] },
      { w: 5, text: `You think the growth forecast is too optimistic. In your view dividends grow by ${ps(g)} only for the first ${k} years after the next dividend, and by ${ps(g2)} per year after that. More precisely: the dividends of years 1 to ${k} are D<sub>1</sub>${k === 2 ? ' and D<sub>1</sub>(1 + g)' : ', D<sub>1</sub>(1 + g) and D<sub>1</sub>(1 + g)²'}, and from year ${k + 1} they grow by ${ps(g2)}. What is the share worth?`, answers: [{ label: 'Share value with two growth stages', value: V2, kind: 'money', mistakes: [
        { value: D1 / (R - g2), msg: 'That uses the low growth from the start. The first dividends still grow at the higher rate; value them one by one and add the discounted terminal price.' },
        { value: sum(divs.map((d, i) => d / Math.pow(1 + R, i + 1))) + Pk, msg: `The terminal price is a year-${k} value. Discount it ${k} years.` }] }] },
      explain(3, 'Explain in your own words why the bond price moved in that direction when the yield changed, and whether the size of the change depends on the bond\'s maturity. How do growth and required return affect a share\'s value compared with a bond\'s?', [
        `The bond's payments are fixed. At a ${y2 > y ? 'higher' : 'lower'} required yield their present value is ${y2 > y ? 'lower' : 'higher'}, so the price ${y2 > y ? 'falls' : 'rises'}.`,
        'The longer the bond runs, the further away the payments are and the stronger the effect. So long bonds carry more interest-rate risk.',
        'A share has no end date and its dividends can grow, so its value depends on R − g. Small changes in the expected growth or the required return move the price a lot.',
        `The bond sells ${P1 < 1000 ? 'at a discount (yield above coupon)' : 'at a premium (yield below coupon)'}. The share looks ${V > mkt ? 'undervalued' : 'overvalued'} under the model.`]),
    ],
    steps: [
      { t: `The bond price is the value today of all its payments: a coupon of ${n(c * 1000)} for ${T} years plus 1,000 at the end, discounted at the yield of ${ps(y)}`, x: `=-PV(${y}, ${T}, ${c * 1000}, 1000)`, v: `${n(P1)} (${P1 < 1000 ? 'discount' : 'premium'})` },
      { t: `Same payments, but now discounted at the new yield of ${ps(y2)}`, x: `=-PV(${y2}, ${T}, ${c * 1000}, 1000)`, v: n(P2) },
      { t: `Share: first find next year's dividend, D1 = ${next ? n(Dg) : `${n(Dg)} × (1 + ${g}) = ${n(D1, 4)}`}; value = D1 / (R − g) = ${n(D1, 4)} / (${R} − ${g})`, v: n(V) },
      { t: `Your value minus the market price = ${n(V)} − ${n(mkt, 0)}`, v: `${n(V - mkt)} (${V > mkt ? 'undervalued' : 'overvalued'})` },
      { t: `Two stages. First list the dividends in the fast-growth years: ${divs.map((d, i) => `D${i + 1} = ${n(d, 4)}`).join(', ')}; D${k + 1} = ${n(divs[k - 1] * (1 + g2), 4)}; P${k} = D${k + 1} / (${R} − ${g2}) = ${n(Pk)}` },
      { t: `Discount each dividend and the year-${k} price back to today. Value = ${divs.map((d, i) => `${n(d, 4)}/${s(1 + R, 4)}^${i + 1}`).join(' + ')} + ${n(Pk)}/${s(1 + R, 4)}^${k}`, v: n(V2) },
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
    title: 'Risk, required return and a portfolio', pool: 'capm-portfolio', lectures: [5],
    H: [
      [`You have betas, a risk-free rate and the return on the market. The return a share should give for its risk comes from the <b>CAPM</b>: R = Rf + β × (Rm − Rf).`,
        `Rf = ${pc(rf)} · Rm = ${pc(rm)} (this is the whole market return, so the premium is Rm − Rf) · β = ${ba} for ${fa} and ${bb} for ${fb}. The forecast returns are not used in this part.`, [1, 2]],
      [`Compare what you expect the share to give (your forecast) with what it should give for its risk (the CAPM return). If the forecast is higher, the share is cheap (undervalued).`,
        `Forecasts: ${pc(ea)} for ${fa} and ${pc(eb)} for ${fb} · required returns: your answers from the first part.`, `<ol><li>For each share: forecast return − required return from the first part</li></ol>`],
      [`The market risk premium is the extra return of the whole market above the risk-free rate.`, `Rm (market return) = ${pc(rm)} · Rf (risk-free rate) = ${pc(rf)}.`, [0]],
      [`This is the same CAPM formula as in the first part, with another beta.`, `β = ${bc} · Rf = ${pc(rf)} · market risk premium = your answer from the part before.`, [3]],
      [`A portfolio is a mix. Its beta is the weighted average of the betas. Its expected return is the weighted average of the returns. The weights are the parts of your money in each share.`,
        `Weight of ${fa} = ${wa} · weight of ${fb} = ${+(1 - wa).toFixed(2)} · betas = ${ba} and ${bb} · returns to use = your own forecasts, ${pc(ea)} and ${pc(eb)} (not the CAPM returns).`, [4, 5]],
      [`What are investors paid for when they leave the safe investment and hold the whole market instead?`, `The market has a beta of 1. Compare your portfolio beta with that.`, `Two shares are not many. Which kind of risk is still left in such a small portfolio?`],
    ],
    intro: `<p>You are an analyst and follow two shares. Your own forecasts for next year and the betas are:</p>${table(['Share', 'Forecast return', 'Beta'], [[fa, pc(ea), ba], [fb, pc(eb), bb]])}<p>The risk-free rate is ${pc(rf)} per year and the expected return on the market portfolio is ${pc(rm)} per year.</p>`,
    data: [['Share', 'Forecast return', 'Beta'], [fa, pc(ea), ba], [fb, pc(eb), bb], ['Risk-free rate', pc(rf)], ['Market return', pc(rm)], ['Beta of a third share', bc], ['Weight of first share', wa]],
    parts: [
      { w: 6, text: 'Calculate the return the CAPM requires for each share.', answers: [
        { label: `Required return, ${fa}`, value: reqA, kind: 'pct', mistakes: [{ value: rf + ba * rm, msg: 'You multiplied beta by the whole market return. Beta multiplies only the market risk premium (the market return minus the risk-free rate, Rm − Rf).' }] },
        { label: `Required return, ${fb}`, value: reqB, kind: 'pct', mistakes: [{ value: rf + bb * rm, msg: 'You multiplied beta by the whole market return. Beta multiplies only the market risk premium (Rm − Rf).' }] }] },
      { w: 4, text: 'Do the shares look overvalued or undervalued? For each, give your forecast minus the required return (positive means undervalued).', answers: [
        { label: `Forecast − required, ${fa}`, value: ea - reqA, kind: 'pct', mistakes: [{ value: reqA - ea, msg: 'You took required minus forecast. The question asks for forecast minus required.' }] },
        { label: `Forecast − required, ${fb}`, value: eb - reqB, kind: 'pct', mistakes: [{ value: reqB - eb, msg: 'You took required minus forecast. The question asks for forecast minus required.' }] }] },
      { w: 3, text: 'What is the market risk premium?', answers: [{ label: 'Market risk premium', value: rm - rf, kind: 'pct', mistakes: [{ value: rm, msg: 'That is the market return. The premium is the part above the risk-free rate.' }] }] },
      { w: 3, text: `A third share has a beta of ${bc}. What return does the CAPM require for it?`, answers: [{ label: 'Required return, third share', value: rf + bc * (rm - rf), kind: 'pct', mistakes: [{ value: rf + bc * rm, msg: 'You multiplied beta by the whole market return. Beta multiplies only the market risk premium (Rm − Rf).' }] }] },
      { w: 5, text: `You put ${pc(wa)} of your money in ${fa} and ${pc(1 - wa)} in ${fb}. Calculate the portfolio beta and the portfolio's expected return based on your forecasts.`, answers: [
        { label: 'Portfolio beta', value: bp, kind: 'num', mistakes: [{ value: (ba + bb) / 2, msg: 'You took a plain average of the two betas. Weight each beta by the part of your money that is in that share.' }, { value: (1 - wa) * ba + wa * bb, msg: 'You swapped the weights. Check which share gets which part of the money.' }] },
        { label: 'Expected portfolio return', value: ep, kind: 'pct', mistakes: [{ value: rf + bp * (rm - rf), msg: 'That is the return the CAPM requires for the portfolio. The question asks for the expected return from your forecasts: the weighted average of the two forecast returns.' }, { value: (ea + eb) / 2, msg: 'Weight the returns by the share of money in each.' }] }] },
      explain(4, 'Explain in your own words what the market risk premium means, and compare the risk and expected return of your portfolio with those of the market.', [
        'The market risk premium is the extra return investors require for holding the whole market instead of a risk-free investment. It is the reward for one unit of beta.',
        `The portfolio beta is ${s(bp, 2)}, ${bp > 1 ? 'above' : 'below'} the market's beta of 1, so the portfolio carries ${bp > 1 ? 'more' : 'less'} systematic risk than the market.`,
        `Its CAPM return would be ${p(rf + bp * (rm - rf))}, against a forecast of ${p(ep)} and a market return of ${pc(rm)}.`,
        'Only market-wide risk (systematic risk, measured by beta) is rewarded. Risk that belongs to one firm can be spread away by holding many shares, and a two-share portfolio still has plenty of it.']),
    ],
    steps: [
      { t: `The market risk premium is the extra return of the market above the risk-free rate = ${pc(rm)} − ${pc(rf)}`, v: p(rm - rf) },
      { t: `Required return of ${fa} (CAPM) = ${pc(rf)} + ${ba} × ${pc(rm - rf)}`, v: `${p(reqA)}; forecast ${pc(ea)}, so it looks ${ea > reqA ? 'undervalued' : 'overvalued'} (${p(ea - reqA)})` },
      { t: `Required return of ${fb} (CAPM) = ${pc(rf)} + ${bb} × ${pc(rm - rf)}`, v: `${p(reqB)}; forecast ${pc(eb)}, so it looks ${eb > reqB ? 'undervalued' : 'overvalued'} (${p(eb - reqB)})` },
      { t: `Third share, same CAPM formula: ${pc(rf)} + ${bc} × ${pc(rm - rf)}`, v: p(rf + bc * (rm - rf)) },
      { t: `The portfolio beta is the weighted average of the two betas = ${wa} × ${ba} + ${+(1 - wa).toFixed(2)} × ${bb}`, v: s(bp, 4) },
      { t: `The expected portfolio return is the weighted average of the two forecasts = ${wa} × ${pc(ea)} + ${+(1 - wa).toFixed(2)} × ${pc(eb)}`, v: p(ep) },
    ],
  };
}

// ---------------------------------------------------------------- E: capital structure
function mmTax(r) {
  const f = firm(r), ebit = r.step(10, 90, 5), t = r.pick(TAX), ru = r.step(0.08, 0.16, 0.01), rd = +(ru - r.step(0.03, 0.06, 0.01)).toFixed(2);
  const vu = ebit * (1 - t) / ru, D = Math.max(10, Math.round(vu * r.step(0.2, 0.5, 0.05) / 10) * 10), vl = vu + t * D, E = vl - D, re = ru + (ru - rd) * (D / E) * (1 - t), wacc = E / vl * re + D / vl * rd * (1 - t);
  return {
    title: 'Borrowing for the first time', pool: 'mm-tax', lectures: [7],
    H: [
      [`The firm has no debt and earns the same profit every year for ever. A cash flow that is the same for ever is a <b>perpetuity</b>: value = yearly cash flow / required return. The cash flow to the owners is the profit after tax.`,
        `EBIT (profit before interest and tax) = ${n(ebit, 0)} · t (tax rate) = ${ps(t)} · Ru (required return with no debt) = ${ps(ru)}. With no debt there is no interest, so net income = EBIT × (1 − t).`, [0, 1]],
      [`This is Modigliani–Miller with taxes. Debt adds value because interest lowers the tax bill: VL = Vu + t × D. The extra part, t × D, is the tax shield.`,
        `Vu = your value from the first part · t = ${ps(t)} · D (new debt) = ${n(D, 0)}. The interest rate on the debt is not needed for the value.`, [2, 3]],
      [`Three small steps. Equity is the firm value minus the debt. The cost of equity comes from M&amp;M proposition II with taxes: Re = Ru + (Ru − Rd) × D/E × (1 − t). The WACC weights the two costs by E/V and D/V, and the cost of debt is taken after tax.`,
        `VL = your value from the part before · D = ${n(D, 0)} · Ru = ${ps(ru)} · Rd (cost of debt) = ${ps(rd)} · t = ${ps(t)}. In D/E, use the new equity value.`, [4, 5, 6]],
      [`Who is paid first, the lenders or the shareholders? What does that do to the risk of what is left for the shareholders?`, `What can happen to a firm with very large interest payments in a bad year? The model leaves that out.`, `Is there a point where one more krone of debt costs more than the tax it saves?`],
    ],
    intro: `<p>${f} has never had interest-bearing debt. The board wants to know what borrowing would do to the value of the company and to the return shareholders require. Assume that the Modigliani–Miller propositions with corporate taxes hold.</p>
<ul><li>Expected EBIT: ${n(ebit, 0)} million DKK per year, for ever.</li><li>Corporate tax rate: ${ps(t)}.</li><li>Required return on equity today, with no debt: ${ps(ru)}.</li><li>Plan: issue ${n(D, 0)} million DKK of perpetual debt at ${ps(rd)} before tax and use the money to buy back shares.</li></ul><p>Give values in million DKK.</p>`,
    data: [['EBIT (m)', ebit], ['Tax rate', ps(t)], ['Required return, no debt', ps(ru)], ['New debt (m)', D], ['Cost of debt', ps(rd)]],
    parts: [
      { w: 7, text: 'Calculate the value of the company today (unlevered) and its yearly net income.', answers: [
        { label: 'Value with no debt, Vu', value: vu, kind: 'money', mistakes: [{ value: ebit / ru, msg: 'You used the profit before tax. The owners only get what is left after tax, so Vu = EBIT × (1 − t) / Ru.' }] },
        { label: 'Net income today', value: ebit * (1 - t), kind: 'money', mistakes: [{ value: ebit * t, msg: 'That is the tax the firm pays. Net income is what is left after tax: EBIT × (1 − t).' }] }] },
      { w: 8, text: 'After the debt issue: calculate the value of the levered company and the value of the tax shield.', answers: [
        { label: 'Value with debt, VL', value: vl, kind: 'money', mistakes: [{ value: vu + D, msg: 'You added the whole debt. The firm only gains the tax shield (the tax saved because interest is deductible), which is t × D.' }, { value: vu, msg: 'With corporate taxes debt adds value: + t × D.' }] },
        { label: 'Value of the tax shield', value: t * D, kind: 'money', mistakes: [{ value: t * rd * D, msg: 'That is the tax saved in one year. The saving comes every year forever, and its value today is t × D.' }] }] },
      { w: 9, text: 'Calculate the value of the equity after the buy-back, the new cost of equity and the new WACC.', answers: [
        { label: 'Equity value', value: E, kind: 'money', mistakes: [{ value: vu - D, msg: 'You started from the value with no debt. Shareholders also get the tax shield, so equity = VL − D.' }] },
        { label: 'New cost of equity', value: re, kind: 'pct', mistakes: [
          { value: ru + (ru - rd) * (D / E), msg: 'You left out the tax factor. With taxes the formula is Re = Ru + (Ru − Rd) × D/E × (1 − t).' },
          { value: ru + (ru - rd) * (D / vl) * (1 - t), msg: 'You divided debt by the whole firm value (D/V). The formula uses debt divided by equity (D/E).' },
          { value: ru + (ru - rd) * (D / (vu - D)) * (1 - t), msg: 'You used the wrong equity value. In D/E, use the new equity value, which is VL − D.' }] },
        { label: 'New WACC', value: wacc, kind: 'pct', mistakes: [{ value: E / vl * re + D / vl * rd, msg: 'You forgot the tax saving on interest. Multiply the cost of debt by (1 − t).' }, { value: ru, msg: 'That is the cost of capital with no debt. With taxes the WACC falls when debt is added, so calculate it again.' }] }] },
      explain(5, 'The CEO concludes: "The tax shield makes the company more valuable, so we should keep adding debt." Discuss this in your own words. Why does the cost of equity rise, and which real-world factors does the model leave out?', [
        'Lenders are paid first, so what is left for shareholders goes up and down more. That is more financial risk, so shareholders require a higher return.',
        'In the model the cheap after-tax debt more than makes up for this, so the WACC falls and the value rises by t × D.',
        'Left out: the costs of financial distress (trouble paying the debt) and bankruptcy. These grow with debt.',
        'Also left out: conflicts between owners, managers and lenders (agency costs), less room to act later, and personal taxes. The tax shield is also worth nothing if there are no profits to tax.',
        'Trade-off theory: there is a best debt level. It is where the tax saved by a little more debt equals the extra distress cost it brings.']),
    ],
    steps: [
      { t: `Value with no debt: the after-tax profit comes every year forever, so divide it by Ru. Vu = ${n(ebit, 0)} × (1 − ${t}) / ${ru}`, v: n(vu) },
      { t: `With no debt there is no interest, so net income = ${n(ebit, 0)} × (1 − ${t})`, v: n(ebit * (1 - t)) },
      { t: `Interest lowers the tax bill. The value of that saving (the tax shield) = t × D = ${t} × ${n(D, 0)}`, v: n(t * D) },
      { t: `Value with debt is the value with no debt plus the tax shield. VL = Vu + t × D = ${n(vu)} + ${t} × ${n(D, 0)}`, v: n(vl) },
      { t: `Equity is what is left for shareholders after the debt. E = VL − D = ${n(vl)} − ${n(D, 0)}`, v: n(E) },
      { t: `Debt makes the shares riskier, so shareholders ask for more. Re = ${ps(ru)} + (${ps(ru)} − ${ps(rd)}) × (${n(D, 0)}/${n(E)}) × (1 − ${t})`, v: p(re) },
      { t: `The WACC is the average cost of equity and after-tax debt, weighted by their share of the firm. WACC = ${s(E / vl, 4)} × ${p(re)} + ${s(D / vl, 4)} × ${ps(rd)} × (1 − ${t})`, v: p(wacc) },
    ],
  };
}

function mmSwap(r) {
  const f = firm(r), V = r.step(60, 600, 20), ru = r.step(0.08, 0.15, 0.01), D = Math.round(V * r.step(0.2, 0.6, 0.1) / 10) * 10, rd = +(ru - r.step(0.03, 0.06, 0.01)).toFixed(2), t = r.pick(TAX);
  const re0 = ru + (ru - rd) * D / (V - D), vl = V + t * D, E = vl - D, re1 = ru + (ru - rd) * (D / E) * (1 - t);
  return {
    title: 'A share buy-back financed with debt', pool: 'mm-swap', lectures: [7],
    H: [
      [`This is Modigliani–Miller <b>without taxes</b>. The value of the firm does not change when equity is replaced by debt. Only the split changes. The cost of equity rises: Re = Ru + (Ru − Rd) × D/E.`,
        `V (firm value) = ${n(V, 0)} · D (new debt) = ${n(D, 0)} · Ru (cost of equity with no debt) = ${ps(ru)} · Rd (cost of debt) = ${ps(rd)}. Equity after the buy-back = V − D.`, [0, 1]],
      [`This is Modigliani–Miller <b>with taxes</b>. Now debt adds the tax shield: VL = Vu + t × D. Then E = VL − D and Re = Ru + (Ru − Rd) × D/E × (1 − t).`,
        `Vu (value with no debt) = ${n(V, 0)} · t = ${ps(t)} · D = ${n(D, 0)} · Ru = ${ps(ru)} · Rd = ${ps(rd)}. In D/E, use the new equity value.`, [2, 3, 4]],
      [`Put the two firm values next to each other. What is the only thing that is different between the two worlds?`, `In which of the two cases does the average cost of capital (WACC) change?`],
    ],
    intro: `<p>${f} operates in a perfect capital market as described by Modigliani and Miller. The company has no debt, its cost of equity is ${ps(ru)} per year and its total value is ${n(V, 0)} million DKK. It considers issuing ${n(D, 0)} million DKK of debt at ${ps(rd)} per year and using the money to buy back shares. Give values in million DKK.</p>`,
    data: [['Firm value, all equity (m)', V], ['Cost of equity today', ps(ru)], ['New debt (m)', D], ['Cost of debt', ps(rd)], ['Tax rate in the second case', ps(t)]],
    parts: [
      { w: 8, text: 'Assume a world with <b>no taxes</b>. After the buy-back, what is the value of the company, the value of the equity and the cost of equity?', answers: [
        { label: 'Firm value, no taxes', value: V, kind: 'money', mistakes: [{ value: V + D, msg: 'The borrowed money is paid out to shareholders. Without taxes the firm value does not change.' }] },
        { label: 'Equity value, no taxes', value: V - D, kind: 'money', mistakes: [] },
        { label: 'Cost of equity, no taxes', value: re0, kind: 'pct', mistakes: [{ value: ru, msg: 'That is the return with no debt. Debt makes the shares riskier, so Re = Ru + (Ru − Rd) × D/E.' }, { value: ru + (ru - rd) * D / V, msg: 'Use D/E (debt over the new equity), not D/V.' }] }] },
      { w: 10, text: `Now assume a corporate tax rate of <b>${ps(t)}</b>. After the buy-back, what is the value of the company, the value of the equity and the cost of equity?`, answers: [
        { label: 'Firm value with taxes', value: vl, kind: 'money', mistakes: [{ value: V, msg: 'That is the value with no taxes. With taxes, add the tax shield (the value of the tax saved on interest), t × D.' }, { value: V + D, msg: 'You added the whole debt. Add only the tax shield, t × D.' }] },
        { label: 'Equity value with taxes', value: E, kind: 'money', mistakes: [{ value: V - D, msg: 'You used the firm value without the tax shield. Equity = VL − D, and VL includes the tax shield.' }] },
        { label: 'Cost of equity with taxes', value: re1, kind: 'pct', mistakes: [{ value: ru + (ru - rd) * (D / E), msg: 'You left out the tax factor. With taxes, multiply the last part by (1 − t).' }, { value: re0, msg: 'That is the no-tax answer. Use the new equity value and the (1 − t) factor.' }] }] },
      explain(7, 'Compare the two cases and explain in your own words what this exercise teaches about capital structure.', [
        'Without taxes the value of the firm is unchanged: financing only decides how the cash flows are split between lenders and shareholders (proposition I).',
        'The cost of equity rises with more debt in both cases, because shareholders take more financial risk (proposition II). Without taxes the WACC stays the same.',
        `With taxes the firm is worth ${n(t * D)} million more. That is the value today of the tax saved on interest (the tax shield), t × D. The WACC falls.`,
        'So in the model debt only matters because of taxes. In reality distress costs limit how much debt is sensible.']),
    ],
    steps: [
      { t: `No taxes: the firm value stays at V = ${n(V, 0)}, because only the split between lenders and shareholders changes. E = ${n(V, 0)} − ${n(D, 0)}`, v: n(V - D) },
      { t: `No taxes: shareholders now carry more risk, so Re = ${ps(ru)} + (${ps(ru)} − ${ps(rd)}) × ${n(D, 0)}/${n(V - D, 0)}`, v: p(re0) },
      { t: `Taxes: add the tax shield (t × D) to the value. VL = ${n(V, 0)} + ${t} × ${n(D, 0)}`, v: n(vl) },
      { t: `Taxes: equity is the firm value minus the debt. E = ${n(vl)} − ${n(D, 0)}`, v: n(E) },
      { t: `Taxes: same formula as before, but with the (1 − t) factor. Re = ${ps(ru)} + (${ps(ru)} − ${ps(rd)}) × (${n(D, 0)}/${n(E)}) × (1 − ${t})`, v: p(re1) },
    ],
  };
}

function betaWacc(r) {
  const f = firm(r), be = r.step(0.9, 2, 0.1), de = r.pick([0.2, 0.25, 0.4, 0.5]), de2 = r.pick([0.75, 1, 1.25]), t = r.pick(TAX), rf = r.step(0.01, 0.04, 0.005), mrp = r.step(0.04, 0.07, 0.005), rd = +(rf + r.step(0.01, 0.03, 0.005)).toFixed(4);
  const fcf = r.step(2, 40, 1), bu = be / (1 + (1 - t) * de), b2 = bu * (1 + (1 - t) * de2), re = rf + b2 * mrp, wacc = re / (1 + de2) + rd * (1 - t) * de2 / (1 + de2), V = fcf / wacc;
  return {
    title: 'A new target capital structure', pool: 'beta-wacc', lectures: [7, 6],
    H: [
      [`A beta measured on the shares also contains the effect of the firm's debt. To take the debt effect out (to "unlever" the beta): βu = βe / (1 + (1 − t) × D/E).`,
        `βe (measured beta) = ${be} · D/E = ${de} (the old ratio, from when the beta was measured) · t = ${ps(t)}.`, [0]],
      [`Now put the new debt level into the beta (to "relever" it): βe = βu × (1 + (1 − t) × D/E). Then use the CAPM for the cost of equity: Re = Rf + β × market risk premium.`,
        `βu = your answer from the first part · new D/E = ${de2} · t = ${ps(t)} · Rf = ${ps(rf)} · market risk premium = ${ps(mrp)} (it already is Rm − Rf).`, [1, 2]],
      [`The WACC is the weighted average of the cost of equity and the after-tax cost of debt. A cash flow that comes for ever is a perpetuity, so value = cash flow / WACC.`,
        `D/E = ${de2} gives the weights D/V = ${de2}/(1 + ${de2}) and E/V = 1/(1 + ${de2}) · Re = your answer from before · Rd = ${ps(rd)} · t = ${ps(t)} · cash flow = ${n(fcf, 0)}.`, [3, 4]],
      [`A measured share beta contains two kinds of risk. One comes from the business itself. Where does the other come from?`, `More debt makes the shares riskier, but debt is cheap and its interest is tax-deductible. Which effect wins for the WACC in this model?`],
    ],
    intro: `<p>The shares of ${f} have a beta of ${be}. That beta was measured while the company had a debt–equity ratio of ${de}. The management now wants a debt–equity ratio of ${de2}. The corporate tax rate is ${ps(t)}, the risk-free rate is ${ps(rf)}, the market risk premium is ${ps(mrp)} and the company can borrow at ${ps(rd)}. The company expects an after-tax free cash flow (EBIT after tax) of ${n(fcf, 0)} billion DKK per year, for ever.</p>`,
    data: [['Equity beta', be], ['Old debt-equity ratio', de], ['Target debt-equity ratio', de2], ['Tax rate', ps(t)], ['Risk-free rate', ps(rf)], ['Market risk premium', ps(mrp)], ['Borrowing rate', ps(rd)], ['After-tax cash flow (bn)', fcf]],
    parts: [
      { w: 6, text: 'Calculate the unlevered (asset) beta of the company.', answers: [{ label: 'Unlevered beta', value: bu, kind: 'num', mistakes: [{ value: be / (1 + de), msg: 'Include the tax factor: βu = βe / (1 + (1 − t) × D/E).' }, { value: be / (1 + (1 - t) * de2), msg: 'Unlever with the old debt–equity ratio, the one the beta was measured at.' }] }] },
      { w: 7, text: 'Calculate the equity beta and the cost of equity at the target capital structure.', answers: [
        { label: 'Equity beta at the target', value: b2, kind: 'num', mistakes: [{ value: be * (1 + (1 - t) * de2), msg: 'You started from the old equity beta. Start from the unlevered beta (the beta with no debt) and add the new debt level to it.' }] },
        { label: 'Cost of equity at the target', value: re, kind: 'pct', mistakes: [{ value: rf + be * mrp, msg: 'You used the old beta. In the CAPM, use the new beta, the one adjusted for the new debt level.' }, { value: rf + b2 * (mrp - rf), msg: 'The market risk premium is already Rm − Rf.' }] }] },
      { w: 7, text: 'Calculate the WACC at the target capital structure and the value of the company (in billion DKK).', answers: [
        { label: 'WACC', value: wacc, kind: 'pct', mistakes: [{ value: re / (1 + de2) + rd * de2 / (1 + de2), msg: 'You forgot the tax saving on interest. Multiply the cost of debt by (1 − t).' }, { value: re * (1 - de2) + rd * (1 - t) * de2, msg: 'D/E is not the debt weight. D/V = x/(1 + x), E/V = 1/(1 + x).' }] },
        { label: 'Value of the company (bn)', value: V, kind: 'money', mistakes: [{ value: fcf / re, msg: 'You discounted with the cost of equity. The cash flow belongs to both lenders and shareholders, so use the WACC.' }] }] },
      explain(5, 'Explain in your own words why the beta has to be unlevered and relevered, and what happens to the cost of equity and the WACC when the company takes on more debt.', [
        'A measured equity beta contains two things: the risk of the business itself and the extra risk from the debt the firm had at that time.',
        'To change the debt level you first take out the old debt risk (unlever). Then you add the risk of the new debt level (relever).',
        'More debt gives a higher equity beta, so the cost of equity rises.',
        'The WACC still falls with taxes, because more weight is put on cheap, tax-deductible debt (until distress costs become important).']),
    ],
    steps: [
      { t: `Take the effect of the old debt out of the beta (unlever). βu = ${be} / (1 + (1 − ${t}) × ${de})`, v: s(bu, 4) },
      { t: `Add the effect of the new debt level (relever). New βe = ${s(bu, 4)} × (1 + (1 − ${t}) × ${de2})`, v: s(b2, 4) },
      { t: `Put the new beta into the CAPM to get the cost of equity. Re = ${ps(rf)} + ${s(b2, 4)} × ${ps(mrp)}`, v: p(re) },
      { t: `Turn D/E into weights, then average the two costs. E/V = 1/(1 + ${de2}) = ${s(1 / (1 + de2), 4)}; D/V = ${s(de2 / (1 + de2), 4)}; WACC = ${s(1 / (1 + de2), 4)} × ${p(re)} + ${s(de2 / (1 + de2), 4)} × ${ps(rd)} × (1 − ${t})`, v: p(wacc) },
      { t: `The cash flow comes every year forever, so divide it by the WACC. Value = ${n(fcf, 0)} / ${s(wacc, 5)}`, v: n(V) },
    ],
  };
}

// ---------------------------------------------------------------- F: options
function optionProblem(r) {
  const who = person(r), S = r.step(2, 40, 0.5), atm = r.chance(0.5), E = atm ? S : +(S * r.pick([0.9, 1.1, 1.2])).toFixed(1), T = r.pick([1, 2, 3, 5]), rf = r.step(0.01, 0.05, 0.005), sig = r.step(0.1, 0.4, 0.05), gr = r.step(0.06, 0.12, 0.01);
  const thing = r.pick(['a farm', 'a small hotel', 'a workshop building', 'a piece of land near the motorway']);
  const b = bs(S, E, rf, sig, T), ST = +(S * r.pick([0.7, 0.85, 1.3, 1.6])).toFixed(1), payoff = Math.max(ST - E, 0);
  return {
    title: 'An option to buy a property', pool: 'property-option', lectures: [9],
    H: [
      [`A right to buy something at a fixed price on a fixed date is a <b>call option</b>. You get a standard deviation and a continuously compounded risk-free rate, so use <b>Black–Scholes</b>. Start with d1 and d2.`,
        `S (value today) = ${s(S, 1)} · E (exercise price) = ${s(E, 1)} · T = ${T} · r (risk-free rate) = ${ps(rf)} · σ (standard deviation) = ${ps(sig)}. The average growth of ${ps(gr)} is a trap. It is not used.`, [0, 1]],
      [`The Black–Scholes value of a call is C = S × N(d1) − E × e^(−rT) × N(d2). N(...) is the normal distribution. In Excel: <code>=NORMSDIST(d)</code>.`,
        `d1 and d2 = your answers from the first part · S = ${s(S, 1)} · E = ${s(E, 1)} · r = ${ps(rf)} · T = ${T}.`, [2, 3]],
      [`A put with the same terms follows from <b>put–call parity</b>: P = C + E × e^(−rT) − S. You do not need a new Black–Scholes calculation.`,
        `C = the call value you found · E = ${s(E, 1)} · r = ${ps(rf)} · T = ${T} · S = ${s(S, 1)}.`, [4]],
      [`At expiry a call pays the value of the property minus the exercise price if that is positive, and nothing otherwise. Profit = payoff − price paid for the option.`,
        `Value at expiry = ${s(ST, 1)} · E = ${s(E, 1)} · price paid = the call value you found.`, [5]],
      [`Go through the numbers in the text one by one. Which of them never went into a formula?`, `The holder of an option can walk away. What does that mean for big swings up compared with big swings down?`],
    ],
    intro: `<p>${who} is offered an option to buy ${thing}. The property is worth ${s(S, 1)} million DKK today. The option gives the right to buy it for ${s(E, 1)} million DKK in exactly ${T === 1 ? 'one year' : T + ' years'}. Similar properties have risen in value by ${ps(gr)} per year on average, and the standard deviation of their yearly returns is ${ps(sig)}. The risk-free rate is ${ps(rf)} per year, continuously compounded. Use the Black–Scholes model and give values in million DKK.</p>`,
    data: [['Value today (m)', S], ['Exercise price (m)', E], ['Years', T], ['Average yearly growth', ps(gr)], ['Standard deviation', ps(sig)], ['Risk-free rate', ps(rf)], ['Value at expiry (m)', ST]],
    parts: [
      { w: 8, text: 'Calculate d<sub>1</sub> and d<sub>2</sub>.', answers: [
        { label: 'd1', value: b.d1, kind: 'num', mistakes: [{ value: (Math.log(S / E) + (gr + sig * sig / 2) * T) / (sig * Math.sqrt(T)), msg: 'Use the risk-free rate. The historical growth of the property is not an input in Black–Scholes.' }, { value: (Math.log(S / E) + (rf + sig / 2) * T) / (sig * Math.sqrt(T)), msg: 'Square the standard deviation: (r + σ²/2).' }] },
        { label: 'd2', value: b.d2, kind: 'num', mistakes: [{ value: b.d1 - sig, msg: 'You left out √T. The formula is d2 = d1 − σ × √T.' }] }] },
      { w: 8, text: 'What is the option worth today?', answers: [{ label: 'Value of the option (m)', value: b.call, kind: 'num', mistakes: [
        { value: S * b.n1 - E * b.n2, msg: 'You did not discount the exercise price. It is paid later, so use E × e^(−rT) × N(d2).' },
        { value: bs(S, E, gr, sig, T).call, msg: 'You used the historical growth rate. Black–Scholes uses the risk-free rate instead.' },
        { value: b.put, msg: 'That is the value of a put (a right to sell). A right to buy is a call.' }] }] },
      { w: 4, text: 'What would a put option with the same terms (the right to sell the property at the same price) be worth?', answers: [{ label: 'Value of the put (m)', value: b.put, kind: 'num', mistakes: [{ value: b.call + E - S, msg: 'Parity uses the present value of the exercise price: P = C + E × e^(−rT) − S.' }] }] },
      { w: 5, text: `Suppose ${who} buys the call for the value you found, and the property is worth ${s(ST, 1)} million DKK at expiry. What is the profit or loss?`, answers: [{ label: 'Profit or loss (m)', value: payoff - b.call, kind: 'num', mistakes: [
        { value: ST - E - b.call, msg: 'An option is a right, not a duty. If exercising would lose money it is left unused, and the loss is only the price paid.' },
        { value: payoff, msg: 'That is the payoff at expiry. To get the profit, subtract the price paid for the option.' }] }] },
      explain(5, 'Explain in your own words which of the given numbers you did not use and why, and what happens to the value of the option if the uncertainty about the property\'s future value increases.', [
        `The ${ps(gr)} historical growth is not used. Black–Scholes prices the option by copying it with the asset and a risk-free loan, so only S, E, T, r and σ matter.`,
        'Higher volatility (bigger swings in value) raises the value of the option. The possible gain becomes larger, while the loss can never be more than the price paid.',
        payoff === 0 ? 'At expiry the property is worth less than the exercise price (out of the money), so the option is not used. The loss is the price paid for it (the premium).' : 'At expiry the property is worth more than the exercise price (in the money), so the option is used. The profit is the payoff minus the price paid (the premium).']),
    ],
    steps: [
      { t: `Start with d1. Use the risk-free rate, not the growth rate. d1 = [ln(${s(S, 1)}/${s(E, 1)}) + (${rf} + ${sig}²/2) × ${T}] / (${sig} × √${T})`, v: s(b.d1, 4) },
      { t: `d2 is d1 minus the volatility over the whole period. d2 = d1 − ${sig} × √${T}`, v: s(b.d2, 4) },
      { t: `Look up the normal probabilities. N(d1) = ${s(b.n1, 4)} and N(d2) = ${s(b.n2, 4)}. For N(d2) type <code>=NORMSDIST(${s(b.d2, 4)})</code>. For N(d1)`, x: `=NORMSDIST(${s(b.d1, 4)})` },
      { t: `Put everything into the call formula. C = ${s(S, 1)} × ${s(b.n1, 4)} − ${s(E, 1)} × e^(−${rf} × ${T}) × ${s(b.n2, 4)}`, v: s(b.call, 4) },
      { t: `The put follows from put-call parity (the fixed link between call and put). P = C + E × e^(−rT) − S = ${s(b.call, 4)} + ${s(E * Math.exp(-rf * T), 4)} − ${s(S, 1)}`, v: s(b.put, 4) },
      { t: `At expiry the option pays the property value minus the exercise price, or nothing. Payoff = max(${s(ST, 1)} − ${s(E, 1)}, 0) = ${s(payoff, 2)}; profit = ${s(payoff, 2)} − ${s(b.call, 4)}`, v: s(payoff - b.call, 4) },
    ],
  };
}

// ---------------------------------------------------------------- more story problems
function pensionMonthly(r) {
  const who = person(r), age = r.int(23, 32), ret = r.pick([62, 65, 67]), end = r.pick([85, 88, 90]), M = r.step(14, 36, 1) * 1000, q = r.step(0.03, 0.07, 0.005), ga = r.pick([45, 50, 55]);
  const rm = q / 12, n1 = (ret - age) * 12, n2 = (end - ret) * 12, gm = (ret - ga) * 12, need = -F.pv(rm, n2, M), c = -F.pmt(rm, n1, 0, need);
  const grow = Math.pow(1 + rm, gm), G = Math.max(50, Math.min(r.step(200, 800, 50), Math.floor(0.6 * need / grow / 50000) * 50)) * 1000, gfv = G * grow, c2 = -F.pmt(rm, n1, 0, need - gfv);
  const source = r.pick(['as a gift from an aunt', 'as a bonus for long service from the employer', 'from the sale of a family summer house']);
  return {
    title: 'A pension plan with monthly payments', pool: 'pension-monthly', lectures: [2],
    intro: `<p>${who} is ${age} years old and has just opened a pension account. ${who} wants to stop working at ${ret} and then take out ${n(M, 0)} DKK at the end of every month until the age of ${end}. Until retirement ${who} pays the same amount into the account at the end of every month. The account earns ${ps(q)} per year, <b>compounded monthly</b>, the whole time. Ignore taxes and inflation.</p>`,
    data: [['Age now', age], ['Retirement age', ret], ['Age at the last withdrawal', end], ['Monthly withdrawal', M], ['Yearly rate, compounded monthly', ps(q)], ['Extra amount received', G], ['Age when it is received', ga]],
    H: [
      [`Everything in this problem happens monthly, so you need the interest rate per month. "Compounded monthly" means: divide the yearly rate by 12.`, `Yearly rate = ${ps(q)} · months in a year = 12.`, [0]],
      [`${who} wants the same amount every month for many years. Equal payments at equal distances are an <b>annuity</b>. You want what they are worth on the day of retirement, so use the present value: <code>=-PV(monthly rate, number of months, monthly amount)</code>.`,
        `Monthly rate = your answer from the first part · number of withdrawals = (${end} − ${ret}) × 12 = ${n2} · monthly amount = ${n(M, 0)}. Count in months, not in years.`, [1]],
      [`Now the amount from the part before is a target in the future. ${who} pays in the same amount every month to reach it and starts from zero. Solve the annuity for the payment: <code>=-PMT(monthly rate, number of months, 0, target)</code>.`,
        `Monthly rate as before · number of payments = (${ret} − ${age}) × 12 = ${n1} · value today = 0 (the account is new) · value in the future = the amount needed at ${ret}.`, [2]],
      [`Two steps. First let the extra money grow from the day it arrives until retirement (future value of a single amount). It covers part of the target. Then find the monthly payment for the rest of the target, in the same way as before.`,
        `Extra amount = ${n(G, 0)} · it is invested for (${ret} − ${ga}) × 12 = ${gm} months · the target and the ${n1} monthly payments are the same as before.`, [3, 4]],
      [`Multiply your monthly payment by the number of payments. Compare that with the amount in the account at ${ret}. Where does the difference come from?`, `The extra money sits in the account for ${ret - ga} years. What happens to it in that time?`, `Use the words "interest on interest" and say why time matters so much.`],
    ],
    parts: [
      { w: 3, text: 'What is the interest rate per month?', answers: [{ label: 'Monthly interest rate', value: rm, kind: 'pct', mistakes: [{ value: Math.pow(1 + q, 1 / 12) - 1, msg: 'You treated the rate as an effective annual rate. "Compounded monthly" means the monthly rate is simply the yearly rate / 12.' }] }] },
      { w: 6, text: `How much money must be in the account on the day ${who} retires?`, answers: [{ label: `Amount needed at ${ret}`, value: need, kind: 'money', mistakes: [
        { value: M * n2, msg: 'That is the plain sum of all withdrawals. The money left in the account keeps earning interest, so you need less. Use the present value of an annuity.' },
        { value: -F.pv(q, end - ret, M * 12), msg: 'You worked in years. The withdrawals are monthly, so use the monthly rate and the number of months.' },
        { value: -F.pv(rm, end - ret, M), msg: `You used ${end - ret} as the number of payments. That is the number of years. There are ${n2} monthly withdrawals.` }] }] },
      { w: 6, text: 'How much must be paid into the account every month until retirement?', answers: [{ label: 'Monthly payment', value: c, kind: 'money', mistakes: [
        { value: need / n1, msg: 'You divided the target by the number of months. The payments earn interest too, so much less is needed. Use the annuity formula (PMT).' },
        { value: -F.pmt(rm, n1, need), msg: 'You put the target in as a value today. It is a value in the future (the 4th input of PMT). The value today is 0.' },
        { value: -F.pmt(q, ret - age, 0, need) / 12, msg: 'Do not calculate a yearly payment and divide by 12. Use the monthly rate and the number of months.' }] }] },
      { w: 6, text: `New information: at the age of ${ga}, ${who} expects to receive ${n(G, 0)} DKK ${source}. The money goes into the pension account on the same day. (i) What will this amount have grown to at ${ret}? (ii) What is the new monthly payment, paid from today until retirement?`, answers: [
        { label: `Value of the extra amount at ${ret}`, value: gfv, kind: 'money', mistakes: [{ value: G * Math.pow(1 + q, ret - ga), msg: 'You compounded once a year. The account adds interest every month, so use the monthly rate and the number of months.' }, { value: G * Math.pow(1 + rm, n1), msg: `The money arrives at ${ga}, not today. It only grows from ${ga} to ${ret}.` }] },
        { label: 'New monthly payment', value: c2, kind: 'money', mistakes: [{ value: -F.pmt(rm, n1, 0, need - G), msg: 'The extra amount grows in the account before retirement. Subtract what it has grown to, not the amount itself.' }, { value: c, msg: 'That is the payment without the extra amount. The extra amount covers part of the target, so less has to be saved.' }] }] },
      explain(4, `Explain in your own words what compound interest does in this plan. How much of the money in the account at ${ret} has ${who} paid in, and where does the rest come from? Why does the extra amount at ${ga} lower the monthly payment so much?`, [
        `Without the extra amount ${who} pays in ${n1} × ${n(c)} = ${n(c * n1, 0)} DKK in total. The account holds ${n(need, 0)} DKK at ${ret}. The other ${n(need - c * n1, 0)} DKK is interest and interest on interest.`,
        'Time value of money: a krone today is worth more than a krone later, because it can be invested in the meantime.',
        `The extra ${n(G, 0)} DKK is invested for ${ret - ga} years and grows to ${n(gfv, 0)} DKK without any new payments.`,
        `That covers part of the target, so the monthly payment falls from ${n(c)} to ${n(c2)} DKK.`]),
    ],
    steps: [
      { t: `"Compounded monthly" means the yearly rate is split into 12 equal parts. Monthly rate = ${ps(q)} / 12`, v: p(rm, 4) },
      { t: `The money needed at ${ret} is the value on that day of ${n2} monthly withdrawals of ${n(M, 0)}`, x: `=-PV(${xl(rm, 8)}, ${n2}, ${M})`, v: n(need) },
      { t: `That amount is the target. Find the monthly payment that reaches it in ${n1} months, starting from 0`, x: `=-PMT(${xl(rm, 8)}, ${n1}, 0, ${xl(need)})`, v: n(c) },
      { t: `The extra amount grows for ${gm} months: ${n(G, 0)} × (1 + monthly rate)^${gm}`, x: `=FV(${xl(rm, 8)}, ${gm}, 0, -${G})`, v: n(gfv) },
      { t: `Now the monthly payments only have to reach the target minus what the extra amount has grown to`, x: `=-PMT(${xl(rm, 8)}, ${n1}, 0, ${xl(need)}-${xl(gfv)})`, v: n(c2) },
    ],
  };
}

function uncertainProject(r) {
  const f = firm(r), I = r.step(40, 200, 10), pr = r.pick([[0.2, 0.5, 0.3], [0.25, 0.5, 0.25], [0.3, 0.4, 0.3], [0.2, 0.6, 0.2], [0.1, 0.6, 0.3]]);
  const cf = [-Math.round(I * r.step(0.2, 0.8, 0.1)), Math.round(I * r.step(1.2, 1.6, 0.1)), Math.round(I * r.step(1.8, 2.6, 0.1))], names = ['Recession', 'Normal', 'Boom'];
  const k0 = r.step(0.07, 0.12, 0.01), x = r.pick([0.2, 0.25, 0.3, 0.4]), rf = r.step(0.015, 0.04, 0.005), mrp = r.step(0.05, 0.07, 0.005), beta = r.step(1.4, 2.4, 0.1);
  // The project is riskier than the firm, so the firm's WACC must lie clearly below the project's CAPM rate.
  const k = Math.min(k0, Math.floor((rf + beta * mrp - 0.015) * 100 + 1e-9) / 100);
  const neg = (v) => (v < 0 ? `(−${n(-v, 0)})` : n(v, 0)), ecf = sum(pr.map((q, i) => q * cf[i])), vr = sum(pr.map((q, i) => q * (cf[i] - ecf) ** 2)), sd = Math.sqrt(vr), pvv = ecf / (1 + k), npv = pvv - I, kp = rf + beta * mrp, npv2 = ecf / (1 + kp) - I;
  const what = r.pick(['a one-year contract to build a section of a bridge', 'the launch of a product that will be sold for one season only', 'a one-year licence to run a ferry route', 'the production of a film']), buyer = r.pick(['a pension fund', 'a competitor', 'a private investor']);
  return {
    title: 'A project with an uncertain cash flow', pool: 'uncertain-project', lectures: [4, 5, 6],
    intro: `<p>${f} can take on ${what}. It costs ${n(I, 0)} million DKK today. One year from now it gives one single cash flow. How large it is depends on the state of the economy:</p>${table(['State of the economy', 'Probability', 'Cash flow in one year (million DKK)'], names.map((nm, i) => [nm, pr[i], n(cf[i], 0)]))}<p>The firm's WACC is ${ps(k)} per year. Give money values in million DKK.</p>`,
    data: [['Cost today (m)', I], ['State', 'Probability', 'Cash flow (m)'], ...names.map((nm, i) => [nm, pr[i], cf[i]]), ['WACC', ps(k)], ['Part offered for sale', ps(x)], ['Project beta', beta], ['Risk-free rate', ps(rf)], ['Market risk premium', ps(mrp)]],
    H: [
      [`The cash flow is not known for sure, but you have a list of outcomes with probabilities. Then you work with the <b>expected value</b>: each outcome times its probability, added up.`, `Outcomes: ${cf.map((v) => (v < 0 ? '−' + n(-v, 0) : n(v, 0))).join(', ')} · probabilities: ${pr.join(', ')}. The cost of ${n(I, 0)} is not part of this step.`, [0]],
      [`The standard deviation measures how far the outcomes lie from the expected value. Take each outcome minus the expected value, square it, weigh it with its probability, add up (that is the variance) and take the square root.`, `Outcomes and probabilities as before · expected value = your answer from the first part.`, [1]],
      [`An <b>NPV</b> with only one future cash flow: discount the expected cash flow one year and subtract the cost that is paid today.`, `Cash flow in year 1 = the expected cash flow from the first part · discount rate = the WACC of ${ps(k)} · cost today = ${n(I, 0)}.`, [2]],
      [`The cost has already been paid. It is gone whatever happens (a sunk cost). The buyer gets a part of the cash flow that is still to come. So value that future cash flow today and take the part that is sold.`, `Part sold = ${ps(x)} · expected cash flow in one year = your answer from the first part · discount rate = ${ps(k)}. Do not subtract the cost again.`, [3]],
      [`A discount rate that fits the risk of one project comes from the <b>CAPM</b> with the beta of the project: R = Rf + β × market risk premium. Then calculate the NPV again with that rate.`, `β of the project = ${beta} · Rf = ${ps(rf)} · market risk premium = ${ps(mrp)} (it already is Rm − Rf) · expected cash flow and cost as before.`, [4, 5]],
      [`The WACC fits the average risk of the firm. Compare the beta of this project with a beta of 1.`, `Put your two NPVs next to each other. What happened when the rate went up?`, `What kind of projects does a firm end up choosing if it uses one rate for everything?`],
    ],
    parts: [
      { w: 4, text: 'Calculate the expected cash flow in one year.', answers: [{ label: 'Expected cash flow (m)', value: ecf, kind: 'money', mistakes: [{ value: sum(cf) / 3, msg: 'You took a plain average of the three cash flows. The states are not equally likely, so weigh each cash flow with its probability.' }, { value: cf[1], msg: 'That is the cash flow in the normal state. The expected cash flow uses all three states, each weighed with its probability.' }] }] },
      { w: 5, text: 'How uncertain is the cash flow? Calculate its standard deviation.', answers: [{ label: 'Standard deviation of the cash flow (m)', value: sd, kind: 'money', mistakes: [{ value: vr, msg: 'That is the variance. Take the square root to get the standard deviation.' }, { value: Math.sqrt(sum(cf.map((v) => (v - ecf) ** 2)) / 3), msg: 'You gave every state the same weight. Weigh each squared difference with the probability of its state.' }] }] },
      { w: 5, text: 'Calculate the NPV of the project. Use the WACC as the discount rate.', answers: [{ label: 'NPV at the WACC (m)', value: npv, kind: 'money', mistakes: [{ value: ecf - I, msg: 'The cash flow comes in one year. Discount it one year before you subtract the cost.' }, { value: pvv, msg: 'That is the value today of the cash flow. Subtract the cost to get the NPV.' }, { value: (ecf - I) / (1 + k), msg: 'The cost is paid today, so it is not discounted. Only the cash flow in one year is.' }] }] },
      { w: 4, text: `Right after the firm has paid the ${n(I, 0)} million and started the project, ${buyer} offers to buy ${ps(x)} of it. What is the lowest price the firm should accept?`, answers: [{ label: `Lowest price for ${ps(x)} of the project (m)`, value: x * pvv, kind: 'money', mistakes: [{ value: x * npv, msg: 'You used the NPV. The cost has already been paid and does not come back. What is sold is a part of the future cash flow, so use its value today.' }, { value: x * ecf, msg: 'The cash flow comes in one year. Discount it to today first.' }] }] },
      { w: 5, text: `An analyst says the project is riskier than the firm's normal business. She estimates the beta of the project at ${beta}. The risk-free rate is ${ps(rf)} and the market risk premium is ${ps(mrp)}. Calculate the discount rate that fits the project, and the NPV at that rate.`, answers: [
        { label: 'Discount rate for the project', value: kp, kind: 'pct', mistakes: [{ value: rf + beta * (mrp - rf), msg: 'The market risk premium already is Rm − Rf. Do not subtract the risk-free rate again.' }, { value: beta * mrp, msg: 'Add the risk-free rate: R = Rf + β × premium.' }] },
        { label: 'NPV at the project rate (m)', value: npv2, kind: 'money', mistakes: [{ value: npv, msg: 'That is the NPV at the WACC. Use the new, higher rate.' }] }] },
      explain(5, 'Is it a good idea to use the firm\'s overall WACC for this project? Explain in your own words, and say what your numbers show.', [
        'The WACC is the return investors require for the average risk of the whole firm. It only fits projects with that same risk.',
        `This project has a beta of ${beta}, so it carries much more market risk than an average investment. Investors require ${p(kp)} for it, not ${ps(k)}.`,
        `With the WACC the NPV is ${n(npv)} million. With the rate that fits the risk it is ${n(npv2)} million${(npv > 0) !== (npv2 > 0) ? ', so the decision changes' : ', so the project looks less good but the decision is the same'}.`,
        'A firm that uses one rate for everything accepts too many risky projects and rejects too many safe ones. Over time it becomes riskier.']),
    ],
    steps: [
      { t: `Weigh each cash flow with its probability and add up: ${pr.map((q, i) => `${q} × ${neg(cf[i])}`).join(' + ')}`, v: n(ecf) },
      { t: `Take each cash flow minus the expected cash flow, square it, weigh it with its probability, add up and take the square root: √[${pr.map((q, i) => `${q} × (${cf[i] < 0 ? '−' + n(-cf[i], 0) : n(cf[i], 0)} − ${n(ecf)})²`).join(' + ')}]`, v: n(sd) },
      { t: `The expected cash flow comes in one year. Discount it one year and subtract the cost: ${n(ecf)} / (1 + ${k}) − ${n(I, 0)}`, x: `=${xl(ecf, 4)}/(1+${k})-${I}`, v: n(npv) },
      { t: `The cost is already paid. The buyer gets ${ps(x)} of the future cash flow, which is worth ${n(ecf)} / (1 + ${k}) = ${n(pvv)} today. Lowest price = ${x} × ${n(pvv)}`, v: n(x * pvv) },
      { t: `Rate for the project from the CAPM = ${ps(rf)} + ${beta} × ${ps(mrp)}`, v: p(kp) },
      { t: `NPV with the project rate = ${n(ecf)} / (1 + ${xl(kp, 4)}) − ${n(I, 0)}`, x: `=${xl(ecf, 4)}/(1+${xl(kp, 4)})-${I}`, v: n(npv2) },
    ],
  };
}

function capmGordon(r) {
  const [fa, fb] = firms2(r), rf = r.step(0.02, 0.04, 0.005), mrp = r.step(0.05, 0.07, 0.005), ba = r.step(0.7, 1.1, 0.1), bb = r.step(1.2, 1.7, 0.1);
  const Da = r.step(2, 8, 0.5), Db = r.step(2, 8, 0.5), gb = r.step(0.01, 0.03, 0.005), Ra = rf + ba * mrp, Rb = rf + bb * mrp, Pa = Da / Ra, Pb = Db * (1 + gb) / (Rb - gb);
  const ma = Math.round(Pa * r.pick([0.85, 0.92, 1.08, 1.15])), mb = Math.round(Pb * r.pick([0.85, 0.92, 1.08, 1.15])), k = r.pick([2, 3]), gh = r.step(0.05, 0.09, 0.01);
  const divs = Array.from({ length: k }, (_, i) => Db * Math.pow(1 + gh, i + 1)), Pk = divs[k - 1] * (1 + gb) / (Rb - gb), V2 = sum(divs.map((d, i) => d / Math.pow(1 + Rb, i + 1))) + Pk / Math.pow(1 + Rb, k);
  const wrongG = Rb > gh + 0.005 ? [{ value: Db * (1 + gh) / (Rb - gh), msg: `You let the dividend grow by ${ps(gh)} for ever. The fast growth only lasts ${k} years. Value those dividends one by one and then use ${ps(gb)}.` }] : [];
  return {
    title: 'Two shares: required return and fair price', pool: 'capm-gordon', lectures: [3, 5],
    intro: `<p>You think about buying shares in two companies. Both have just paid this year's dividend.</p>${table(['Share', 'Dividend just paid (DKK)', 'Expected growth of the dividend', 'Beta', 'Price in the market (DKK)'], [[fa, n(Da), 'none (0%)', ba, n(ma, 0)], [fb, n(Db), `${ps(gb)} per year, for ever`, bb, n(mb, 0)]])}<p>The risk-free rate is ${ps(rf)} per year and the market risk premium is ${ps(mrp)} per year.</p>`,
    data: [['Share', 'Dividend just paid', 'Growth', 'Beta', 'Market price'], [fa, Da, '0%', ba, ma], [fb, Db, ps(gb), bb, mb], ['Risk-free rate', ps(rf)], ['Market risk premium', ps(mrp)], ['Fast growth', ps(gh)], ['Years of fast growth', k]],
    H: [
      [`No required return is given, but you have betas, a risk-free rate and a market risk premium. That points to the <b>CAPM</b>: R = Rf + β × market risk premium.`, `Rf = ${ps(rf)} · market risk premium = ${ps(mrp)} (it already is Rm − Rf) · β = ${ba} for ${fa} and ${bb} for ${fb}. Dividends and prices are not used yet.`, [0, 1]],
      [`A share is worth the value today of its future dividends. With the same dividend for ever it is a perpetuity: P = D / R. With steady growth for ever it is the <b>dividend growth model</b>: P = D1 / (R − g), where D1 is next year's dividend.`, `Both dividends were <b>just paid</b>, so they are D0. For ${fa} the growth is 0, so next year's dividend is also ${n(Da)}. For ${fb}: D1 = ${n(Db)} × (1 + ${gb}). R = your two answers from the first part (each share has its own).`, [2, 3]],
      [`Compare what the share is worth (your fair price) with what it costs (the market price). If it is worth more than it costs, it is cheap.`, `Fair prices = your answers from the part before · market prices = ${n(ma, 0)} for ${fa} and ${n(mb, 0)} for ${fb}.`, [4]],
      [`The growth rate changes after some years, so one formula is not enough. This is <b>two-stage growth</b>. Value the dividends of the fast years one by one. Then use the growth model for the share price at the end of the fast years. Then discount everything back to today.`, `D0 = ${n(Db)} · fast growth = ${ps(gh)} for years 1 to ${k} · slow growth = ${ps(gb)} after that · R = the required return of ${fb} from the first part.`, [5, 6]],
      [`For each share, look at the sign of "fair price minus market price".`, `Higher beta means more market risk. What do investors ask for when the risk is higher, and what does that do to the value today of future dividends?`, `How sure can you be about a growth rate that is supposed to last for ever?`],
    ],
    parts: [
      { w: 5, text: 'Which return should investors require from each share?', answers: [
        { label: `Required return, ${fa}`, value: Ra, kind: 'pct', mistakes: [{ value: rf + ba * (mrp - rf), msg: 'The market risk premium already is Rm − Rf. Do not subtract the risk-free rate again.' }, { value: Rb, msg: 'That is the answer for the other share. Each share has its own beta.' }] },
        { label: `Required return, ${fb}`, value: Rb, kind: 'pct', mistakes: [{ value: rf + bb * (mrp - rf), msg: 'The market risk premium already is Rm − Rf. Do not subtract the risk-free rate again.' }, { value: Ra, msg: 'That is the answer for the other share. Each share has its own beta.' }] }] },
      { w: 6, text: 'Calculate the fair price of each share.', answers: [
        { label: `Fair price, ${fa}`, value: Pa, kind: 'money', mistakes: [{ value: Da / Rb, msg: 'You used the required return of the other share.' }, { value: Da / rf, msg: 'Discount with the required return of the share, not with the risk-free rate. The dividends are not safe.' }] },
        { label: `Fair price, ${fb}`, value: Pb, kind: 'money', mistakes: [{ value: Db / (Rb - gb), msg: '"Just paid" means D0. The formula needs next year\'s dividend: D0 × (1 + g).' }, { value: Db * (1 + gb) / Rb, msg: 'The dividend grows for ever, so divide by (R − g), not by R.' }] }] },
      { w: 3, text: 'Compare with the prices in the market. For each share give your fair price minus the market price (a positive number means the share is cheap).', answers: [
        { label: `Fair price − market price, ${fa}`, value: Pa - ma, kind: 'money', mistakes: [{ value: ma - Pa, msg: 'You took the market price minus the fair price. The question asks for the fair price minus the market price.' }] },
        { label: `Fair price − market price, ${fb}`, value: Pb - mb, kind: 'money', mistakes: [{ value: mb - Pb, msg: 'You took the market price minus the fair price. The question asks for the fair price minus the market price.' }] }] },
      { w: 7, text: `New information: ${fb} has won a large order. Its dividend is now expected to grow by ${ps(gh)} per year for the next ${k} years, and by ${ps(gb)} per year after that. What is the fair price of ${fb} now?`, answers: [{ label: `Fair price of ${fb} with two growth rates`, value: V2, kind: 'money', mistakes: [
        { value: Pb, msg: 'That is the price with the old growth forecast. The first dividends now grow faster.' }, ...wrongG,
        { value: sum(divs.map((d, i) => d / Math.pow(1 + Rb, i + 1))) + Pk, msg: `The share price at the end of the fast years is a year-${k} value. Discount it ${k} years.` }] }] },
      explain(4, `Would you buy ${fa}, ${fb}, both or neither at the market prices? Explain in your own words. Also explain why a higher beta gives a lower price for the same dividend.`, [
        `${fa}: fair price ${n(Pa)} against a market price of ${n(ma, 0)}. It looks ${Pa > ma ? 'cheap, so buy' : 'expensive, so do not buy'}.`,
        `${fb}: fair price ${n(Pb)} against ${n(mb, 0)} before the news (${Pb > mb ? 'cheap' : 'expensive'}), and ${n(V2)} after the news (${V2 > mb ? 'cheap, so buy' : 'still expensive'}).`,
        'A higher beta means more market risk. Investors then require a higher return, so future dividends are discounted harder and are worth less today.',
        'The result depends a lot on R and g. Small changes move the price, so the fair price is an estimate and not a fact.']),
    ],
    steps: [
      { t: `Required return of ${fa} from the CAPM = ${ps(rf)} + ${ba} × ${ps(mrp)}`, v: p(Ra) },
      { t: `Required return of ${fb} from the CAPM = ${ps(rf)} + ${bb} × ${ps(mrp)}`, v: p(Rb) },
      { t: `${fa} pays the same dividend for ever (a perpetuity), so P = D / R = ${n(Da)} / ${xl(Ra, 4)}`, v: n(Pa) },
      { t: `${fb}: next year's dividend is D1 = ${n(Db)} × (1 + ${gb}) = ${n(Db * (1 + gb), 4)}. P = D1 / (R − g) = ${n(Db * (1 + gb), 4)} / (${xl(Rb, 4)} − ${gb})`, v: n(Pb) },
      { t: `Fair price minus market price: ${n(Pa)} − ${n(ma, 0)} for ${fa} and ${n(Pb)} − ${n(mb, 0)} for ${fb}`, v: `${n(Pa - ma)} and ${n(Pb - mb)}` },
      { t: `Two growth rates. First list the dividends of the fast years: ${divs.map((d, i) => `D${i + 1} = ${n(d, 4)}`).join(', ')}. Then D${k + 1} = ${n(divs[k - 1] * (1 + gb), 4)} and the share price at the end of year ${k} is P${k} = D${k + 1} / (${xl(Rb, 4)} − ${gb}) = ${n(Pk)}` },
      { t: `Discount each dividend and the year-${k} price back to today: ${divs.map((d, i) => `${n(d, 4)}/${xl(1 + Rb, 4)}^${i + 1}`).join(' + ')} + ${n(Pk)}/${xl(1 + Rb, 4)}^${k}`, v: n(V2) },
    ],
  };
}

function waccNpv(r) {
  const f = firm(r), N = r.step(2, 20, 1), P = r.step(40, 300, 10), E = N * P, D = Math.round(E * r.step(0.3, 1, 0.1) / 10) * 10, V = E + D;
  const beta = r.step(0.8, 1.6, 0.1), rf = r.step(0.015, 0.04, 0.005), mrp = r.step(0.05, 0.07, 0.005), rd = +(rf + r.step(0.01, 0.03, 0.005)).toFixed(4), t = r.pick(TAX);
  const re = rf + beta * mrp, wacc = E / V * re + D / V * rd * (1 - t), I = r.step(20, 120, 10), T = r.pick([4, 5, 6, 8]);
  const CF = Math.round(-F.pmt(wacc + r.pick([-0.02, 0.02, 0.04, 0.06]), T, I) * 10) / 10, pvcf = -F.pv(wacc, T, CF), npv = pvcf - I, irr = F.rate(T, CF, -I);
  const proj = r.pick(['a new packaging line', 'a second warehouse', 'new vans for its delivery service', 'a new production hall']);
  return {
    title: 'Cost of capital and a new investment', pool: 'wacc-npv', lectures: [6, 4],
    intro: `<p>${f} is financed with shares and with debt:</p><ul><li>${n(N, 0)} million shares, each trading at ${n(P, 0)} DKK.</li><li>Debt with a market value of ${n(D, 0)} million DKK. Lenders require ${ps(rd)} per year before tax.</li><li>The shares have a beta of ${beta}. The risk-free rate is ${ps(rf)} and the market risk premium is ${ps(mrp)}.</li><li>The corporate tax rate is ${ps(t)}.</li></ul><p>The firm considers ${proj}. It costs ${n(I, 0)} million DKK today and is expected to give ${s(CF, 1)} million DKK at the end of every year for ${T} years. The project has the same risk as the rest of the firm. Give money values in million DKK.</p>`,
    data: [['Shares (m)', N], ['Share price', P], ['Market value of debt (m)', D], ['Cost of debt before tax', ps(rd)], ['Beta', beta], ['Risk-free rate', ps(rf)], ['Market risk premium', ps(mrp)], ['Tax rate', ps(t)], ['Project cost (m)', I], ['Yearly cash flow (m)', CF], ['Years', T]],
    H: [
      [`The value of the equity in the market is the number of shares times the price of one share. The weight of equity is its part of the whole firm: E / (E + D).`, `Number of shares = ${n(N, 0)} million · price = ${n(P, 0)} · D (market value of debt) = ${n(D, 0)} million.`, [0, 1]],
      [`You know a beta, a risk-free rate and a market risk premium. The return shareholders require then comes from the <b>CAPM</b>: Re = Rf + β × market risk premium.`, `Rf = ${ps(rf)} · β = ${beta} · market risk premium = ${ps(mrp)} (it already is Rm − Rf).`, [2]],
      [`The <b>WACC</b> is the average cost of the firm's money: WACC = E/V × Re + D/V × Rd × (1 − t). The cost of debt is taken after tax, because interest is deducted before tax.`, `E/V = your weight from the first part · D/V = 1 − E/V · Re = your answer from the part before · Rd = ${ps(rd)} · t = ${ps(t)}.`, [3]],
      [`The project is a cost today followed by the same cash flow every year. The NPV is the value today of that annuity minus the cost. The IRR is the rate that makes the NPV zero. With equal cash flows you can find it with <code>=RATE(years, cash flow, -cost)</code>.`, `Discount rate = your WACC (the project has the same risk as the firm) · cost = ${n(I, 0)} · yearly cash flow = ${s(CF, 1)} · years = ${T}.`, [4, 5]],
      [`Does the risk of a project change because the money for it comes from a bank?`, `Why is the bank willing to lend so cheaply? Who carries the risk if the project fails?`, `Finish with a clear decision. Compare the IRR with the WACC, or look at the sign of the NPV.`],
    ],
    parts: [
      { w: 4, text: 'Calculate the market value of the equity and the weight of equity in the firm (E/V).', answers: [
        { label: 'Market value of equity (m)', value: E, kind: 'money', mistakes: [{ value: V, msg: 'That is the value of the whole firm (equity plus debt). The equity is shares × price.' }] },
        { label: 'Weight of equity, E/V', value: E / V, kind: 'pct', mistakes: [{ value: D / V, msg: 'That is the weight of debt. The weight of equity is E / (E + D).' }, { value: D / E, msg: 'That is debt divided by equity. The weight of equity is E / (E + D).' }] }] },
      { w: 3, text: 'Calculate the cost of equity.', answers: [{ label: 'Cost of equity', value: re, kind: 'pct', mistakes: [{ value: rf + beta * (mrp - rf), msg: 'The market risk premium already is Rm − Rf. Do not subtract the risk-free rate again.' }, { value: beta * mrp, msg: 'Add the risk-free rate: R = Rf + β × premium.' }] }] },
      { w: 5, text: 'Calculate the WACC.', answers: [{ label: 'WACC', value: wacc, kind: 'pct', mistakes: [{ value: E / V * re + D / V * rd, msg: 'You forgot the tax saving on interest. Multiply the cost of debt by (1 − t).' }, { value: D / V * re + E / V * rd * (1 - t), msg: 'You swapped the weights. The cost of equity goes with E/V and the cost of debt with D/V.' }, { value: (re + rd * (1 - t)) / 2, msg: 'You took a plain average. Weigh each cost with its part of the firm value.' }] }] },
      { w: 7, text: 'Calculate the NPV and the IRR of the project.', answers: [
        { label: 'NPV of the project (m)', value: npv, kind: 'money', mistakes: [{ value: CF * T - I, msg: 'You added up the cash flows without discounting. Money that comes later is worth less today.' }, { value: pvcf, msg: 'That is the value today of the cash flows. Subtract the cost to get the NPV.' }, { value: -F.pv(re, T, CF) - I, msg: 'You discounted with the cost of equity. The project is paid for with the firm\'s normal mix of equity and debt, so use the WACC.' }] },
        { label: 'IRR of the project', value: irr, kind: 'pct', mistakes: [{ value: wacc, msg: 'That is the discount rate. The IRR is the rate that makes the NPV of the project exactly zero.' }] }] },
      explain(6, `The bank offers to lend the whole ${n(I, 0)} million DKK for the project at ${ps(rd)}. The finance manager says: "Then the project only has to earn more than ${ps(rd)}." Do you agree? Explain in your own words, and say if the firm should go ahead with the project.`, [
        'Disagree. The discount rate depends on the risk of the project, not on where the money for it happens to come from.',
        'The bank lends cheaply only because the whole firm, with all its equity, stands behind the loan. More debt also makes the shares riskier, so the cost of equity rises.',
        `The project has the same risk as the firm, so the WACC of ${p(wacc)} is the right rate.`,
        `The NPV is ${n(npv)} million and the IRR is ${p(irr)}, which is ${irr > wacc ? 'above' : 'below'} the WACC. So the firm should ${npv > 0 ? 'go ahead' : 'not go ahead'}.`]),
    ],
    steps: [
      { t: `Market value of equity = number of shares × price = ${n(N, 0)} × ${n(P, 0)}`, v: n(E, 0) },
      { t: `Firm value V = E + D = ${n(E, 0)} + ${n(D, 0)} = ${n(V, 0)}. Weight of equity = ${n(E, 0)} / ${n(V, 0)}`, v: p(E / V) },
      { t: `Cost of equity from the CAPM = ${ps(rf)} + ${beta} × ${ps(mrp)}`, v: p(re) },
      { t: `WACC = E/V × Re + D/V × Rd × (1 − t) = ${xl(E / V, 4)} × ${p(re)} + ${xl(D / V, 4)} × ${ps(rd)} × (1 − ${t})`, v: p(wacc) },
      { t: `NPV: the value today of ${T} yearly cash flows of ${s(CF, 1)} at the WACC, minus the cost of ${n(I, 0)}`, x: `=-PV(${xl(wacc, 6)}, ${T}, ${CF})-${I}`, v: n(npv) },
      { t: 'IRR: the rate that makes the NPV zero. With equal yearly cash flows RATE finds it', x: `=RATE(${T}, ${CF}, -${I})`, v: p(irr) },
    ],
  };
}

function ytmWacc(r) {
  const f = firm(r), c = r.step(0.03, 0.07, 0.005), T = r.int(5, 15), P = Math.round(bond(c, +(c + r.pick([-0.015, -0.01, 0.01, 0.015, 0.02])).toFixed(4), T)), nb = r.step(100, 900, 50), ytm = F.rate(T, c * 1000, -P, 1000), t = r.pick(TAX);
  const N = r.step(5, 40, 1), S = r.step(30, 200, 5), g = r.step(0.02, 0.05, 0.005), D1 = +(S * r.step(0.02, 0.05, 0.005)).toFixed(2), re = D1 / S + g, Dm = nb * P / 1000, E = N * S, V = Dm + E, wacc = E / V * re + Dm / V * ytm * (1 - t);
  return {
    title: 'From market prices to the cost of capital', pool: 'ytm-wacc', lectures: [3, 6],
    intro: `<p>${f} wants to know its cost of capital. You have collected these numbers from the market:</p><ul><li><b>Bonds:</b> the firm has ${n(nb, 0)} thousand bonds outstanding. Each has a face value of 1,000 DKK, pays a coupon of ${ps(c)} once a year and matures in ${T} years. One bond trades at ${n(P, 0)} DKK today.</li><li><b>Shares:</b> ${n(N, 0)} million shares at ${n(S, 0)} DKK each. The dividend expected next year is ${n(D1)} DKK per share, and dividends are expected to grow by ${ps(g)} per year for ever.</li><li>The corporate tax rate is ${ps(t)}.</li></ul>`,
    data: [['Number of bonds (thousand)', nb], ['Face value', 1000], ['Coupon rate', ps(c)], ['Years to maturity', T], ['Bond price', P], ['Shares (m)', N], ['Share price', S], ['Dividend next year', D1], ['Dividend growth', ps(g)], ['Tax rate', ps(t)]],
    H: [
      [`The return lenders require today is the <b>yield to maturity</b>: the one rate that makes the value today of all coupons and the face value equal to the bond's price. There is no formula to solve it by hand. Use <code>=RATE(years, coupon, -price, face value)</code>.`, `Years = ${T} · coupon in DKK = ${ps(c)} × 1,000 · price = ${n(P, 0)} (enter it with a minus) · face value = 1,000. The coupon rate itself is not the answer, because the bond does not trade at 1,000.`, [0]],
      [`Interest is deducted before tax, so part of it comes back as lower tax. After-tax cost of debt = cost of debt × (1 − t).`, `Cost of debt before tax = your yield to maturity · t = ${ps(t)}.`, [1]],
      [`There is no beta here, but you have a dividend, a share price and a growth rate. Turn the dividend growth model around: Re = D1 / P0 + g.`, `D1 (dividend next year) = ${n(D1)} (it already is next year's) · P0 (share price) = ${n(S, 0)} · g = ${ps(g)}.`, [2]],
      [`Market value means what the bonds and the shares cost today: number × price. Then WACC = E/V × Re + D/V × Rd × (1 − t).`, `Bonds: ${n(nb, 0)} thousand at ${n(P, 0)} DKK each (not at the face value) · shares: ${n(N, 0)} million at ${n(S, 0)} DKK · Re and the after-tax cost of debt = your earlier answers. Watch the units: thousand bonds × DKK gives thousand DKK.`, [3, 4, 5]],
      [`The coupon was fixed on the day the bond was sold. What do lenders ask for today?`, `The balance sheet shows what was paid in the past. Which values show what the firm's debt and equity are worth now?`],
    ],
    parts: [
      { w: 6, text: 'Which return do lenders require from the firm today? Calculate the yield to maturity of the bond.', answers: [{ label: 'Yield to maturity', value: ytm, kind: 'pct', mistakes: [{ value: c, msg: 'That is the coupon rate. The bond does not trade at its face value, so the yield is different. Find the rate that makes the value of the payments equal to the price.' }, { value: c * 1000 / P, msg: 'That is the current yield (coupon / price). It leaves out the gain or loss between today\'s price and the 1,000 paid back at the end.' }] }] },
      { w: 3, text: 'Calculate the cost of debt after tax.', answers: [{ label: 'After-tax cost of debt', value: ytm * (1 - t), kind: 'pct', mistakes: [{ value: ytm * t, msg: 'That is the part the tax saves. The cost after tax is yield × (1 − t).' }, { value: c * (1 - t), msg: 'Use the yield to maturity, not the coupon rate.' }] }] },
      { w: 4, text: 'Calculate the cost of equity from the information about dividends.', answers: [{ label: 'Cost of equity', value: re, kind: 'pct', mistakes: [{ value: D1 / S, msg: 'That is only the dividend yield. Shareholders also get growth, so add g.' }, { value: D1 * (1 + g) / S + g, msg: 'The dividend given is already next year\'s (D1). Do not grow it again.' }] }] },
      { w: 7, text: 'Calculate the market value of the debt and of the equity (in million DKK), and the WACC.', answers: [
        { label: 'Market value of debt (m)', value: Dm, kind: 'money', mistakes: [{ value: nb, msg: 'You valued the bonds at their face value of 1,000. Use the price they trade at today.' }, { value: nb * P, msg: 'Check the units. Thousand bonds × DKK gives thousand DKK. Divide by 1,000 to get million DKK.' }] },
        { label: 'Market value of equity (m)', value: E, kind: 'money', mistakes: [] },
        { label: 'WACC', value: wacc, kind: 'pct', mistakes: [{ value: E / V * re + Dm / V * ytm, msg: 'You forgot the tax saving on interest. Use the after-tax cost of debt.' }, { value: E / (E + nb) * re + nb / (E + nb) * ytm * (1 - t), msg: 'You weighed the debt with its face value. Use its market value.' }] }] },
      explain(5, 'Explain in your own words why the cost of debt is the yield to maturity and not the coupon rate, and why the weights in the WACC are market values and not the values in the balance sheet.', [
        'The coupon rate shows what lenders asked for when the bond was issued. The yield to maturity shows what they ask for today, and that is what new debt would cost.',
        `Here the bond trades ${P < 1000 ? 'below' : 'above'} 1,000, so lenders today require ${P < 1000 ? 'more' : 'less'} than the coupon of ${ps(c)}: ${p(ytm)}.`,
        'Balance sheet values look back at what was once paid in. Market values show what the debt and the equity are worth now.',
        'The WACC is the return that today\'s investors require on the money they have tied up in the firm, so it must be built on today\'s values.']),
    ],
    steps: [
      { t: `The yield to maturity is the rate that makes ${T} coupons of ${n(c * 1000)} plus 1,000 at the end worth ${n(P, 0)} today`, x: `=RATE(${T}, ${xl(c * 1000)}, -${P}, 1000)`, v: p(ytm) },
      { t: `Cost of debt after tax = yield × (1 − t) = ${p(ytm)} × (1 − ${t})`, v: p(ytm * (1 - t)) },
      { t: `Cost of equity from the dividend growth model = D1 / P0 + g = ${n(D1)} / ${n(S, 0)} + ${g}`, v: p(re) },
      { t: `Market value of debt = ${n(nb, 0)} thousand bonds × ${n(P, 0)} DKK = ${n(nb * P, 0)} thousand DKK. In million DKK`, v: n(Dm) },
      { t: `Market value of equity = ${n(N, 0)} million shares × ${n(S, 0)} DKK`, v: n(E) },
      { t: `V = ${n(E)} + ${n(Dm)} = ${n(V)}. WACC = ${xl(E / V, 4)} × ${p(re)} + ${xl(Dm / V, 4)} × ${p(ytm)} × (1 − ${t})`, v: p(wacc) },
    ],
  };
}

// ---------------------------------------------------------------- short cases built from the lecture exercises
// ---------------------------------------------------------------- in the style of the spring 2026 paper
// A family with two goals: savings for the children's studies and a mortgage. Parts (d) and (e) are explanations, as in the paper.
const COUPLES = [['Lars', 'Mette'], ['Jonas', 'Sofie'], ['Rasmus', 'Line'], ['Mads', 'Camilla'], ['Ahmed', 'Sara'], ['Peter', 'Louise'], ['Kasper', 'Julie'], ['Nikolaj', 'Emma']];
function familyPlan(r) {
  const [a, b] = r.pick(COUPLES), age = r.int(30, 40), kids = r.pick([[2, 5], [3, 6], [1, 4], [4, 7]]), town = r.pick(['Odense', 'Roskilde', 'Vejle', 'Silkeborg', 'Holbæk', 'Svendborg', 'Esbjerg']);
  const G = r.step(200, 500, 25) * 1000, Y = r.int(12, 18), F0 = r.step(20, 100, 5) * 1000, r1 = r.step(0.04, 0.07, 0.005);
  const M = r.step(600, 2400, 50) * 1000, N = r.pick([20, 25, 30]), mr = r.step(0.02, 0.05, 0.0025), X = r.step(10, 40, 5) * 1000, k = r.pick([3, 5]);
  const pv = G / Math.pow(1 + r1, Y), grown = F0 * Math.pow(1 + r1, Y), c = -F.pmt(r1, Y, -F0, G), P = -F.pmt(mr, N, M);
  // What the extra payments do: the debt left after k years, then how many more regular payments it takes.
  let bal = M; for (let t = 0; t < k; t++) bal = bal * (1 + mr) - P - X;
  const rest = F.nper(mr, -P, bal), yearsX = k + rest, intX = k * (P + X) + P * rest - M, int0 = P * N - M;
  // Waiting five years: the fund still grows, but there are only Y − 5 contributions.
  const late = -F.pmt(r1, Y - 5, -F0 * Math.pow(1 + r1, 5), G);
  return {
    title: 'A family saving plan and a mortgage', pool: 'family-plan', lectures: [2],
    H: [
      [`The ${n(G, 0)} DKK is one amount in the future. Its value today is a <b>present value of a single amount</b>: PV = FV / (1 + r)^t. In Excel: <code>=PV(rate, years, 0, -future amount)</code>.`,
        `FV (amount in the future) = ${n(G, 0)} · r = ${ps(r1)} (the fund's return) · t = ${Y} years. The mortgage numbers are not used here.`, [0]],
      [`Two things fill the pot: the ${n(F0, 0)} DKK already in the fund (it grows by itself) and equal yearly payments (an <b>annuity</b>). Solve for the payment: <code>=-PMT(rate, years, -money today, target)</code>.`,
        `Rate = ${ps(r1)} · years = ${Y} · money today = ${n(F0, 0)} · target = ${n(G, 0)}. The money today goes in with a minus sign, because it is paid into the fund.`, [1, 2]],
      [`A loan paid back with equal yearly payments is an <b>annuity</b>. The loan is its present value: payment = loan × r / (1 − (1 + r)^(−n)). In Excel: <code>=-PMT(rate, years, loan)</code>.`,
        `Loan = ${n(M, 0)} · r = ${ps(mr)} (the mortgage rate, not the fund's return) · n = ${N} years.`, [3]],
      [`Interest each year is charged on the debt that is left. What happens to next year's interest when the debt falls faster?`, `The regular payment stays the same. If the debt is smaller, does it take more or fewer payments to reach zero?`, `Use the words "interest on interest" (compounding) and "time value of money".`],
      [`Compare a krone saved now with a krone saved in five years. For how many years does each one earn interest?`, `The money could also be used for something else. What is it called when you give up the return you could have earned?`, `Higher income later helps, but there are fewer years left. Which effect is stronger with compounding?`],
    ],
    intro: `<p>${a} and ${b} are both ${age} years old and live in ${town}. They have two children aged ${kids[0]} and ${kids[1]} and have just bought a house with a ${N}-year mortgage. They have two goals: help the children pay for their studies later, and get rid of some of the mortgage a bit faster.</p>
<p>All cash flows come at the end of each year. Ignore taxes and inflation.</p>
<ul><li>They want ${n(G, 0)} DKK in ${Y} years for the children's studies.</li><li>They already have ${n(F0, 0)} DKK in an investment fund, which stays invested for this goal.</li><li>The fund is expected to return ${ps(r1)} per year.</li><li>The mortgage is ${n(M, 0)} DKK at ${ps(mr)} per year, paid back with equal yearly payments over ${N} years.</li><li>They think about paying an extra ${n(X, 0)} DKK at the end of each of the next ${k} years, on top of the normal payment.</li></ul>`,
    data: [['Study target', G], ['Years until needed', Y], ['Money in the fund today', F0], ['Fund return', ps(r1)], ['Mortgage', M], ['Mortgage rate', ps(mr)], ['Mortgage years', N], ['Extra payment per year', X], ['Years with extra payments', k]],
    parts: [
      { w: 5, text: `What is the value today of the ${n(G, 0)} DKK they want in ${Y} years, using ${ps(r1)} as the discount rate? Say in words what this number means.`, answers: [{ label: 'Present value of the target', value: pv, kind: 'money', mistakes: [
        { value: G / (1 + r1 * Y), msg: 'You used simple interest. Interest is earned on interest every year, so divide by (1 + r)^t.' },
        { value: G / Math.pow(1 + mr, Y), msg: 'You used the mortgage rate. The study money sits in the fund, so discount with the fund\'s return.' },
        { value: G * Math.pow(1 + r1, Y), msg: 'You moved the amount forward in time. It is already in the future, so divide, do not multiply.' }] }] },
      { w: 6, text: `The ${n(F0, 0)} DKK stays invested at ${ps(r1)}, and they pay the same amount into the fund at the end of each of the next ${Y} years. How much must they pay in each year to have ${n(G, 0)} DKK after ${Y} years?`, answers: [{ label: 'Yearly contribution', value: c, kind: 'money', mistakes: [
        { value: -F.pmt(r1, Y, 0, G), msg: `You left out the ${n(F0, 0)} DKK already in the fund. It grows too and covers part of the target.` },
        { value: -F.pmt(r1, Y, 0, G - F0), msg: `The money in the fund grows for ${Y} years. Subtract its future value, not today's amount.` },
        { value: (G - grown) / Y, msg: 'You divided what is missing by the number of years. The payments earn interest too, so use the annuity formula (PMT).' }] }] },
      { w: 5, text: `What is the normal yearly payment on the ${n(M, 0)} DKK mortgage over ${N} years at ${ps(mr)}? Show the formula and say in words what the payment covers.`, answers: [{ label: 'Yearly mortgage payment', value: P, kind: 'money', mistakes: [
        { value: M / N, msg: 'That only pays back the loan itself. Each payment must also cover the interest on the debt that is left.' },
        { value: M * (1 + mr * N) / N, msg: 'You used simple interest on the full loan. The debt falls every year, so use the annuity formula.' },
        { value: -F.pmt(r1, N, M), msg: 'You used the fund\'s return. The mortgage has its own rate.' }] }] },
      explain(5, `Without new detailed calculations: how do the extra payments of ${n(X, 0)} DKK in each of the next ${k} years change (i) the total interest paid on the mortgage and (ii) the number of years until it is paid off? Use time value of money and compounding in your answer.`, [
        'Interest is charged every year on the debt that is left. An extra payment makes the debt smaller at once, so every later year has less interest.',
        'Because interest is "interest on a balance", the saving grows over time: a krone paid back early saves interest in every remaining year (compounding works for you instead of against you).',
        `(i) Total interest falls. (ii) The normal payment stays the same, but more of it now pays off debt, so the loan ends earlier.`,
        `For example, with these numbers: without extra payments the interest is about ${n(int0, 0)} DKK over ${N} years. With them the loan is paid off after about ${s(yearsX, 1)} years and the interest is about ${n(intX, 0)} DKK.`,
        `Time value of money: paying ${n(X, 0)} DKK now "earns" the mortgage rate of ${ps(mr)} without risk, because it removes debt that would cost that rate.`]),
      explain(4, `Explain in a short paragraph why it is better to start the study savings now than in 5 years, even if their income will probably be higher later. Use compounding and the opportunity cost of capital.`, [
        'Money paid in early earns a return for more years, and the return itself earns a return (compounding). So each early krone grows into much more than a late krone.',
        `With these numbers, waiting 5 years raises the yearly payment from about ${n(c, 0)} DKK to about ${n(late, 0)} DKK, because there are only ${Y - 5} payments left and less time to grow.`,
        'Opportunity cost of capital: money that is not invested misses the return it could have earned. Waiting means giving up five years of that return.',
        'A higher income later makes saving easier, but it cannot win back the lost years of interest on interest. Starting now also spreads the effort over more years.']),
    ],
    steps: [
      { t: `The value today of one amount in the future: ${n(G, 0)} / (1 + ${r1})^${Y}`, x: `=PV(${r1}, ${Y}, 0, -${G})`, v: n(pv) },
      { t: `The money already in the fund grows by itself: ${n(F0, 0)} × (1 + ${r1})^${Y}`, x: `=FV(${r1}, ${Y}, 0, -${F0})`, v: n(grown) },
      { t: `The yearly payments only have to cover the rest of the target (${n(G, 0)} − ${n(grown)}). Solve the annuity for the payment`, x: `=-PMT(${r1}, ${Y}, -${F0}, ${G})`, v: n(c) },
      { t: `The mortgage is the present value of ${N} equal payments: payment = ${n(M, 0)} × ${mr} / (1 − (1 + ${mr})^(−${N}))`, x: `=-PMT(${mr}, ${N}, ${M})`, v: n(P) },
    ],
  };
}

// A bond issue and a share with two growth stages, then a fall in interest rates (spring 2026, problem 3).
function bondTwoStage(r) {
  const f = firm(r), T = r.int(5, 15), c = r.step(0.02, 0.06, 0.002), y = +(c + r.pick([-0.012, -0.008, -0.006, 0.006, 0.008, 0.012])).toFixed(4), y2 = +(y - r.pick([0.006, 0.008, 0.01])).toFixed(4);
  const P1 = bond(c, y, T), P2 = bond(c, y2, T);
  const D0 = r.step(2, 8, 0.25), g1 = r.step(0.05, 0.1, 0.005), k = r.pick([2, 3, 4]), g2 = r.step(0.015, 0.03, 0.005), R = r.step(0.07, 0.1, 0.005);
  const divs = Array.from({ length: k }, (_, i) => D0 * Math.pow(1 + g1, i + 1)), Dn1 = divs[k - 1] * (1 + g2), Pk = Dn1 / (R - g2);
  const pvDivs = sum(divs.map((d, i) => d / Math.pow(1 + R, i + 1))), V = pvDivs + Pk / Math.pow(1 + R, k), mkt = Math.round(V * r.pick([0.8, 0.88, 0.94, 1.07, 1.15, 1.25]));
  const prem = P1 > 1000;
  return {
    title: 'A bond issue and a share with two growth stages', pool: 'bond-two-stage', lectures: [3],
    H: [
      [`A bond pays a coupon every year and the face value at the end. Its price is the value today of all these payments. In Excel: <code>=-PV(yield, years, coupon, face value)</code>. Then compare the price with 1,000.`,
        `Coupon = ${ps(c)} × 1,000 = ${n(c * 1000)} · rate to discount with = the yield of ${ps(y)} · years = ${T} · face value = 1,000. The coupon rate sets the payment, the yield is the discount rate.`, [0]],
      [`The growth changes after ${k} years, so this is <b>two-stage growth</b>. (1) Work out each dividend in the fast years. (2) At the end of year ${k}, use the growth model for the price then: P${k} = D${k + 1} / (R − g). (3) Discount everything back to today.`,
        `D0 = ${n(D0)} (just paid, so it is not part of the value) · fast growth = ${ps(g1)} for years 1 to ${k} · slow growth = ${ps(g2)} after that · R = ${ps(R)}. The market price of ${n(mkt, 0)} is not used in the calculation.`, [1, 2, 3]],
      [`Is your value above or below the market price? Which one is "right" depends on whose forecast you trust.`, `The model needs D0, g and R. Which of these are guesses about the future?`, `Name at least two reasons. Think of growth forecasts, the required return, and news the market may know.`],
      [`The bond's coupons are fixed. What happens to the value today of fixed payments when the discount rate falls?`, `Shareholders' required return also depends on interest rates (think of Rf in the CAPM). What does a lower R do to P = D1 / (R − g)?`, `If borrowing is cheaper now, what does that mean for the choice between new debt and new shares?`],
    ],
    intro: `<p>${f} wants to expand and must choose between a new bond issue and selling new shares. Before the board meeting the finance manager wants to know how investors would price the bond and how the stock market values the shares today.</p>
<ul><li>Bond: face value 1,000 DKK, fixed coupon of ${ps(c)} paid once a year, ${T} years to maturity.</li><li>Investors require a yield to maturity of ${ps(y)} on similar bonds.</li><li>The share has <b>just paid</b> a dividend of ${n(D0)} DKK.</li><li>Dividends are expected to grow by ${ps(g1)} per year for the next ${k} years and by ${ps(g2)} per year after that, for ever.</li><li>Shareholders require ${ps(R)} per year (from the CAPM).</li><li>The share trades at ${n(mkt, 0)} DKK today.</li></ul>`,
    data: [['Face value', 1000], ['Coupon rate', ps(c)], ['Years to maturity', T], ['Required yield', ps(y)], ['Dividend just paid (D0)', D0], ['Fast growth', ps(g1)], ['Years of fast growth', k], ['Growth after that', ps(g2)], ['Required return on equity', ps(R)], ['Market price of the share', mkt]],
    parts: [
      { w: 7, text: `Calculate the price of the bond today. Is it trading at a discount, at par or at a premium? Explain why.`, answers: [{ label: 'Bond price', value: P1, kind: 'money', mistakes: [
        { value: bond(y, c, T), msg: 'You swapped the coupon rate and the yield. The coupon rate decides the yearly payment. The yield is the rate you discount with.' },
        { value: -F.pv(y, T, c * 1000, 0), msg: 'You valued only the coupons. The bond also pays back 1,000 at the end, so add its present value.' },
        { value: 1000 / Math.pow(1 + y, T), msg: 'You valued only the 1,000 at the end. Add the present value of the coupons.' }] }] },
      { w: 8, text: `Use a dividend model with two growth stages to value one share. Show clearly how you handle the two stages.`, answers: [{ label: 'Value of one share', value: V, kind: 'money', mistakes: [
        { value: pvDivs + Pk, msg: `The price P${k} is a value at the end of year ${k}. Discount it ${k} years back to today.` },
        { value: pvDivs + divs[k - 1] / (R - g2) / Math.pow(1 + R, k), msg: `The growth model needs the NEXT dividend: P${k} = D${k + 1} / (R − g), with D${k + 1} = D${k} × (1 + ${ps(g2)}).` },
        { value: D0 * (1 + g2) / (R - g2), msg: 'You used the slow growth from the start. The first dividends grow at the higher rate, so value them one by one.' },
        { value: pvDivs + Pk / Math.pow(1 + R, k) + D0, msg: 'D0 was just paid. A buyer today does not get it, so leave it out.' }] }] },
      explain(5, `Compare your value with the market price of ${n(mkt, 0)} DKK. Does the share look undervalued, fairly valued or overvalued under the model? Give at least two reasons why the market price can differ from the model value.`, [
        `Model value about ${n(V)} DKK against a market price of ${n(mkt, 0)} DKK: the share looks ${V > mkt * 1.02 ? 'undervalued (cheap)' : V < mkt * 0.98 ? 'overvalued (expensive)' : 'fairly valued'}.`,
        'The model is only as good as its inputs. The market may expect other growth rates, for a longer or shorter time.',
        'Investors may use another required return, for example because they see more or less risk, or because interest rates have changed.',
        'The market may know things the model leaves out (new contracts, competition, management), or prices can move for a while on mood and trading.',
        'A small change in R − g changes the terminal price a lot, so the model value itself is uncertain.']),
      explain(5, `Interest rates fall, so investors now require only ${ps(y2)} on similar bonds. The firm's business risk and growth do not change. What happens to (i) the price of existing bonds and (ii) the value of the shares? Why does this matter when choosing between more debt and more equity?`, [
        `(i) The coupons are fixed, so they are now discounted at a lower rate. Their value today rises: the bond price goes up, here from about ${n(P1)} to about ${n(P2)} DKK.`,
        '(ii) A lower risk-free rate usually lowers the required return on equity too (CAPM: R = Rf + β × premium). With a smaller R − g, the share value rises.',
        'For the firm, borrowing becomes cheaper: new bonds can be sold with a lower coupon, and interest is also tax-deductible.',
        'A higher share price means fewer new shares must be sold to raise the same money, so equity also gets cheaper. The choice should compare the cost of both after the change, and keep in mind that more debt adds financial risk.']),
    ],
    steps: [
      { t: `The bond price is the value today of a coupon of ${n(c * 1000)} for ${T} years plus 1,000 at the end, discounted at ${ps(y)}`, x: `=-PV(${y}, ${T}, ${xl(c * 1000)}, 1000)`, v: `${n(P1)} (${prem ? 'premium: the coupon is higher than the yield' : 'discount: the coupon is lower than the yield'})` },
      { t: `Fast-growth years. Each dividend is the one before × (1 + ${g1}): ${divs.map((d, i) => `D${i + 1} = ${n(d, 4)}`).join(', ')}. Their value today: ${divs.map((d, i) => `${n(d, 4)}/${s(1 + R, 4)}^${i + 1}`).join(' + ')}`, v: n(pvDivs) },
      { t: `After year ${k} the dividend grows by ${ps(g2)} for ever. D${k + 1} = ${n(divs[k - 1], 4)} × (1 + ${g2}) = ${n(Dn1, 4)}; price at the end of year ${k}: P${k} = D${k + 1} / (${R} − ${g2})`, v: n(Pk) },
      { t: `Discount P${k} back ${k} years and add the dividends: value = ${n(pvDivs)} + ${n(Pk)} / ${s(1 + R, 4)}^${k}`, v: n(V) },
    ],
  };
}

// A call option on a listed share, priced with Black–Scholes from given d1, d2, N(d1) and N(d2) (spring 2026, problem 4).
function callOption(r) {
  const who = person(r), f = firm(r), S = r.step(60, 400, 5), K = Math.round(S * r.pick([0.9, 0.95, 1.05, 1.1]) / 5) * 5, T = r.pick([0.25, 0.5, 0.75, 1]), rf = r.step(0.01, 0.04, 0.005), sig = r.step(0.2, 0.45, 0.05);
  const b = bs(S, K, rf, sig, T), d1 = +b.d1.toFixed(2), d2 = +b.d2.toFixed(2), N1 = +F.normsdist(d1).toFixed(4), N2 = +F.normsdist(d2).toFixed(4);
  const disc = Math.exp(-rf * T), C = S * N1 - K * disc * N2, pay = Math.max(S - K, 0), months = Math.round(T * 12);
  const where = S > K ? 'in the money' : S < K ? 'out of the money' : 'at the money', what = r.pick(['a new product launch', 'a big export order', 'a new marketing campaign', 'a cost-cutting plan']);
  return {
    title: 'Call options instead of shares', pool: 'call-option', lectures: [9, 8],
    H: [
      [`A European call on a share without dividends is priced with <b>Black–Scholes</b>: C = S × N(d1) − K × e^(−rT) × N(d2). Here d1, d2 and the N values are given, so you only have to put the numbers in.`,
        `S (share price) = ${n(S, 0)} · K (exercise price) = ${n(K, 0)} · r = ${ps(rf)} · T = ${s(T, 2)} years · N(d1) = ${s(N1, 4)} · N(d2) = ${s(N2, 4)}. e^(−rT) is <code>=EXP(-r*T)</code> in Excel.`, [0, 1]],
      [`A call pays the share price minus the exercise price if that is positive, and nothing if it is not: payoff = max(S − K, 0). Compare it with the option price from the part before.`,
        `S today = ${n(S, 0)} · K = ${n(K, 0)}. In the money means using the option today would pay something.`, [2, 3]],
      [`Count the money each strategy needs at the start: shares cost the share price each, call options cost the option price each.`,
        `100 shares × ${n(S, 0)} · 100 calls × the call price you found.`, [4]],
      [`With shares you own the whole price. With calls you only pay for the right to the upside. What is the most you can lose in each case?`, `Compare how many krone the investment moves when the share price moves by 10%.`, `Use the words initial investment, upside and risk of loss.`],
      [`An option holder can walk away when things go badly. What do bigger swings do to the good outcomes and to the bad ones?`, `More time means more chances for the share price to move up. It also delays paying the exercise price.`],
      [`Think of a firm that must buy oil or sell goods in dollars in a few months. Which price or rate could hurt it?`, `A call caps a price you must pay. A put sets a floor under a price you receive. Why do shareholders care about steadier cash flows?`],
    ],
    intro: `<p>${who} has followed ${f} for some time and thinks the share price may rise during the next year because of ${what}. ${who} does not want to put a large amount into the shares directly. A broker suggests buying call options instead.</p>
<p>Use Black–Scholes with continuous compounding. The share pays no dividend before the option expires.</p>
<ul><li>Share price today: S = ${n(S, 0)} DKK.</li><li>European call with exercise price K = ${n(K, 0)} DKK.</li><li>Time to expiry: T = ${s(T, 2)} years (${months} months).</li><li>Risk-free rate, continuously compounded: r = ${ps(rf)} per year.</li><li>Volatility of the share: σ = ${ps(sig)} per year.</li><li>For these inputs: d1 = ${s(d1, 2)} and d2 = ${s(d2, 2)}, so N(d1) = ${s(N1, 4)} and N(d2) = ${s(N2, 4)}.</li></ul>`,
    data: [['Share price (S)', S], ['Exercise price (K)', K], ['Years to expiry (T)', T], ['Risk-free rate (r)', ps(rf)], ['Volatility (σ)', ps(sig)], ['d1', d1], ['d2', d2], ['N(d1)', N1], ['N(d2)', N2]],
    parts: [
      { w: 8, text: 'Use the Black–Scholes formula to find the price of one call option. Show the formula with the numbers put in.', answers: [{ label: 'Call price', value: C, kind: 'money', mistakes: [
        { value: S * N1 - K * N2, msg: 'You did not discount the exercise price. It is paid at expiry, so use K × e^(−rT) × N(d2).' },
        { value: S * N2 - K * disc * N1, msg: 'You swapped N(d1) and N(d2). N(d1) goes with the share price, N(d2) with the exercise price.' },
        { value: S * d1 - K * disc * d2, msg: 'Use the probabilities N(d1) and N(d2), not d1 and d2 themselves.' },
        { value: C + K * disc - S, msg: 'That is the value of a put (from put–call parity). The question asks for a call.' }] }] },
      { w: 6, text: `Is the call in the money, at the money or out of the money? If it expired today, what would it pay per option? How much of the price is more than that payoff, and why does the option cost more?`, answers: [
        { label: 'Payoff if it expired today', value: pay, kind: 'money', mistakes: [{ value: K - S, msg: 'A call pays share price minus exercise price (S − K), and never less than 0.' }, { value: S - K, msg: 'A call is a right, not a duty. If S − K is negative it is not used, so the payoff is 0.' }] },
        { label: 'Option price minus that payoff', value: C - pay, kind: 'money', mistakes: [{ value: pay - C, msg: 'Take the option price minus the payoff.' }] }] },
      { w: 3, text: `${who} compares (i) buying 100 shares today with (ii) buying 100 call options. How much money does each strategy need today?`, answers: [
        { label: 'Cost of 100 shares', value: 100 * S, kind: 'money', mistakes: [] },
        { label: 'Cost of 100 calls', value: 100 * C, kind: 'money', mistakes: [{ value: 100 * K, msg: 'You pay the option price now. The exercise price is only paid later, and only if the option is used.' }] }] },
      explain(5, `Explain how the two strategies differ in (i) the money needed at the start, (ii) the possible gain and (iii) the risk of loss.`, [
        `(i) The shares need about ${n(100 * S, 0)} DKK, the calls only about ${n(100 * C, 0)} DKK. That is why options are called a way to get exposure with less money (leverage).`,
        '(ii) Both gain when the share price rises. Per krone invested the calls gain much more in percent, but a call only starts to pay when the share ends above the exercise price, and the price paid must be earned back first.',
        '(iii) With shares you lose gradually when the price falls, and you keep the shares. With calls you can lose the whole price paid if the share ends below the exercise price, but never more than that.',
        'So the calls are riskier per krone invested, even though the amount at risk is smaller.']),
      explain(4, 'Explain how the call price changes when (i) the volatility σ rises and (ii) the time to expiry T gets longer, all else the same. Link your answer to the idea of "optionality" (a right, not a duty).', [
        '(i) Higher volatility makes very high and very low share prices more likely. The holder gains from the high ones and walks away from the low ones, so the call is worth more.',
        '(ii) A longer time gives the share more time to move up, and the exercise price is paid later (its value today is lower). Both make the call worth more.',
        'Optionality: the holder has a right, not a duty. Losses are capped at the price paid, but gains are not capped. More uncertainty therefore helps the holder.']),
      explain(4, 'Describe one way a company that is not a bank could use call or put options on a currency or a commodity to manage risk, and why that can be good for its shareholders.', [
        'Example: an airline buys call options on jet fuel. If fuel gets expensive, the calls pay out and cap the cost. If fuel gets cheap, the airline lets the calls expire and buys cheaply.',
        'Or: an exporter that will receive dollars buys put options on dollars, which set a lowest exchange rate it will get.',
        'Steadier cash flows make financial trouble less likely and let the firm keep investing in good projects in bad years. That protects the value of the shares.',
        'Hedging does not raise expected profit by itself, and the options cost a premium, so it is like buying insurance.']),
    ],
    steps: [
      { t: `Discount factor for the exercise price: e^(−${rf} × ${s(T, 2)})`, x: `=EXP(-${rf}*${T})`, v: s(disc, 4) },
      { t: `Put the numbers into C = S × N(d1) − K × e^(−rT) × N(d2) = ${n(S, 0)} × ${s(N1, 4)} − ${n(K, 0)} × ${s(disc, 4)} × ${s(N2, 4)}`, x: `=${S}*${N1}-${K}*EXP(-${rf}*${T})*${N2}`, v: n(C) },
      { t: `S = ${n(S, 0)} and K = ${n(K, 0)}, so the call is ${where}. Payoff if it expired today = max(${n(S, 0)} − ${n(K, 0)}, 0)`, x: `=MAX(${S}-${K},0)`, v: n(pay) },
      { t: `The rest of the price is time value: the chance that the share rises further before expiry. Option price − payoff today = ${n(C)} − ${n(pay)}`, v: n(C - pay) },
      { t: `Money needed today: 100 shares × ${n(S, 0)} = ${n(100 * S, 0)}; 100 calls × ${n(C)}`, x: `=100*${xl(C)}`, v: n(100 * C) },
    ],
  };
}

const LEC = { 1: L1, 2: L2, 3: L3, 4: L4, 5: L5, 6: L6, 7: L7, 8: L8, 9: L9 };
const ids = (lec, list) => list.split(' ').map((id) => [lec, id]);
const CASES = {
  T: { title: 'Short cases: accounts and the time value of money', must: [1, 2], list: [...ids(1, 'income cf-identity ratios dupont tobin lump solve-r solve-t simple-compound'), ...ids(2, 'savings missing-cf ear growing perpetuity changing-rate fee-loan balloon')] },
  V: { title: 'Short cases: bonds and shares', must: [3], list: ids(3, 'bond-semi pull-to-par rate-risk ytm zeros fisher gordon gordon-solve changing-r') },
  I: { title: 'Short cases: investment rules', must: [4], list: ids(4, 'npv-irr payback pi crossover aar npv-operating multiple-irr') },
  R: { title: 'Short cases: risk, return and the cost of capital', must: [5, 6], list: [...ids(5, 'mean-sd geometric real-premium holding-return scenario portfolio-scenario mix-riskfree two-assets capm-solve'), ...ids(6, 'wacc wacc-solve cost-of-equity cost-of-debt wacc-market project-hurdle flotation risk-adjusted')] },
  S: { title: 'Short cases: debt and the value of the firm', must: [7], list: ids(7, 'break-even-ebit homemade mm2-no-tax unlevered-value tax-shield mm2-tax') },
  O: { title: 'Short cases: hedging and options', must: [8, 9], list: [...ids(8, 'forward-hedge futures option-profit hedge-with-options synthetic-forward swap'), ...ids(9, 'intrinsic parity-put parity-solve parity-monthly arbitrage binomial executive-options')] },
};
// Explanation questions for the short-case problems, by lecture: [question, key points, hints].
const CONCEPT = {
  1: [
    ['A firm shows a good net income but still runs out of cash. Explain in your own words how that can happen, and why finance looks at cash flows.', ['Net income contains items that are not cash. Depreciation is a cost with no payment, and a sale on credit counts as income before the customer has paid.', 'Cash also goes to things that are not costs in the income statement: new machines, more inventory, paying back loans.', 'Wages, suppliers and lenders are paid with cash, not with accounting profit. That is why value in finance is built on cash flows.'],
      [`Think of a sale where the customer pays three months later. When does it count as income, and when does the money arrive?`, `Which payments never show up as a cost in the income statement? Think of buying a machine.`]],
    ['Explain in your own words why 1,000 DKK today is worth more than 1,000 DKK in five years, and what "discounting" means.', ['Money you have today can be invested and earns interest, so it grows to more than 1,000 DKK in five years.', 'Turned around: to have 1,000 DKK in five years you need less than 1,000 DKK today. That smaller amount is the present value.', 'Discounting is this calculation: divide the future amount by (1 + r) for each year you wait. A higher rate or a longer wait gives a lower value today.'],
      [`What could you do with the money during the five years if you had it now?`, `Discounting is compounding turned around. Which way does the value go when the rate is higher?`]],
  ],
  2: [
    ['Explain in your own words what an annuity is, and why you cannot just add up its payments to find what it is worth today.', ['An annuity is a row of equal payments at equal distances for a fixed number of periods, for example a loan repayment or a pension.', 'The payments come at different times. A payment far in the future is worth less today than one that comes soon.', 'So each payment must be discounted before you add them. The annuity formula (PV in Excel) does this in one step.'],
      [`Give an example from daily life with the same payment every month.`, `Is the last payment worth as much today as the first one?`]],
    ['Explain in your own words why the effective annual rate is the right number for comparing two loans.', ['Banks quote rates in different ways, for example per year with monthly compounding or with quarterly compounding.', 'When interest is added more often, interest is charged on interest during the year, so the true yearly cost is higher than the quoted rate.', 'The effective annual rate turns every offer into the same measure: what you really pay over one year. Only then can the offers be compared.'],
      [`Two loans both say 12%. One adds interest once a year and the other every month. Do they cost the same?`, `What does the effective annual rate measure?`]],
  ],
  3: [
    ['Explain in your own words why bond prices fall when interest rates rise, and which bonds are hit the hardest.', ['A bond pays fixed amounts. Its price is the value today of these amounts.', 'When the market rate rises, the same payments are discounted harder, so they are worth less today and the price falls.', 'Bonds with a long time to maturity (and low coupons) are hit hardest, because most of their money comes far in the future.'],
      [`The payments of the bond do not change. What does change when the market rate goes up?`, `Is a payment in 20 years or a payment in 2 years more sensitive to the discount rate?`]],
    ['Explain in your own words what the dividend growth model assumes, and when it cannot be used.', ['It says a share is worth the value today of all its future dividends.', 'It assumes the dividend grows at the same rate g for ever, and that the required return R stays the same.', 'It only works when R is larger than g. It also fits badly for firms that pay no dividend or whose growth changes over time. Then you value the first years one by one.'],
      [`Look at the formula P = D1 / (R − g). What does it need to stay the same for ever?`, `What happens to the formula if g is as large as R?`]],
  ],
  4: [
    ['Explain in your own words why the NPV is seen as the best investment rule, and name one weakness of the payback rule and one of the IRR.', ['The NPV measures in money how much value a project adds for the owners. It uses all cash flows and the time value of money.', 'Payback ignores everything after the cut-off date and, in its simple form, does not discount.', 'The IRR can rank projects wrongly when only one can be chosen, and it can give several answers or none when the cash flows change sign more than once.'],
      [`Which of the three rules gives an answer in money?`, `What does payback do with a large cash flow in the last year?`]],
    ['Explain in your own words what the discount rate in an NPV calculation stands for, and what happens to the NPV of a normal project when the rate rises.', ['The discount rate is the return investors could expect from another investment with the same risk (the opportunity cost of capital).', 'A riskier project needs a higher rate.', 'A normal project costs money first and pays back later. A higher rate makes the later cash flows worth less today, so the NPV falls. At the IRR it is exactly zero.'],
      [`What else could the owners do with their money?`, `The cost comes today and the income later. Which of the two is changed by the discount rate?`]],
  ],
  5: [
    ['Explain in your own words the difference between systematic and unsystematic risk, and which of the two investors are paid for.', ['Unsystematic risk belongs to one firm or one industry, for example a failed product or a strike.', 'Systematic risk hits almost all firms at once, for example a recession or a change in interest rates.', 'Unsystematic risk disappears when you hold many different shares, so nobody pays you for carrying it. Only systematic risk, measured by beta, gives a higher expected return.'],
      [`Give one example of bad news that hits one firm only and one that hits the whole market.`, `Which of the two kinds of risk can you get rid of without any cost? Would anybody pay you for carrying it?`]],
    ['Explain in your own words why a portfolio of many shares has less risk than the average risk of the single shares.', ['The shares do not move in the same way at the same time. When one has a bad year, another may have a good one.', 'These ups and downs partly cancel out, so the portfolio moves less than its parts. The effect is stronger when the shares move less together (low correlation).', 'It has a limit: the risk of the whole market stays, however many shares you hold.'],
      [`What happens in a portfolio when one share falls and another rises in the same year?`, `Can you remove all risk by adding more and more shares?`]],
  ],
  6: [
    ['Explain in your own words what the WACC measures, and when it is the right discount rate for a new project.', ['The WACC is the average return the firm must give its lenders and its shareholders, weighted by how much each of them finances.', 'The cost of debt is taken after tax, because interest is deducted before tax.', 'It is the right rate only for projects with the same risk as the firm\'s existing business. A riskier project needs a higher rate, a safer one a lower rate.'],
      [`An average of which costs, and with which weights?`, `What goes wrong if a safe firm uses its WACC for a very risky project?`]],
    ['Explain in your own words why debt is usually cheaper than equity, and why that does not mean a firm should use only debt.', ['Lenders are paid before shareholders and often have security, so they carry less risk and accept a lower return. Interest is also deducted before tax.', 'But more debt makes the shares riskier, so shareholders require more. The cheap debt is partly paid for by more expensive equity.', 'With a lot of debt the risk of financial trouble grows, and that has real costs.'],
      [`Who is paid first if the firm gets into trouble?`, `What happens to the risk of the shares when the firm has to pay more interest every year?`]],
  ],
  7: [
    ['Explain in your own words why the cost of equity rises when a firm borrows, and why the value of the firm still does not fall in the world of Modigliani and Miller.', ['Interest must be paid first, in good and in bad years. What is left for the shareholders therefore swings more, so they require a higher return.', 'At the same time a larger part of the firm is financed with cheaper debt.', 'Without taxes the two effects cancel out exactly: the WACC and the firm value stay the same. With taxes the value even rises by the tax shield, t × D.'],
      [`Compare what is left for the shareholders in a good year and in a bad year, with and without interest payments.`, `More expensive equity, but more of the cheap debt. What does that do to the average?`]],
    ['Explain in your own words what the interest tax shield is, and what limits the use of debt in real life.', ['Interest is deducted before tax. A firm with debt therefore pays less tax than the same firm without debt.', 'The value today of these tax savings is the tax shield. With permanent debt it is t × D.', 'In real life more debt also raises the risk of financial distress and bankruptcy, and those costs grow with debt. Firms weigh the tax saving against these costs (the trade-off theory).'],
      [`Compare the tax bill of two equal firms, one with interest costs and one without.`, `What can happen to a firm with very high interest payments in a bad year?`]],
  ],
  8: [
    ['Explain in your own words the difference between hedging with a forward and hedging with an option.', ['A forward fixes the price today for a deal in the future. Both sides must go through with it, so you are protected against a bad price but you also give up a good one.', 'An option is a right and not a duty. It protects against the bad outcome and lets you keep the good one.', 'That is why a forward costs nothing at the start, while an option has a price (the premium) that is paid whatever happens.'],
      [`With which of the two contracts can you walk away?`, `Which of the two costs money at the start, and why?`]],
    ['Explain in your own words why hedging does not make a company earn more on average, but can still be good for it.', ['A hedge is a fair deal. Sometimes the firm gains on it and sometimes it loses, so on average the profit is about the same (or a little lower because of costs).', 'What changes is the uncertainty: the firm knows its price, its exchange rate or its interest rate in advance.', 'More stable cash flows make planning easier and lower the risk of financial trouble. Hedging works like insurance.'],
      [`Think of insurance on a house. Does it make you richer on average?`, `What is a company able to do when it knows its costs or its income in advance?`]],
  ],
  9: [
    ['Explain in your own words why an option can never be worth less than zero to its owner, and why more volatility makes an option worth more.', ['An option is a right and not a duty. If using it would lose money, the owner simply does not use it. So the payoff is never below zero.', 'Larger price swings make the good outcomes better, while the bad outcome stays the same: the option is left unused.', 'The gain can grow but the loss cannot, so a more volatile share makes both calls and puts worth more.'],
      [`What does the owner of an option do when using it would lose money?`, `Compare a share that can end at 90 or 110 with one that can end at 50 or 150, with an exercise price of 100.`]],
    ['Explain put–call parity in your own words. Which two packages give the same payoff at expiry?', ['Package 1: one share plus a put on it. Package 2: a call plus the exercise price saved at the risk-free rate.', 'At expiry both are worth the share price if it ends above the exercise price, and the exercise price if it ends below.', 'Two things with the same payoff must cost the same today: S + P = C + PV(E). If not, you could buy the cheap package, sell the expensive one and earn money without risk (arbitrage).'],
      [`Take a share plus a put. What is that worth at expiry if the share ends low? And if it ends high?`, `If two packages always pay the same, what must be true about their prices today?`]],
  ],
};

function shortCases(r, g) {
  const G = CASES[g], rest = r.shuffle(G.list), first = G.must.map((l) => rest.find((c) => c[0] === l)), order = [...first, ...rest.filter((c) => !first.includes(c))];
  const cases = []; let rows = 0, ans = 0;
  for (const [lec, id] of order) {
    if (cases.length === 3) break;
    const ex = LEC[lec].exercises.find((e) => e.id === id).gen(r);
    if (rows + ex.data.length + 1 > 30 || ans + ex.answers.length > 10) continue;
    cases.push({ lec, id, ex }); rows += ex.data.length + 1; ans += ex.answers.length;
  }
  const parts = [], steps = [], data = []; let intro = `<p>This problem has ${['', 'one short case', 'two short cases', 'three short cases'][cases.length]}. The cases have nothing to do with each other. Take them one at a time.</p>`;
  cases.forEach(({ ex: ex0 }, i) => {
    // The case's data starts below a "Case (x)" row, so cell references in its formulas move down by the same number of rows.
    const off = data.length + 1, shift = (x) => x.replace(/\b([A-H])(\d+)\b/g, (_, c, rw) => c + (+rw + off));
    const ex = { ...ex0, steps: ex0.steps.map((st) => (st.x ? { ...st, x: shift(st.x) } : st)) };
    const L = 'abc'[i], m = ex.text.match(/^([\s\S]+)<p>((?:(?!<p>)[\s\S])*\?)\s*<\/p>\s*$/);
    const story = m ? m[1] : ex.text, ask = m ? m[2] : `Calculate: ${ex.answers.map((a) => a.label).join('; ')}.`;
    intro += `<p><b>Case (${L})</b></p>${story}`;
    const calc = ex.steps.filter((st) => st.x || st.v);
    parts.push({ w: 3 + 1.5 * ex.answers.length, text: `<b>Case (${L}).</b> ${ask}`,
      answers: ex.answers.map((a) => ({ label: a.label, value: a.value, kind: a.kind, dp: a.dp, mistakes: (a.mistakes || []).filter((x) => isFinite(x.value)) })),
      hints: [ex.answers[0].hints[0], ex.answers[0].hints[1], `Set it up like this and do the calculation yourself:${mask(stepList(calc.length ? calc : ex.steps), ex.answers.slice(0, -1))}`] });
    data.push([`Case (${L})`], ...ex.data);
    ex.steps.forEach((st0, j) => {
      // A step result that is not a number (for example "EURIBOR + 0.5%") moves into the text, so every result starts with a number.
      const st = st0.v != null && !/^[-−]?\d/.test(String(st0.v)) ? { t: `${st0.t}: ${st0.v}`, ...(st0.x ? { x: st0.x } : {}) } : st0;
      steps.push(j === 0 ? { ...st, t: `<b>Case (${L}).</b> ${st.t}` } : st);
    });
  });
  const [q, model, hints] = r.pick(CONCEPT[r.pick(cases).lec]);
  parts.push({ ...explain(4, q, model), hints });
  return { title: G.title, pool: 'short-' + g, cases: cases.map((c) => c.id), lectures: [...new Set(cases.map((c) => c.lec))].sort(), intro, data, parts, steps };
}

// ---------------------------------------------------------------- assembling an exam
// Six subject groups. An exam takes each group at most once, so its problems always come from different lectures.
const byWeight = (r, list) => { let u = r.next() * sum(list.map((x) => x[0])); for (const x of list) { u -= x[0]; if (u < 0) return x[1]; } return list[list.length - 1][1]; };
const GROUPS = {
  T: (r) => byWeight(r, [[0.15, retirement], [0.15, loan], [0.2, pensionMonthly], [0.2, familyPlan], [0.3, (q) => shortCases(q, 'T')]])(r),
  V: (r) => byWeight(r, [[0.2, valuation], [0.25, bondTwoStage], [0.2, capmGordon], [0.15, ytmWacc], [0.2, (q) => shortCases(q, 'V')]])(r),
  I: (r) => byWeight(r, [[0.3, capbud], [0.25, uncertainProject], [0.2, waccNpv], [0.25, (q) => shortCases(q, 'I')]])(r),
  R: (r) => byWeight(r, [[0.4, capmProblem], [0.6, (q) => shortCases(q, 'R')]])(r),
  S: (r) => byWeight(r, [[0.25, mmTax], [0.2, mmSwap], [0.25, betaWacc], [0.3, (q) => shortCases(q, 'S')]])(r),
  O: (r) => byWeight(r, [[0.3, optionProblem], [0.3, callOption], [0.4, (q) => shortCases(q, 'O')]])(r),
};
const GROUP_WEIGHT = { T: 1, V: 1, I: 1, R: 1, S: 0.9, O: 0.8 };

export function buildExam(seed) {
  const r = rng(seed), style = r.chance(0.5) ? 2025 : 2024, count = style === 2025 ? 3 : 4;
  let left = Object.keys(GROUP_WEIGHT); const chosen = [];
  while (chosen.length < count) { const g = byWeight(r, left.map((x) => [GROUP_WEIGHT[x], x])); chosen.push(g); left = left.filter((x) => x !== g); }
  const calc = Object.keys(GROUP_WEIGHT).filter((g) => chosen.includes(g)).map((g, i) => {
    const pr = hinted(GROUPS[g](r));
    pr.points = style === 2025 && i === 2 ? 30 : 25; pr.kind = g; allot(pr.parts, pr.points);
    return pr;
  });
  const problems = style === 2025 ? [mcProblem(r, 20, [...new Set(calc.flatMap((pr) => pr.lectures))]), ...calc] : calc;
  return { seed, style, lectures: [...new Set(problems.flatMap((pr) => pr.lectures))].sort(), problems };
}
