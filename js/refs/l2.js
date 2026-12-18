// Model solution sheets for lecture 2: one function per exercise. It gets the generated exercise and a helper
// (refs/helper.js) and returns { cells, answers, names }: the solution step by step in cells, with a plain name
// for each step. "Explain my mistake" lines the student's cells up with these steps (js/align.js).
// Every sheet is checked on 300 random versions of its exercise.
export default {
  'balloon': function ref(ex, d) {
  const loan = d.at(/^Loan/), rate = d.at(/Interest per month/), months = d.at(/Months in the payment schedule/), years = d.at(/Agreement ends after/);
  return {
    cells: {
      D1: `=PMT(${rate},${months},-${loan})`,
      D2: `=${years}*12`,
      D3: `=${months}-D2`,
      D4: `=PV(${rate},D3,-D1)`,
    },
    answers: ['D1', 'D4'],
    names: {
      D1: 'Monthly payment: PMT with the monthly interest rate, the months in the payment schedule and the loan',
      D2: 'Payments made so far: years of the agreement times 12 months',
      D3: 'Payments left: months in the payment schedule minus the payments made so far',
      D4: 'Balloon payment: PV of the payments left at the monthly rate, with the monthly payment as the amount each time',
    },
  };
},
  'changing-rate': function ref(ex, d) {
  const rent = d.at(/Monthly rent/);
  const r1 = d.at(/rate, first/), y1 = d.at(/Years, first/);
  const r2 = d.at(/rate, second/), y2 = d.at(/Years, second/);
  return {
    cells: {
      D1: `=${y1}*12`,
      D2: `=${r1}/12`,
      D3: `=${y2}*12`,
      D4: `=${r2}/12`,
      D5: `=PV(D2,D1,-${rent})`,
      D6: `=PV(D4,D3,-${rent})`,
      D7: '=PV(D2,D1,0,-D6)',
      D8: '=D5+D7',
    },
    answers: ['D8'],
    names: {
      D1: 'Number of payments in the first period: years of the first period times 12',
      D2: 'Monthly rate, first period: the yearly rate of the first period divided by 12',
      D3: 'Number of payments in the second period: years of the second period times 12',
      D4: 'Monthly rate, second period: the yearly rate of the second period divided by 12',
      D5: 'Value of block 1 today: PV of the first period payments with the first monthly rate',
      D6: 'Value of block 2 at the start of the second period: PV of the second period payments with the second monthly rate',
      D7: 'Value of block 2 today: the value of block 2 at the start of the second period, moved back through the first period with the first monthly rate',
      D8: 'Present value of the lease: block 1 today plus block 2 today',
    },
  };
},
  'ear': function ref(ex, d) {
  const qa = d.at(/Bank A quoted/), ma = d.at(/Bank A compounding/), qb = d.at(/Bank B quoted/), mb = d.at(/Bank B compounding/);
  // "continuously" is written in the sheet instead of a number of times per year: then use e^q - 1
  const ear = (q, m) => (String(d.raw[m]).toLowerCase() === 'continuous' ? `=EXP(${q})-1` : `=EFFECT(${q}, ${m})`);
  return {
    cells: { D1: ear(qa, ma), D2: ear(qb, mb) },
    answers: ['D1', 'D2'],
    names: {
      D1: 'EAR Bank A: the real yearly rate you earn at Bank A, from its quoted rate and how many times a year interest is added',
      D2: 'EAR Bank B: the real yearly rate you earn at Bank B, from its quoted rate and how many times a year interest is added',
    },
  };
},
  'fee-loan': function ref(ex, d) {
  return {
    cells: {
      D1: `=${d.at(/Cash received/)}+${d.at(/Set-up fee/)}`,
      D2: `=${d.at(/Years/)}*12`,
      D3: `=${d.at(/yearly rate/)}/12`,
      D4: '=PMT(D3,D2,-D1)',
      D5: `=RATE(D2,-D4,${d.at(/Cash received/)})`,
      D6: '=(1+D5)^12-1',
    },
    answers: ['D4', 'D6'],
    names: {
      D1: 'Amount owed: the cash received plus the set-up fee (the fee is added to the debt)',
      D2: 'Number of months: years times 12',
      D3: 'Monthly rate: the yearly rate divided by 12',
      D4: 'Monthly payment: PMT with the monthly rate, the number of months and the amount owed',
      D5: 'True monthly rate: RATE with the number of months, the monthly payment and the cash really received',
      D6: 'Effective annual rate: (1 plus the true monthly rate) to the power 12, minus 1',
    },
  };
},
  'growing': function ref(ex, d) {
  const g = d.at(/increase/), r = d.at(/Discount rate/);
  if (!d.has(/Contract years/)) {
    // growing perpetuity: the rent just paid grows once to get next year's rent
    return {
      cells: {
        D1: `=${d.at(/just paid/)}*(1+${g})`,
        D2: `=D1/(${r}-${g})`,
      },
      answers: ['D2'],
      names: {
        D1: 'Next year rent: the rent just paid times one plus the yearly increase',
        D2: 'PV of the growing perpetuity: next year rent divided by the discount rate minus the increase',
      },
    };
  }
  // growing annuity: the first payment is already next year's payment
  const t = d.at(/Contract years/);
  return {
    cells: {
      D1: `=${d.at(/First-year payment/)}`,
      D2: `=D1/(${r}-${g})`,
      D3: `=((1+${g})/(1+${r}))^${t}`,
      D4: `=D2*(1-D3)`,
    },
    answers: ['D4'],
    names: {
      D1: 'First payment: the payment at the end of the first year',
      D2: 'Value of the growing perpetuity: first payment divided by the discount rate minus the increase',
      D3: 'Growth and discount ratio: one plus the increase divided by one plus the discount rate, to the power of the number of years',
      D4: 'PV of the growing annuity: the growing perpetuity value times one minus the ratio',
    },
  };
},
  'loan-pmt': function ref(ex, d) {
  return {
    cells: { D1: `=${d.at(/rate/)}/${d.at(/per year/)}`, D2: `=${d.at(/Years/)}*${d.at(/per year/)}`, D3: '=PMT(D1,D2,-B1)', D4: '=D3*D2-B1' },
    answers: ['D3', 'D4'],
    names: { D1: 'Monthly rate: the yearly rate divided by the number of payments in a year', D2: 'Number of payments: years times payments per year', D3: 'Monthly payment: PMT with the monthly rate, the number of payments and the loan', D4: 'Total interest: all payments added up, minus the amount borrowed' },
  };
},
  'missing-cf': function ref(ex, d) {
  const rate = d.at(/Discount rate/), pv0 = d.at(/Value today/);
  const addr = [1, 2, 3, 4].map((y) => d.at(new RegExp('^Payment year ' + y + '$'), 'B'));
  const k = [1, 2, 3, 4].find((y) => !d.raw[addr[y - 1]]);
  const args = [1, 2, 3, 4].map((y) => (y === k ? '0' : addr[y - 1]));
  return {
    cells: {
      D1: `=NPV(${rate}, ${args.join(', ')})`,
      D2: `=${pv0}-D1`,
      D3: `=D2*(1+${rate})^${k}`,
    },
    answers: ['D3'],
    names: {
      D1: 'PV of the known payments: NPV at the discount rate, with 0 for the missing year so the other years keep their place',
      D2: 'Missing value today: the value today of all payments minus the PV of the known payments',
      D3: `Cash flow in year ${k}: the missing value today moved forward ${k} years at the discount rate`,
    },
  };
},
  'perpetuity': function ref(ex, d) {
  const pay = d.at(/Yearly payout/), ret = d.at(/Return on the fund/), first = d.at(/First payout in year/);
  return {
    cells: {
      D1: `=${pay}/${ret}`,
      D2: `=D1/(1+${ret})^(${first}-1)`,
    },
    answers: ['D2'],
    names: {
      D1: 'Value one year before the first payment: the yearly payout divided by the return (perpetuity formula)',
      D2: 'Value today: the value from the step above moved back to today, divided by (1 + return) once for each year before the first payment',
    },
  };
},
  'retirement': function ref(ex, d) {
  const W = d.at(/Yearly amount/), N = d.at(/Years in retirement/), r = d.at(/Return on/), age = d.at(/Age today/), ret = d.at(/Retirement age/);
  return {
    cells: {
      D1: `=PV(${r},${N},-${W})`,
      D2: `=${ret}-${age}`,
      D3: `=PMT(${r},D2,0,-D1)`,
    },
    answers: ['D1', 'D3'],
    names: {
      D1: 'Amount needed at retirement: the present value of the yearly amount for the retirement years, at the account return',
      D2: 'Number of deposits: retirement age minus age today',
      D3: 'Annual deposit: PMT with the account return, the number of deposits and the amount needed at retirement',
    },
  };
},
  'savings': function ref(ex, d) {
  const C = d.at(/Yearly deposit/), r = d.at(/Return on the account/), n = d.at(/Number of years/);
  const due = ex.text.includes('the first one today');
  const cells = { D1: `=FV(${r},${n},-${C})` };
  const names = { D1: 'Future value if deposits go in at the end of each year: the normal annuity value at the end of the last year' };
  let fvCell = 'D1';
  if (due) {
    cells.D2 = `=D1*(1+${r})`;
    names.D2 = 'Future value with deposits at the start: the end amount times one plus the return, since each deposit earns one more year';
    fvCell = 'D2';
  }
  const pvCell = due ? 'D3' : 'D2';
  cells[pvCell] = `=${fvCell}/(1+${r})^${n}`;
  names[pvCell] = 'Present value today: the amount in the account at the end, moved back by the number of years';
  return { cells, answers: [fvCell, pvCell], names };
},
};
