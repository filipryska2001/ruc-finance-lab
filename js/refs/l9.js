// Model solution sheets for lecture 9: one function per exercise. It gets the generated exercise and a helper
// (refs/helper.js) and returns { cells, answers, names }: the solution step by step in cells, with a plain name
// for each step. "Explain my mistake" lines the student's cells up with these steps (js/align.js).
// Every sheet is checked on 300 random versions of its exercise.
export default {
  'arbitrage': function ref(ex, d) {
  const S = d.at(/Share price/), C = d.at(/Call price/), Pm = d.at(/Put price in the market/);
  const E = d.at(/Exercise price/), rf = d.at(/Risk-free rate/), mo = d.at(/Months to expiry/);
  return {
    cells: {
      D1: `=${mo}/(2*6)`,
      D2: `=${E}*EXP(-${rf}*D1)`,
      D3: `=${C}+D2-${S}`,
      D4: `=ABS(${Pm}-D3)`,
    },
    answers: ['D3', 'D4'],
    names: {
      D1: 'Years to expiry: the number of months divided by 12 (12 months make one year)',
      D2: 'Value today of the exercise price: the exercise price times e to the power of minus the risk-free rate times the years',
      D3: 'Put price according to parity: the call price plus the value today of the exercise price, minus the share price',
      D4: 'Arbitrage profit per share: the difference between the put price in the market and the put price according to parity',
    },
  };
},
  'binomial': function ref(ex, d) {
  const S = d.at(/^Share price today$/), Su = d.at(/^High price$/), Sd = d.at(/^Low price$/), rf = d.at(/^Risk-free rate$/), E = d.at(/^Exercise price$/);
  const cells = {
    D1: `=MAX(${Su}-${E},0)`,
    D2: `=MAX(${Sd}-${E},0)`,
    D3: `=(D1-D2)/(${Su}-${Sd})`,
    D4: `=(D3*${Sd}-D2)/(1+${rf})`,
    D5: `=D3*${S}-D4`,
  };
  const names = {
    D1: 'Call payoff at the high price: high share price minus exercise price, but not below 0',
    D2: 'Call payoff at the low price: low share price minus exercise price, but not below 0',
    D3: 'Delta (shares per call): gap between the two call payoffs divided by gap between the two share prices',
    D4: 'Amount borrowed: shares bought (delta times low price) minus low call payoff, divided by (1 plus risk-free rate)',
    D5: 'Call value today: delta times share price today, minus the amount borrowed',
  };
  const map = { 'Delta (shares per call)': 'D3', 'Amount borrowed': 'D4', 'Call value today': 'D5' };
  return { cells, answers: ex.answers.map((a) => map[a.label]), names };
},
  'black-scholes': function ref(ex, d) {
  const S = d.at(/Share price/), E = d.at(/Exercise price/), rf = d.at(/Risk-free rate/), sig = d.at(/Standard deviation/);
  const time = d.has(/Days to expiry/) ? `=${d.at(/Days to expiry/)}/365` : `=${d.at(/Months to expiry/)}/(3*4)`;
  return {
    cells: {
      D1: time,
      D2: `=(LN(${S}/${E})+(${rf}+${sig}^2/2)*D1)/(${sig}*SQRT(D1))`,
      D3: `=D2-${sig}*SQRT(D1)`,
      D4: '=NORMSDIST(D2)',
      D5: '=NORMSDIST(D3)',
      D6: `=EXP(-${rf}*D1)`,
      D7: `=${S}*D4-${E}*D6*D5`,
      D8: `=D7+${E}*D6-${S}`,
    },
    answers: ['D2', 'D3', 'D7', 'D8'],
    names: {
      D1: 'Time to expiry in years: the days divided by 365, or the months divided by 12 (3 times 4)',
      D2: 'd1: the natural log of share price over exercise price, plus the rate and half the variance, times time; divided by the standard deviation times the square root of time',
      D3: 'd2: d1 minus the standard deviation times the square root of time',
      D4: 'N(d1): the normal distribution of d1 (NORMSDIST)',
      D5: 'N(d2): the normal distribution of d2 (NORMSDIST)',
      D6: 'Discount factor e to the power of minus rate times time: moves the exercise price back to today',
      D7: 'Call value: share price times N(d1), minus the discounted exercise price times N(d2)',
      D8: 'Put value: call value plus the discounted exercise price, minus the share price (put-call parity)',
    },
  };
},
  'executive-options': function ref(ex, d) {
  const S = d.at(/Share price/), E = d.at(/Exercise price/), T = d.at(/Years/), r = d.at(/Risk-free/), v = d.at(/Variance/), N = d.at(/Number of options/);
  return {
    cells: {
      D1: `=SQRT(${v})`,
      D2: `=(LN(${S}/${E})+(${r}+D1^2/2)*${T})/(D1*SQRT(${T}))`,
      D3: `=D2-D1*SQRT(${T})`,
      D4: '=NORMSDIST(D2)',
      D5: '=NORMSDIST(D3)',
      D6: `=EXP(-${r}*${T})`,
      D7: `=${S}*D4-${E}*D6*D5`,
      D8: `=D7*${N}`,
    },
    answers: ['D7', 'D8'],
    names: {
      D1: 'Standard deviation: the square root of the variance of returns',
      D2: 'd1: the natural log of share price over exercise price, plus (risk-free rate plus half the variance) times the years, divided by the standard deviation times the square root of the years',
      D3: 'd2: d1 minus the standard deviation times the square root of the years',
      D4: 'N(d1): the normal distribution value of d1',
      D5: 'N(d2): the normal distribution value of d2',
      D6: 'Discount factor: e to the power of minus the risk-free rate times the years, moves the exercise price back to today',
      D7: 'Value of one option: share price times N(d1), minus the discounted exercise price times N(d2)',
      D8: 'Total value of the grant: the value of one option times the number of options',
    },
  };
},
  'intrinsic': function ref(ex, d) {
  const S = d.at(/Share price/), Ec = d.at(/Call exercise/), C = d.at(/Call price/), Ep = d.at(/Put exercise/), P = d.at(/Put price/);
  return {
    cells: {
      D1: `=MAX(${S}-${Ec},0)`,
      D2: `=${C}-D1`,
      D3: `=MAX(${Ep}-${S},0)`,
      D4: `=${P}-D3`,
    },
    answers: ['D1', 'D2', 'D3', 'D4'],
    names: {
      D1: 'Intrinsic value of the call: share price minus exercise price, or 0 if that is negative',
      D2: 'Time value of the call: call price minus its intrinsic value',
      D3: 'Intrinsic value of the put: exercise price minus share price, or 0 if that is negative',
      D4: 'Time value of the put: put price minus its intrinsic value',
    },
  };
},
  'parity-monthly': function ref(ex, d) {
  const S = d.at(/^Share price/), E = d.at(/Exercise price/), C = d.at(/Call price/), r = d.at(/per month/), m = d.at(/^Months/);
  return {
    cells: {
      D1: `=${E}/(1+${r})^${m}`,
      D2: `=${C}+D1-${S}`,
    },
    answers: ['D1', 'D2'],
    names: {
      D1: 'Present value of the exercise price: exercise price divided by (1 plus the monthly rate) raised to the number of months',
      D2: 'Put price: call price plus the present value of the exercise price, minus the share price',
    },
  };
},
  'parity-put': function ref(ex, d) {
  const S = d.at(/^Share price/), E = d.at(/^Exercise price/), C = d.at(/^Call price/), r = d.at(/^Risk-free rate/), m = d.at(/^Months to expiry/);
  return {
    cells: {
      D1: `=${m}/(3*4)`,
      D2: `=${E}*EXP(-${r}*D1)`,
      D3: `=${C}+D2-${S}`,
    },
    answers: ['D3'],
    names: {
      D1: 'Time to expiry in years: months to expiry divided by 12 (12 months in a year)',
      D2: 'Present value of the exercise price: exercise price times e to the power of minus rate times time',
      D3: 'Put price: call price plus present value of the exercise price, minus the share price',
    },
  };
},
  'parity-solve': function ref(ex, d) {
  const r = d.at(/Risk-free/), months = d.at(/Months to expiry/);
  const cells = { D1: `=${months}/(2*6)` };
  const names = { D1: 'Time in years: the months to expiry divided by 12' };
  let answer;
  if (!d.has(/Exercise price/)) {
    // exercise price is asked: PV(E) = S + P - C, then move it forward in time
    const s = d.at(/Share price/), c = d.at(/Call price/), p = d.at(/Put price/);
    cells.D2 = `=${s}+${p}-${c}`;
    cells.D3 = `=D2*EXP(${r}*D1)`;
    names.D2 = 'Value today of the exercise price: share price plus put price minus call price (put-call parity)';
    names.D3 = 'Exercise price: the value today of the exercise price moved forward in time with e to the power of rate times time';
    answer = 'D3';
  } else if (!d.has(/Call price/)) {
    // call price is asked: PV(E) = E x e^(-rT), then C = S + P - PV(E)
    const s = d.at(/Share price/), e = d.at(/Exercise price/), p = d.at(/Put price/);
    cells.D2 = `=${e}*EXP(-${r}*D1)`;
    cells.D3 = `=${s}+${p}-D2`;
    names.D2 = 'Value today of the exercise price: the exercise price times e to the power of minus rate times time';
    names.D3 = 'Call price: share price plus put price minus the value today of the exercise price (put-call parity)';
    answer = 'D3';
  } else {
    // share price is asked: PV(E) = E x e^(-rT), then S = C + PV(E) - P
    const c = d.at(/Call price/), e = d.at(/Exercise price/), p = d.at(/Put price/);
    cells.D2 = `=${e}*EXP(-${r}*D1)`;
    cells.D3 = `=${c}+D2-${p}`;
    names.D2 = 'Value today of the exercise price: the exercise price times e to the power of minus rate times time';
    names.D3 = 'Share price: call price plus the value today of the exercise price minus put price (put-call parity)';
    answer = 'D3';
  }
  return { cells, answers: [answer], names };
},
  'real-option': function ref(ex, d) {
  const S = d.at(/Value today/), E = d.at(/Purchase price/), T = d.at(/^Years$/);
  const sig = d.at(/Standard deviation/), r = d.at(/Risk-free rate/), ST = d.at(/expiry/);
  return {
    cells: {
      D1: `=(LN(${S}/${E})+(${r}+${sig}^2/2)*${T})/(${sig}*SQRT(${T}))`,
      D2: `=D1-${sig}*SQRT(${T})`,
      D3: '=NORMSDIST(D1)',
      D4: '=NORMSDIST(D2)',
      D5: `=EXP(-${r}*${T})`,
      D6: `=${S}*D3-${E}*D5*D4`,
      D7: `=MAX(${ST}-${E},0)`,
      D8: '=D7-D6',
    },
    answers: ['D6', 'D8'],
    names: {
      D1: 'd1: the natural log of value over price, plus (risk-free rate plus half the variance) times years, divided by the volatility times the square root of years',
      D2: 'd2: d1 minus the volatility times the square root of years',
      D3: 'N(d1): the normal distribution value of d1',
      D4: 'N(d2): the normal distribution value of d2',
      D5: 'Discount factor e^(-rT): the risk-free rate with the years, used to bring the price back to today',
      D6: 'Option value today: value of the property times N(d1), minus the purchase price times the discount factor times N(d2)',
      D7: 'Payoff at expiry: the value at expiry minus the purchase price, or 0 if that is negative',
      D8: 'Profit or loss at expiry: the payoff at expiry minus the option value paid today',
    },
  };
},
};
