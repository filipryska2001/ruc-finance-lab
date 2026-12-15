// Model solution sheets for lecture 7: one function per exercise. It gets the generated exercise and a helper
// (refs/helper.js) and returns { cells, answers, names }: the solution step by step in cells, with a plain name
// for each step. "Explain my mistake" lines the student's cells up with these steps (js/align.js).
// Every sheet is checked on 300 random versions of its exercise.
export default {
  'beta': function ref(ex, d) {
  const be = d.at(/Equity beta/), deOld = d.at(/Old debt/), deNew = d.at(/New debt/), t = d.at(/Tax rate/),
    rf = d.at(/Risk-free/), mrp = d.at(/Market risk premium/), rd = d.at(/Borrowing rate/);
  return {
    cells: {
      D1: `=${be}/(1+(1-${t})*${deOld})`,
      D2: `=D1*(1+(1-${t})*${deNew})`,
      D3: `=${rf}+D2*${mrp}`,
      D4: `=1/(1+${deNew})`,
      D5: `=${deNew}/(1+${deNew})`,
      D6: `=D4*D3+D5*${rd}*(1-${t})`,
    },
    answers: ['D1', 'D2', 'D3', 'D6'],
    names: {
      D1: 'Asset beta (unlevered beta): the equity beta with the old debt taken out, using the old debt-equity ratio and the tax rate',
      D2: 'New equity beta: the asset beta with the new debt put in, using the new debt-equity ratio and the tax rate',
      D3: 'New cost of equity: risk-free rate plus the new equity beta times the market risk premium',
      D4: 'Equity weight E/V: one divided by one plus the new debt-equity ratio',
      D5: 'Debt weight D/V: the new debt-equity ratio divided by one plus the new debt-equity ratio',
      D6: 'New WACC: equity weight times cost of equity, plus debt weight times borrowing rate after tax',
    },
  };
},
  'break-even-ebit': function ref(ex, d) {
  const N = d.at(/Shares outstanding/), P = d.at(/Share price/), Debt = d.at(/New debt/), rd = d.at(/Interest rate/), EBIT = d.at(/Expected EBIT/);
  return {
    cells: {
      D1: `=${EBIT}/${N}`,
      D2: `=${Debt}/${P}`,
      D3: `=${N}-D2`,
      D4: `=${rd}*${Debt}`,
      D5: `=(${EBIT}-D4)/D3`,
      D6: `=D4*${N}/(${N}-D3)`,
    },
    answers: ['D1', 'D5', 'D6'],
    names: {
      D1: 'EPS with no debt: expected EBIT divided by the shares outstanding',
      D2: 'Shares bought back: new debt divided by the share price',
      D3: 'Shares left in the debt plan: shares outstanding minus the shares bought back',
      D4: 'Yearly interest: interest rate times the new debt',
      D5: 'EPS with the debt plan: (expected EBIT minus the yearly interest) divided by the shares left',
      D6: 'Break-even EBIT: yearly interest times the shares outstanding, divided by (shares outstanding minus the shares left)',
    },
  };
},
  'homemade': function ref(ex, d) {
  const V = d.at(/Value of unlevered/), E = d.at(/Equity of levered/), D = d.at(/Debt of levered/), r = d.at(/Interest rate/), ebit = d.at(/EBIT/), X = d.at(/Investor's holding/);
  return {
    cells: {
      D1: `=${ebit}-${r}*${D}`,
      D2: `=D1*${X}/${E}`,
      D3: `=D2/${X}`,
      D4: `=${X}*${D}/${E}`,
      D5: `=${X}+D4`,
      D6: `=D5*${ebit}/${V}`,
      D7: `=D4*${r}`,
      D8: `=D6-D7`,
      D9: `=${ebit}/${V}`,
    },
    answers: ['D2', 'D3', 'D4', 'D9'],
    names: {
      D1: 'Net income of the levered firm: EBIT minus the interest on the debt',
      D2: 'Yearly cash to the investor: net income times the investor share of the equity',
      D3: 'Rate of return: the yearly cash divided by the amount invested in shares',
      D4: 'Amount to borrow: the holding times the debt divided by the equity of the levered firm',
      D5: 'Money put in the unlevered firm: the holding plus the amount borrowed',
      D6: 'Cash earned from the unlevered firm: the money put in times EBIT divided by the value of the unlevered firm',
      D7: 'Interest on the loan: the amount borrowed times the interest rate',
      D8: 'Cash kept: the cash earned minus the interest on the loan',
      D9: 'Cost of equity of the unlevered firm: EBIT divided by its value',
    },
  };
},
  'mm2-no-tax': function ref(ex, d) {
  const wacc = d.at(/WACC/), rd = d.at(/Borrowing/), wNow = d.at(/Debt share now/), wLater = d.at(/Debt share later/);
  return {
    cells: {
      D1: `=${wNow}/(1-${wNow})`,
      D2: `=${wLater}/(1-${wLater})`,
      D3: `=${wacc}+(${wacc}-${rd})*D1`,
      D4: `=${wacc}+(${wacc}-${rd})*D2`,
      D5: `=(1-${wLater})*D4+${wLater}*${rd}`,
    },
    answers: ['D3', 'D4', 'D5'],
    names: {
      D1: 'Debt-to-equity today: the debt share divided by the equity share (1 minus the debt share)',
      D2: 'Debt-to-equity with more debt: the later debt share divided by the later equity share (1 minus the debt share)',
      D3: 'Cost of equity now: the WACC plus the gap between the WACC and the borrowing rate, times debt-to-equity today',
      D4: 'Cost of equity with more debt: the WACC plus the gap between the WACC and the borrowing rate, times the later debt-to-equity',
      D5: 'WACC with more debt: the equity share times the cost of equity with more debt, plus the debt share times the borrowing rate',
    },
  };
},
  'mm2-tax': function ref(ex, d) {
  const de = d.at(/^Debt-equity ratio$/), wacc = d.at(/^WACC$/), rd = d.at(/^Pre-tax cost of debt$/), t = d.at(/^Tax rate$/), de2 = d.at(/^New debt-equity ratio$/);
  const cells = {
    D1: `=1/(1+${de})`,
    D2: `=${de}/(1+${de})`,
    D3: `=${rd}*(1-${t})`,
    D4: `=(${wacc}-D2*D3)/D1`,
    D5: `=${de}*(1-${t})`,
    D6: `=(D4+${rd}*D5)/(1+D5)`,
    D7: `=D6+(D6-${rd})*${de2}*(1-${t})`,
  };
  const names = {
    D1: 'Equity share of the firm, E/V: 1 divided by (1 + debt-equity ratio)',
    D2: 'Debt share of the firm, D/V: debt-equity ratio divided by (1 + debt-equity ratio)',
    D3: 'After-tax cost of debt: pre-tax cost of debt times (1 minus tax rate)',
    D4: 'Cost of equity now: WACC minus debt share times after-tax cost of debt, divided by equity share',
    D5: 'Debt-equity ratio after tax: debt-equity ratio times (1 minus tax rate)',
    D6: 'Cost of equity with no debt (Ru): take the debt out using M&M II with taxes',
    D7: 'Cost of equity at the new debt-equity ratio: Ru plus (Ru minus cost of debt) times the new ratio times (1 minus tax rate)',
  };
  const map = [0, 1, 2].map((i) => ['D4', 'D6', 'D7'][i]);
  return { cells, answers: ex.answers.map((a, i) => map[i]), names };
},
  'recapitalisation': function ref(ex, d) {
  const ebit = d.at(/EBIT/), tax = d.at(/Tax rate/), ru = d.at(/Required return/), debt = d.at(/New debt/), rd = d.at(/Interest rate on debt/);
  return {
    cells: {
      D1: `=${ebit}*(1-${tax})`,
      D2: `=D1/${ru}`,
      D3: `=D2+${tax}*${debt}`,
      D4: `=D3-${debt}`,
      D5: `=${ru}+(${ru}-${rd})*(${debt}/D4)*(1-${tax})`,
      D6: '=D4/D3',
      D7: `=${debt}/D3`,
      D8: `=D6*D5+D7*${rd}*(1-${tax})`,
      D9: '=D1/D8',
    },
    answers: ['D2', 'D3', 'D4', 'D5', 'D8'],
    names: {
      D1: 'Profit after tax: EBIT times (1 minus the tax rate), the profit the owners get every year',
      D2: 'Value with no debt: the profit after tax divided by the required return',
      D3: 'Value with debt: the value with no debt plus the tax rate times the new debt (tax saving)',
      D4: 'Equity after the buy-back: the value with debt minus the new debt',
      D5: 'New cost of equity: the required return plus the gap to the interest rate, times debt over equity, times (1 minus the tax rate)',
      D6: 'Equity weight: equity divided by the firm value',
      D7: 'Debt weight: the new debt divided by the firm value',
      D8: 'New WACC: equity weight times cost of equity, plus debt weight times interest rate times (1 minus the tax rate)',
      D9: 'Check: profit after tax divided by the WACC, which should equal the value with debt',
    },
  };
},
  'tax-shield': function ref(ex, d) {
  const ebit = d.at(/EBIT/), t = d.at(/Tax rate/), D = d.at(/Debt/), rd = d.at(/Interest rate/);
  return {
    cells: {
      D1: `=${D}*${rd}`,
      D2: `=D1*${t}`,
      D3: `=D2/${rd}`,
      D4: `=(${ebit}-D1)*(1-${t})`,
      D5: '=D4+D1',
    },
    answers: ['D2', 'D3', 'D5'],
    names: {
      D1: 'Interest per year: the debt times the interest rate',
      D2: 'Yearly tax saving: the interest times the tax rate',
      D3: 'PV of the tax shield: the yearly tax saving divided by the interest rate, the value today of the saving for ever',
      D4: 'Net income to shareholders: the EBIT minus the interest, times (1 minus the tax rate)',
      D5: 'Cash to shareholders and lenders: the net income plus the interest',
    },
  };
},
  'tax-vs-no-tax': function ref(ex, d) {
  const V = d.at(/Firm value/), ru = d.at(/Cost of equity today/), D = d.at(/New debt/), rd = d.at(/Cost of debt/), t = d.at(/Tax rate/);
  return {
    cells: {
      D1: `=${V}`,
      D2: `=${V}-${D}`,
      D3: `=${ru}+(${ru}-${rd})*${D}/D2`,
      D4: `=${V}+${t}*${D}`,
      D5: `=D4-${D}`,
      D6: `=${ru}+(${ru}-${rd})*(${D}/D5)*(1-${t})`,
    },
    answers: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'],
    names: {
      D1: '(a) Firm value with no taxes: the same as the firm value before the buy-back',
      D2: '(a) Equity value with no taxes: the firm value minus the new debt',
      D3: '(a) Cost of equity with no taxes: the old cost of equity plus the risk gap times debt divided by equity',
      D4: '(b) Firm value with taxes: the firm value plus the tax rate times the new debt (the tax saving)',
      D5: '(b) Equity value with taxes: the firm value with taxes minus the new debt',
      D6: '(b) Cost of equity with taxes: the old cost of equity plus the risk gap times debt divided by the new equity, times (1 minus tax rate)',
    },
  };
},
  'unlevered-value': function ref(ex, d) {
  if (d.has(/^EBIT/)) {
    // version 1: EBIT is given, find net income and the value of the firm
    const ebit = d.at(/^EBIT/), t = d.at(/Tax rate/), ru = d.at(/Required return/);
    return {
      cells: {
        D1: `=${ebit}*(1-${t})`,
        D2: `=D1/${ru}`,
      },
      answers: ['D1', 'D2'],
      names: {
        D1: 'Net income: EBIT times (1 minus the tax rate)',
        D2: 'Firm value: net income divided by the return the shareholders require',
      },
    };
  }
  // version 2: the value is given, find EBIT without tax and with tax
  const E = d.at(/Equity value/), ru = d.at(/^WACC/), t = d.at(/Tax rate/);
  return {
    cells: {
      D1: `=${E}*${ru}`,
      D2: `=D1/(1-${t})`,
    },
    answers: ['D1', 'D2'],
    names: {
      D1: 'EBIT without taxes: firm value times the WACC',
      D2: 'EBIT with tax: the EBIT without taxes divided by (1 minus the tax rate)',
    },
  };
},
};
