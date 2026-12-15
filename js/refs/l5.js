// Model solution sheets for lecture 5: one function per exercise. It gets the generated exercise and a helper
// (refs/helper.js) and returns { cells, answers, names }: the solution step by step in cells, with a plain name
// for each step. "Explain my mistake" lines the student's cells up with these steps (js/align.js).
// Every sheet is checked on 300 random versions of its exercise.
export default {
  'capm-solve': function ref(ex, d) {
  const er = d.at(/Expected return of the share/);
  if (!d.has(/Beta/)) {
    // beta is asked: beta = (share return - risk-free) / (market return - risk-free)
    const rf = d.at(/Risk-free rate/), rm = d.at(/Expected market return/);
    return {
      cells: {
        D1: `=${er}-${rf}`,
        D2: `=${rm}-${rf}`,
        D3: '=D1/D2',
      },
      answers: ['D3'],
      names: {
        D1: 'Extra return of the share: its expected return minus the risk-free rate',
        D2: 'Market risk premium: the expected market return minus the risk-free rate',
        D3: 'Beta: the share extra return divided by the market risk premium',
      },
    };
  }
  if (d.has(/Risk-free rate/)) {
    // market return and premium are asked
    const beta = d.at(/Beta/), rf = d.at(/Risk-free rate/);
    return {
      cells: {
        D1: `=(${er}-${rf})/${beta}`,
        D2: `=${rf}+D1`,
      },
      answers: ['D2', 'D1'],
      names: {
        D1: 'Market risk premium: the extra return of the share divided by beta',
        D2: 'Expected market return: the risk-free rate plus the market risk premium from the step above',
      },
    };
  }
  // risk-free rate is asked: E(R) = Rf(1 - beta) + beta * Rm, so Rf = (E(R) - beta * Rm) / (1 - beta)
  const beta = d.at(/Beta/), rm = d.at(/Expected market return/);
  return {
    cells: {
      D1: `=${beta}*${rm}`,
      D2: `=${er}-D1`,
      D3: `=1-${beta}`,
      D4: '=D2/D3',
    },
    answers: ['D4'],
    names: {
      D1: 'Beta times the market return',
      D2: 'Share return minus beta times the market return',
      D3: 'One minus beta',
      D4: 'Risk-free rate: the amount from the step above divided by one minus beta',
    },
  };
},
  'capm': function ref(ex, d) {
  const rf = d.at(/Risk-free/), rm = d.at(/Market return/);
  const fA = d.at(/^A:/), bA = d.at(/^A:/, 'C'), fB = d.at(/^B:/), bB = d.at(/^B:/, 'C');
  return {
    cells: {
      D1: `=${rm}-${rf}`,
      D2: `=${rf}+${bA}*D1`,
      D3: `=${rf}+${bB}*D1`,
      D4: `=${fA}-D2`,
      D5: `=${fB}-D3`,
    },
    answers: ['D2', 'D3', 'D1', 'D4', 'D5'],
    names: {
      D1: 'Market risk premium: the market return minus the risk-free rate',
      D2: 'Required return, share A: the risk-free rate plus beta times the market risk premium',
      D3: 'Required return, share B: the risk-free rate plus beta times the market risk premium',
      D4: 'Forecast minus required, share A: the forecast return minus the required return',
      D5: 'Forecast minus required, share B: the forecast return minus the required return',
    },
  };
},
  'geometric': function ref(ex, d) {
  const inv = d.at(/Invested/);
  const addrs = [], rows = [];
  for (let i = 1; d.has(new RegExp('^Return year ' + i + '$')); i++) {
    const a = d.at(new RegExp('^Return year ' + i + '$'));
    addrs.push(a); rows.push(+a.slice(1));
  }
  const cells = {}, names = {};
  rows.forEach((r, i) => {
    cells[`E${r}`] = `=1+${addrs[i]}`;
    names[`E${r}`] = `Growth factor year ${i + 1}: one plus the return of that year`;
  });
  const f1 = rows[0], fl = rows[rows.length - 1];
  cells.D1 = `=AVERAGE(${addrs[0]}:${addrs[addrs.length - 1]})`;
  cells.D2 = `=PRODUCT(E${f1}:E${fl})`;
  cells.D3 = `=D2^(1/COUNT(E${f1}:E${fl}))-1`;
  cells.D4 = `=${inv}*D2`;
  names.D1 = 'Arithmetic average: the plain average of the yearly returns';
  names.D2 = 'Total growth factor: all the yearly growth factors multiplied together';
  names.D3 = 'Geometric average: the total growth factor to the power one over the number of years, minus 1';
  names.D4 = 'Value today: the amount invested times the total growth factor';
  return { cells, answers: ['D1', 'D3', 'D4'], names };
},
  'holding-return': function ref(ex, d) {
  const N = d.at(/^Shares/), P0 = d.at(/Purchase price/), D = d.at(/Dividend per share/), P1 = d.at(/Price today/);
  return {
    cells: {
      D1: `=${D}/${P0}`,
      D2: `=(${P1}-${P0})/${P0}`,
      D3: '=D1+D2',
      D4: `=${N}*(${P1}-${P0}+${D})`,
    },
    answers: ['D1', 'D2', 'D3', 'D4'],
    names: {
      D1: 'Dividend yield: dividend per share divided by the purchase price',
      D2: 'Capital-gains yield: the price change divided by the purchase price',
      D3: 'Total return: dividend yield plus capital-gains yield',
      D4: 'Total gain in money: number of shares times the price change plus the dividend',
    },
  };
},
  'mean-sd': function ref(ex, d) {
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const addr = ex.data.map((row) => d.at(new RegExp('^' + esc(String(row[0])) + '$')));
  const k = addr.length, rng = `${addr[0]}:${addr[k - 1]}`;
  const cells = { D1: `=AVERAGE(${rng})`, D2: `=SUM(E1:E${k})`, D3: `=D2/(COUNT(${rng})-1)`, D4: '=SQRT(D3)' };
  const names = {
    D1: 'Average return: add all the yearly returns and divide by the number of years',
    D2: 'Sum of squared distances: add up the squared distances from the mean',
    D3: 'Variance: the sum of squared distances divided by the number of years minus 1 (past returns)',
    D4: 'Standard deviation: the square root of the variance',
  };
  addr.forEach((a, i) => {
    const c = `E${i + 1}`;
    cells[c] = `=(${a}-D1)^2`;
    names[c] = `Squared distance from the mean, year ${i + 1}: the return minus the mean, then squared`;
  });
  return { cells, answers: ['D1', 'D3', 'D4'], names };
},
  'mix-riskfree': function ref(ex, d) {
  const er = d.at(/Expected return/), beta = d.at(/Beta of the share/), rf = d.at(/Risk-free/), tb = d.at(/Target portfolio beta/);
  return {
    cells: {
      D1: `=${tb}/${beta}`,
      D2: `=D1*${er}+(1-D1)*${rf}`,
      D3: `=(${er}-${rf})/${beta}`,
    },
    answers: ['D1', 'D2', 'D3'],
    names: {
      D1: 'Weight in the share: the target portfolio beta divided by the beta of the share',
      D2: 'Expected return of the portfolio: the share weight times its return, plus the rest in the risk-free rate',
      D3: 'Slope of the SML: the share return minus the risk-free rate, divided by the beta of the share',
    },
  };
},
  'portfolio-beta': function ref(ex, d) {
  const amt = [d.at(/Tech share/), d.at(/Utility share/), d.at(/Bank share/), d.at(/Treasury bills/)];
  const beta = [d.at(/Tech share/, 'C'), d.at(/Utility share/, 'C'), d.at(/Bank share/, 'C')];
  const rows = amt.map((a) => a.slice(1));
  const total = `SUM(${amt[0]}:${amt[3]})`;
  const w = rows.map((r) => `D${r}`);
  const rf = d.at(/Risk-free rate/), mrp = d.at(/Market risk premium/);
  return {
    cells: {
      [w[0]]: `=${amt[0]}/${total}`,
      [w[1]]: `=${amt[1]}/${total}`,
      [w[2]]: `=${amt[2]}/${total}`,
      [w[3]]: `=${amt[3]}/${total}`,
      D6: `=${w[0]}*${beta[0]}+${w[1]}*${beta[1]}+${w[2]}*${beta[2]}+${w[3]}*0`,
      D7: `=${rf}+D6*${mrp}`,
    },
    answers: ['D6', 'D7'],
    names: {
      [w[0]]: 'Weight of tech share: its amount divided by the total amount of the portfolio',
      [w[1]]: 'Weight of utility share: its amount divided by the total amount of the portfolio',
      [w[2]]: 'Weight of bank share: its amount divided by the total amount of the portfolio',
      [w[3]]: 'Weight of treasury bills: its amount divided by the total amount of the portfolio',
      D6: 'Portfolio beta: each weight times its beta, added together (treasury bills have beta 0)',
      D7: 'Expected return of the portfolio from CAPM: risk-free rate plus portfolio beta times the market risk premium',
    },
  };
},
  'portfolio-scenario': function ref(ex, d) {
  // the Weights row holds the portfolio weights of shares A, B, C (columns C, D, E); the states are the rows above it
  const wr = +d.at(/Weights/, 'C').slice(1);
  const shares = ['C', 'D', 'E'];
  const states = [];
  for (let r = 2; r < wr; r++) states.push(r);
  const cells = {}, names = {};
  // one portfolio return per state, in column F
  for (const r of states) {
    cells[`F${r}`] = '=' + shares.map((c) => `${c}${wr}*${c}${r}`).join('+');
    names[`F${r}`] = 'Portfolio return in this state: each share return times its portfolio weight, added up';
  }
  cells.G2 = '=' + states.map((r) => `B${r}*F${r}`).join('+');
  names.G2 = 'Expected portfolio return: the portfolio return in each state times its probability, added up';
  cells.G3 = '=' + states.map((r) => `B${r}*(F${r}-G2)^2`).join('+');
  names.G3 = 'Variance: each state squared distance from the expected return, times its probability, added up';
  cells.G4 = '=SQRT(G3)';
  names.G4 = 'Portfolio standard deviation: the square root of the variance';
  return { cells, answers: [`F${states[0]}`, 'G2', 'G4'], names };
},
  'real-premium': function ref(ex, d) {
  // the yearly return rows are labelled "Return year 1", "Return year 2", ...; find the first and last one
  const rets = ex.data.map((r, i) => [String(r[0]), i + 1]).filter(([l]) => /^Return year \d+$/.test(l));
  const range = 'B' + rets[0][1] + ':B' + rets[rets.length - 1][1];
  return {
    cells: {
      D1: `=AVERAGE(${range})`,
      D2: `=(1+D1)/(1+${d.at(/Inflation/)})-1`,
      D3: `=D1-${d.at(/Treasury bill/)}`,
    },
    answers: ['D1', 'D2', 'D3'],
    names: {
      D1: 'Average nominal return: the plain average of all the yearly returns',
      D2: 'Average real return: (1 plus the nominal return) divided by (1 plus inflation), minus 1',
      D3: 'Average risk premium: the nominal return minus the Treasury bill return (the extra return over a safe investment)',
    },
  };
},
  'scenario': function ref(ex, d) {
  // the states are the rows under the header row; the probability is in B and the return in C
  const last = d.rows;
  const terms = (f) => { const parts = []; for (let i = 2; i <= last; i++) parts.push(f(i)); return parts.join('+'); };
  return {
    cells: {
      D1: `=${terms((i) => `B${i}*C${i}`)}`,
      D2: `=${terms((i) => `B${i}*(C${i}-D1)^2`)}`,
      D3: `=SQRT(D2)`,
    },
    answers: ['D1', 'D2', 'D3'],
    names: {
      D1: 'Expected return: each return times its probability, all added up',
      D2: 'Variance: each state squared distance from the expected return, times its probability, all added up',
      D3: 'Standard deviation: the square root of the variance',
    },
  };
},
  'two-assets': function ref(ex, d) {
  // the two shares: beta in column B, expected return in column C (rows 2 and 3)
  const b1 = 'B2', r1 = 'C2', b2 = 'B3', r2 = 'C3';
  return {
    cells: {
      D1: `=(${r1}-${r2})/(${b1}-${b2})`,
      D2: `=${r1}-${b1}*D1`,
      D3: '=D2+D1',
    },
    answers: ['D1', 'D2', 'D3'],
    names: {
      D1: 'Market risk premium: the difference in expected returns of the two shares, divided by the difference in their betas',
      D2: 'Risk-free rate: the expected return of the first share minus its beta times the market risk premium',
      D3: 'Expected market return: the risk-free rate plus the market risk premium',
    },
  };
},
};
