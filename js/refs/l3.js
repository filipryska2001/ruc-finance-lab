// Model solution sheets for lecture 3: one function per exercise. It gets the generated exercise and a helper
// (refs/helper.js) and returns { cells, answers, names }: the solution step by step in cells, with a plain name
// for each step. "Explain my mistake" lines the student's cells up with these steps (js/align.js).
// Every sheet is checked on 300 random versions of its exercise.
export default {
  'bond-price': function ref(ex, d) {
  const face = d.at(/Face value/), coupon = d.at(/Coupon rate/), T = d.at(/Years to maturity/), y = d.at(/^Required yield/), y2 = d.at(/^New yield/);
  return {
    cells: {
      D1: `=${coupon}*${face}`,
      D2: `=-PV(${y},${T},D1,${face})`,
      D3: `=-PV(${y2},${T},D1,${face})`,
      D4: '=D3/D2-1',
    },
    answers: ['D2', 'D3', 'D4'],
    names: {
      D1: 'Yearly coupon: coupon rate times face value',
      D2: 'Price at the required yield: the coupons and the face value discounted with the required yield',
      D3: 'New price at the new yield: the same coupons and face value discounted with the new yield',
      D4: 'Percentage change in price: new price divided by the old price, minus 1',
    },
  };
},
  'bond-semi': function ref(ex, d) {
  const F = d.at(/^Face value/), c = d.at(/^Coupon rate/), T = d.at(/^Years/), y = d.at(/^YTM/), m = d.at(/^Coupons per year/);
  return {
    cells: {
      D1: `=${c}*${F}/${m}`,
      D2: `=${y}/${m}`,
      D3: `=${T}*${m}`,
      D4: `=-PV(D2,D3,D1,${F})`,
    },
    answers: ['D4'],
    names: {
      D1: 'Coupon per half-year: the yearly coupon (rate times face value) divided by the coupons per year',
      D2: 'Yield per half-year: the yearly yield divided by the number of coupons per year',
      D3: 'Number of half-year periods: years times coupons per year',
      D4: 'Bond price: PV of the half-year coupons and the face value, using the half-year numbers',
    },
  };
},
  'changing-r': function ref(ex, d) {
  const d0 = d.at(/Dividend just paid/), g = d.at(/Dividend growth/);
  const r13 = d.at(/years 1-3/), r46 = d.at(/years 4-6/), rAfter = d.at(/after year 6/);
  return {
    cells: {
      D1: `=${d0}*(1+${g})`,
      D2: `=D1*(1+${g})`,
      D3: `=D2*(1+${g})`,
      D4: `=D3*(1+${g})`,
      D5: `=D4*(1+${g})`,
      D6: `=D5*(1+${g})`,
      D7: `=D6*(1+${g})`,
      D8: `=D7/(${rAfter}-${g})`,
      D9: `=NPV(${r46},D4,D5,D6+D8)`,
      D10: `=NPV(${r13},D1,D2,D3+D9)`,
    },
    answers: ['D8', 'D9', 'D10'],
    names: {
      D1: 'Dividend in year 1: the dividend just paid times (1 + growth)',
      D2: 'Dividend in year 2: the year 1 dividend times (1 + growth)',
      D3: 'Dividend in year 3: the year 2 dividend times (1 + growth)',
      D4: 'Dividend in year 4: the year 3 dividend times (1 + growth)',
      D5: 'Dividend in year 5: the year 4 dividend times (1 + growth)',
      D6: 'Dividend in year 6: the year 5 dividend times (1 + growth)',
      D7: 'Dividend in year 7: the year 6 dividend times (1 + growth)',
      D8: 'Price at year 6: the year 7 dividend divided by the rate after year 6 minus the growth rate (growing perpetuity)',
      D9: 'Price at year 3: the dividends of years 4 to 6 and the price at year 6, discounted with the rate for years 4 to 6',
      D10: 'Price today: the dividends of years 1 to 3 and the price at year 3, discounted with the rate for years 1 to 3',
    },
  };
},
  'fisher': function ref(ex, d) {
  const target = d.at(/Target/), years = d.at(/^Years$/), ret = d.at(/Return on investments/), inf = d.at(/Inflation/);
  return {
    cells: {
      D1: `=(1+${ret})/(1+${inf})-1`,
      D2: `=PMT(D1,${years},0,-${target})`,
    },
    answers: ['D1', 'D2'],
    names: {
      D1: 'Real rate of return: (1 + nominal return) divided by (1 + inflation), minus 1',
      D2: 'Yearly saving in real terms: PMT with the real rate, the number of years and the target amount',
    },
  };
},
  'gordon-solve': function ref(ex, d) {
  const P = d.at(/Share price/);
  // version 1: solve for D0 (no dividend given, required return and growth given)
  if (!d.has(/Dividend just paid/)) {
    const R = d.at(/Required return/), g = d.at(/growth/);
    return {
      cells: { D1: `=${P}*(${R}-${g})`, D2: `=D1/(1+${g})` },
      answers: ['D2'],
      names: {
        D1: 'Next year dividend D1: share price times the required return minus the dividend growth rate',
        D2: 'Dividend just paid D0: next year dividend divided by one plus the dividend growth rate',
      },
    };
  }
  const D0 = d.at(/Dividend just paid/);
  // version 2: solve for R (dividend just paid and growth given)
  if (d.has(/Dividend growth/)) {
    const g = d.at(/Dividend growth/);
    return {
      cells: { D1: `=${D0}*(1+${g})`, D2: `=D1/${P}+${g}` },
      answers: ['D2'],
      names: {
        D1: 'Next year dividend D1: the dividend just paid times one plus the dividend growth rate',
        D2: 'Required return R: next year dividend divided by the share price, plus the dividend growth rate',
      },
    };
  }
  // version 3: solve for g (dividend just paid and required return given)
  const R = d.at(/Required return/);
  return {
    cells: { D1: `=(${P}*${R}-${D0})/(${P}+${D0})` },
    answers: ['D1'],
    names: {
      D1: 'Growth rate g: share price times the required return minus the dividend just paid, divided by the share price plus the dividend just paid',
    },
  };
},
  'gordon': function ref(ex, d) {
  const g = d.at(/Dividend growth/), R = d.at(/Required return/), D0 = d.at(/just paid/), k = d.at(/Years ahead/);
  return {
    cells: {
      D1: `=${D0}*(1+${g})`,
      D2: `=D1/(${R}-${g})`,
      D3: '=D1/D2',
      D4: `=${g}`,
      D5: `=D2*(1+${g})^${k}`,
    },
    answers: ['D2', 'D3', 'D4', 'D5'],
    names: {
      D1: 'Next year dividend: the dividend just paid times (1 plus the dividend growth)',
      D2: 'Price today: next year dividend divided by (required return minus dividend growth)',
      D3: 'Dividend yield: next year dividend divided by the price today',
      D4: 'Capital-gains yield: the dividend growth rate (the price rises at the same rate)',
      D5: 'Price in later years: price today times (1 plus the dividend growth) to the power of the number of years',
    },
  };
},
  'pull-to-par': function ref(ex, d) {
  const face = d.at(/Face value/), cpn = d.at(/Coupon rate/), ytm = d.at(/YTM/), n = d.at(/Years to maturity/), t = d.at(/Years from now/);
  return {
    cells: {
      D1: `=${face}*${cpn}`,
      D2: `=-PV(${ytm},${n},D1,${face})`,
      D3: `=${n}-${t}`,
      D4: `=-PV(${ytm},D3,D1,${face})`,
      D5: `=(D1+${face})/(1+${ytm})`,
    },
    answers: ['D2', 'D4', 'D5'],
    names: {
      D1: 'Yearly coupon: the face value times the coupon rate',
      D2: 'Price today: the present value of all coupons and the face value at the yield, over the years to maturity',
      D3: 'Years left at the later date: years to maturity minus the years from now',
      D4: 'Price at the later date: the present value of the coupons and the face value at the yield, over the years left',
      D5: 'Price one year before maturity: the last coupon plus the face value, discounted one year at the yield',
    },
  };
},
  'rate-risk': function ref(ex, d) {
  const c = d.at(/Coupon/), y = d.at(/New yield/), face = d.at(/Face value/);
  const yS = d.at(/bond S/), yL = d.at(/bond L/);
  return {
    cells: {
      D1: `=${y}/2`,
      D2: `=${c}*${face}/2`,
      D3: `=${yS}*2`,
      D4: `=${yL}*2`,
      D5: `=-PV(D1,D3,D2,${face})`,
      D6: `=D5/${face}-1`,
      D7: `=-PV(D1,D4,D2,${face})`,
      D8: `=D7/${face}-1`,
    },
    answers: ['D6', 'D8'],
    names: {
      D1: 'New yield per half-year: the new yearly yield divided by 2, because coupons are paid twice a year',
      D2: 'Coupon per half-year: the coupon rate times the face value, divided by 2',
      D3: 'Number of half-years for bond S: its years to maturity times 2',
      D4: 'Number of half-years for bond L: its years to maturity times 2',
      D5: 'New price of bond S: present value of its coupons and face value at the new half-year yield, as a positive number',
      D6: 'Price change of bond S: its new price divided by the face value, minus 1',
      D7: 'New price of bond L: present value of its coupons and face value at the new half-year yield, as a positive number',
      D8: 'Price change of bond L: its new price divided by the face value, minus 1',
    },
  };
},
  'two-stage': function ref(ex, d) {
  const D0 = d.at(/Dividend just paid/), g1 = d.at(/Growth years/), T = d.at(/Years of fast/), g2 = d.at(/Growth after/), R = d.at(/Required return/);
  const years = +d.raw[T];
  const cells = {}, names = {};
  for (let k = 1; k <= years; k++) {
    cells[`D${k}`] = `=${k === 1 ? D0 : 'D' + (k - 1)}*(1+${g1})`;
    names[`D${k}`] = `Dividend in year ${k}: the dividend of the year before times (1 + fast growth rate)`;
  }
  cells[`E1`] = `=D${years}*(1+${g2})`;
  names.E1 = `Dividend in year ${years + 1}: the last fast-growth dividend times (1 + slow growth rate)`;
  cells.E2 = `=E1/(${R}-${g2})`;
  names.E2 = `Price at the end of year ${years}: the next dividend divided by (required return minus slow growth rate)`;
  cells.E3 = `=NPV(${R},D1:D${years})`;
  names.E3 = `Present value of the dividends of years 1 to ${years}: NPV at the required return`;
  cells.E4 = `=E3+E2/(1+${R})^${T}`;
  names.E4 = `Price today: present value of the dividends plus the year-${years} price discounted back ${years} years`;
  return { cells, answers: ['E2', 'E4'], names };
},
  'ytm': function ref(ex, d) {
  const price = d.at(/Price/), face = d.at(/Face value/), coupon = d.at(/Coupon rate/), years = d.at(/Years/), m = d.at(/Coupons per year/);
  return {
    cells: {
      D1: `=${years}*${m}`,
      D2: `=${coupon}*${face}/${m}`,
      D3: `=RATE(D1,D2,-${price},${face})`,
      D4: `=D3*${m}`,
      D5: `=${coupon}*${face}`,
      D6: `=D5/${price}`,
    },
    answers: ['D4', 'D6'],
    names: {
      D1: 'Number of periods: years times coupons per year',
      D2: 'Coupon per period: the coupon rate times the face value, divided by the coupons per year',
      D3: 'Yield per period: the rate found by RATE with the periods, the coupon per period, the price (negative) and the face value',
      D4: 'Yield to maturity per year: the yield per period times the coupons per year',
      D5: 'Yearly coupon: the coupon rate times the face value',
      D6: 'Current yield: the yearly coupon divided by the price',
    },
  };
},
  'zeros': function ref(ex, d) {
  const X = d.at(/Amount to raise/), T = d.at(/Years/), y = d.at(/Required return/), t = d.at(/Tax rate/), F = d.at(/Face value/);
  return {
    cells: {
      D1: `=2*${T}`,
      D2: `=${y}/2`,
      D3: `=${F}/(1+D2)^D1`,
      D4: `=${X}/D3`,
      D5: `=D4*${F}`,
      D6: `=${F}/(1+D2)^(D1-2)`,
      D7: '=D6-D3',
      D8: `=D4*D7*${t}`,
    },
    answers: ['D3', 'D4', 'D5', 'D8'],
    names: {
      D1: 'Number of half-year periods: 2 times the years',
      D2: 'Half-year rate: the yearly required return divided by 2',
      D3: 'Price of one zero: the face value discounted over the half-year periods at the half-year rate',
      D4: 'Number of zeros: the amount to raise divided by the price of one zero',
      D5: 'Total repayment at maturity: the number of zeros times the face value',
      D6: 'Price after one year: the face value discounted over two half-year periods fewer',
      D7: 'Imputed interest per zero: the price after one year minus the price today',
      D8: 'Tax saving in year 1: the number of zeros times the imputed interest times the tax rate',
    },
  };
},
};
