// Typical mistakes for lecture 1 (see js/libcheck.js). Each exercise id maps to (ex, d, ref) => [{ id, step, wrong, why, fix }].
// step = a cell of the model solution in js/refs/l1.js; wrong = the formula a student typically uses there instead,
// written with the model's own cells; why / fix = the explanation, in plain words for a beginner.
export default {
  // <lib cf-identity>
'cf-identity': function lib(ex, d, ref) {
    const ocf = d.at(/Cash flow from operations/), capex = d.at(/fixed assets/), dnwc = d.at(/working capital/),
      int = d.at(/Interest paid/), div = d.at(/Dividends paid/), neq = d.at(/New shares/);
    const n = (c) => Number(String(d.raw[c]).replace('%', '')) || 0;
    const hasCapex = n(capex) !== 0 || n(dnwc) !== 0;
    const L = [
      // step D1: cash flow from assets
      { id: 'cfa-skip-capex', step: 'D1', wrong: `=${ocf}-${dnwc}`,
        why: 'You left out the money spent on new fixed assets. Buying machines and buildings uses cash, so it must be taken away from the cash the operations brought in.',
        fix: 'Cash flow from assets = cash from operations − net spending on fixed assets − change in working capital.' },
      { id: 'cfa-add-capex', step: 'D1', wrong: `=${ocf}+${capex}-${dnwc}`,
        why: 'You added the spending on fixed assets instead of subtracting it. Spending on new assets is cash going out, so it lowers the cash flow from assets.',
        fix: 'Subtract the net spending on fixed assets from the cash from operations.' },
      { id: 'cfa-minus-interest', step: 'D1', wrong: `=${ocf}-${capex}-${dnwc}-${int}`,
        why: 'You subtracted the interest when working out the cash flow from assets. Interest is a payment to lenders: it belongs to the cash flow to creditors, not to what the assets produce.',
        fix: 'Use only cash from operations, fixed-asset spending and the change in working capital for the cash flow from assets.' },
      { id: 'cfa-ocf-minus-payouts', step: 'D1', wrong: `=${ocf}-${int}-${div}`,
        why: 'You mixed up where the cash comes from and where it goes: you took the interest and dividends away from the cash from operations but forgot the investment in fixed assets and working capital.',
        fix: 'For the cash flow from assets subtract only the spending on fixed assets and the change in working capital.' },
      // only when new shares were sold: else these give the same number as a right later step
      { id: 'cfa-minus-all-payouts', step: 'D1', wrong: `=${ocf}-${capex}-${dnwc}-${div}-${int}`,
        why: 'You took every payment off the cash from operations, the interest and the dividends too. Interest and dividends are not used up by the assets: they are how the cash from assets is shared out to lenders and shareholders.',
        fix: 'Cash flow from assets = cash from operations − net spending on fixed assets − change in working capital, without interest and dividends.' },
      { id: 'cfs-dividends-only', step: 'D2', wrong: `=${div}`,
        why: 'You used only the dividends as the cash flow to shareholders and forgot the new shares. Money the shareholders put in by buying new shares flows the other way, so it is taken off the dividends.',
        fix: 'Cash flow to shareholders = dividends paid − new shares sold.' },
      { id: 'cfs-plus-new-shares', step: 'D2', wrong: `=${div}+${neq}`,
        why: 'You added the new shares to the dividends. Dividends are cash paid to the shareholders, but new shares are cash the shareholders pay IN, so they must be taken off.',
        fix: 'Cash flow to shareholders = dividends paid − new shares sold.' },
      { id: 'cfs-ocf-minus-div', step: 'D2', wrong: `=${ocf}-${div}`,
        why: 'You made the cash flow to shareholders from the cash from operations minus the dividends. The cash flow to shareholders is only what goes to them and comes from them: the dividends paid minus the new shares sold.',
        fix: 'Cash flow to shareholders = dividends paid − new shares sold.' },
      { id: 'cfs-minus-interest', step: 'D2', wrong: `=${div}-${neq}-${int}`,
        why: 'You also took the interest out of the cash flow to shareholders. Interest has nothing to do with shareholders; it belongs only to the lenders.',
        fix: 'Cash flow to shareholders = dividends paid − new shares sold, nothing else.' },
      { id: 'cfc-from-ocf', step: 'D3', wrong: `=${ocf}-D2`,
        why: 'You started from the cash from operations instead of the cash flow from assets. The investment in fixed assets and working capital must be paid first.',
        fix: 'Use the cash flow from assets: cash flow to creditors = cash flow from assets − cash flow to shareholders.' },
      { id: 'cfc-is-interest', step: 'D3', wrong: `=${int}`,
        why: 'You took the cash flow to creditors to be just the interest. It also includes debt repaid or borrowed, which is exactly what the question asks you to find, so it must come from the identity.',
        fix: 'Cash flow to creditors = cash flow from assets − cash flow to shareholders.' },
      { id: 'cfc-plus-interest', step: 'D3', wrong: '=D1-D2+' + int,
        why: 'You added the interest to the cash flow to creditors (for example by putting it inside the bracket with the shareholder cash). The cash flow to creditors comes straight out of the identity; the interest is only used in the next step.',
        fix: 'Cash flow to creditors = cash flow from assets − cash flow to shareholders, nothing added.' },
      { id: 'cfc-plus-shareholders', step: 'D3', wrong: '=D1+D2',
        why: 'Your cash flow to creditors has the shareholders\' cash added instead of taken away (an extra plus, or a minus sign put in front of the dividends). The cash flow from assets is shared out, so the shareholders\' part must be subtracted to get the creditors\' part.',
        fix: 'Cash flow to creditors = cash flow from assets − cash flow to shareholders.' },
      { id: 'cfc-interest-plus-div', step: 'D3', wrong: `=${int}+${div}`,
        why: 'You counted the dividends as cash to creditors. Dividends go to shareholders; the creditors\' part comes from the identity cash flow from assets − cash flow to shareholders.',
        fix: 'Cash flow to creditors = cash flow from assets − cash flow to shareholders.' },
      // step D4: net new borrowing
      { id: 'nnb-reversed', step: 'D4', wrong: `=D3-${int}`,
        why: 'You turned the subtraction round. Cash flow to creditors = interest − net new borrowing, so the new borrowing is the interest minus the cash flow to creditors.',
        fix: 'Net new borrowing = interest paid − cash flow to creditors.' },
      { id: 'nnb-uses-cfa', step: 'D4', wrong: `=${int}-D1`,
        why: 'Your net new borrowing is the interest minus the WHOLE cash flow from assets, so the shareholders\' part is missing from it (it was left out, set to zero, or taken off a second time). Only what is left of the cash flow from assets after the shareholders is the cash flow to creditors.',
        fix: 'Cash flow to creditors = cash flow from assets − (dividends − new shares sold); then net new borrowing = interest paid − cash flow to creditors.' },
      { id: 'nnb-uses-shareholders', step: 'D4', wrong: `=${int}-D2`,
        why: 'In the last step the amount you take away from the interest is the shareholders\' cash, not the cash flow to creditors: you used the wrong cell, or the two cells are swapped (the shareholder cell holds what is left of the cash from assets). Cash to shareholders = dividends − new shares; cash to creditors is what is left of the cash from assets after that.',
        fix: 'Cash flow to shareholders = dividends − new shares; cash flow to creditors = cash flow from assets − cash flow to shareholders; net new borrowing = interest paid − cash flow to creditors.' },
      { id: 'nnb-dividends-not-interest', step: 'D4', wrong: `=${div}-D3`,
        why: 'You used the dividends instead of the interest in the last step. The creditors\' identity uses the interest paid to lenders.',
        fix: 'Net new borrowing = interest paid − cash flow to creditors.' },
      { id: 'nnb-plus-div', step: 'D4', wrong: `=${int}-D3+${div}`,
        why: 'The dividends ended up added to the borrowing (through an extra plus or a misplaced bracket). The dividends are already in the cash flow to shareholders, so they do not belong in this step at all.',
        fix: 'Net new borrowing = interest paid − cash flow to creditors, with no dividends.' },
      { id: 'nnb-minus-payouts', step: 'D4', wrong: `=-(${int}+${div})`,
        why: 'You set the borrowing equal to everything paid out to lenders and owners, without using the cash flow from assets. The borrowing must come from the identity cash flow to creditors = interest − new borrowing.',
        fix: 'Net new borrowing = interest paid − cash flow to creditors.' },
    ];
    return L.filter((e) => {
      if (['cfa-skip-capex', 'cfa-add-capex'].includes(e.id)) return n(capex) !== 0;
      if (['cfa-ocf-minus-payouts', 'cfc-from-ocf'].includes(e.id)) return hasCapex;
      if (['cfa-minus-all-payouts', 'cfs-dividends-only', 'cfs-plus-new-shares', 'cfs-ocf-minus-div'].includes(e.id)) return n(neq) !== 0;
      return true;
    });
  },
  // </lib cf-identity>
  'solve-r': function lib(ex, d, ref) {
    const P = d.at(/Price paid/), G = d.at(/Price received/), t = d.at(/Years/);
    return [
      { id: 'simple-average', step: 'D3', wrong: `=(${G}-${P})/${P}/${t}`,
        why: 'You split the total gain evenly over the years (simple interest). But each year\'s return also grows on the gains of the earlier years, so the yearly return must be found with a root, not by dividing.',
        fix: 'Take the growth factor (price received divided by price paid) to the power 1 divided by the years, then subtract 1.' },
      { id: 'ln-continuous', step: 'D3', wrong: `=LN(${G}/${P})/${t}`,
        why: 'LN of the growth divided by the years is the continuously compounded return. The question asks for the normal yearly (compound) return, which is a bit higher.',
        fix: 'Use the growth factor to the power 1 divided by the years, minus 1, instead of LN.' },
      { id: 'divide-not-root', step: 'D3', wrong: `=D1/${t}-1`,
        why: 'You divided the growth factor by the number of years instead of taking a root. This often happens when the brackets around 1/years are missing: then Excel takes the power 1 and divides afterwards. Growth over several years multiplies, so a root is needed.',
        fix: 'Write the growth factor ^(1/years) with brackets around 1/years, then subtract 1.' },
      { id: 'monthly-nominal', step: 'D3', wrong: `=(D1^(1/(${t}*12))-1)*12`,
        why: 'You found a monthly return and multiplied it by 12. That gives a nominal yearly rate, which ignores that the monthly returns compound on each other, so it is too low.',
        fix: 'Work in years directly: growth factor ^(1/years) minus 1.' },
      { id: 'rate-payment-slot', step: 'D3', wrong: `=RATE(${t},${P},-${G})`,
        why: 'In RATE the second argument is a payment made every year. The price paid is a single amount at the start, so it belongs in the present value argument, and the payment must be 0.',
        fix: 'Use RATE(years, 0, -price paid, price received), or the growth factor ^(1/years) minus 1.' },
      { id: 'average-capital', step: 'D3', wrong: `=((${G}-${P})/${t})/((${P}+${G})/2)`,
        why: 'You divided the average yearly gain by the average of the two prices. That is a rough simple-interest guess; it ignores compounding and uses the wrong base.',
        fix: 'Use the compound formula: (price received / price paid) ^(1/years) minus 1.' },
      { id: 'root-of-gain', step: 'D3', wrong: `=(D1-1)^(1/${t})-1`,
        why: 'You subtracted 1 before taking the root. The root must be taken of the whole growth factor (with the 1 inside), and the 1 is subtracted only at the end.',
        fix: 'First take the growth factor ^(1/years), then subtract 1.' },
      { id: 'one-year-less', step: 'D3', wrong: `=D1^(1/(${t}-1))-1`,
        why: 'You used one year less than the money was held. The number of years between buying and selling is exactly the years held; there is no year to take away.',
        fix: 'Use the years held as they are in the power 1 divided by the years.' },
      { id: 'swapped-prices', step: 'D3', wrong: `=(${P}/${G})^(1/${t})-1`,
        why: 'You divided the price paid by the price received. The growth factor is end value divided by start value, so the price received must be on top; swapping them gives a negative return.',
        fix: 'Divide the price received by the price paid.' },
      { id: 'gain-over-received', step: 'D3', wrong: `=(${G}-${P})/${G}/${t}`,
        why: 'You measured the gain against the price received. A return is always measured against the money you put in (the price paid), and growth over years compounds, so dividing by the years is also not right.',
        fix: 'Use (price received / price paid) ^(1/years) minus 1.' },
      { id: 'bracket-in-power', step: 'D3', wrong: `=D1^(1/${t}-1)`,
        why: 'The minus 1 ended up inside the power. It must come after the power: first the root, then subtract 1 from the result.',
        fix: 'Close the bracket after 1/years and write the minus 1 outside: (growth factor)^(1/years)-1.' },
      { id: 'root-only-paid', step: 'D3', wrong: `=${G}/${P}^(1/${t})-1`,
        why: 'Only the price paid was put under the root (this happens, for example, when the brackets around the ratio are missing, because Excel does powers before division). The root must apply to the whole ratio of the two prices.',
        fix: 'Put brackets around the ratio: (price received / price paid)^(1/years) - 1.' },
      { id: 'root-only-received', step: 'D3', wrong: `=${G}^(1/${t})/${P}-1`,
        why: 'Only the price received was put under the root. The root must be taken of the growth factor, the ratio of the two prices.',
        fix: 'Divide first, then take the root: (price received / price paid)^(1/years) - 1.' },
      { id: 'root-twice', step: 'D3', wrong: `=D2^(1/${t})-1`,
        why: 'You took the root over the years twice. The growth per year factor already has the root in it; taking it again makes the return far too small.',
        fix: 'Take the root once, then just subtract 1.' },
      { id: 'divide-years-twice', step: 'D3', wrong: `=(D1-1)/${t}/${t}`,
        why: 'You divided by the years twice, and dividing is not the right way anyway: growth compounds, so you need a root once.',
        fix: 'Use the growth factor ^(1/years) minus 1.' },
      { id: 'simple-times-100', step: 'D3', wrong: `=(${G}-${P})/${P}/${t}*100`,
        why: 'Two slips: you split the total gain evenly over the years (simple interest, no compounding), and you multiplied by 100. The cell must hold the rate as a decimal; the % format shows it as a percent.',
        fix: 'Use (price received / price paid)^(1/years) - 1 and format the cell as %, without *100.' },
      { id: 'ln-times-100', step: 'D3', wrong: `=LN(${G}/${P})/${t}*100`,
        why: 'Two slips: LN gives the continuously compounded return, not the normal yearly return, and multiplying by 100 makes the number 100 times too big. Use the % format instead.',
        fix: 'Use (price received / price paid)^(1/years) - 1 and format the cell as %.' },
      { id: 'times-100', step: 'D3', wrong: '=(D2-1)*100',
        why: 'You multiplied the return by 100. The cell should hold the rate as a decimal (for example 0.05); the % format then shows it as 5%.',
        fix: 'Leave out *100 and format the cell as %.' },
      { id: 'divided-by-100', step: 'D3', wrong: '=(D2-1)/100',
        why: 'You divided the return by 100. The result of the formula is already a decimal rate, so dividing again makes it 100 times too small.',
        fix: 'Leave out /100; just format the cell as %.' },
      { id: 'sign-flipped', step: 'D3', wrong: '=1-D2',
        why: 'The minus sign is in the wrong place, so a gain shows as a negative return. The return is the growth per year factor minus 1, not 1 minus it.',
        fix: 'Write growth per year factor - 1.' },
      { id: 'plus-one', step: 'D3', wrong: '=D2+1',
        why: 'You added 1 instead of subtracting it. The growth factor already contains the 1 for the starting money; to get the return you take it away.',
        fix: 'Subtract 1 from the growth per year factor.' },
      { id: 'rule-of-72', step: 'D3', wrong: `=72/${t}/100`,
        why: 'The rule of 72 only says how long money takes to double at a given rate. It does not use the two prices at all, so it cannot tell the return of this investment.',
        fix: 'Work it out from the prices: (price received / price paid)^(1/years) - 1.' },
      { id: 'minus-100', step: 'D3', wrong: '=D2-100',
        why: 'You subtracted 100 instead of 1. The growth factor is a plain number where 1 means the money you started with (100%), so you must subtract 1, not 100.',
        fix: 'Subtract 1 from the growth per year factor.' },
      { id: 'total-not-yearly', step: 'D3', wrong: '=D1-1',
        why: 'This is the return over the whole holding period, not per year. You left out the root that spreads the growth over the years (IRR on just the two prices does the same: it treats them as only one year apart).',
        fix: 'Take the growth factor to the power 1 divided by the number of years before you subtract 1.' },
      { id: 'total-growth-factor', step: 'D3', wrong: '=D1',
        why: 'You gave how many times the money grew in total. That is neither per year nor a return: the root over the years and the minus 1 are both missing.',
        fix: 'Take the growth factor to the power 1 divided by the years, then subtract 1.' },
      { id: 'forgot-minus-one', step: 'D3', wrong: '=D2',
        why: 'This is the growth factor per year (it includes the 1 for the money you started with). The return is only the part above 1.',
        fix: 'Subtract 1 from the growth per year factor.' },
    ];
  },
  // <lib lump>
  'lump': function lib(ex, d, ref) {
    const r = d.at(/per year/), n = d.at(/Years/);
    if (d.has(/Amount today/)) {
      // future value: the amount today grows by (1 + r) once for each year
      const p = d.at(/Amount today/);
      return [
        { id: 'fv-discounted', step: 'D2', wrong: `=${p}/(1+${r})^${n}`,
          why: 'You divided by the growth factor, which moves money back in time (a present value). Here the money is put in today and grows, so it must be multiplied.',
          fix: 'Future value = amount today × (1 + yearly return)^years.' },
        { id: 'fv-simple', step: 'D2', wrong: `=${p}*(1+${r}*${n})`,
          why: 'You used simple interest: the same return on the first amount every year. The return earned each year stays in the fund and earns a return too, so the growth must be compounded.',
          fix: 'Raise (1 + yearly return) to the power of the number of years: amount today × (1 + return)^years.' },
        { id: 'fv-times-years', step: 'D2', wrong: `=${p}*(1+${r})*${n}`,
          why: 'You multiplied (1 + return) by the number of years instead of raising it to that power. Growing for several years means multiplying by (1 + return) once for every year, which is a power.',
          fix: 'Use the power sign: amount today × (1 + yearly return)^years.' },
        { id: 'fv-gain-only', step: 'D2', wrong: `=${p}*(1+${r})^${n}-${p}`,
          why: 'You subtracted the amount put in, so your answer is only the gain. The question asks what the whole investment is worth at the end, which includes the money put in.',
          fix: 'Do not subtract the amount today: future value = amount today × (1 + return)^years.' },
        { id: 'fv-minus-in-bracket', step: 'D2', wrong: `=${p}*(1-${r})^${n}`,
          why: 'You wrote (1 − return) instead of (1 + return), so the money shrinks every year instead of growing.',
          fix: 'Use (1 + yearly return)^years.' },
        { id: 'fv-power-on-rate', step: 'D2', wrong: `=${p}*(1+${r}^${n})`,
          why: 'Your future value is almost exactly the amount today, so the money hardly grew. The power ended up on the return alone (for example (1 + return^years)); a small rate raised to a big power is almost zero.',
          fix: 'Put the power outside the bracket: amount today × (1 + return)^years.' },
        { id: 'fv-no-one-plus', step: 'D2', wrong: `=${p}*${r}^${n}`,
          why: 'You left out the "1 +" and raised the return alone to the power. The growth factor of one year is 1 + return (you keep the money and get the return on top).',
          fix: 'Use (1 + yearly return)^years.' },
        { id: 'fv-year-extra', step: 'D2', wrong: `=${p}*(1+${r})^(${n}+1)`,
          why: 'You let the money grow one year too many. It grows once for each year it is left in the fund, so the power is exactly the number of years.',
          fix: 'Use the number of years as the power: amount today × (1 + return)^years.' },
        { id: 'fv-year-short', step: 'D2', wrong: `=${p}*(1+${r})^(${n}-1)`,
          why: 'You let the money grow one year too few. The money is in the fund from today to the end, so it grows once for every year.',
          fix: 'Use the number of years as the power: amount today × (1 + return)^years.' },
        { id: 'fv-monthly', step: 'D2', wrong: `=${p}*(1+${r}/12)^(${n}*12)`,
          why: 'You turned the yearly return into a monthly one and compounded every month. The return is given per year and is earned once a year, so compound once per year.',
          fix: 'Use the yearly return and the number of years: amount today × (1 + return)^years.' },
        { id: 'fv-continuous', step: 'D2', wrong: `=${p}*EXP(${r}*${n})`,
          why: 'You used continuous growth (EXP). That is for a return added every instant; here the return is added once a year, so you need (1 + return)^years.',
          fix: 'Future value = amount today × (1 + yearly return)^years.' },
        { id: 'fv-annuity', step: 'D2', wrong: `=FV(${r},${n},-${p})`,
          why: 'In FV you put the amount in the "payment" place (pmt), as if the same amount were paid in every year. The money is paid in only once, today, so it belongs in the pv place.',
          fix: 'Use =FV(rate, years, 0, −amount today), or amount today × (1 + return)^years.' },
        { id: 'fv-sign', step: 'D2', wrong: `=FV(${r},${n},0,${p})`,
          why: 'FV gives a negative answer when the amount today is typed as positive, because the spreadsheet sees money going in and money coming back as opposite signs. The value of the investment is a positive amount.',
          fix: 'Put a minus sign before the amount inside FV: =FV(rate, years, 0, −amount today).' },
        { id: 'fv-swap', step: 'D2', wrong: `=${p}*(1+${n})^${r}`,
          why: 'You swapped the return and the number of years: the years are inside the bracket and the return is the power.',
          fix: 'Amount today × (1 + yearly return)^years.' },
        { id: 'fv-rate-as-years', step: 'D2', wrong: `=${p}*(1+${r})^${r}`,
          why: 'You used the return cell as the power instead of the number of years.',
          fix: 'The power is the number of years: amount today × (1 + return)^years.' },
      ];
    }
    // present value: the amount needed later is divided by (1 + r) once for each year
    const f = d.at(/Amount needed later/);
    return [
      { id: 'pv-compounded', step: 'D2', wrong: `=${f}*(1+${r})^${n}`,
        why: 'You multiplied by the growth factor, which moves money forward in time. The amount is needed in the future and you want to know what to put in today, so you must go back in time: divide by the growth factor.',
        fix: 'Present value = amount needed later / (1 + yearly interest)^years.' },
      { id: 'pv-minus-in-bracket', step: 'D2', wrong: `=${f}/(1-${r})^${n}`,
        why: 'You wrote (1 − interest) instead of (1 + interest). The money in the account grows by (1 + interest) each year, and to go back in time you divide by that same factor.',
        fix: 'Use (1 + yearly interest)^years in the divisor.' },
      { id: 'pv-simple', step: 'D2', wrong: `=${f}/(1+${r}*${n})`,
        why: 'You used simple interest: rate times years in the bracket. In a savings account the interest is added every year and earns interest itself, so you must divide by (1 + interest) raised to the power of the years.',
        fix: 'Present value = amount needed later / (1 + yearly interest)^years.' },
      { id: 'pv-simple-minus', step: 'D2', wrong: `=${f}/(1-${r}*${n})`,
        why: 'Two slips: you used simple interest (rate times years) and a minus sign in the bracket. The money grows by (1 + interest) every year, and the interest earns interest too, so divide by (1 + interest)^years.',
        fix: 'Present value = amount needed later / (1 + yearly interest)^years.' },
      { id: 'pv-times-years', step: 'D2', wrong: `=${f}/((1+${r})*${n})`,
        why: 'You multiplied (1 + interest) by the number of years instead of raising it to that power. Going back several years means dividing by (1 + interest) once for every year, which is a power.',
        fix: 'Use the power sign: amount needed later / (1 + interest)^years.' },
      { id: 'pv-annuity', step: 'D2', wrong: `=${f}*(1-(1+${r})^(-${n}))/${r}`,
        why: 'You treated the amount as a payment that comes every year (an annuity), for example with PV(rate, years, −amount) where the amount sits in the payment place. Here the money is needed only once, at the end.',
        fix: 'Use the one-payment formula: amount needed later / (1 + interest)^years, or =PV(rate, years, 0, −amount needed later).' },
      { id: 'pv-perpetuity', step: 'D2', wrong: `=${f}/${r}`,
        why: 'You divided the amount by the interest rate. That is the formula for a payment that comes every year forever (a perpetuity), not for one amount needed after some years.',
        fix: 'Present value = amount needed later / (1 + yearly interest)^years.' },
      { id: 'pv-pmt', step: 'D2', wrong: `=PMT(${r},${n},-${f})`,
        why: 'PMT gives a payment that is made every year. The question asks for one deposit today, which is a present value.',
        fix: 'Use =PV(rate, years, 0, −amount needed later), or amount needed later / (1 + interest)^years.' },
      { id: 'pv-one-year', step: 'D2', wrong: `=${f}/(1+${r})`,
        why: 'You discounted for one year only (also what NPV with this single amount does). The money is needed after many years, so you divide by (1 + interest) once for each year.',
        fix: 'Raise the bracket to the number of years: amount needed later / (1 + interest)^years.' },
      { id: 'pv-per-year', step: 'D2', wrong: `=${f}/${n}`,
        why: 'You divided the amount by the number of years. That splits the amount into equal parts per year but has nothing to do with interest.',
        fix: 'Divide by the growth factor: amount needed later / (1 + interest)^years.' },
      { id: 'pv-monthly', step: 'D2', wrong: `=${f}/(1+${r}/12)^(${n}*12)`,
        why: 'You turned the yearly interest into a monthly rate and compounded every month. The account pays the interest once a year, so you discount once per year with the yearly rate.',
        fix: 'Use the yearly rate and the number of years: amount needed later / (1 + interest)^years.' },
      { id: 'pv-monthly-rate-years', step: 'D2', wrong: `=${f}/(1+${r}/12)^${n}`,
        why: 'You divided the yearly interest by 12 but still used the number of years as the power. The rate and the number of periods must belong together; here both are per year, so the rate must not be divided.',
        fix: 'Use the yearly rate as it is: amount needed later / (1 + interest)^years.' },
      { id: 'pv-take-off-interest', step: 'D2', wrong: `=${f}-${f}*${r}*${n}`,
        why: 'You took the interest of every year off the amount (rate × years × amount). But the deposit is smaller than the goal, so the interest is earned on a smaller amount, and it also earns interest itself. You must divide by the growth factor.',
        fix: 'Present value = amount needed later / (1 + yearly interest)^years.' },
      { id: 'pv-year-extra', step: 'D2', wrong: `=${f}/(1+${r})^(${n}+1)`,
        why: 'You discounted one year too many (for example by dividing the right answer by (1 + interest) once more). The money is in the account for exactly the number of years given.',
        fix: 'Use the number of years as the power: amount needed later / (1 + interest)^years.' },
      { id: 'pv-year-short', step: 'D2', wrong: `=${f}/(1+${r})^(${n}-1)`,
        why: 'You discounted one year too few (for example years − 1 in the power, or an extra × (1 + interest) in front). The deposit is made today and stays for the full number of years.',
        fix: 'Use the number of years as the power and nothing else: amount needed later / (1 + interest)^years.' },
      { id: 'pv-no-discount', step: 'D2', wrong: `=${f}`,
        why: 'Your answer is (almost) the amount needed later itself, so it was hardly discounted. Either you did not divide by the growth factor at all, or the power ended up on the rate alone, as in (1 + rate^years), and a small rate raised to a big power is almost zero. Because the account pays interest, a smaller deposit today grows into the goal.',
        fix: 'Divide by the whole growth factor: amount needed later / (1 + yearly interest)^years.' },
      { id: 'pv-times-years-after', step: 'D2', wrong: `=${f}/(1+${r})^${n}*${n}`,
        why: 'After discounting you multiplied by the number of years. The discounted amount is already the one deposit you need today; nothing more is done to it.',
        fix: 'Stop after the discount: amount needed later / (1 + interest)^years.' },
      { id: 'pv-bracket-wrong', step: 'D2', wrong: `=(${f}/(1+${r}))^${n}`,
        why: 'The bracket is in the wrong place: you raised the whole amount (divided by 1 + interest) to the power, instead of only (1 + interest).',
        fix: 'Put the power only on (1 + interest): amount needed later / (1 + interest)^years.' },
      { id: 'pv-minus-interest', step: 'D2', wrong: `=${f}/(1+${r})^${n}-${f}*${r}`,
        why: 'After discounting you also took one year\'s interest off the amount. The discount already accounts for all the interest the deposit will earn; nothing more is subtracted.',
        fix: 'Stop after the discount: amount needed later / (1 + interest)^years.' },
      { id: 'pv-rate-as-years', step: 'D2', wrong: `=${f}/(1+${r})^${r}`,
        why: 'You used the interest rate cell as the power instead of the number of years.',
        fix: 'The power is the number of years: amount needed later / (1 + interest)^years.' },
      { id: 'pv-swap', step: 'D2', wrong: `=${f}/(1+${n})^${r}`,
        why: 'You swapped the interest rate and the number of years: the years are inside the bracket and the rate is the power.',
        fix: 'Amount needed later / (1 + yearly interest)^years.' },
      { id: 'pv-negative', step: 'D2', wrong: `=-${f}/(1+${r})^${n}`,
        why: 'Your answer is negative (a minus sign in front, or the PV function, which shows money you pay in as negative). The question asks how much must be put in, which is a positive amount.',
        fix: 'Drop the minus sign, or put a minus in front of PV: =−PV(rate, years, 0, amount needed later).' },
      { id: 'pv-continuous', step: 'D2', wrong: `=${f}*EXP(-${r}*${n})`,
        why: 'You used continuous discounting (EXP). That is for interest added every instant; this account adds interest once a year, so divide by (1 + interest)^years.',
        fix: 'Present value = amount needed later / (1 + yearly interest)^years.' },
      { id: 'pv-rate-as-amount', step: 'D2', wrong: `=${r}/(1+${r})^${n}`,
        why: 'You started from the interest rate cell instead of the amount needed later, so you discounted the rate instead of the money.',
        fix: 'Discount the amount needed later: amount needed later / (1 + interest)^years.' },
    ];
  },
  // </lib lump>
  // <lib simple-compound>
  'simple-compound': function lib(ex, d, ref) {
    const P = d.at(/Amount lent/), r = d.at(/Interest per year/), n = d.at(/Years/);
    return [
      // D1: final amount with compound interest
      { id: 'comp-times-years', step: 'D1', wrong: `=${P}*(1+${r})*${n}`,
        why: 'You multiplied (1 + rate) by the number of years instead of raising it to that power. Compounding means multiplying by (1 + rate) once for every year, which is a power.',
        fix: 'Use the power sign: amount lent × (1 + rate)^years.' },
      { id: 'comp-continuous', step: 'D1', wrong: `=${P}*EXP(${r}*${n})`,
        why: 'You used continuous growth (EXP). That is for interest added every instant; in contract A the interest is added once a year, so you need (1 + rate)^years.',
        fix: 'Compound final amount = amount lent × (1 + rate)^years.' },
      { id: 'comp-monthly', step: 'D1', wrong: `=${P}*(1+${r}/12)^(${n}*12)`,
        why: 'You split the yearly rate into months and compounded every month. The contract adds interest once a year, so compound once per year with the yearly rate.',
        fix: 'Use the yearly rate and the number of years: amount lent × (1 + rate)^years.' },
      { id: 'comp-pv', step: 'D1', wrong: `=PV(${r},${n},0,-${P})`,
        why: 'You used PV, which moves money back in time and gives a smaller amount. The loan grows forward to the end of the period, so you need the future value.',
        fix: 'Use =FV(rate, years, 0, −amount lent), or amount lent × (1 + rate)^years.' },
      { id: 'comp-fv-sign', step: 'D1', wrong: `=FV(${r},${n},0,${P})`,
        why: 'FV gives a negative answer when the amount lent is typed as positive, because the spreadsheet sees money going out and money coming back as opposite signs. The final amount is a positive number.',
        fix: 'Put a minus sign before the amount inside FV: =FV(rate, years, 0, −amount lent).' },
      { id: 'comp-power-on-rate', step: 'D1', wrong: `=${P}*(1+${r}^${n})`,
        why: 'Your final amount is almost exactly the amount lent, so the loan hardly grew. The power ended up on the rate alone (for example (1 + rate^years), or brackets missing so it reads amount × 1 + rate^years). A small rate raised to a big power is almost zero.',
        fix: 'Put the power on the whole bracket: amount lent × (1 + rate)^years.' },
      { id: 'comp-year-short', step: 'D1', wrong: `=${P}*(1+${r})^(${n}-1)`,
        why: 'You let the loan grow one year too few. Interest is added at the end of every year, including the first, so the power is the full number of years.',
        fix: 'Use the number of years as the power: amount lent × (1 + rate)^years.' },
      { id: 'comp-year-extra', step: 'D1', wrong: `=${P}*(1+${r})^(${n}+1)`,
        why: 'You let the loan grow one year too many (for example an extra × (1 + rate) after the power). Interest is added once for each year of the loan, no more.',
        fix: 'Use the number of years as the power, nothing extra: amount lent × (1 + rate)^years.' },
      { id: 'comp-interest-only', step: 'D1', wrong: `=${P}*(1+${r})^${n}-${P}`,
        why: 'You subtracted the amount lent, so your answer is only the interest. The question asks for the final amount, which includes the amount lent.',
        fix: 'Do not subtract the amount lent: amount lent × (1 + rate)^years.' },
      { id: 'comp-from-simple', step: 'D1', wrong: `=D2*(1+${r})^${n}`,
        why: 'You started contract A from the simple-interest final amount instead of the amount lent. Both contracts start from the same amount lent.',
        fix: 'Grow the amount lent: amount lent × (1 + rate)^years.' },
      { id: 'comp-as-simple', step: 'D1', wrong: `=${P}*(1+${r}*${n})`,
        why: 'For contract A you used the simple-interest formula (rate × years). In contract A the interest is added to the loan every year and earns interest itself, so the amount grows by (1 + rate) once for every year: a power, not a multiplication.',
        fix: 'Compound final amount = amount lent × (1 + rate)^years, or =FV(rate, years, 0, −amount lent).' },
      // D2: final amount with simple interest
      { id: 'simp-interest-only', step: 'D2', wrong: `=${P}*${r}*${n}`,
        why: 'This is only the interest of all the years. The final amount also includes the amount lent, which is paid back at the end.',
        fix: 'Simple final amount = amount lent × (1 + rate × years).' },
      { id: 'simp-compound-gain', step: 'D2', wrong: `=${P}*(1+${r})^${n}-${P}`,
        why: 'You compounded contract B and then subtracted the amount lent. In contract B the interest is always worked out on the original amount only, so it is the same every year: rate × years, with no power.',
        fix: 'Simple final amount = amount lent × (1 + rate × years).' },
      { id: 'simp-no-principal', step: 'D2', wrong: `=(1+${r}*${n})`,
        why: 'You worked out the growth factor (1 + rate × years) but did not multiply it by the amount lent, so the answer is a small number instead of an amount of money.',
        fix: 'Multiply by the amount lent: amount lent × (1 + rate × years).' },
      { id: 'simp-plus-not-times', step: 'D2', wrong: `=${P}+${r}*${n}`,
        why: 'You added rate × years to the amount lent without multiplying it by the amount. The interest each year is the rate times the amount lent, in money.',
        fix: 'Simple final amount = amount lent × (1 + rate × years), or amount lent + amount lent × rate × years.' },
      { id: 'simp-one-year', step: 'D2', wrong: `=${P}*${r}`,
        why: 'This is the interest of a single year only. The final amount is the amount lent plus that yearly interest for every year of the loan.',
        fix: 'Simple final amount = amount lent + amount lent × rate × years.' },
      { id: 'simp-year1-amount', step: 'D2', wrong: `=${P}+${P}*(1+${r})*${n}`,
        why: 'You took the amount after one year (amount lent × (1 + rate)) as the yearly interest. The yearly interest is only amount lent × rate; the amount lent itself is not paid every year.',
        fix: 'Yearly interest = amount lent × rate, so the final amount = amount lent + yearly interest × years.' },
      { id: 'simp-extra-growth', step: 'D2', wrong: `=${P}*(1+${r}*${n})*(1+${r})`,
        why: 'You multiplied by (1 + rate) once more at the end, which adds interest on top of the interest. Under simple interest nothing more is added.',
        fix: 'Simple final amount = amount lent × (1 + rate × years), nothing extra.' },
      { id: 'simp-year-extra', step: 'D2', wrong: `=${P}*(1+${r}*(${n}+1))`,
        why: 'You counted one year of interest too many. The interest is paid once for each year of the loan.',
        fix: 'Use exactly the number of years: amount lent × (1 + rate × years).' },
      { id: 'simp-year-short', step: 'D2', wrong: `=${P}*(1+${r}*(${n}-1))`,
        why: 'You counted one year of interest too few. The interest is paid once for each year of the loan, including the first.',
        fix: 'Use exactly the number of years: amount lent × (1 + rate × years).' },
      // D3: interest on interest
      { id: 'ioi-reversed', step: 'D3', wrong: '=D2-D1',
        why: 'You subtracted the wrong way round, so the answer is negative. Compound interest gives more, so take the compound amount minus the simple amount.',
        fix: 'Interest on interest = compound final amount − simple final amount.' },
      { id: 'ioi-total-interest', step: 'D3', wrong: `=D1-${P}`,
        why: 'You took away only the amount lent, which gives all the interest of contract A. Part of it is ordinary (simple) interest; interest on interest is only what is left after the simple final amount is taken away.',
        fix: 'Interest on interest = compound final amount − simple final amount.' },
      { id: 'ioi-minus-interest', step: 'D3', wrong: `=D1-${P}*${r}*${n}`,
        why: 'You subtracted only the simple interest and forgot that the simple final amount also includes the amount lent. The two final amounts must be compared as a whole.',
        fix: 'Interest on interest = compound final amount − simple final amount.' },
      { id: 'ioi-minus-principal-again', step: 'D3', wrong: `=D1-D2-${P}`,
        why: 'You subtracted the amount lent on top of the simple final amount. Both final amounts already include the amount lent, so it drops out of the difference by itself.',
        fix: 'Interest on interest = compound final amount − simple final amount, nothing else.' },
      { id: 'ioi-sum', step: 'D3', wrong: '=D1+D2',
        why: 'You added the two final amounts. Interest on interest is the difference between them: what contract A gives more than contract B.',
        fix: 'Interest on interest = compound final amount − simple final amount.' },
      { id: 'ioi-ratio', step: 'D3', wrong: '=(D1-D2)/D2',
        why: 'You divided the difference by the simple amount, which gives a percentage. The question asks for the interest on interest as an amount of money.',
        fix: 'Do not divide: interest on interest = compound final amount − simple final amount.' },
    ];
  },
  // </lib simple-compound>
  // <lib solve-t>
  'solve-t': function lib(ex, d, ref) {
    const pv = d.at(/Amount today/), fv = d.at(/Amount wanted/), r = d.at(/Return per year/);
    const L = [];
    const add = (id, step, wrong, why, fix) => L.push({ id, step, wrong, why, fix });
    // D1: log of the growth needed
    add('gain-not-growth', 'D3', `=LN((${fv}-${pv})/${pv})/D2`,
      'You took the log of the gain (amount wanted minus amount today, over the amount today). The formula needs how many TIMES bigger the money must get: amount wanted divided by amount today, with nothing subtracted.',
      'Use LN(amount wanted / amount today).');
    add('swapped-amounts', 'D3', `=LN(${pv}/${fv})/D2`,
      'Your number of years is negative. Either the amounts are swapped in the growth factor (amount today divided by amount wanted; upside down its log is negative), or there is a minus sign in front of the formula. When the money grows, both logs are positive, so the years are positive.',
      'Use LN(amount wanted / amount today) / LN(1 + return), with no minus in front.');
    add('ln-of-wanted-only', 'D3', `=LN(${fv})/D2`,
      'You took the log of the amount wanted alone. What matters is how many times the money must grow, so the amount wanted must first be divided by the amount today.',
      'Use LN(amount wanted / amount today).');
    add('lns-divided', 'D3', `=LN(${fv})/LN(${pv})/D2`,
      'You divided the two logs. The log of a ratio is the log of the top MINUS the log of the bottom, not divided: LN(a/b) = LN(a) − LN(b).',
      'Use LN(amount wanted / amount today).');
    add('log10-and-ln', 'D3', `=LOG10(${fv}/${pv})/D2`,
      'You used LOG10 for the growth but LN for the rate. Both logs must be of the same kind (both LN, or both LOG10), otherwise the division gives a wrong number of years.',
      'Use LN in both places: LN(amount wanted / amount today) / LN(1 + return).');
    add('grown-once-more', 'D3', `=LN(${fv}/${pv}*(1+${r}))/D2`,
      'Your answer is exactly one year too many. Either you added 1 year at the end, or you multiplied the growth factor by (1 + return) once more (that adds a year of growth that does not exist). The log formula already gives the exact time from today.',
      'Use LN(amount wanted / amount today) / LN(1 + return), with nothing added.');
    add('one-year-of-growth-removed', 'D3', `=LN(${fv}/(${pv}*(1+${r})))/D2`,
      'You grew the amount today one year before dividing, so one year is missing in the growth you solve for. Use the amount today as it is.',
      'Use LN(amount wanted / amount today).');
    add('rate-in-ratio', 'D3', `=LN(${fv}/${r})/D2`,
      'You divided the amount wanted by the rate instead of by the amount today. The growth factor compares the two amounts of money.',
      'Use LN(amount wanted / amount today).');
    add('ln-twice', 'D3', `=LN(LN(${fv}/${pv}))/D2`,
      'You took the log twice. Take LN of the growth factor once, and divide that by LN(1 + return).',
      'Use LN(amount wanted / amount today) once.');
    add('no-log-of-growth', 'D3', `=${fv}/${pv}/D2`,
      'You divided the growth factor itself by LN(1 + return). The growth factor must also be put into LN: years = LN(growth factor) / LN(1 + return).',
      'Use LN(amount wanted / amount today) on top.');
    // D2: log of 1 + return
    add('rate-not-log', 'D3', `=D1/${r}`,
      'You divided by the rate itself instead of by LN(1 + rate). That is the shortcut for continuous growth; with growth once a year the bottom must be LN(1 + return).',
      'Divide by LN(1 + return).');
    add('log-of-rate', 'D3', `=D1/LN(${r})`,
      'You took LN of the rate without the 1. The money grows by the factor (1 + return) each year, so the log must be of 1 + return.',
      'Use LN(1 + return).');
    add('monthly-rate', 'D3', `=D1/LN(1+${r}/12)`,
      'You divided the return by 12, as if it were added monthly. The result is then a number of months, not years. The question gives a yearly return added once a year.',
      'Use LN(1 + return) with the yearly return as it is.');
    add('effect-monthly', 'D3', `=D1/LN(1+EFFECT(${r},12))`,
      'You turned the return into an effective rate as if it were compounded monthly. The return in the question is already the yearly return you earn, so it must not be converted.',
      'Use LN(1 + return) with the return as it is.');
    add('rate-as-whole', 'D3', `=D1/LN(1+${r}*100)`,
      'You typed the return as a whole number (for example 4.5 instead of 4.5%). Then 1 + return is far too big, and the years come out far too few.',
      'Use the return cell itself, which holds the percent: LN(1 + return).');
    // D3: the number of years
    add('simple-interest', 'D3', `=(${fv}/${pv}-1)/${r}`,
      'You split the total gain evenly over the years (simple interest). But the money also earns interest on earlier interest, so it grows faster and needs fewer years. Use logs to solve for the years.',
      'Use LN(amount wanted / amount today) / LN(1 + return).');
    add('gain-over-log', 'D3', `=(${fv}/${pv}-1)/D2`,
      'You put the gain (growth factor minus 1) on top instead of the log of the growth factor. Top and bottom must both be logs.',
      'Use LN(amount wanted / amount today) / LN(1 + return).');
    if (ref.cells.D4 === undefined) add('rule-of-72', 'D3', `=72/(${r}*100)`,
      'The rule of 72 gives only the time for the money to DOUBLE. Here the money must grow by a different factor, so you need the exact log formula.',
      'Use LN(amount wanted / amount today) / LN(1 + return).');
    else add('rule-of-72-as-answer', 'D3', `=72/(${r}*100)`,
      'You gave the Rule of 72 guess as the answer. It is only a quick approximation to compare with; the exact number of years comes from the logs.',
      'Use LN(amount wanted / amount today) / LN(1 + return), and keep the Rule of 72 only as a check.');
    add('nper-as-payment', 'D3', `=NPER(${r},-${pv},${fv})`,
      'You put the amount today in the payment place of NPER, as if it were paid in every year. It is paid in only once, today, so it belongs in the present value place, and the payment is 0.',
      `Use NPER(return, 0, -amount today, amount wanted), or the log formula.`);
    add('precedence', 'D3', `=LN(${fv})-LN(${pv})/D2`,
      'The brackets are missing: Excel divides before it subtracts, so only LN(amount today) was divided by LN(1 + return). The whole difference of the logs must be divided.',
      'Write (LN(amount wanted) − LN(amount today)) / LN(1 + return), or LN(amount wanted / amount today) / LN(1 + return).');
    add('first-log-only', 'D3', '=D1',
      'You stopped after the log of the growth. That is not yet a number of years: it must still be divided by LN(1 + return), the log of one year\'s growth.',
      'Divide LN(amount wanted / amount today) by LN(1 + return).');
    add('division-inside-ln', 'D3', `=LN(${fv}/${pv}/D2)`,
      'The bracket of LN closes too late: the division by LN(1 + return) ended up inside the log. LN must be taken of the growth factor only, and the result divided afterwards.',
      'Close the bracket after the growth factor: LN(amount wanted / amount today) / LN(1 + return).');
    add('upside-down', 'D3', '=D2/D1',
      'You divided the wrong way round. The number of years is the log of the total growth divided by the log of one year\'s growth.',
      'Use LN(amount wanted / amount today) / LN(1 + return).');
    add('plus-one-year', 'D3', '=D1/D2+1',
      'You added one year. The log formula already gives the exact time from today, so nothing needs to be added.',
      'Use LN(amount wanted / amount today) / LN(1 + return) as it is.');
    add('divided-by-rate-again', 'D3', `=D1/D2/${r}`,
      'You divided by the rate once more. The division by LN(1 + return) already turns the growth into years.',
      'Use LN(amount wanted / amount today) / LN(1 + return), with nothing more.');
    add('rounded', 'D3', '=ROUND(D1/D2,0)',
      'You rounded the years to a whole number. The question asks how long it takes, so give the exact number (you can say in words that the money is enough during that year).',
      'Use LN(amount wanted / amount today) / LN(1 + return) without ROUND.');
    add('log10-over-rate', 'D3', `=LOG10(${fv}/${pv})/${r}`,
      'Two slips: you mixed log kinds (LOG10 on top) and divided by the rate instead of by the log of (1 + return). Both top and bottom must be the same kind of log.',
      'Use LN(amount wanted / amount today) / LN(1 + return).');
    add('negative-sign', 'D3', '=-D1/D2',
      'There is a minus sign in front, so the time comes out negative. Both logs are positive when the money grows, so the years are positive.',
      'Remove the minus: LN(amount wanted / amount today) / LN(1 + return).');
    return L;
  },
  // </lib solve-t>
  // <lib dupont>
  'dupont': function lib(ex, d, ref) {
    if (!d.has(/Debt per krone/)) return [];
    const S = d.at(/Sales/), TA = d.at(/Total assets/), DE = d.at(/Debt per krone/), ROE = d.at(/Return on equity/);
    const L = [];
    const add = (id, step, wrong, why, fix) => L.push({ id, step, wrong, why, fix });
    // D1: equity multiplier
    add('debt-ratio', 'D1', `=${DE}/(1+${DE})`,
      'You worked out debt / (debt + equity), the share of the assets paid with debt. The equity multiplier is total assets per krone of equity: (equity + debt) / equity = 1 + debt per krone of equity.',
      'Use 1 + debt per krone of equity.');
    add('debt-only', 'D1', `=${DE}`,
      'You used the debt per krone of equity as the multiplier. The multiplier is assets per krone of equity, and the assets are the equity itself (1 krone) PLUS the debt.',
      'Use 1 + debt per krone of equity.');
    add('equity-ratio', 'D1', `=1/(1+${DE})`,
      'You worked out equity / total assets (the equity ratio). The equity multiplier is the other way round: total assets / equity.',
      'Use 1 + debt per krone of equity.');
    add('assets-over-sales', 'D1', `=${TA}/${S}`,
      'You divided total assets by sales. That belongs to asset turnover, a different Du Pont part. The equity multiplier is about debt and equity: total assets per krone of equity.',
      'Use 1 + debt per krone of equity.');
    add('extra-one', 'D1', `=2+${DE}`,
      'You added 1 twice. Per krone of equity the assets are 1 krone of equity plus the debt, so only one 1 is added.',
      'Use 1 + debt per krone of equity.');
    add('minus-debt', 'D1', `=1-${DE}`,
      'You subtracted the debt. The assets are paid with equity AND debt, so per krone of equity the assets are 1 PLUS the debt.',
      'Use 1 + debt per krone of equity.');
    add('debt-over-assets', 'D1', `=1+${DE}/${TA}`,
      'You divided the debt per krone of equity by total assets. It is already a ratio (kroner of debt per krone of equity), so it is used as it is.',
      'Use 1 + debt per krone of equity.');
    // D2: equity
    add('sales-over-multiplier', 'D2', `=${S}/D1`,
      'You divided sales by the multiplier. The multiplier is total ASSETS per krone of equity, so equity = total assets / multiplier.',
      'Divide total assets by the equity multiplier.');
    add('times-multiplier', 'D2', `=${TA}*D1`,
      'You multiplied total assets by the multiplier. The multiplier says how many kroner of assets there are per krone of equity, so equity is smaller than assets: divide.',
      'Divide total assets by the equity multiplier.');
    add('assets-minus-ratio', 'D2', `=${TA}-${DE}`,
      'You subtracted the debt per krone of equity from total assets, as if it were an amount of debt in kroner. It is only a ratio; use it through the multiplier.',
      'Divide total assets by the equity multiplier.');
    add('divided-by-debt-ratio', 'D2', `=${TA}/${DE}`,
      'You divided total assets by the debt per krone of equity. The assets per krone of equity are the multiplier (1 + debt per krone), not the debt alone.',
      'Divide total assets by the equity multiplier.');
    add('divided-twice', 'D2', `=${TA}/D1/D1`,
      'You divided by the multiplier twice. Dividing once already turns total assets into equity.',
      'Divide total assets by the equity multiplier once.');
    add('missing-bracket', 'D2', `=${TA}/1+${DE}`,
      'A bracket is missing: Excel divides before it adds, so total assets were divided by 1 and the debt ratio added afterwards. The whole (1 + debt per krone) must be in the bracket.',
      'Write total assets / (1 + debt per krone of equity), or divide by the multiplier cell.');
    add('ratio-added-to-multiplier', 'D2', `=${TA}/(D1+${DE})`,
      'You added the debt per krone of equity once more to the multiplier. The multiplier already contains it.',
      'Divide total assets by the equity multiplier only.');
    add('assets-times-ratio', 'D2', `=${TA}*${DE}`,
      'You multiplied total assets by the debt per krone of equity, as if that were the share of equity. It is debt per krone of equity; equity is total assets divided by (1 + that ratio).',
      'Divide total assets by the equity multiplier.');
    add('assets-minus-sales', 'D2', `=${TA}-${S}`,
      'Equity is not total assets minus sales: sales are income over a year, not something the firm owns or owes. Equity follows from the assets and the multiplier.',
      'Divide total assets by the equity multiplier.');
    // D3: net income
    add('roe-only', 'D3', `=${ROE}`,
      'You gave the return on equity as the net income. ROE is a percentage (net income per krone of equity); to get net income in kroner multiply it by the equity.',
      'Net income = return on equity × equity.');
    add('roe-times-multiplier', 'D3', `=${ROE}*D1`,
      'You multiplied ROE by the equity multiplier instead of by the equity. The multiplier is a ratio; ROE must be applied to the equity in kroner.',
      'Net income = return on equity × equity.');
    add('roe-times-assets', 'D3', `=${ROE}*${TA}`,
      'You applied ROE to total assets (or your equity step ended up equal to total assets). ROE is the return on EQUITY, so it must be multiplied by the equity, which is less than the assets.',
      'Net income = return on equity × (total assets / equity multiplier).');
    add('roe-times-sales', 'D3', `=${ROE}*${S}`,
      'You multiplied ROE by sales. ROE is net income per krone of equity, so it must be multiplied by the equity.',
      'Net income = return on equity × equity.');
    add('times-multiplier-again', 'D3', `=${ROE}*D2*D1`,
      'After finding net income you multiplied it again by the equity multiplier. ROE × equity is already the net income.',
      'Net income = return on equity × equity, with nothing more.');
    add('long-formula-bracket', 'D3', `=${ROE}*${TA}/1+${DE}`,
      'In the long formula a bracket is missing: Excel divides by 1 and adds the debt ratio at the end. Put the whole (1 + debt per krone) in a bracket.',
      'Write return on equity * total assets / (1 + debt per krone of equity), or use the equity cell.');
    add('debt-ratio-not-roe', 'D3', `=${DE}*D2`,
      'You multiplied the equity by the debt per krone of equity instead of by the return on equity. Net income is the owners\' return on their equity.',
      'Net income = return on equity × equity.');
    add('divided-by-100', 'D3', `=${ROE}*D2/100`,
      'You divided by 100. The return cell already holds a percent (a decimal like 0.09), so dividing again makes net income 100 times too small.',
      'Leave out the /100: return on equity × equity.');
    add('roe-as-whole', 'D3', `=${ROE}*100*D2`,
      'You typed the return as a whole number (for example 9 instead of 9%), so net income is 100 times too big.',
      'Use the return on equity cell itself, which holds the percent.');
    add('equity-times-multiplier', 'D3', '=D2*D1',
      'Equity times the multiplier just gives total assets back. Net income comes from ROE: return on equity × equity.',
      'Net income = return on equity × equity.');
    add('turnover-added', 'D3', `=${ROE}*${S}/${TA}*D2`,
      'You multiplied in the asset turnover (sales / total assets) as well. ROE already includes all the Du Pont parts, so net income is just ROE × equity.',
      'Net income = return on equity × equity.');
    add('roe-times-debt', 'D3', `=${ROE}*(${TA}-D2)`,
      'You applied ROE to the debt (total assets minus equity). ROE is the return on the owners\' EQUITY.',
      'Net income = return on equity × equity.');
    add('equity-as-income', 'D3', '=D2',
      'You stopped at the equity. Net income is the return the owners earn on it: multiply the equity by the return on equity.',
      'Net income = return on equity × equity.');
    return L;
  },
  // </lib dupont>
};
