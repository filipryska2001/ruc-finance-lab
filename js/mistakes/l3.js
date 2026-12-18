// Typical mistakes for lecture 3 (see js/libcheck.js). Each exercise id maps to (ex, d, ref) => [{ id, step, wrong, why, fix }].
// step = a cell of the model solution in js/refs/l3.js; wrong = the formula a student typically uses there instead,
// written with the model's own cells; why / fix = the explanation, in plain words for a beginner.
export default {
  'rate-risk': function lib(ex, d, ref) {
    const c = d.at(/Coupon/), y = d.at(/New yield/), y0 = d.at(/Old yield/), face = d.at(/Face value/);
    const nS = d.at(/bond S/), nL = d.at(/bond L/);
    const L = [
      { id: 'full-year-coupon', step: 'D2', wrong: `=${c}*${face}`,
        why: 'You used the whole yearly coupon as the payment for each half-year. The bond pays twice a year, so each payment is only half of the yearly coupon.',
        fix: 'Divide the yearly coupon (coupon rate times face value) by 2.' },
      { id: 'yield-as-coupon', step: 'D2', wrong: `=${y}*${face}/2`,
        why: 'You took the new market yield as the coupon rate. The coupon is fixed in the bond contract and does not change when market yields move; only the discount rate changes.',
        fix: 'Compute the coupon with the coupon rate of the bond, not with the yield.' },
      { id: 'coupon-percent-whole', step: 'D2', wrong: `=${c}*100*${face}/2`,
        why: 'You turned the coupon rate into a whole number (for example 5 instead of 5%), so the coupon became a hundred times too big.',
        fix: 'Use the coupon rate cell as it is (it is already a percent).' },
      { id: 'old-yield', step: 'D1', wrong: `=${y0}/2`,
        why: 'You discounted with the old yield. At the old yield the bonds are worth exactly their face value, so nothing changes; the question is what happens after yields move.',
        fix: 'Use the new yield (divided by 2) as the rate for each half-year.' },
      { id: 'yield-not-halved', step: 'D1', wrong: `=${y}`,
        why: 'You used the yearly yield as the rate for each half-year. When the periods are half-years, the rate must also be per half-year.',
        fix: 'Divide the new yearly yield by 2.' },
      { id: 'yield-percent-whole', step: 'D1', wrong: `=${y}*100/2`,
        why: 'You typed the yield as a whole number (for example 2 instead of 2%). The spreadsheet then reads it as 200%.',
        fix: 'Keep the yield as a percent: new yield divided by 2, with no times 100.' },
      { id: 'periods-not-doubled-S', step: 'D3', wrong: `=${nS}`,
        why: 'You used the years of bond S as the number of periods. The coupon is paid twice a year, so there are twice as many periods as years.',
        fix: 'Multiply the years of bond S by 2.' },
      { id: 'periods-not-doubled-L', step: 'D4', wrong: `=${nL}`,
        why: 'You used the years of bond L as the number of periods. The coupon is paid twice a year, so there are twice as many periods as years.',
        fix: 'Multiply the years of bond L by 2.' },
      { id: 'periods-doubled-twice-S', step: 'D3', wrong: `=${nS}*2*2`,
        why: 'You doubled the number of periods of bond S twice. Years times 2 already gives the number of half-years.',
        fix: 'Multiply the years by 2 only once.' },
      { id: 'periods-doubled-twice-L', step: 'D4', wrong: `=${nL}*2*2`,
        why: 'You doubled the number of periods of bond L twice. Years times 2 already gives the number of half-years.',
        fix: 'Multiply the years by 2 only once.' },
    ];
    for (const [P, N, Nx, name, other] of [['D5', 'D3', 'D4', 'S', 'L'], ['D7', 'D4', 'D3', 'L', 'S']]) {
      const s = name.toLowerCase();
      L.push(
        { id: `periods-of-${other.toLowerCase()}-for-${s}`, step: P, wrong: `=-PV(D1,${Nx},D2,${face})`,
          why: `You priced bond ${name} with the number of half-years of bond ${other}. Each bond must be priced with its own time to maturity.`,
          fix: `Use the number of half-years of bond ${name} in PV.` },
        { id: `no-face-${s}`, step: P, wrong: `=-PV(D1,${N},D2)`,
          why: `You left the face value out of PV for bond ${name}, so only the coupons are counted. The bond also repays its face value at maturity.`,
          fix: 'Put the face value as the 4th argument of PV.' },
        { id: `face-not-discounted-${s}`, step: P, wrong: `=-PV(D1,${N},D2)+${face}`,
          why: `You added the face value of bond ${name} at full size. It is only paid at maturity, so it must be discounted like the coupons.`,
          fix: 'Put the face value inside PV as the 4th argument instead of adding it afterwards.' },
        { id: `no-coupons-${s}`, step: P, wrong: `=-PV(D1,${N},0,${face})`,
          why: `You discounted only the face value of bond ${name} and left out the coupons. The bond pays a coupon every half-year, and those payments are part of its price.`,
          fix: 'Put the coupon per half-year as the 3rd argument of PV.' },
        { id: `one-coupon-${s}`, step: P, wrong: `=-PV(D1,${N},0,${face})+D2`,
          why: `You added just one coupon to the discounted face value of bond ${name}. The bond pays a coupon every half-year until maturity, and all of them must be discounted.`,
          fix: 'Put the coupon per half-year as the 3rd argument of PV; PV then counts every coupon.' },
        { id: `annual-coupon-in-pv-${s}`, step: P, wrong: `=-PV(D1,${N},${c}*${face},${face})`,
          why: `In the PV for bond ${name} you used the whole yearly coupon for each half-year, so the bond pays twice as much as it really does.`,
          fix: 'Use the coupon per half-year (yearly coupon divided by 2).' },
        { id: `old-yield-in-pv-${s}`, step: P, wrong: `=-PV(${y0}/2,${N},D2,${face})`,
          why: `You priced bond ${name} with the old yield. At the old yield a bond that sold at par is still worth its face value, so you miss the effect of the yield change.`,
          fix: 'Use the new half-year yield as the rate in PV.' },
        { id: `rate-nper-swapped-${s}`, step: P, wrong: `=-PV(${N},D1,D2,${face})`,
          why: 'You swapped the rate and the number of periods in PV. PV needs the rate first and the number of periods second.',
          fix: 'Write PV(rate per half-year, number of half-years, coupon, face value).' },
        { id: `pv-sign-${s}`, step: P, wrong: `=PV(D1,${N},D2,${face})`,
          why: 'PV gives a negative number when the payments are positive (it shows what you must pay). Without the minus sign the price is negative.',
          fix: 'Put a minus sign in front of PV so the price is positive.' },
      );
    }
    L.push(
      { id: 'extra-discount-s', step: 'D5', wrong: `=-PV(D1,D3,D2,${face})/(1+D1)`,
        why: 'You discounted bond S one more half-year after PV. PV already brings every payment back to today.',
        fix: 'Use the PV result as the price, without dividing again.' },
      { id: 'perpetuity-l', step: 'D7', wrong: '=D2/D1',
        why: 'You priced bond L as if it paid coupons forever (coupon divided by the rate). Bond L ends at a fixed date and then repays its face value, so it must be priced with PV over its real number of half-years.',
        fix: 'Use PV with the half-year rate, the number of half-years of bond L, the coupon and the face value.' },
    );
    for (const [A, P, N, name] of [['D6', 'D5', nS, 'S'], ['D8', 'D7', nL, 'L']]) {
      const s = name.toLowerCase();
      L.push(
        { id: `rule-of-thumb-${s}`, step: A, wrong: `=-(${y}-${y0})*${N}`,
          why: `You estimated the change of bond ${name} as the yield change times its years. That shortcut is not the price change; it ignores the coupons and discounting.`,
          fix: 'Price the bond at the new yield with PV, then compare the new price with the old price.' },
        { id: `yield-change-as-price-change-${s}`, step: A, wrong: `=${y0}-${y}`,
          why: `You said the price of bond ${name} changes by the same percent as the yield. The price change depends on how long the bond runs; you have to price it at the new yield.`,
          fix: 'Compute the new price with PV, then divide it by the old price and subtract 1.' },
        { id: `no-minus-one-${s}`, step: A, wrong: `=${P}/${face}`,
          why: 'New price divided by old price shows the new price as a share of the old one, not the change. You still need to subtract 1.',
          fix: 'Subtract 1 after dividing the new price by the old price.' },
        { id: `money-change-${s}`, step: A, wrong: `=${P}-${face}`,
          why: 'You gave the change in money, but the question asks for the change in percent.',
          fix: 'Divide the new price by the old price and subtract 1.' },
        { id: `wrong-direction-${s}`, step: A, wrong: `=${face}/${P}-1`,
          why: 'You divided the old price by the new price. A change is always measured from the old value: new divided by old, minus 1.',
          fix: 'Put the new price on top and the old price (face value) below.' },
        { id: `sign-flip-${s}`, step: A, wrong: `=1-${P}/${face}`,
          why: 'You wrote 1 minus new/old, which flips the sign: a price rise shows as a fall and the other way round.',
          fix: 'Write new price divided by old price, minus 1.' },
        { id: `minus-old-yield-${s}`, step: A, wrong: `=${P}/${face}-1-${y0}`,
          why: 'You also subtracted the old yield. The price change is only new price over old price minus 1; the yield is not part of it.',
          fix: 'Remove the yield from this formula.' },
        { id: `bracket-face-minus-one-${s}`, step: A, wrong: `=${P}/(${face}-1)-1`,
          why: 'The brackets are in the wrong place: you divided by (face value minus 1) instead of dividing by the face value and then subtracting 1.',
          fix: 'Write new price / face value - 1, with no bracket around face value - 1.' },
        { id: `divided-by-coupon-rate-${s}`, step: A, wrong: `=${P}/${c}-1`,
          why: 'You divided the new price by the coupon rate. The change must compare the new price with the old price, which is the face value here (the bond sold at par).',
          fix: 'Divide the new price by the face value, then subtract 1.' },
      );
    }
    const drop = new Set(['annual-coupon-in-pv-s', 'divided-by-coupon-rate-s', 'bracket-face-minus-one-s']);
    return L.filter((e) => !drop.has(e.id));
  },
  'ytm': function lib(ex, d, ref) {
    const price = d.at(/Price/), face = d.at(/Face value/), coupon = d.at(/Coupon rate/), years = d.at(/Years/), m = d.at(/Coupons per year/);
    const k = +d.raw[m];
    const L = [
      { id: 'years-not-times-m', step: 'D1', wrong: `=${years}`, only: k > 1,
        why: 'You used the number of years as the number of periods. The coupon is paid more than once a year, so there are more periods than years.',
        fix: 'Multiply the years by the number of coupons per year.' },
      { id: 'one-year-short', step: 'D3', wrong: `=RATE((${years}-1)*${m},D2,-${price},${face})`,
        why: 'You counted one year too few. The bond pays a coupon every period until maturity, including the last year.',
        fix: 'Use all the years to maturity times the coupons per year.' },
      { id: 'yearly-coupon-per-period', step: 'D2', wrong: `=${coupon}*${face}`, only: k > 1,
        why: 'You used the whole yearly coupon as the payment for each period. When coupons are paid several times a year, each payment is only part of the yearly coupon.',
        fix: 'Divide the yearly coupon by the number of coupons per year.' },
      { id: 'coupon-on-price-rate', step: 'D2', wrong: `=${coupon}*${price}/${m}`,
        why: 'You worked out the coupon on the price. The coupon rate is always applied to the face value, whatever the bond sells for.',
        fix: 'Multiply the coupon rate by the face value.' },
      { id: 'coupon-rate-as-money-rate', step: 'D2', wrong: `=${coupon}*100/${m}`,
        why: 'You typed the coupon rate number as the coupon in money (for example 4.5 instead of 45). The coupon in money is the coupon rate times the face value.',
        fix: 'Multiply the coupon rate by the face value to get the coupon in money.' },
      { id: 'no-face-in-rate', step: 'D3', wrong: `=RATE(D1,D2,-${price})`,
        why: 'You left the face value out of RATE, so it ignores the face value repaid at maturity.',
        fix: 'Put the face value as the 4th argument of RATE.' },
      { id: 'signs-swapped-in-rate', step: 'D3', wrong: `=RATE(D1,D2,${price},-${face})`,
        why: 'You gave the price and the face value the wrong signs. In RATE money you pay is negative and money you get is positive: you pay the price and get the coupons and the face value.',
        fix: 'Write the price with a minus sign and the coupon and face value as positive numbers.' },
      { id: 'coupon-rate-as-ytm', step: 'D4', wrong: `=${coupon}`,
        why: 'Your yield equals the coupon rate. That happens when you take the coupon rate (or yearly coupon divided by face value) as the yield, or put the face value instead of the price into RATE. The coupon rate is only the yield when the bond sells at its face value; here the price is different.',
        fix: 'Use RATE with the periods, the coupon per period, the price you pay (negative) and the face value.' },
      { id: 'current-yield-as-ytm', step: 'D4', wrong: `=D5/${price}`,
        why: 'You gave the current yield as the yield to maturity. The current yield only looks at the coupon; the yield to maturity also counts the gain or loss between the price and the face value.',
        fix: 'Solve for the yield to maturity with RATE.' },
      { id: 'approximation-ytm', step: 'D4', wrong: `=(D5+(${face}-${price})/${years})/((${face}+${price})/2)`,
        why: 'You used the rough approximation formula. It only comes close to the yield to maturity; the exact yield is the rate that makes the discounted payments equal the price.',
        fix: 'Use RATE to find the exact yield.' },
      { id: 'cy-plus-gain-ytm', step: 'D4', wrong: `=D5/${price}+(${face}-${price})/${years}/${price}`,
        why: 'You added the current yield and the yearly price gain as separate pieces. That shortcut ignores discounting, so it is not the yield to maturity.',
        fix: 'Use RATE to find the exact yield.' },
      { id: 'zero-coupon-ytm', step: 'D4', wrong: `=(${face}/${price})^(1/${years})-1`,
        why: 'You used the zero-coupon formula, as if the bond paid no coupons. This bond pays coupons, and they are part of its yield.',
        fix: 'Use RATE, which counts both the coupons and the face value.' },
      { id: 'premium-as-ytm', step: 'D4', wrong: `=${price}/${face}-1`,
        why: 'You turned the price difference into a yield. That ignores the coupons and how many years the bond runs.',
        fix: 'Use RATE with the periods, the coupon per period, the price (negative) and the face value.' },
      { id: 'coupon-rate-added', step: 'D4', wrong: `=D3*${m}+${coupon}`,
        why: 'You added the coupon rate on top of the RATE result. RATE already includes the coupons, so they are counted twice.',
        fix: 'Use the RATE result times the coupons per year, nothing added.' },
      { id: 'not-times-m', step: 'D4', wrong: '=D3', only: k > 1,
        why: 'You gave the yield per period as the yearly yield. The yield to maturity is quoted per year, so the period yield must be multiplied by the coupons per year.',
        fix: 'Multiply the yield per period by the coupons per year.' },
      { id: 'divided-by-m', step: 'D4', wrong: `=D3/${m}`, only: k > 1,
        why: 'You divided the yield per period by the coupons per year. A year has several periods, so you must multiply, not divide.',
        fix: 'Multiply the yield per period by the coupons per year.' },
      k > 1
        ? { id: 'effective-instead-of-quoted', step: 'D4', wrong: `=(1+D3)^${m}-1`,
            why: 'You compounded the period yield into an effective yearly rate. The yield to maturity is quoted per year as the period yield times the number of periods, without compounding.',
            fix: 'Multiply the yield per period by the coupons per year.' }
        : { id: 'compounded-twice', step: 'D4', wrong: '=(1+D3)^2-1',
            why: 'You compounded the yield as if coupons were paid twice a year. This bond pays once a year, so the RATE result already is the yearly yield.',
            fix: 'Use the RATE result times the coupons per year (here 1), with no compounding.' },
      { id: 'coupon-on-price-cy', step: 'D5', wrong: `=${coupon}*${price}`,
        why: 'You worked out the yearly coupon on the price. The coupon rate is always applied to the face value.',
        fix: 'Multiply the coupon rate by the face value.' },
      { id: 'coupon-rate-as-money-cy', step: 'D5', wrong: `=${coupon}*100`,
        why: 'You typed the coupon rate number as the coupon in money (for example 4.5 instead of 45). The coupon in money is the coupon rate times the face value.',
        fix: 'Multiply the coupon rate by the face value.' },
      { id: 'period-coupon-cy', step: 'D6', wrong: `=D2/${price}`, only: k > 1,
        why: 'You used the coupon of one period. The current yield uses the coupons of a whole year.',
        fix: 'Divide the yearly coupon (coupon rate times face value) by the price.' },
      { id: 'cy-face', step: 'D6', wrong: `=D5/${face}`,
        why: 'You divided by the face value, which just gives the coupon rate. The current yield compares the coupon with what you pay for the bond, the price.',
        fix: 'Divide the yearly coupon by the price.' },
      { id: 'cy-from-ytm', step: 'D6', wrong: `=D4*${face}/${price}`,
        why: 'You used the yield to maturity instead of the coupon rate to get the coupon. The coupon in money comes from the coupon rate.',
        fix: 'Divide the yearly coupon (coupon rate times face value) by the price.' },
      { id: 'cy-premium', step: 'D6', wrong: `=D5/(${price}-${face})`,
        why: 'You divided by the difference between price and face value. The current yield divides by the whole price.',
        fix: 'Divide the yearly coupon by the price.' },
      { id: 'cy-price-plus-face', step: 'D6', wrong: `=D5/(${price}+${face})`,
        why: 'You divided by price plus face value. The current yield divides by the price only.',
        fix: 'Divide the yearly coupon by the price.' },
      { id: 'cy-negative', step: 'D6', wrong: `=D5/-${price}`,
        why: 'You divided by minus the price, so the current yield came out negative. The minus sign is only needed inside RATE.',
        fix: 'Divide the yearly coupon by the price as a positive number.' },
      { id: 'cy-times-1-plus-ytm', step: 'D6', wrong: `=D5/${price}*(1+D4)`,
        why: 'You multiplied the current yield by one plus the yield. The current yield is simply the yearly coupon divided by the price.',
        fix: 'Remove the extra factor.' },
      { id: 'cy-amortised', step: 'D6', wrong: `=(D5-(${price}-${face})/${years})/${price}`,
        why: 'You took the yearly share of the price difference off the coupon. The current yield uses only the coupon, without any gain or loss on the price.',
        fix: 'Divide the yearly coupon by the price.' },
      { id: 'cy-rounded', step: 'D6', wrong: `=ROUND(D5/${price},2)`,
        why: 'You rounded the current yield to whole percents before giving it, so the answer is not exact.',
        fix: 'Give the unrounded value; change only the number format if you want fewer decimals.' },
    ];
    return L.filter((e) => e.only !== false);
  },
  'gordon-solve': function lib(ex, d, ref) {
    const P = d.at(/Share price/);
    // version 1: find the dividend just paid D0 from the price, required return and growth
    if (!d.has(/Dividend just paid/)) {
      const R = d.at(/Required return/), g = d.at(/growth/);
      const back = 'Then divide next year\'s dividend by (1 + growth rate) to get the dividend just paid.';
      const stop = ' You also stopped there: even the right first step gives NEXT year\'s dividend, and the question asks for the dividend just paid, one year earlier.';
      const stopFix = ' Then divide by (1 + growth rate).';
      // a mistake in next year's dividend (model D1); students either go on correctly to D0 or stop at it
      const first = [
        ['no-growth', `${P}*${R}`, 'both',
          'You used the no-growth formula (dividend = price times required return). With growing dividends, price = next year\'s dividend / (required return − growth), so the growth must be taken off the required return.',
          'Multiply the price by (required return − growth rate).'],
        ['plus-growth', `${P}*(${R}+${g})`, 'both',
          'You added the growth to the required return. In the Gordon formula the price is next year\'s dividend divided by (required return MINUS growth).',
          'Multiply the price by (required return − growth rate).'],
        ['spread-reversed', `${P}*(${g}-${R})`, 'both',
          'You subtracted the required return from the growth, so the dividend came out negative. It must be the required return minus the growth.',
          'Multiply the price by (required return − growth rate).'],
        ['growth-twice', `${P}*(${R}-${g}-${g})`, 'both',
          'You subtracted the growth rate twice. The spread in the Gordon formula is the required return minus the growth rate, once.',
          'Multiply the price by (required return − growth rate).'],
        ['divided-by-spread', `${P}/(${R}-${g})`, 'both',
          'You divided the price by the spread. Price = dividend / spread, so turned around, dividend = price TIMES the spread.',
          'Multiply the price by (required return − growth rate).'],
        ['price-over-r', `${P}/${R}`, 'stop',
          'You divided the price by the required return. That is how you get a price from a dividend, not a dividend from a price.',
          'Multiply the price by (required return − growth rate).'],
        ['spread-over-r', `${P}*(${R}-${g})/${R}`, 'stop',
          'After price times the spread you also divided by the required return. That step is not part of the formula: price times (required return − growth) already is next year\'s dividend.',
          'Remove the division by the required return.'],
        ['growth-off-money', `${P}*${R}-${g}`, 'both',
          'You subtracted the growth rate from a money amount (price times required return). The growth is a rate, so it must be subtracted from the required return inside the bracket.',
          'Multiply the price by (required return − growth rate), with the bracket.'],
        ['price-discounted', `${P}/(1+${R})`, 'stop',
          'You discounted the price one year as if it were a single payment. The price is the value of all future dividends; the dividend comes from price times (required return − growth).',
          'Multiply the price by (required return − growth rate).'],
        ['d1-rounded', `ROUND(${P}*(${R}-${g}),0)`, 'go',
          'You rounded next year\'s dividend before using it, so the answer is off. Keep full precision in the middle steps.',
          'Do not round; change only the number format if you want fewer decimals.'],
      ];
      first.push(
        ['price-times-growth', `${P}*${g}`, 'stop',
          'You took the dividend as a simple share of the price (price times the growth rate, like a rule of thumb). The Gordon formula gives next year\'s dividend as price times (required return − growth).',
          'Multiply the price by (required return − growth rate).'],
      );
      // D1 entries first: when the student's own D1 cell shows the mistake, it is named there (not in D2).
      // "D2: =D1" lets the same entry explain a sheet that stops at D1; the fix then also names the step back.
      const L = [];
      for (const [id, X, mode, why, fix] of first) {
        const over = mode === 'none' ? { D1: `=${X}` } : { D1: `=${X}`, D2: '=D1' };
        L.push({ id: `${id}-d1`, step: 'D1', wrong: `=${X}`, over, why,
          fix: mode === 'none' ? fix : `${fix} That gives next year's dividend; the dividend just paid is one year earlier, so divide it by (1 + growth rate).` });
      }
      // the step back to D0 done wrong on top of a wrong next-year dividend (D2 worked out with the wrong D1)
      const d2m = [
        ['grew', '=D1*(1+' + g + ')', 'In the step back you multiplied by one plus the growth (one more year forward) instead of dividing. The dividend just paid is one year BEFORE next year\'s dividend.', 'Divide next year\'s dividend by (1 + growth rate).'],
        ['back-r', '=D1/(1+' + R + ')', 'In the step back you divided by one plus the required return. Dividends change by the growth rate from year to year, so you divide by one plus the growth.', 'Divide next year\'s dividend by (1 + growth rate).'],
      ];
      const combos = [];
      for (const [id, X] of first) for (const [k, W, why, fix] of d2m) {
        combos.push({ id: `${id}-then-${k}`, step: 'D2', wrong: W, over: { D1: `=${X}`, D2: W }, why, fix });
      }
      for (const [id, X, mode, why, fix] of first) {
        if (mode === 'none') continue;
        if (mode !== 'stop') L.push({ id, step: 'D2', wrong: `=(${X})/(1+${g})`, why: `In next year's dividend: ${why}`, fix: `${fix} ${back}` });
        if (mode !== 'go') L.push({ id: `${id}-stopped`, step: 'D2', wrong: `=${X}`, why: why + stop, fix: fix + stopFix });
      }
      L.push(
        { id: 'no-growth-then-grown', step: 'D2', wrong: `=${P}*${R}*(1+${g})`,
          why: 'Two mistakes: you used the no-growth formula (price times required return), and then grew the dividend one more year instead of going back. With growth, next year\'s dividend is price times (required return − growth), and the dividend just paid is one year earlier.',
          fix: 'Multiply the price by (required return − growth), then divide by (1 + growth).' },
        { id: 'grew-instead-of-back', step: 'D2', wrong: `=D1*(1+${g})`,
          why: 'You multiplied by one plus the growth (one more year forward) instead of dividing (one year back). The dividend just paid is one year BEFORE next year\'s dividend, so you divide by one plus the growth.',
          fix: 'Divide next year\'s dividend by (1 + growth rate).' },
        { id: 'back-two-years', step: 'D2', wrong: `=D1/(1+${g})^2`,
          why: 'You went back two years (divided by one plus the growth twice). Next year\'s dividend is only one year after the dividend just paid.',
          fix: 'Divide next year\'s dividend by (1 + growth rate) once.' },
        { id: 'back-with-r', step: 'D2', wrong: `=D1/(1+${R})`,
          why: 'You divided by one plus the required return. Dividends change from year to year by the growth rate, so the dividend just paid is next year\'s dividend divided by one plus the growth.',
          fix: 'Divide next year\'s dividend by (1 + growth rate).' },
        { id: 'back-with-spread', step: 'D2', wrong: `=D1/(1+${R}-${g})`,
          why: 'You went back one year with the spread (required return minus growth). The dividend grows by the growth rate each year, so going back means dividing by one plus the growth.',
          fix: 'Divide next year\'s dividend by (1 + growth rate).' },
        { id: 'missing-bracket-1g', step: 'D2', wrong: `=D1/1+${g}`,
          why: 'The bracket around 1 + growth is missing. Without it the spreadsheet divides by 1 and then adds the growth rate.',
          fix: 'Put brackets: next year\'s dividend / (1 + growth rate).' },
        { id: 'growth-whole-number', step: 'D2', wrong: `=D1/(1+${g}*100)`,
          why: 'You typed the growth as a whole number (for example 5 instead of 5%), so you divided by a number far too big.',
          fix: 'Use the growth rate cell as it is (it is already a percent).' },
        { id: 'growth-off-money-after', step: 'D2', wrong: `=${P}*${R}/(1+${g})-${g}`,
          why: 'You subtracted the growth rate from a money amount, after dividing. The growth is a rate, so it belongs inside the bracket with the required return: price times (required return − growth).',
          fix: 'First multiply the price by (required return − growth), then divide that by (1 + growth).' },
        { id: 'discount-growth-part-only', step: 'D2', wrong: `=${P}*(${R}-${g}/(1+${g}))`,
          why: 'Your brackets divide only the growth part by (1 + growth). The whole of next year\'s dividend must be divided by (1 + growth).',
          fix: 'Write price times (required return − growth), and divide that whole result by (1 + growth).' },
        { id: 'rounded-d1-typed', step: 'D2', wrong: `=ROUND(D1,1)/(1+${g})`,
          why: 'You typed a rounded value of next year\'s dividend instead of pointing to its cell, so the answer is slightly off.',
          fix: 'Refer to the cell with next year\'s dividend instead of typing its number.' },
        // last: a correct next-year dividend given as the answer (kept last so a more specific step-2 mistake wins)
        { id: 'stopped-at-d1', step: 'D2', wrong: '=D1',
          why: 'Price times (required return − growth) gives NEXT year\'s dividend. The question asks for the dividend just paid, which is one year earlier.',
          fix: 'Divide next year\'s dividend by (1 + growth rate).' },
      );
      L.push(...combos); // after the plain step-back mistakes, so a sheet with a right D1 gets those
      return L;
    }
    const D0 = d.at(/Dividend just paid/);
    // version 2: find the required return from the price, the dividend just paid and growth
    if (d.has(/Dividend growth/)) {
      const g = d.at(/Dividend growth/);
      const noG = ' On top of that you forgot to add the growth rate: the required return is the dividend yield PLUS the growth.';
      return [
        // a mistake in next year's dividend (model D1): named in the student's D1 cell
        { id: 'discounted-d0-d1', step: 'D1', wrong: `=${D0}/(1+${g})`,
          why: 'You went the wrong way in time: you divided the dividend just paid by (1 + growth). Next year\'s dividend is one year LATER, so it is bigger: multiply.',
          fix: 'Multiply the dividend just paid by (1 + growth rate).' },
        { id: 'two-years-d1', step: 'D1', wrong: `=${D0}*(1+${g})^2`,
          why: 'You grew the dividend two years. Next year\'s dividend is only one year after the dividend just paid.',
          fix: 'Multiply the dividend just paid by (1 + growth rate) once.' },
        { id: 'added-growth-d1', step: 'D1', wrong: `=${D0}+${g}`,
          why: 'You added the growth rate to the dividend in money. Growth is a percent of the dividend, so you multiply the dividend by (1 + growth).',
          fix: 'Multiply the dividend just paid by (1 + growth rate).' },
        { id: 'growth-whole-number-d1', step: 'D1', wrong: `=${D0}*(1+${g}*100)`,
          why: 'You typed the growth as a whole number (for example 2.5 instead of 2.5%) when growing the dividend, so the dividend grew far too much.',
          fix: 'Use the growth rate cell as it is (it is already a percent).' },
        { id: 'growth-no-one-d1', step: 'D1', wrong: `=${D0}*${g}`,
          why: 'You left out the 1 in (1 + growth): dividend times growth is only the increase of the dividend, not next year\'s dividend.',
          fix: 'Multiply the dividend just paid by (1 + growth rate).' },
        { id: 'divided-by-dividend', step: 'D2', wrong: `=D1/${D0}+${g}`,
          why: 'You divided next year\'s dividend by the dividend just paid instead of by the share price. The dividend yield is the dividend divided by the price.',
          fix: 'Divide next year\'s dividend by the share price, then add the growth rate.' },
        { id: 'no-brackets-one-formula', step: 'D2', wrong: `=${D0}*1+${g}/${P}+${g}`,
          why: 'The brackets are missing: the spreadsheet multiplies and divides first, so only the growth rate is divided by the price and the dividend is never divided.',
          fix: 'Write dividend just paid × (1 + growth) / price + growth, with the bracket around 1 + growth.' },
        { id: 'r-grown-d1', step: 'D1', wrong: `=${D0}*(1+${D0}/${P})`,
          why: 'You grew the dividend by the dividend yield. The dividend grows by the growth rate.',
          fix: 'Multiply the dividend just paid by (1 + growth rate).' },
        // a wrong next-year dividend AND the growth left out or subtracted in the last step
        ...[['discounted-d0', `=${D0}/(1+${g})`], ['two-years', `=${D0}*(1+${g})^2`], ['added-growth', `=${D0}+${g}`]].flatMap(([k, X]) => [
          { id: `${k}-then-no-g`, step: 'D2', wrong: `=D1/${P}`, over: { D1: X, D2: `=D1/${P}` },
            why: 'Next year\'s dividend divided by the price is only the dividend yield. Investors also earn the growth of the share, so the required return is the dividend yield plus the growth rate.',
            fix: 'Add the growth rate to next year\'s dividend divided by the price.' },
          { id: `${k}-then-minus-g`, step: 'D2', wrong: `=D1/${P}-${g}`, over: { D1: X, D2: `=D1/${P}-${g}` },
            why: 'You subtracted the growth. From price = D1/(R − g) you get R − g = D1/price, so R = D1/price PLUS g.',
            fix: 'Add the growth rate to next year\'s dividend divided by the price.' },
        ]),
        { id: 'yield-one-year-short', step: 'D2', wrong: `=${D0}/${P}+${g}`,
          why: 'Your dividend yield is one year of growth too small. The yield in the Gordon formula is NEXT year\'s dividend (the dividend just paid times (1 + growth)) divided by TODAY\'s price, as it is.',
          fix: 'Divide next year\'s dividend by today\'s price, then add the growth rate.' },
        { id: 'used-d0-minus-g', step: 'D2', wrong: `=${D0}/${P}-${g}`,
          why: 'Two slips: you used the dividend just paid instead of next year\'s dividend (the dividend just paid times (1 + growth)), and you subtracted the growth. From price = D1/(R − g) you get R = D1/price PLUS g.',
          fix: 'Multiply the dividend just paid by (1 + growth), divide by the price, then add the growth rate.' },
        { id: 'no-growth-at-all', step: 'D2', wrong: `=${D0}/${P}`,
          why: 'You used the no-growth formula (dividend divided by price). With growing dividends you need next year\'s dividend, and the required return is the dividend yield plus the growth rate.',
          fix: 'Multiply the dividend just paid by (1 + growth), divide by the price, then add the growth rate.' },
        { id: 'discounted-d0', step: 'D2', wrong: `=${D0}/(1+${g})/${P}+${g}`,
          why: 'You went the wrong way in time: you divided the dividend just paid by (1 + growth). Next year\'s dividend is bigger, so you multiply.',
          fix: 'Multiply the dividend just paid by (1 + growth rate).' },
        { id: 'discounted-d0-no-g', step: 'D2', wrong: `=${D0}/(1+${g})/${P}`,
          why: 'You went the wrong way in time: you divided the dividend just paid by (1 + growth) instead of multiplying.' + noG,
          fix: 'Multiply the dividend just paid by (1 + growth), divide by the price, then add the growth rate.' },
        // compounding gives the same number as a dividend grown two years; with that D1 hit the D2 hit is dropped
        { id: 'compounded', step: 'D2', wrong: `=${D0}*(1+${g})^2/${P}+${g}`, over: { D1: `=${D0}*(1+${g})^2`, D2: `=D1/${P}+${g}` },
          why: 'You compounded the dividend yield and the growth ((1 + yield) times (1 + growth), minus 1). In the Gordon formula they are simply added: required return = dividend yield + growth.',
          fix: 'Write next year\'s dividend / price + growth rate.' },
        { id: 'two-years-no-g', step: 'D2', wrong: `=${D0}*(1+${g})^2/${P}`,
          why: 'You grew the dividend two years; next year\'s dividend is only one year after the dividend just paid.' + noG,
          fix: 'Multiply the dividend just paid by (1 + growth) once, divide by the price, then add the growth rate.' },
        { id: 'forgot-growth', step: 'D2', wrong: `=D1/${P}`,
          why: 'Next year\'s dividend divided by the price is only the dividend yield. Investors also earn the growth of the share, so the required return is the dividend yield plus the growth rate.',
          fix: 'Add the growth rate to next year\'s dividend divided by the price.' },
        { id: 'minus-growth', step: 'D2', wrong: `=D1/${P}-${g}`,
          why: 'You subtracted the growth. From price = D1/(R − g) you get R − g = D1/price, so R = D1/price PLUS g.',
          fix: 'Add the growth rate to next year\'s dividend divided by the price.' },
        { id: 'price-inverted', step: 'D2', wrong: `=${P}/D1+${g}`,
          why: 'You divided the price by the dividend. The dividend yield is the dividend divided by the price.',
          fix: 'Divide next year\'s dividend by the price, then add the growth rate.' },
        { id: 'money-growth', step: 'D2', wrong: `=D1/${P}+(D1-${D0})`,
          why: 'You added the increase of the dividend in money instead of the growth rate. The required return adds a rate, the growth rate, to the dividend yield.',
          fix: 'Add the growth rate to next year\'s dividend divided by the price.' },
        { id: 'growth-in-numerator', step: 'D2', wrong: `=(D1+${g})/${P}`,
          why: 'The brackets are wrong: you added the growth rate to the dividend in money and then divided by the price. The growth rate must be added after the division.',
          fix: 'Write next year\'s dividend / price + growth rate.' },
        { id: 'growth-in-denominator', step: 'D2', wrong: `=D1/(${P}+${g})`,
          why: 'The brackets are wrong: you added the growth rate to the price. The growth rate must be added to the result of dividend divided by price.',
          fix: 'Write next year\'s dividend / price + growth rate.' },
        { id: 'yield-rounded', step: 'D2', wrong: `=ROUND(D1/${P},2)+${g}`,
          why: 'You rounded the dividend yield before adding the growth, so the answer is off. Keep full precision in the middle steps.',
          fix: 'Do not round; change only the number format if you want fewer decimals.' },
        { id: 'dividend-as-percent', step: 'D2', wrong: `=${D0}/100+${g}`,
          why: 'You read the dividend in money as if it were a percent yield. The dividend yield is the dividend divided by the share price.',
          fix: 'Grow the dividend one year, divide it by the price, then add the growth rate.' },
      ];
    }
    // version 3: find the growth rate from the price, the dividend just paid and the required return
    const R = d.at(/Required return/);
    return [
      { id: 'used-d0-for-d1', step: 'D1', wrong: `=${R}-${D0}/${P}`,
        why: 'You used the dividend just paid as if it were next year\'s dividend. The Gordon formula uses next year\'s dividend, which is the dividend just paid times (1 + growth), so the growth also appears there.',
        fix: 'Solve price = D0 × (1 + g) / (R − g) for g: g = (price × R − D0) / (price + D0).' },
      { id: 'sign-flipped', step: 'D1', wrong: `=(${D0}-${P}*${R})/(${P}+${D0})`,
        why: 'Your growth has the wrong sign: you subtracted price times required return from the dividend. It must be price times required return minus the dividend.',
        fix: 'Use g = (price × R − D0) / (price + D0).' },
      { id: 'denominator-minus', step: 'D1', wrong: `=(${P}*${R}-${D0})/(${P}-${D0})`,
        why: 'When you collected the growth terms on one side, you subtracted the dividend in the bottom part. Collecting them gives price PLUS dividend.',
        fix: 'Use g = (price × R − D0) / (price + D0).' },
      { id: 'r-plus-yield', step: 'D1', wrong: `=${R}+${D0}/${P}`,
        why: 'You added the dividend yield to the required return. The required return is the dividend yield plus growth, so the growth is what is left after taking the dividend yield off the required return.',
        fix: 'Use g = (price × R − D0) / (price + D0).' },
      { id: 'yield-as-growth', step: 'D1', wrong: `=${D0}/${P}`,
        why: 'You took the dividend yield (dividend divided by price) as the growth rate. The yield is the part of the return paid out as dividend; the growth is the rest of the required return.',
        fix: 'Use g = (price × R − D0) / (price + D0).' },
      { id: 'yield-minus-r', step: 'D1', wrong: `=${D0}/${P}-${R}`,
        why: 'Two slips: you used the dividend just paid as if it were next year\'s dividend, and you subtracted the wrong way round (yield minus required return), so the growth came out negative. The growth is the required return minus the yield, and next year\'s dividend is the dividend just paid times (1 + growth).',
        fix: 'Use g = (price × R − D0) / (price + D0).' },
      { id: 'yield-rounded', step: 'D1', wrong: `=${R}-ROUND(${D0}/${P},2)`,
        why: 'Two slips: you rounded the dividend yield before subtracting it, and you used the dividend just paid as if it were next year\'s dividend (next year\'s dividend is the dividend just paid times (1 + growth), so the growth appears there too).',
        fix: 'Use g = (price × R − D0) / (price + D0), with the full numbers.' },
      { id: 'numerator-plus', step: 'D1', wrong: `=(${P}*${R}+${D0})/(${P}+${D0})`,
        why: 'Sign slip in the top part: you added the dividend. From price × (R − g) = D0 × (1 + g) you get price × R − D0 on top.',
        fix: 'Use g = (price × R − D0) / (price + D0).' },
      { id: 'denominator-r', step: 'D1', wrong: `=(${P}*${R}-${D0})/(${P}+${R})`,
        why: 'Wrong cell in the bottom part: you added the required return to the price. Collecting the growth terms gives price PLUS the dividend just paid.',
        fix: 'Use g = (price × R − D0) / (price + D0).' },
      { id: 'r-not-times-price', step: 'D1', wrong: `=(${R}-${D0})/(${P}+${D0})`,
        why: 'In the top part you subtracted the dividend (money) from the required return (a rate). The required return must first be multiplied by the price.',
        fix: 'Use g = (price × R − D0) / (price + D0).' },
      { id: 'brackets-denominator', step: 'D1', wrong: `=(${P}*${R}-${D0})/${P}+${D0}`,
        why: 'The bracket around the bottom part is missing: the spreadsheet divides by the price only and then adds the dividend.',
        fix: 'Put brackets around price + dividend: (price × R − D0) / (price + D0).' },
      { id: 'no-brackets', step: 'D1', wrong: `=${P}*${R}-${D0}/(${P}+${D0})`,
        why: 'The bracket around the top part is missing: the spreadsheet divides only the dividend by the bottom part.',
        fix: 'Put brackets around the top part: (price × R − D0) / (price + D0).' },
      { id: 'd0-grown-by-r', step: 'D1', wrong: `=(${P}*${R}-${D0}*(1+${R}))/(${P}+${D0}*(1+${R}))`,
        why: 'You grew the dividend with the required return first and then used that in the formula. The formula g = (price × R − D0) / (price + D0) already uses the dividend just paid as it is.',
        fix: 'Use the dividend just paid directly: g = (price × R − D0) / (price + D0).' },
      { id: 'grown-by-r-plus', step: 'D1', wrong: `=${R}+${D0}*(1+${R})/${P}`,
        why: 'Two slips: you grew the dividend with the required return instead of the growth rate, and you added the dividend yield to the required return instead of subtracting it. Solving price = D0 × (1 + g) / (R − g) for g gives the formula below.',
        fix: 'Use g = (price × R − D0) / (price + D0).' },
    ];
  },
  'pull-to-par': function lib(ex, d, ref) {
    const face = d.at(/Face value/), cpn = d.at(/Coupon rate/), ytm = d.at(/YTM/), n = d.at(/Years to maturity/), t = d.at(/Years from now/);
    return [
      // D1 yearly coupon
      { id: 'coupon-rate-as-money', step: 'D1', wrong: `=${cpn}`,
        why: 'You used the coupon rate itself as the coupon. The coupon is money: the coupon rate is a percent of the face value, so it must be multiplied by the face value.',
        fix: 'Compute the yearly coupon as the face value times the coupon rate.' },
      // D2 price today
      { id: 'perpetuity-today', step: 'D2', wrong: `=D1/${ytm}`,
        why: 'You divided the coupon by the yield, which is the price of a bond that pays coupons forever. This bond stops paying after a fixed number of years and then repays its face value.',
        fix: 'Use PV with the yield, the years to maturity, the coupon and the face value.' },
      { id: 'simple-disc-today', step: 'D2', wrong: `=(D1*${n}+${face})/(1+${ytm}*${n})`,
        why: 'You added up all the coupons and the face value and divided once by (1 + yield × years). That is simple interest. Each payment must be discounted with compound interest for its own year.',
        fix: 'Use PV with the yield and the years to maturity; it discounts every payment for its own year.' },
      { id: 'coupon-rate-as-yield-today', step: 'D2', wrong: `=-PV(${cpn},${n},D1,${face})`,
        why: 'Your price today is exactly the face value. That happens when you discount with the coupon rate instead of the yield, or simply take the face value. A bond is only worth its face value when its coupon rate equals the yield (YTM); here they differ.',
        fix: 'Use PV with the yield to maturity as the rate, over the years to maturity.' },
      { id: 'face-not-discounted-today', step: 'D2', wrong: `=-PV(${ytm},${n},D1)+${face}`,
        why: 'You added the face value at full size after the PV. The face value is only repaid at maturity, so it must be discounted like the coupons.',
        fix: 'Put the face value inside PV as the 4th argument instead of adding it afterwards.' },
      { id: 'no-face-today', step: 'D2', wrong: `=-PV(${ytm},${n},D1)`,
        why: 'You left the face value out of PV, so only the coupons are counted. The bond also repays its face value at maturity.',
        fix: 'Put the face value as the 4th argument of PV.' },
      { id: 'one-coupon-today', step: 'D2', wrong: `=-PV(${ytm},${n},0,${face})+D1`,
        why: 'You put 0 as the payment in PV and added just one coupon. The bond pays a coupon every year until maturity, and all of them must be discounted.',
        fix: 'Put the yearly coupon as the 3rd argument of PV; PV then counts every coupon.' },
      { id: 'coupons-not-discounted-today', step: 'D2', wrong: `=-PV(${ytm},${n},0,${face})+D1*${n}`,
        why: 'You discounted only the face value and added all the coupons at full size. Coupons paid in later years are worth less today, so they must be discounted too.',
        fix: 'Put the yearly coupon as the 3rd argument of PV instead of adding the coupons afterwards.' },
      { id: 'extra-coupon-today', step: 'D2', wrong: `=-PV(${ytm},${n},D1,${face})+D1`,
        why: 'You added one coupon on top of the PV. PV already counts every coupon, including the first one, so that coupon is counted twice.',
        fix: 'Use the PV result as the price, without adding a coupon.' },
      { id: 'years-left-as-today', step: 'D2', wrong: `=-PV(${ytm},${n}-${t},D1,${face})`,
        why: 'For the price today you used the years left at the later date. Today the bond still has its full years to maturity.',
        fix: 'Use the years to maturity as the number of periods for the price today.' },
      { id: 'pv-sign-today', step: 'D2', wrong: `=PV(${ytm},${n},D1,${face})`,
        why: 'PV gives a negative number when the payments are positive (it shows what you must pay). Without the minus sign the price is negative.',
        fix: 'Put a minus sign in front of PV so the price is positive.' },
      { id: 'coupon-percent-whole', step: 'D2', wrong: `=-PV(${ytm},${n},${cpn}*100,${face})`,
        why: 'You typed the coupon rate as the coupon (for example 5 instead of 5% of the face value). The coupon is the face value times the coupon rate.',
        fix: 'Use the face value times the coupon rate as the payment in PV.' },
      // D3 years left
      { id: 'years-from-now-as-left', step: 'D3', wrong: `=${t}`,
        why: 'You used the years from now as the years left. At that later date the bond has the years to maturity minus the years that have passed still to run.',
        fix: 'Compute the years left as years to maturity minus years from now.' },
      // D4 price at the later date
      { id: 'perpetuity-later', step: 'D4', wrong: `=D1/${ytm}`,
        why: 'You divided the coupon by the yield, which is the price of a bond that pays coupons forever. At the later date the bond still ends after the years left and repays its face value.',
        fix: 'Use PV with the yield, the years left, the coupon and the face value.' },
      { id: 'coupon-rate-as-yield-later', step: 'D4', wrong: `=-PV(${cpn},D3,D1,${face})`,
        why: 'Your price at the later date is exactly the face value. That happens when you discount with the coupon rate instead of the yield, or simply take the face value. While the coupon rate and the yield differ, the price stays above or below face value until maturity.',
        fix: 'Use PV with the yield to maturity as the rate, over the years left.' },
      { id: 'years-from-now-in-pv', step: 'D4', wrong: `=-PV(${ytm},${t},D1,${face})`,
        why: 'You used the years from now as the number of years in PV. At that later date the bond still has the years to maturity minus the years from now to run.',
        fix: 'Use years to maturity minus years from now as the number of periods.' },
      { id: 'grow-price-compound', step: 'D4', wrong: `=D2*(1+${ytm})^${t}`,
        why: 'You grew today\'s price with interest. But the bond pays coupons along the way, so its price does not grow at the yield. The price at a later date is the value of the payments still to come.',
        fix: 'Price the bond again with PV at the yield, using the years left at that date.' },
      { id: 'grow-price-simple', step: 'D4', wrong: `=D2*(1+${ytm}*${t})`,
        why: 'You grew today\'s price with simple interest. The price at a later date is not today\'s price moved forward; it is the value of the coupons and face value still to come.',
        fix: 'Price the bond again with PV at the yield, using the years left at that date.' },
      { id: 'price-plus-coupons', step: 'D4', wrong: `=D2+D1*${t}`,
        why: 'You added the coupons of the years that passed to today\'s price. Coupons already paid out belong to the owner, not to the bond; the later price is the value of the payments still to come.',
        fix: 'Price the bond again with PV at the yield, using the years left at that date.' },
      { id: 'price-minus-coupons', step: 'D4', wrong: `=D2-D1*${t}`,
        why: 'You took the coupons of the years that passed off today\'s price. That does not give the later price; the later price is the value of the coupons and face value still to come.',
        fix: 'Price the bond again with PV at the yield, using the years left at that date.' },
      { id: 'later-same-as-today', step: 'D4', wrong: '=D2',
        why: 'You used today\'s price again. As time passes the bond has fewer years left, and its price moves towards face value, so it must be priced again.',
        fix: 'Use PV with the yield and the years left at the later date.' },
      { id: 'no-face-later', step: 'D4', wrong: `=-PV(${ytm},D3,D1)`,
        why: 'You left the face value out of PV, so only the coupons are counted. The bond also repays its face value at maturity.',
        fix: 'Put the face value as the 4th argument of PV.' },
      { id: 'extra-discount-later', step: 'D4', wrong: `=-PV(${ytm},D3,D1,${face})/(1+${ytm})`,
        why: 'You divided the PV by (1 + yield) once more. PV already gives the value at that later date, so this discounts it a year too far.',
        fix: 'Use the PV result as the price, without dividing again.' },
      { id: 'years-left-minus-twice', step: 'D4', wrong: `=-PV(${ytm},${n}-2*${t},D1,${face})`,
        why: 'You took the years from now off twice. The years left at the later date are the years to maturity minus the years from now, only once.',
        fix: 'Use years to maturity minus years from now as the number of periods.' },
      { id: 'rate-nper-swapped-later', step: 'D4', wrong: `=-PV(D3,${ytm},D1,${face})`,
        why: 'You swapped the rate and the number of years in PV. PV needs the rate first and the number of periods second.',
        fix: 'Write PV(yield, years left, coupon, face value).' },
      // D5 one year before maturity
      { id: 'coupon-not-discounted-last', step: 'D5', wrong: `=D1+${face}/(1+${ytm})`,
        why: 'You discounted only the face value. The last coupon is paid at the same time as the face value, one year from then, so it must be discounted too.',
        fix: 'Put the coupon and the face value together in brackets, then divide by (1 + yield).' },
      { id: 'face-not-discounted-last', step: 'D5', wrong: `=D1/(1+${ytm})+${face}`,
        why: 'You discounted only the coupon. The face value is paid at the same time as the last coupon, one year from then, so it must be discounted too.',
        fix: 'Put the coupon and the face value together in brackets, then divide by (1 + yield).' },
      { id: 'no-last-coupon', step: 'D5', wrong: `=${face}/(1+${ytm})`,
        why: 'You discounted only the face value and forgot the last coupon. At maturity the bond pays its last coupon together with the face value.',
        fix: 'Add the coupon to the face value before you divide by (1 + yield).' },
      { id: 'not-discounted-last', step: 'D5', wrong: `=D1+${face}`,
        why: 'You added the last coupon and the face value but did not discount them. They are paid one year later, so they are worth less one year before maturity.',
        fix: 'Divide (coupon + face value) by (1 + yield).' },
      { id: 'pv-years-minus-one', step: 'D5', wrong: `=-PV(${ytm},${n}-1,D1,${face})`,
        why: 'You priced the bond with the years to maturity minus one, which is its price one year from now. One year before maturity only one year, with one last coupon, is left.',
        fix: 'Discount the last coupon plus the face value for just one year: (coupon + face value) / (1 + yield).' },
      { id: 'price-today-as-face', step: 'D5', wrong: `=(D1+D2)/(1+${ytm})`,
        why: 'You used today\'s price where the face value belongs. At maturity the bond repays its face value, not a market price.',
        fix: 'Use the face value: (coupon + face value) / (1 + yield).' },
      { id: 'later-price-as-face', step: 'D5', wrong: `=(D1+D4)/(1+${ytm})`,
        why: 'You used the price at the later date where the face value belongs. At maturity the bond repays its face value, not a market price.',
        fix: 'Use the face value: (coupon + face value) / (1 + yield).' },
      { id: 'discount-twice-last', step: 'D5', wrong: `=(D1+${face})/(1+${ytm})^2`,
        why: 'You discounted two years. One year before maturity the last payment is only one year away.',
        fix: 'Divide by (1 + yield) only once.' },
      { id: 'yield-not-plus-one-last', step: 'D5', wrong: `=(D1+${face})/${ytm}`,
        why: 'You divided by the yield instead of by (1 + yield). Discounting one year means dividing by 1 plus the rate.',
        fix: 'Divide by (1 + yield).' },
      { id: 'coupon-rate-as-yield-last', step: 'D5', wrong: `=(D1+${face})/(1+${cpn})`,
        why: 'Your price one year before maturity is exactly the face value. That happens when you discount with the coupon rate instead of the yield, or simply take the face value. The last coupon plus the face value must be discounted one year at the yield (YTM).',
        fix: 'Divide (last coupon + face value) by (1 + yield).' },
      { id: 'brackets-last', step: 'D5', wrong: `=(D1+${face})/1+${ytm}`,
        why: 'The brackets around (1 + yield) are missing, so the sheet divides by 1 and then adds the yield.',
        fix: 'Write the bottom part in brackets: /(1 + yield).' },
    ];
  },
  'two-stage': function lib(ex, d, ref) {
    const D0 = d.at(/Dividend just paid/), g1 = d.at(/Growth years/), T = d.at(/Years of fast/), g2 = d.at(/Growth after/), R = d.at(/Required return/);
    const y = +d.raw[T], Dy = `D${y}`, all = `D1:D${y}`;
    const L = [];
    const add = (e) => { if (ref.cells[e.step] !== undefined) L.push(e); };
    // the fast-growth dividends
    add({ id: 'brackets-growth', step: 'D1', wrong: `=${D0}*1+${g1}`,
      why: 'The brackets around (1 + growth) are missing, so the sheet multiplies by 1 and then adds the growth rate.',
      fix: 'Write the dividend times (1 + fast growth rate), with the brackets.' });
    add({ id: 'growth-percent-whole', step: 'D1', wrong: `=${D0}*(1+${g1}*100)`,
      why: 'You typed the growth rate as a whole number (for example 20 instead of 20%), so the dividend becomes far too big.',
      fix: 'Use the growth cell as it is (it is already a percent).' });
    if (y >= 2) add({ id: 'fast-growth-too-short', step: Dy, wrong: `=D${y - 1}*(1+${g2})`,
      why: 'You started the slow growth one year too early: the dividend of the last fast year must still grow at the fast rate. Only the dividend of the year after the fast years grows at the slow rate.',
      fix: 'Grow every dividend of the fast years with the fast growth rate.' });
    // E1 the first slow-growth dividend
    const gd = `=E1/(${R}-${g2})`;
    add({ id: 'next-div-fast-growth', step: 'E2', over: { E1: `=${Dy}*(1+${g1})`, E2: gd }, wrong: `=${Dy}*(1+${g1})/(${R}-${g2})`,
      why: 'You grew the first dividend after the fast years with the fast growth rate. From that year on the dividend grows with the slow rate.',
      fix: 'Multiply the last fast-growth dividend by (1 + slow growth rate).' });
    add({ id: 'next-div-grown-twice', step: 'E2', over: { E1: `=${Dy}*(1+${g2})^2`, E2: gd }, wrong: `=${Dy}*(1+${g2})^2/(${R}-${g2})`,
      why: 'You grew the dividend by the slow growth rate twice. The first dividend after the fast years is just one year of slow growth after the last fast dividend.',
      fix: 'Multiply the last fast-growth dividend by (1 + slow growth rate) once.' });
    add({ id: 'simple-growth', step: 'E2', over: { E1: `=${D0}*(1+${g1}*${T})*(1+${g2})`, E2: gd }, wrong: `=${D0}*(1+${g1}*${T})*(1+${g2})/(${R}-${g2})`,
      why: 'You grew the dividend with simple growth (rate × years). Dividends grow on top of last year\'s dividend, so growth is compound: (1 + rate) to the power of the years.',
      fix: 'Grow the dividend by (1 + fast growth) once for every fast year, or use ^ with the number of years.' });
    add({ id: 'average-growth', step: 'E2', over: { E1: `=${D0}*(1+AVERAGE(${g1},${g2}))^${T}*(1+${g2})`, E2: gd }, wrong: `=${D0}*(1+AVERAGE(${g1},${g2}))^${T}*(1+${g2})/(${R}-${g2})`,
      why: 'You used the average of the two growth rates. In the fast years the dividend grows at the fast rate only; the slow rate starts after them. Averaging mixes the two stages.',
      fix: 'Grow the dividend at the fast rate for the fast years, then once at the slow rate.' });
    if (y >= 2) add({ id: 'one-year-short', step: 'E2', over: { E1: `=D${y - 1}*(1+${g2})`, E2: gd }, wrong: `=D${y - 1}*(1+${g2})/(${R}-${g2})`,
      why: 'You started the slow growth from the dividend one year too early, so the last fast year of growth is missing. The first slow-growth dividend comes one year after the last fast-growth dividend.',
      fix: 'Multiply the dividend of the last fast year by (1 + slow growth rate).' });
    // E2 price at the end of the fast years
    add({ id: 'no-next-dividend', step: 'E2', wrong: `=${Dy}/(${R}-${g2})`,
      why: 'You divided the last fast-growth dividend by (required return − growth). The growing-perpetuity formula needs the NEXT dividend, one year of slow growth later.',
      fix: 'First grow the last fast dividend by (1 + slow growth), then divide by (required return − slow growth).' });
    add({ id: 'gordon-from-d0', step: 'E2', wrong: `=${D0}*(1+${g2})/(${R}-${g2})`,
      why: 'You put the dividend just paid, grown only at the slow rate, into the growth formula, so the fast-growth years are left out. The price at the end of the fast years needs the dividend of the year after them, which is much larger after the fast growth.',
      fix: 'Use the first dividend after the fast years: last fast dividend × (1 + slow growth).' });
    add({ id: 'gordon-today-grown', step: 'E2', wrong: `=${D0}*(1+${g2})/(${R}-${g2})*(1+${R})^${T}`,
      why: 'You used (1 + required return) to the power of the fast years to move forward in time. The required return is only for discounting. During the fast years the dividend grows with the fast growth rate, and the price at the end of them comes from the dividend of the year after.',
      fix: 'Grow the dividend at the fast rate for the fast years and once at the slow rate, then divide by (required return − slow growth).' });
    add({ id: 'no-minus-g', step: 'E2', wrong: `=E1/${R}`,
      why: 'You divided by the required return alone. For a dividend that keeps growing, the formula divides by (required return − growth).',
      fix: 'Divide by (required return − slow growth rate).' });
    add({ id: 'plus-g', step: 'E2', wrong: `=E1/(${R}+${g2})`,
      why: 'You added the growth rate in the bottom part. The growing-perpetuity formula takes the growth off the required return.',
      fix: 'Divide by (required return − slow growth rate).' });
    add({ id: 'brackets-gordon', step: 'E2', wrong: `=E1/${R}-${g2}`,
      why: 'The brackets around (required return − growth) are missing, so the sheet divides by the required return and then takes the growth off the result.',
      fix: 'Write the bottom part in brackets: /(required return − slow growth).' });
    add({ id: 'fast-g-in-gordon', step: 'E2', wrong: `=E1/(${R}-${g1})`,
      why: 'You used the fast growth rate in the bottom part. The formula is for the years after the fast growth, so it needs the slow growth rate.',
      fix: 'Divide by (required return − slow growth rate).' });
    add({ id: 'cum-dividend', step: 'E2', wrong: `=${Dy}+E1/(${R}-${g2})`,
      why: 'You added the last fast-growth dividend into the price at the end of the fast years. That dividend is already counted with the other dividends, so it is now counted twice.',
      fix: 'The price at the end of the fast years is only the next dividend divided by (required return − slow growth).' });
    // E3 present value of the fast-growth dividends
    add({ id: 'no-discount-divs', step: 'E3', wrong: `=SUM(${all})`,
      why: 'You added up the dividends without discounting them. Money paid in later years is worth less today, so each dividend must be discounted.',
      fix: 'Use NPV with the required return on the dividends of the fast years.' });
    add({ id: 'annuity-divs', step: 'E3', wrong: `=PV(${R},${T},-D1)`,
      why: 'You treated the dividends as the same amount every year (an annuity). They grow fast every year, so each one must be discounted on its own.',
      fix: 'Use NPV with the required return on the list of the growing dividends.' });
    add({ id: 'growth-as-rate', step: 'E3', wrong: `=NPV(${g1},${all})`,
      why: 'You discounted with the growth rate. Dividends grow with the growth rate but are discounted with the required return.',
      fix: 'Put the required return as the rate in NPV.' });
    add({ id: 'shifted-divs', step: 'E3', wrong: `=NPV(${R},${all})*(1+${g1})`,
      why: 'Your dividends are one year too late: you used the dividends from year 2 to one year past the fast years (the same as growing the whole sum once more by the fast rate). The price today needs the dividends of year 1 up to the last fast year.',
      fix: 'Use NPV on the dividends of year 1 to the last fast year, without growing the result.' });
    add({ id: 'next-div-no-gordon', step: 'E4', over: { E2: '=E1', E4: `=E3+E2/(1+${R})^${T}` }, wrong: `=E3+E1/(1+${R})^${T}`,
      why: 'You used the first dividend after the fast years in place of the share price at the end of the fast years. That price is the value of all dividends from then on, forever: next dividend divided by (required return − slow growth).',
      fix: 'Compute the later price with the growth formula first, then discount it back to today.' });
    add({ id: 'extra-next-div', step: 'E3', wrong: `=NPV(${R},${all},E1)`,
      why: 'You put the first dividend after the fast years into the NPV. That dividend is already inside the price at the end of the fast years, so it is counted twice.',
      fix: 'Use the dividends of years 1 to the last fast year only.' });
    add({ id: 'd0-in-npv', step: 'E3', wrong: `=NPV(${R},${D0},${all})`,
      why: 'You put the dividend just paid into NPV as the first payment. That dividend is already paid and does not belong to a new buyer, and it shifts every dividend one year later.',
      fix: 'Start NPV with the year 1 dividend.' });
    add({ id: 'd0-in-npv-today', step: 'E4', over: { E3: `=NPV(${R},${D0},${all})`, E4: `=E3+E2/(1+${R})^${T}` }, wrong: `=NPV(${R},${D0},${all})+E2/(1+${R})^${T}`,
      why: 'In the price today you put the dividend just paid into NPV as the first payment. That dividend is already paid and does not belong to a new buyer, and it shifts every dividend one year later.',
      fix: 'Start NPV with the year 1 dividend and end it with the last fast-year dividend.' });
    add({ id: 'extra-next-div-today', step: 'E4', over: { E3: `=NPV(${R},${all},E1)`, E4: `=E3+E2/(1+${R})^${T}` }, wrong: `=NPV(${R},${all},E1)+E2/(1+${R})^${T}`,
      why: 'In the price today your NPV also takes the first dividend after the fast years. That dividend is already inside the later price, so it is counted twice.',
      fix: 'Put only the dividends of year 1 to the last fast year into NPV.' });
    add({ id: 'd0-added', step: 'E3', wrong: `=${D0}+NPV(${R},${all})`,
      why: 'You added the dividend just paid. A buyer today does not get that dividend; it was already paid.',
      fix: 'Count only the dividends from year 1 on.' });
    if (y >= 2) add({ id: 'last-div-missing', step: 'E3', wrong: `=NPV(${R},D1:D${y - 1})`,
      why: 'Your NPV stops one year early, so the dividend of the last fast year is missing. That dividend is not part of the later price, so it must be in this sum.',
      fix: 'Use the dividends of years 1 to the last fast year.' });
    if (y >= 2) add({ id: 'last-div-one-year', step: 'E3', wrong: `=NPV(${R},D1:D${y - 1})+${Dy}/(1+${R})`,
      why: 'You discounted the dividend of the last fast year for only one year. Each dividend must be discounted for the number of years until it is paid.',
      fix: 'Use NPV on all the fast-year dividends; it discounts each one for its own year.' });
    // E4 price today
    const simple = {};
    let s = '=';
    for (let k = 1; k <= y; k++) s += `${k > 1 ? '+' : ''}D${k}/(1+${k}*${R})`;
    simple.E3 = s; simple.E4 = `=E3+E2/(1+${T}*${R})`;
    add({ id: 'simple-disc', step: 'E4', over: simple, wrong: simple.E4,
      why: 'You discounted with simple interest: divided by (1 + years × rate). Discounting is compound, so for each year you divide by (1 + rate) to the power of the years.',
      fix: 'Divide by (1 + required return)^years, or use NPV for the dividends.' });
    add({ id: 'simple-disc-price', step: 'E4', wrong: `=E3+E2/(1+${T}*${R})`,
      why: 'You discounted the later price with simple interest: divided by (1 + years × rate). Discounting is compound: divide by (1 + rate) to the power of the years.',
      fix: 'Divide the later price by (1 + required return)^(number of fast years).' });
    add({ id: 'price-not-discounted', step: 'E4', wrong: '=E3+E2',
      why: 'You added the later price without discounting it. It is a price at the end of the fast years, so it must be brought back to today.',
      fix: 'Divide the later price by (1 + required return)^(number of fast years).' });
    add({ id: 'no-dividends', step: 'E4', wrong: `=E2/(1+${R})^${T}`,
      why: 'You only discounted the later price and forgot the dividends of the fast years. A buyer today also gets those dividends.',
      fix: 'Add the present value of the fast-year dividends.' });
    add({ id: 'one-stage-gordon', step: 'E4', wrong: `=${D0}*(1+${g2})/(${R}-${g2})`,
      why: 'You used the one-stage growth formula with the slow growth from today. That ignores the fast-growth years, when dividends grow much faster.',
      fix: 'Value the fast years dividend by dividend, add the later price discounted back to today.' });
    add({ id: 'zero-growth-perp', step: 'E4', wrong: `=${D0}/${R}`,
      why: 'You divided the dividend just paid by the required return, as if dividends never grew. Here dividends grow, first fast and then slowly.',
      fix: 'Add the present value of the fast-year dividends and the later price discounted back to today.' });
    add({ id: 'growth-as-disc-rate', step: 'E4', wrong: `=E3+E2/(1+${g2})^${T}`,
      why: 'You discounted the later price with the growth rate. Discounting always uses the required return.',
      fix: 'Divide the later price by (1 + required return)^(number of fast years).' });
    add({ id: 'd0-discounted', step: 'E4', wrong: `=E3+${D0}/(1+${R})^${T}`,
      why: 'You discounted the dividend just paid instead of the later price. The amount at the end of the fast years is the share price at that time.',
      fix: 'Discount the price at the end of the fast years.' });
    add({ id: 'one-year-too-few', step: 'E4', wrong: `=E3+E2/(1+${R})^(${T}-1)`,
      why: 'You discounted the later price one year too few. The price is at the end of the last fast year, so it is that many years away.',
      fix: 'Use the number of fast years as the power.' });
    add({ id: 'one-year-too-many', step: 'E4', wrong: `=E3+E2/(1+${R})^(${T}+1)`,
      why: 'You discounted the later price one year too many. The price is at the end of the last fast year, not one year after it.',
      fix: 'Use the number of fast years as the power.' });
    add({ id: 'price-one-year-only', step: 'E4', wrong: `=E3+E2/(1+${R})`,
      why: 'You discounted the later price for only one year. It is at the end of the last fast year, so it must be discounted for all the fast years.',
      fix: 'Divide the later price by (1 + required return)^(number of fast years).' });
    add({ id: 'extra-year-total', step: 'E4', wrong: `=(E3+E2/(1+${R})^${T})/(1+${R})`,
      why: 'You divided the whole price by (1 + required return) once more. The dividends and the later price are already brought back to today.',
      fix: 'Do not divide the total again.' });
    add({ id: 'grow-after-discount', step: 'E4', wrong: `=E3+E2/(1+${R})^${T}*(1+${g2})`,
      why: 'You multiplied the discounted later price by (1 + growth). The growth is already inside the later price; after discounting nothing more is needed.',
      fix: 'Only divide the later price by (1 + required return)^years.' });
    add({ id: 'all-discounted-full', step: 'E4', wrong: `=(E2+E3)/(1+${R})^${T}`,
      why: 'You added the present value of the dividends to the later price and then discounted the total. The dividends were already discounted, so they are discounted twice.',
      fix: 'Discount only the later price, then add the present value of the dividends.' });
    add({ id: 'all-summed-discounted', step: 'E4', wrong: `=(SUM(${all})+E2)/(1+${R})^${T}`,
      why: 'You added all dividends and the later price and discounted the sum for all the fast years. The early dividends come sooner, so they must be discounted for fewer years.',
      fix: 'Discount each dividend for its own year (NPV) and the later price for all the fast years.' });
    add({ id: 'minus-dividends', step: 'E4', wrong: `=E2/(1+${R})^${T}-E3`,
      why: 'You took the dividends off. The buyer gets those dividends, so they add to the value of the share.',
      fix: 'Add the present value of the dividends to the discounted later price.' });
    add({ id: 'rate-percent-whole', step: 'E4', wrong: `=E3+E2/(1+${R}*100)^${T}`,
      why: 'You typed the required return as a whole number (for example 7.5 instead of 7.5%), so the discount is far too big.',
      fix: 'Use the required return cell as it is (it is already a percent).' });
    add({ id: 'brackets-disc', step: 'E4', wrong: `=E3+E2/1+${R}^${T}`,
      why: 'The brackets around (1 + required return) are missing, so the later price is not discounted at all.',
      fix: 'Write /(1 + required return)^years with the brackets.' });
    return L;
  },
  'changing-r': function lib(ex, d, ref) {
    const d0 = d.at(/Dividend just paid/), g = d.at(/Dividend growth/);
    const r13 = d.at(/years 1-3/), r46 = d.at(/years 4-6/), rA = d.at(/after year 6/);
    return [
      // dividends
      { id: 'no-first-growth', step: 'D1', wrong: `=${d0}`,
        why: 'You used the dividend just paid as a future dividend without growing it. The year 1 dividend is already one year of growth after the dividend just paid, and each later year grows once more.',
        fix: 'Multiply the dividend just paid by (1 + growth) for year 1, and each dividend by (1 + growth) for the next year.' },
      { id: 'growth-percent-whole', step: 'D1', wrong: `=${d0}*(1+${g}*100)`,
        why: 'You typed the growth rate as a whole number (for example 5.5 instead of 5.5%), so every dividend and price is far too big.',
        fix: 'Use the growth cell as it is (it is already a percent).' },
      // D8 price at year 6
      { id: 'no-minus-g', step: 'D8', wrong: `=D7/${rA}`,
        why: 'You divided by the required return alone. For a dividend that keeps growing, the formula divides by (required return − growth).',
        fix: 'Divide by (rate after year 6 − growth).' },
      { id: 'plus-g', step: 'D8', wrong: `=D7/(${rA}+${g})`,
        why: 'You added the growth rate in the bottom part. The growing-perpetuity formula takes the growth off the required return.',
        fix: 'Divide by (rate after year 6 − growth).' },
      { id: 'negative-price', step: 'D8', wrong: `=-D7/(${rA}-${g})`,
        why: 'You put a minus sign in front, so the price is negative. A share price is a positive amount.',
        fix: 'Remove the minus sign: year 7 dividend / (rate after year 6 − growth).' },
      { id: 'year6-div', step: 'D8', wrong: `=D6/(${rA}-${g})`,
        why: 'You used the year 6 dividend. The price at year 6 is the value of the dividends from year 7 on, so the formula needs the year 7 dividend.',
        fix: 'Divide the year 7 dividend by (rate after year 6 − growth).' },
      { id: 'd0-in-gordon', step: 'D8', wrong: `=${d0}/(${rA}-${g})`,
        why: 'Your year 6 price is built on the dividend just paid, without growth. The price at year 6 needs the year 7 dividend, which has grown for seven years.',
        fix: 'Divide the year 7 dividend by (rate after year 6 − growth).' },
      { id: 'grown-twice', step: 'D8', wrong: `=D7*(1+${g})/(${rA}-${g})`,
        why: 'You grew the year 7 dividend once more. The formula for the price at year 6 uses the year 7 dividend as it is.',
        fix: 'Divide the year 7 dividend by (rate after year 6 − growth), without growing it again.' },
      { id: 'avg-rate-gordon', step: 'D8', wrong: `=D7/(AVERAGE(${r13},${r46},${rA})-${g})`,
        why: 'You used the average of the three required returns. Each period has its own required return; the price at year 6 is about the years after year 6, so it uses only the rate after year 6.',
        fix: 'Use the rate after year 6 here, the rate for years 4 to 6 for the year 3 price and the rate for years 1 to 3 for today.' },
      { id: 'year6-div-no-g-rate13', step: 'D8', wrong: `=D6/${r13}`,
        why: 'You divided the year 6 dividend by the rate for years 1 to 3. The price at year 6 is the year 7 dividend divided by (rate after year 6 − growth): it needs the next dividend, the rate for the years after year 6, and the growth taken off.',
        fix: 'Divide the year 7 dividend by (rate after year 6 − growth).' },
      { id: 'rate-46-in-gordon', step: 'D8', wrong: `=D7/(${r46}-${g})`,
        why: 'You used the rate for years 4 to 6. The price at year 6 is the value of the dividends after year 6, so it uses the rate after year 6.',
        fix: 'Divide by (rate after year 6 − growth).' },
      { id: 'rate-13-in-gordon', step: 'D8', wrong: `=D7/(${r13}-${g})`,
        why: 'You used the rate for years 1 to 3. The price at year 6 is the value of the dividends after year 6, so it uses the rate after year 6.',
        fix: 'Divide by (rate after year 6 − growth).' },
      // D9 price at year 3
      { id: 'no-discount-y3', step: 'D9', wrong: '=D4+D5+D6+D8',
        why: 'You added the dividends and the year 6 price without discounting them. They come later than year 3, so they are worth less at year 3.',
        fix: 'Use NPV with the rate for years 4 to 6 on the year 4, 5 and 6 payments.' },
      { id: 'compound-forward-y3', step: 'D9', wrong: `=D4*(1+${r46})+D5*(1+${r46})^2+(D6+D8)*(1+${r46})^3`,
        why: 'You multiplied by (1 + rate), which moves money forward in time. To find the value at year 3 of later payments, you must divide by (1 + rate) for each year.',
        fix: 'Use NPV with the rate for years 4 to 6, or divide each payment by (1 + rate)^years.' },
      { id: 'gordon-y3', step: 'D9', wrong: `=D4/(${r46}-${g})`,
        why: 'You used the growth formula with the rate for years 4 to 6 as if that rate held forever. It only holds for three years; after year 6 the rate changes, which the year 6 price takes care of.',
        fix: 'Discount the year 4 to 6 dividends and the year 6 price with the rate for years 4 to 6.' },
      { id: 'price6-not-discounted', step: 'D9', wrong: `=NPV(${r46},D4,D5,D6)+D8`,
        why: 'You added the year 6 price without discounting it. It is paid at year 6, so it must be brought back three years to year 3, like the year 6 dividend.',
        fix: 'Put the year 6 price together with the year 6 dividend inside NPV: NPV(rate, D4, D5, D6 + year 6 price).' },
      { id: 'price6-missing', step: 'D9', wrong: `=NPV(${r46},D4,D5,D6)`,
        why: 'You left out the year 6 price. The owner at year 3 gets the dividends of years 4 to 6 and can then sell the share at the year 6 price.',
        fix: 'Add the year 6 price to the year 6 dividend inside NPV.' },
      { id: 'div6-missing', step: 'D9', wrong: `=NPV(${r46},D4,D5,D8)`,
        why: 'You put the year 6 price in place of the year 6 dividend. At year 6 the owner gets both the dividend and the price.',
        fix: 'Use D6 + year 6 price as the last payment in NPV.' },
      { id: 'div5-missing', step: 'D9', wrong: `=NPV(${r46},D4,D6+D8)`,
        why: 'You left out the year 5 dividend. NPV takes the payments in order, one per year, so the year 6 payment is also discounted one year too little.',
        fix: 'List the year 4, 5 and 6 payments in NPV, each in its own place.' },
      { id: 'start-early-y3', step: 'D9', wrong: `=NPV(${r46},D3,D4,D5,D6+D8)`,
        why: 'You started with the year 3 dividend. The price at year 3 is the value of what comes after year 3, and the year 3 dividend is already paid by then. It also shifts every later payment one year.',
        fix: 'Start NPV with the year 4 dividend.' },
      { id: 'rate-13-y3', step: 'D9', wrong: `=NPV(${r13},D4,D5,D6+D8)`,
        why: 'You discounted years 4 to 6 with the rate for years 1 to 3. Each period uses its own rate.',
        fix: 'Use the rate for years 4 to 6 in the year 3 price.' },
      { id: 'rate-after-y3', step: 'D9', wrong: `=NPV(${rA},D4,D5,D6+D8)`,
        why: 'You discounted years 4 to 6 with the rate after year 6. Each period uses its own rate.',
        fix: 'Use the rate for years 4 to 6 in the year 3 price.' },
      { id: 'extra-disc-y3', step: 'D9', wrong: `=NPV(${r46},D4,D5,D6+D8)/(1+${r13})`,
        why: 'You divided the year 3 price once more by (1 + rate). NPV already gives the value at year 3; bringing it back to today is the next step.',
        fix: 'Use the NPV result as the year 3 price without dividing again.' },
      { id: 'minus-price6', step: 'D9', wrong: `=NPV(${r46},D4,D5,D6-D8)`,
        why: 'You took the year 6 price off instead of adding it. At year 6 the owner gets the dividend and can also sell the share, so both add to the value.',
        fix: 'Use D6 + year 6 price as the last payment in NPV.' },
      // D10 price today
      { id: 'no-discount-today', step: 'D10', wrong: '=D1+D2+D3+D9',
        why: 'You added the dividends and the year 3 price without discounting them. They come in the future, so they are worth less today.',
        fix: 'Use NPV with the rate for years 1 to 3 on the year 1, 2 and 3 payments.' },
      { id: 'gordon-today', step: 'D10', wrong: `=D1/(${r13}-${g})`,
        why: 'You used the growth formula with the rate for years 1 to 3 as if it held forever. That rate only holds for three years; the later rates are inside the year 3 price.',
        fix: 'Discount the year 1 to 3 dividends and the year 3 price with the rate for years 1 to 3.' },
      { id: 'price3-not-discounted', step: 'D10', wrong: `=NPV(${r13},D1,D2,D3)+D9`,
        why: 'You added the year 3 price without discounting it. It is a price at year 3, so it must be brought back three years to today.',
        fix: 'Put the year 3 price together with the year 3 dividend inside NPV.' },
      { id: 'div3-not-discounted', step: 'D10', wrong: `=NPV(${r13},D1,D2)+D3+D9`,
        why: 'You added the year 3 dividend and the year 3 price after the NPV, so they are not discounted. Both are paid at year 3 and must be brought back three years.',
        fix: 'Use D3 + year 3 price as the third payment inside NPV.' },
      { id: 'price6-for-today', step: 'D10', wrong: `=NPV(${r13},D1,D2,D3+D8)`,
        why: 'You used the year 6 price where the year 3 price belongs. At year 3 the owner can sell the share at the year 3 price.',
        fix: 'Use D3 + year 3 price as the last payment in NPV.' },
      { id: 'grow-price3', step: 'D10', wrong: `=NPV(${r13},D1,D2,D3+D9*(1+${g}))`,
        why: 'You grew the year 3 price by one year of growth. The year 3 price is already the value at year 3, so it is used as it is.',
        fix: 'Use D3 + year 3 price as the last payment in NPV.' },
      { id: 'div3-twice', step: 'D10', wrong: `=NPV(${r13},D1,D2,D3,D3+D9)`,
        why: 'You listed the year 3 dividend twice. NPV then counts it twice and pushes the year 3 price to year 4.',
        fix: 'List each year once: D1, D2, D3 + year 3 price.' },
      { id: 'extra-disc-today', step: 'D10', wrong: `=NPV(${r13},D1,D2,D3+D9)/(1+${r13})`,
        why: 'You divided by (1 + rate) once more after NPV. NPV already brings every payment back to today.',
        fix: 'Use the NPV result as the price today.' },
      { id: 'div1-missing', step: 'D10', wrong: `=NPV(${r13},D2,D3+D9)`,
        why: 'You left out the year 1 dividend. NPV takes the payments in order, one per year, so the others are now also discounted one year too little.',
        fix: 'List the year 1, 2 and 3 payments in NPV: D1, D2, D3 + year 3 price.' },
      { id: 'rate-46-today', step: 'D10', wrong: `=NPV(${r46},D1,D2,D3+D9)`,
        why: 'You discounted years 1 to 3 with the rate for years 4 to 6. Each period uses its own rate.',
        fix: 'Use the rate for years 1 to 3 for the price today.' },
    ];
  },
  // BEGIN bond-semi
  'bond-semi': function lib(ex, d, ref) {
    const F = d.at(/^Face value/), c = d.at(/^Coupon rate/), T = d.at(/^Years/), y = d.at(/^YTM/), m = d.at(/^Coupons per year/);
    const PV = `-PV(D2,D3,D1,${F})`;
    return [
      // D1: coupon per half-year
      { id: 'coupon-full-year', step: 'D1', wrong: `=${c}*${F}`,
        why: 'You used the whole yearly coupon as the payment for each period. The bond pays the coupon in two halves, so each half-year payment is only part of the yearly coupon.',
        fix: 'Divide the yearly coupon (coupon rate times face value) by the number of coupons per year.' },
      { id: 'coupon-is-rate', step: 'D1', wrong: `=${c}`,
        why: 'You put the coupon rate itself in the coupon cell. A rate is a percent, not money: the coupon is the amount paid, so the rate must be applied to the face value.',
        fix: 'Multiply the coupon rate by the face value, then divide by the number of coupons per year.' },
      // (shown at the price: a coupon as big as the face value gives a price at par = the face value, the same number
      // as a sheet that discounts at the coupon rate, so this slip is matched on the price, after the rate slips)
      { id: 'coupon-is-face', step: 'D4', over: { D1: `=${F}`, D4: `=${PV}` }, wrong: `=-PV(D2,D3,${F},${F})`,
        why: 'You used the face value as the coupon. The face value is paid back only once, at the end; the coupon is a small part of it paid every half-year.',
        fix: 'Coupon per half-year = coupon rate × face value / coupons per year.' },
      { id: 'coupon-times-m', step: 'D1', wrong: `=${c}*${F}*${m}`,
        why: 'You multiplied the yearly coupon by the number of coupons per year. Splitting a yearly amount into half-years means dividing, not multiplying.',
        fix: 'Divide the yearly coupon by the number of coupons per year.' },
      { id: 'coupon-halved-twice', step: 'D1', wrong: `=${c}*${F}/${m}/${m}`,
        why: 'You split the coupon into half-years twice. Dividing the yearly coupon once by the number of coupons per year already gives the half-year payment.',
        fix: 'Divide the yearly coupon by the number of coupons per year only once.' },
      { id: 'coupon-percent-whole', step: 'D1', wrong: `=${c}*100*${F}/${m}`,
        why: 'You turned the coupon rate into a whole number (for example 5 instead of 5%), so the coupon became a hundred times too big.',
        fix: 'Use the coupon rate cell as it is: it is already a percent.' },
      // D2: yield per half-year
      { id: 'yield-not-halved', step: 'D2', wrong: `=${y}`,
        why: 'You used the yearly yield as the rate for each half-year. When the periods are half-years, the rate must also be per half-year, otherwise every period is discounted far too hard.',
        fix: 'Divide the yearly yield by the number of coupons per year.' },
      { id: 'yield-effect', step: 'D2', wrong: `=EFFECT(${y},${m})`,
        why: 'You used EFFECT, which turns the quoted yearly yield into an effective rate for a whole YEAR. Each period here is a half-year, so the rate must be the half-year rate, and the quoted yield compounded twice a year simply splits in two.',
        fix: 'Use the yearly yield divided by the number of coupons per year as the rate per period; EFFECT is not needed here.' },
      { id: 'yield-is-coupon-rate', step: 'D2', wrong: `=${c}/${m}`,
        why: 'You discounted at the coupon rate. The coupon rate only sets the size of the payments; the bond is priced with the yield to maturity, the return the market asks for.',
        fix: 'Use the yield to maturity divided by the number of coupons per year as the rate.' },
      { id: 'yield-halved-twice', step: 'D2', wrong: `=${y}/${m}/${m}`,
        why: 'You split the yearly yield into half-years twice. One division by the number of coupons per year already gives the half-year rate.',
        fix: 'Divide the yearly yield by the number of coupons per year only once.' },
      { id: 'yield-rounded', step: 'D2', wrong: `=ROUND(${y}/${m},2)`,
        why: 'You rounded the half-year yield to a whole percent. Over many periods a small change in the rate moves the price a lot, so the rate must not be rounded.',
        fix: 'Link to the exact half-year yield (yearly yield / coupons per year) without rounding.' },
      { id: 'yield-percent-whole', step: 'D2', wrong: `=${y}*100/${m}`,
        why: 'You typed the yield as a whole number (for example 6.5 instead of 6.5%). The spreadsheet then reads it as hundreds of percent per half-year.',
        fix: 'Use the yield cell as it is (a percent) and divide it by the number of coupons per year.' },
      // D3: number of half-years
      { id: 'periods-years', step: 'D3', wrong: `=${T}`,
        why: 'You used the number of years as the number of periods. The coupon is paid twice a year, so there are twice as many half-year periods as years.',
        fix: 'Multiply the years by the number of coupons per year.' },
      { id: 'periods-divided', step: 'D3', wrong: `=${T}/${m}`,
        why: 'You divided the years by the coupons per year. Paying twice a year gives MORE periods than years, so you must multiply.',
        fix: 'Multiply the years by the number of coupons per year.' },
      { id: 'periods-is-m', step: 'D3', wrong: `=${m}`,
        why: 'You used the number of coupons per year as the number of periods. That is only how many payments come in ONE year; the bond runs for many years.',
        fix: 'Number of periods = years × coupons per year.' },
      // D4: price
      { id: 'pv-sign', step: 'D4', wrong: `=PV(D2,D3,D1,${F})`,
        why: 'PV gives a negative number when the payments are entered as positive (it sees them as money coming to you, so the price is money going out). A price must be shown as a positive amount.',
        fix: 'Put a minus sign in front of PV.' },
      // the same sign slip on a sheet that also kept the years as periods
      { id: 'pv-sign-years', step: 'D4', over: { D3: `=${T}`, D4: `=PV(D2,D3,D1,${F})` }, wrong: `=PV(D2,${T},D1,${F})`,
        why: 'PV gives a negative number when the payments are entered as positive (it sees them as money coming to you, so the price is money going out). A price must be shown as a positive amount.',
        fix: 'Put a minus sign in front of PV.' },
      { id: 'pv-args-swapped', step: 'D4', wrong: `=-PV(D3,D2,D1,${F})`,
        why: 'You swapped the rate and the number of periods inside PV. PV wants the rate per period first and then the number of periods.',
        fix: 'Write PV(rate per half-year, number of half-years, coupon, face value).' },
      { id: 'no-coupons', step: 'D4', wrong: `=-PV(D2,D3,0,${F})`,
        why: 'You left the coupons out of PV (payment argument 0), so only the face value at the end is discounted. The holder also receives a coupon every half-year, and those are worth money today.',
        fix: 'Put the half-year coupon in the payment place of PV.' },
      { id: 'no-face', step: 'D4', wrong: `=-PV(D2,D3,D1)`,
        why: 'You discounted only the coupons and forgot the face value that is paid back at the end. The price is the coupons PLUS the repayment.',
        fix: 'Add the face value as the last argument (fv) of PV.' },
      { id: 'perpetuity', step: 'D4', wrong: '=D1/D2',
        why: 'Coupon divided by yield is the value of coupons that go on forever. This bond stops after a fixed number of half-years and then pays back the face value, so it needs the full bond formula.',
        fix: 'Use PV with the half-year rate, the number of half-years, the half-year coupon and the face value.' },
      { id: 'fv-not-pv', step: 'D4', wrong: `=FV(D2,D3,-D1,-${F})`,
        why: 'FV moves money forward to the end of the bond. The price is what the bond is worth TODAY, so the money has to be discounted back with PV.',
        fix: 'Use PV instead of FV, with the same numbers.' },
      { id: 'no-discount', step: 'D4', wrong: `=${F}+D1*D3`,
        why: 'You simply added up all the coupons and the face value. Money that comes later is worth less today, so every payment must be discounted at the yield.',
        fix: 'Use PV with the half-year yield to discount the coupons and the face value.' },
      { id: 'halve-price', step: 'D4', over: { D1: `=${c}*${F}`, D4: `=${PV}/${m}` }, wrong: `=-PV(D2,D3,${c}*${F},${F})/${m}`,
        why: 'You discounted the full yearly coupon and then halved the whole price. Halving the result also halves the face value, which is paid back in full. Only the coupon is split into two payments.',
        fix: 'Halve the coupon (not the price) before PV, and do not divide the price afterwards.' },
      { id: 'halve-price-yearly', step: 'D4', over: { D1: `=${c}*${F}`, D2: `=${y}`, D3: `=${T}`, D4: `=${PV}/${m}` }, wrong: `=-PV(${y},${T},${c}*${F},${F})/${m}`,
        why: 'You priced the bond with yearly numbers and then divided the price by the number of coupons per year. The price is not split; the coupon, the rate and the number of periods are each changed to half-years.',
        fix: 'Use the half-year coupon, the half-year yield and the number of half-years in PV, and do not divide the price.' },
      { id: 'coupon-today', step: 'D4', wrong: `=${PV}+D1`,
        why: 'You added one more coupon on top of the price, as if a coupon were paid today. The first coupon comes at the end of the first half-year and PV already counts it.',
        fix: 'Use the PV result as the price, without adding a coupon.' },
      { id: 'minus-coupon', step: 'D4', wrong: `=${PV}-D1`,
        why: 'You took one coupon away from the price. All the coupons belong to the buyer, and PV already counts each of them once.',
        fix: 'Use the PV result as the price, without subtracting a coupon.' },
      { id: 'extra-discount', step: 'D4', wrong: `=${PV}/(1+D2)`,
        why: 'You discounted the price one more half-year. PV already brings every payment back to today.',
        fix: 'Do not divide the PV result again.' },
      { id: 'annuity-type1', step: 'D4', wrong: `=-PV(D2,D3,D1,${F},1)`,
        why: 'You told PV that the coupons come at the START of each half-year (type 1). Bond coupons are paid at the END of each period.',
        fix: 'Leave out the last argument (or use 0).' },
      { id: 'annuity-no-division', step: 'D4', wrong: `=D1*(1-(1+D2)^(-D3))+${F}*(1+D2)^(-D3)`,
        why: 'In the coupon part of your hand formula the division by the half-year yield is missing. The value of the coupons is coupon × (1 − 1/(1+r)^n) / r.',
        fix: 'Divide the coupon part by the half-year yield (or simply use PV).' },
      { id: 'face-years', step: 'D4', wrong: `=-PV(D2,D3,D1)+${F}/(1+D2)^${T}`,
        why: 'You discounted the face value over the number of years, but with the half-year rate. The face value is paid at the end of the last half-year, so it must be discounted over the number of half-years.',
        fix: 'Discount the face value over the number of half-year periods (or put it as fv in PV).' },
    ];
  },
  // END bond-semi
  // BEGIN fisher
  'fisher': function lib(ex, d, ref) {
    const T = d.at(/Target/), N = d.at(/^Years$/), n = d.at(/Return on investments/), i = d.at(/Inflation/);
    const FIX_RATE = 'Use (1 + nominal return) / (1 + inflation) − 1.';
    const FIX_PMT = 'Use PMT with the real rate, the number of years, 0 today, and minus the target as the future value.';
    return [
      // D1: real rate
      { id: 'real-subtract', step: 'D1', wrong: `=${n}-${i}`,
        why: 'You took the nominal return minus inflation. That is only a rough shortcut; the exact real rate comes from dividing the growth factors, because inflation also eats into the return on the return.',
        fix: FIX_RATE },
      { id: 'real-is-nominal', step: 'D1', wrong: `=${n}`,
        why: 'You used the nominal return as the real rate. The nominal return still contains inflation; the real rate is what is left after prices have gone up.',
        fix: FIX_RATE },
      { id: 'real-no-minus1', step: 'D1', wrong: `=(1+${n})/(1+${i})`,
        why: 'You forgot the "− 1" at the end. (1 + nominal) / (1 + inflation) is a growth factor a bit above 1, not a rate; the rate is only the part above 1.',
        fix: 'Subtract 1 from the ratio: (1 + nominal return) / (1 + inflation) − 1.' },
      { id: 'real-inverted', step: 'D1', wrong: `=(1+${i})/(1+${n})-1`,
        why: 'You turned the Fisher ratio upside down. The real rate is the nominal growth divided by the inflation growth, so (1 + nominal) must be on top.',
        fix: FIX_RATE },
      { id: 'real-inverted-no-minus1', step: 'D1', wrong: `=(1+${i})/(1+${n})`,
        why: 'Two slips: the Fisher ratio is upside down (inflation must be at the bottom) and the "− 1" at the end is missing, so you get a growth factor instead of a rate.',
        fix: FIX_RATE },
      { id: 'real-multiplied', step: 'D1', wrong: `=(1+${n})*(1+${i})-1`,
        why: 'You multiplied by (1 + inflation). Multiplying ADDS inflation on top of the return; to take inflation out you must divide by it.',
        fix: FIX_RATE },
      { id: 'real-inflation-twice', step: 'D1', wrong: `=(1+${n})/(1+${i})-1-${i}`,
        why: 'You took inflation out twice: the division by (1 + inflation) already removes it, and then you subtracted it again.',
        fix: FIX_RATE },
      { id: 'real-add', step: 'D1', wrong: `=${n}+${i}`,
        why: 'You added inflation to the return. Inflation makes your money buy less, so it must be taken OUT of the nominal return, not added.',
        fix: FIX_RATE },
      // D2: yearly saving
      { id: 'pmt-nominal-rate', step: 'D2', wrong: `=PMT(${n},${N},0,-${T})`,
        why: 'You used the nominal return in PMT. The target is in today\'s money (real terms), so the saving must be found with the REAL rate, otherwise inflation is ignored.',
        fix: 'Use the real rate from your first answer inside PMT.' },
      { id: 'pmt-inflation-rate', step: 'D2', wrong: `=PMT(${i},${N},0,-${T})`,
        why: 'You used the inflation rate as the interest rate in PMT. The money grows at the real rate of return, which is the nominal return with inflation taken out.',
        fix: 'Use the real rate from your first answer inside PMT.' },
      { id: 'pmt-real-minus-inflation', step: 'D2', wrong: `=PMT(D1-${i},${N},0,-${T})`,
        why: 'You took inflation off the real rate once more. The real rate already has inflation removed, so it goes into PMT as it is.',
        fix: 'Use the real rate from your first answer inside PMT, without changing it.' },
      { id: 'pmt-rate-times-inflation', step: 'D2', wrong: `=PMT(D1*(1+${i}),${N},0,-${T})`,
        why: 'You multiplied the real rate by (1 + inflation). The real rate is already the right rate for a target in today\'s money and must not be adjusted again.',
        fix: 'Use the real rate from your first answer inside PMT, without changing it.' },
      { id: 'pv-not-pmt', step: 'D2', wrong: `=PV(D1,${N},0,-${T})`,
        why: 'You used PV, which gives ONE amount to put in today. The question asks for the amount to save at the end of EACH year, which is PMT.',
        fix: FIX_PMT },
      // (PMT type 1 = the PMT result divided by (1 + rate): both slips give the same number)
      { id: 'pmt-type1', step: 'D2', wrong: `=PMT(D1,${N},0,-${T},1)`,
        why: 'Your saving is the end-of-year saving divided by (1 + real rate). That is what PMT gives when it is told the savings come at the START of each year (type 1), and also what you get by dividing the PMT result by (1 + rate). The question says you save at the END of each year, and plain PMT already gives that amount.',
        fix: 'Use PMT(real rate, years, 0, −target) with no last argument, and do not divide the result.' },
      { id: 'pmt-target-as-pv', step: 'D2', wrong: `=PMT(D1,${N},-${T},0)`,
        why: 'You put the target in the "pv" place of PMT. That gives the yearly payment on a loan of that size taken today. The target is an amount you want to HAVE at the end, so it belongs in the "fv" place.',
        fix: 'Use PMT(real rate, years, 0, −target).' },
      { id: 'pmt-sign', step: 'D2', wrong: `=PMT(D1,${N},0,${T})`,
        why: 'You entered the target as a positive future value, so PMT shows the saving as a negative number. PMT treats money in and money out with opposite signs.',
        fix: 'Put a minus sign in front of the target (fv) in PMT.' },
      { id: 'pmt-one-year-short', step: 'D2', wrong: `=PMT(D1,${N}-1,0,-${T})`,
        why: 'You saved for one year too few. With a saving at the end of every year until you retire, the number of payments equals the number of years.',
        fix: 'Use the number of years as it is in PMT.' },
      { id: 'pmt-target-inflated', step: 'D2', wrong: `=PMT(D1,${N},0,-${T}*(1+${i})^${N})`,
        why: 'You grew the target with inflation. The target is already in today\'s money and you use the real rate, so inflation is then counted twice.',
        fix: 'Use the target as it is, with the real rate.' },
      { id: 'pmt-target-deflated', step: 'D2', wrong: `=PMT(D1,${N},0,-${T}/(1+${i})^${N})`,
        why: 'You discounted the target for inflation. The target is already in today\'s money, so it must not be shrunk again.',
        fix: 'Use the target as it is, with the real rate.' },
      { id: 'pmt-target-deflated-once', step: 'D2', wrong: `=PMT(D1,${N},0,-${T}/(1+${i}))`,
        why: 'You divided the target by one year of inflation. The target is already in today\'s money, so it needs no inflation adjustment at all.',
        fix: 'Use the target as it is, with the real rate.' },
      { id: 'nominal-saving', step: 'D2', wrong: `=PMT(${n},${N},0,-${T}*(1+${i})^${N})`,
        why: 'You found a saving with the nominal return and the target grown with inflation. That gives a saving that stays the same in FUTURE money (whose value shrinks every year), not the saving in real terms that the question asks for.',
        fix: 'Stay in real terms: use the real rate and the target in today\'s money in PMT.' },
      { id: 'nominal-pmt-deflated', step: 'D2', wrong: `=PMT(${n},${N},0,-${T})/(1+${i})^${N}`,
        why: 'You worked out the saving with the nominal return and then divided it by the whole inflation over all the years. Correcting the result afterwards does not give the same as using the real rate; inflation must go into the RATE.',
        fix: 'Use the real rate inside PMT, with the target as it is.' },
      { id: 'nominal-pmt-deflated-once', step: 'D2', wrong: `=PMT(${n},${N},0,-${T})/(1+${i})`,
        why: 'You worked out the saving with the nominal return and then divided it by one year of inflation. Inflation must go into the RATE used in PMT, not be taken off the result afterwards.',
        fix: 'Use the real rate inside PMT, with the target as it is.' },
      { id: 'nominal-pmt-fisher-ratio', step: 'D2', wrong: `=PMT(${n},${N},0,-${T})/((1+${n})/(1+${i}))`,
        why: 'You worked out the saving with the nominal return and then divided it by the Fisher ratio. Dividing the result does not take inflation out; the real rate must go INSIDE PMT.',
        fix: 'Use the real rate inside PMT, with the target as it is.' },
      { id: 'pmt-times-inflation', step: 'D2', wrong: `=PMT(D1,${N},0,-${T})*(1+${i})`,
        why: 'You multiplied the real saving by (1 + inflation). The question asks for the saving in real terms, which is exactly what PMT with the real rate gives.',
        fix: 'Use the PMT result as it is.' },
      { id: 'no-interest', step: 'D2', wrong: `=${T}/${N}`,
        why: 'You split the target evenly over the years. That ignores the return: the money you save earns interest, so you need to put in less each year.',
        fix: FIX_PMT },
      { id: 'interest-on-target', step: 'D2', wrong: `=${T}*D1`,
        why: 'Target times rate is the yearly interest the target WOULD earn once you have it. It is not the saving that builds the target up over the years.',
        fix: FIX_PMT },
      { id: 'simple-interest', step: 'D2', wrong: `=${T}*D1/${N}`,
        why: 'You used a simple formula that leaves out compounding (interest earned on earlier interest). The saving that grows to the target must be found with the annuity formula.',
        fix: FIX_PMT },
      { id: 'annuity-no-minus1', step: 'D2', wrong: `=${T}*D1/(1+D1)^${N}`,
        why: 'In your hand formula the "− 1" is missing in the bottom: the saving is target × r / ((1 + r)^years − 1).',
        fix: 'Write target × r / ((1 + r)^years − 1), or use PMT.' },
    ];
  },
  // END fisher
  // BEGIN gordon
  'gordon': function lib(ex, d, ref) {
    const g = d.at(/Dividend growth/), R = d.at(/Required return/), D0 = d.at(/just paid/), k = d.at(/Years ahead/);
    const FIX_P = 'Price today = next year\'s dividend / (required return − growth).';
    const FIX_P5 = 'Grow today\'s price with the dividend growth, compounded: price today × (1 + growth)^years.';
    return [
      // D1: next year's dividend
      { id: 'd1-not-grown', step: 'D1', wrong: `=${D0}`,
        why: 'You used the dividend that was just paid. The price formula needs NEXT year\'s dividend, because the buyer of the share today only gets the dividends still to come.',
        fix: 'Grow the dividend just paid by one year: dividend × (1 + growth).' },
      { id: 'd1-add-growth', step: 'D1', wrong: `=${D0}+${g}`,
        why: 'You added the growth rate to the dividend. The growth rate is a percent of the dividend, so it must multiply the dividend, not be added to it.',
        fix: 'Use dividend × (1 + growth).' },
      { id: 'd1-grown-at-r', step: 'D1', wrong: `=${D0}*(1+${R})`,
        why: 'You grew the dividend with the required return. The dividend grows at the dividend growth rate; the required return is only used to discount.',
        fix: 'Use dividend × (1 + dividend growth).' },
      { id: 'd1-grown-twice', step: 'D1', wrong: `=${D0}*(1+${g})^2`,
        why: 'You grew the dividend for two years. Next year\'s dividend is only one year of growth away from the dividend just paid.',
        fix: 'Use dividend × (1 + growth), one year only.' },
      { id: 'd1-rounded', step: 'D1', wrong: `=ROUND(${D0}*(1+${g}),0)`,
        why: 'You rounded next year\'s dividend to a whole number. The price divides it by a small number, so even a small rounding moves the price a lot.',
        fix: 'Keep next year\'s dividend unrounded and link to it.' },
      // D2: price today
      { id: 'p0-uses-d0', step: 'D2', wrong: `=${D0}/(${R}-${g})`,
        why: 'You divided the dividend just paid by (required return − growth). The formula needs NEXT year\'s dividend on top: the dividend just paid has already gone to the old owner.',
        fix: FIX_P },
      { id: 'p0-no-growth-d0', step: 'D2', wrong: `=${D0}/${R}`,
        why: 'You priced the share as if the dividend never grows (dividend / required return). Here the dividends grow every year, which makes the share worth more.',
        fix: FIX_P },
      { id: 'p0-no-minus-g', step: 'D2', wrong: `=D1/${R}`,
        why: 'You divided by the required return only and forgot to subtract the growth. Because the dividends grow, the bottom of the formula is (required return − growth).',
        fix: FIX_P },
      { id: 'p0-no-brackets', step: 'D2', wrong: `=D1/${R}-${g}`,
        why: 'The brackets around (required return − growth) are missing, so the spreadsheet divides by the required return first and then subtracts the growth from the result.',
        fix: 'Put brackets around the bottom: next year\'s dividend / (required return − growth).' },
      { id: 'p0-plus-g', step: 'D2', wrong: `=D1/(${R}+${g})`,
        why: 'You added the growth to the required return. Growing dividends make the share worth MORE, so the growth is subtracted from the required return in the bottom.',
        fix: FIX_P },
      { id: 'p0-grown-twice', step: 'D2', wrong: `=D1*(1+${g})/(${R}-${g})`,
        why: 'You grew next year\'s dividend one more year. The formula already uses next year\'s dividend, so it must not grow again.',
        fix: FIX_P },
      { id: 'p0-extra-discount', step: 'D2', wrong: `=D1/(${R}-${g})/(1+${R})`,
        why: 'You discounted the price one more year. The formula with next year\'s dividend already gives the value TODAY.',
        fix: FIX_P },
      { id: 'p0-percent-whole', step: 'D2', wrong: `=D1/(${R}*100-${g})`,
        why: 'You typed the required return as a whole number (for example 12 instead of 12%). The spreadsheet then reads it as 1200%, so the price is far too small.',
        fix: 'Use the required return as a percent (the cell as it is).' },
      { id: 'p0-three-dividends', step: 'D2', wrong: `=NPV(${R},D1,D1*(1+${g}),D1*(1+${g})^2)`,
        why: 'You added up the present value of only three dividends. The share pays growing dividends FOREVER, and the constant-growth formula counts all of them.',
        fix: FIX_P },
      // D3: dividend yield
      { id: 'dy-uses-d0', step: 'D3', wrong: `=${D0}/D2`,
        why: 'You used the dividend just paid. The dividend yield is the NEXT dividend the buyer will receive, divided by the price today.',
        fix: 'Dividend yield = next year\'s dividend / price today.' },
      { id: 'dy-times-100', step: 'D3', wrong: '=D1/D2*100',
        why: 'You multiplied the yield by 100. The spreadsheet shows a decimal as a percent through the cell format; times 100 makes it a hundred times too big.',
        fix: 'Use next year\'s dividend / price today, without × 100 (format the cell as %).' },
      { id: 'dy-is-r', step: 'D3', wrong: `=${R}`,
        why: 'You took the required return as the dividend yield. The required return is the WHOLE return: dividend yield plus capital-gains yield.',
        fix: 'Dividend yield = next year\'s dividend / price today.' },
      { id: 'dy-later-price', step: 'D3', wrong: '=D1/D5',
        why: 'You divided by the price in a few years. The dividend yield uses the price you pay TODAY.',
        fix: 'Dividend yield = next year\'s dividend / price today.' },
      { id: 'dy-div-over-div', step: 'D3', wrong: `=D1/${D0}`,
        why: 'You divided next year\'s dividend by the dividend just paid. That is the dividend growth factor, not a yield; a yield compares the dividend with the price of the share.',
        fix: 'Dividend yield = next year\'s dividend / price today.' },
      // D4: capital-gains yield
      { id: 'cg-sign', step: 'D4', wrong: `=D3-${R}`,
        why: 'You subtracted the other way round, so the capital-gains yield is negative. It is the required return minus the dividend yield, and here it equals the growth rate.',
        fix: 'Capital-gains yield = required return − dividend yield (= the dividend growth).' },
      // a dividend yield typed as a whole number (accepted as an answer) that then goes into required return − dividend yield
      { id: 'cg-from-dy-times-100', step: 'D4', over: { D3: '=D1/D2*100', D4: `=${R}-D3` }, wrong: `=${R}-D1/D2*100`,
        why: 'You took the required return minus your dividend yield, but your dividend yield cell is multiplied by 100 (a whole number like 6 instead of 6%). A whole number minus a percent gives nonsense.',
        fix: 'Remove the × 100 from the dividend yield (format the cell as %), or simply use the dividend growth as the capital-gains yield.' },
      { id: 'cg-total', step: 'D4', wrong: '=D5/D2-1',
        why: 'You took the whole price rise over several years. The capital-gains yield is the rise in ONE year, which is the dividend growth rate.',
        fix: 'Capital-gains yield = the dividend growth rate (or required return − dividend yield).' },
      { id: 'cg-minus-g', step: 'D4', wrong: `=${R}-D3-${g}`,
        why: 'You subtracted the growth again after taking off the dividend yield. Required return − dividend yield is already the capital-gains yield.',
        fix: 'Capital-gains yield = required return − dividend yield.' },
      { id: 'cg-is-r', step: 'D4', wrong: `=${R}`,
        why: 'You took the whole required return as the capital-gains yield. Part of the return comes as dividends, so take the dividend yield off first.',
        fix: 'Capital-gains yield = required return − dividend yield (= the dividend growth).' },
      // D5: price in some years
      { id: 'p5-simple', step: 'D5', wrong: `=D2*(1+${g}*${k})`,
        why: 'You used simple growth (growth × years). The price grows each year on top of the previous year\'s growth, so it must be compounded.',
        fix: FIX_P5 },
      { id: 'p5-exponent-on-g', step: 'D5', wrong: `=D2*(1+${g}^${k})`,
        why: 'The power is only on the growth rate, not on (1 + growth), so the price barely grows. The brackets must hold 1 + growth before the power.',
        fix: 'Write price today × (1 + growth)^years.' },
      { id: 'p5-at-r', step: 'D5', wrong: `=D2*(1+${R})^${k}`,
        why: 'You grew the price with the required return. Part of the required return is paid out as dividends; the price itself grows only at the dividend growth rate.',
        fix: FIX_P5 },
      { id: 'p5-one-year-short', step: 'D5', wrong: `=D2*(1+${g})^(${k}-1)`,
        why: 'You grew the price for one year too few. From today to that later date the price grows once for every year.',
        fix: FIX_P5 },
      { id: 'p5-one-year-more', step: 'D5', wrong: `=D2*(1+${g})^(${k}+1)`,
        why: 'You grew the price for one year too many. From today to that later date the price grows once for every year, no more.',
        fix: FIX_P5 },
      { id: 'p5-is-dividend', step: 'D5', wrong: `=D1*(1+${g})^${k}`,
        why: 'You grew next year\'s dividend, not the price. That gives a later dividend; the question asks for the price of the share at that time.',
        fix: FIX_P5 },
      { id: 'p5-not-grown', step: 'D5', wrong: '=D2',
        why: 'You kept today\'s price. Because the dividends keep growing, the share price grows at the same rate every year.',
        fix: FIX_P5 },
      { id: 'p5-discounted', step: 'D5', wrong: `=D2/(1+${g})^${k}`,
        why: 'You divided by the growth, which moves the price back in time. The price in the future is BIGGER than today: multiply by the growth.',
        fix: FIX_P5 },
    ];
  },
  // END gordon
  'bond-price': function lib(ex, d, ref) {
    const F = d.at(/Face value/), c = d.at(/Coupon rate/), n = d.at(/Years to maturity/), y = d.at(/^Required yield/), y2 = d.at(/^New yield/);
    const L = [];
    const add = (id, step, wrong, why, fix) => L.push({ id, step, wrong, why, fix });
    const both = (id, f, why, fix) => { L.push({ id, step: 'D2', wrong: f(y), why, fix }); L.push({ id: id + '-new', step: 'D3', wrong: f(y2), why, fix }); };
    // D1: coupon
    add('rate-as-coupon', 'D1', `=${c}`,
      'You used the coupon rate itself as the coupon. The coupon is money: the coupon rate times the face value.',
      'Use coupon rate × face value.');
    add('yield-as-coupon', 'D1', `=${y}*${F}`,
      'You used the required yield to find the coupon. The coupon is fixed by the bond: coupon rate × face value. The yield is only used for discounting.',
      'Use coupon rate × face value.');
    add('coupon-halved', 'D1', `=${F}*${c}/2`,
      'You halved the coupon as if it were paid twice a year. This bond pays its coupon once a year.',
      'Use coupon rate × face value, without dividing by 2.');
    add('coupon-times-100', 'D1', `=${c}*100`,
      'You turned the coupon rate into a number by times 100. The coupon in money is coupon rate × face value.',
      'Use coupon rate × face value.');
    // D2 and D3: prices
    both('perpetuity', (r) => `=D1/${r}`,
      'Coupon divided by the yield is the price of a bond that pays forever. This bond stops after a fixed number of years and then pays back the face value.',
      'Discount the coupons and the face value: -PV(yield, years, coupon, face value).');
    add('coupon-rate-discount', 'D2', `=-PV(${c},${n},D1,${F})`,
      'You discounted with the coupon rate. The price is found with the yield investors require, not with the coupon rate (that would always give the face value).',
      'Use the required yield in PV: -PV(required yield, years, coupon, face value).');
    both('rule-of-thumb', (r) => `=${F}-(${r}-${c})*${F}*${n}`,
      'This shortcut (face value minus the yield gap for every year) is not how a bond is priced. It ignores discounting.',
      'Use the present value: -PV(yield, years, coupon, face value).');
    both('coupons-only', (r) => `=-PV(${r},${n},D1)`,
      'You only valued the coupons and forgot the face value that is paid back at maturity.',
      'Add the face value as the fourth part of PV: -PV(yield, years, coupon, face value).');
    both('face-only', (r) => `=-PV(${r},${n},0,${F})`,
      'You only valued the face value and left out the yearly coupons, which are also part of what the bond pays.',
      'Put the coupon in the third place of PV: -PV(yield, years, coupon, face value).');
    both('fv-not-pv', (r) => `=FV(${r},${n},-D1,-${F})`,
      'FV moves money forward to maturity. A price is what the bond is worth today, so the money must be discounted back with PV.',
      'Use -PV(yield, years, coupon, face value).');
    add('no-discount', 'D2', `=${F}+D1*${n}`,
      'You added up the coupons and the face value without discounting. Money paid in later years is worth less today.',
      'Use -PV(required yield, years, coupon, face value).');
    add('old-yield-again', 'D3', `=-PV(${y},${n},D1,${F})`,
      'For the new price you used the old yield again, so nothing changes. The new price uses the new yield.',
      'Use the new yield in PV: -PV(new yield, years, coupon, face value).');
    both('one-year-short', (r) => `=-PV(${r},${n}-1,D1,${F})`,
      'You used one year less than the bond has left. The number of periods is the years to maturity.',
      'Use the years to maturity as it is in PV.');
    both('annuity-not-divided', (r) => `=D1*(1-(1+${r})^(-${n}))+${F}*(1+${r})^(-${n})`,
      'In the coupon part you forgot to divide by the yield. The annuity factor is (1 − (1 + yield)^−years) / yield.',
      'Divide the coupon part by the yield, or use -PV(yield, years, coupon, face value).');
    both('face-one-year', (r) => `=-PV(${r},${n},D1)+${F}/(1+${r})`,
      'You discounted the face value for one year only. It is paid at maturity, so it is discounted over all the years.',
      'Divide the face value by (1 + yield)^years, or use -PV(yield, years, coupon, face value).');
    both('minus-coupon', (r) => `=-PV(${r},${n},D1,${F})-D1`,
      'You subtracted one coupon from the price. The PV already counts every coupon exactly once.',
      'Use -PV(yield, years, coupon, face value) on its own.');
    add('plus-coupon', 'D3', `=-PV(${y2},${n},D1,${F})+D1`,
      'You added one more coupon to the price, as if one were paid today. The first coupon comes in one year and is already in the PV.',
      'Use -PV(new yield, years, coupon, face value) on its own.');
    add('extra-discount', 'D2', `=-PV(${y},${n},D1,${F})/(1+${y})`,
      'You divided the price by (1 + yield) once more. PV already discounts every payment to today.',
      'Use -PV(required yield, years, coupon, face value) without the extra division.');
    both('pv-sign', (r) => `=PV(${r},${n},D1,${F})`,
      'Without the minus in front of PV, Excel shows the price as a negative number, because PV gives the opposite sign of the payments.',
      'Put a minus in front: -PV(yield, years, coupon, face value).');
    both('pv-args-swapped', (r) => `=-PV(${n},${r},D1,${F})`,
      'You swapped the first two parts of PV. PV wants the rate first, then the number of years.',
      'Write -PV(yield, years, coupon, face value).');
    add('rate-whole-number', 'D2', `=-PV(${y}*100,${n},D1,${F})`,
      'The yield was typed as a whole number (like 6 instead of 6%), so Excel discounts at several hundred percent.',
      'Type the yield with the % sign, or refer to the yield cell.');
    add('at-par', 'D2', `=${F}`,
      'A bond only sells at its face value when the yield equals the coupon rate. Here they differ, so the price must be worked out.',
      'Use -PV(required yield, years, coupon, face value).');
    both('monthly-yield', (r) => `=-PV(${r}/12,${n},D1,${F})`,
      'You divided the yield by 12, but the coupons and the periods are yearly. Rate and periods must match.',
      'Use the yearly yield with the number of years.');
    // D4: change
    add('ratio-no-minus-one', 'D4', `=D3/D2`,
      'New price divided by old price is a ratio, not a change. Subtract 1 to get the percentage change.',
      'Use new price / old price − 1.');
    add('ratio-inverted', 'D4', `=D2/D3-1`,
      'You divided the old price by the new one. A change is measured from the old price: new price / old price − 1.',
      'Use new price / old price − 1.');
    add('over-new-price', 'D4', `=(D3-D2)/D3`,
      'You divided the change by the new price. A percentage change is always measured against the starting (old) price.',
      'Use (new price − old price) / old price.');
    add('over-face', 'D4', `=(D3-D2)/${F}`,
      'You divided the change by the face value. The change in price is measured against the old price of the bond.',
      'Use (new price − old price) / old price.');
    add('change-in-money', 'D4', `=D3-D2`,
      'This is the change in money. The question asks for the change in percent, so divide it by the old price.',
      'Use new price / old price − 1.');
    return L;
  },
  'zeros': function lib(ex, d, ref) {
    const A = d.at(/Amount to raise/), T = d.at(/Years/), R = d.at(/Required return/), t = d.at(/Tax rate/), F = d.at(/Face value/);
    const L = [];
    const add = (id, step, wrong, why, fix) => L.push({ id, step, wrong, why, fix });
    // D3: price
    for (const [id, st, w] of [['simple-interest', 'D3', `=${F}/(1+${R}*${T})`], ['simple-interest-year1', 'D6', `=${F}/(1+${R}*(${T}-1))`]]) add(id, st, w,
      'You discounted with simple interest (1 + return × years). A bond is discounted with compound interest: the interest also earns interest every half year.',
      'Use face value / (1 + half-year rate)^(number of half-years).');
    for (const [id, st, w] of [['annual-compounding', 'D3', `=${F}/(1+${R})^${T}`], ['annual-compounding-year1', 'D6', `=${F}/(1+${R})^(${T}-1)`]]) add(id, st, w,
      'You discounted once a year with the full yearly return. The return here is compounded every half year, so use half the rate over twice as many periods.',
      'Use face value / (1 + return/2)^(2 × years).');
    add('coupon-bond', 'D3', `=PV(D2,D1,-${F}*${R}/2,-${F})`,
      'A zero coupon bond pays no coupons at all: only the face value at the end. Adding coupons makes it a normal bond, priced near its face value.',
      'Use face value / (1 + half-year rate)^(number of half-years).');
    add('face-as-price', 'D3', `=${F}`,
      'A zero pays its face value only at maturity, so today it costs much less: the face value discounted back.',
      'Use face value / (1 + half-year rate)^(number of half-years).');
    add('tax-as-rate', 'D3', `=${F}/(1+${t}/2)^D1`,
      'You used the tax rate to discount. The price is found with the required return.',
      'Use the required return divided by 2 as the half-year rate.');
    add('extra-half-year', 'D3', `=${F}/(1+D2)^D1/(1+D2)`,
      'You discounted one half-year too many. The face value is paid exactly after the number of half-years to maturity.',
      'Use face value / (1 + half-year rate)^(number of half-years).');
    add('two-outside-power', 'D3', `=${F}/(1+D2)^${T}*2`,
      'The 2 for the half-years must be inside the power (2 × years), not multiplied at the end.',
      'Write face value/(1+half-year rate)^(2*years), with brackets around 2*years.');
    add('years-not-halfyears', 'D3', `=${F}/(1+D2)^${T}`,
      'With a half-year rate the power must count half-years, which is twice the number of years.',
      'Use 2 × years as the power.');
    // D4: number
    add('count-by-face', 'D4', `=${A}/${F}`,
      'You divided the amount by the face value. Investors pay the price today, not the face value, so the number is the amount divided by the price.',
      'Use amount to raise / price of one zero.');
    add('count-by-year1-price', 'D4', `=${A}/D6`,
      'You used the price after one year. The bonds are sold today, at today\'s price.',
      'Use amount to raise / price of one zero today.');
    add('count-grown', 'D4', `=${A}/D3*(1+D2)`,
      'You added half a year of interest to the number of bonds. The number is just the amount divided by the price.',
      'Use amount to raise / price of one zero.');
    add('count-times-years', 'D4', `=${A}/D3*${T}`,
      'You multiplied the number of bonds by the years. The bonds are sold once, today: the number is just amount / price.',
      'Use amount to raise / price of one zero.');
    // D5: repayment
    add('repay-discount', 'D5', `=D4*(${F}-D3)`,
      'This is the total discount (face value minus price), not the repayment. At maturity the firm pays the full face value on every bond.',
      'Use number of zeros × face value.');
    add('repay-is-amount', 'D5', `=${A}`,
      'The amount raised today is not what is paid back. At maturity each bond pays its full face value, which is much more.',
      'Use number of zeros × face value.');
    add('repay-times-years', 'D5', `=D4*${F}*${T}`,
      'The face value is paid once, at maturity, not every year.',
      'Use number of zeros × face value.');
    // D6: price after a year
    add('year1-four-fewer', 'D6', `=${F}/(1+D2)^(D1-4)`,
      'After one year two half-years have passed, not four. The power is the number of half-years minus 2.',
      'Use face value / (1 + half-year rate)^(number of half-years − 2).');
    add('year1-one-fewer', 'D6', `=${F}/(1+D2)^(D1-1)`,
      'You took away only one half-year. One year is two half-years, so the power is the number of half-years minus 2.',
      'Use face value / (1 + half-year rate)^(number of half-years − 2).');
    add('year1-in-years', 'D6', `=${F}/(1+D2)^(${T}-1)`,
      'With a half-year rate the power must count half-years. After one year there are 2 × years − 2 half-years left.',
      'Use face value / (1 + half-year rate)^(number of half-years − 2).');
    // D7: interest
    add('straight-line-interest', 'D8', `=D4*(${F}-D3)/${T}*${t}`,
      'You spread the discount evenly over the years. For tax the interest of a zero is the rise in its price over the year, which grows every year.',
      'Use price after one year − price today.');
    L.push({ id: 'tax-on-wrong-number', step: 'D8', wrong: `=D4*(D6*${t}-D3)`, over: { D7: `=D6*${t}-D3`, D8: `=D4*D7` },
      why: 'You applied the tax rate to the price after one year before subtracting. The tax saving is the tax rate times the interest (the rise in price).',
      fix: 'First take price after one year − price today, then multiply by the number of zeros and the tax rate.' });
    // D8: saving
    add('after-tax-interest', 'D8', `=D4*D7*(1-${t})`,
      'Interest × (1 − tax rate) is the interest after tax. The tax saving is the part the firm does not pay in tax: interest × tax rate.',
      'Use number of zeros × interest per zero × tax rate.');
    add('times-repayment', 'D8', `=D5*D7*${t}`,
      'You multiplied by the total repayment. The interest per zero must be multiplied by the number of zeros.',
      'Use number of zeros × interest per zero × tax rate.');
    add('times-amount', 'D8', `=${A}*D7*${t}`,
      'You multiplied by the amount raised. The interest per zero must be multiplied by the number of zeros.',
      'Use number of zeros × interest per zero × tax rate.');
    add('tax-twice', 'D8', `=D4*D7*${t}*${t}`,
      'You multiplied by the tax rate twice. The saving is the interest times the tax rate once.',
      'Use number of zeros × interest per zero × tax rate.');
    add('no-tax', 'D8', `=D4*D7`,
      'This is the full interest. The firm only saves the tax on that interest, so multiply by the tax rate.',
      'Use number of zeros × interest per zero × tax rate.');
    add('one-zero', 'D8', `=D7*${t}`,
      'This is the saving for one bond. The firm issued many, so multiply by the number of zeros.',
      'Use number of zeros × interest per zero × tax rate.');
    add('year1-years-inline', 'D8', `=D4*(${F}/(1+D2)^(${T}-1)-D3)*${t}`,
      'For the price after one year you counted the remaining years, but the rate is per half-year, so the power must count half-years: 2 × years − 2.',
      'Price after one year = face value / (1 + half-year rate)^(number of half-years − 2); then the saving is number × (that price − price today) × tax rate.');
    add('saving-negative', 'D8', `=-D4*D7*${t}`,
      'You put a minus in front of the saving. A tax saving is money the firm keeps, so it is a positive amount.',
      'Use number of zeros × interest per zero × tax rate, without the minus.');
    return L;
  },
};
