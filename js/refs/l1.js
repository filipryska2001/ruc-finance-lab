// Model solution sheets for lecture 1: one function per exercise. It gets the generated exercise and a helper
// (refs/helper.js) and returns { cells, answers, names }: the solution step by step in cells, with a plain name
// for each step. "Explain my mistake" lines the student's cells up with these steps (js/align.js).
// Every sheet is checked on 300 random versions of its exercise.
export default {
  'cf-identity': function ref(ex, d) {
  const ocf = d.at(/Cash flow from operations/), capex = d.at(/fixed assets/), dnwc = d.at(/working capital/),
    int = d.at(/Interest paid/), div = d.at(/Dividends paid/), neq = d.at(/New shares/);
  return {
    cells: {
      D1: `=${ocf}-${capex}-${dnwc}`,
      D2: `=${div}-${neq}`,
      D3: '=D1-D2',
      D4: `=${int}-D3`,
    },
    answers: ['D1', 'D4'],
    names: {
      D1: 'Cash flow from assets: cash from operations minus the money spent on fixed assets minus the change in working capital',
      D2: 'Cash flow to shareholders: dividends paid minus the money from new shares sold',
      D3: 'Cash flow to creditors: cash flow from assets minus cash flow to shareholders',
      D4: 'Net new borrowing: interest paid minus cash flow to creditors',
    },
  };
},
  'dupont': function ref(ex, d) {
  if (d.has(/Debt per krone/)) {
    // Layout 1: ROE and debt per krone of equity are given. Find equity multiplier, equity, then net income.
    return {
      cells: {
        D1: `=1+${d.at(/Debt per krone/)}`,
        D2: `=${d.at(/Total assets/)}/D1`,
        D3: `=${d.at(/Return on equity/)}*D2`,
      },
      answers: ['D1', 'D3'],
      names: {
        D1: 'Equity multiplier: 1 plus the debt per krone of equity (total assets per krone of equity)',
        D2: 'Total equity: total assets divided by the equity multiplier',
        D3: 'Net income: return on equity times the total equity',
      },
    };
  }
  // Layout 2: net income, sales, total assets and total equity are given. Split ROE into the three Du Pont parts.
  return {
    cells: {
      D1: `=${d.at(/Net income/)}/${d.at(/Sales/)}`,
      D2: `=${d.at(/Sales/)}/${d.at(/Total assets/)}`,
      D3: `=${d.at(/Total assets/)}/${d.at(/Total equity/)}`,
      D4: '=D1*D2*D3',
    },
    answers: ['D1', 'D2', 'D3', 'D4'],
    names: {
      D1: 'Profit margin: net income divided by sales (profit left from each krone of sales)',
      D2: 'Total asset turnover: sales divided by total assets (sales from each krone of assets)',
      D3: 'Equity multiplier: total assets divided by total equity (assets for each krone of equity)',
      D4: 'ROE: the three parts multiplied together (profit margin times asset turnover times equity multiplier)',
    },
  };
},
  'income': function ref(ex, d) {
  const ebit = 'D1', ebt = 'D2', tax = 'D3', ni = 'D4', ocf = 'D5';
  return {
    cells: {
      D1: `=${d.at(/Sales/)}-${d.at(/Cost of goods/)}-${d.at(/Selling/)}-${d.at(/Depreciation/)}`,
      D2: `=${ebit}-${d.at(/Interest paid/)}`,
      D3: `=MAX(0,${ebt}*${d.at(/Tax rate/)})`,
      D4: `=${ebt}-${tax}`,
      D5: `=${ebit}+${d.at(/Depreciation/)}-${tax}`,
    },
    answers: ['D1', 'D4', 'D5'],
    names: {
      D1: 'EBIT: sales minus cost of goods, selling and administration and depreciation',
      D2: 'Profit before tax: EBIT minus the interest paid',
      D3: 'Tax: the profit before tax times the tax rate, zero if there is a loss',
      D4: 'Net income: the profit before tax minus the tax',
      D5: 'Operating cash flow: EBIT plus depreciation added back, minus the tax',
    },
  };
},
  'lump': function ref(ex, d) {
  const rate = d.at(/per year/), years = d.at(/Years/);
  if (d.has(/Amount today/)) {
    // future value: the amount today grows by (1 + r) once for each year
    const pv = d.at(/Amount today/);
    return {
      cells: { D1: `=(1+${rate})^${years}`, D2: `=${pv}*D1` },
      answers: ['D2'],
      names: {
        D1: 'Growth factor: one plus the yearly return, raised to the power of the number of years',
        D2: 'Future value: the amount today times the growth factor',
      },
    };
  }
  // present value: the amount needed later is divided by (1 + r) once for each year
  const fv = d.at(/Amount needed later/);
  return {
    cells: { D1: `=(1+${rate})^${years}`, D2: `=${fv}/D1` },
    answers: ['D2'],
    names: {
      D1: 'Growth factor: one plus the yearly interest, raised to the power of the number of years',
      D2: 'Present value: the amount needed later divided by the growth factor',
    },
  };
},
  'ratios': function ref(ex, d) {
  const sales = d.at(/^Sales$/), cogs = d.at(/^COGS$/), ebit = d.at(/^EBIT$/), int = d.at(/^Interest$/), ni = d.at(/^Net income$/);
  const ta = d.at(/^Total assets$/), ca = d.at(/^Current assets$/), inv = d.at(/^Inventory$/), rec = d.at(/^Receivables$/);
  const cash = d.at(/^Cash$/), cl = d.at(/^Current liabilities$/), te = d.at(/^Total equity$/);
  const R = {
    'Current ratio': [`=${ca}/${cl}`, 'Current ratio: current assets divided by current liabilities'],
    'Quick ratio': [`=(${ca}-${inv})/${cl}`, 'Quick ratio: current assets minus inventory, divided by current liabilities'],
    'Cash ratio': [`=${cash}/${cl}`, 'Cash ratio: cash divided by current liabilities'],
    'Total asset turnover': [`=${sales}/${ta}`, 'Total asset turnover: sales divided by total assets'],
    'Inventory turnover': [`=${cogs}/${inv}`, 'Inventory turnover: COGS (cost of goods sold) divided by inventory'],
    'Receivables turnover': [`=${sales}/${rec}`, 'Receivables turnover: sales divided by receivables'],
    'Total debt ratio': [`=(${ta}-${te})/${ta}`, 'Total debt ratio: total debt (total assets minus equity) divided by total assets'],
    'Debt-equity ratio': [`=(${ta}-${te})/${te}`, 'Debt-equity ratio: total debt (total assets minus equity) divided by total equity'],
    'Equity multiplier': [`=${ta}/${te}`, 'Equity multiplier: total assets divided by total equity'],
    'Times interest earned': [`=${ebit}/${int}`, 'Times interest earned: EBIT divided by interest'],
    'Profit margin': [`=${ni}/${sales}`, 'Profit margin: net income divided by sales'],
    'Return on assets (ROA)': [`=${ni}/${ta}`, 'Return on assets (ROA): net income divided by total assets'],
    'Return on equity (ROE)': [`=${ni}/${te}`, 'Return on equity (ROE): net income divided by total equity'],
  };
  const cells = {}, names = {}, answers = [];
  ex.answers.forEach((a, i) => {
    const key = a.label.replace(/ \((times|%)\)$/, ''), addr = 'D' + (i + 1);
    cells[addr] = R[key][0]; names[addr] = R[key][1]; answers.push(addr);
  });
  return { cells, answers, names };
},
  'simple-compound': function ref(ex, d) {
  const amt = d.at(/Amount lent/), rate = d.at(/Interest per year/), years = d.at(/Years/);
  return {
    cells: {
      D1: `=FV(${rate},${years},0,-${amt})`,
      D2: `=${amt}*(1+${rate}*${years})`,
      D3: '=D1-D2',
    },
    answers: ['D1', 'D2', 'D3'],
    names: {
      D1: 'Final amount with compound interest: the amount lent grows by the yearly rate every year, so use FV with the rate and the years',
      D2: 'Final amount with simple interest: the amount lent plus the same interest every year, times the number of years',
      D3: 'Interest on interest: the compound final amount minus the simple final amount',
    },
  };
},
  'solve-r': function ref(ex, d) {
  const paid = d.at(/Price paid/), got = d.at(/Price received/), t = d.at(/Years/);
  return {
    cells: {
      D1: `=${got}/${paid}`,
      D2: `=D1^(1/${t})`,
      D3: '=D2-1',
    },
    answers: ['D3'],
    names: {
      D1: 'Growth factor: the price received divided by the price paid, how many times the money grew',
      D2: 'Growth per year factor: the growth factor to the power 1 divided by the number of years',
      D3: 'Annual return: the growth per year factor minus 1',
    },
  };
},
  'solve-t': function ref(ex, d) {
  const pv = d.at(/Amount today/), fv = d.at(/Amount wanted/), r = d.at(/Return per year/);
  const cells = { D1: `=LN(${fv}/${pv})`, D2: `=LN(1+${r})`, D3: '=D1/D2' };
  const names = {
    D1: 'Log of the growth needed: LN of the amount wanted divided by the amount today',
    D2: 'Log of the growth factor: LN of one plus the yearly return',
    D3: 'Number of years: the first log divided by the second log',
  };
  if (ex.text.includes('Rule of 72')) {
    cells.D4 = `=72/(${r}*100)`;
    names.D4 = 'Rule of 72 guess: 72 divided by the yearly return in percent';
  }
  return { cells, answers: ['D3'], names };
},
  'tobin': function ref(ex, d) {
  const shares = d.at(/Number of shares/), price = d.at(/^Share price/), debt = d.at(/^Debt/), ta = d.at(/Total assets/);
  return {
    cells: {
      D1: `=${shares}*${price}`,
      D2: `=D1+${debt}`,
      D3: `=D2/${ta}`,
    },
    answers: ['D1', 'D3'],
    names: {
      D1: 'Market value of equity: number of shares times share price',
      D2: 'Value of the whole firm: market value of equity plus debt',
      D3: "Tobin's Q: value of the whole firm divided by the total assets from the balance sheet",
    },
  };
},
  'two-year': function ref(ex, d) {
  const ca1 = d.at(/^Current assets/, 'B'), ca2 = d.at(/^Current assets/, 'C');
  const cl1 = d.at(/^Current liabilities/, 'B'), cl2 = d.at(/^Current liabilities/, 'C');
  const nfa1 = d.at(/^Net fixed assets/, 'B'), nfa2 = d.at(/^Net fixed assets/, 'C');
  const ltd1 = d.at(/^Long-term debt/, 'B'), ltd2 = d.at(/^Long-term debt/, 'C');
  const dep = d.at(/^Depreciation/), int = d.at(/^Interest paid/), newl = d.at(/^New long-term loans/);
  return {
    cells: {
      D1: `=${ca2}+${nfa2}-${cl2}-${ltd2}`,
      D2: `=${ca1}-${cl1}`,
      D3: `=${ca2}-${cl2}`,
      D4: '=D3-D2',
      D5: `=${nfa2}-${nfa1}+${dep}`,
      D6: `=${ltd2}-${ltd1}`,
      D7: `=${newl}-D6`,
      D8: `=${int}-D6`,
    },
    answers: ['D1', 'D4', 'D5', 'D7', 'D8'],
    names: {
      D1: "Owners' equity, year 2: assets minus everything owed (current liabilities and long-term debt)",
      D2: 'Net working capital, year 1: current assets minus current liabilities',
      D3: 'Net working capital, year 2: current assets minus current liabilities',
      D4: 'Change in net working capital: year 2 value minus year 1 value',
      D5: 'Net capital spending: change in net fixed assets plus depreciation',
      D6: 'Net new borrowing: change in long-term debt, year 2 minus year 1',
      D7: 'Long-term debt repaid: new loans taken minus net new borrowing',
      D8: 'Cash flow to creditors: interest paid minus net new borrowing',
    },
  };
},
};
