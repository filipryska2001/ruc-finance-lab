// Lecture 1: financial statements (Ch 3) and the time value of a single sum (Ch 4).
import { n, s, p, ps } from '../core.js';
import { firm, person, withHints } from './h.js';

const recap = `
<h3>Chapter 3: Financial statements and cash flow</h3>
<div class="formulas">
  <div><b>Equity</b> = Total assets − Total liabilities (market value of equity can't go below 0: max(TA − TL, 0))</div>
  <div><b>Income statement</b>: Sales − COGS − SG&amp;A − Depreciation = <b>EBIT</b>; EBIT − Interest = <b>EBT</b>; EBT − Taxes = <b>Net income</b>. Taxes = 0 when EBT &lt; 0 (no carry-back).</div>
  <div><b>Operating cash flow</b>: OCF = EBIT + Depreciation − Taxes</div>
  <div><b>Net working capital</b>: NWC = Current assets − Current liabilities, ΔNWC = NWC<sub>t</sub> − NWC<sub>t−1</sub></div>
  <div><b>Net capital spending</b> = Ending net fixed assets − Beginning net fixed assets + Depreciation</div>
  <div><b>Cash flow identity</b>: CF from assets = OCF − Net capital spending − ΔNWC = CF to creditors + CF to shareholders</div>
  <div>CF to creditors = Interest − Net new borrowing; CF to shareholders = Dividends − Net new equity</div>
</div>
<h3>Ratios and Du Pont</h3>
<div class="formulas">
  <div>Current = CA/CL; Quick = (CA − Inventory)/CL; Cash ratio = Cash/CL</div>
  <div>Total asset turnover = Sales/TA; Inventory turnover = COGS/Inventory; Receivables turnover = Sales/Receivables</div>
  <div>Total debt ratio = (TA − TE)/TA; D/E = TD/TE; Equity multiplier = TA/TE = 1 + D/E; Times interest earned = EBIT/Interest</div>
  <div>Profit margin = NI/Sales; ROA = NI/TA; ROE = NI/TE</div>
  <div><b>Du Pont</b>: ROE = Profit margin × Total asset turnover × Equity multiplier</div>
  <div><b>Tobin's Q</b> = (Market value of equity + Book value of debt) / Book value of total assets, with market value of equity = shares × price</div>
</div>
<h3>Chapter 4: Time value of a single sum</h3>
<div class="formulas">
  <div><b>Future value</b>: FV = PV × (1 + r)<sup>t</sup> &nbsp; Excel: <code>=FV(r, t, 0, -PV)</code></div>
  <div><b>Present value</b>: PV = FV / (1 + r)<sup>t</sup> &nbsp; Excel: <code>=PV(r, t, 0, -FV)</code></div>
  <div><b>Rate</b>: r = (FV/PV)<sup>1/t</sup> − 1 &nbsp; Excel: <code>=RATE(t, 0, -PV, FV)</code></div>
  <div><b>Periods</b>: t = ln(FV/PV) / ln(1 + r) &nbsp; Excel: <code>=NPER(r, 0, -PV, FV)</code></div>
  <div><b>Simple interest</b>: FV = PV × (1 + r × t). Compound interest earns interest on interest.</div>
</div>
<p class="tip">Excel's PV, FV and PMT follow a cash-flow sign convention: money you pay in is negative. Put a minus in front of PV (or the result) so the answer comes out positive.</p>
`;

const T = [0.22, 0.25, 0.28, 0.30];

const income = {
  id: 'income', title: 'Income statement: net income and OCF', ch: 'Ch 3',
  gen(r) {
    const S = r.step(400000, 1500000, 10000);
    const loss = r.chance(0.4);
    const cogs = Math.round(S * r.step(0.55, 0.72, 0.01) / 1000) * 1000;
    const sga = Math.round(S * r.step(0.08, 0.14, 0.01) / 1000) * 1000;
    const dep = Math.round(S * (loss ? r.step(0.15, 0.24, 0.01) : r.step(0.04, 0.09, 0.01)) / 1000) * 1000;
    const int = Math.round(S * r.step(0.02, 0.08, 0.01) / 1000) * 1000;
    const t = r.pick(T);
    const ebit = S - cogs - sga - dep, ebt = ebit - int, tax = Math.max(0, ebt * t), ni = ebt - tax;
    const ocf = ebit + dep - tax;
    const niWrongTax = ebt * (1 - t);
    return {
      text: `<p>${firm(r)} sold goods for ${n(S, 0)} last year. The goods cost ${n(cogs, 0)} to produce, and selling and administration cost another ${n(sga, 0)}. Depreciation on buildings and machines was ${n(dep, 0)}, and the firm paid ${n(int, 0)} in interest to its bank. The tax rate is ${ps(t)}, and there is no tax refund in a year with a loss.</p>
<p>What is EBIT, net income and operating cash flow (OCF)?</p>`,
      how: `Build the income statement from the top, one line at a time: sales minus operating costs and depreciation gives EBIT, minus interest gives the profit before tax, minus tax gives net income. Operating cash flow then starts from EBIT, adds back depreciation (no cash left the firm) and subtracts the tax actually paid.`,
      vars: `Sales = ${n(S, 0)} · COGS (cost of the goods) = ${n(cogs, 0)} · SG&amp;A (selling and administration) = ${n(sga, 0)} · depreciation = ${n(dep, 0)} · interest = ${n(int, 0)} (comes <b>after</b> EBIT) · t = ${ps(t)}${ebt < 0 ? ' · check the sign of the profit before tax before you compute tax' : ''}`,
      data: [['Sales', S], ['Cost of goods sold', cogs], ['Selling and administration', sga], ['Depreciation', dep], ['Interest paid', int], ['Tax rate', ps(t)]],
      answers: [
        { label: 'EBIT', value: ebit, kind: 'money', mistakes: [
          { value: ebit - int, msg: 'You subtracted interest. EBIT is earnings <i>before</i> interest and taxes, so interest comes after EBIT.' },
          { value: ebit + dep, msg: 'You forgot to subtract depreciation. That figure is EBITDA, not EBIT.' }] },
        { label: 'Net income', value: ni, kind: 'money', mistakes: ebt < 0 ? [
          { value: niWrongTax, msg: 'EBT is negative, so the firm pays no tax. You applied a negative tax (a refund), but the exercise says there is no carry-back.' }] : [
          { value: ebit * (1 - t), msg: 'You forgot to subtract interest before computing tax.' },
          { value: ebt, msg: 'You forgot to subtract taxes.' }] },
        { label: 'Operating cash flow (OCF)', value: ocf, kind: 'money', mistakes: [
          { value: ni + dep, msg: 'NI + depreciation also subtracts interest. In this course OCF = EBIT + depreciation − taxes: interest is a cash flow to creditors, not an operating cash flow.' },
          { value: ebit - tax, msg: 'You forgot to add back depreciation. Depreciation is a non-cash expense.' },
          { value: ebit + dep - ebit * t, msg: 'Taxes in OCF are the taxes actually paid (on EBT), not EBIT × tax rate.' }] },
      ],
      steps: [
        { t: `EBIT = Sales − COGS − SG&amp;A − Depreciation = ${n(S, 0)} − ${n(cogs, 0)} − ${n(sga, 0)} − ${n(dep, 0)}`, v: n(ebit) },
        { t: `EBT = EBIT − Interest = ${n(ebit, 0)} − ${n(int, 0)}`, v: n(ebt) },
        { t: ebt < 0 ? `EBT is negative, so taxes = 0 (no carry-back)` : `Taxes = EBT × ${ps(t)} = ${n(ebt, 0)} × ${t}`, v: n(tax) },
        { t: `Net income = EBT − Taxes`, v: n(ni) },
        { t: `OCF = EBIT + Depreciation − Taxes = ${n(ebit, 0)} + ${n(dep, 0)} − ${n(tax, 0)}`, v: n(ocf) },
        ...(ni < 0 && ocf > 0 ? [{ t: `Note: net income is negative but OCF is positive, because depreciation is a large non-cash expense and interest is a financing flow.` }] : []),
      ],
    };
  },
};

const cfIdentity = {
  id: 'cf-identity', title: 'Cash flow identity: solve for new borrowing', ch: 'Ch 3',
  gen(r) {
    const ocf = r.step(40000, 200000, 1000);
    const capex = r.chance(0.5) ? 0 : r.step(10000, 80000, 1000);
    const dnwc = r.chance(0.5) ? 0 : r.step(-10000, 20000, 1000);
    const int = r.step(10000, 60000, 1000);
    const div = r.step(10000, 60000, 1000);
    const neq = r.chance(0.7) ? 0 : r.step(5000, 30000, 1000);
    const cfa = ocf - capex - dnwc;
    const cfs = div - neq;
    // CFA = (int - B) + cfs  -> B = int + cfs - cfa
    const B = int + cfs - cfa;
    return {
      text: `<p>Last year the operations of ${firm(r)} generated a cash flow of ${n(ocf, 0)}. The firm ${capex ? `spent ${n(capex, 0)} net on new fixed assets` : 'bought no new fixed assets'}, and its net working capital ${dnwc > 0 ? `rose by ${n(dnwc, 0)}` : dnwc < 0 ? `fell by ${n(-dnwc, 0)}` : 'did not change'}. It paid ${n(int, 0)} in interest to lenders and ${n(div, 0)} in dividends to shareholders${neq ? `, and it sold new shares for ${n(neq, 0)}` : ', and it issued no new shares'}.</p>
<p>What was the cash flow from assets? How much net new long-term borrowing must the firm have done (negative means it repaid debt)?</p>`,
      how: `Use the cash flow identity: the cash the assets produce must equal the cash that goes to the two groups of investors. Cash flow from assets = OCF − net capital spending − ΔNWC, and it equals cash flow to creditors + cash flow to shareholders. Everything is known except new borrowing, which sits inside the cash flow to creditors.`,
      vars: `OCF = ${n(ocf, 0)} · net capital spending = ${n(capex, 0)} · ΔNWC = ${n(dnwc, 0)}${dnwc < 0 ? ' (a fall is negative)' : ''} · CF to shareholders = dividends ${n(div, 0)} − new equity ${n(neq, 0)} · CF to creditors = interest ${n(int, 0)} − net new borrowing (unknown)`,
      data: [['Cash flow from operations', ocf], ['Net spending on fixed assets', capex], ['Change in net working capital', dnwc], ['Interest paid', int], ['Dividends paid', div], ['New shares sold', neq]],
      answers: [
        { label: 'Cash flow from assets', value: cfa, kind: 'money', mistakes: [
          { value: ocf - capex + dnwc, msg: 'An increase in NWC uses cash, so it is subtracted: CF from assets = OCF − net capital spending − ΔNWC.' },
          { value: ocf + capex - dnwc, msg: 'Net capital spending is money spent on fixed assets, so it is subtracted from OCF.' }] },
        { label: 'Net new borrowing', value: B, kind: 'money', mistakes: [
          { value: -B, msg: 'Right size, wrong sign. CF to creditors = interest − net new borrowing, so net new borrowing = interest − CF to creditors.' },
          { value: int + div - ocf, msg: 'You used OCF instead of cash flow from assets (you left out capital spending and ΔNWC).' }] },
      ],
      steps: [
        { t: `CF from assets = OCF − Net capital spending − ΔNWC = ${n(ocf, 0)} − ${n(capex, 0)} − (${n(dnwc, 0)})`, v: n(cfa) },
        { t: `CF to shareholders = Dividends − New equity = ${n(div, 0)} − ${n(neq, 0)}`, v: n(cfs) },
        { t: `CF to creditors = CF from assets − CF to shareholders = ${n(cfa, 0)} − ${n(cfs, 0)}`, v: n(cfa - cfs) },
        { t: `CF to creditors = Interest − Net new borrowing, so Net new borrowing = ${n(int, 0)} − (${n(cfa - cfs, 0)})`, v: n(B) },
      ],
    };
  },
};

const twoYear = {
  id: 'two-year', title: 'Two balance sheets: NWC, capital spending, borrowing', ch: 'Ch 3',
  gen(r) {
    const ca1 = r.step(800, 2000, 10), cl1 = r.step(400, 1200, 10), nfa1 = r.step(2000, 6000, 10), ltd1 = r.step(1000, 3000, 10);
    const ca2 = ca1 + r.step(-100, 300, 10), cl2 = cl1 + r.step(-100, 250, 10);
    const dep = r.step(300, 900, 10);
    const nfa2 = nfa1 + r.step(-200, 800, 10);
    const ltd2 = ltd1 + r.step(-300, 500, 10);
    const int = r.step(100, 400, 5);
    const newDebt = Math.max(ltd2 - ltd1, 0) + r.step(50, 400, 10);
    const e2 = ca2 + nfa2 - cl2 - ltd2;
    const dnwc = (ca2 - cl2) - (ca1 - cl1);
    const ncs = nfa2 - nfa1 + dep;
    const nnb = ltd2 - ltd1;
    const retired = newDebt - nnb;
    const cfc = int - nnb;
    return {
      text: `<p>These are the year-end balance sheets of ${firm(r)} for the last two years (in thousands):</p>
<table class="data"><tr><th></th><th>Year 1</th><th>Year 2</th></tr>
<tr><td>Current assets</td><td>${n(ca1, 0)}</td><td>${n(ca2, 0)}</td></tr>
<tr><td>Net fixed assets</td><td>${n(nfa1, 0)}</td><td>${n(nfa2, 0)}</td></tr>
<tr><td>Current liabilities</td><td>${n(cl1, 0)}</td><td>${n(cl2, 0)}</td></tr>
<tr><td>Long-term debt</td><td>${n(ltd1, 0)}</td><td>${n(ltd2, 0)}</td></tr></table>
<p>During year 2 the firm recorded depreciation of ${n(dep, 0)}, paid ${n(int, 0)} in interest, and took out new long-term loans of ${n(newDebt, 0)}.</p>
<p>Find the owners' equity at the end of year 2, the change in net working capital, net capital spending, how much long-term debt was repaid, and the cash flow to creditors.</p>`,
      how: `Five small questions that each use one balance-sheet relationship. Equity is what is left after all liabilities. The other four compare the two years: a change is always year 2 minus year 1, and fixed assets need depreciation added back because depreciation lowered them without any sale.`,
      vars: `NWC = current assets − current liabilities (per year) · net capital spending = change in net fixed assets + depreciation (${n(dep, 0)}) · net new borrowing = change in long-term debt · new loans taken = ${n(newDebt, 0)} (gross, before repayments) · interest = ${n(int, 0)}`,
      data: [['Item', 'Year 1', 'Year 2'], ['Current assets', ca1, ca2], ['Net fixed assets', nfa1, nfa2], ['Current liabilities', cl1, cl2], ['Long-term debt', ltd1, ltd2], ['Depreciation, year 2', dep], ['Interest paid, year 2', int], ['New long-term loans, year 2', newDebt]],
      answers: [
        { label: "Owners' equity, year 2", value: e2, kind: 'money', mistakes: [{ value: ca2 + nfa2 - cl2, msg: 'Long-term debt is also a liability; subtract it too.' }] },
        { label: 'Change in NWC', value: dnwc, kind: 'money', mistakes: [{ value: -dnwc, msg: 'ΔNWC = NWC year 2 − NWC year 1 (you did it the other way round).' }] },
        { label: 'Net capital spending', value: ncs, kind: 'money', mistakes: [{ value: nfa2 - nfa1, msg: 'Add back depreciation: net fixed assets fall by depreciation, so the firm spent NFA₂ − NFA₁ + depreciation.' }, { value: nfa2 - nfa1 - dep, msg: 'Depreciation is added, not subtracted.' }] },
        { label: 'Long-term debt retired', value: retired, kind: 'money', mistakes: [{ value: nnb, msg: 'That is net new borrowing. Debt retired = new debt raised − net new borrowing.' }] },
        { label: 'Cash flow to creditors', value: cfc, kind: 'money', mistakes: [{ value: int + nnb, msg: 'New borrowing is cash flowing <i>from</i> creditors, so it is subtracted: CF to creditors = interest − net new borrowing.' }] },
      ],
      steps: [
        { t: `Equity₂ = CA₂ + NFA₂ − CL₂ − LTD₂ = ${n(ca2, 0)} + ${n(nfa2, 0)} − ${n(cl2, 0)} − ${n(ltd2, 0)}`, v: n(e2) },
        { t: `NWC₁ = ${n(ca1, 0)} − ${n(cl1, 0)} = ${n(ca1 - cl1, 0)}; NWC₂ = ${n(ca2, 0)} − ${n(cl2, 0)} = ${n(ca2 - cl2, 0)}; ΔNWC = NWC₂ − NWC₁`, v: n(dnwc) },
        { t: `Net capital spending = NFA₂ − NFA₁ + Depreciation = ${n(nfa2, 0)} − ${n(nfa1, 0)} + ${n(dep, 0)}`, v: n(ncs) },
        { t: `Net new borrowing = LTD₂ − LTD₁ = ${n(ltd2, 0)} − ${n(ltd1, 0)} = ${n(nnb, 0)}; Debt retired = New debt − Net new borrowing = ${n(newDebt, 0)} − ${n(nnb, 0)}`, v: n(retired) },
        { t: `CF to creditors = Interest − Net new borrowing = ${n(int, 0)} − ${n(nnb, 0)}`, v: n(cfc) },
      ],
    };
  },
};

const RATIOS = [
  { k: 'current', label: 'Current ratio', f: (d) => d.ca / d.cl, how: (d) => `CA / CL = ${n(d.ca, 0)} / ${n(d.cl, 0)}` },
  { k: 'quick', label: 'Quick ratio', f: (d) => (d.ca - d.inv) / d.cl, how: (d) => `(CA − Inventory) / CL = (${n(d.ca, 0)} − ${n(d.inv, 0)}) / ${n(d.cl, 0)}`, wrong: (d) => [{ value: d.ca / d.cl, msg: 'That is the current ratio. The quick ratio leaves out inventory.' }] },
  { k: 'cash', label: 'Cash ratio', f: (d) => d.cash / d.cl, how: (d) => `Cash / CL = ${n(d.cash, 0)} / ${n(d.cl, 0)}` },
  { k: 'tat', label: 'Total asset turnover', f: (d) => d.sales / d.ta, how: (d) => `Sales / TA = ${n(d.sales, 0)} / ${n(d.ta, 0)}` },
  { k: 'invt', label: 'Inventory turnover', f: (d) => d.cogs / d.inv, how: (d) => `COGS / Inventory = ${n(d.cogs, 0)} / ${n(d.inv, 0)}`, wrong: (d) => [{ value: d.sales / d.inv, msg: 'Inventory turnover uses COGS, not sales, in the numerator.' }] },
  { k: 'rect', label: 'Receivables turnover', f: (d) => d.sales / d.rec, how: (d) => `Sales / Receivables = ${n(d.sales, 0)} / ${n(d.rec, 0)}` },
  { k: 'debt', label: 'Total debt ratio', f: (d) => (d.ta - d.te) / d.ta, how: (d) => `(TA − TE) / TA = (${n(d.ta, 0)} − ${n(d.te, 0)}) / ${n(d.ta, 0)}` },
  { k: 'de', label: 'Debt-equity ratio', f: (d) => (d.ta - d.te) / d.te, how: (d) => `Total debt / TE = (${n(d.ta, 0)} − ${n(d.te, 0)}) / ${n(d.te, 0)}` },
  { k: 'em', label: 'Equity multiplier', f: (d) => d.ta / d.te, how: (d) => `TA / TE = ${n(d.ta, 0)} / ${n(d.te, 0)}` },
  { k: 'tie', label: 'Times interest earned', f: (d) => d.ebit / d.int, how: (d) => `EBIT / Interest = ${n(d.ebit, 0)} / ${n(d.int, 0)}`, wrong: (d) => [{ value: d.ni / d.int, msg: 'Use EBIT (operating profit), not net income.' }] },
  { k: 'pm', label: 'Profit margin', f: (d) => d.ni / d.sales, kind: 'pct', how: (d) => `NI / Sales = ${n(d.ni, 0)} / ${n(d.sales, 0)}`, wrong: (d) => [{ value: d.ebit / d.sales, msg: 'Profit margin uses net income, not EBIT.' }] },
  { k: 'roa', label: 'Return on assets (ROA)', f: (d) => d.ni / d.ta, kind: 'pct', how: (d) => `NI / TA = ${n(d.ni, 0)} / ${n(d.ta, 0)}` },
  { k: 'roe', label: 'Return on equity (ROE)', f: (d) => d.ni / d.te, kind: 'pct', how: (d) => `NI / TE = ${n(d.ni, 0)} / ${n(d.te, 0)}`, wrong: (d) => [{ value: d.ni / d.ta, msg: 'That is ROA. ROE divides by total equity.' }] },
];

const ratios = {
  id: 'ratios', title: 'Financial ratios', ch: 'Ch 3',
  gen(r) {
    const sales = r.step(8000, 25000, 1);
    const cogs = Math.round(sales * r.step(0.5, 0.7, 0.01));
    const ebit = Math.round(sales * r.step(0.1, 0.22, 0.01));
    const int = Math.round(ebit * r.step(0.05, 0.2, 0.01));
    const t = r.pick(T);
    const ni = Math.round((ebit - int) * (1 - t));
    const ta = Math.round(sales * r.step(1.2, 2.2, 0.05));
    const ca = Math.round(ta * r.step(0.25, 0.4, 0.01));
    const inv = Math.round(ca * r.step(0.3, 0.55, 0.01));
    const rec = Math.round(ca * r.step(0.12, 0.25, 0.01));
    const cash = Math.round(ca * r.step(0.05, 0.15, 0.01));
    const cl = Math.round(ca * r.step(0.5, 0.85, 0.01));
    const te = Math.round(ta * r.step(0.3, 0.55, 0.01));
    const d = { sales, cogs, ebit, int, ni, ta, ca, inv, rec, cash, cl, te };
    const chosen = r.shuffle(RATIOS).slice(0, 4);
    return {
      text: `<p>A bank is looking at a loan application from ${firm(r)} and asks you for some key figures. The firm's year-end numbers (in thousands) are:</p>
<table class="data"><tr><td>Sales</td><td>${n(sales, 0)}</td><td>Total assets</td><td>${n(ta, 0)}</td></tr>
<tr><td>COGS</td><td>${n(cogs, 0)}</td><td>Current assets</td><td>${n(ca, 0)}</td></tr>
<tr><td>EBIT (operating profit)</td><td>${n(ebit, 0)}</td><td>&nbsp;&nbsp;of which inventory</td><td>${n(inv, 0)}</td></tr>
<tr><td>Interest</td><td>${n(int, 0)}</td><td>&nbsp;&nbsp;of which receivables</td><td>${n(rec, 0)}</td></tr>
<tr><td>Net income</td><td>${n(ni, 0)}</td><td>&nbsp;&nbsp;of which cash</td><td>${n(cash, 0)}</td></tr>
<tr><td></td><td></td><td>Current liabilities</td><td>${n(cl, 0)}</td></tr>
<tr><td></td><td></td><td>Total equity</td><td>${n(te, 0)}</td></tr></table>
<p>Calculate: ${chosen.map((x) => x.label.toLowerCase().replace('roa', 'ROA').replace('roe', 'ROE')).join(', ')}.</p>`,
      how: `Each ratio answers one question about the firm, and the name tells you which two numbers to divide. Liquidity ratios compare current assets with current liabilities. Turnover ratios divide a flow (sales or COGS) by the asset it runs through. Leverage ratios compare debt, equity and total assets. Profitability ratios put net income on top. Total debt is not given directly: it is total assets − total equity.`,
      vars: chosen.map((x) => `${x.label}: ${x.how(d).split(' = ')[0]}`).join(' · '),
      data: [['Sales', sales], ['COGS', cogs], ['EBIT', ebit], ['Interest', int], ['Net income', ni], ['Total assets', ta], ['Current assets', ca], ['Inventory', inv], ['Receivables', rec], ['Cash', cash], ['Current liabilities', cl], ['Total equity', te]],
      answers: chosen.map((x) => ({ label: x.label + (x.kind === 'pct' ? ' (%)' : ' (times)'), value: x.f(d), kind: x.kind || 'num', mistakes: x.wrong ? x.wrong(d) : [] })),
      steps: chosen.map((x) => ({ t: `${x.label} = ${x.how(d)}`, v: x.kind === 'pct' ? p(x.f(d)) : s(x.f(d), 4) })),
    };
  },
};

const dupont = {
  id: 'dupont', title: 'Du Pont identity (forward and backward)', ch: 'Ch 3',
  gen(r) {
    if (r.chance(0.5)) {
      const sales = r.step(2000, 9000, 1), ta = Math.round(sales * r.step(0.5, 1.5, 0.01)), de = r.step(0.4, 2, 0.05), roe = r.step(0.08, 0.22, 0.005);
      const em = 1 + de, te = ta / em, ni = roe * te;
      return {
        text: `<p>${firm(r)} has sales of ${n(sales, 0)} and total assets of ${n(ta, 0)}. For every krone of equity the firm has ${s(de, 2)} kroner of debt, and the owners earn a return of ${ps(roe)} on their equity.</p><p>What is the equity multiplier, and what was the net income?</p>`,
        how: `The Du Pont identity used backwards. ROE = net income / equity, so net income = ROE × equity, but equity is not given. Get it from the leverage: equity multiplier = total assets / equity = 1 + D/E, so equity = total assets / multiplier.`,
        vars: `D/E = ${s(de, 2)} ("${s(de, 2)} kroner of debt per krone of equity") · total assets = ${n(ta, 0)} · ROE = ${ps(roe)} · sales = ${n(sales, 0)} (only needed for the check) · unknown: net income`,
        data: [['Sales', sales], ['Total assets', ta], ['Debt per krone of equity', de], ['Return on equity', ps(roe)]],
        answers: [
          { label: 'Equity multiplier', value: em, kind: 'num', mistakes: [{ value: de, msg: 'Equity multiplier = TA/TE = 1 + D/E. You forgot the 1.' }] },
          { label: 'Net income', value: ni, kind: 'money', mistakes: [{ value: roe * ta, msg: 'ROE is NI / total <i>equity</i>, not total assets. Find TE = TA / EM first.' }, { value: roe * ta / de, msg: 'Equity = TA / (1 + D/E), not TA / (D/E).' }] },
        ],
        steps: [
          { t: `Equity multiplier = 1 + D/E = 1 + ${s(de, 2)}`, v: s(em, 4) },
          { t: `Total equity = TA / EM = ${n(ta, 0)} / ${s(em, 4)}`, v: n(te) },
          { t: `Net income = ROE × TE = ${roe} × ${n(te)}`, v: n(ni) },
          { t: `Check with Du Pont: ROE = (NI/Sales) × (Sales/TA) × (TA/TE) = ${p(ni / sales)} × ${s(sales / ta, 4)} × ${s(em, 4)} = ${p(roe)}` },
        ],
      };
    }
    const sales = r.step(5000, 20000, 1), ni = Math.round(sales * r.step(0.04, 0.14, 0.005)), ta = Math.round(sales * r.step(1.2, 2.5, 0.05)), te = Math.round(ta * r.step(0.3, 0.6, 0.01));
    const pm = ni / sales, tat = sales / ta, em = ta / te, roe = pm * tat * em;
    return {
      text: `<p>The owners of ${firm(r)} want to understand where their return comes from. Last year the firm earned a net income of ${n(ni, 0)} on sales of ${n(sales, 0)}. It has total assets of ${n(ta, 0)}, of which ${n(te, 0)} is financed with equity.</p><p>Split the return on equity into its three Du Pont parts, and give the ROE.</p>`,
      how: `The Du Pont identity splits ROE into three drivers: how much profit each krone of sales leaves (profit margin), how many sales each krone of assets creates (asset turnover), and how many assets each krone of equity carries (equity multiplier). ROE is the product of the three.`,
      vars: `Net income = ${n(ni, 0)} · sales = ${n(sales, 0)} · total assets = ${n(ta, 0)} · total equity = ${n(te, 0)}`,
      data: [['Net income', ni], ['Sales', sales], ['Total assets', ta], ['Total equity', te]],
      answers: [
        { label: 'Profit margin (%)', value: pm, kind: 'pct' },
        { label: 'Total asset turnover', value: tat, kind: 'num', mistakes: [{ value: ta / sales, msg: 'Turnover is Sales / TA (you inverted it).' }] },
        { label: 'Equity multiplier', value: em, kind: 'num', mistakes: [{ value: te / ta, msg: 'Equity multiplier is TA / TE (you inverted it).' }] },
        { label: 'ROE (%)', value: roe, kind: 'pct', mistakes: [{ value: ni / ta, msg: 'That is ROA. ROE = ROA × equity multiplier.' }] },
      ],
      steps: [
        { t: `Profit margin = NI / Sales = ${n(ni, 0)} / ${n(sales, 0)}`, v: p(pm) },
        { t: `Total asset turnover = Sales / TA = ${n(sales, 0)} / ${n(ta, 0)}`, v: s(tat, 4) },
        { t: `Equity multiplier = TA / TE = ${n(ta, 0)} / ${n(te, 0)}`, v: s(em, 4) },
        { t: `ROE = ${p(pm)} × ${s(tat, 4)} × ${s(em, 4)} (same as NI / TE)`, v: p(roe) },
      ],
    };
  },
};

const tobin = {
  id: 'tobin', title: "Tobin's Q", ch: 'Ch 3',
  gen(r) {
    const shares = r.step(50, 800, 0.01), price = r.step(10, 90, 0.01), debt = r.step(2000, 20000, 1), ta = r.step(10000, 45000, 1);
    const mve = shares * price, q = (mve + debt) / ta;
    const be = ta - debt;
    return {
      text: `<p>${firm(r)} is listed on the stock exchange. There are ${s(shares, 2)} million shares, and each trades at ${s(price, 2)}. The balance sheet shows total assets of ${n(ta, 0)} million and debt of ${n(debt, 0)} million.</p><p>What is the market value of the equity (in millions), and what is Tobin's Q? Use the book value of the assets as an estimate of what it would cost to replace them, and the book value of debt as its market value.</p>`,
      how: `Tobin's Q compares what the market pays for the whole firm with what its assets would cost to replace. The market value of the firm is the market value of the shares (number × price) plus the debt. The balance-sheet equity is <b>not</b> used.`,
      vars: `Shares = ${s(shares, 2)} million · price = ${s(price, 2)} · debt (book) = ${n(debt, 0)} million · total assets (book, the replacement-cost estimate) = ${n(ta, 0)} million`,
      data: [['Number of shares (m)', shares], ['Share price', price], ['Debt on the balance sheet (m)', debt], ['Total assets on the balance sheet (m)', ta]],
      answers: [
        { label: 'Market value of equity (m)', value: mve, kind: 'money' },
        { label: "Tobin's Q", value: q, kind: 'num', mistakes: [{ value: (be + debt) / ta, msg: "Tobin's Q uses the <i>market</i> value of equity (shares × price), not book equity." }, { value: mve / ta, msg: 'Add the book value of debt to the market value of equity in the numerator.' }] },
      ],
      steps: [
        { t: `Market value of equity = ${s(shares, 2)} × ${s(price, 2)}`, v: n(mve) },
        { t: `Q = (MV equity + book debt) / book total assets = (${n(mve)} + ${n(debt, 0)}) / ${n(ta, 0)}`, v: s(q, 4) },
        { t: `Q ${q > 1 ? '> 1: the market values the firm above the replacement cost of its assets (growth opportunities or intangibles).' : '< 1: the market values the firm below the replacement cost of its assets.'}` },
      ],
    };
  },
};

const lump = {
  id: 'lump', title: 'Future and present value of a single sum', ch: 'Ch 4',
  gen(r) {
    const rr = r.step(0.03, 0.12, 0.005), t = r.int(3, 30);
    if (r.chance(0.5)) {
      const pv0 = r.step(1000, 50000, 100), fv0 = pv0 * Math.pow(1 + rr, t);
      return {
        text: `<p>${person(r)} receives ${n(pv0, 0)} as a gift and puts it in an index fund that is expected to return ${ps(rr)} per year. The money is left untouched for ${t} years. How much is the investment expected to be worth then?</p>`,
        how: `One amount today, no further deposits, and the question is about its value <b>later</b>: the future value of a single sum. Interest is earned on interest, so FV = PV × (1 + r)<sup>t</sup>.`,
        vars: `PV (amount today) = ${n(pv0, 0)} · r = ${ps(rr)} per year · t = ${t} years · unknown: FV`,
        data: [['Amount today', pv0], ['Return per year', ps(rr)], ['Years', t]],
        answers: [{ label: 'Future value', value: fv0, kind: 'money', mistakes: [
          { value: pv0 * (1 + rr * t), msg: 'That is simple interest. With compounding: FV = PV × (1 + r)^t.' },
          { value: -fv0, msg: "Excel's FV returns a negative number when PV is positive. Use =FV(r, t, 0, -PV)." }] }],
        steps: [{ t: `FV = PV × (1 + r)^t = ${n(pv0, 0)} × (1 + ${rr})^${t}`, x: `=FV(${rr}, ${t}, 0, -${pv0})`, v: n(fv0) }],
      };
    }
    const fv0 = r.step(5000, 500000, 500), pv0 = fv0 / Math.pow(1 + rr, t);
    return {
      text: `<p>${person(r)} wants to have ${n(fv0, 0)} in ${t} years for a down payment on a flat. A savings account pays ${ps(rr)} per year. How much must be put into the account today, as one deposit, to reach the goal?</p>`,
      how: `The target amount lies in the <b>future</b> and the question is what it is worth <b>today</b>: the present value of a single sum. Discount the future amount: PV = FV / (1 + r)<sup>t</sup>.`,
      vars: `FV (amount wanted later) = ${n(fv0, 0)} · r = ${ps(rr)} per year · t = ${t} years · unknown: PV`,
      data: [['Amount needed later', fv0], ['Interest per year', ps(rr)], ['Years', t]],
      answers: [{ label: 'Present value', value: pv0, kind: 'money', mistakes: [
        { value: fv0 / (1 + rr * t), msg: 'You discounted with simple interest. PV = FV / (1 + r)^t.' },
        { value: fv0 * Math.pow(1 - rr, t), msg: 'Discounting is dividing by (1 + r)^t, not multiplying by (1 − r)^t.' },
        { value: -pv0, msg: "Excel's PV returns a negative number for a positive FV. Use =PV(r, t, 0, -FV)." }] }],
      steps: [{ t: `PV = FV / (1 + r)^t = ${n(fv0, 0)} / (1 + ${rr})^${t}`, x: `=PV(${rr}, ${t}, 0, -${fv0})`, v: n(pv0) }],
    };
  },
};

const solveR = {
  id: 'solve-r', title: 'Find the interest rate', ch: 'Ch 4',
  gen(r) {
    const t = r.int(2, 25), rr = r.step(0.02, 0.15, 0.001);
    const pv0 = r.step(500, 20000, 50), fv0 = Math.round(pv0 * Math.pow(1 + rr, t));
    const ans = Math.pow(fv0 / pv0, 1 / t) - 1;
    const item = r.pick(['a painting', 'a rare coin', 'a share of stock', 'a bottle of wine', 'a plot of land']);
    return {
      text: `<p>${person(r)} bought ${item} for ${n(pv0, 0)} and sold it ${t} years later for ${n(fv0, 0)}. Nothing was paid or received in between. What yearly return did the investment give?</p>`,
      how: `A starting amount, an ending amount and the time between them are known; the growth rate is missing. It is the single-sum formula FV = PV × (1 + r)<sup>t</sup> solved for r: r = (FV/PV)<sup>1/t</sup> − 1.`,
      vars: `PV = the price paid, ${n(pv0, 0)} · FV = the price received, ${n(fv0, 0)} · t = ${t} years · unknown: r`,
      data: [['Price paid', pv0], ['Price received', fv0], ['Years held', t]],
      answers: [{ label: 'Annual return r (%)', value: ans, kind: 'pct', mistakes: [
        { value: (fv0 / pv0 - 1) / t, msg: 'You divided the total return by the number of years. That ignores compounding: r = (FV/PV)^(1/t) − 1.' },
        { value: fv0 / pv0 - 1, msg: 'That is the total return over all the years, not the annual rate.' }] }],
      steps: [{ t: `r = (FV / PV)^(1/t) − 1 = (${n(fv0, 0)} / ${n(pv0, 0)})^(1/${t}) − 1`, x: `=RATE(${t}, 0, -${pv0}, ${fv0})`, v: p(ans, 4) }],
    };
  },
};

const solveT = {
  id: 'solve-t', title: 'Find the number of periods', ch: 'Ch 4',
  gen(r) {
    const rr = r.step(0.02, 0.12, 0.0025);
    const pv0 = r.step(1000, 50000, 500);
    const dbl = r.chance(0.35);
    const fv0 = dbl ? pv0 * 2 : Math.round(pv0 * r.step(1.3, 6, 0.1) / 100) * 100;
    const t = Math.log(fv0 / pv0) / Math.log(1 + rr);
    return {
      text: dbl ? `<p>${person(r)} has ${n(pv0, 0)} in a fund that grows by ${ps(rr)} per year. How many years does it take before the money has doubled? Compare your answer with the Rule of 72.</p>` : `<p>${person(r)} has saved ${n(pv0, 0)} and dreams of a sailing boat that costs ${n(fv0, 0)}. The savings earn ${ps(rr)} per year and nothing more is added. How many years will it take before the money is enough?</p>`,
      how: `The amount today, the amount wanted and the rate are known; the <b>time</b> is missing. It is the single-sum formula FV = PV × (1 + r)<sup>t</sup> solved for t, which needs logarithms: t = ln(FV/PV) / ln(1 + r).`,
      vars: `PV = ${n(pv0, 0)} (today) · FV = ${n(fv0, 0)}${dbl ? ' (double the start)' : ' (the target)'} · r = ${ps(rr)} per year · unknown: t`,
      data: [['Amount today', pv0], ['Amount wanted', fv0], ['Return per year', ps(rr)]],
      answers: [{ label: 'Years t', value: t, kind: 'years', mistakes: [
        { value: (fv0 / pv0 - 1) / rr, msg: 'That assumes simple interest. With compounding: t = ln(FV/PV) / ln(1 + r).' },
        { value: Math.log(fv0 / pv0) / rr, msg: 'Divide by ln(1 + r), not by r.' }] }],
      steps: [
        { t: `t = ln(FV / PV) / ln(1 + r) = ln(${s(fv0 / pv0, 4)}) / ln(${1 + rr})`, x: `=NPER(${rr}, 0, -${pv0}, ${fv0})`, v: s(t, 4) + ' years' },
        ...(dbl ? [{ t: `Rule of 72: 72 / ${+(rr * 100).toFixed(4)} = ${s(72 / (rr * 100), 2)} years (a quick approximation)` }] : []),
      ],
    };
  },
};

const simpleCompound = {
  id: 'simple-compound', title: 'Simple vs compound interest', ch: 'Ch 4',
  gen(r) {
    const pv0 = r.step(1000, 20000, 500), rr = r.step(0.03, 0.12, 0.005), t = r.int(5, 40);
    const fc = pv0 * Math.pow(1 + rr, t), fs = pv0 * (1 + rr * t);
    return {
      text: `<p>${person(r)} lends ${n(pv0, 0)} for ${t} years at ${ps(rr)} per year and compares two contracts. In contract A the interest is added to the loan every year and earns interest itself. In contract B interest is only ever calculated on the original amount.</p><p>What is the final amount under contract A (compound interest) and under contract B (simple interest)? How much of the difference is interest on interest?</p>`,
      how: `The same single sum grown in two ways. Compound interest multiplies by (1 + r) every year: PV × (1 + r)<sup>t</sup>. Simple interest adds the same amount r × PV every year: PV × (1 + r × t). The gap between them is the interest earned on earlier interest.`,
      vars: `PV = ${n(pv0, 0)} · r = ${ps(rr)} per year · t = ${t} years · contract A = compound, contract B = simple`,
      data: [['Amount lent', pv0], ['Interest per year', ps(rr)], ['Years', t]],
      answers: [
        { label: 'FV with compound interest', value: fc, kind: 'money' },
        { label: 'FV with simple interest', value: fs, kind: 'money', mistakes: [{ value: pv0 * rr * t, msg: 'That is only the interest. Add the original deposit.' }] },
        { label: 'Interest on interest', value: fc - fs, kind: 'money' },
      ],
      steps: [
        { t: `Compound: FV = ${n(pv0, 0)} × (1 + ${rr})^${t}`, x: `=FV(${rr}, ${t}, 0, -${pv0})`, v: n(fc) },
        { t: `Simple: FV = ${n(pv0, 0)} × (1 + ${rr} × ${t})`, v: n(fs) },
        { t: `Interest on interest = compound FV − simple FV`, v: n(fc - fs) },
      ],
    };
  },
};

export default {
  id: 'l1', n: 1, title: 'Financial statements and present & future values', chapters: 'Ch 3–4 · List 1',
  recap,
  exercises: [income, cfIdentity, twoYear, ratios, dupont, tobin, lump, solveR, solveT, simpleCompound].map(withHints),
};
