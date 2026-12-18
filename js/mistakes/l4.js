// Typical mistakes for lecture 4 (see js/libcheck.js). Each exercise id maps to (ex, d, ref) => [{ id, step, wrong, why, fix }].
// step = a cell of the model solution in js/refs/l4.js; wrong = the formula a student typically uses there instead,
// written with the model's own cells; why / fix = the explanation, in plain words for a beginner.
export default {
  // <lib payback>
'payback': function lib(ex, d, ref) {
    const k = d.at(/Required return/), last = d.rows - 2;
    const cf = (i) => d.at(new RegExp('^Year ' + i + '$'));
    const row = (i) => parseInt(cf(i).slice(1), 10);
    const num = (c) => { const r = String(d.raw[c]); return parseFloat(r) / (/%/.test(r) ? 100 : 1); };
    const kv = num(k);
    let cum = 0, dcum = 0, ty = -1, tdy = -1;
    for (let i = 0; i <= last; i++) {
      const pc = cum, pd = dcum; cum += num(cf(i)); dcum += num(cf(i)) / (1 + kv) ** i;
      if (i >= 1 && pc < 0 && cum >= 0 && ty < 0) ty = i;
      if (i >= 1 && pd < 0 && dcum >= 0 && tdy < 0) tdy = i;
    }
    const r1 = row(1), rN = row(last), r0 = row(0);
    const Esum = `SUM(E${r1}:E${rN})`, Hsum = `SUM(H${r1}:H${rN})`;
    const allF = (f) => { const o = {}; for (let i = 1; i <= last; i++) o['F' + row(i)] = f(i); return o; };
    const L = [];
    const add = (e) => { if (ref.cells[e.step] !== undefined) L.push(e); };
    // payback help (E) at the year the running total turns positive, with a changed inside
    const E = (inner) => { const i = ty, r = row(i), p = r - 1; return { step: 'E' + r, wrong: `=IF(D${p}<0,IF(D${r}>=0,${inner(i, r, p)},0),0)` }; };
    const H = (inner) => { const i = tdy, r = row(i), p = r - 1; return { step: 'H' + r, wrong: `=IF(G${p}<0,IF(G${r}>=0,${inner(i, r, p)},0),0)` }; };
    const fx = 'Find the last year where the running total is still negative: payback = that number of full years + (amount still missing ÷ the cash flow of the next year).';
    const fxd = 'Use the discounted numbers: discounted payback = full years before + (discounted amount still missing ÷ the discounted cash flow of the year in which the total turns positive).';
    add({ id: 'avg-cash-flow', step: 'J2', wrong: `=-${cf(0)}/AVERAGE(${cf(1)}:${cf(last)})`,
      why: 'You divided the cost by the average yearly cash flow. That shortcut only works when every year brings the same cash; here the cash flows differ, so you must add them up year by year.',
      fix: fx });
    add({ id: 'first-year-only', step: 'J2', wrong: `=-${cf(0)}/${cf(1)}`,
      why: 'You divided the cost by the first year\'s cash flow, as if every year brought that much. The cash flows change from year to year, so you have to follow the running total.',
      fix: fx });
    add({ id: 'disc-avg-cash-flow', step: 'J3', wrong: `=-${cf(0)}/AVERAGE(F${r1}:F${rN})`,
      why: 'You divided the cost by the average discounted cash flow. The discounted cash flows are different every year, so the average does not tell you when the total turns positive.',
      fix: fxd });
    add({ id: 'disc-nper-avg', step: 'J3', wrong: `=NPER(${k},AVERAGE(${cf(1)}:${cf(last)}),${cf(0)})`,
      why: 'You used NPER with the average cash flow, which treats the cash flows as equal every year (an annuity). They are not equal, so you must add up the discounted cash flows year by year.',
      fix: fxd });
    add({ id: 'disc-is-payback', step: 'J3', wrong: `=${Esum}`,
      why: 'You copied the normal payback as the discounted payback. The discounted payback uses the discounted cash flows, which are smaller, so it is always longer.',
      fix: fxd });
    add({ id: 'disc-payback-grown', step: 'J3', wrong: `=${Esum}*(1+${k})`,
      why: 'You made the discounted payback by growing the normal payback with the required return. There is no such shortcut: you must discount each cash flow and build a running total.',
      fix: fxd });
    add({ id: 'payback-round-up', step: 'J2', wrong: `=ROUND(${Esum}+0.49999,0)`,
      why: 'You gave the payback in whole years (the year in which the total turns positive). The question says the cash arrives evenly through the year, so you must add the part of the last year that is needed.',
      fix: fx });
    add({ id: 'disc-round-up', step: 'J3', wrong: `=ROUND(${Hsum}+0.49999,0)`,
      why: 'You gave the discounted payback in whole years. The cash arrives evenly through the year, so you must add the part of the last year that is needed.',
      fix: fxd });
    add({ id: 'payback-months', step: 'J2', wrong: `=${Esum}*12`,
      why: 'You turned the payback into months. The question asks for the payback in years.',
      fix: 'Leave the answer in years; do not multiply by 12.' });
    if (ty > 0) {
      add({ id: 'shortfall-after-year', ...E((i, r, p) => `${i - 1}+(-D${r})/${cf(i)}`),
        why: 'You used the running total AFTER the year in which it turns positive. The amount still missing is the negative running total at the end of the year BEFORE.',
        fix: fx });
      if (num(cf(ty - 1)) !== num(cf(ty))) add({ id: 'divide-by-year-before', ...E((i, r, p) => `${i - 1}+(-D${p})/${cf(i - 1)}`),
        why: 'You divided the missing amount by the cash flow of the year before. The missing amount is earned during the next year, so divide by that year\'s cash flow.',
        fix: fx });
      add({ id: 'one-year-too-many', ...E((i, r, p) => `${i}+(-D${p})/${cf(i)}`),
        why: 'You counted one full year too many. The full years are only the years before the one in which the total turns positive.',
        fix: fx });
      add({ id: 'fraction-from-wrong-end', ...E((i, r, p) => `${i}-(-D${p})/${cf(i)}`),
        why: 'You took the fraction away from the end of the year instead of adding it to the start. The missing part is earned at the start of that year, so add it to the full years before.',
        fix: fx });
      add({ id: 'fraction-only', ...E((i, r, p) => `(-D${p})/${cf(i)}`),
        why: 'You only kept the part of the last year and forgot the full years before it.',
        fix: fx });
      if (ty >= 2) add({ id: 'shortfall-year-early', ...E((i, r, p) => `${i - 1}+(-D${p - 1})/${cf(i)}`),
        why: 'You took the amount still missing one year too early (your sum of cash flows stops a year short). The missing amount is the running total at the end of the year just before payback.',
        fix: fx });
    }
    if (tdy > 0) {
      add({ id: 'disc-full-years-only', ...H((i) => `${i - 1}`),
        why: 'You stopped at the full years and did not add the part of the last year that is needed. Cash arrives evenly, so add the missing amount divided by that year\'s discounted cash flow.',
        fix: fxd });
      add({ id: 'disc-fraction-only', ...H((i, r, p) => `(-G${p})/F${r}`),
        why: 'You only kept the part of the last year and forgot the full years before it.',
        fix: fxd });
      add({ id: 'disc-one-year-too-many', ...H((i, r, p) => `${i}+(-G${p})/F${r}`),
        why: 'You counted one full year too many. The full years are only the years before the one in which the discounted total turns positive.',
        fix: fxd });
      add({ id: 'disc-undiscounted-total', ...H((i, r, p) => `${i - 1}+(-D${p})/F${r}`),
        why: 'In the discounted payback you used the normal (not discounted) running total as the amount still missing. Use the discounted running total.',
        fix: fxd });
      add({ id: 'disc-undiscounted-cf', ...H((i, r, p) => `${i - 1}+(-G${p})/${cf(i)}`),
        why: 'You divided the discounted amount still missing by the normal cash flow. Divide by the discounted cash flow of that year, so both numbers are in today\'s money.',
        fix: fxd });
      add({ id: 'disc-divide-year-before', ...H((i, r, p) => `${i - 1}+(-G${p})/F${p}`),
        why: 'You divided by the discounted cash flow of the year before. The missing amount is earned during the next year, so divide by that year\'s discounted cash flow.',
        fix: fxd });
      add({ id: 'disc-divide-running-total', ...H((i, r, p) => `${i - 1}+(-G${p})/G${r}`),
        why: 'You divided by the discounted running total instead of the discounted cash flow of the year. The missing amount is earned out of that year\'s cash flow.',
        fix: fxd });
      add({ id: 'disc-plus-sign', ...H((i, r, p) => `${i - 1}+G${p}/F${r}`),
        why: 'The sign of the fraction is wrong: the running total before payback is negative, so you must take minus that amount (the amount still missing) to get a positive fraction.',
        fix: fxd });
      add({ id: 'disc-shortfall-after-year', ...H((i, r, p) => `${i - 1}+(-G${r})/F${r}`),
        why: 'You used the discounted running total AFTER the year in which it turns positive. The amount still missing is the negative discounted total at the end of the year BEFORE.',
        fix: fxd });
      add({ id: 'disc-divisor-exponent-short', ...H((i, r, p) => `${i - 1}+(-G${p})/(${cf(i)}/(1+${k})^${i - 1})`),
        why: 'The cash flow you divide by is discounted one year too little. A cash flow of year t is divided by (1 + required return) to the power t.',
        fix: fxd });
      add({ id: 'disc-npv-with-cost', ...H((i, r, p) => `${i - 1}+(-G${p}/(1+${k}))/F${r}`),
        why: 'You used NPV with the year-0 cost inside its range. NPV treats its first value as coming one year from now, so everything, the cost too, is discounted one year too many.',
        fix: 'Keep the year-0 cost out of NPV and add it separately, or use the discounted running total.' });
      if (tdy < last) add({ id: 'disc-divide-next-year', ...H((i, r, p) => `${i - 1}+(-G${p})/F${r + 1}`),
        why: 'You divided by the discounted cash flow of the year after payback. Divide by the discounted cash flow of the year in which the total turns positive.',
        fix: fxd });
    }
    // discounting column F
    const fLast = 'F' + rN;
    const ov = (o, e) => add({ ...e, step: fLast, over: o, wrong: o[fLast] });
    ov(allF((i) => `=${cf(i)}*(1+${k})^${i}`), { id: 'compound-not-discount',
      why: 'You multiplied the cash flows by (1 + required return) instead of dividing. Discounting brings future cash back to today, so it makes the numbers smaller.',
      fix: 'Divide each cash flow by (1 + required return) to the power of its year.' });
    ov(allF((i) => `=${cf(i)}/(1+${k}*${i})`), { id: 'simple-discount',
      why: 'You discounted with simple interest (required return times the year). Money is discounted with compound interest: (1 + required return) to the power of the year.',
      fix: 'Divide each cash flow by (1 + required return)^year.' });
    ov(allF((i) => `=${cf(i)}/(1+${k})`), { id: 'no-exponent',
      why: 'You divided every cash flow by (1 + required return) only once. A cash flow that comes later must be discounted once for every year: use the year as the power.',
      fix: 'Divide each cash flow by (1 + required return)^year.' });
    ov(allF((i) => `=${cf(i)}/(1+${k})^${i + 1}`), { id: 'exponent-one-too-many',
      why: 'You discounted every cash flow one year too many. A cash flow of year t is divided by (1 + required return) to the power t, not t + 1.',
      fix: 'Use the year of the cash flow as the power.' });
    ov(allF((i) => `=${cf(i)}/(1+${k}*100)^${i}`), { id: 'percent-as-whole',
      why: 'You typed the required return as a whole number instead of a percent, so the discount factor is far too big and the discounted cash flows almost vanish.',
      fix: 'Use the rate cell (a percent, e.g. 0.12), not the whole number.' });
    add({ id: 'disc-running-of-totals', step: 'G' + rN, over: (() => { const o = {}; for (let i = 0; i <= last; i++) o['G' + row(i)] = `=D${row(i)}/(1+${k})^${i}`; return o; })(), wrong: `=D${rN}/(1+${k})^${last}`,
      why: 'You discounted the running total instead of each cash flow. Every cash flow must be discounted with its own year before you add them up.',
      fix: 'First discount each cash flow, then add the discounted cash flows up year by year.' });
    if (ty >= 2) add({ id: 'disc-year2-exponent-one', step: 'F' + row(2), wrong: `=${cf(2)}/(1+${k})^1`,
      why: 'You discounted the year-2 cash flow only one year. A cash flow of year t is divided by (1 + required return) to the power t.',
      fix: 'Use the year of the cash flow as the power.' });
    add({ id: 'discount-cost', step: 'F' + r0, wrong: `=${cf(0)}/(1+${k})`,
      why: 'You discounted the year-0 cost too. The cost is paid today, so it is already in today\'s money and is not discounted.',
      fix: 'Keep the year-0 cost as it is.' });
    add({ id: 'cost-left-out', step: 'D' + r0, wrong: '=0',
      why: 'You started the running total at zero and left out the cost. The running total must start with the (negative) cost of the investment.',
      fix: 'Start the running total with the year-0 cash flow.' });
    add({ id: 'cost-positive', step: 'D' + r0, wrong: `=-${cf(0)}`,
      why: 'You entered the cost as a positive number. The cost is cash going out, so the running total must start negative.',
      fix: 'Start the running total with the year-0 cash flow as it is (negative).' });
    add({ id: 'disc-cost-left-out', step: 'G' + r0, wrong: '=0',
      why: 'You started the discounted running total at zero and left out the cost. It must start with the (negative) cost.',
      fix: 'Start the discounted running total with the year-0 cash flow.' });
    add({ id: 'cost-twice', step: 'D' + r1, wrong: `=D${r0}+${cf(1)}+${cf(0)}`,
      why: 'You added the cost a second time in the running total. The cost is in the year-0 total already; each later year only adds its own cash flow.',
      fix: 'Running total = last year\'s running total + this year\'s cash flow.' });
    return L;
  },
  // </lib payback>
  // <lib mirr>
'mirr': function lib(ex, d, ref) {
    const k = d.at(/^Discount rate/), re = d.at(/^Reinvestment rate/);
    const a = [], sg = [];
    for (let t = 0; d.has(new RegExp('^Year ' + t + '$')); t++) { a.push(d.at(new RegExp('^Year ' + t + '$'))); sg.push(Math.sign(Number(String(d.raw[a[t]]).replace('%', '')))); }
    const N = a.length, T = N - 1;
    const negs = [], pos = [];
    for (let t = 1; t <= T; t++) (sg[t] < 0 ? negs : pos).push(t);
    const L = [];
    const fixC0 = 'Combination MIRR = (forward amount of the positive cash flows ÷ −backward amount of the negative ones)^(1/T) − 1.';
    const FIN = { H3: 'H4', H5: 'H7', H6: 'H7' };
    const finalOf = (c) => (c[0] === 'E' ? 'H4' : (c[0] === 'F' || c[0] === 'G') ? 'H7' : FIN[c]);
    const add = (e0) => {
      let e = e0; const fin = finalOf(e0.step);
      if (fin && ref.cells[e0.step] !== undefined) { const over = { ...(e0.over || { [e0.step]: e0.wrong }) }; if (fin === 'H7' && e0.step[0] === 'F') over.H5 = ref.cells.H5; if (fin === 'H7' && e0.step[0] === 'G') over.H6 = ref.cells.H6; if (fin === 'H4' && e0.step[0] === 'E') over.H3 = ref.cells.H3; over[fin] = ref.cells[fin]; const orig = e0.over || { [e0.step]: e0.wrong }; const w0 = Object.keys(orig).find((c) => orig[c] !== ref.cells[c]); e = { ...e0, step: fin, over, wrong: w0 ? orig[w0] : orig[e0.step] }; }
      const st = e.step; if (ref.cells[st] !== undefined && (e.wrong !== undefined || e.over)) L.push(e); };
    const ovr = (id, cells, why, fix) => { const keys = Object.keys(cells); if (!keys.length) return; const step = keys[keys.length - 1]; add({ id, step, over: cells, wrong: cells[step], why, fix }); };
    const d1 = (f) => `=${a[0]}${negs.map((t) => '+' + f(t)).join('')}`;
    const fixD = 'Move each negative later cash flow back to year 0 with the discount rate: cash flow ÷ (1 + discount rate)^year, and add it to the cost.';
    if (negs.length) {
      add({ id: 'plain-irr', step: 'H2', wrong: `=IRR(${a[0]}:${a[T]})`,
        why: 'You took the normal IRR of the original cash flows. Because a later cash flow is negative, the MIRR first moves that negative cash flow back to year 0 and only then takes the IRR.',
        fix: 'Build the new cash flows (negative later ones moved to year 0) and take the IRR of those.' });
      add({ id: 'neg-not-moved', step: 'D1', wrong: `=${a[0]}`,
        why: 'You did not move the negative later cash flow to year 0, so it is lost from the discounting approach.',
        fix: fixD });
      add({ id: 'neg-not-discounted', step: 'D1', wrong: d1((t) => a[t]),
        why: 'You added the negative later cash flow to year 0 without discounting it. Money paid later is worth less today, so it must be divided by (1 + discount rate)^year.',
        fix: fixD });
      add({ id: 'neg-one-year-too-many', step: 'D1', wrong: d1((t) => `${a[t]}/(1+${k})^${t + 1}`),
        why: 'You discounted the negative cash flow one year too many. A cash flow of year t is divided by (1 + discount rate) to the power t.',
        fix: fixD });
      add({ id: 'neg-one-year-too-few', step: 'D1', wrong: d1((t) => `${a[t]}/(1+${k})^${t - 1}`),
        why: 'You discounted the negative cash flow one year too few. A cash flow of year t is divided by (1 + discount rate) to the power t.',
        fix: fixD });
      add({ id: 'neg-power-no-bracket', step: 'D1', wrong: d1((t) => `${a[t]}/(1+${k}^${t})`),
        why: 'The power is on the rate only, not on the whole bracket. It must be (1 + discount rate)^year, with the bracket around 1 + rate.',
        fix: fixD });
      add({ id: 'neg-reinvest-rate', step: 'D1', wrong: d1((t) => `${a[t]}/(1+${re})^${t}`),
        why: 'You discounted the negative cash flow with the reinvestment rate. Negative cash flows are moved back with the discount rate; the reinvestment rate is only for moving positive cash flows forward.',
        fix: fixD });
      add({ id: 'neg-percent-whole', step: 'D1', wrong: d1((t) => `${a[t]}/(1+${k}*100)^${t}`),
        why: 'You typed the discount rate as a whole number instead of a percent, so the negative cash flow almost disappears.',
        fix: 'Use the rate as a percent (e.g. 0.12), from the rate cell.' });
      if (negs.length === 1) add({ id: 'cost-also-discounted', step: 'D1', wrong: `=(${a[0]}+${a[negs[0]]})/(1+${k})^${negs[0]}`,
        why: 'The bracket is around the cost and the negative cash flow together, so the year-0 cost is discounted too. The cost is paid today and must stay as it is.',
        fix: fixD });
      for (const t of negs) add({ id: 'neg-counted-twice-y' + t, step: 'D' + (t + 1), wrong: `=${a[t]}`,
        why: 'You moved the negative cash flow to year 0 but also left it in its own year, so it is counted twice.',
        fix: 'After moving a negative cash flow to year 0, put 0 in its own year.' });
      for (const t of negs) if (t >= 2 && sg[t - 1] > 0) ovr('neg-netted-year-before-y' + t, { D1: `=${a[0]}${negs.filter((u) => u !== t).map((u) => `+${a[u]}/(1+${k})^${u}`).join('')}`, ['D' + t]: `=${a[t - 1]}+${a[t]}/(1+${k})` },
        'You moved the negative cash flow back only one year and netted it with the year before. In the discounting approach it must go all the way back to year 0.', fixD);
      if (sg[T] < 0 && sg[T - 1] > 0) add({ id: 'neg-added-to-year-before', step: 'D' + T, wrong: `=${a[T - 1]}+${a[T]}`,
        why: 'You moved the negative cash flow to year 0 and also added it to the year before, so it is counted twice.',
        fix: 'Move the negative cash flow only to year 0 and leave the other years as they are.' });
      add({ id: 'discount-rate-as-mirr', step: 'H2', wrong: `=${k}`,
        why: 'You wrote down the discount rate as the answer. The MIRR has to be worked out from the cash flows; it is not equal to the discount rate.',
        fix: 'Take the IRR of the new cash flows in the discounting approach.' });
      ovr('all-discounted', Object.fromEntries(pos.map((t) => ['D' + (t + 1), `=${a[t]}/(1+${k})^${t}`])),
        'You discounted the positive cash flows too. In the discounting approach only the negative later cash flows are moved to year 0; the positive ones stay as they are, and the IRR does the rest.', 'Leave the positive cash flows unchanged in the discounting approach.');
    }
    // reinvestment approach
    const fixE = 'Move each cash flow forward to the last year: cash flow × (1 + reinvestment rate)^(T − year).';
    const E = (f) => Object.fromEntries(Array.from({ length: T }, (_, i) => ['E' + (i + 2), f(i + 1)]));
    const G = (f) => Object.fromEntries(pos.map((t) => ['G' + (t + 1), f(t)]));
    ovr('fv-discount-rate', E((t) => `=${a[t]}*(1+${k})^(H1-${t})`), 'You moved the cash flows forward with the discount rate. In the reinvestment approach the cash is reinvested, so use the reinvestment rate.', fixE);
    ovr('fv-one-year-too-many', E((t) => `=${a[t]}*(1+${re})^(H1-${t}+1)`), 'You compounded every cash flow one year too many. A cash flow of year t grows for T − t years until the last year.', fixE);
    ovr('fv-no-compounding', E((t) => `=${a[t]}`), 'You added the cash flows without moving them forward. Each cash flow must first be grown to the last year with the reinvestment rate.', fixE);
    ovr('fv-discounted-back', E((t) => `=${a[t]}/(1+${re})^${t}`), 'You discounted the cash flows back to today instead of compounding them forward to the last year. The reinvestment approach moves everything forward.', fixE);
    ovr('fv-percent-whole', E((t) => `=${a[t]}*(1+${re}*100)^(H1-${t})`), 'You typed the reinvestment rate as a whole number instead of a percent, so the amounts become huge.', 'Use the rate as a percent, from the rate cell.');
    add({ id: 'fv-last-year-compounded', step: 'E' + N, wrong: `=${a[T]}*(1+${re})`,
      why: 'You compounded the last year\'s cash flow once more. It is already in the last year, so it does not grow.', fix: fixE });
    if (sg[T] < 0) add({ id: 'fv-last-sign-flipped', step: 'E' + N, wrong: `=-${a[T]}`,
      why: 'You flipped the sign of the negative last cash flow, so a cost is counted as income.', fix: 'Keep the negative cash flow negative.' });
    add({ id: 'fv-y1-short', step: 'E2', wrong: `=${a[1]}*(1+${re})^(H1-2)`,
      why: 'You compounded the year-1 cash flow one year too few. A cash flow of year 1 grows for T − 1 years until the last year.', fix: fixE });
    if (sg[1] > 0) add({ id: 'comb-y1-short', step: 'G2', wrong: `=${a[1]}*(1+${re})^(H1-2)`,
      why: 'You compounded the year-1 cash flow one year too few. A cash flow of year 1 grows for T − 1 years until the last year.', fix: fixC0 });
    if (T >= 2) add({ id: 'fv-sum-misses-last', step: 'H3', wrong: `=SUM(E2:E${N - 1})`,
      why: 'Your sum leaves out the last year. All cash flows of years 1 to T belong in the sum.', fix: 'Sum the moved cash flows of all years 1 to T.' });
    const fixR = 'MIRR = (forward amount ÷ cost)^(1/T) − 1.';
    add({ id: 'root-no-bracket', step: 'H4', wrong: `=(H3/(-${a[0]}))^1/H1-1`,
      why: 'Without brackets around 1/T, Excel first raises to the power 1 and then divides by T. Put the 1/T in brackets.', fix: fixR });
    add({ id: 'no-minus-one', step: 'H4', wrong: `=(H3/(-${a[0]}))^(1/H1)`,
      why: 'You forgot to subtract 1 at the end, so the result is 1 plus the rate.', fix: fixR });
    add({ id: 'no-root', step: 'H4', wrong: `=H3/(-${a[0]})-1`,
      why: 'You forgot to take the T-th root. Without it you get the total growth over all years, not the yearly rate.', fix: fixR });
    add({ id: 'root-T-plus-one', step: 'H4', wrong: `=(H3/(-${a[0]}))^(1/(H1+1))-1`,
      why: 'You counted the cash flows instead of the years: there is one more cash flow than years, because year 0 is not a year of growth.', fix: fixR });
    if (negs.length) add({ id: 'reinv-uses-discounted-cost', step: 'H4', wrong: '=(H3/(-D1))^(1/H1)-1',
      why: 'In the reinvestment approach the negative later cash flow is already in the forward sum, so you divide by the original cost, not by the cost with the negative cash flow moved back.', fix: fixR });
    add({ id: 'count-cash-flows', step: 'H1', wrong: `=COUNT(${a[0]}:${a[T]})`,
      why: 'You counted the cash flows as years. Year 0 is the start, so the number of years is the number of cash flows minus one.', fix: 'T = number of cash flows − 1.' });
    // combination approach
    const fixC = 'Combination MIRR = (forward amount of the positive cash flows ÷ −backward amount of the negative ones)^(1/T) − 1.';
    ovr('comb-fv-discount-rate', G((t) => `=${a[t]}*(1+${k})^(H1-${t})`), 'You moved the positive cash flows forward with the discount rate. Positive cash flows are reinvested, so use the reinvestment rate.', fixC);
    ovr('comb-fv-one-year-too-many', G((t) => `=${a[t]}*(1+${re})^(H1-${t}+1)`), 'You compounded every positive cash flow one year too many. A cash flow of year t grows for T − t years.', fixC);
    ovr('comb-no-compounding', G((t) => `=${a[t]}`), 'You used the positive cash flows without moving them forward to the last year with the reinvestment rate.', fixC);
    ovr('comb-fv-percent-whole', G((t) => `=${a[t]}*(1+${re}*100)^(H1-${t})`), 'You typed the reinvestment rate as a whole number instead of a percent, so the amounts become huge.', 'Use the rate as a percent, from the rate cell.');
    if (negs.length) {
      ovr('comb-neg-reinvest-rate', Object.fromEntries(negs.map((t) => ['F' + (t + 1), `=${a[t]}/(1+${re})^${t}`])), 'You moved the negative cash flow back with the reinvestment rate. Negative cash flows are moved back with the discount rate.', fixC);
      add({ id: 'comb-cost-not-discounted', step: 'H7', wrong: `=(H6/(-${a[0]}))^(1/H1)-1`,
        why: 'You divided by the original cost only. The negative later cash flow must be moved back to year 0 and added to the cost first.', fix: fixC });
      add({ id: 'comb-pool-includes-neg', step: 'H6', wrong: `=SUM(E2:E${N})`,
        why: 'Your forward amount also contains the negative cash flow. In the combination approach negative cash flows go back to year 0, so the forward amount holds only the positive ones.', fix: fixC });
      add({ id: 'comb-is-irr', step: 'H7', wrong: '=H2',
        why: 'You copied the discounting approach. The combination approach is a different formula: forward amount of the positives divided by the backward amount of the negatives, then the T-th root.', fix: fixC });
    }
    if (pos.length >= 2) add({ id: 'comb-pool-misses-year', step: 'H6', wrong: `=SUM(G1:G${pos[pos.length - 1]})`,
      why: 'Your forward amount leaves out the last positive cash flow. All positive cash flows belong in it.', fix: fixC });
    add({ id: 'comb-root-first', step: 'H7', wrong: '=H6^(1/H1)/(-H5)-1',
      why: 'You took the root before dividing. Divide the forward amount by the backward amount first, then take the T-th root of the result.', fix: fixC });
    add({ id: 'comb-root-years-short', step: 'H7', wrong: '=(H6/(-H5))^(1/(H1-1))-1',
      why: 'The root uses one year too few. T is the number of years from year 0 to the last year.', fix: fixC });
    add({ id: 'comb-root-T-plus-one', step: 'H7', wrong: '=(H6/(-H5))^(1/(H1+1))-1',
      why: 'You counted the cash flows instead of the years: there is one more cash flow than years.', fix: fixC });
    add({ id: 'comb-no-root', step: 'H7', wrong: '=H6/(-H5)-1',
      why: 'You forgot the T-th root, so you got the total growth over all years, not the yearly rate.', fix: fixC });
    add({ id: 'comb-minus-one-inside', step: 'H7', wrong: '=(H6/(-H5)-1)^(1/H1)',
      why: 'You subtracted 1 before taking the root. Take the root of the ratio first, then subtract 1.', fix: fixC });
    add({ id: 'comb-no-minus-one', step: 'H7', wrong: '=(H6/(-H5))^(1/H1)',
      why: 'You forgot to subtract 1 at the end, so the result is 1 plus the rate.', fix: fixC });
    return L;
  },
  // </lib mirr>
};
