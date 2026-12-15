// Model solution sheets for lecture 4: one function per exercise. It gets the generated exercise and a helper
// (refs/helper.js) and returns { cells, answers, names }: the solution step by step in cells, with a plain name
// for each step. "Explain my mistake" lines the student's cells up with these steps (js/align.js).
// Every sheet is checked on 300 random versions of its exercise.
export default {
  'aar': function ref(ex, d) {
  const inv = d.at(/Investment/), life = d.at(/Life/), profit = d.at(/Profit before/), tax = d.at(/Tax rate/);
  return {
    cells: {
      D1: `=${inv}/${life}`,
      D2: `=(${profit}-D1)*(1-${tax})`,
      D3: `=${inv}/2`,
      D4: '=D2/D3',
    },
    answers: ['D2', 'D4'],
    names: {
      D1: 'Yearly depreciation: the investment spread evenly over its life',
      D2: 'Net income per year: profit before depreciation and tax, minus depreciation, times (1 minus tax rate)',
      D3: 'Average book value: the value starts at the cost and ends at 0, so the average is the cost divided by 2',
      D4: 'Average accounting return: net income divided by the average book value',
    },
  };
},
  'crossover': function ref(ex, d) {
  const last = d.rows, cells = {}, names = {};
  for (let i = 2; i <= last; i++) {
    cells[`D${i}`] = `=B${i}-C${i}`;
    names[`D${i}`] = `Difference in year ${d.label(`A${i}`)}: plan A cash flow minus plan B cash flow`;
  }
  cells.F2 = `=IRR(D2:D${last})`;
  cells.F3 = `=B2+NPV(F2,B3:B${last})`;
  names.F2 = 'Crossover rate: the IRR of the yearly differences, the rate where both plans have the same NPV';
  names.F3 = 'NPV of plan A at the crossover rate: the year 0 cash flow plus the discounted cash flows of the later years';
  return { cells, answers: ['F2', 'F3'], names };
},
  'mirr': function ref(ex, d) {
  const k = d.at(/^Discount rate/), re = d.at(/^Reinvestment rate/);
  const addr = [], sign = [];
  for (let t = 0; d.has(new RegExp('^Year ' + t + '$')); t++) {
    addr.push(d.at(new RegExp('^Year ' + t + '$')));
    sign.push(Math.sign(Number(d.raw[addr[t]])));
  }
  const N = addr.length, T = N - 1;
  const cells = {}, names = {};
  // discounting approach: negative cash flows after year 0 move back to year 0 with the discount rate
  let pvLater = '';
  for (let t = 1; t <= T; t++) if (sign[t] < 0) pvLater += `+${addr[t]}/(1+${k})^${t}`;
  for (let t = 0; t <= T; t++) {
    const c = `D${t + 1}`;
    if (t === 0) { cells[c] = `=${addr[0]}${pvLater}`; names[c] = 'Discounting approach, year 0: the cost plus the negative later cash flows moved back with the discount rate'; }
    else if (sign[t] < 0) { cells[c] = '=0'; names[c] = `Discounting approach, year ${t}: the negative cash flow was moved back to year 0, so this year becomes 0`; }
    else { cells[c] = `=${addr[t]}`; names[c] = `Discounting approach, year ${t}: the same cash flow as in the data`; }
  }
  // reinvestment approach: every cash flow after year 0 moved forward to the last year
  for (let t = 1; t <= T; t++) {
    const c = `E${t + 1}`;
    cells[c] = `=${addr[t]}*(1+${re})^(H1-${t})`;
    names[c] = `Reinvestment approach, year ${t}: the cash flow moved forward to the last year with the reinvestment rate`;
  }
  // combination approach: negative cash flows back to year 0 (discount rate), positive ones forward to the last year (reinvestment rate)
  for (let t = 0; t <= T; t++) {
    const f = `F${t + 1}`, g = `G${t + 1}`;
    if (sign[t] < 0) {
      cells[f] = t === 0 ? `=${addr[0]}` : `=${addr[t]}/(1+${k})^${t}`;
      names[f] = `Combination approach, year ${t}: the negative cash flow moved back to year 0 with the discount rate`;
    } else { cells[f] = '=0'; names[f] = `Combination approach, year ${t}: no negative cash flow here, so 0`; }
    if (sign[t] > 0) {
      cells[g] = `=${addr[t]}*(1+${re})^(H1-${t})`;
      names[g] = `Combination approach, year ${t}: the positive cash flow moved forward to the last year with the reinvestment rate`;
    } else { cells[g] = '=0'; names[g] = `Combination approach, year ${t}: no positive cash flow here, so 0`; }
  }
  Object.assign(cells, {
    H1: `=COUNT(${addr[0]}:${addr[T]})-1`,
    H2: `=IRR(D1:D${N})`,
    H3: `=SUM(E2:E${N})`,
    H4: `=(H3/(-${addr[0]}))^(1/H1)-1`,
    H5: `=SUM(F1:F${N})`,
    H6: `=SUM(G1:G${N})`,
    H7: '=(H6/(-H5))^(1/H1)-1',
  });
  Object.assign(names, {
    H1: 'Number of years T: the number of cash flows minus one (year 0 is not a year)',
    H2: 'MIRR, discounting approach: the normal IRR of the new cash flows (column D)',
    H3: 'Reinvestment approach, sum: all the cash flows of years 1 to T moved forward to the last year',
    H4: 'MIRR, reinvestment approach: the sum moved forward, divided by the cost, to the power 1 over T, minus 1',
    H5: 'Combination approach, PV of the negative cash flows moved back to year 0 (a negative number)',
    H6: 'Combination approach, FV of the positive cash flows moved forward to the last year',
    H7: 'MIRR, combination approach: the forward amount divided by the backward amount, to the power 1 over T, minus 1',
  });
  return { cells, answers: ['H2', 'H4', 'H7'], names };
},
  'multiple-irr': function ref(ex, d) {
  const rate = d.at(/Required return/);
  const y0 = d.at(/^Year 0$/), y1 = d.at(/^Year 1$/), y2 = d.at(/^Year 2$/);
  return {
    cells: {
      D1: `=IRR(${y0}:${y2}, 0)`,
      D2: `=IRR(${y0}:${y2}, 0.8)`,
      D3: `=${y1}^2-4*${y0}*${y2}`,
      D4: '=SQRT(D3)',
      D5: `=(-${y1}+D4)/(2*${y0})`,
      D6: `=(-${y1}-D4)/(2*${y0})`,
      D7: `=NPV(${rate},${y1}:${y2})+${y0}`,
    },
    answers: ['D1', 'D2', 'D7'],
    names: {
      D1: 'Lower IRR: the IRR found with a low starting guess of 0',
      D2: 'Higher IRR: the IRR found with a high starting guess of 0.8',
      D3: 'Discriminant: the year 1 cash flow squared, minus 4 times the year 0 cash flow times the year 2 cash flow',
      D4: 'Square root of the discriminant',
      D5: 'First root x (1 + IRR): minus the year 1 cash flow plus the square root, divided by 2 times the year 0 cash flow',
      D6: 'Second root x (1 + IRR): minus the year 1 cash flow minus the square root, divided by 2 times the year 0 cash flow',
      D7: 'NPV at the required return: the year 1 and year 2 cash flows discounted at the required return, plus the year 0 cash flow',
    },
  };
},
  'mutually-exclusive': function ref(ex, d) {
  const rate = d.at(/Discount rate/);
  const a0 = d.at(/^0$/), b0 = d.at(/^0$/, 'C');   // year-0 cost of machine A (column B) and of machine B (column C)
  const first = d.at(/^1$/).slice(1), last = String(d.rows);   // rows of year 1 up to the last year
  return {
    cells: {
      D1: `=NPV(${rate},B${first}:B${last})+${a0}`,
      D2: `=NPV(${rate},C${first}:C${last})+${b0}`,
      D3: `=IRR(${a0}:B${last})`,
      D4: `=IRR(${b0}:C${last})`,
      D5: '=MAX(D1,D2)',
    },
    answers: ['D1', 'D2', 'D3', 'D4', 'D5'],
    names: {
      D1: 'NPV of machine A: the years 1 onwards discounted at the rate, plus the year-0 cost',
      D2: 'NPV of machine B: the years 1 onwards discounted at the rate, plus the year-0 cost',
      D3: 'IRR of machine A: the rate that makes the NPV of A zero, using the cash flows from year 0',
      D4: 'IRR of machine B: the rate that makes the NPV of B zero, using the cash flows from year 0',
      D5: 'NPV of the machine to buy: the higher of the two NPVs',
    },
  };
},
  'npv-capm': function ref(ex, d) {
  const beta = d.at(/Beta/), rf = d.at(/Risk-free/);
  // the market return is given in some versions, the market risk premium in others
  const premium = d.has(/Expected market return/)
    ? `(${d.at(/Expected market/)}-${rf})`
    : d.at(/Market risk premium/);
  // the year rows: the first one is year 0 (the cost), the others are the cash flows
  const years = [];
  for (let i = 1; i <= d.rows; i++) if (/^Year \d+$/.test(d.label('B' + i))) years.push('B' + i);
  return {
    cells: {
      D1: `=${rf}+${beta}*${premium}`,
      D2: `=NPV(D1,${years[1]}:${years[years.length - 1]})+${years[0]}`,
    },
    answers: ['D1', 'D2'],
    names: {
      D1: 'Discount rate: the return the owners require (CAPM), risk-free rate plus beta times the market risk premium',
      D2: 'NPV: the year 0 cost plus the present value of the later cash flows, discounted at the discount rate',
    },
  };
},
  'npv-irr': function ref(ex, d) {
  // the cash flow rows are labelled "Year 0", "Year 1", ... ; the last one is found by a loop
  const years = ex.data.map((r, i) => [String(r[0]), i + 1]).filter(([l]) => /^Year \d+$/.test(l));
  const cf0 = d.at(/^Year 0$/), cf1 = d.at(/^Year 1$/), last = 'B' + years[years.length - 1][1];
  return {
    cells: {
      D1: `=NPV(${d.at(/Required return/)}, ${cf1}:${last}) + ${cf0}`,
      D2: `=IRR(${cf0}:${last})`,
    },
    answers: ['D1', 'D2'],
    names: {
      D1: 'NPV: the yearly cash flows discounted at the required return, added up, plus the year 0 cost (negative)',
      D2: 'IRR: the discount rate that makes the NPV of all the cash flows (year 0 to the last year) equal zero',
    },
  };
},
  'npv-operating': function ref(ex, d) {
  const cost = d.at(/Equipment cost/), rev = d.at(/Revenue per year/), cc = d.at(/Cash costs/), yrs = d.at(/Years/), resale = d.at(/Resale value/), r = d.at(/Return on similar/);
  return {
    cells: {
      D1: `=${rev}-${cc}`,
      D2: `=-PV(${r},${yrs},D1,${resale})`,
      D3: `=D2-${cost}`,
      D4: `=RATE(${yrs},D1,-${cost},${resale})`,
    },
    answers: ['D3', 'D4'],
    names: {
      D1: 'Yearly cash flow: revenue per year minus the cash costs per year',
      D2: 'Present value of the business: the yearly cash flows and the resale value, discounted at the return of similar businesses',
      D3: 'NPV: the present value of the business minus the cost of the equipment',
      D4: 'IRR: the rate of return that makes the NPV zero, from the cost, the yearly cash flow and the resale value',
    },
  };
},
  'payback': function ref(ex, d) {
  const k = d.at(/Required return/);
  const last = d.rows - 2; // years 0 .. last
  const cf = (i) => d.at(new RegExp('^Year ' + i + '$')); // e.g. 'B3'
  const row = (i) => parseInt(cf(i).slice(1), 10);
  const cells = {}, names = {};
  for (let i = 0; i <= last; i++) {
    const r = row(i), p = r - 1, c = cf(i);
    // undiscounted running total (column D)
    cells['D' + r] = i === 0 ? `=${c}` : `=D${p}+${c}`;
    names['D' + r] = i === 0
      ? 'Running total at year 0: the cost of the investment, as a negative number'
      : `Running total after year ${i}: the cost and all cash flows up to year ${i}, added together`;
    // discounted cash flow (column F)
    cells['F' + r] = `=${c}/(1+${k})^${i}`;
    names['F' + r] = `Discounted cash flow of year ${i}: the cash flow divided by (1 + required return) to the power of ${i}`;
    // discounted running total (column G)
    cells['G' + r] = i === 0 ? `=F${r}` : `=G${p}+F${r}`;
    names['G' + r] = i === 0
      ? 'Discounted running total at year 0: the discounted cost, as a negative number'
      : `Discounted running total after year ${i}: the discounted cash flows added up so far`;
    if (i >= 1) {
      // helper columns: only the year where the running total turns positive gives a number
      cells['E' + r] = `=IF(D${p}<0,IF(D${r}>=0,${i - 1}+(-D${p})/${c},0),0)`;
      names['E' + r] = `Payback help for year ${i}: if the running total was negative after year ${i - 1} and is not negative after year ${i}, the full years before plus the amount still missing divided by that year's cash flow; otherwise 0`;
      cells['H' + r] = `=IF(G${p}<0,IF(G${r}>=0,${i - 1}+(-G${p})/F${r},0),0)`;
      names['H' + r] = `Discounted payback help for year ${i}: the same as the payback help, but with the discounted running total and the discounted cash flow of that year; otherwise 0`;
    }
  }
  const r1 = row(1), rN = row(last);
  cells.J2 = `=SUM(E${r1}:E${rN})`;
  names.J2 = 'Payback in years: the sum of the payback help column, which holds the one year where the running total turns positive';
  cells.J3 = `=SUM(H${r1}:H${rN})`;
  names.J3 = 'Discounted payback in years: the sum of the discounted payback help column';
  return { cells, answers: ['J2', 'J3'], names };
},
  'pi': function ref(ex, d) {
  const rate = d.at(/Required return/), y0 = d.at(/^Year 0$/);
  const T = ex.data.filter((r) => /^Year \d+$/.test(String(r[0]))).length - 1;
  const first = d.at(/^Year 1$/), last = d.at(new RegExp('^Year ' + T + '$'));
  const cells = {
    D1: `=NPV(${rate},${first}:${last})`,
    D2: `=-${y0}`,
    D3: '=D1/D2',
    D4: '=D1-D2',
  };
  const names = {
    D1: 'PV of future cash flows: NPV of years 1 to ' + T + ' at the required return, without the cost',
    D2: 'Cost of the project: the year 0 cash flow, made positive',
    D3: 'Profitability index: PV of future cash flows divided by the cost',
    D4: 'NPV: PV of future cash flows minus the cost',
  };
  const map = { 'PV of future cash flows': 'D1', 'Profitability index': 'D3', NPV: 'D4' };
  return { cells, answers: ex.answers.map((a) => map[a.label]), names };
},
};
