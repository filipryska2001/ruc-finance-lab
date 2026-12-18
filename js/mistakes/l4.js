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
    const L = [];
    const add = (e) => { if (ref.cells[e.step] !== undefined) L.push(e); };
    // The help columns E and H hold one number: the payback, in the year where the running total turns positive.
    // Students write that year's formula straight into one cell, so a mistake keeps the payback year of the question
    // even when the mistake (or a small change of the numbers) moves the year in which the total turns positive.
    // pinE / pinH write the help column that way: the formula in the payback year, 0 in the other years.
    const pinE = (inner) => { const o = {}; if (ty < 1) return o; for (let i = 1; i <= last; i++) o['E' + row(i)] = i === ty ? `=${inner(ty, row(ty), row(ty) - 1)}` : '=0'; return o; };
    const pinH = (inner) => { const o = {}; if (tdy < 1) return o; for (let i = 1; i <= last; i++) o['H' + row(i)] = i === tdy ? `=${inner(tdy, row(tdy), row(tdy) - 1)}` : '=0'; return o; };
    const eOK = (i, r, p) => `${i - 1}+(-D${p})/${cf(i)}`, hOK = (i, r, p) => `${i - 1}+(-G${p})/F${r}`;
    const E = (inner) => { const s = 'E' + row(ty), o = pinE(inner); return { step: s, over: o, wrong: o[s] }; };
    const H = (inner) => { const s = 'H' + row(tdy), o = pinH(inner); return { step: s, over: o, wrong: o[s] }; };
    const J2 = (w) => ({ step: 'J2', over: { ...pinE(eOK), J2: w }, wrong: w });
    const J3 = (w) => ({ step: 'J3', over: { ...pinE(eOK), ...pinH(hOK), J3: w }, wrong: w });
    // a mistake in the cash flows or running totals: the help column keeps the payback year
    const withE = (o, s) => ({ step: s, over: { ...o, ...pinE(eOK) }, wrong: o[s] });
    const withH = (o, s) => ({ step: s, over: { ...o, ...pinH(hOK) }, wrong: o[s] });
    const fx = 'Find the last year in which the running total is still negative. Payback = the number of full years up to that year + (minus that running total ÷ the cash flow of the next year).';
    const fxd = 'Do the same with the discounted numbers: discounted payback = the full years up to the last negative discounted running total + (minus that discounted running total ÷ the discounted cash flow of the next year).';
    // ---- the payback rule itself (answer cells)
    add({ id: 'avg-cash-flow', ...J2(`=-${cf(0)}/AVERAGE(${cf(1)}:${cf(last)})`),
      why: 'You divided the cost by the average yearly cash flow. That shortcut only works when every year brings the same cash; here the cash flows differ, so you must add them up year by year.',
      fix: 'Build a running total (cost plus each year\'s cash flow) and see in which year it turns positive. ' + fx });
    add({ id: 'first-year-only', ...J2(`=-${cf(0)}/${cf(1)}`),
      why: 'You divided the cost by the first year\'s cash flow, as if every year brought that much. The cash flows change from year to year, so you have to follow the running total.',
      fix: 'Build a running total (cost plus each year\'s cash flow) and see in which year it turns positive. ' + fx });
    if (ty > 0) add({ id: 'payback-round-up', ...J2(`=${ty}`),
      why: 'You gave the payback in whole years (the year in which the running total turns positive). The question says the cash arrives evenly through the year, so only the part of that last year that is needed counts.',
      fix: 'Do not round and do not count the whole last year. ' + fx });
    add({ id: 'payback-months', ...J2(`=${Esum}*12`),
      why: 'You multiplied the payback by 12, so your answer is in months. The question asks for the payback in years.',
      fix: 'Leave the answer in years: take away the *12.' });
    add({ id: 'disc-avg-cash-flow', ...J3(`=-${cf(0)}/AVERAGE(F${r1}:F${rN})`),
      why: 'You divided the cost by the average discounted cash flow. The discounted cash flows are different every year, so the average does not tell you when the discounted total turns positive.',
      fix: 'Add the discounted cash flows up year by year (a discounted running total) and see in which year it turns positive. ' + fxd });
    add({ id: 'disc-nper-avg', ...J3(`=NPER(${k},AVERAGE(${cf(1)}:${cf(last)}),${cf(0)})`),
      why: 'You used NPER with the average cash flow. NPER treats the cash flows as the same amount every year (an annuity). They are not equal, so you must add up the discounted cash flows year by year.',
      fix: 'Add the discounted cash flows up year by year (a discounted running total) and see in which year it turns positive. ' + fxd });
    add({ id: 'disc-payback-grown', ...J3(`=${Esum}*(1+${k})`),
      why: 'You made the discounted payback by growing the normal payback with the required return. There is no such shortcut: you must discount each cash flow and build a running total of the discounted cash flows.',
      fix: 'Do not refer to the normal payback. ' + fxd });
    add({ id: 'disc-is-payback', ...J3(`=${Esum}`),
      why: 'Your discounted payback is the same number as the normal payback. That happens when you copy the normal payback, or when every cash flow, the cost too, is divided by the same factor. The discounted payback must use each cash flow discounted with its own year (the cost not at all), so it is longer.',
      fix: 'Do not refer to the normal payback. ' + fxd });
    if (tdy > 0) add({ id: 'disc-round-up', ...J3(`=${tdy}`),
      why: 'You gave the discounted payback in whole years (the year in which the discounted total turns positive). The cash arrives evenly through the year, so only the part of that last year that is needed counts.',
      fix: 'Do not round and do not count the whole last year. ' + fxd });
    // ---- payback: the fraction of the last year
    if (ty > 0) {
      add({ id: 'shortfall-after-year', ...E((i, r, p) => `${i - 1}+(-D${r})/${cf(i)}`),
        why: 'For the amount still missing you used the running total of the year in which it turns positive. The amount still missing is the negative running total at the end of the year BEFORE that.',
        fix: fx });
      if (num(cf(ty - 1)) !== num(cf(ty)) && ty >= 2) add({ id: 'divide-by-year-before', ...E((i, r, p) => `${i - 1}+(-D${p})/${cf(i - 1)}`),
        why: 'You divided the amount still missing by the cash flow of the year before. The missing amount is earned during the next year (the year in which the total turns positive), so divide by that year\'s cash flow.',
        fix: fx });
      if (ty < last && num(cf(ty + 1)) !== num(cf(ty))) add({ id: 'divide-by-year-after', ...E((i, r, p) => `${i - 1}+(-D${p})/${cf(i + 1)}`),
        why: 'You divided the amount still missing by the cash flow of the year after payback. Divide by the cash flow of the year in which the total turns positive.',
        fix: fx });
      add({ id: 'one-year-too-many', ...E((i, r, p) => `${i}+(-D${p})/${cf(i)}`),
        why: 'You counted one full year too many. The full years are only the years before the one in which the running total turns positive; that year itself only counts with its fraction.',
        fix: fx });
      add({ id: 'fraction-from-wrong-end', ...E((i, r, p) => `${i}-(-D${p})/${cf(i)}`),
        why: 'You counted the fraction from the wrong end of the payback year: you took it away from the end of that year, or (the same number) you used the positive running total of that year as the amount still missing. The missing amount is earned at the START of that year.',
        fix: fx });
      add({ id: 'fraction-only', ...E((i, r, p) => `(-D${p})/${cf(i)}`),
        why: 'You only kept the part of the last year (amount still missing ÷ cash flow) and forgot to add the full years before it.',
        fix: 'Add the number of full years in front of the fraction. ' + fx });
      add({ id: 'minus-sign-fraction', ...E((i, r, p) => `${i - 1}+D${p}/${cf(i)}`),
        why: 'The sign of the fraction is wrong. The running total before payback is negative, so adding it makes the payback smaller; you must add minus that total (the amount still missing).',
        fix: fx });
      if (ty >= 2) add({ id: 'shortfall-year-early', ...E((i, r, p) => `${i - 1}+(-D${p - 1})/${cf(i)}`),
        why: 'You took the amount still missing one year too early (your sum of cash flows stops a year short). The missing amount is the running total at the end of the year just before payback.',
        fix: fx });
    }
    // ---- discounted payback: the fraction of the last year
    if (tdy > 0) {
      add({ id: 'disc-full-years-only', ...H((i) => `${i - 1}`),
        why: 'You stopped at the full years and did not add the part of the last year that is needed. Cash arrives evenly through the year, so add the discounted amount still missing divided by that year\'s discounted cash flow.',
        fix: fxd });
      add({ id: 'disc-fraction-only', ...H((i, r, p) => `(-G${p})/F${r}`),
        why: 'You only kept the part of the last year (discounted amount still missing ÷ discounted cash flow) and forgot to add the full years before it.',
        fix: 'Add the number of full years in front of the fraction. ' + fxd });
      add({ id: 'disc-one-year-too-many', ...H((i, r, p) => `${i}+(-G${p})/F${r}`),
        why: 'You counted one full year too many. The full years are only the years before the one in which the discounted total turns positive.',
        fix: fxd });
      add({ id: 'disc-fraction-from-wrong-end', ...H((i, r, p) => `${i}-(-G${p})/F${r}`),
        why: 'You counted the fraction from the wrong end of the payback year: you took it away from the end of that year, or (the same number) you used the positive discounted running total of that year as the amount still missing. The missing amount is earned at the START of that year.',
        fix: fxd });
      add({ id: 'disc-undiscounted-total', ...H((i, r, p) => `${i - 1}+(-D${p})/F${r}`),
        why: 'In the discounted payback you used the normal (not discounted) running total as the amount still missing. Both numbers of the fraction must be discounted: use the discounted running total.',
        fix: fxd });
      add({ id: 'disc-total-discounted-at-end', ...H((i, r, p) => `${i - 1}+(-D${p}/(1+${k})^${i - 1})/F${r}`),
        why: 'You discounted the normal running total in one go instead of discounting each cash flow. Each cash flow must be discounted with its own year before you add them up, so use the discounted running total.',
        fix: fxd });
      add({ id: 'disc-cf-not-total', ...H((i, r, p) => `${i - 1}+(-F${p})/F${r}`),
        why: 'As the amount still missing you used only the discounted cash flow of one year, not the discounted running total. The amount still missing is the cost minus ALL the discounted cash flows so far.',
        fix: 'First build the discounted running total (cost + discounted cash flows added up year by year). ' + fxd });
      add({ id: 'disc-undiscounted-cf', ...H((i, r, p) => `${i - 1}+(-G${p})/${cf(i)}`),
        why: 'You divided the discounted amount still missing by the normal cash flow. Divide by the discounted cash flow of that year, so both numbers are in today\'s money.',
        fix: fxd });
      if (tdy >= 2) add({ id: 'disc-divide-year-before', ...H((i, r, p) => `${i - 1}+(-G${p})/F${p}`),
        why: 'You divided by the discounted cash flow of the year before. The missing amount is earned during the next year (the year in which the discounted total turns positive), so divide by that year\'s discounted cash flow.',
        fix: fxd });
      if (tdy >= 2) add({ id: 'disc-one-row-up', ...H((i, r, p) => `${i - 1}+(-G${p - 1})/F${p}`),
        why: 'You took both numbers of the fraction one year too early: the discounted running total of two years before payback and the discounted cash flow of the year before. Use the last negative discounted total and the next year\'s discounted cash flow.',
        fix: fxd });
      if (tdy >= 2) add({ id: 'disc-one-row-up-sign', ...H((i, r, p) => `${i - 1}+G${p - 1}/F${p}`),
        why: 'You took both numbers of the fraction one year too early, and you added the negative running total, which makes the payback smaller. Use minus the last negative discounted total, divided by the next year\'s discounted cash flow.',
        fix: fxd });
      add({ id: 'disc-divide-running-total', ...H((i, r, p) => `${i - 1}+(-G${p})/G${r}`),
        why: 'You divided by the discounted running total instead of the discounted cash flow of the year. The missing amount is earned out of that year\'s discounted cash flow.',
        fix: fxd });
      add({ id: 'disc-plus-sign', ...H((i, r, p) => `${i - 1}+G${p}/F${r}`),
        why: 'The sign of the fraction is wrong. The discounted running total before payback is negative, so adding it makes the payback smaller; you must add minus that total (the amount still missing).',
        fix: fxd });
      add({ id: 'disc-shortfall-after-year', ...H((i, r, p) => `${i - 1}+(-G${r})/F${r}`),
        why: 'For the amount still missing you used the discounted running total of the year in which it turns positive. The amount still missing is the negative discounted total at the end of the year BEFORE that.',
        fix: fxd });
      add({ id: 'disc-divisor-exponent-short', ...H((i, r, p) => `${i - 1}+(-G${p})/(${cf(i)}/(1+${k})^${i - 1})`),
        why: 'Your fraction is one discount year off: the amount still missing is discounted one year more than the cash flow you divide by. This happens when the cash flow you divide by is discounted with the power of the year before (or multiplied by 1 + required return again), or when NPV is used with the year-0 cost inside its range, because NPV then discounts everything one year too many.',
        fix: 'Divide minus the last negative discounted running total by the discounted cash flow of the next year, both taken from your discounted columns (keep the year-0 cost out of NPV).' });
      if (tdy < last) add({ id: 'disc-divide-next-year', ...H((i, r, p) => `${i - 1}+(-G${p})/F${r + 1}`),
        why: 'You divided by the discounted cash flow of the year after payback. Divide by the discounted cash flow of the year in which the discounted total turns positive.',
        fix: fxd });
    }
    // ---- discounting (column F): the cash flows up to the payback year
    if (tdy > 0) {
      const allF = (f) => { const o = {}; for (let i = 1; i <= tdy; i++) o['F' + row(i)] = `=${f(i)}`; return o; };
      const fT = 'F' + row(tdy);
      const ov = (f, e) => add({ ...e, ...withH(allF(f), fT) });
      ov((i) => `${cf(i)}*(1+${k})^${i}`, { id: 'compound-not-discount',
        why: 'You multiplied the cash flows by (1 + required return) instead of dividing. Discounting brings future cash back to today, so it makes the numbers smaller, not bigger.',
        fix: 'In every year, divide the cash flow by (1 + required return) to the power of its year.' });
      ov((i) => `${cf(i)}/(1+${k}*${i})`, { id: 'simple-discount',
        why: 'In every year you discounted with simple interest (required return times the year). Money is discounted with compound interest: (1 + required return) to the power of the year.',
        fix: 'In every year, divide the cash flow by (1 + required return)^year, not by (1 + required return × year).' });
      ov((i) => `${cf(i)}/(1+${k})`, { id: 'no-exponent',
        why: 'You divided every cash flow by (1 + required return) only once. A cash flow that comes later must be discounted once for every year: use the year as the power.',
        fix: 'In every year, divide the cash flow by (1 + required return)^year.' });
      ov((i) => `${cf(i)}/(1+${k})^${i + 1}`, { id: 'exponent-one-too-many',
        why: 'You discounted every cash flow one year too many (the power is the year + 1). A cash flow of year t is divided by (1 + required return) to the power t.',
        fix: 'In every year, use the year of the cash flow as the power.' });
      ov((i) => `${cf(i)}/(1+${+(kv * 100).toFixed(6)})^${i}`, { id: 'percent-as-whole',
        why: 'You typed the required return as a whole number (for example 12 instead of 12%), so the discount factor is far too big and the discounted cash flows almost vanish.',
        fix: 'Use the rate cell, or type the rate with a % sign.' });
      add({ id: 'disc-twice', ...withH({ [fT]: `=${cf(tdy)}/(1+${k})^${tdy}/(1+${k})^${tdy}` }, fT),
        why: 'You discounted the cash flow of this year twice (you divided by the discount factor two times). Divide by (1 + required return) to the power of the year only once.',
        fix: 'Divide the cash flow once by (1 + required return)^year.' });
      for (let i = 1; i <= tdy; i++) add({ id: 'no-brackets-y' + i, ...withH({ ['F' + row(i)]: `=${cf(i)}/1+${k}^${i}` }, 'F' + row(i)),
        why: 'The brackets around (1 + required return) are missing. Without them the spreadsheet divides by 1 and then adds the rate to the power of the year, so nothing is discounted.',
        fix: 'Write the cash flow / (1 + required return)^year, with the brackets.' });
      if (tdy >= 2) add({ id: 'disc-year2-exponent-one', ...withH({ ['F' + row(2)]: `=${cf(2)}/(1+${k})^1` }, 'F' + row(2)),
        why: 'You discounted the year-2 cash flow only one year (power 1). A cash flow of year t is divided by (1 + required return) to the power t, so here the power is 2.',
        fix: 'Use the year of the cash flow as the power.' });
      add({ id: 'discount-cost', ...withH({ ['F' + r0]: `=${cf(0)}/(1+${k})` }, 'F' + r0),
        why: 'You discounted the year-0 cost too. The cost is paid today, so it is already in today\'s money and is not discounted.',
        fix: 'Keep the year-0 cost as it is (divide by nothing, or by (1 + required return)^0).' });
      // ---- discounted running total (column G)
      const gT = 'G' + row(tdy - 1);
      if (tdy >= 2) add({ id: 'disc-running-of-totals', ...withH((() => { const o = {}; for (let i = 1; i <= tdy; i++) o['G' + row(i)] = `=D${row(i)}/(1+${k})^${i}`; return o; })(), gT),
        why: 'You discounted the running total instead of each cash flow. Every cash flow must be discounted with its own year first; then add the discounted cash flows up.',
        fix: 'Discounted running total = last year\'s discounted running total + this year\'s discounted cash flow.' });
      add({ id: 'disc-cost-left-out', ...withH({ ['G' + r0]: '=0' }, 'G' + r0),
        why: 'You started the discounted running total at zero and left out the cost. It must start with the (negative) cost.',
        fix: 'Start the discounted running total with the year-0 cash flow.' });
      if (tdy >= 2) add({ id: 'disc-cf-twice', ...withH({ ['G' + row(2)]: `=G${r1}+F${row(2)}+F${r1}` }, 'G' + row(2)),
        why: 'You added a discounted cash flow a second time in the discounted running total. Each year only adds its own discounted cash flow to last year\'s total.',
        fix: 'Discounted running total = last year\'s discounted running total + this year\'s discounted cash flow.' });
    }
    // ---- running total (column D)
    if (ty > 0) {
      add({ id: 'cost-left-out', ...withE({ ['D' + r0]: '=0' }, 'D' + r0),
        why: 'You started the running total at zero and left out the cost. The running total must start with the (negative) cost of the investment.',
        fix: 'Start the running total with the year-0 cash flow.' });
      add({ id: 'cost-positive', ...withE({ ['D' + r0]: `=-${cf(0)}` }, 'D' + r0),
        why: 'You entered the cost as a positive number. The cost is cash going out, so the running total must start negative.',
        fix: 'Start the running total with the year-0 cash flow as it is (negative).' });
      add({ id: 'cost-twice', ...withE({ ['D' + r1]: `=D${r0}+${cf(1)}+${cf(0)}` }, 'D' + r1),
        why: 'You added the cost a second time in the running total. The cost is in the year-0 total already; each later year only adds its own cash flow.',
        fix: 'Running total = last year\'s running total + this year\'s cash flow.' });
      if (last >= 3 && num(cf(3)) !== num(cf(2))) add({ id: 'running-total-wrong-row', ...withE({ ['D' + row(2)]: `=D${r1}+${cf(3)}` }, 'D' + row(2)),
        why: 'In the running total of year 2 you added the cash flow of year 3. Each year must add its own cash flow, from the same row.',
        fix: 'Running total = last year\'s running total + this year\'s cash flow (same row).' });
    }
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
