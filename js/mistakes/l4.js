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
  // <lib npv-operating>
'npv-operating': function lib(ex, d, ref) {
    const cost = d.at(/Equipment cost/), rev = d.at(/Revenue per year/), cc = d.at(/Cash costs/), yrs = d.at(/Years/), resale = d.at(/Resale value/), r = d.at(/Return on similar/);
    const pv = `-PV(${r},${yrs},D1,${resale})`;
    const fxPV = 'Discount every yearly cash flow and the resale value back to today with the return on similar businesses: =-PV(return, years, yearly cash flow, resale value).';
    const fxIRR = 'Use RATE with the number of years, the yearly cash flow, minus the equipment cost (money you pay out today) and the resale value at the end.';
    const rv = parseFloat(String(d.raw[r])) / (/%/.test(String(d.raw[r])) ? 100 : 1);
    const L = [];
    const add = (e) => { if (ref.cells[e.step] !== undefined) L.push(e); };
    // ---- D1: the yearly cash flow
    add({ id: 'revenue-as-cash-flow', step: 'D1', wrong: `=${rev}`,
      why: 'You used the revenue as the yearly cash flow. The business also has to pay its cash costs every year, so only revenue minus cash costs is money you really get.',
      fix: 'Yearly cash flow = revenue per year − cash costs per year.' });
    add({ id: 'revenue-plus-costs', step: 'D1', wrong: `=${rev}+${cc}`,
      why: 'You added the cash costs to the revenue. Costs are money going out, so they must be taken away from the revenue.',
      fix: 'Yearly cash flow = revenue per year − cash costs per year.' });
    add({ id: 'cash-flow-grown', step: 'D1', wrong: `=(${rev}-${cc})*(1+${r})`,
      why: 'You grew the yearly cash flow with the return on similar businesses. The question gives the yearly revenue and costs as they are; the return is only for discounting, not for making the cash flow bigger.',
      fix: 'Just take revenue per year − cash costs per year, with no growth factor.' });
    // ---- D2: present value of the business
    add({ id: 'no-discounting', step: 'D2', wrong: `=D1*${yrs}+${resale}`,
      why: 'You added up all the yearly cash flows and the resale value without discounting them. Money that comes in later is worth less today, so each amount must be discounted to today.',
      fix: fxPV });
    add({ id: 'perpetuity', step: 'D2', wrong: `=D1/${r}+${resale}/(1+${r})^${yrs}`,
      why: 'You divided the yearly cash flow by the return, which is the formula for a cash flow that goes on forever (a perpetuity). This business only runs for a limited number of years, so that overstates its value.',
      fix: 'Value the cash flows as an annuity for the given number of years. ' + fxPV });
    add({ id: 'fv-not-pv', step: 'D2', wrong: `=FV(${r},${yrs},-D1,-${resale})`,
      why: 'You used FV, which moves the cash flows forward to the end of the last year. For the NPV you need their value today, so you must move them back (discount) with PV.',
      fix: fxPV });
    add({ id: 'discount-once', step: 'D2', wrong: `=(D1*${yrs}+${resale})/(1+${r})`,
      why: 'You added all cash flows up first and then discounted the total for only one year. Each cash flow must be discounted for the number of years until it arrives, the later ones more.',
      fix: fxPV });
    add({ id: 'resale-left-out', step: 'D2', wrong: `=-PV(${r},${yrs},D1)`,
      why: 'You left the resale value out of the present value. Selling the equipment at the end is also money you get, so it belongs in the value of the business.',
      fix: 'Put the resale value as the last argument (fv) of PV: =-PV(return, years, yearly cash flow, resale value).' });
    add({ id: 'resale-not-discounted', step: 'D2', wrong: `=-PV(${r},${yrs},D1)+${resale}`,
      why: 'You added the resale value as it is, without discounting it. It only comes in at the end of the last year, so it is worth less today.',
      fix: 'Put the resale value inside PV as the fv argument, so it is discounted with the rest: =-PV(return, years, yearly cash flow, resale value).' });
    add({ id: 'resale-twice', step: 'D2', wrong: `=${pv}+${resale}`,
      why: 'The resale value is already inside PV (the last argument). Adding it once more counts it twice.',
      fix: 'Use only =-PV(return, years, yearly cash flow, resale value), with nothing added after it.' });
    add({ id: 'resale-wrong-sign', step: 'D2', wrong: `=-PV(${r},${yrs},D1,-${resale})`,
      why: 'You gave the resale value a minus sign inside PV, so it is treated as money you pay at the end. The yearly cash flow and the resale value are both money you get, so they need the same sign.',
      fix: 'Give the yearly cash flow and the resale value the same sign: =-PV(return, years, yearly cash flow, resale value).' });
    add({ id: 'cost-as-resale', step: 'D2', wrong: `=-PV(${r},${yrs},D1,${cost})`,
      why: 'You put the equipment cost where the resale value belongs. At the end you get only the resale value, not the price you paid.',
      fix: 'Use the resale value as the last argument of PV.' });
    add({ id: 'cost-in-fv', step: 'D3', wrong: '=D2', over: { D2: `=-PV(${r},${yrs},D1,${resale}-${cost})`, D3: '=D2' },
      why: 'You took the equipment cost away from the resale value inside PV. Then the cost is discounted as if you paid it at the end, but you pay it today, so it must not be discounted.',
      fix: 'Keep only the resale value inside PV, and subtract the full equipment cost afterwards: NPV = present value − equipment cost.' });
    add({ id: 'extra-year-discount', step: 'D2', wrong: `=${pv}/(1+${r})`,
      why: 'You divided by (1 + return) once more. PV already discounts every cash flow to today, so this discounts them one year too many.',
      fix: 'Use the result of PV as it is: =-PV(return, years, yearly cash flow, resale value).' });
    add({ id: 'one-year-short', step: 'D2', wrong: `=-PV(${r},${yrs}-1,D1,${resale})`,
      why: 'You used one year less than the life of the business. The business brings cash flows in every year of its life, and the resale value comes at the end of the last year.',
      fix: 'Use the number of years from the question as nper in PV.' });
    add({ id: 'pv-type-begin', step: 'D2', wrong: `=-PV(${r},${yrs},D1,${resale},1)`,
      why: 'You added type 1 to PV, which means the cash flows arrive at the start of each year. Here they come at the end of each year, which is what PV assumes when you leave the type out.',
      fix: 'Leave out the last argument (type): =-PV(return, years, yearly cash flow, resale value).' });
    add({ id: 'rate-whole-number', step: 'D2', wrong: `=-PV(${+(rv * 100).toFixed(6)},${yrs},D1,${resale})`,
      why: 'You typed the return as a whole number (10 instead of 10%). PV then discounts with 1000% per year, so the present value is almost nothing.',
      fix: 'Use the return cell itself (a percentage), or type it with the % sign.' });
    add({ id: 'pv-sign', step: 'D2', wrong: `=PV(${r},${yrs},D1,${resale})`,
      why: 'You left out the minus in front of PV. Excel gives the present value of money you receive as a negative number, so without the minus your value of the business is negative.',
      fix: 'Put a minus in front: =-PV(return, years, yearly cash flow, resale value).' });
    // ---- D3: NPV
    add({ id: 'cost-not-subtracted', step: 'D3', wrong: '=D2',
      why: 'You stopped at the present value of the business. NPV also takes away what you pay today for the equipment.',
      fix: 'NPV = present value of the business − equipment cost.' });
    add({ id: 'cost-twice', step: 'D3', wrong: `=D2-${cost}-${cost}`,
      why: 'You subtracted the equipment cost twice. You pay for the equipment only once, today.',
      fix: 'Subtract the equipment cost once: NPV = present value − equipment cost.' });
    add({ id: 'cost-added', step: 'D3', wrong: `=D2+${cost}`,
      why: 'You added the equipment cost instead of subtracting it. The cost is money you pay out, so it lowers the NPV.',
      fix: 'NPV = present value − equipment cost.' });
    // ---- D4: IRR
    add({ id: 'irr-simple-return', step: 'D4', wrong: `=(D1*${yrs}+${resale}-${cost})/${cost}`,
      why: 'You worked out the total profit divided by the cost. That is a return over the whole life, not per year, and it ignores when the money comes in. The IRR is the yearly rate at which the NPV is zero.',
      fix: fxIRR });
    add({ id: 'irr-is-required-return', step: 'D4', wrong: `=${r}`,
      why: 'You gave the return on similar businesses as the IRR. That rate is only what you compare the IRR with; the IRR is the rate this project itself earns, where its NPV becomes zero.',
      fix: fxIRR });
    add({ id: 'irr-npv-over-cost', step: 'D4', wrong: `=D3/${cost}`,
      why: 'You divided the NPV by the cost. That is a profitability measure, not the IRR. The IRR is the discount rate at which the NPV is exactly zero.',
      fix: fxIRR });
    add({ id: 'irr-no-resale', step: 'D4', wrong: `=RATE(${yrs},D1,-${cost})`,
      why: 'You left the resale value out of RATE. The money you get from selling the equipment at the end is part of what the project earns, so the IRR must include it.',
      fix: 'Add the resale value as the fv argument: =RATE(years, yearly cash flow, −equipment cost, resale value).' });
    add({ id: 'irr-resale-sign', step: 'D4', wrong: `=RATE(${yrs},D1,-${cost},-${resale})`,
      why: 'You gave the resale value a minus sign in RATE, so it is treated as money you pay at the end. It is money you get, like the yearly cash flow, so it needs the same (positive) sign.',
      fix: fxIRR });
    add({ id: 'irr-no-payment', step: 'D4', wrong: `=RATE(${yrs},0,-${cost},${resale})`,
      why: 'You put 0 as the yearly payment in RATE, so the yearly cash flows are missing and only the resale value is compared with the cost.',
      fix: 'Put the yearly cash flow as pmt: =RATE(years, yearly cash flow, −equipment cost, resale value).' });
    return L;
  },
  // </lib npv-operating>
  // <lib npv-irr>
'npv-irr': function lib(ex, d, ref) {
    const yrs = ex.data.map((r, i) => [String(r[0]), i + 1]).filter(([l]) => /^Year \d+$/.test(l)).map(([, i]) => 'B' + i);
    const k = d.at(/Required return/), cf0 = yrs[0], cf1 = yrs[1], last = yrs[yrs.length - 1], T = yrs.length - 1;
    const kRaw = String(d.raw[k]), kv = parseFloat(kRaw) / (/%/.test(kRaw) ? 100 : 1);
    const npv = `NPV(${k},${cf1}:${last})`;
    const term = (t, p = t) => `${yrs[t]}/(1+${k})^${p}`;
    const fxN = 'Use =NPV(required return, year 1 cash flow : last cash flow) + the year 0 cash flow. NPV discounts each cash flow by its own number of years; the year 0 cost is already today\'s money, so add it outside NPV.';
    const fxI = 'Use =IRR(year 0 cash flow : last cash flow), with the cost (negative) and all later cash flows in the range.';
    const L = [];
    const add = (e) => { if (ref.cells[e.step] !== undefined) L.push(e); };
    // ---- D1: NPV
    add({ id: 'no-discounting', step: 'D1', wrong: `=SUM(${cf1}:${last})+${cf0}`,
      why: 'You added the cash flows up without discounting them. Money that comes in later is worth less than money today, so each cash flow must be discounted to today before you add them.',
      fix: fxN });
    add({ id: 'cost-sign', step: 'D1', wrong: `=${npv}-${cf0}`,
      why: 'You subtracted the year 0 cash flow, but it is already a negative number. Minus a negative number adds it, so the cost is counted as money you get.',
      fix: 'Add the year 0 cash flow as it is (it is negative): =NPV(...) + year 0 cash flow.' });
    add({ id: 'cost-left-out', step: 'D1', wrong: `=${npv}`,
      why: 'You stopped at the present value of the later cash flows. The NPV must also include the cost you pay today (the year 0 cash flow).',
      fix: 'Add the year 0 cash flow after the NPV function: =NPV(...) + year 0 cash flow.' });
    add({ id: 'cost-inside-npv', step: 'D1', wrong: `=NPV(${k},${cf0}:${last})`,
      why: 'You put the year 0 cost inside the NPV range. Excel\'s NPV treats the first number in the range as coming after one year, so the cost is discounted one year and all other cash flows one year too many.',
      fix: 'Start the NPV range at year 1 and add the year 0 cash flow outside: =NPV(rate, year 1 : last year) + year 0.' });
    add({ id: 'cost-discounted', step: 'D1', wrong: `=${npv}+${cf0}/(1+${k})`,
      why: 'You discounted the year 0 cost. It is paid today, so it is already worth its full amount today and must not be discounted.',
      fix: 'Add the year 0 cash flow as it is: =NPV(...) + year 0 cash flow.' });
    add({ id: 'cost-grown', step: 'D1', wrong: `=${npv}+${cf0}*(1+${k})`,
      why: 'You multiplied the year 0 cost by (1 + required return). The cost is paid today, so it neither grows nor gets discounted.',
      fix: 'Add the year 0 cash flow as it is: =NPV(...) + year 0 cash flow.' });
    add({ id: 'annuity-average', step: 'D1', wrong: `=PV(${k},${T},-AVERAGE(${cf1}:${last}))+${cf0}`,
      why: 'You used PV with the average cash flow, as if every year brought the same amount. The cash flows are different each year, and big early cash flows are worth more than big late ones, so the average gives a wrong value.',
      fix: 'Discount each year\'s own cash flow. ' + fxN });
    add({ id: 'perpetuity', step: 'D1', wrong: `=${cf1}/${k}+${cf0}`,
      why: 'You divided the first cash flow by the required return, which is the value of a cash flow that goes on forever (a perpetuity). This project ends after a few years and its cash flows change, so that formula does not fit.',
      fix: fxN });
    add({ id: 'discount-once', step: 'D1', wrong: `=SUM(${cf1}:${last})/(1+${k})+${cf0}`,
      why: 'You added up all later cash flows and discounted the total for one year only, as if all of it came in year 1. Each cash flow must be discounted for the number of years until it arrives.',
      fix: fxN });
    add({ id: 'simple-interest', step: 'D1', wrong: `=${cf0}${yrs.slice(1).map((c, i) => `+${c}/(1+${i + 1}*${k})`).join('')}`,
      why: 'You discounted with simple interest: (1 + years × rate). Discounting must be compound: each year the money is divided by (1 + rate) again, so use (1 + rate) to the power of the year.',
      fix: 'Divide each cash flow by (1 + rate)^year, or use ' + fxN });
    if (T >= 2) add({ id: 'last-not-discounted', step: 'D1', wrong: `=NPV(${k},${cf1}:${yrs[T - 1]})+${last}+${cf0}`,
      why: 'You added the last cash flow at its full amount without discounting it. It comes in the last year, so it must be discounted for all those years like the others.',
      fix: 'Keep the last year inside the NPV range. ' + fxN });
    if (T >= 2) add({ id: 'last-power-short', step: 'D1', wrong: `=${cf0}${yrs.slice(1).map((c, i) => `+${c}/(1+${k})^${i + 1 === T ? T - 1 : i + 1}`).join('')}`,
      why: 'You discounted the last cash flow with the power of the year before. A cash flow in year t must be divided by (1 + rate) to the power t.',
      fix: 'Give each cash flow the power of its own year, or use ' + fxN });
    if (T >= 2) add({ id: 'power-bracket', step: 'D1', wrong: `=${cf0}${yrs.slice(1).map((c, i) => i + 1 === 2 ? `+${c}/(1+${k}^2)` : `+${term(i + 1)}`).join('')}`,
      why: 'In the year 2 term the bracket is in the wrong place: you wrote 1+rate^2, so only the rate is squared. The whole (1 + rate) must be raised to the power.',
      fix: 'Write the discount as (1+rate)^2, with the brackets around 1+rate, or use ' + fxN });
    if (T >= 2) add({ id: 'first-year-left-out', step: 'D1', wrong: `=NPV(${k},${yrs[2]}:${last})+${cf0}`,
      why: 'Your NPV range starts at year 2, so the year 1 cash flow is missing. Excel also treats the first cell in the range as year 1, so all the other years are discounted one year too little.',
      fix: 'The NPV range must start at year 1 and end at the last year. ' + fxN });
    add({ id: 'extra-discount', step: 'D1', wrong: `=${npv}/(1+${k})+${cf0}`,
      why: 'You divided the result of NPV by (1 + rate) once more. NPV already discounts each cash flow to today, so this discounts everything one year too many.',
      fix: fxN });
    add({ id: 'last-twice', step: 'D1', wrong: `=${npv}+${cf0}+${term(T)}`,
      why: 'You added the discounted last cash flow again after the NPV. It is already inside the NPV range, so now it counts twice.',
      fix: fxN });
    add({ id: 'rate-whole-number', step: 'D1', wrong: `=NPV(${+(kv * 100).toFixed(6)},${cf1}:${last})+${cf0}`,
      why: 'You typed the required return as a whole number (13 instead of 13%). NPV then discounts with 1300% per year, so the later cash flows are worth almost nothing.',
      fix: 'Use the required return cell (a percentage), or type the rate with the % sign.' });
    add({ id: 'rounded-factors', step: 'D1', wrong: `=${cf0}${yrs.slice(1).map((c, i) => `+${c}*ROUND(1/(1+${k})^${i + 1},2)`).join('')}`,
      why: 'You rounded the discount factors to two decimals before multiplying. Each factor is multiplied by a large cash flow, so the small rounding errors become a noticeable error in the NPV.',
      fix: 'Do not round in between: use the full discount factor 1/(1+rate)^year, or ' + fxN });
    // ---- D2: IRR
    add({ id: 'irr-is-required-return', step: 'D2', wrong: `=${k}`,
      why: 'You gave the required return as the IRR. The required return is what the project must earn; the IRR is what it really earns: the rate at which its NPV is zero. You compare the two to decide.',
      fix: fxI });
    add({ id: 'irr-accounting-return', step: 'D2', wrong: `=AVERAGE(${cf1}:${last})/(-${cf0})`,
      why: 'You divided the average cash flow by the cost. That rule of thumb ignores when the money comes in and that the cost must be paid back. The IRR is the discount rate at which the NPV is zero.',
      fix: fxI });
    add({ id: 'irr-payback', step: 'D2', wrong: `=-${cf0}/AVERAGE(${cf1}:${last})`,
      why: 'You divided the cost by the average cash flow. That gives a number of years (a payback time), not a rate of return.',
      fix: fxI });
    add({ id: 'irr-rate-average', step: 'D2', wrong: `=RATE(${T},AVERAGE(${cf1}:${last}),${cf0})`,
      why: 'You used RATE with the average cash flow. RATE assumes the same payment every year; here the cash flows differ, and when the big ones come matters for the IRR.',
      fix: 'IRR works with uneven cash flows. ' + fxI });
    add({ id: 'irr-is-npv', step: 'D2', wrong: '=D1',
      why: 'You copied the NPV into the IRR cell. The NPV is an amount of money; the IRR is a rate (a percentage): the discount rate at which the NPV becomes zero.',
      fix: fxI });
    if (T >= 2) add({ id: 'irr-last-left-out', step: 'D2', wrong: `=IRR(${cf0}:${yrs[T - 1]})`,
      why: 'Your IRR range stops one year early, so the last cash flow is missing. The IRR must use all cash flows of the project.',
      fix: fxI });
    add({ id: 'irr-plus-required', step: 'D2', wrong: `=IRR(${cf0}:${last})+${k}`,
      why: 'You added the required return to the IRR. The IRR is already the project\'s own rate of return; you only compare it with the required return, you do not add them.',
      fix: fxI });
    add({ id: 'irr-minus-required', step: 'D2', wrong: `=IRR(${cf0}:${last})-${k}`,
      why: 'You subtracted the required return from the IRR. That difference is not asked; the IRR itself is the answer, and you compare it with the required return to decide.',
      fix: fxI });
    return L;
  },
  // </lib npv-irr>
  // <lib npv-capm>
'npv-capm': function lib(ex, d, ref) {
    const beta = d.at(/Beta/), rf = d.at(/Risk-free/);
    const hasRm = d.has(/Expected market return/), Rm = hasRm ? d.at(/Expected market/) : null;
    const P = hasRm ? `(${Rm}-${rf})` : d.at(/Market risk premium/);
    const num = (c) => { const r = String(d.raw[c]); return parseFloat(r) / (/%/.test(r) ? 100 : 1); };
    const kv = num(rf) + num(beta) * (hasRm ? num(Rm) - num(rf) : num(P));
    const ys = [];
    for (let i = 1; i <= d.rows; i++) if (/^Year \d+$/.test(d.label('B' + i))) ys.push('B' + i);
    const y0 = ys[0], y1 = ys[1], yN = ys[ys.length - 1], T = ys.length - 1;
    const npv = `NPV(D1,${y1}:${yN})`;
    const prem = hasRm ? 'the market risk premium (expected market return minus the risk-free rate)' : 'the market risk premium';
    const fxR = hasRm
      ? 'Discount rate (CAPM) = risk-free rate + beta × (expected market return − risk-free rate).'
      : 'Discount rate (CAPM) = risk-free rate + beta × market risk premium.';
    const fxN = 'Use =NPV(discount rate, year 1 cash flow : last cash flow) + the year 0 cash flow. The year 0 cost is paid today, so it goes outside NPV and is not discounted.';
    const pw = (f) => `=${y0}${ys.slice(1).map((c, i) => `+${c}/${f(i + 1)}`).join('')}`;
    const L = [];
    const add = (e) => { if (ref.cells[e.step] !== undefined) L.push(e); };
    // ---- D1: the CAPM discount rate
    add({ id: 'rf-only', step: 'D1', wrong: `=${rf}`,
      why: 'You used the risk-free rate as the discount rate. The project is risky, so the owners want more than a safe return: CAPM adds a risk premium of beta times ' + prem + '.',
      fix: fxR });
    if (!hasRm) add({ id: 'premium-only', step: 'D1', wrong: `=${P}`,
      why: 'You used only the market risk premium. CAPM starts from the risk-free rate and adds beta times the premium; the premium alone is neither.',
      fix: fxR });
    if (hasRm) add({ id: 'market-return-only', step: 'D1', wrong: `=${Rm}`,
      why: 'You used the expected market return as the discount rate. That fits only a project with beta 1. CAPM adjusts for this project\'s own risk with its beta.',
      fix: fxR });
    if (hasRm) add({ id: 'market-not-minus-rf', step: 'D1', wrong: `=${rf}+${beta}*${Rm}`,
      why: 'You multiplied beta by the expected market return. Beta must multiply the market risk PREMIUM, which is the market return minus the risk-free rate; otherwise the risk-free rate is counted twice.',
      fix: fxR });
    if (hasRm) add({ id: 'premium-reversed', step: 'D1', wrong: `=${rf}+${beta}*(${rf}-${Rm})`,
      why: 'You took the risk-free rate minus the market return, so the risk premium turns negative. The premium is the expected market return minus the risk-free rate.',
      fix: fxR });
    add({ id: 'no-beta', step: 'D1', wrong: `=${rf}+${P}`,
      why: 'You added the full market risk premium without multiplying it by beta. Beta says how risky these shares are compared with the market, so the premium must be scaled by beta.',
      fix: fxR });
    add({ id: 'no-rf', step: 'D1', wrong: `=${beta}*${P}`,
      why: 'You left out the risk-free rate. Beta times the premium is only the extra return for risk; it comes on top of the risk-free rate.',
      fix: fxR });
    add({ id: 'beta-times-rf', step: 'D1', wrong: `=${beta}*${rf}`,
      why: 'You multiplied beta by the risk-free rate. Beta belongs to the risk premium, not to the safe rate; the risk-free rate is added as it is.',
      fix: fxR });
    add({ id: 'divide-by-beta', step: 'D1', wrong: `=${rf}+${P}/${beta}`,
      why: 'You divided the premium by beta. Beta tells how many times the market risk the shares carry, so you must MULTIPLY the premium by beta.',
      fix: fxR });
    add({ id: 'beta-times-all', step: 'D1', wrong: `=(${rf}+${P})*${beta}`,
      why: 'You multiplied the risk-free rate by beta too. Only the risk premium is scaled by beta; the risk-free rate is added on its own.',
      fix: fxR });
    add({ id: 'bracket-rf-beta', step: 'D1', wrong: `=(${rf}+${beta})*${P}`,
      why: 'Your bracket adds the risk-free rate to beta before multiplying by the premium. Beta must multiply only the premium; then add the risk-free rate.',
      fix: 'Write it without that bracket: risk-free rate + beta*premium (Excel multiplies before it adds). ' + fxR });
    add({ id: 'beta-as-premium', step: 'D1', wrong: `=${rf}+${beta}`,
      why: 'You added beta to the risk-free rate. Beta is not a rate, it is a risk measure that multiplies the market risk premium.',
      fix: fxR });
    if (!hasRm) add({ id: 'rf-premium-swapped', step: 'D1', wrong: `=${P}+${beta}*${rf}`,
      why: 'You swapped the risk-free rate and the market risk premium. Beta multiplies the premium, and the risk-free rate is added on its own.',
      fix: fxR });
    add({ id: 'rf-twice', step: 'D1', wrong: `=${rf}+${rf}+${beta}*${P}`,
      why: 'You added the risk-free rate twice. CAPM has it only once: risk-free rate plus beta times the premium.',
      fix: fxR });
    add({ id: 'rate-rounded', step: 'D1', wrong: `=ROUND(${rf}+${beta}*${P},2)`,
      why: 'You rounded the discount rate to a whole percent. The NPV is sensitive to the rate, so the rounding changes the NPV; keep the full rate.',
      fix: 'Do not round the rate. ' + fxR });
    add({ id: 'rate-whole-number', step: 'D1', wrong: `=${+(kv * 100).toFixed(6)}`,
      why: 'You typed the discount rate as a whole number of percent. Excel then reads it as that many times 100%, so the NPV discounts the cash flows almost to nothing.',
      fix: 'Let Excel compute the rate from the cells, or type it with the % sign. ' + fxR });
    // ---- D2: the NPV
    add({ id: 'no-discounting', step: 'D2', wrong: `=${ys.join('+')}`,
      why: 'You added the cash flows without discounting them. Money that comes later is worth less today, so each later cash flow must be divided by (1 + discount rate) for each year until it comes.',
      fix: fxN });
    add({ id: 'cost-sign', step: 'D2', wrong: `=${npv}-${y0}`,
      why: 'You subtracted the year 0 cash flow, but it is already negative. Minus a negative number adds it, so the cost becomes money you get.',
      fix: 'Add the year 0 cash flow as it is (it is negative). ' + fxN });
    add({ id: 'cost-left-out', step: 'D2', wrong: `=${npv}`,
      why: 'You only have the present value of the later cash flows. The NPV must also include the cost paid today (the year 0 cash flow).',
      fix: fxN });
    add({ id: 'cost-twice', step: 'D2', wrong: `=${npv}+${y0}+${y0}`,
      why: 'You added the year 0 cost twice. The project costs that amount only once.',
      fix: fxN });
    add({ id: 'rf-as-discount', step: 'D2', wrong: `=NPV(${rf},${y1}:${yN})+${y0}`,
      why: 'You discounted with the risk-free rate instead of the CAPM rate you worked out. The project is as risky as the firm, so it must be discounted with the return the owners require.',
      fix: 'Use your discount rate cell inside NPV. ' + fxN });
    add({ id: 'simple-interest', step: 'D2', wrong: pw((t) => `(1+D1*${t})`),
      why: 'You discounted with simple interest (1 + rate × years). Discounting is compound: a cash flow in year t is divided by (1 + rate) to the power t.',
      fix: fxN });
    add({ id: 'perpetuity', step: 'D2', wrong: `=${y0}+${y1}/D1`,
      why: 'You divided the first cash flow by the rate, which is the value of a cash flow that goes on forever (a perpetuity). This project only has a few cash flows, each discounted for its own year.',
      fix: fxN });
    if (T >= 2) add({ id: 'last-not-discounted', step: 'D2', wrong: `=${y0}+NPV(D1,${y1}:${ys[T - 1]})+${yN}`,
      why: 'You added the last cash flow at its full amount. It comes years from now, so it must be discounted like the others.',
      fix: fxN });
    if (T >= 2) add({ id: 'last-left-out', step: 'D2', wrong: `=${y0}+NPV(D1,${y1}:${ys[T - 1]})`,
      why: 'You left the last cash flow out. The NPV must include every cash flow of the project, up to the last year.',
      fix: fxN });
    if (T >= 2) add({ id: 'cost-with-year1', step: 'D2', wrong: `=(${y0}+${y1})/(1+D1)${ys.slice(2).map((c, i) => `+${c}/(1+D1)^${i + 2}`).join('')}`,
      why: 'You added the year 0 cost to the year 1 cash flow and discounted them together. The cost is paid today, so it must not be discounted.',
      fix: fxN });
    add({ id: 'range-starts-at-cost', step: 'D2', wrong: `=NPV(D1,${y0}:${ys[T - 1]})+${y0}`,
      why: 'Your NPV range starts at year 0 and stops one year early. The range must hold the later cash flows only (year 1 to the last year); the cost is added outside.',
      fix: fxN });
    add({ id: 'cost-inside-npv', step: 'D2', wrong: `=NPV(D1,${y0}:${yN})`,
      why: 'You put the year 0 cost inside the NPV range. Excel\'s NPV treats the first cell as coming after one year, so the cost is discounted and every other cash flow is discounted one year too many.',
      fix: fxN });
    add({ id: 'cost-inside-and-added', step: 'D2', wrong: `=NPV(D1,${y0}:${yN})+${y0}`,
      why: 'Your NPV range starts at year 0, so the cost is inside NPV (discounted, and every cash flow is pushed one year later) and you added it once more outside.',
      fix: 'Start the NPV range at year 1. ' + fxN });
    add({ id: 'extra-discount', step: 'D2', wrong: `=${npv}/(1+D1)+${y0}`,
      why: 'You divided the result of NPV by (1 + rate) once more. NPV already discounts every cash flow to today, so this is one year too many.',
      fix: fxN });
    if (T >= 2) add({ id: 'last-power-too-high', step: 'D2', wrong: pw((t) => `(1+D1)^${t === T ? T + 1 : t}`),
      why: 'You discounted the last cash flow with one power too many. A cash flow in year t is divided by (1 + rate) to the power t.',
      fix: fxN });
    if (T >= 2) add({ id: 'last-power-short', step: 'D2', wrong: pw((t) => `(1+D1)^${t === T ? T - 1 : t}`),
      why: 'You discounted the last cash flow for one year too few. A cash flow in year t is divided by (1 + rate) to the power t.',
      fix: fxN });
    if (T >= 2) add({ id: 'same-power-all', step: 'D2', wrong: pw(() => `(1+D1)^${T}`),
      why: 'You discounted every cash flow with the power of the last year. Earlier cash flows come sooner, so each one gets the power of its own year.',
      fix: fxN });
    add({ id: 'rounded-factor', step: 'D2', wrong: `=${y0}${ys.slice(1).map((c, i) => `+${c}*ROUND(1/(1+D1),2)^${i + 1}`).join('')}`,
      why: 'You rounded the discount factor 1/(1 + rate) to two decimals. It multiplies large cash flows, and is raised to a power, so the small rounding grows into a clear error in the NPV.',
      fix: 'Do not round in between. ' + fxN });
    return L;
  },
  // </lib npv-capm>
  // <lib aar>
'aar': function lib(ex, d, ref) {
    const inv = d.at(/Investment/), life = d.at(/Life/), profit = d.at(/Profit before/), tax = d.at(/Tax rate/);
    const num = (c) => { const r = String(d.raw[c]); return parseFloat(r) / (/%/.test(r) ? 100 : 1); };
    const tv = num(tax);
    const fxD = 'Straight-line depreciation to zero: yearly depreciation = investment ÷ life in years.';
    const fxN = 'Net income per year = (profit before depreciation and tax − yearly depreciation) × (1 − tax rate).';
    const fxB = 'The book value falls in a straight line from the investment to 0, so the average book value = (investment + 0) ÷ 2.';
    const fxA = 'AAR = net income per year ÷ average book value.';
    const L = [];
    const add = (e) => { if (ref.cells[e.step] !== undefined) L.push(e); };
    // ---- D1: depreciation
    // step D2: the whole cost written off shows in the net income (the D1 number alone is also the investment itself)
    add({ id: 'dep-whole-cost', step: 'D2', wrong: `=(${profit}-${inv})*(1-${tax})`, over: { D1: `=${inv}`, D2: `=(${profit}-D1)*(1-${tax})` },
      why: 'You wrote the whole investment off in one year. Straight-line depreciation spreads it evenly over every year of its life.',
      fix: fxD });
    add({ id: 'dep-after-tax', step: 'D1', wrong: `=${inv}*(1-${tax})/${life}`,
      why: 'You took tax off the depreciation. Depreciation is just the investment spread over the years; tax comes later, on the profit after depreciation.',
      fix: fxD });
    add({ id: 'dep-by-profit', step: 'D1', wrong: `=${inv}/${profit}`,
      why: 'You divided the investment by the profit. Depreciation spreads the investment over the number of years of its life.',
      fix: fxD });
    add({ id: 'dep-one-year-short', step: 'D1', wrong: `=${inv}/(${life}-1)`,
      why: 'You spread the investment over one year less than its life. It is depreciated over all the years of its life, down to zero at the end of the last year.',
      fix: fxD });
    add({ id: 'dep-percent', step: 'D1', wrong: `=${inv}*${+tv.toFixed(6)}`,
      why: 'You took a fixed percentage of the investment as depreciation (like a reducing-balance method). The question says straight-line to zero: the same amount every year, the investment divided by the life.',
      fix: fxD });
    // ---- D2: net income
    add({ id: 'no-tax', step: 'D2', wrong: `=${profit}-D1`,
      why: 'You did not take the tax off. Net income is the profit after depreciation AND after tax.',
      fix: fxN });
    add({ id: 'no-depreciation', step: 'D2', wrong: `=${profit}*(1-${tax})`,
      why: 'You did not subtract the depreciation. In accounting, the cost of the shop is charged as depreciation every year, so it lowers the profit before tax is worked out.',
      fix: fxN });
    add({ id: 'profit-as-income', step: 'D2', wrong: `=${profit}`,
      why: 'You used the profit before depreciation and tax as the net income. The AAR uses the accounting net income, so depreciation and tax must still come off.',
      fix: fxN });
    add({ id: 'tax-before-dep', step: 'D2', wrong: `=${profit}*(1-${tax})-D1`,
      why: 'You took the tax off before subtracting the depreciation. Depreciation is subtracted first, because tax is paid only on the profit that is left after depreciation.',
      fix: fxN });
    add({ id: 'income-times-tax', step: 'D2', wrong: `=(${profit}-D1)*${tax}`,
      why: 'You multiplied the profit by the tax rate, which gives the tax paid, not what is left. The net income is the profit times (1 − tax rate).',
      fix: fxN });
    add({ id: 'income-all-years', step: 'D2', wrong: `=(${profit}-D1)*(1-${tax})*${life}`,
      why: 'You added the net income of all years together. The question asks for the yearly net income, and the AAR uses the average yearly income.',
      fix: 'Do not multiply by the life. ' + fxN });
    add({ id: 'income-per-life', step: 'D2', wrong: `=(${profit}-D1)*(1-${tax})/${life}`,
      why: 'You divided the net income by the life. The profit given is already per year, so the net income is already a yearly amount.',
      fix: 'Do not divide by the life. ' + fxN });
    add({ id: 'dep-twice', step: 'D2', wrong: `=(${profit}-2*D1)*(1-${tax})`,
      why: 'You subtracted the depreciation twice. Each year only one year\'s depreciation is charged.',
      fix: fxN });
    add({ id: 'tax-twice', step: 'D2', wrong: `=(${profit}-D1)*(1-${tax})*(1-${tax})`,
      why: 'You took the tax off twice. The profit is taxed only once.',
      fix: fxN });
    add({ id: 'investment-subtracted', step: 'D2', wrong: `=(${profit}-D1-${inv})*(1-${tax})`,
      why: 'You subtracted the whole investment as well as the depreciation. In accounting, the investment is charged only through the yearly depreciation; subtracting it again counts it twice.',
      fix: fxN });
    add({ id: 'tax-bracket', step: 'D2', wrong: `=(${profit}-D1)*1-${tax}`,
      why: 'The bracket around (1 − tax rate) is missing, so Excel multiplies by 1 and then takes away the tax rate as a tiny number. The profit must be multiplied by the whole (1 − tax rate).',
      fix: 'Put brackets around 1 − tax rate. ' + fxN });
    add({ id: 'tax-whole-number', step: 'D2', wrong: `=(${profit}-D1)*(1-${+(tv * 100).toFixed(6)})`,
      why: 'You typed the tax rate as a whole number (30 instead of 30%), so (1 − tax) becomes a large negative number and the net income is far too negative.',
      fix: 'Use the tax rate cell, or type the rate with the % sign. ' + fxN });
    add({ id: 'subtraction-reversed', step: 'D2', wrong: `=(D1-${profit})*(1-${tax})`,
      why: 'You subtracted the profit from the depreciation, the wrong way round, so the net income has the wrong sign.',
      fix: 'Start from the profit and take the depreciation away. ' + fxN });
    // ---- D3: average book value
    add({ id: 'book-is-dep', step: 'D3', wrong: `=${inv}/${life}`,
      why: 'You divided the investment by the life, which is the yearly depreciation, not the average book value. The book value starts at the investment and falls to 0, so its average is half the investment.',
      fix: fxB });
    add({ id: 'book-full-cost', step: 'D3', wrong: `=${inv}`,
      why: 'You used the full investment as the book value. The book value goes down every year to 0, so on average it is only half of the investment.',
      fix: fxB });
    add({ id: 'book-end-year1', step: 'D3', wrong: `=(${inv}+(${inv}-D1))/2`,
      why: 'You averaged the start value and the value after one year. The average book value is over the whole life: from the investment at the start to 0 at the end.',
      fix: fxB });
    add({ id: 'book-plus-dep', step: 'D3', wrong: `=(${inv}+D1)/2`,
      why: 'You averaged the investment with the yearly depreciation. The two values to average are the book value at the start (the investment) and at the end (0).',
      fix: fxB });
    add({ id: 'book-minus-dep', step: 'D3', wrong: `=(${inv}-D1)/2`,
      why: 'You started from the book value after one year. The average is between the book value at the very start (the full investment) and 0 at the end.',
      fix: fxB });
    add({ id: 'book-after-tax', step: 'D3', wrong: `=${inv}*(1-${tax})/2`,
      why: 'You took tax off the investment. The book value is the investment as it is, minus the depreciation so far; tax plays no part in it.',
      fix: fxB });
    // ---- D4: AAR
    add({ id: 'aar-over-cost', step: 'D4', wrong: `=D2/${inv}`,
      why: 'You divided by the investment. The AAR divides by the AVERAGE book value, which is only half of the investment because it is depreciated to 0.',
      fix: fxA });
    add({ id: 'aar-over-dep', step: 'D4', wrong: '=D2/D1',
      why: 'You divided by the yearly depreciation (the investment ÷ life). The AAR divides the net income by the average book value (the average amount invested).',
      fix: fxA });
    add({ id: 'aar-over-profit', step: 'D4', wrong: `=D2/${profit}`,
      why: 'You divided the net income by the profit before depreciation and tax. That is a profit margin; the AAR compares the net income with the average book value.',
      fix: fxA });
    add({ id: 'aar-pretax', step: 'D4', wrong: `=(${profit}-D1)/D3`,
      why: 'You used the profit before tax in the AAR. The AAR uses the net income, which is after tax.',
      fix: 'Use your net income cell. ' + fxA });
    add({ id: 'aar-dep-added-back', step: 'D4', wrong: '=(D2+D1)/D3',
      why: 'You added the depreciation back to the net income, which makes it a cash flow. The AAR is an accounting measure and uses the net income itself.',
      fix: fxA });
    add({ id: 'aar-over-cost-minus-dep', step: 'D4', wrong: `=D2/(${inv}-D1)`,
      why: 'You divided by the book value after one year. The AAR divides by the average book value over the whole life: (investment + 0) ÷ 2.',
      fix: fxA });
    add({ id: 'aar-inverted', step: 'D4', wrong: '=D3/D2',
      why: 'You divided the book value by the net income, the wrong way round. The AAR is the income as a share of the average book value.',
      fix: fxA });
    return L;
  },
  // </lib aar>
  // <lib crossover>
'crossover': function lib(ex, d, ref) {
    const N = d.rows; // rows 2..N are years 0..N-2
    const num = (c) => { const r = String(d.raw[c]); return parseFloat(r) / (/%/.test(r) ? 100 : 1); };
    const A = (i) => `B${i}`, B = (i) => `C${i}`;
    const rA = `B2:B${N}`, rB = `C2:C${N}`, rD = `D2:D${N}`, rA1 = `B3:B${N}`;
    // the crossover rate in numbers (for a rate a student types in by hand)
    const diff = []; for (let i = 2; i <= N; i++) diff.push(num(A(i)) - num(B(i)));
    const npvAt = (r) => diff.reduce((s, x, t) => s + x / (1 + r) ** t, 0);
    let lo = -0.9, hi = 10, x = NaN;
    if (Math.sign(npvAt(lo)) !== Math.sign(npvAt(hi))) { for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (Math.sign(npvAt(m)) === Math.sign(npvAt(lo))) lo = m; else hi = m; } x = (lo + hi) / 2; }
    const fxR = 'Make a column with the difference of the two plans for every year (plan A − plan B), and take =IRR of that whole column, year 0 to the last year. At that rate the two plans have the same NPV.';
    const fxN = 'NPV of plan A at the crossover rate = plan A\'s year 0 cash flow + NPV(crossover rate, plan A\'s cash flows from year 1 to the last year).';
    const L = [];
    const add = (e) => { if (ref.cells[e.step] !== undefined) L.push(e); };
    const overD = (f) => { const o = {}; for (let i = 2; i <= N; i++) o['D' + i] = f(i); return { step: 'D' + N, over: o, wrong: o['D' + N] }; };
    // ---- the difference column
    add({ id: 'running-total-diff', ...overD((i) => i === 2 ? `=B2-C2` : `=D${i - 1}+B${i}-C${i}`),
      why: 'You made a running total of the differences. The crossover rate needs the difference of each single year (plan A − plan B in that year), not the total so far.',
      fix: 'In each row take only that year\'s plan A cash flow minus that year\'s plan B cash flow. ' + fxR });
    if (N >= 4) add({ id: 'diff-wrong-year', step: 'D4', wrong: '=B4-C3',
      why: 'In one row you subtracted plan B\'s cash flow of the year before. Both cash flows in a row must be from the same year.',
      fix: 'Plan A minus plan B of the same year in every row. ' + fxR });
    if (N >= 4) add({ id: 'diff-adds-previous', step: 'D4', wrong: '=(B4-C4)+(B3-C3)',
      why: 'You added the year before\'s difference to this year\'s difference, so it is counted twice. Each row is only the difference of its own year.',
      fix: 'Plan A minus plan B of that year only. ' + fxR });
    add({ id: 'diff-plus', step: 'D' + N, wrong: `=B${N}+C${N}`,
      why: 'In the last year you added the two plans\' cash flows instead of subtracting them. The crossover rate is the IRR of the DIFFERENCE between the plans.',
      fix: 'Use plan A − plan B in every row. ' + fxR });
    // ---- the crossover rate
    add({ id: 'irr-plan-a', step: 'F2', wrong: `=IRR(${rA})`,
      why: 'You took the IRR of plan A alone. That is the rate where plan A\'s NPV is zero, not the rate where both plans have the SAME NPV. That rate comes from the difference of the two plans.',
      fix: fxR });
    add({ id: 'irr-plan-b', step: 'F2', wrong: `=IRR(${rB})`,
      why: 'You took the IRR of plan B alone. That is where plan B\'s NPV is zero, not where the two plans have the same NPV. The crossover rate is the IRR of the yearly differences between the plans.',
      fix: fxR });
    add({ id: 'average-irrs', step: 'F2', wrong: `=(IRR(${rA})+IRR(${rB}))/2`,
      why: 'You averaged the two plans\' IRRs. There is no reason the crossover rate lies halfway; it is the rate where the NPV of plan A equals the NPV of plan B, which is the IRR of their yearly differences.',
      fix: fxR });
    add({ id: 'irr-minus-irr', step: 'F2', wrong: `=IRR(${rA})-IRR(${rB})`,
      why: 'You subtracted the two IRRs. The subtraction must be done on the cash flows, year by year, before you take the IRR, not on the rates afterwards.',
      fix: fxR });
    const short = diff.slice(0, -1);
    if (N >= 3 && short.some((v) => v > 0) && short.some((v) => v < 0)) add({ id: 'diff-last-left-out', step: 'F2', wrong: `=IRR(D2:D${N - 1})`,
      why: 'Your IRR range stops one year early, so the last year\'s difference is missing. The IRR must use the differences of all years, year 0 to the last year.',
      fix: fxR });
    add({ id: 'irr-both-plans', step: 'F2', wrong: `=IRR(B2:C${N})`,
      why: 'You took the IRR of both plans\' cash flows in one range. That mixes the two plans into one list of cash flows that belongs to no project. The crossover rate is the IRR of the yearly differences, plan A − plan B.',
      fix: fxR });
    add({ id: 'total-return-rule', step: 'F2', wrong: `=SUM(${rA1})/-B2-1`,
      why: 'You divided plan A\'s total cash by its cost and subtracted 1. That is a total return without timing, and it ignores plan B. The crossover rate is the IRR of the yearly differences between the plans.',
      fix: fxR });
    if (isFinite(x)) add({ id: 'rate-rounded', step: 'F2', wrong: `=${Math.round(x * 100) / 100}`,
      why: 'You typed the crossover rate in by hand, rounded. The NPV at the crossover rate is sensitive to the rate, so the rounding makes the NPV wrong; let Excel compute the rate.',
      fix: 'Use the formula, do not type the result: ' + fxR });
    // ---- the NPV at the crossover rate
    add({ id: 'npv-not-discounted', step: 'F3', wrong: `=B2+SUM(${rA1})`,
      why: 'You added plan A\'s later cash flows without discounting them. The NPV at the crossover rate must discount each cash flow with that rate.',
      fix: fxN });
    add({ id: 'npv-cost-left-out', step: 'F3', wrong: `=NPV(F2,${rA1})`,
      why: 'You left out plan A\'s year 0 cost. The NPV is the present value of the later cash flows plus the year 0 cash flow (negative).',
      fix: fxN });
    add({ id: 'npv-cost-sign', step: 'F3', wrong: `=-B2+NPV(F2,${rA1})`,
      why: 'You put a minus in front of the year 0 cash flow, but it is already negative, so the cost became money you get.',
      fix: 'Add the year 0 cash flow as it is. ' + fxN });
    add({ id: 'npv-of-difference', step: 'F3', wrong: `=D2+NPV(F2,D3:D${N})`,
      why: 'You took the NPV of the difference column. At the crossover rate that is always zero, by definition. The question asks for the NPV of a plan itself at that rate.',
      fix: fxN });
    add({ id: 'npv-diff-flows-a-cost', step: 'F3', wrong: `=B2+NPV(F2,D3:D${N})`,
      why: 'You discounted the difference column but added plan A\'s cost. Use the cash flows of one plan (plan A) throughout, not the differences.',
      fix: fxN });
    if (N >= 3) add({ id: 'npv-b-year1', step: 'F3', wrong: `=B2+NPV(F2,C3${N >= 4 ? ',B4:B' + N : ''})`,
      why: 'For year 1 you took plan B\'s cash flow while the rest is plan A. All the cash flows must come from the same plan.',
      fix: fxN });
    add({ id: 'npv-extra-factor', step: 'F3', wrong: `=(B2+NPV(F2,${rA1}))*(1+F2)`,
      why: 'You multiplied the NPV by (1 + rate). The NPV is already the value today; multiplying moves it one year into the future.',
      fix: fxN });
    add({ id: 'npv-both-costs', step: 'F3', wrong: `=B2+C2+NPV(F2,${rA1})`,
      why: 'You added the year 0 cost of both plans. The NPV of plan A only has plan A\'s own cost.',
      fix: fxN });
    add({ id: 'npv-range-from-0', step: 'F3', wrong: `=B2+NPV(F2,${rA})`,
      why: 'Your NPV range starts at year 0. Excel\'s NPV treats the first cell as year 1, so the cost is discounted and counted twice, and every other year is discounted one year too many.',
      fix: 'Start the NPV range at year 1. ' + fxN });
    if (N >= 4) add({ id: 'npv-last-left-out', step: 'F3', wrong: `=B2+NPV(F2,B3:B${N - 1})`,
      why: 'Your NPV range stops one year early, so plan A\'s last cash flow is missing.',
      fix: 'The range must go to the last year. ' + fxN });
    add({ id: 'npv-rate-whole', step: 'F3', wrong: `=B2+NPV(F2*100,${rA1})`,
      why: 'You multiplied the rate by 100, so NPV discounts with thousands of percent and the later cash flows almost vanish. Excel needs the rate as a decimal (a percentage).',
      fix: 'Use the rate cell as it is. ' + fxN });
    if (isFinite(x)) add({ id: 'npv-rate-typed', step: 'F3', wrong: `=B2+NPV(${Math.round(x * 1000) / 1000},${rA1})`,
      why: 'You typed the crossover rate by hand, rounded, instead of using the rate cell. The small rounding changes the NPV.',
      fix: 'Refer to the crossover rate cell. ' + fxN });
    return L;
  },
  // </lib crossover>
  // <lib pi>
'pi': function lib(ex, d, ref) {
    const k = d.at(/Required return/), y0 = d.at(/^Year 0$/);
    const T = ex.data.filter((r) => /^Year \d+$/.test(String(r[0]))).length - 1;
    const cf = (i) => d.at(new RegExp('^Year ' + i + '$'));
    const first = cf(1), last = cf(T), rng = `${first}:${last}`;
    const kn = parseFloat(String(d.raw[k])) * (/%/.test(String(d.raw[k])) ? 1 : 100);
    // long PV formula with the exponent of year j replaced by p(j)
    const longPV = (p) => '=' + Array.from({ length: T }, (_, i) => i + 1).map((j) => p(j) === 0 ? cf(j) : `${cf(j)}/(1+${k})^${p(j)}`).join('+');
    const L = [
      // ---- D1: PV of future cash flows
      { id: 'perpetuity', step: 'D1', wrong: `=${first}/${k}`,
        why: 'You divided the year 1 cash flow by the rate. That is the formula for a perpetuity: the same cash flow every year forever. This project pays different amounts and stops after a few years.',
        fix: 'Discount each future cash flow on its own: NPV(required return, year 1 to the last year).' },
      { id: 'annuity-year1', step: 'D1', wrong: `=PV(${k},${T},-${first})`,
        why: 'You used PV() as if the year 1 cash flow came every year. That is an annuity, but the cash flows here are different each year, so the later ones are valued wrong.',
        fix: 'Use NPV(required return, year 1 to the last year), which discounts each different cash flow.' },
      { id: 'pv-rate-nper-swapped', step: 'D1', wrong: `=PV(${T},${k},-${first})`,
        why: 'In PV() the rate comes first and the number of years second. You swapped them, so the number of years was used as the rate. Also PV() only fits equal cash flows, and these differ every year.',
        fix: 'Use NPV(required return, year 1 to the last year).' },
      { id: 'simple-disc', step: 'D1', wrong: '=' + Array.from({ length: T }, (_, i) => i + 1).map((j) => `${cf(j)}/(1+${j}*${k})`).join('+'),
        why: 'You discounted with simple interest (1 + years × rate). Discounting must be compound: the return is earned on top of earlier returns, so you divide by (1 + rate) to the power of the years.',
        fix: 'Divide each cash flow by (1 + rate)^year, or use NPV(required return, year 1 to the last year).' },
      { id: 'rate-whole', step: 'D1', wrong: `=NPV(${kn},${rng})`,
        why: 'You typed the required return as a whole number instead of a percent, so the cash flows were discounted at a rate a hundred times too high.',
        fix: 'Point to the required return cell (it already holds the percent) instead of typing the number.' },
      { id: 'no-discount', step: 'D1', wrong: `=SUM(${rng})`,
        why: 'You added the future cash flows without discounting them. Money that comes later is worth less today, so each cash flow must be discounted back to today.',
        fix: 'Use NPV(required return, year 1 to the last year) instead of SUM.' },
      { id: 'drop-year1', step: 'D1', wrong: `=NPV(${k},${cf(2)}:${last})`,
        why: 'Your NPV range starts at year 2, so the year 1 cash flow is left out. NPV() also then treats year 2 as if it came in year 1.',
        fix: 'Start the range at the year 1 cash flow and end it at the last year.' },
      { id: 'drop-last', step: 'D1', wrong: `=NPV(${k},${first}:${cf(T - 1)})`,
        why: 'Your NPV range stops one year early, so the last cash flow is left out.',
        fix: 'Make the range run from year 1 down to the last year.' },
      { id: 'cost-in-year1', step: 'D1', wrong: `=NPV(${k},${first}+${y0}${T > 1 ? ',' + Array.from({ length: T - 1 }, (_, i) => cf(i + 2)).join(',') : ''})`,
        why: 'You took the cost off the year 1 cash flow before discounting. The cost is paid today (year 0), so it is not discounted, and it is not part of the present value of the future cash flows at all.',
        fix: 'Discount only the future cash flows: NPV(required return, year 1 to the last year), without the cost.' },
      { id: 'cost-inside-npv', step: 'D1', wrong: `=NPV(${k},${y0}:${last})`,
        why: 'You put the year 0 cost inside NPV(). NPV() treats its first value as coming in one year, so the cost is discounted by one year and every later cash flow by one year too many. The PV of the future cash flows should not hold the cost anyway.',
        fix: 'Use NPV(required return, year 1 to the last year) only.' },
      { id: 'cost-in-pv', step: 'D1', wrong: `=NPV(${k},${rng})+${y0}`,
        why: 'You took the cost off inside the present value. This step is only the present value of the future cash flows; the cost is used later, to divide by (index) and to subtract (NPV).',
        fix: 'Leave the cost out here: NPV(required return, year 1 to the last year).' },
      { id: 'year1-undiscounted', step: 'D1', wrong: longPV((j) => (j === 1 ? 0 : j)),
        why: 'In your long formula the year 1 cash flow is not discounted. It comes one year from now, so it must be divided by (1 + rate) once.',
        fix: 'Divide each cash flow by (1 + rate) to the power of its year.' },
      { id: 'pv-one-more-year', step: 'D1', wrong: `=NPV(${k},${rng})/(1+${k})`,
        why: 'You discounted the present value one more year. NPV() already brings the year 1 cash flow back to today, so dividing by (1 + rate) again goes one year too far.',
        fix: 'Use NPV(required return, year 1 to the last year) as it is.' },
      { id: 'pv-grown', step: 'D1', wrong: `=NPV(${k},${rng})*(1+${k})`,
        why: 'You multiplied the present value by (1 + rate). That moves the value one year into the future, but the present value must be today\'s value.',
        fix: 'Use NPV(required return, year 1 to the last year) without multiplying.' },
      // ---- D3: profitability index
      { id: 'pi-npv-over-cost', step: 'D3', wrong: '=D4/D2',
        why: 'You divided the NPV by the cost. The profitability index is the present value of the future cash flows divided by the cost, not the NPV.',
        fix: 'Divide the PV of the future cash flows (before the cost is taken off) by the cost.' },
      { id: 'pi-upside-down', step: 'D3', wrong: '=D2/D1',
        why: 'You divided the cost by the present value, so the index is upside down. The index tells how much value you get per krone invested: value on top, cost below.',
        fix: 'Divide the PV of the future cash flows by the cost.' },
      { id: 'pi-is-npv', step: 'D3', wrong: '=D1-D2',
        why: 'You subtracted the cost from the present value. That gives the NPV, an amount of money. The profitability index is a ratio: PV divided by the cost.',
        fix: 'Divide the PV of the future cash flows by the cost instead of subtracting.' },
      { id: 'pi-irr', step: 'D3', wrong: `=IRR(${y0}:${last})`,
        why: 'You used the IRR as the profitability index. The IRR is the rate that makes the NPV zero; the profitability index is the PV of the future cash flows divided by the cost. They are different measures.',
        fix: 'Divide the PV of the future cash flows by the cost.' },
      { id: 'pi-negative', step: 'D3', wrong: `=D1/${y0}`,
        why: 'You divided by the year 0 cash flow, which has a minus sign because it is money paid out. The cost must be positive, otherwise the index comes out negative.',
        fix: 'Divide by the cost made positive: put a minus sign in front of the year 0 cash flow.' },
      { id: 'pi-no-divide', step: 'D3', wrong: '=D1',
        why: 'You repeated the present value but did not divide it by the cost. The index is the value per krone invested, so the cost must be below the line.',
        fix: 'Divide the PV of the future cash flows by the cost.' },
      { id: 'pi-plus-one', step: 'D3', wrong: '=D1/D2+1',
        why: 'You added 1 to PV divided by the cost. The cost is already in the comparison: an index above 1 already means the project earns back more than it costs. Nothing has to be added.',
        fix: 'Use just PV of the future cash flows divided by the cost.' },
      { id: 'pi-by-year1', step: 'D3', wrong: `=D1/${first}`,
        why: 'You divided by the year 1 cash flow. The index divides by the cost, the money paid today in year 0.',
        fix: 'Divide the PV of the future cash flows by the year 0 cost, made positive.' },
      { id: 'pi-by-sum', step: 'D3', wrong: `=D1/SUM(${rng})`,
        why: 'You divided by the sum of the future cash flows. The index divides by the cost, the money paid today in year 0.',
        fix: 'Divide the PV of the future cash flows by the year 0 cost, made positive.' },
      { id: 'pi-percent', step: 'D3', wrong: '=D1/D2*100',
        why: 'You multiplied the index by 100. The profitability index is a plain ratio (around 1), not a percent.',
        fix: 'Leave out the ×100: just PV divided by the cost.' },
      // ---- D4: NPV
      { id: 'npv-wrong-sign-cost', step: 'D4', wrong: `=D1-${y0}`,
        why: 'The year 0 cash flow already has a minus sign. Subtracting it adds the cost instead of taking it off.',
        fix: 'Add the year 0 cash flow (or subtract the cost made positive).' },
      { id: 'npv-minus-pv', step: 'D4', wrong: `=-D1+${y0}`,
        why: 'You put a minus in front of the present value. The future cash flows are money coming in, so their PV is added; only the cost is taken off.',
        fix: 'NPV = PV of the future cash flows minus the cost.' },
      { id: 'npv-no-cost', step: 'D4', wrong: '=D1',
        why: 'You did not take off the cost. The NPV is the present value of the future cash flows minus what you pay today.',
        fix: 'Subtract the cost from the PV of the future cash flows.' },
      { id: 'npv-wrong-cell', step: 'D4', wrong: `=D1+${cf(2)}`,
        why: 'You added the year 2 cash flow where the year 0 cost belongs. The NPV takes off the cost paid today.',
        fix: 'Add the year 0 cash flow (the cost, with its minus sign) to the PV.' },
      { id: 'npv-from-pi', step: 'D4', wrong: `=D3+${y0}`,
        why: 'You used the profitability index where the present value belongs. The index is a ratio; the NPV needs the PV in money, minus the cost.',
        fix: 'Use the PV of the future cash flows minus the cost.' },
    ];
    if (T >= 2) {
      L.push({ id: 'year2-once', step: 'D1', wrong: longPV((j) => (j === 2 ? 1 : j)),
        why: 'In your long formula the year 2 cash flow is discounted for one year only. It comes two years from now, so it must be divided by (1 + rate) squared.',
        fix: 'Divide each cash flow by (1 + rate) to the power of its year.' });
      L.push({ id: 'last-short', step: 'D1', wrong: longPV((j) => (j === T ? T - 1 : j)),
        why: 'In your long formula the last cash flow is discounted one year too few. Its power must be equal to its year.',
        fix: 'Divide each cash flow by (1 + rate) to the power of its year.' });
      L.push({ id: 'last-once', step: 'D1', wrong: longPV((j) => (j === T ? 1 : j)),
        why: 'In your long formula the last cash flow is discounted for one year only. Its power must be equal to its year.',
        fix: 'Divide each cash flow by (1 + rate) to the power of its year.' });
    }
    return L;
  },
  // </lib pi>
  // <lib multiple-irr>
'multiple-irr': function lib(ex, d, ref) {
    const k = d.at(/Required return/);
    const y0 = d.at(/^Year 0$/), y1 = d.at(/^Year 1$/), y2 = d.at(/^Year 2$/);
    const kn = parseFloat(String(d.raw[k])) * (/%/.test(String(d.raw[k])) ? 1 : 100);
    const fx1 = 'Subtract 1 from the root: the root is 1 + IRR, not the IRR itself.';
    return [
      // ---- D1 / D2: the two IRRs
      { id: 'one-irr-default', step: 'D2', wrong: `=IRR(${y0}:${y2})`,
        why: 'You used IRR() without a starting guess for the higher IRR too, so Excel found the same (lower) IRR again. Here the cash flows change sign twice, so there are two IRRs, and IRR() finds the one closest to its guess.',
        fix: 'Give IRR() a high starting guess for the higher IRR, for example IRR(year 0 to year 2, 0.8).' },
      { id: 'higher-is-lower', step: 'D2', wrong: '=D1',
        why: 'You pointed the higher IRR at the lower IRR, so both answers are the same rate. The cash flows change sign twice, so there are two different IRRs.',
        fix: 'Find the second IRR with a high starting guess: IRR(year 0 to year 2, 0.8).' },
      { id: 'simple-return', step: 'D1', wrong: `=(${y1}+${y0})/-${y0}`,
        why: 'You worked out the return of the first year only: the gain divided by the investment (IRR of year 0 and year 1 alone gives the same). That leaves out the payment in year 2, so it is not the IRR of this project. The IRR is the rate that makes the NPV of all three cash flows zero.',
        fix: 'Use IRR(year 0 to year 2, 0) for the lower IRR.' },
      { id: 'irr-no-cost', step: 'D2', wrong: `=IRR(${y1}:${y2})`,
        why: 'Your IRR range leaves out the year 0 cash flow. The IRR must use every cash flow, starting with the money paid today.',
        fix: 'Start the range at year 0: IRR(year 0 to year 2, 0.8).' },
      { id: 'rate-as-irr', step: 'D1', wrong: `=${k}`,
        why: 'You used the required return as the IRR. The required return is what investors ask for; the IRR is the rate that makes this project\'s NPV zero, worked out from its cash flows.',
        fix: 'Use IRR(year 0 to year 2, 0) for the lower IRR.' },
      { id: 'root-not-minus1-low', step: 'D1', wrong: '=D5',
        why: 'You typed the root of the quadratic as the IRR. In the quadratic, x stands for (1 + IRR), so the root is one more than the IRR.',
        fix: fx1 },
      { id: 'root-not-minus1-high', step: 'D2', wrong: '=D6',
        why: 'You typed the root of the quadratic as the higher IRR. In the quadratic, x stands for (1 + IRR), so the root is one more than the IRR.',
        fix: fx1 },
      { id: 'sqrt-sign-swapped', step: 'D2', wrong: '=D5-1', over: { D1: '=D6-1', D2: '=D5-1' },
        why: 'You swapped the plus and minus in front of the square root, so the two IRRs came out the wrong way round: the lower answer holds the higher IRR and the other way round. Because the year 0 cash flow (a) is negative, the plus sign gives the smaller root.',
        fix: 'Put the smaller IRR in the lower IRR cell and the larger in the higher IRR cell.' },
      { id: 'disc-plus', step: 'D1', wrong: `=(-${y1}+SQRT(${y1}^2+4*${y0}*${y2}))/(2*${y0})-1`,
        why: 'Under the square root you added 4·a·c instead of subtracting it. The discriminant is b² − 4·a·c (b = year 1 cash flow, a = year 0, c = year 2), keeping the cash flows\' own signs.',
        fix: 'Use (year 1)² − 4 × (year 0) × (year 2) under the square root.' },
      { id: 'no-2a', step: 'D1', wrong: `=(-${y1}+SQRT(${y1}^2-4*${y0}*${y2}))/${y0}-1`,
        why: 'You divided by a (the year 0 cash flow) instead of 2·a. The quadratic formula divides by 2 times a, so your root is twice too big.',
        fix: 'Divide by 2 × the year 0 cash flow, then subtract 1.' },
      { id: 'no-4ac', step: 'D1', wrong: `=(-${y1}+SQRT(${y1}^2))/(2*${y0})-1`,
        why: 'Under the square root you left out the 4·a·c part. The discriminant is b² − 4·a·c, so the year 0 and year 2 cash flows must be in it too.',
        fix: 'Use (year 1)² − 4 × (year 0) × (year 2) under the square root.' },
      // ---- D7: NPV at the required return
      { id: 'npv-at-low-irr', step: 'D7', wrong: `=NPV(D1,${y1}:${y2})+${y0}`,
        why: 'You discounted at the lower IRR instead of the required return. At an IRR the NPV is zero by definition, so this tells you nothing new.',
        fix: 'Discount at the required return.' },
      { id: 'npv-at-high-irr', step: 'D7', wrong: `=NPV(D2,${y1}:${y2})+${y0}`,
        why: 'You discounted at the higher IRR instead of the required return. At an IRR the NPV is zero by definition, so this tells you nothing new.',
        fix: 'Discount at the required return.' },
      { id: 'rate-whole', step: 'D7', wrong: `=NPV(${kn},${y1}:${y2})+${y0}`,
        why: 'You typed the required return as a whole number instead of a percent, so the cash flows were discounted at a rate a hundred times too high.',
        fix: 'Point to the required return cell (it already holds the percent).' },
      { id: 'npv-no-cost', step: 'D7', wrong: `=NPV(${k},${y1}:${y2})`,
        why: 'You did not add the year 0 cash flow. NPV() only discounts the later cash flows; the money paid today must be added outside it.',
        fix: 'Add the year 0 cash flow after the NPV() part.' },
      { id: 'cost-inside-npv', step: 'D7', wrong: `=NPV(${k},${y0}:${y2})`,
        why: 'You put the year 0 cash flow inside NPV(). NPV() treats its first value as coming in one year, so everything is discounted one year too many.',
        fix: 'Use NPV(rate, year 1 to year 2) and add the year 0 cash flow outside.' },
      { id: 'cost-grown', step: 'D7', wrong: `=NPV(${k},${y1}:${y2})+${y0}*(1+${k})`,
        why: 'You grew the year 0 cash flow by one year of return. It happens today, so it is already in today\'s money and is added as it is.',
        fix: 'Add the year 0 cash flow without multiplying it.' },
      { id: 'npv-grown', step: 'D7', wrong: `=(NPV(${k},${y1}:${y2})+${y0})*(1+${k})`,
        why: 'You multiplied the whole NPV by (1 + rate). That moves it one year into the future, but the NPV must be today\'s value.',
        fix: 'Leave out the ×(1 + rate).' },
      { id: 'year2-once', step: 'D7', wrong: `=${y0}+${y1}/(1+${k})+${y2}/(1+${k})`,
        why: 'The year 2 cash flow is discounted for one year only. It comes two years from now, so divide it by (1 + rate) squared.',
        fix: 'Divide each cash flow by (1 + rate) to the power of its year.' },
      { id: 'year2-cubed', step: 'D7', wrong: `=${y0}+${y1}/(1+${k})+${y2}/(1+${k})^3`,
        why: 'The year 2 cash flow is discounted for three years. It comes two years from now, so the power must be 2.',
        fix: 'Divide each cash flow by (1 + rate) to the power of its year.' },
      { id: 'year1-squared', step: 'D7', wrong: `=${y0}+${y1}/(1+${k})^2+${y2}/(1+${k})^2`,
        why: 'The year 1 cash flow is discounted for two years. It comes one year from now, so divide it by (1 + rate) once.',
        fix: 'Divide each cash flow by (1 + rate) to the power of its year.' },
      { id: 'cost-sign', step: 'D7', wrong: `=NPV(${k},${y1}:${y2})-${y0}`,
        why: 'The year 0 cash flow already has a minus sign. Subtracting it adds the money paid instead of taking it off.',
        fix: 'Add the year 0 cash flow as it is.' },
      { id: 'no-discount', step: 'D7', wrong: `=${y0}+${y1}+${y2}`,
        why: 'You added the cash flows without discounting. Money in later years is worth less today, so the year 1 and year 2 cash flows must be discounted at the required return.',
        fix: 'Use NPV(required return, year 1 to year 2) plus the year 0 cash flow.' },
      { id: 'drop-year2', step: 'D7', wrong: `=NPV(${k},${y1})+${y0}`,
        why: 'You left the year 2 payment out of the NPV. Every cash flow counts, also the money paid at the end.',
        fix: 'Use the range year 1 to year 2 in NPV().' },
      { id: 'drop-year1', step: 'D7', wrong: `=NPV(${k},${y2})+${y0}`,
        why: 'You left the year 1 cash flow out of the NPV, and NPV() then treats the year 2 cash flow as if it came in year 1.',
        fix: 'Use the range year 1 to year 2 in NPV().' },
      { id: 'cost-wrong-cell', step: 'D7', wrong: `=NPV(${k},${y1}:${y2})+${y1}`,
        why: 'You added the year 1 cash flow where the year 0 cash flow belongs.',
        fix: 'Add the year 0 cash flow after the NPV() part.' },
      { id: 'net-over-cost', step: 'D2', wrong: `=(${y0}+${y1}+${y2})/-${y0}`,
        why: 'You divided the undiscounted net cash by the investment. That is not an IRR: the IRR is the rate that makes the NPV of the cash flows zero.',
        fix: 'Use IRR(year 0 to year 2, 0.8) for the higher IRR.' },
    ];
  },
  // </lib multiple-irr>
  // <lib mutually-exclusive>
'mutually-exclusive': function lib(ex, d, ref) {
    const k = d.at(/Discount rate/);
    const f = parseInt(d.at(/^1$/).slice(1), 10), l = d.rows, N = l - f + 1;
    const kn = parseFloat(String(d.raw[k])) * (/%/.test(String(d.raw[k])) ? 1 : 100);
    const c0 = (C) => `${C}${f - 1}`, rg = (C, a = f, b = l) => `${C}${a}:${C}${b}`;
    const npv = (C) => `NPV(${k},${rg(C)})+${c0(C)}`;
    const longNPV = (C, p) => '=' + c0(C) + Array.from({ length: N }, (_, i) => i + 1).map((j) => `+${C}${f + j - 1}/(1+${k})${p(j) === 1 ? '' : '^' + p(j)}`).join('');
    const num = (c) => { const r = String(d.raw[c]); return parseFloat(r) / (/%/.test(r) ? 100 : 1); };
    const cfs = (C) => Array.from({ length: N + 1 }, (_, i) => num(`${C}${f - 1 + i}`));
    const npvAt = (x, r) => x.reduce((s, v, i) => s + v / (1 + r) ** i, 0);
    const irrOf = (x) => { let lo = -0.99, hi = 10; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (npvAt(x, m) > 0) lo = m; else hi = m; } return lo; };
    const kv = num(k), A = cfs('B'), B = cfs('C');
    const irrConflict = (irrOf(A) > irrOf(B)) !== (npvAt(A, kv) > npvAt(B, kv));
    const L = [
      { id: 'choose-min', step: 'D5', wrong: '=MIN(D1,D2)',
        why: 'You took the lower NPV. The machine to buy is the one that adds the most value, so take the higher NPV.',
        fix: 'Use MAX of the two NPVs.' },
      { id: 'npv-difference', step: 'D5', wrong: '=MAX(D1,D2)-MIN(D1,D2)',
        why: 'You gave the difference between the two NPVs. The question asks for the NPV of the machine the firm should buy, which is the higher NPV itself.',
        fix: 'Use MAX of the two NPVs.' },
      { id: 'irr-as-answer', step: 'D5', wrong: '=IF(D2>D1,D4,D3)',
        why: 'You gave the IRR of the chosen machine. The answer asked for is its NPV, an amount of money, not a rate.',
        fix: 'Use MAX of the two NPVs.' },
      ...(irrConflict ? [{ id: 'choose-by-irr', step: 'D5', wrong: '=IF(D3>D4,D1,D2)',
        why: 'You chose the machine with the higher IRR. When only one project can be taken, the IRR can rank them wrongly (it ignores size and timing of the cash flows). The right choice is the higher NPV.',
        fix: 'Use MAX of the two NPVs.' }] : []),
      { id: 'sum-of-chosen', step: 'D5', wrong: `=IF(D2>D1,SUM(${c0('C')}:C${l}),SUM(${c0('B')}:B${l}))`,
        why: 'You picked the right machine but gave its plain total cash instead of its NPV. The answer must be the discounted value, the NPV you worked out above.',
        fix: 'Use MAX of the two NPVs.' },
    ];
    const mach = (C, n, nc, ic) => {
      L.push(
        { id: `sum-undiscounted-${n}`, step: nc, wrong: `=SUM(${c0(C)}:${C}${l})`,
          why: `You used the plain total of machine ${n}'s cash flows, without discounting. Money that comes later is worth less today, so a machine that pays more later looks better than it is. The machines must be compared on NPV.`,
          fix: 'Discount years 1 onwards with NPV() at the discount rate and add the year 0 cost.' },
        { id: `pi-not-npv-${n}`, step: nc, wrong: `=NPV(${k},${rg(C)})/-${c0(C)}`,
          why: `You worked out the profitability index of machine ${n} (PV of the inflows divided by the cost) instead of its NPV. The NPV is an amount of money: PV of the inflows minus the cost.`,
          fix: 'Add the year 0 cost to the NPV() of the inflows instead of dividing by it.' },
        { id: `annuity-avg-${n}`, step: nc, wrong: `=PV(${k},${N},-AVERAGE(${rg(C)}))+${c0(C)}`,
          why: `You treated machine ${n} as an annuity of its average yearly cash flow. Its cash flows are different each year, and the timing matters: money that comes earlier is worth more. Using the average moves cash between years and gives the wrong value.`,
          fix: 'Discount each yearly cash flow with NPV(rate, year 1 to the last year) and add the year 0 cost.' },
        { id: `cost-inside-${n}`, step: nc, wrong: `=NPV(${k},${c0(C)}:${C}${l})`,
          why: `You put the year 0 cost of machine ${n} inside NPV(). NPV() treats its first value as coming in one year, so the cost and every later cash flow are discounted one year too many.`,
          fix: 'Use NPV(rate, year 1 to the last year) and add the year 0 cost outside it.' },
        { id: `no-cost-${n}`, step: nc, wrong: `=NPV(${k},${rg(C)})`,
          why: `You did not add the year 0 cost of machine ${n}. NPV() only discounts the later cash flows; the money paid today must be added outside it.`,
          fix: 'Add the year 0 cost after the NPV() part.' },
        { id: `cost-twice-${n}`, step: nc, wrong: `=${npv(C)}+${c0(C)}`,
          why: `You added the year 0 cost of machine ${n} twice. The machine is bought once.`,
          fix: 'Add the year 0 cost only once.' },
        { id: `cost-sign-${n}`, step: nc, wrong: `=NPV(${k},${rg(C)})-${c0(C)}`,
          why: 'The year 0 cash flow already has a minus sign. Subtracting it adds the cost instead of taking it off.',
          fix: 'Add the year 0 cash flow as it is.' },
        { id: `cost-grown-${n}`, step: nc, wrong: `=NPV(${k},${rg(C)})+${c0(C)}*(1+${k})`,
          why: 'You grew the year 0 cost by one year of return. It is paid today, so it is already in today\'s money.',
          fix: 'Add the year 0 cost without multiplying it.' },
        { id: `pv-grown-${n}`, step: nc, wrong: `=NPV(${k},${rg(C)})*(1+${k})+${c0(C)}`,
          why: 'You multiplied the PV of the inflows by (1 + rate). NPV() already gives today\'s value; multiplying moves it one year into the future.',
          fix: 'Use NPV(rate, year 1 to the last year) as it is, plus the year 0 cost.' },
        { id: `pv-extra-disc-${n}`, step: nc, wrong: `=NPV(${k},${rg(C)})/(1+${k})+${c0(C)}`,
          why: 'You discounted the PV of the inflows one more year. NPV() already brings the year 1 cash flow back to today, so dividing again goes one year too far.',
          fix: 'Use NPV(rate, year 1 to the last year) as it is, plus the year 0 cost.' },
        { id: `rate-whole-${n}`, step: nc, wrong: `=NPV(${kn},${rg(C)})+${c0(C)}`,
          why: 'You typed the discount rate as a whole number instead of a percent, so the cash flows were discounted at a rate a hundred times too high.',
          fix: 'Point to the discount rate cell (it already holds the percent).' },
        { id: `rate-tenth-${n}`, step: nc, wrong: `=NPV(${k}/10,${rg(C)})+${c0(C)}`,
          why: 'You typed the discount rate with the decimal point in the wrong place, so it is ten times too small.',
          fix: 'Point to the discount rate cell instead of typing it.' },
        { id: `drop-last-${n}`, step: nc, wrong: `=NPV(${k},${rg(C, f, l - 1)})+${c0(C)}`,
          why: `Your NPV range for machine ${n} stops one year early, so the last inflow is left out. Every year of the machine's life counts.`,
          fix: 'Make the range run from year 1 to the last year.' },
        { id: `last-short-${n}`, step: nc, wrong: longNPV(C, (j) => (j === N ? N - 1 : j)),
          why: 'In your long formula the last inflow is discounted one year too few. The power of (1 + rate) must equal the year of the cash flow.',
          fix: 'Divide each cash flow by (1 + rate) to the power of its year, or use NPV().' },
        { id: `year2-once-${n}`, step: nc, wrong: longNPV(C, (j) => (j === 2 ? 1 : j)),
          why: 'In your long formula the year 2 inflow is discounted for one year only. It comes two years from now, so divide it by (1 + rate) squared.',
          fix: 'Divide each cash flow by (1 + rate) to the power of its year, or use NPV().' },
        { id: `rate-as-irr-${n}`, step: ic, wrong: `=${k}`,
          why: 'You used the discount rate as the IRR. The discount rate is what the firm asks for; the IRR is the rate that makes this machine\'s NPV zero, worked out from its cash flows.',
          fix: 'Use IRR(year 0 to the last year) of this machine.' },
        { id: `avg-return-${n}`, step: ic, wrong: `=AVERAGE(${rg(C)})/-${c0(C)}`,
          why: 'You divided the average yearly cash flow by the cost. That is not the IRR: it ignores when the cash comes and that the cost must be paid back. The IRR is the rate that makes the NPV zero.',
          fix: 'Use IRR(year 0 to the last year) of this machine.' },
        { id: `payback-ratio-${n}`, step: ic, wrong: `=-${c0(C)}/AVERAGE(${rg(C)})`,
          why: 'You divided the cost by the average yearly cash flow. That is a payback time in years, not a rate of return. The IRR is the rate that makes the NPV zero.',
          fix: 'Use IRR(year 0 to the last year) of this machine.' },
        { id: `year1-over-cost-${n}`, step: ic, wrong: `=${C}${f}/-${c0(C)}`,
          why: 'You divided the year 1 cash flow by the cost. That is only the first year\'s return and ignores the later years. The IRR is the rate that makes the NPV of all the cash flows zero.',
          fix: 'Use IRR(year 0 to the last year) of this machine.' },
        { id: `irr-rounded-${n}`, step: ic, wrong: `=ROUND(IRR(${c0(C)}:${C}${l}),2)`,
          why: 'You typed the IRR rounded to a whole percent. That is too rough for the answer.',
          fix: 'Point to IRR(year 0 to the last year) instead of typing a rounded number.' },
      );
      if (N >= 4) L.push({ id: `drop-last-two-${n}`, step: nc, wrong: `=NPV(${k},${rg(C, f, l - 2)})+${c0(C)}`,
        why: `Your NPV range for machine ${n} stops two years early, so the last inflows are left out. Every year of the machine's life counts.`,
        fix: 'Make the range run from year 1 to the last year.' });
    };
    mach('B', 'A', 'D1', 'D3');
    mach('C', 'B', 'D2', 'D4');
    return L;
  },
  // </lib mutually-exclusive>
};
