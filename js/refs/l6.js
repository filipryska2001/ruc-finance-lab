// Model solution sheets for lecture 6: one function per exercise. It gets the generated exercise and a helper
// (refs/helper.js) and returns { cells, answers, names }: the solution step by step in cells, with a plain name
// for each step. "Explain my mistake" lines the student's cells up with these steps (js/align.js).
// Every sheet is checked on 300 random versions of its exercise.
export default {
  'cost-of-debt': function ref(ex, d) {
  const c = d.at(/^Coupon rate$/), T = d.at(/^Years left$/), q = d.at(/^Bond price/), face = d.at(/^Face value$/), t = d.at(/^Tax rate$/);
  const dp = d.at(/^Preference dividend$/), pp = d.at(/^Preference share price$/);
  const cells = {
    D1: `=${c}*${face}/2`,
    D2: `=${q}/100*${face}`,
    D3: `=RATE(2*${T},D1,-D2,${face})`,
    D4: '=D3*2',
    D5: `=D4*(1-${t})`,
    D6: `=${dp}/${pp}`,
  };
  const names = {
    D1: 'Coupon each half-year: coupon rate times face value, divided by 2',
    D2: 'Bond price in money: price as a percent of face value, times face value',
    D3: 'Yield for one half-year: RATE with twice the years, the half-year coupon, minus the bond price and the face value',
    D4: 'Pre-tax cost of debt per year: the half-year yield times 2',
    D5: 'After-tax cost of debt: pre-tax cost of debt times (1 minus tax rate)',
    D6: 'Cost of preference shares: preference dividend divided by the preference share price',
  };
  const map = { 'Pre-tax cost of debt (per year)': 'D4', 'After-tax cost of debt': 'D5', 'Cost of preference shares': 'D6' };
  return { cells, answers: ex.answers.map((a) => map[a.label]), names };
},
  'cost-of-equity': function ref(ex, d) {
  const price = d.at(/Share price/), div = d.at(/Latest dividend/), g = d.at(/Dividend growth/), beta = d.at(/Beta/), rf = d.at(/Treasury bill yield/), rm = d.at(/Expected market return/);
  return {
    cells: {
      D1: `=${div}*(1+${g})`,
      D2: `=D1/${price}+${g}`,
      D3: `=${rm}-${rf}`,
      D4: `=${rf}+${beta}*D3`,
      D5: '=(D2+D4)/2',
    },
    answers: ['D2', 'D4', 'D5'],
    names: {
      D1: 'Next year dividend: the latest dividend grown by one year at the growth rate',
      D2: 'Cost of equity, dividend growth model: next dividend divided by the share price, plus the growth rate',
      D3: 'Market risk premium: the expected market return minus the treasury bill yield',
      D4: 'Cost of equity, CAPM: the treasury bill yield plus beta times the market risk premium',
      D5: 'Average of the two: the dividend model cost and the CAPM cost added and divided by 2',
    },
  };
},
  'flotation': function ref(ex, d) {
  const I = d.at(/Amount needed/), de = d.at(/Debt-equity/), fe = d.at(/Issue cost, shares/), fd = d.at(/Issue cost, bonds/), re = d.at(/Cost of equity/), rd = d.at(/coupon/), t = d.at(/Tax rate/), cf = d.at(/cash flow/i);
  return {
    cells: {
      D1: `=1/(1+${de})`,
      D2: '=1-D1',
      D3: `=D1*${fe}+D2*${fd}`,
      D4: `=${I}/(1-D3)`,
      D5: `=D1*${re}+D2*${rd}*(1-${t})`,
      D6: `=${cf}/D5-D4`,
    },
    answers: ['D3', 'D4', 'D5', 'D6'],
    names: {
      D1: 'Equity weight: the share of equity in the firm, 1 divided by (1 plus the debt-equity ratio)',
      D2: 'Debt weight: the share of debt in the firm, 1 minus the equity weight',
      D3: 'Weighted flotation cost: equity weight times the share fee plus debt weight times the bond fee',
      D4: 'Amount to raise: the amount needed divided by (1 minus the weighted flotation cost), because the fees are paid out of it',
      D5: 'WACC: equity weight times the cost of equity plus debt weight times the coupon times (1 minus the tax rate)',
      D6: 'NPV in millions: the yearly cash flow divided by the WACC, minus the amount to raise',
    },
  };
},
  'project-hurdle': function ref(ex, d) {
  const rf = d.at(/Risk-free/), mrp = d.at(/Market risk/), wacc = d.at(/WACC/);
  const cells = {}, names = {}, rows = {};
  const projects = ['W', 'X', 'Y', 'Z'];
  for (const p of projects) {
    const beta = d.at(new RegExp('^' + p + '$')), row = +beta.slice(1), exp = d.at(new RegExp('^' + p + '$'), 'C');
    rows[p] = row;
    cells[`D${row}`] = `=${rf}+${beta}*${mrp}`;
    names[`D${row}`] = `Required return, project ${p}: risk-free rate plus its beta times the market risk premium (CAPM)`;
    cells[`E${row}`] = `=IF(${exp}>D${row},1,0)`;
    names[`E${row}`] = `Accept with CAPM, project ${p}: 1 if its expected return is above its required return, else 0`;
    cells[`F${row}`] = `=IF(${exp}>${wacc},1,0)`;
    names[`F${row}`] = `Accept with WACC, project ${p}: 1 if its expected return is above the firm WACC, else 0`;
  }
  const first = rows.W, last = rows.Z, sumRow = ex.data.length + 2;
  cells[`E${sumRow}`] = `=SUM(E${first}:E${last})`;
  names[`E${sumRow}`] = 'Projects accepted with CAPM rates: the number of 1s in the CAPM column';
  cells[`F${sumRow}`] = `=SUM(F${first}:F${last})`;
  names[`F${sumRow}`] = 'Projects accepted with the firm WACC: the number of 1s in the WACC column';
  return { cells, answers: [`D${rows.W}`, `D${rows.Z}`, `E${sumRow}`, `F${sumRow}`], names };
},
  'risk-adjusted': function ref(ex, d) {
  const C = d.at(/First-year saving/), g = d.at(/^Growth/), de = d.at(/Debt-equity/), re = d.at(/Cost of equity/), rd = d.at(/After-tax cost of debt/), adj = d.at(/Risk adjustment/);
  return {
    cells: {
      D1: `=1/(1+${de})`,
      D2: `=${de}/(1+${de})`,
      D3: `=D1*${re}+D2*${rd}`,
      D4: `=D3+${adj}`,
      D5: `=${C}/(D4-${g})`,
    },
    answers: ['D3', 'D4', 'D5'],
    names: {
      D1: 'Equity weight: 1 divided by (1 plus the debt-equity ratio)',
      D2: 'Debt weight: the debt-equity ratio divided by (1 plus the debt-equity ratio)',
      D3: 'WACC: equity weight times cost of equity plus debt weight times after-tax cost of debt',
      D4: 'Discount rate for the project: the WACC plus the risk adjustment',
      D5: 'Maximum price: first-year saving divided by (discount rate minus growth)',
    },
  };
},
  'wacc-market': function ref(ex, d) {
  const nb = d.at(/^Number of bonds/), c = d.at(/^Coupon rate/), T = d.at(/^Years to maturity/), q = d.at(/^Bond price/);
  const ns = d.at(/^Number of shares/), ps0 = d.at(/^Share price/), beta = d.at(/^Beta/);
  const np = d.at(/^Preference shares/), pp = d.at(/^Preference share price/), dp = d.at(/^Preference dividend/);
  const rf = d.at(/^Risk-free rate/), mrp = d.at(/^Market risk premium/), t = d.at(/^Tax rate/);
  return {
    cells: {
      D1: '=1000',
      D2: `=${nb}*D1*${q}/100`,
      D3: `=${ns}*${ps0}`,
      D4: `=${np}*${pp}`,
      D5: '=D2+D3+D4',
      D6: '=D3/D5',
      D7: '=D4/D5',
      D8: '=D2/D5',
      D9: `=${rf}+${beta}*${mrp}`,
      D10: `=${c}*D1/2`,
      D11: `=${T}*2`,
      D12: `=RATE(D11,D10,-${q}*D1/100,D1)`,
      D13: '=2*D12',
      D14: `=${dp}/${pp}`,
      D15: `=D6*D9+D7*D14+D8*D13*(1-${t})`,
    },
    answers: ['D5', 'D9', 'D13', 'D14', 'D15'],
    names: {
      D1: 'Face value of one bond: 1,000 (the fixed face value from the question)',
      D2: 'Market value of debt: number of bonds times face value times the price in percent of face',
      D3: 'Market value of ordinary shares: number of shares times share price',
      D4: 'Market value of preference shares: number of shares times their price',
      D5: 'Total market value V: debt plus shares plus preference shares',
      D6: 'Weight of ordinary shares: their value divided by the total value',
      D7: 'Weight of preference shares: their value divided by the total value',
      D8: 'Weight of debt: its value divided by the total value',
      D9: 'Cost of equity (CAPM): risk-free rate plus beta times the market risk premium',
      D10: 'Coupon per half-year: yearly coupon rate times face value, divided by 2',
      D11: 'Number of half-year periods: years to maturity times 2',
      D12: 'Half-year yield of the bond: RATE with the coupon, the price and the face value',
      D13: 'Pre-tax cost of debt: half-year yield times 2 to get a yearly rate',
      D14: 'Cost of preference shares: yearly dividend divided by the price',
      D15: 'WACC: each cost times its weight, debt cost after tax (times 1 minus tax rate), added together',
    },
  };
},
  'wacc-solve': function ref(ex, d) {
  const wacc = d.at(/WACC/), de = d.at(/Debt-equity/), t = d.at(/Tax rate/);
  if (d.has(/Cost of equity/)) {
    // the cost of equity is given, the pre-tax cost of debt is asked
    const re = d.at(/Cost of equity/);
    return {
      cells: {
        D1: `=1/(1+${de})`,
        D2: `=${de}/(1+${de})`,
        D3: `=(${wacc}-D1*${re})/D2`,
        D4: `=D3/(1-${t})`,
      },
      answers: ['D4'],
      names: {
        D1: 'Equity weight E/V: 1 divided by (1 plus the debt-equity ratio)',
        D2: 'Debt weight D/V: the debt-equity ratio divided by (1 plus the debt-equity ratio)',
        D3: 'After-tax cost of debt: the WACC minus the equity part (equity weight times cost of equity), divided by the debt weight',
        D4: 'Pre-tax cost of debt: the after-tax cost of debt divided by (1 minus the tax rate)',
      },
    };
  }
  // the cost of debt is given, the cost of equity is asked
  let kdAT;
  if (d.has(/After-tax cost of debt/)) kdAT = `=${d.at(/After-tax cost of debt/)}`;
  else kdAT = `=${d.at(/Pre-tax cost of debt/)}*(1-${t})`;
  return {
    cells: {
      D1: `=1/(1+${de})`,
      D2: `=${de}/(1+${de})`,
      D3: kdAT,
      D4: `=(${wacc}-D2*D3)/D1`,
    },
    answers: ['D4'],
    names: {
      D1: 'Equity weight E/V: 1 divided by (1 plus the debt-equity ratio)',
      D2: 'Debt weight D/V: the debt-equity ratio divided by (1 plus the debt-equity ratio)',
      D3: 'After-tax cost of debt: the pre-tax cost of debt times (1 minus the tax rate), or the value given if it is already after tax',
      D4: 'Cost of equity: the WACC minus the debt part (debt weight times after-tax cost of debt), divided by the equity weight',
    },
  };
},
  'wacc': function ref(ex, d) {
  const re = d.at(/Required return/), rd = d.at(/Borrowing rate/), t = d.at(/Tax rate/);
  let cells, names;
  if (d.has(/Debt-equity ratio/)) {
    const de = d.at(/Debt-equity ratio/);
    cells = { E1: `=1+${de}`, D1: '=1/E1', D2: `=${de}/E1` };
    names = {
      E1: 'Total value with equity as 1 and debt as the debt-equity ratio: 1 plus the ratio',
      D1: 'Weight of equity (E/V): 1 divided by the total value',
      D2: 'Weight of debt (D/V): the debt-equity ratio divided by the total value',
    };
  } else if (d.has(/Debt share/)) {
    const dv = d.at(/Debt share/);
    cells = { D1: `=1-${dv}`, D2: `=${dv}` };
    names = {
      D1: 'Weight of equity (E/V): 1 minus the debt share of financing',
      D2: 'Weight of debt (D/V): the debt share of financing, as given',
    };
  } else {
    const eq = d.at(/Equity \(market/), dbt = d.at(/Debt \(market/);
    cells = { E1: `=${eq}+${dbt}`, D1: `=${eq}/E1`, D2: `=${dbt}/E1` };
    names = {
      E1: 'Total value of the firm: equity plus debt, both at market value',
      D1: 'Weight of equity (E/V): equity divided by the total value',
      D2: 'Weight of debt (D/V): debt divided by the total value',
    };
  }
  cells.D3 = `=D1*${re}+D2*${rd}*(1-${t})`;
  names.D3 = 'WACC: equity weight times the cost of equity, plus debt weight times the borrowing rate times (1 minus tax rate)';
  return { cells, answers: ['D1', 'D2', 'D3'], names };
},
};
