// Typical mistakes for lecture 2 (see js/libcheck.js). Each exercise id maps to (ex, d, ref) => [{ id, step, wrong, why, fix }].
// step = a cell of the model solution in js/refs/l2.js; wrong = the formula a student typically uses there instead,
// written with the model's own cells; why / fix = the explanation, in plain words for a beginner.
export default {
  'growing': function lib(ex, d, ref) {
    const g = d.at(/increase/), r = d.at(/Discount rate/);
    if (!d.has(/Contract years/)) {
      // growing perpetuity: D1 = next year's rent, D2 = D1/(r-g)
      const C0 = d.at(/just paid/);
      return [
        { id: 'increase-only', step: 'D1', wrong: `=${C0}*${g}`,
          why: 'This is only the amount by which the rent goes up, not the whole rent of next year. The 1 in (1 + increase) keeps the rent itself.',
          fix: 'Use rent just paid * (1 + yearly increase).' },
        { id: 'not-grown', step: 'D2', wrong: `=${C0}/(${r}-${g})`,
          why: 'You put the rent just paid into the formula. That payment has already been received; the growing perpetuity formula needs the NEXT payment, one year from now.',
          fix: 'First grow the rent one year (times 1 + increase), then divide by (discount rate − increase).' },
        { id: 'plus-growth', step: 'D2', wrong: `=D1/(${r}+${g})`,
          why: 'You added the growth to the discount rate. Growth makes the payments bigger, so it makes the value higher: the formula divides by the discount rate MINUS the growth.',
          fix: 'Divide next year\'s rent by (discount rate − yearly increase).' },
        { id: 'no-growth-perpetuity', step: 'D2', wrong: `=D1/${r}`,
          why: 'You used the plain perpetuity (payment / rate), which assumes the rent stays the same for ever. Here the rent keeps rising, so the growth must be taken off the rate.',
          fix: 'Divide next year\'s rent by (discount rate − yearly increase).' },
        { id: 'added-paid-rent', step: 'D2', wrong: `=${C0}+D1/(${r}-${g})`,
          why: 'Your value counts one payment too much. Either you added the rent that was just paid (it is already received, so it is not part of the value today), or you grew the rent with the discount rate instead of the rent increase, which gives exactly the same number.',
          fix: 'Grow the rent just paid with the yearly increase, and use only next year\'s rent / (discount rate − increase).' },
        { id: 'one-growth-year-too-many', step: 'D2', wrong: `=D1*(1+${g})/(${r}-${g})`,
          why: 'Your value has one year of growth too many. This happens if you grew the rent twice (the first future payment comes in one year, so it grows only once), or if you divided by a "real" rate ((1+r)/(1+g) − 1) instead of (r − g): that gives the same extra year of growth.',
          fix: 'Grow the rent just paid once, then divide by (discount rate − yearly increase).' },
        { id: 'growth-subtracted-after', step: 'D2', wrong: `=D1/${r}-${g}`,
          why: 'Without brackets Excel divides first and then takes away the growth rate from the money amount. The growth must be taken off the discount rate, inside the brackets.',
          fix: 'Write next year\'s rent/(discount rate − increase) with brackets.' },
        { id: 'extra-discount', step: 'D2', wrong: `=D1/(${r}-${g})/(1+${r})`,
          why: 'You discounted one year too many. Next year\'s payment divided by (rate − growth) is already the value TODAY.',
          fix: 'Leave out the extra division by (1 + discount rate).' },
        { id: 'one-payment-only', step: 'D2', wrong: `=D1/(1+${r})`,
          why: 'You valued only next year\'s rent. The lease pays every year for ever, and the growing perpetuity formula adds up all those payments.',
          fix: 'Divide next year\'s rent by (discount rate − yearly increase).' },
        { id: 'flat-annuity', step: 'D2', wrong: `=PV(${r},100,-${C0})`,
          why: 'You used a flat annuity with the same rent every year and a fixed end. The rent rises every year and runs for ever, which is a growing perpetuity.',
          fix: 'Use next year\'s rent / (discount rate − yearly increase).' },
        { id: 'not-grown-plus-growth', step: 'D2', wrong: `=${C0}/(${r}+${g})`,
          why: 'Two slips: you used the rent just paid instead of next year\'s rent, and you added the growth to the discount rate instead of subtracting it.',
          fix: 'Grow the rent one year, then divide by (discount rate − increase).' },
        { id: 'not-grown-extra-discount', step: 'D2', wrong: `=${C0}/(${r}-${g})/(1+${r})`,
          why: 'You moved the rent the wrong way in time: either you discounted the rent just paid one year instead of growing it, or you used the rent just paid and then discounted the whole value one extra year. Payment / (rate − growth) is already today\'s value, and it needs NEXT year\'s rent.',
          fix: 'Grow the rent just paid once (times 1 + increase), divide by (discount rate − increase), and do not discount again.' },
        { id: 'grow-no-brackets', step: 'D2', wrong: `=${C0}*1+${g}/(${r}-${g})`,
          why: 'The brackets around (1 + increase) are missing, so Excel multiplies the rent by 1 and then adds a tiny number. The rent must be multiplied by the whole (1 + increase).',
          fix: 'Write rent*(1+increase)/(discount rate − increase), with both brackets.' },
      ];
    }
    // growing annuity: D1 = first payment, D2 = D1/(r-g), D3 = ((1+g)/(1+r))^n, D4 = D2*(1-D3)
    const n = d.at(/Contract years/);
    return [
      { id: 'flat-annuity', step: 'D4', wrong: `=PV(${r},${n},-D1)`,
        why: 'You valued the payments as if they stay the same every year. The payment rises each year, so you need the growing annuity formula, which gives a higher value.',
        fix: 'Use first payment/(r − g) × (1 − ((1+g)/(1+r))^years).' },
      { id: 'flat-annuity-grown-pay', step: 'D4', wrong: `=PV(${r},${n},-D1*(1+${g}))`,
        why: 'You grew the first payment once and then kept it flat. The payment keeps rising every year, so a flat annuity cannot value it.',
        fix: 'Use the growing annuity formula with the first payment as it is.' },
      { id: 'flat-annuity-last-pay', step: 'D4', wrong: `=PV(${r},${n},-D1*(1+${g})^(${n}-1))`,
        why: 'You assumed every year pays as much as the last year. Early payments are smaller, so this value is too high; a flat annuity does not fit rising payments.',
        fix: 'Use the growing annuity formula with the first payment.' },
      { id: 'perpetuity-no-end', step: 'D4', wrong: '=D2',
        why: 'This is the growing perpetuity: payments for ever. The contract stops after a fixed number of years, so you must take off the part after the end, which is the (1 − ratio) bracket.',
        fix: 'Multiply the perpetuity value by (1 − ((1+g)/(1+r))^years).' },
      { id: 'plain-perpetuity', step: 'D4', wrong: `=D1/${r}`,
        why: 'Payment / rate is the value of the same payment for ever. Here the payment grows and stops after a fixed number of years, so neither fits.',
        fix: 'Use first payment/(r − g) × (1 − ((1+g)/(1+r))^years).' },
      { id: 'perpetuity-extra-discount', step: 'D4', wrong: '=D2/(1+' + r + ')',
        why: 'Two slips: you used the growing perpetuity (for ever) although the contract ends, and you discounted one extra year although payment / (r − g) is already today\'s value.',
        fix: 'Multiply payment/(r − g) by (1 − ((1+g)/(1+r))^years), with no extra discounting.' },
      { id: 'future-value', step: 'D4', wrong: `=D1*((1+${g})^${n}-1)/${g}`,
        why: 'You added the payments up going forward in time, using the growth rate like an interest rate. The question asks what the contract is worth TODAY, so the payments must be discounted with the discount rate.',
        fix: 'Use the present value formula: first payment/(r − g) × (1 − ((1+g)/(1+r))^years).' },
      { id: 'r-plus-g', step: 'D4', wrong: `=D1/(${r}+${g})*(1-D3)`,
        why: 'You added the growth to the discount rate. The formula divides by the discount rate MINUS the growth, because growth makes the payments bigger.',
        fix: 'Use (discount rate − increase) in the first part.' },
      { id: 'g-not-subtracted', step: 'D4', wrong: `=D1/${r}*(1-D3)`,
        why: 'You divided by the discount rate only. In the growing annuity formula the first part is first payment / (discount rate − growth).',
        fix: 'Divide the first payment by (discount rate − increase).' },
      { id: 'ratio-no-power', step: 'D4', wrong: `=D2*(1-(1+${g})/(1+${r}))`,
        why: 'You did not raise the ratio (1+g)/(1+r) to the number of years. The power is what makes the contract stop after that many years.',
        fix: 'Write (1 − ((1+g)/(1+r))^years).' },
      { id: 'power-on-bottom', step: 'D4', wrong: `=D2*(1-(1+${g})/(1+${r})^${n})`,
        why: 'Only (1 + discount rate) was raised to the power. The whole ratio (1+g)/(1+r) must be in brackets and raised to the number of years.',
        fix: 'Put brackets around the ratio: ((1+g)/(1+r))^years.' },
      { id: 'one-minus-power', step: 'D4', wrong: `=D2*(1-(1+${g})/(1+${r}))^${n}`,
        why: 'The power was put on the whole (1 − ratio). Only the ratio itself is raised to the number of years, and then it is taken from 1.',
        fix: 'Write 1 − ((1+g)/(1+r))^years.' },
      { id: 'ratio-inverted', step: 'D4', wrong: `=D2*(1-((1+${r})/(1+${g}))^${n})`,
        why: 'You turned the ratio upside down. It must be (1 + growth) divided by (1 + discount rate), so that it is smaller than 1.',
        fix: 'Use ((1+g)/(1+r))^years.' },
      { id: 'one-year-less', step: 'D4', wrong: `=D2*(1-((1+${g})/(1+${r}))^(${n}-1))`,
        why: 'You used one year less. The first payment is at the end of year 1 and the last at the end of the final year, so the power is the full number of contract years.',
        fix: 'Use the contract years as they are in the power.' },
      { id: 'missing-one-minus', step: 'D4', wrong: '=D2*D3',
        why: 'You left out the "1 −". The ratio part is the value of the payments AFTER the contract ends; it must be taken away from 1.',
        fix: 'Multiply by (1 − the ratio), not by the ratio.' },
      { id: 'bracket-missing', step: 'D4', wrong: '=D2-D3',
        why: 'The brackets around (1 − ratio) are missing, so Excel multiplies by 1 and then subtracts the ratio. The perpetuity value must be multiplied by the whole bracket.',
        fix: 'Write perpetuity value * (1 − ratio).' },
      { id: 'divided-not-times', step: 'D4', wrong: '=D2/(1-D3)',
        why: 'You divided by (1 − ratio) where the formula multiplies. The bracket is the share of the perpetuity that falls inside the contract years.',
        fix: 'Multiply by (1 − ratio).' },
      { id: 'ratio-no-brackets', step: 'D4', wrong: `=D2*(1-(1+${g}+${r})^${n})`,
        why: 'The brackets around 1 + rate are missing in the ratio, so Excel divides only the rate by 1. Each of (1+g) and (1+r) needs its own brackets.',
        fix: 'Write ((1+g)/(1+r))^years.' },
      { id: 'first-payment-grown', step: 'D4', wrong: `=D2*(1+${g})*(1-D3)`,
        why: 'You grew the money by one extra year, either the first payment before the formula or the finished value after it. The payment at the end of the first year is already the first future payment, and the formula already gives the value today.',
        fix: 'Use the first-year payment as it is and do not multiply the result by (1 + increase).' },
      { id: 'extra-discount', step: 'D4', wrong: '=D2*(1-D3)/(1+' + r + ')',
        why: 'You discounted one year too many. The growing annuity formula already gives today\'s value when the first payment comes in one year.',
        fix: 'Leave out the extra division by (1 + discount rate).' },
      { id: 'payment-left-out', step: 'D4', wrong: `=(1-D3)/(${r}-${g})`,
        why: 'You worked out the annuity factor but never multiplied it by the first payment, so the answer is not in money.',
        fix: 'Multiply by the first-year payment.' },
      { id: 'negative-value', step: 'D4', wrong: '=-D2*(1-D3)',
        why: 'You put a minus sign in front of the formula. The contract brings money in, so its value today is positive.',
        fix: 'Remove the minus sign.' },
    ];
  },
  'perpetuity': function lib(ex, d, ref) {
    const P = d.at(/Yearly payout/), r = d.at(/Return on the fund/), t = d.at(/First payout in year/);
    return [
      { id: 'pct-as-number', step: 'D1', wrong: `=${P}/(${r}*100)`,
        why: 'You typed the return as a whole number (like 10 instead of 10%). Excel then divides by a number a hundred times too big, so the value is far too small.',
        fix: 'Use the return as a percent: point to the return cell or type it with the % sign.' },
      { id: 'negative-payout', step: 'D1', wrong: `=-${P}/${r}`,
        why: 'You put a minus sign in front of the payout. The value of the fund is an amount of money you need, so it is positive here.',
        fix: 'Remove the minus sign: yearly payout / return.' },
      { id: 'one-plus-rate', step: 'D1', wrong: `=${P}/(1+${r})`,
        why: 'You divided the payout by (1 + return). That only moves ONE payment back one year. A payout that goes on for ever is worth payout / return (the perpetuity formula).',
        fix: 'Divide the yearly payout by the return alone, without the 1 +.' },
      { id: 'payment-taken-off', step: 'D1', wrong: `=${P}/${r}-${P}`,
        why: 'You took one payout away from payout / return. Nothing has been paid yet, so all payouts belong in the value.',
        fix: 'Use yearly payout / return as it is.' },
      { id: 'times-years', step: 'D2', wrong: `=${P}*(${t}-1)/${r}`,
        why: 'You multiplied the payout by the years of waiting and did not move the value back to today. The waiting does not make the payout bigger; it makes the value today smaller, because the money comes later.',
        fix: 'Use payout / return, then divide by (1 + return) once for each year of waiting.' },
      { id: 'year-too-many', step: 'D2', wrong: `=D1/(1+${r})^${t}`,
        why: 'You discounted one year too many. Payout / return gives the value ONE YEAR BEFORE the first payout, so it only needs to come back (first payout year − 1) years, not the full number. (Discounting the single payout back the full years first and then dividing by the return gives the same too-small number.)',
        fix: 'Use (first payout year − 1) as the power: D1/(1+return)^(year − 1).' },
      { id: 'year-too-few', step: 'D2', wrong: `=D1/(1+${r})^(${t}-2)`,
        why: 'Your value is one year of interest too high. Either you discounted one year too few, or you counted one payout twice (adding a payout, or growing it a year, before or after discounting). Payout / return sits one year before the first payout and already holds every payout.',
        fix: 'Divide payout / return by (1 + return)^(first payout year − 1), and add nothing on top.' },
      { id: 'one-year-only', step: 'D2', wrong: `=D1/(1+${r})`,
        why: 'You discounted only one year. The value from payout / return is one year before the first payout, which is several years from now, so it must come back once for each of those years.',
        fix: 'Use the power (first payout year − 1).' },
      { id: 'simple-discount', step: 'D2', wrong: `=D1/(1+${r}*(${t}-1))`,
        why: 'You used simple interest: (1 + return × years). Money in the fund earns interest on interest, so discounting must be compound: (1 + return) to the power of the years.',
        fix: 'Divide by (1 + return)^(first payout year − 1).' },
      { id: 'simple-full-years', step: 'D2', wrong: `=D1/(1+${r}*${t})`,
        why: 'Two slips: you used simple interest (1 + return × years) instead of compound interest, and you used the full number of years. It should be (1 + return) to the power of (first payout year − 1), because payout / return is already one year before the first payout.',
        fix: 'Divide by (1 + return)^(first payout year − 1).' },
      { id: 'grew-forward', step: 'D2', wrong: `=D1*(1+${r})^(${t}-1)`,
        why: 'You multiplied by (1 + return)^years, which moves money into the future. To get the value TODAY of money that comes later you must divide.',
        fix: 'Divide by (1 + return)^(first payout year − 1) instead of multiplying.' },
      { id: 'minus-one-outside', step: 'D2', wrong: `=D1/(1+${r})^${t}-1`,
        why: 'The brackets around (year − 1) are missing, so Excel uses the full years as the power and then takes 1 away from the money amount. The "− 1" belongs inside the power.',
        fix: 'Write ^(first payout year − 1), with brackets.' },
      { id: 'power-on-rate-only', step: 'D2', wrong: `=D1/(1+${r}^(${t}-1))`,
        why: 'The brackets around (1 + return) are missing, so only the return is raised to the power, which gives almost nothing. The whole (1 + return) must be raised to the power.',
        fix: 'Write (1+return)^(year − 1).' },
      { id: 'power-on-whole', step: 'D2', wrong: `=(D1/(1+${r}))^(${t}-1)`,
        why: 'Your brackets put the power on the whole value, so the money amount itself is raised to a power. Only (1 + return) should get the power.',
        fix: 'Write D1/(1+return)^(year − 1).' },
      { id: 'monthly-rate', step: 'D2', wrong: `=D1/(1+${r}/12)^(12*(${t}-1))`,
        why: 'You treated the return as if it were paid monthly (return / 12 each month, or the effective rate from that). The return here is already a yearly rate earned once a year, so you discount with it year by year.',
        fix: 'Divide by (1 + return)^(first payout year − 1), with no 12.' },
      { id: 'annuity-full-years', step: 'D2', wrong: `=PV(${r},${t},-${P})`,
        why: 'PV(rate, years, payout) values only a fixed number of payouts that start one year from now. Here the payouts start later and go on for ever, so you need payout / return, moved back to today.',
        fix: 'Use payout / return, then divide by (1 + return)^(first payout year − 1).' },
      { id: 'annuity-wait-years', step: 'D2', wrong: `=PV(${r},${t}-1,-${P})`,
        why: 'You valued payouts during the waiting years, but nothing is paid then. The payouts start later and go on for ever, so you need the perpetuity formula payout / return, moved back to today.',
        fix: 'Use payout / return, then divide by (1 + return)^(first payout year − 1).' },
      { id: 'annuity-due-wait', step: 'D2', wrong: `=PV(${r},${t}-1,-${P},0,1)`,
        why: 'You valued a fixed number of payouts starting today (type 1). Nothing is paid today or in the waiting years; the payouts start later and go on for ever.',
        fix: 'Use payout / return, then divide by (1 + return)^(first payout year − 1).' },
      { id: 'single-payout', step: 'D2', wrong: `=${P}/(1+${r})^(${t}-1)`,
        why: 'You moved one payout back to today and forgot that it is paid every year for ever. The perpetuity formula payout / return adds up all the payouts.',
        fix: 'First work out payout / return, then move that back to today.' },
      { id: 'payout-times-years', step: 'D2', wrong: `=${P}*${t}`,
        why: 'You multiplied the payout by the years. That ignores the interest the fund earns and that the payouts go on for ever.',
        fix: 'Use payout / return, then divide by (1 + return)^(first payout year − 1).' },
      { id: 'total-discounted', step: 'D2', wrong: `=${P}*${t}/(1+${r})^${t}`,
        why: 'You treated it as a fixed number of payouts added up and moved back in one go. The payouts go on for ever, each at a different time, which the perpetuity formula payout / return takes care of.',
        fix: 'Use payout / return, then divide by (1 + return)^(first payout year − 1).' },
    ];
  },
  'loan-pmt': function lib(ex, d, ref) {
    const L = d.at(/Amount borrowed/), r = d.at(/rate/), Y = d.at(/Years/), n = d.at(/per year/);
    return [
      // D1 monthly rate
      { id: 'yearly-rate-kept', step: 'D1', wrong: `=${r}`,
        why: 'You used the yearly rate as the rate for each payment. The loan is paid every month, so PMT needs the rate for ONE month.',
        fix: 'Divide the quoted yearly rate by the number of instalments per year.' },
      { id: 'rate-by-years', step: 'D1', wrong: `=${r}/${Y}`,
        why: 'You divided the yearly rate by the number of years. To get the rate for one month you divide by the number of payments in ONE year, not by the length of the loan.',
        fix: 'Divide the quoted yearly rate by the instalments per year.' },
      { id: 'rate-divided-twice', step: 'D1', wrong: `=${r}/${n}/${n}`,
        why: 'You divided the yearly rate by the instalments per year twice. Once is enough to get the monthly rate.',
        fix: 'Divide the quoted yearly rate by the instalments per year only once.' },
      { id: 'effect-then-divide', step: 'D1', wrong: `=EFFECT(${r},${n})/${n}`,
        why: 'You first turned the quoted rate into an effective yearly rate and then divided by the instalments per year. A rate "compounded monthly" already means: quoted rate / 12 is the true monthly rate, so EFFECT is not needed here.',
        fix: 'Use the quoted yearly rate divided by the instalments per year.' },
      { id: 'root-of-quoted', step: 'D1', wrong: `=(1+${r})^(1/${n})-1`,
        why: 'You took the monthly root of (1 + quoted rate). That would be right if the quoted rate were already an effective yearly rate. Here the bank quotes a rate compounded monthly, so the monthly rate is simply the quoted rate / 12.',
        fix: 'Divide the quoted yearly rate by the instalments per year.' },
      // D2 number of payments
      { id: 'years-as-periods', step: 'D2', wrong: `=${Y}`,
        why: 'You used the number of years as the number of payments. The loan is paid every month, so the number of payments is years times instalments per year.',
        fix: 'Multiply the years by the instalments per year.' },
      { id: 'one-payment-extra', step: 'D2', wrong: `=${Y}*${n}+1`,
        why: 'You added one payment too many. The first instalment is one month from now and the last one at the end of the loan, so there are exactly years × instalments per year payments.',
        fix: 'Use years × instalments per year, with no + 1.' },
      { id: 'years-plus-per-year', step: 'D2', wrong: `=${Y}+${n}`,
        why: 'You added the years and the instalments per year. The number of payments is the years TIMES the instalments in each year.',
        fix: 'Multiply the years by the instalments per year.' },
      // D3 payment
      { id: 'positive-loan', step: 'D3', wrong: `=PMT(D1,D2,${L})`,
        why: 'You gave PMT the loan as a positive number, so it shows the payment as a negative number (money going out). The question asks how much each instalment is, a positive amount.',
        fix: 'Put a minus in front of the loan inside PMT: PMT(monthly rate, number of payments, −loan).' },
      { id: 'pmt-years', step: 'D3', wrong: `=PMT(D1,${Y},-${L})`,
        why: 'You put the number of years into PMT instead of the number of monthly payments. With a monthly rate, PMT must count months.',
        fix: 'Use the number of payments (years × instalments per year) in PMT.' },
      { id: 'yearly-pmt-times-12', step: 'D3', wrong: `=PMT(${r},${Y},-${L})*${n}`, over: { D1: `=${r}`, D2: `=${Y}`, D3: `=PMT(D1,D2,-${L})*${n}` },
        why: 'You worked with years (yearly rate, number of years) and then multiplied the payment by 12. A yearly payment times 12 is not a monthly payment; the loan is paid monthly, so the rate and the count must be monthly from the start.',
        fix: 'Use PMT(yearly rate / 12, years × 12, −loan) and do not multiply the result.' },
      { id: 'interest-only', step: 'D3', wrong: `=${L}*D1`,
        why: 'Your payment is only the interest of one month on the whole loan, so the loan itself is never paid back. (Running PMT with the yearly rate and then dividing by 12 can give almost the same number on a long loan, and is wrong for the same reason: the rate inside PMT must be the monthly rate.) An instalment must pay the interest AND a part of the loan.',
        fix: 'Use PMT(monthly rate, number of payments, −loan), with the monthly rate inside PMT and no division afterwards.' },
      { id: 'yearly-rate-then-divide', step: 'D3', wrong: `=PMT(${r},D2,-${L})/${n}`,
        why: 'You ran PMT with the yearly rate for every month and then divided the payment by 12. Dividing afterwards does not fix the rate: PMT already used far too much interest each month.',
        fix: 'Put the monthly rate (yearly rate / 12) inside PMT and do not divide the result.' },
      { id: 'swapped-args', step: 'D3', wrong: `=PMT(D2,D1,-${L})`,
        why: 'You swapped the rate and the number of payments in PMT. The order is PMT(rate, number of payments, loan).',
        fix: 'Write PMT(monthly rate, number of payments, −loan).' },
      { id: 'start-of-month', step: 'D3', wrong: `=PMT(D1,D2,-${L},0,1)`,
        why: 'Your payment is one month of interest too small. This happens with type 1 in PMT (paying at the START of each month), or when you divide the payment by (1 + monthly rate) once more. The first instalment is one month from now, at the END of the month.',
        fix: 'Use PMT(monthly rate, number of payments, −loan) with no type 1 and no extra division.' },
      { id: 'extra-month-interest', step: 'D3', wrong: `=PMT(D1,D2,-${L})*(1+D1)`,
        why: 'You multiplied the payment by (1 + monthly rate). PMT already includes all the interest, so this adds one month of interest too much.',
        fix: 'Use the PMT result as it is.' },
      { id: 'no-interest', step: 'D3', wrong: `=${L}/D2`,
        why: 'You split the loan into equal parts and left out the interest. The bank charges interest every month, so each payment must be bigger; PMT works this out.',
        fix: 'Use PMT(monthly rate, number of payments, −loan).' },
      { id: 'simple-interest-total', step: 'D3', wrong: `=(${L}+${L}*${r}*${Y})/D2`,
        why: 'You added simple interest on the full loan for all the years and split it into equal parts. But you pay the loan down every month, so interest is charged on less and less money, and interest is compounded monthly. PMT handles this.',
        fix: 'Use PMT(monthly rate, number of payments, −loan).' },
      { id: 'grown-loan-split', step: 'D3', wrong: `=${L}*(1+D1)^D2/D2`,
        why: 'You grew the whole loan to the end and split it into equal parts. That charges interest on the full loan all the time, but each payment pays back part of the loan, so the interest falls. Also a payment made early is worth more than one made late.',
        fix: 'Use PMT(monthly rate, number of payments, −loan).' },
      { id: 'manual-no-brackets', step: 'D3', wrong: `=${L}*D1/1-1/(1+D1)^D2`,
        why: 'The brackets in the payment formula are missing, so Excel divides only by 1 and then takes a tiny number away. The whole (1 − 1/(1+rate)^n) must be below the division line.',
        fix: 'Write loan*rate/(1-1/(1+rate)^n), or simply use PMT.' },
      { id: 'manual-lost-minus', step: 'D3', wrong: `=${L}*D1/(1-(1+D1)^D2)`,
        why: 'The power in your payment formula has lost its minus sign, so you get a negative payment of the wrong size. It must be (1 + rate) to the power MINUS the number of payments, which is the same as 1/(1+rate)^n.',
        fix: 'Write loan*rate/(1-(1+rate)^-n), or simply use PMT.' },
      // D4 total interest
      { id: 'total-paid-not-interest', step: 'D4', wrong: '=D3*D2',
        why: 'This is everything you pay back, including the loan itself. The interest is only the part above the amount borrowed.',
        fix: 'Take the amount borrowed away: payment × number of payments − loan.' },
      { id: 'times-years', step: 'D4', wrong: `=D3*${Y}-${L}`,
        why: 'You multiplied the monthly payment by the number of years. The payment is made every month, so multiply by the number of payments.',
        fix: 'Use payment × number of payments − loan.' },
      { id: 'times-per-year', step: 'D4', wrong: `=D3*${n}-${L}`,
        why: 'You multiplied the payment by the instalments in ONE year. Over the whole loan there are years × instalments per year payments.',
        fix: 'Use payment × number of payments − loan.' },
      { id: 'loan-over-12', step: 'D4', wrong: `=D3*D2-${L}/${n}`,
        why: 'You took away only a twelfth of the loan. All the payments together pay back the WHOLE amount borrowed, so the whole loan must be taken away.',
        fix: 'Use payment × number of payments − loan.' },
      { id: 'took-rate-times-loan', step: 'D4', wrong: `=D3*D2-${L}*${r}`,
        why: 'You took away one year of interest instead of the loan. The interest is what you pay above the amount borrowed, so take away the amount borrowed itself.',
        fix: 'Use payment × number of payments − loan.' },
      { id: 'took-loan-plus-interest', step: 'D4', wrong: `=D3*D2-${L}*(1+${r})`,
        why: 'You took away the loan plus one year of interest. That year of interest is part of what you pay in interest, so it must stay in. Take away only the amount borrowed.',
        fix: 'Use payment × number of payments − loan.' },
      { id: 'took-month-interest-too', step: 'D4', wrong: `=D3*D2-${L}-${L}*D1`,
        why: 'You also took away the first month\'s interest. That interest is paid too, so it belongs in the total interest. Take away only the amount borrowed.',
        fix: 'Use payment × number of payments − loan.' },
      { id: 'subtract-before-times', step: 'D4', wrong: `=(D3-${L})*D2`,
        why: 'You took the loan away from ONE payment and then multiplied. First add up all the payments, then take the loan away once.',
        fix: 'Write payment × number of payments − loan (no brackets around payment − loan).' },
      { id: 'simple-interest', step: 'D4', wrong: `=${L}*${r}*${Y}`,
        why: 'This is simple interest on the full loan for all the years. But you pay part of the loan back every month, so you pay interest on less and less money.',
        fix: 'Add up all the payments and take away the loan: payment × number of payments − loan.' },
    ];
  },
  'changing-rate': function lib(ex, d, ref) {
    const R = d.at(/Monthly rent/), r1 = d.at(/rate, first/), y1 = d.at(/Years, first/), r2 = d.at(/rate, second/), y2 = d.at(/Years, second/);
    return [
      // counts and rates
      { id: 'years-not-months-1', step: 'D1', wrong: `=${y1}`,
        why: 'You used the years of the first period as the number of payments. The rent is paid every month, so the count is years × 12. This count is also used to move block 2 back to today, so both go wrong.',
        fix: 'Multiply the years of the first period by 12.' },
      { id: 'months-times-12-twice', step: 'D1', wrong: `=${y1}*12*12`,
        why: 'You multiplied by 12 twice. Years × 12 already gives the number of months.',
        fix: 'Multiply the years of the first period by 12 only once.' },
      { id: 'yearly-rate-1', step: 'D2', wrong: `=${r1}`,
        why: 'You used the yearly rate as the monthly rate. The rent is paid monthly and the rate is compounded monthly, so each month uses the yearly rate / 12.',
        fix: 'Divide the first yearly rate by 12.' },
      { id: 'years-not-months-2', step: 'D3', wrong: `=${y2}`,
        why: 'You used the years of the second period as the number of payments. The rent is paid every month, so the count is years × 12.',
        fix: 'Multiply the years of the second period by 12.' },
      { id: 'yearly-rate-2', step: 'D4', wrong: `=${r2}`,
        why: 'You used the second yearly rate as a monthly rate. Each month uses the yearly rate / 12.',
        fix: 'Divide the second yearly rate by 12.' },
      // block 1
      { id: 'block1-yearly-rate', step: 'D5', wrong: `=PV(${r1},D1,-${R})`,
        why: 'Block 1 is valued with the yearly rate as if it were charged every month. The payments are monthly, so PV needs the monthly rate: the yearly rate / 12.',
        fix: 'Use PV(first yearly rate / 12, months of the first period, −rent).' },
      { id: 'block1-rent-times-12', step: 'D5', wrong: `=PV(D2,D1,-${R}*12)`,
        why: 'You multiplied the rent by 12. The rent given is already the MONTHLY payment, and PV counts months, so it goes in as it is.',
        fix: 'Use the monthly rent as it is in PV.' },
      { id: 'block1-start-of-month', step: 'D5', wrong: `=PV(D2,D1,-${R},0,1)`,
        why: 'You used type 1 in PV, which means paying at the START of each month. The rent is paid at the END of every month, so leave the type out.',
        fix: 'Use PV(monthly rate, months, −rent) without the type 1.' },
      { id: 'block2-yearly-rate', step: 'D6', wrong: `=PV(${r2},D3,-${R})`,
        why: 'Block 2 is valued with the second yearly rate as if it were charged every month. PV needs the monthly rate: the yearly rate / 12.',
        fix: 'Use PV(second yearly rate / 12, months of the second period, −rent).' },
      { id: 'block2-rent-over-12', step: 'D6', wrong: `=PV(D4,D3,-${R}/12)`,
        why: 'You divided the rent by 12. The rent is already the monthly payment, so it goes into PV as it is.',
        fix: 'Use the monthly rent as it is in PV.' },
      { id: 'block2-perpetuity', step: 'D6', wrong: `=${R}/D4`,
        why: 'You used rent / rate, which values a rent paid for ever. The lease ends, so block 2 is a fixed number of monthly payments, which PV values.',
        fix: 'Use PV(second monthly rate, months of the second period, −rent).' },
      { id: 'rates-swapped-block2', step: 'D6', wrong: `=PV(D2,D3,-${R})`,
        why: 'You valued the second period with the FIRST rate. The second, lower rate is used for the later years.',
        fix: 'Use the second monthly rate for block 2.' },
      // block 2 back to today
      { id: 'rates-swapped', step: 'D7', wrong: `=PV(D4,D1,0,-PV(D2,D3,-${R}))`, over: { D5: `=PV(D4,D1,-${R})`, D6: `=PV(D2,D3,-${R})`, D7: `=PV(D4,D1,0,-D6)` },
        why: 'You swapped the two rates: the second rate is used for the first years and the first rate for the later years. The first rate belongs to the first years, both for block 1 and for moving block 2 back through those years.',
        fix: 'Use the first monthly rate for block 1 and for discounting block 2, and the second monthly rate only inside block 2.' },
      { id: 'block2-first-period-count', step: 'D7', wrong: `=PV(D2,D1,0,-PV(D4,D1,-${R}))`, over: { D6: `=PV(D4,D1,-${R})`, D7: '=PV(D2,D1,0,-D6)' },
        why: 'Block 2 uses the number of payments of the FIRST period. Block 2 has its own count: the years of the second period × 12. (Moving it back to today over the first period is right.)',
        fix: 'Use the months of the second period inside the PV of block 2.' },
      { id: 'discount-second-rate', step: 'D7', wrong: `=PV(D4,D1,0,-D6)`,
        why: 'You moved block 2 back to today with the second rate. On the way back it passes through the FIRST period, and in those years money is discounted at the first rate.',
        fix: 'Discount block 2 with the first monthly rate over the months of the first period.' },
      { id: 'all-yearly-rates', step: 'D7', wrong: `=PV(${r1},D1,0,-PV(${r2},D3,-${R}))`, over: { D5: `=PV(${r1},D1,-${R})`, D6: `=PV(${r2},D3,-${R})`, D7: `=PV(${r1},D1,0,-D6)` },
        why: 'You used the yearly rates everywhere as if they were charged every month: in block 1, in block 2 and when moving block 2 back to today. All counts here are months, so every PV needs a monthly rate: the yearly rate / 12.',
        fix: 'Use first yearly rate / 12 for block 1 and for discounting block 2, and second yearly rate / 12 inside block 2.' },
      { id: 'discount-yearly-rate', step: 'D7', wrong: `=PV(${r1},D1,0,-D6)`,
        why: 'You discounted block 2 with the yearly rate for every month. Over a count of months you need the monthly rate: the first yearly rate / 12.',
        fix: 'Use PV(first yearly rate / 12, months of the first period, 0, −block 2).' },
      { id: 'discount-second-count', step: 'D7', wrong: `=PV(D2,D3,0,-D6)`,
        why: 'You discounted block 2 over the months of the SECOND period. Block 2 is valued at the start of the second period, so it must come back over the months of the FIRST period.',
        fix: 'Use the months of the first period when you discount block 2.' },
      { id: 'compounded-forward', step: 'D7', wrong: `=FV(D2,D1,0,-D6)`,
        why: 'You used FV, which moves money into the future. Block 2 is worth that amount at the start of the second period and must be moved BACK to today, which PV (or dividing by (1 + rate)^months) does.',
        fix: 'Use PV(first monthly rate, months of the first period, 0, −block 2).' },
      { id: 'discount-sign', step: 'D7', wrong: `=PV(D2,D1,0,D6)`,
        why: 'The minus sign in front of block 2 is missing, so PV gives a negative number and block 2 is taken away instead of added.',
        fix: 'Write PV(first monthly rate, months of the first period, 0, −block 2).' },
      { id: 'discount-extra-month', step: 'D7', wrong: `=PV(D2,D1,0,-D6)*(1+D2)`,
        why: 'You multiplied the discounted block 2 by (1 + monthly rate), which adds one month of interest. Block 2 is already worth today what PV gives.',
        fix: 'Use the PV result as it is.' },
      // total
      { id: 'block2-not-discounted', step: 'D8', wrong: '=D5+D6',
        why: 'You added block 2 as it is worth at the START of the second period. That money comes years later, so it must first be moved back to today before you add it to block 1.',
        fix: 'Discount block 2 over the first period with the first rate, then add it to block 1.' },
      { id: 'sum-discounted-again', step: 'D8', wrong: '=PV(D2,D1,0,-(D5+D6))',
        why: 'You added both blocks and then discounted the total. Block 1 is already in today\'s money, so it was discounted twice. Only block 2 must be moved back.',
        fix: 'Discount only block 2, then add block 1.' },
      { id: 'discounted-twice', step: 'D8', wrong: '=D5+PV(D2,D1,0,-D7)',
        why: 'Block 2 is discounted twice. After moving it back over the first period once it is already in today\'s money.',
        fix: 'Add block 1 and block 2 after one discounting.' },
      { id: 'extra-rent', step: 'D8', wrong: `=D5+D7+${R}`,
        why: 'You added one more rent on top. The first rent is paid at the end of the first month and is already in block 1; nothing is paid today.',
        fix: 'Add only block 1 and block 2 today.' },
      { id: 'blocks-multiplied', step: 'D8', wrong: '=D5*D6',
        why: 'You multiplied the two blocks. Values of money are added up, not multiplied, and block 2 must first be moved back to today.',
        fix: 'Add block 1 and block 2 after discounting block 2.' },
      { id: 'block2-all-months', step: 'D8', wrong: `=D5+PV(D2,D1,0,-PV(D4,D1+D3,-${R}))`, over: { D6: `=PV(D4,D1+D3,-${R})`, D7: '=PV(D2,D1,0,-D6)', D8: '=D5+D7' },
        why: 'Block 2 counts all the months of the lease. Block 2 holds only the payments of the second period; the first period is already in block 1.',
        fix: 'Use only the months of the second period inside the PV of block 2.' },
      { id: 'second-rate-all', step: 'D8', wrong: `=PV(D4,D1+D3,-${R})`,
        why: 'You used the second rate for the whole lease. The first years must be discounted at the first rate, so split the lease into two blocks.',
        fix: 'Value the first period with the first rate, the second period with the second rate, discount block 2 back with the first rate, and add.' },
      { id: 'first-rate-all', step: 'D8', wrong: `=PV(D2,D1+D3,-${R})`,
        why: 'You used the first rate for the whole lease. After the first years the rate changes, so the later payments must be valued with the second rate.',
        fix: 'Value the first period with the first rate, the second period with the second rate, discount block 2 back with the first rate, and add.' },
      { id: 'average-rate', step: 'D8', wrong: `=PV((${r1}+${r2})/2/12,D1+D3,-${R})`,
        why: 'You averaged the two rates. One average rate does not give the right value, because each rate applies to its own years and discounting is not a straight line.',
        fix: 'Value each period with its own rate in two blocks, discount block 2 back with the first rate, and add.' },
      { id: 'weighted-average-rate', step: 'D8', wrong: `=PV((${r1}*${y1}+${r2}*${y2})/(${y1}+${y2})/12,D1+D3,-${R})`,
        why: 'You used an average of the two rates weighted by the years. Even a weighted average is not right: each rate applies to its own years, and the later payments are discounted first with the second rate and then with the first.',
        fix: 'Value each period with its own rate in two blocks, discount block 2 back with the first rate, and add.' },
      { id: 'yearly-second-rate-all', step: 'D8', wrong: `=PV(${r2},D1+D3,-${R})`,
        why: 'Two slips: you used the second yearly rate as a monthly rate, and for the whole lease. Each month needs the yearly rate / 12, and the first years need the first rate.',
        fix: 'Value the two periods in two blocks with their own monthly rates, discount block 2 back with the first rate, and add.' },
      { id: 'perpetuity-whole', step: 'D8', wrong: `=${R}/D2`,
        why: 'You used rent / rate, which values a rent paid for ever. The lease ends after a fixed number of years, and the rate changes, so you need two PV blocks.',
        fix: 'Value the two periods in two blocks with PV, discount block 2 back with the first rate, and add.' },
      { id: 'no-discounting', step: 'D8', wrong: `=${R}*(D1+D3)`,
        why: 'You added up all the rents without discounting. Money paid later is worth less today, so each payment must be discounted.',
        fix: 'Value the two periods with PV, discount block 2 back with the first rate, and add.' },
    ];
  },
  // <lib ear>
  'ear': function lib(ex, d, ref) {
    const qa = d.at(/Bank A quoted/), ma = d.at(/Bank A compounding/), qb = d.at(/Bank B quoted/), mb = d.at(/Bank B compounding/);
    const isCont = (m) => String(d.raw[m]).toLowerCase() === 'continuous';
    const num = (m) => (isCont(m) ? null : +d.raw[m]);
    const out = [];
    const bank = (cell, name, q, m, oq, om, oname) => {
      const add = (id, wrong, why, fix) => out.push({ id: `${name.toLowerCase()}-${id}`, step: cell, wrong, why, fix });
      const B = `Bank ${name}`, O = `Bank ${oname}`;
      if (isCont(m)) {
        const right = `=EXP(${q})-1`;
        add('quoted-as-ear', `=${q}`,
          `You used ${B}'s quoted rate as if it were the real yearly rate. With continuous compounding, interest is added all the time and earns interest itself, so you really earn a bit more than the quoted rate.`,
          'Turn the quoted rate into the effective rate: e to the power of the quoted rate, minus 1, so EXP(quoted rate)-1.');
        add('no-minus-one', `=EXP(${q})`,
          'EXP(quoted rate) is the growth factor: how many times bigger the money is after one year (it includes the 1 for the money you put in). The rate is only the part above 1.',
          'Subtract 1 at the end: EXP(quoted rate)-1.');
        add('ln-not-exp', `=LN(1+${q})`,
          'You used LN, which goes the other way: it turns a yearly rate into a continuous rate. Here the continuous rate is given and you need the yearly rate, so you need EXP, the opposite of LN.',
          'Use EXP(quoted rate)-1.');
        add('divided-by-12', `=EXP(${q}/12)-1`,
          'You divided the quoted rate by 12, which gives the growth over one month only. With continuous compounding the yearly rate goes into EXP as it is, because you want the growth over a full year.',
          'Do not divide: use EXP(quoted rate)-1.');
        if (num(om)) {
          add('other-count-in-exp', `=EXP(${q}/${om})-1`,
            `You divided ${B}'s rate by ${O}'s number of compoundings per year. ${B} compounds continuously, so its rate is not split into periods: the whole yearly rate goes into EXP. Dividing gives the growth over only part of the year.`,
            'Do not divide the rate: use EXP(quoted rate)-1.');
          add('periodic-formula', `=(1+${q}/${om})^${om}-1`,
            `You used the formula for interest added a fixed number of times a year, with ${O}'s number of times. ${B} adds interest continuously, so its formula is e to the power of the quoted rate, minus 1.`,
            'Use EXP(quoted rate)-1 for the continuously compounded account.');
        }
        add('minus-rate', `=EXP(${q})-${q}`,
          'At the end you subtracted the quoted rate instead of 1. EXP(quoted rate) is the growth factor, and the rate is what is left after taking away the 1 for the money you put in.',
          'Subtract 1, not the rate: EXP(quoted rate)-1.');
        add('negative-exponent', `=EXP(-${q})-1`,
          'You put a minus sign in front of the rate inside EXP. e to a negative power is used for discounting (going back in time), so you get a loss instead of a gain.',
          'Leave out the minus inside EXP: EXP(quoted rate)-1.');
        add('one-minus-exp-neg', `=1-EXP(-${q})`,
          'You worked out 1 − e to the minus rate. That is the discount over one year, not what the money earns. Growing money means e to the plus rate, and then you take away 1.',
          'Use EXP(quoted rate)-1.');
        add('divided-by-100', `=(EXP(${q})-1)/100`,
          'You divided the result by 100. The quoted rate in the sheet is already a percent (a decimal like 0.05), so the result is already a rate; dividing makes it 100 times too small.',
          'Leave out the /100 and format the cell as %.');
        add('times-100', `=(EXP(${q})-1)*100`,
          'You multiplied the result by 100. The cell should hold the rate as a decimal; the % format then shows it as a percent.',
          'Leave out the *100 and format the cell as %.');
        add('other-rate', `=EXP(${oq})-1`,
          `You used ${O}'s quoted rate in the formula for ${B}. Each bank's effective rate must be worked out from its own quoted rate.`,
          `Use ${B}'s quoted rate: EXP(quoted rate of ${B})-1.`);
        add('percent-as-whole', `=EXP(${q}*100)-1`,
          'You typed the rate as a whole number (for example 5 instead of 5%). EXP then grows the money as if the rate were hundreds of percent, so the result is absurdly large.',
          'Use the rate cell itself (it holds the percent), not the number without the % sign.');
        add('rounded-result', `=ROUND(EXP(${q})-1,2)`,
          'You rounded the rate to 2 decimals, which as a percent means to whole percents. That throws away exactly the small differences you need to compare the two banks.',
          'Do not round inside the formula: EXP(quoted rate)-1, and show more decimals with the cell format.');
        return;
      }
      const M = num(m);
      add('quoted-as-ear', `=${q}`,
        `You used ${B}'s quoted rate as if it were the real yearly rate. The bank adds interest several times a year, and later interest is also paid on earlier interest, so you really earn a bit more than the quoted rate.`,
        'Use EFFECT(quoted rate, times per year), or (1 + quoted rate / times per year)^(times per year) - 1.');
      add('continuous-used', `=EXP(${q})-1`,
        `You used the continuous formula (EXP) for ${B}. EXP is only for interest added all the time; ${B} adds interest a fixed number of times a year, so its own number of times must be used.`,
        'Use EFFECT(quoted rate, times per year), or (1 + quoted rate / times per year)^(times per year) - 1.');
      add('exp-of-period-rate', `=EXP(${q}/${m})-1`,
        'You used EXP on the rate for one period. That mixes two methods and gives only about one period of growth. EXP is only for continuous compounding, and the periods must be compounded over the whole year.',
        'Use (1 + quoted rate / times per year)^(times per year) - 1, or EFFECT(quoted rate, times per year).');
      add('root-not-power', `=(1+${q}/${m})^(1/${m})-1`,
        'You took a root (power 1 divided by the number of periods) instead of a power. To go from one period to a full year the growth of one period is multiplied by itself for every period, so the power is the number of periods.',
        'Raise to the power of the number of periods: (1 + quoted rate / times per year)^(times per year) - 1.');
      add('rate-from-ear', `=(1+${q})^(1/${m})-1`,
        'You turned a yearly rate into a rate per period (the root). That goes the wrong way: here the quoted yearly rate must become the effective yearly rate, by compounding the rate per period over all periods of the year.',
        'Use (1 + quoted rate / times per year)^(times per year) - 1, or EFFECT(quoted rate, times per year).');
      if (M === 2) add('rule-of-thumb', `=${q}+${q}/${m}`,
        'You added one period\'s interest once more to the quoted rate. The extra from compounding is only the interest earned on interest, which is much smaller. Work it out with the compound formula, not with a shortcut.',
        'Use (1 + quoted rate / times per year)^(times per year) - 1, or EFFECT(quoted rate, times per year).');
      add('no-minus-one', `=(1+${q}/${m})^${m}`,
        'This is the growth factor: how many times bigger the money is after one year (it includes the 1 for the money you put in). The rate is only the part above 1.',
        'Subtract 1 at the end: (1 + quoted rate / times per year)^(times per year) - 1.');
      add('minus-rate', `=(1+${q}/${m})^${m}-${q}`,
        'At the end you subtracted the quoted rate instead of 1. The growth factor includes 1 for the money you put in, and the rate is what is left when you take that 1 away.',
        'Subtract 1, not the rate: (1 + quoted rate / times per year)^(times per year) - 1.');
      add('minus-in-base', `=(1-${q}/${m})^${m}-1`,
        'You wrote 1 minus the rate per period inside the bracket. That takes interest away each period instead of adding it, so you get a loss.',
        'Use a plus inside the bracket: (1 + quoted rate / times per year)^(times per year) - 1.');
      add('other-rate', `=(1+${oq}/${m})^${m}-1`,
        `You used ${O}'s quoted rate in the formula for ${B}. Each bank's effective rate must be worked out from its own quoted rate.`,
        `Use ${B}'s quoted rate: (1 + quoted rate of ${B} / times per year)^(times per year) - 1.`);
      {
        add('rate-as-exponent', `=(1+${q}/${m})^${oq}-1`,
          'In the power you used a rate instead of the number of compoundings per year. The power must count how many times interest is added in a year.',
          'Use the number of times per year as the power: (1 + quoted rate / times per year)^(times per year) - 1.');
      }
      add('not-divided', `=(1+${q})^${m}-1`,
        'You did not divide the yearly rate by the number of periods. Each period the bank pays only its part of the yearly rate (the quoted rate divided by the number of times per year), so the full rate is added far too often.',
        'Divide the quoted rate by the times per year inside the bracket: (1 + quoted rate / times per year)^(times per year) - 1.');
      if (M <= 12) add('power-one-short', `=(1+${q}/${m})^(${m}-1)-1`,
        M === 2 ? 'You compounded only one half-year: the power is one period short (or missing), so the second half-year\'s growth, with interest on the first half-year\'s interest, is left out. A year has two half-years, so the half-year growth is squared.'
          : 'Your power is one period short, so the growth of the last period of the year is missing. There are exactly as many periods in the year as the number of times interest is added.',
        'Use the number of times per year itself as the power.');
      if (M <= 12) add('precedence', `=(1+${q}/${m}^${m})^${m}-1`,
        'The brackets are missing around the rate per period: Excel does the power before the division, so you divided the rate by (times per year) to the power (times per year) instead of by the times per year.',
        'Write (1+quoted rate/times per year)^(times per year)-1 with the power outside the bracket, or use EFFECT.');
      if (M <= 12) add('multiplied-not-divided', `=(1+${q}*${m})^${m}-1`,
        'You multiplied the quoted rate by the number of periods. The rate per period is the yearly rate DIVIDED by the number of times per year, because each period is only a part of the year.',
        'Divide: (1 + quoted rate / times per year)^(times per year) - 1.');
      if (M !== 2) add('one-period-only', `=(1+${q}/${m})-1`,
        'This is only the interest for one period. The year has several periods, and the growth of each period must be multiplied in (the power).',
        'Raise to the power of the number of periods: (1 + quoted rate / times per year)^(times per year) - 1.');
      add('plus-quoted', `=(1+${q}/${m})^${m}-1+${q}`,
        'You added the quoted rate on top of the effective rate. The effective rate already contains all the interest of the year, so the interest is now counted twice.',
        'Stop after (1 + quoted rate / times per year)^(times per year) - 1.');
      add('times-periods', `=((1+${q}/${m})^${m}-1)*${m}`,
        'You multiplied the effective yearly rate by the number of periods. The power already covers the whole year, so this counts the year several times.',
        'Leave out the last multiplication: (1 + quoted rate / times per year)^(times per year) - 1.');
      if (num(om) && num(om) !== M) add('other-count', `=(1+${q}/${om})^${om}-1`,
        `You used ${O}'s number of compoundings per year for ${B}. Each bank adds interest as often as it says, so use ${B}'s own number of times per year.`,
        `Use ${B}'s times per year: (1 + quoted rate / times per year)^(times per year) - 1.`);
      for (const [k, w] of [[4, 'quarterly'], [12, 'monthly']]) {
        if (k !== M && num(om) !== k && M <= 12) add(`${w}-by-mistake`, `=(1+${q}/${k})^${k}-1`,
          `You compounded ${w} (${k} times a year), but ${B} adds interest a different number of times a year. The number of periods must be the one in the sheet.`,
          `Use ${B}'s compounding per year from the sheet in both places of the formula.`);
      }
      if (M === 2) add('quarterly-count', `=(1+${q}/${m})^(2*${m})-1`,
        'You raised the half-year growth to the power 4, as if there were four half-years in a year. There are only two.',
        'Use the number of times per year as the power.');
      add('percent-as-whole', `=(1+${q}*100/${m})^${m}-1`,
        'You typed the rate as a whole number (for example 5 instead of 5%). The rate per period then becomes hundreds of percent, so the result is absurdly large.',
        'Use the rate cell itself (it holds the percent), not the number without the % sign.');
      add('divided-by-100', `=((1+${q}/${m})^${m}-1)/100`,
        'You divided the result by 100. The quoted rate in the sheet is already a percent (a decimal), so the result is already a rate; dividing makes it 100 times too small.',
        'Leave out the /100 and format the cell as %.');
      add('times-100', `=((1+${q}/${m})^${m}-1)*100`,
        'You multiplied the result by 100. The cell should hold the rate as a decimal; the % format then shows it as a percent.',
        'Leave out the *100 and format the cell as %.');
      const qn = parseFloat(String(d.raw[q])) / 100;
      if (Math.abs(Math.round(qn * 100) / 100 - qn) > 1e-9) add('rounded-rate', `=(1+ROUND(${q},2)/${m})^${m}-1`,
        'You rounded the quoted rate to a whole percent before using it. The banks differ only by small amounts, so rounding the rate can change which bank looks better.',
        'Use the quoted rate cell exactly as it is in the sheet.');
      add('rounded-result', `=ROUND((1+${q}/${m})^${m}-1,2)`,
        'You rounded the rate to 2 decimals, which as a percent means to whole percents. That throws away exactly the small differences you need to compare the two banks.',
        'Do not round inside the formula, and show more decimals with the cell format.');
    };
    bank('D1', 'A', qa, ma, qb, mb, 'B');
    bank('D2', 'B', qb, mb, qa, ma, 'A');
    const right = (c) => ref.cells[c];
    // keep only entries whose wrong formula differs from the model formula as text
    return out.filter((e) => e.wrong.replace(/\s/g, '') !== String(right(e.step)).replace(/\s/g, ''));
  },
  // </lib ear>
  // <lib missing-cf>
  'missing-cf': function lib(ex, d, ref) {
    const r = d.at(/Discount rate/), pv0 = d.at(/Value today/);
    const addr = [1, 2, 3, 4].map((y) => d.at(new RegExp('^Payment year ' + y + '$'), 'B'));
    const k = [1, 2, 3, 4].find((y) => !d.raw[addr[y - 1]]);
    const known = [1, 2, 3, 4].filter((y) => y !== k);
    const a = (y) => addr[y - 1];
    const npv = (slots) => `NPV(${r}, ${slots.join(', ')})`;
    const slots = [1, 2, 3, 4].map((y) => (y === k ? '0' : a(y)));
    const sum = known.map(a).join('+');
    const L = [];
    const add = (id, step, wrong, why, fix) => L.push({ id, step, wrong, why, fix });
    // D1: PV of the known payments
    if (k < 4) add('no-placeholder', 'D1', `=${npv(known.map(a))}`,
      'The payments after the missing year moved one year forward. NPV counts years only by the position in the list, so without a 0 for the missing year (or with the exponent of a later payment one year too small) a later payment is discounted one year too few.',
      'Put a 0 in the place of the missing year: NPV(rate, year 1, year 2, year 3, year 4) with 0 for the unknown one.');
    if (k !== 3 && k < 4) add('last-exponent-short', 'D1', `=${known.map((y) => `${a(y)}/(1+${r})^${y === 4 ? 3 : y}`).join('+')}`,
      'You discounted the last payment one year too few. A payment in year 4 must be divided by (1 + rate) to the power 4.',
      'Use the payment\'s own year as the power for every payment.');
    if (k > 2) add('swapped-years', 'D1', `=${npv(slots.map((s, i) => (i === 0 ? a(2) : i === 1 ? a(1) : s)))}`,
      'You put the year-1 and year-2 payments in each other\'s place in NPV. NPV discounts the first value in the list one year, the second value two years and so on, so the order must follow the years.',
      'List the payments in the order of their years, with 0 for the missing year.');
    if (k > 1) add('shifted-into-gap', 'D1', `=${npv(slots.map((s, i) => (i === k - 1 ? a(k - 1) : i === k - 2 ? '0' : s)))}`,
      'You put the payment of the year before the missing one into the missing year\'s place and left its own year empty. That payment is now discounted one year too much.',
      'Keep every known payment in its own year and put the 0 exactly in the missing year.');
    if (known.includes(1)) add('first-not-discounted', 'D1', `=${a(1)}+${npv(slots.map((s, i) => (i === 0 ? '0' : s)))}`,
      'You added the year-1 payment without discounting it, as if it were paid today. It is paid in one year, so it must be divided by (1 + rate) like the others.',
      'Put the year-1 payment inside NPV as the first value.');
    add('npv-times-1r', 'D1', `=${npv(slots)}*(1+${r})`,
      'You multiplied the NPV by (1 + rate), as if the payments came at the start of each year. Here each payment comes at the end of its year, and NPV already discounts them correctly.',
      'Use NPV as it is, without multiplying by (1 + rate).');
    add('undiscounted-known', 'D1', `=${sum}`,
      'You added the known payments without discounting them. They come in later years, so in today\'s money each is worth less: divide each by (1 + rate) to the power of its year.',
      'Use NPV(rate, ...) with the four years in order and 0 for the missing year.');
    add('compounded-forward', 'D1', `=${known.map((y) => (y === 4 ? a(y) : `${a(y)}*(1+${r})^${4 - y}`)).join('+')}`,
      'You moved the known payments forward to year 4 (compounding) instead of back to today (discounting). The contract value is a value today, so you must compare it with the payments\' value today.',
      'Discount each payment back to today: NPV(rate, ...) with 0 for the missing year.');
    if (k > 1 && k < 4) add('compounded-to-gap-year', 'D1', `=${known.map((y) => (y >= k ? a(y) : `${a(y)}*(1+${r})${k - y === 1 ? '' : '^' + (k - y)}`)).join('+')}`,
      'You moved the earlier payments forward to the missing year (and left the later ones as they were), but then subtracted that from the value TODAY. You can only subtract amounts that are at the same point in time.',
      'First take everything to today: NPV of the known payments, subtract it from the value today, and only at the end move the rest to the missing year.');
    add('simple-discount', 'D1', `=${known.map((y) => `${a(y)}/(1+${y === 1 ? '' : y + '*'}${r})`).join('+')}`,
      'You discounted with simple interest: (1 + rate × years). Money that waits several years is discounted with compound interest, (1 + rate) to the power of the years.',
      'Use NPV, or divide each payment by (1 + rate)^year.');
    add('equal-payments-annuity', 'D1', `=PV(${r}, 4, -(${sum})/3)`,
      'You treated the deal as four equal payments of the average known payment (an annuity). The payments are not equal and one of them is the unknown you are looking for, so only the three known payments can be valued.',
      'Discount only the known payments, each in its own year, with 0 for the missing year.');
    if (known.includes(4)) add('last-counted-twice', 'D1', `=${npv(slots)}+${a(4)}/(1+${r})^4`,
      'You counted the year-4 payment twice: it is already inside NPV, and you added its discounted value once more.',
      'Use only NPV of the four years (0 for the missing one), without anything added.');
    add('rate-as-whole', 'D1', `=NPV(${r}*100, ${slots.join(', ')})`,
      'You typed the rate as a whole number (for example 6 instead of 6%). NPV then discounts at hundreds of percent, so the known payments are worth almost nothing.',
      'Use the rate cell itself, which holds the percent.');
    // two mistakes that often come together: a wrong PV of the known payments, and no growth to the missing year
    L.push({ id: 'simple-throughout', step: 'D3', wrong: `=D2*(1+${k}*${r})`, over: { D1: L.find((e) => e.id === 'simple-discount').wrong, D3: `=D2*(1+${k}*${r})` },
      why: 'You used simple interest in both directions: (1 + rate × years) to discount the known payments and again to grow the missing amount. Over several years interest is also earned on interest, so compound interest, (1 + rate)^years, is needed both times.',
      fix: 'Use NPV for the known payments and (1 + rate)^year of the missing payment to grow the rest.' });
    // D2: missing value today
    add('reversed-subtraction', 'D2', `=D1-${pv0}`,
      'You subtracted the wrong way round: known PV minus the value today. The missing payment is what is LEFT of the value today after the known payments, so it is value today minus known PV; otherwise it comes out negative.',
      'Use value today minus the PV of the known payments.');
    add('value-discounted-once', 'D2', `=${pv0}/(1+${r})-D1`,
      'You discounted the value today one more year. The value today given in the question is already in today\'s money, so it must not be discounted again.',
      'Use the value today as it is: value today minus the PV of the known payments.');
    add('value-discounted-4', 'D2', `=${pv0}/(1+${r})^4-D1`,
      'You discounted the value today back 4 years. It is already a value today (at time 0), so it must not be discounted at all.',
      'Use value today minus the PV of the known payments.');
    add('difference-discounted', 'D2', `=(${pv0}-D1)/(1+${r})`,
      'You divided the difference by (1 + rate). The difference is already a value today; the only move still needed is forward to the missing year.',
      'Leave the difference as it is, and then grow it to the missing year.');
    const f = known[0];
    add('first-subtracted-again', 'D2', `=${pv0}-D1-${a(f)}`,
      'You subtracted a known payment a second time. The PV of the known payments already contains it.',
      'Use value today minus the PV of the known payments, nothing more.');
    add('undiscounted-gap', 'D2', `=${pv0}-(${sum})`,
      'You subtracted the known payments from the value today without discounting them. The value today is in today\'s money, but the payments come later, so they must first be discounted to today.',
      'Subtract the NPV of the known payments (with 0 for the missing year), not their plain sum.');
    // D3: the missing payment
    add('not-moved-forward', 'D3', '=D2',
      `This is the missing payment's value TODAY. The payment itself comes in year ${k}, and money paid later must be bigger to be worth the same, so it must be grown ${k} year(s) with the rate.`,
      `Multiply by (1 + rate)^${k}.`);
    add('whole-value-grown', 'D3', `=${pv0}*(1+${r})^${k}`,
      'You grew the whole contract value, as if there were no other payments. First take away the value today of the known payments; only the rest belongs to the missing payment.',
      'Value today minus NPV of the known payments, then times (1 + rate)^year of the missing payment.');
    add('moved-back', 'D3', `=D2/(1+${r})^${k}`,
      'You divided by (1 + rate)^years, which moves money back in time. The missing value is already a value today; to get the payment in its year you move it forward, so multiply.',
      `Multiply by (1 + rate)^${k} instead of dividing.`);
    add('one-year-too-many', 'D3', `=D2*(1+${r})^${k + 1}`,
      `You grew the amount one year too many. The payment is in year ${k}, so it grows exactly ${k} year(s) from today.`,
      'Use the year of the missing payment as the power.');
    if (k + 1 !== 4 && k !== 4) add('grown-to-end', 'D3', `=D2*(1+${r})^4`,
      'You grew the amount to the end of the contract (year 4). The missing payment is paid in its own year, so grow it only that many years.',
      'Use the year of the missing payment as the power.');
    if (k > 1) add('one-year-too-few', 'D3', `=D2*(1+${r})^${k - 1}`,
      `You grew the amount one year too few. The payment is in year ${k}, so it grows exactly ${k} years from today.`,
      'Use the year of the missing payment as the power.');
    add('power-on-rate', 'D3', `=D2*(1+${r}^${k})`,
      'The power is on the rate only, not on (1 + rate). Excel does the power before the plus, so you need brackets: (1 + rate)^years.',
      'Write the growth as (1 + rate)^years, with the bracket closed before the ^.');
    add('simple-growth', 'D3', `=D2*(1+${k}*${r})`,
      'You grew the amount with simple interest (1 + rate × years). Over several years interest is also earned on interest, so use (1 + rate)^years.',
      'Multiply by (1 + rate)^year of the missing payment.');
    add('known-pv-grown', 'D3', `=D1*(1+${r})^${k}`,
      'You grew the PV of the KNOWN payments. That is not the missing payment: first take it away from the value today; the rest is what the missing payment must be worth today.',
      'Grow (value today − PV of the known payments), not the PV of the known payments.');
    add('average-known', 'D3', `=AVERAGE(${known.map(a).join(', ')})`,
      'You assumed the missing payment is the average of the others. Nothing in the deal says that; the payment must be the amount that makes the payments worth exactly the stated value today.',
      'Find the missing value today (value today − PV of the known payments) and grow it to its year.');
    add('gap-not-moved', 'D3', `=${pv0}-(${sum})`,
      'You took the plain difference between the value today and the known payments. Two steps are missing: the known payments must be discounted to today first, and the rest must then be grown to the year of the missing payment.',
      'Value today − NPV of the known payments, then times (1 + rate)^year of the missing payment.');
    return L;
  },
  // </lib missing-cf>
  // <lib savings>
  'savings': function lib(ex, d, ref) {
    const C = d.at(/Yearly deposit/), r = d.at(/Return on the account/), n = d.at(/Number of years/);
    const due = ref.cells.D3 !== undefined;
    const fvc = due ? 'D2' : 'D1', pvc = due ? 'D3' : 'D2';
    const L = [];
    const add = (id, step, wrong, why, fix) => L.push({ id, step, wrong, why, fix });
    // D1: the normal (end-of-year) future value
    add('one-year-too-many', 'D1', `=FV(${r},${n}+1,-${C})`,
      'You used one year more than there are deposits. FV counts the number of deposits; there is one deposit per year, so the number of periods is exactly the number of years.',
      'Use the number of years as it is in FV.' + (due ? ' The extra year for deposits at the start comes in the next step, by times (1 + return).' : ''));
    add('one-year-too-few', 'D1', `=FV(${r},${n}-1,-${C})`,
      'You used one year less than there are deposits, so the last deposit (and a year of interest) is missing. There is one deposit for every year.',
      'Use the number of years as it is in FV.');
    add('simple-interest', 'D1', `=${C}*(1+${r}*${n})`,
      'You grew only one deposit, and with simple interest (1 + return × years). There is a new deposit every year, and each one earns compound interest, so you need the annuity formula or FV.',
      'Use FV(return, years, -deposit).');
    add('no-interest', 'D1', `=${C}*${n}`,
      'This is only the total of the deposits, without any interest. The money in the account earns a return every year, and the return also earns a return.',
      'Use FV(return, years, -deposit), which adds all the interest.');
    add('lump-sum', 'D1', `=FV(${r},${n},0,-${C})`,
      'You put the deposit in the fourth place of FV, which is for one amount put in today. The deposit is paid every year, so it belongs in the third place (the payment per period).',
      'Use FV(return, years, -deposit), with the deposit as the payment.');
    add('formula-no-minus-one', 'D1', `=${C}*(1+${r})^${n}/${r}`,
      'The minus 1 is missing in the annuity formula. The future value of a yearly deposit is deposit × ((1 + return)^years − 1) / return.',
      'Write deposit*((1+return)^years-1)/return, or use FV.');
    add('formula-not-divided', 'D1', `=${C}*((1+${r})^${n}-1)`,
      'You forgot to divide by the return in the annuity formula. Without that division the result is many times too big.',
      'Write deposit*((1+return)^years-1)/return, or use FV.');
    add('formula-power-short', 'D1', `=${C}*((1+${r})^(${n}-1)-1)/${r}`,
      'The power in the annuity formula is one year short. It must be the number of years (one power for each deposit period).',
      'Write deposit*((1+return)^years-1)/return, or use FV.');
    add('positive-deposit', 'D1', `=FV(${r},${n},${C})`,
      'In FV, money you pay in must have a minus sign; otherwise Excel shows the future value as a negative number. The deposit leaves your pocket, so it is negative.',
      'Write the deposit with a minus: FV(return, years, -deposit).');
    add('swapped-arguments', 'D1', `=FV(${n},${r},-${C})`,
      'You swapped the return and the number of years in FV. FV wants the rate first, then the number of periods.',
      'Use FV(return, years, -deposit) in this order.');
    add('rate-as-whole', 'D1', `=FV(${r}*100,${n},-${C})`,
      'You typed the return as a whole number (for example 8 instead of 8%). FV then grows the money at hundreds of percent a year.',
      'Use the return cell itself, which holds the percent.');
    if (!due) {
      add('treated-as-start', 'D1', `=FV(${r},${n},-${C},0,1)`,
        'You treated the deposits as if they went in at the start of each year (type 1 in FV, or times one more (1 + return)). Here each deposit goes in at the end of the year, so the last one earns no interest.',
        'Leave out the type 1: FV(return, years, -deposit).');
    }
    if (due) {
      // D2: the start-of-year future value
      add('no-start-step', 'D2', '=D1',
        'You used the normal future value, which assumes the deposits go in at the END of each year. Here each deposit goes in at the start, so every deposit earns one more year of interest.',
        'Multiply the normal future value by (1 + return), or use FV with type 1.');
      add('grown-twice', 'D2', `=D1*(1+${r})^2`,
        'You added the extra year for start-of-year deposits twice. This happens when you multiply by (1 + return) twice, or when FV already has type 1 and you multiply by (1 + return) once more. Each deposit earns only ONE extra year.',
        'Use either FV with type 1 or the normal FV times (1 + return), not both.');
      // a wrong end-of-year value that is then also used without the start-of-year step
      for (const [id, txt] of [['simple-interest', 'grew only one deposit with simple interest (1 + return × years), instead of all yearly deposits with compound interest'], ['no-interest', 'took only the total of the deposits, without any interest']]) {
        const w = L.find((e) => e.id === id).wrong;
        L.push({ id: `${id}-no-start-step`, step: 'D2', wrong: '=D1', over: { D1: w, D2: '=D1' },
          why: `Two slips: you ${txt}, and you left out the extra year for deposits at the start of each year (each deposit earns one more year of interest).`,
          fix: 'Use FV(return, years, -deposit), then multiply by (1 + return).' });
      }
      add('divided-not-multiplied', 'D2', `=D1/(1+${r})`,
        'You divided by (1 + return). Deposits at the start of the year earn MORE, one extra year of interest, so you must multiply.',
        'Multiply the normal future value by (1 + return).');
      add('plus-return', 'D2', `=D1+${r}`,
        'You added the return as a number. The extra year of interest is a percentage of the whole amount, so you multiply by (1 + return).',
        'Multiply the normal future value by (1 + return).');
    }
    // the present value
    add('not-discounted', pvc, `=${fvc}`,
      'This is still the amount at the end, not its value today. Money in the future is worth less today, so the end amount must be moved back with the return. (Writing amount/1+return^years without brackets gives almost the same number, because Excel then divides only by 1.)',
      'Divide the end amount by (1 + return)^years.');
    if (due) {
      add('end-of-year-pv', pvc, `=PV(${r},${n},-${C})`,
        'You found the value today of deposits at the END of each year: PV of a normal annuity, or the normal future value (without the extra year) moved back. Moving the start-of-year amount back one year too many gives the same number. Here the deposits go in at the start of the year, so each one is worth one year more.',
        'Move the start-of-year future value back exactly the number of years, or use PV with type 1.');
      add('extra-year-after', pvc, `=${fvc}/(1+${r})^(${n}-1)`,
        'Your value today has one year of interest too many. Either you moved the amount back one year too few, or you added one more year after the start-of-year adjustment was already done (for example PV with type 1 and then times (1 + return)).',
        'Use the start-of-year future value divided by (1 + return)^years, and nothing more.');
    } else {
      add('discount-years-plus-one', pvc, `=${fvc}/(1+${r})^(${n}+1)`,
        'You moved the money back one year too many. The end amount is exactly the number of years from today.',
        'Divide by (1 + return)^years.');
      add('treated-as-start-pv', pvc, `=${fvc}/(1+${r})^(${n}-1)`,
        'Your value today has one year of interest too many. Either you moved the amount back one year too few, or you valued the deposits as if they went in at the start of each year (PV with type 1). Here the first deposit is a year from now.',
        'Divide the future value by (1 + return)^years, or use PV(return, years, -deposit) without type 1.');
    }
    add('divided-by-years', pvc, `=${fvc}/${n}`,
      'You divided by the number of years. Moving money back in time is done with the return: divide by (1 + return) for every year.',
      'Divide by (1 + return)^years.');
    add('simple-discount', pvc, `=${fvc}/(1+${r}*${n})`,
      'You discounted with simple interest (1 + return × years). Over many years the return compounds, so you need (1 + return)^years.',
      'Divide by (1 + return)^years.');
    add('one-deposit-only', pvc, `=${C}/(1+${r})^${n}`,
      'You moved back only one deposit, not the whole amount in the account. The present value of all deposits is the end amount moved back.',
      'Divide the end amount (all deposits with interest) by (1 + return)^years.');
    add('multiplied-not-divided', pvc, `=${fvc}*(1+${r})^${n}`,
      'You multiplied by (1 + return)^years, which moves money further into the future. To get today\'s value you divide.',
      'Divide by (1 + return)^years.');
    add('missing-brackets', pvc, `=${fvc}/1+${r}^${n}`,
      'The brackets are missing: Excel does the power and the division before the plus, so it divides only by 1. The whole (1 + return) must be raised to the power and then divided by.',
      `Write ${fvc}/(1+return)^years, with brackets around 1+return.`);
    return L;
  },
  // </lib savings>
  'retirement': function lib(ex, d, ref) {
    const W = d.at(/Yearly amount/), N = d.at(/Years in retirement/), r = d.at(/Return on/), age = d.at(/Age today/), ret = d.at(/Retirement age/);
    const L = [];
    const add = (id, step, wrong, why, fix) => L.push({ id, step, wrong, why, fix });
    // D1: amount needed at retirement
    add('sum-no-interest', 'D1', `=${W}*${N}`,
      'You added up all the yearly withdrawals. But the money still in the account keeps earning a return while it is being used, so less is needed at retirement. That is what a present value counts.',
      'Use the present value of the yearly amount: PV(return, years in retirement, -yearly amount).');
    add('perpetuity', 'D1', `=${W}/${r}`,
      'Yearly amount divided by the return is the perpetuity formula: money that is paid out forever. Here the withdrawals stop after a fixed number of years, so it gives too much.',
      'Use PV(return, years in retirement, -yearly amount), which counts only the retirement years.');
    add('withdraw-at-start', 'D1', `=PV(${r},${N},-${W},0,1)`,
      'The 1 at the end of PV means each payment comes at the start of the year. The first withdrawal comes one year after retiring, so the payments come at the end of each year.',
      'Leave out the last argument (or use 0): PV(return, years in retirement, -yearly amount).');
    add('discount-extra-year', 'D1', `=PV(${r},${N},-${W})/(1+${r})`,
      'PV already gives the value one year before the first withdrawal, which is exactly the retirement day. Dividing by (1 + return) once more moves it one year too far back.',
      'Use PV(return, years in retirement, -yearly amount) as it is.');
    add('grow-extra-year', 'D1', `=PV(${r},${N},-${W})*(1+${r})`,
      'You multiplied the present value by (1 + return), which moves it one year later than the retirement day. PV already gives the value at retirement, because the first withdrawal comes one year later.',
      'Use PV(return, years in retirement, -yearly amount) without the extra factor.');
    add('retire-age-as-years', 'D1', `=PV(${r},${ret},-${W})`,
      'You put the retirement age in the place of the number of withdrawal years. The number of periods is how many yearly amounts are taken out: the years in retirement.',
      'Use the years in retirement as nper: PV(return, years in retirement, -yearly amount).');
    add('one-year-too-many', 'D1', `=PV(${r},${N}+1,-${W})`,
      'You counted one withdrawal year too many. There is exactly one withdrawal for each year in retirement.',
      'Use the years in retirement as it is in PV.');
    add('goal-is-one-payment', 'D1', `=${W}`,
      'You used one yearly amount as the goal for the account. The account must pay out the yearly amount for every year in retirement, so the goal is the present value of all of them.',
      'Work out the goal with PV(return, years in retirement, -yearly amount).');
    add('formula-not-divided', 'D1', `=${W}*(1-1/(1+${r})^${N})`,
      'In the annuity formula you forgot to divide by the return. The present value is amount × (1 − 1/(1 + return)^years) / return.',
      'Divide by the return at the end, or use PV(return, years in retirement, -yearly amount).');
    add('pv-sign', 'D1', `=PV(${r},${N},${W})`,
      'Without the minus in front of the yearly amount, Excel gives the present value as a negative number. PV shows the opposite sign of the payment.',
      'Write the yearly amount with a minus: PV(return, years in retirement, -yearly amount).');
    add('rate-whole-number', 'D1', `=PV(${r}*100,${N},-${W})`,
      'The return was typed as a whole number (like 7 instead of 7%). Excel then uses a return of several hundred percent, so the amount needed becomes tiny.',
      'Use the rate as a percent (or refer to the return cell).');
    add('fv-not-pv', 'D1', `=FV(${r},${N},-${W})`,
      'FV moves the withdrawals forward to the end of retirement. You need their value at the START of retirement, which means discounting them back: a present value.',
      'Use PV instead of FV: PV(return, years in retirement, -yearly amount).');
    add('pv-args-swapped', 'D1', `=PV(${N},${r},-${W})`,
      'You swapped the first two parts of PV. PV wants the rate first, then the number of periods.',
      'Write PV(return, years in retirement, -yearly amount).');
    // D2: number of deposits
    add('deposits-one-too-few', 'D2', `=${ret}-${age}-1`,
      'You subtracted one year too many. Deposits run from next birthday up to and including the retirement age, so their number is just retirement age minus age today.',
      'Use retirement age minus age today.');
    add('deposits-one-too-many', 'D2', `=${ret}-${age}+1`,
      'You added one year. No deposit is made at today\'s age: the first one comes at the end of this year, so the number is retirement age minus age today.',
      'Use retirement age minus age today, without the +1.');
    add('no-age-subtracted', 'D2', `=${ret}`,
      'You used the retirement age as the number of deposits. Deposits only start now, so you must subtract the age today.',
      'Use retirement age minus age today.');
    // D3: annual deposit
    add('goal-as-pv', 'D3', `=PMT(${r},D2,-D1)`,
      'You put the amount needed in the third place of PMT, which is for money you have TODAY (like a loan). The amount needed is a goal you must reach at retirement, so it belongs in the fourth place, the future value.',
      'Write PMT(return, number of deposits, 0, -amount needed).');
    add('divide-no-interest', 'D3', `=D1/D2`,
      'You split the goal evenly over the deposit years. That ignores the interest the deposits earn, so the deposit is too high.',
      'Use PMT(return, number of deposits, 0, -amount needed), which counts the interest on the deposits.');
    add('sinking-no-r', 'D3', `=D1/((1+${r})^D2-1)`,
      'In the deposit formula goal × return / ((1 + return)^n − 1) you left out the return on top. Without it the deposit is far too small.',
      'Multiply by the return: goal*return/((1+return)^n-1), or use PMT.');
    add('sinking-no-minus-one', 'D3', `=D1*${r}/(1+${r})^D2`,
      'The minus 1 in the bracket of the deposit formula is missing. The formula is goal × return / ((1 + return)^n − 1).',
      'Write goal*return/((1+return)^n-1), or use PMT(return, number of deposits, 0, -amount needed).');
    add('deposit-at-start', 'D3', `=PMT(${r},D2,0,-D1,1)`,
      'The 1 at the end of PMT means the deposits come at the start of each year. Here they are paid at the end of every year.',
      'Leave out the last argument: PMT(return, number of deposits, 0, -amount needed).');
    add('monthly-rate', 'D3', `=PMT(${r}/12,D2,0,-D1)`,
      'You divided the return by 12, as if it were monthly, but the deposits are yearly and counted in years. The rate and the number of periods must match.',
      'Use the yearly return with the number of yearly deposits.');
    add('discount-goal-first', 'D3', `=PMT(${r},D2,0,-D1/(1+${r})^D2)`,
      'You discounted the goal back to today and then saved toward that smaller amount. The goal must be reached at retirement, so it goes into PMT as it is, as the future value.',
      'Use PMT(return, number of deposits, 0, -amount needed), without discounting the goal.');
    add('deposit-extra-interest', 'D3', `=PMT(${r},D2,0,-D1)*(1+${r})`,
      'You multiplied the deposit by (1 + return) once more. PMT already gives the yearly deposit; there is nothing to grow.',
      'Use PMT(return, number of deposits, 0, -amount needed) as it is.');
    add('goal-discounted-not-saved', 'D3', `=D1/(1+${r})^D2`,
      'This is the value of the goal today, one single amount. The question asks for a deposit paid every year, which is a PMT.',
      'Use PMT(return, number of deposits, 0, -amount needed).');
    add('retire-years-as-deposits', 'D3', `=PMT(${r},${N},0,-D1)`,
      'You used the years in retirement as the number of deposits. Deposits are paid from now until retirement, so use the number of deposit years.',
      'Use the number of deposits (retirement age minus age today) in PMT.');
    return L;
  },
  'balloon': function lib(ex, d, ref) {
    const loan = d.at(/^Loan/), rate = d.at(/Interest per month/), months = d.at(/Months in the payment schedule/), years = d.at(/Agreement ends after/);
    const L = [];
    const add = (id, step, wrong, why, fix) => L.push({ id, step, wrong, why, fix });
    // D1: monthly payment
    add('straight-line', 'D1', `=${loan}/${months}`,
      'You split the loan evenly over the months without any interest. The bank charges interest every month, so the instalment of an annuity loan is higher.',
      'Use PMT(monthly rate, months in the schedule, -loan).');
    add('simple-interest-pmt', 'D1', `=(${loan}+${loan}*${rate}*${months})/${months}`,
      'You added simple interest on the full loan for all months. But the debt gets smaller with every payment, so interest is only paid on what is still owed. PMT handles that.',
      'Use PMT(monthly rate, months in the schedule, -loan).');
    add('rate-times-12', 'D1', `=PMT(${rate}*12,${months},-${loan})`,
      'The rate is already per month and the payments are monthly. Multiplying it by 12 makes it a yearly rate that does not fit monthly periods.',
      'Use the monthly rate as it is in PMT.');
    add('term-not-schedule', 'D1', `=PMT(${rate},${years}*12,-${loan})`,
      'You used the months of the agreement for the instalment. The bank sets the instalment as if the loan ran over the full payment schedule; the agreement length only decides when the rest is paid off.',
      'Use the months in the payment schedule in PMT: PMT(monthly rate, months in the schedule, -loan).');
    add('yearly-payment', 'D1', `=PMT(${rate},${months},-${loan})*12`,
      'You multiplied the payment by 12. With a monthly rate and monthly periods, PMT already gives the monthly instalment.',
      'Use PMT(monthly rate, months in the schedule, -loan) without times 12.');
    add('pmt-at-start', 'D1', `=PMT(${rate},${months},-${loan},0,1)`,
      'The 1 at the end of PMT means each payment comes at the start of the month. Loan instalments are paid at the end of each month.',
      'Leave out the last argument: PMT(monthly rate, months in the schedule, -loan).');
    add('extra-interest-pmt', 'D1', `=PMT(${rate},${months},-${loan})+${loan}*${rate}`,
      'You added one month of interest on the loan to the payment. PMT already includes all the interest.',
      'Use PMT(monthly rate, months in the schedule, -loan) on its own.');
    add('pmt-sign', 'D1', `=PMT(${rate},${months},${loan})`,
      'Without the minus in front of the loan, PMT shows the instalment as a negative number.',
      'Write the loan with a minus: PMT(monthly rate, months in the schedule, -loan).');
    // D2, D3: counting months
    add('years-not-months', 'D2', `=${years}`,
      'You took the number of years as the number of payments made. Payments are monthly, so multiply the years by 12.',
      'Use years of the agreement × 12.');
    add('months-added', 'D3', `=${months}+D2`,
      'You added the payments already made to the schedule. The payments left are the schedule minus the payments made.',
      'Use months in the schedule − payments made.');
    // D4: balloon
    add('loan-minus-paid', 'D4', `=${loan}-D1*D2`,
      'You took the loan and subtracted all payments made. But each payment is partly interest, so the debt falls by much less than the payment. The amount still owed is the present value of the payments left.',
      'Use PV(monthly rate, payments left, -monthly payment).');
    add('remaining-no-discount', 'D4', `=D1*D3`,
      'You added up the payments left at face value. Paying them off today avoids their future interest, so the balloon is their present value.',
      'Use PV(monthly rate, payments left, -monthly payment).');
    add('balloon-is-loan', 'D4', `=${loan}`,
      'The balloon is not the full loan: the monthly payments have already paid off part of it.',
      'Work out what is still owed: PV(monthly rate, payments left, -monthly payment).');
    add('pv-all-months', 'D4', `=PV(${rate},${months},-D1)`,
      'This is the present value of all payments in the schedule, which is just the original loan. The payments already made must not be counted.',
      'Use the payments left (schedule minus payments made) in PV.');
    add('pv-paid-months', 'D4', `=PV(${rate},D2,-D1)`,
      'You discounted the payments already made. The balloon replaces the payments still to come, so use the payments left.',
      'Use PV(monthly rate, payments left, -monthly payment).');
    add('exponent-years', 'D4', `=${loan}*(1+${rate})^${years}-FV(${rate},${years},-D1)`,
      'The rate is per month, so the power and the number of periods must count months, not years.',
      'Use the number of months (years × 12), or simply PV(monthly rate, payments left, -monthly payment).');
    add('pv-minus-payment', 'D4', `=PV(${rate},D3,-D1)-D1`,
      'You subtracted one more instalment after the present value. The present value of the payments left is already what is owed at that moment.',
      'Use PV(monthly rate, payments left, -monthly payment) as it is.');
    add('pv-grown-forward', 'D4', `=PV(${rate},D3,-D1)*(1+${rate})^D2`,
      'The present value of the payments left is already the amount owed on the payoff day. Growing it further over the months already paid has no meaning.',
      'Use PV(monthly rate, payments left, -monthly payment) without the extra factor.');
    add('pv-one-month-more', 'D4', `=PV(${rate},D3,-D1)*(1+${rate})`,
      'You multiplied by (1 + monthly rate) once more, as if the payoff were a month later. The PV is already the amount owed on the payoff day.',
      'Use PV(monthly rate, payments left, -monthly payment).');
    add('pv-at-start', 'D4', `=PV(${rate},D3,-D1,0,1)`,
      'The 1 at the end of PV treats the payments left as paid at the start of each month. They come at the end of each month.',
      'Leave out the last argument: PV(monthly rate, payments left, -monthly payment).');
    add('rate-div-12-again', 'D4', `=PV(${rate}/12,D3,-D1)`,
      'The rate is already per month. Dividing it by 12 again makes it far too small.',
      'Use the monthly rate as it is in PV.');
    add('rate-times-12-pv', 'D4', `=PV(${rate}*12,D3,-D1)`,
      'You multiplied the monthly rate by 12 in PV, but the payments left are counted in months, so the monthly rate must be used.',
      'Use the monthly rate as it is in PV.');
    add('pv-sign', 'D4', `=PV(${rate},D3,D1)`,
      'Without the minus in front of the payment, PV shows the balloon as a negative number.',
      'Write the payment with a minus: PV(monthly rate, payments left, -monthly payment).');
    add('fv-sign', 'D4', `=FV(${rate},D2,-D1,${loan})`,
      'Growing the loan forward with FV works, but the loan and the payments need opposite signs that show the debt as positive. Here the result comes out negative.',
      'Write FV(monthly rate, payments made, monthly payment, -loan), or use PV(monthly rate, payments left, -monthly payment).');
    add('loan-as-fv', 'D4', `=PV(${rate},D3,-D1,-${loan})`,
      'You put the loan in the future-value place of PV. Nothing extra is paid at the end of the schedule, so that place should stay empty.',
      'Use PV(monthly rate, payments left, -monthly payment).');
    add('simple-interest-balance', 'D4', `=${loan}+${loan}*${rate}*D2`,
      'You added interest to the loan but forgot that the monthly payments have been paying it off. The amount owed is the present value of the payments left.',
      'Use PV(monthly rate, payments left, -monthly payment).');
    add('principal-straight-line', 'D4', `=${loan}-(D1-${loan}*${rate})*D2`,
      'You assumed the part of each payment that repays the loan stays the same as in the first month. It grows every month as the interest falls, so this shortcut is wrong.',
      'Use PV(monthly rate, payments left, -monthly payment).');
    return L;
  },
  'fee-loan': function lib(ex, d, ref) {
    const cash = d.at(/Cash received/), fee = d.at(/Set-up fee/), q = d.at(/yearly rate/), yrs = d.at(/Years/);
    const L = [];
    const add = (id, step, wrong, why, fix) => L.push({ id, step, wrong, why, fix });
    // D1: amount owed
    add('fee-left-out', 'D4', `=PMT(D3,D2,-${cash})`,
      'You left the fee out of the debt. The fee is added to the loan, so the bank charges instalments on the cash plus the fee.',
      'Use cash received + set-up fee as the amount owed.');
    add('fee-subtracted', 'D4', `=PMT(D3,D2,-(${cash}-${fee}))`,
      'You took the fee off the loan. Here the fee is not paid in cash: it is added to what is owed.',
      'Use cash received + set-up fee as the amount owed.');
    // D3: monthly rate
    add('rate-not-monthly', 'D4', `=PMT(${q},D2,-D1)`,
      'You used the yearly rate for monthly payments. With monthly compounding the rate per month is the quoted yearly rate divided by 12.',
      'Divide the quoted yearly rate by 12.');
    add('rate-whole-number', 'D4', `=PMT(${q}*100/12,D2,-D1)`,
      'The rate was typed as a whole number (like 7 instead of 7%), so the monthly rate is a hundred times too big.',
      'Type the rate with the % sign, or refer to the rate cell, and divide by 12.');
    // D4: monthly payment
    add('years-as-payments', 'D4', `=PMT(D3,${yrs},-D1)`,
      'You used the number of years as the number of payments. The payments are monthly, so there are years × 12 of them.',
      'Use years × 12 as nper in PMT.');
    add('interest-only', 'D4', `=D1*D3`,
      'This is only one month of interest. It never pays back the debt itself. An annuity instalment pays interest and part of the debt each month.',
      'Use PMT(monthly rate, number of months, -amount owed).');
    add('straight-line', 'D4', `=D1/D2`,
      'You split the debt evenly over the months without interest. The bank also charges interest each month, so use the annuity formula.',
      'Use PMT(monthly rate, number of months, -amount owed).');
    add('pmt-sign', 'D4', `=PMT(D3,D2,D1)`,
      'Without the minus in front of the amount owed, PMT shows the instalment as a negative number.',
      'Write the amount owed with a minus: PMT(monthly rate, number of months, -amount owed).');
    add('fee-in-payment', 'D4', `=PMT(D3,D2,-D1)+${fee}`,
      'The fee is already part of the debt, so it is paid off through the instalments. Adding it to every monthly payment counts it hundreds of times.',
      'Use PMT(monthly rate, number of months, -amount owed) on its own.');
    add('payment-div-12', 'D4', `=PMT(D3,D2,-D1)/12`,
      'You divided the payment by 12. With a monthly rate and monthly periods, PMT already gives the monthly payment.',
      'Use PMT(monthly rate, number of months, -amount owed) as it is.');
    // D5: true monthly rate
    add('debt-in-rate', 'D6', `=(1+RATE(D2,-D4,D1))^12-1`,
      'You used the amount owed in RATE. The true cost compares the payments with the cash that really arrives; the fee never reaches the account. With the debt you just get the quoted rate back.',
      'Use the cash received as pv in RATE: RATE(number of months, -payment, cash received).');
    add('cash-minus-fee-in-rate', 'D6', `=(1+RATE(D2,-D4,${cash}-${fee}))^12-1`,
      'You took the fee off the cash received. The cash that arrives is the full loan amount: the fee was added to the debt, not taken from the cash.',
      'Use the cash received as it is in RATE.');
    add('years-in-rate', 'D6', `=(1+RATE(${yrs},-D4,${cash}))^12-1`,
      'You used the number of years as the number of payments in RATE. There is one payment every month.',
      'Use years × 12 as nper in RATE.');
    add('fee-as-pv', 'D6', `=(1+RATE(D2,-D4,${fee}))^12-1`,
      'You used the fee as the amount received. In RATE the pv is the money that arrives in the account: the cash received.',
      'Use RATE(number of months, -payment, cash received).');
    add('rate-positive-payment', 'D6', `=(1+RATE(D2,D4,${cash}))^12-1`,
      'In RATE the payment and the cash received need opposite signs: money comes in once, then goes out every month. With both positive Excel cannot find a rate.',
      'Write the payment with a minus: RATE(number of months, -payment, cash received).');
    // D6: effective annual rate
    add('quoted-as-effective', 'D6', `=${q}`,
      'The quoted rate is not what you really pay: interest is added monthly and the fee is extra cost. The effective rate must come from the true monthly rate.',
      'Find the true monthly rate with RATE, then compute (1 + monthly rate)^12 − 1.');
    add('quoted-ear-no-fee', 'D6', `=(1+D3)^12-1`,
      'You turned the quoted monthly rate into a yearly one, but that leaves out the fee. The true cost uses the monthly rate from RATE with the cash really received.',
      'Use (1 + true monthly rate from RATE)^12 − 1.');
    add('fee-rule-of-thumb', 'D6', `=${q}+${fee}/${cash}`,
      'Adding the fee as a percent on top of the yearly rate is a rough shortcut. The fee is spread over all the years of the loan, so it adds much less per year, and monthly compounding is left out.',
      'Find the true monthly rate with RATE, then compute (1 + monthly rate)^12 − 1.');
    add('nominal-times-12', 'D6', `=RATE(D2,-D4,${cash})*12`,
      'Monthly rate × 12 gives a nominal yearly rate. It ignores that interest earns interest every month. The effective rate compounds the monthly rate.',
      'Use (1 + monthly rate)^12 − 1.');
    add('root-not-power', 'D6', `=(1+D5)^(1/12)-1`,
      'Power 1/12 turns a yearly rate into a monthly one. Here you go the other way, from monthly to yearly, so the power is 12.',
      'Use (1 + monthly rate)^12 − 1.');
    add('no-minus-one', 'D6', `=(1+D5)^12`,
      'This is the growth factor for a year (1 + rate), not the rate. You must subtract 1.',
      'Use (1 + monthly rate)^12 − 1.');
    add('minus-in-bracket', 'D6', `=(1-D5)^12-1`,
      'You wrote 1 minus the monthly rate. Interest makes the debt grow, so it is 1 plus the monthly rate.',
      'Use (1 + monthly rate)^12 − 1.');
    add('monthly-as-answer', 'D6', `=RATE(D2,-D4,${cash})`,
      'This is the monthly rate. The question asks for an effective yearly rate, so it must be compounded over 12 months.',
      'Use (1 + monthly rate)^12 − 1.');
    add('monthly-div-12-again', 'D6', `=(1+D5/12)^12-1`,
      'RATE already gives the rate per month. Dividing it by 12 again makes it far too small.',
      'Use (1 + monthly rate)^12 − 1, with the monthly rate as it is.');
    add('quoted-added-on-top', 'D6', `=(1+D5)^12-1+${q}`,
      'The effective rate already includes all the interest. Adding the quoted rate on top counts the interest twice.',
      'Use (1 + monthly rate)^12 − 1 on its own.');
    add('power-11', 'D6', `=(1+D5)^11-1`,
      'A year has 12 months, so the monthly rate is compounded 12 times, not 11.',
      'Use (1 + monthly rate)^12 − 1.');
    return L;
  },
};
