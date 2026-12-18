// Typical mistakes for lecture 6 (see js/libcheck.js). Each exercise id maps to (ex, d, ref) => [{ id, step, wrong, why, fix }].
// step = a cell of the model solution in js/refs/l6.js; wrong = the formula a student typically uses there instead,
// written with the model's own cells; why / fix = the explanation, in plain words for a beginner.
export default {
  // BEGIN project-hurdle
  'project-hurdle': function lib(ex, d, ref) {
    const rf = d.at(/Risk-free/), mrp = d.at(/Market risk/), wacc = d.at(/WACC/);
    const P = ['W', 'X', 'Y', 'Z'].map((p) => { const beta = d.at(new RegExp('^' + p + '$')); return { p, beta, row: +beta.slice(1), exp: d.at(new RegExp('^' + p + '$'), 'C') }; });
    const W = P[0], Z = P[3], sumE = ref.answers[2], sumF = ref.answers[3], sumRow = +sumE.slice(1);
    const betas = `B${W.row}:B${Z.row}`, Erange = `E${W.row}:E${Z.row}`, Frange = `F${W.row}:F${Z.row}`;
    const rfRow = +rf.slice(1), mrpRow = +mrp.slice(1), col = rf.replace(/\d+$/, '');
    // a mistake in the whole CAPM column: matched at project W (the first answer that shows it)
    const capm = (f) => Object.fromEntries(P.map((q) => [`D${q.row}`, f(q)]));
    const Dcol = (id, f, why, fix) => { const over = capm(f); return { id, step: `D${W.row}`, wrong: over[`D${W.row}`], over, why, fix }; };
    // the question's numbers, to work out the counts below
    const num = (c) => { const r = String(d.raw[c] ?? ''); const v = parseFloat(r.replace(/[%,]/g, '')); return /%\s*$/.test(r) ? v / 100 : v; };
    const n = { rf: num(rf), mrp: num(mrp), wacc: num(wacc) };
    P.forEach((q) => { q.b = num(q.beta); q.c = num(q.exp); q.req = n.rf + q.b * n.mrp; });
    // a mistake in a whole accept column changes only a count (a small whole number), and different mistakes easily
    // give the same count. So an entry is kept only when its count is not the right count, not 0, 1 or all projects
    // (every accept cell shows a 0 or a 1, and many different mistakes accept all projects), and not the count of any
    // other entry in the same list.
    const counts = (list, right) => { const key = (e) => Math.round(e.k * 1e9) / 1e9; const tally = {}; list.forEach((e) => { tally[key(e)] = (tally[key(e)] || 0) + 1; });
      return list.filter((e) => { const k = key(e); return isFinite(k) && k !== right && k !== 0 && k !== 1 && k !== P.length && tally[k] === 1; }).map(({ k, ...e }) => e); };
    const rightE = P.filter((q) => q.c > q.req).length, rightF = P.filter((q) => q.c > n.wacc).length;
    const capmList = [
      // (a) required return with the CAPM
      Dcol('capm-no-risk-free', (q) => `=${q.beta}*${mrp}`,
        'Your required return is only beta times the market risk premium: the risk-free rate is missing (left out, or added and then taken off again). The CAPM required return is the risk-free rate PLUS beta times the market risk premium.',
        'Add the risk-free rate in front: risk-free rate + beta × market risk premium.'),
      Dcol('capm-market-return-for-all', (q) => `=${rf}+${mrp}`,
        'You used the return of the whole market for every project, so beta plays no part. A project with a low beta needs less return, one with a high beta needs more.',
        'Multiply the market risk premium by the project\'s own beta.'),
      Dcol('capm-copied-expected', (q) => `=${q.exp}`,
        'You copied the expected return into the required return. The required return must come from the project\'s risk (its beta), and is then compared with the expected return.',
        'Use risk-free rate + beta × market risk premium.'),
      Dcol('capm-wacc-instead-of-rf', (q) => `=${wacc}+${q.beta}*${mrp}`,
        'You started from the firm WACC instead of the risk-free rate. The CAPM starts from the return of a riskless investment and adds the reward for risk.',
        'Start from the risk-free rate: risk-free rate + beta × market risk premium.'),
      Dcol('capm-rf-mrp-swapped', (q) => `=${mrp}+${q.beta}*${rf}`,
        'You swapped the risk-free rate and the market risk premium. Beta multiplies the market risk premium, and the risk-free rate is added on its own.',
        'Use risk-free rate + beta × market risk premium.'),
      Dcol('capm-beta-added', (q) => `=${rf}+${q.beta}+${mrp}`,
        'You added beta instead of multiplying the market risk premium by it. Beta says how many times the market\'s risk the project carries.',
        'Multiply beta by the market risk premium, then add the risk-free rate.'),
      Dcol('capm-beta-times-expected', (q) => `=${rf}+${q.beta}*${q.exp}`,
        'You multiplied beta by the project\'s expected return. In the CAPM beta multiplies the market risk premium, which is the same for all projects.',
        'Use risk-free rate + beta × market risk premium.'),
      Dcol('capm-expected-as-beta', (q) => `=${rf}+${q.exp}*${mrp}`,
        'You multiplied the market risk premium by the expected return instead of by beta. In the CAPM the premium is multiplied by the project\'s beta, its risk.',
        'Use risk-free rate + beta × market risk premium.'),
      Dcol('capm-premium-minus-rf', (q) => `=${rf}+${q.beta}*(${mrp}-${rf})`,
        'You took the risk-free rate off the market risk premium. The premium is already the market return above the risk-free rate, so use it as it is.',
        'Use risk-free rate + beta × market risk premium.'),
      Dcol('capm-rf-twice', (q) => `=2*${rf}+${q.beta}*${mrp}`,
        'You added the risk-free rate twice. It appears only once in the CAPM.',
        'Use risk-free rate + beta × market risk premium.'),
      Dcol('capm-beta-squared', (q) => `=${rf}+${q.beta}^2*${mrp}`,
        'You multiplied by beta twice. The market risk premium is multiplied by beta once.',
        'Use risk-free rate + beta × market risk premium.'),
      Dcol('capm-average-beta', (q) => `=${rf}+AVERAGE(${betas})*${mrp}`,
        'You used the average beta of all projects for each one. The point of the exercise is that each project is judged by its own risk, so use its own beta.',
        'Use each project\'s own beta in its row.'),
      Dcol('capm-premium-twice', (q) => `=${rf}+${q.beta}*${mrp}+${mrp}`,
        'You added the market risk premium once more after beta × premium. The premium appears only once, multiplied by beta.',
        'Use risk-free rate + beta × market risk premium.'),
      Dcol('capm-premium-only', (q) => `=${mrp}`,
        'You used the market risk premium alone as the required return. The required return is the risk-free rate plus beta times the premium.',
        'Use risk-free rate + beta × market risk premium.'),
      Dcol('capm-beta-times-wacc', (q) => `=${q.beta}*${wacc}`,
        'You scaled the firm WACC by beta. The CAPM does not start from the WACC: it is the risk-free rate plus beta times the market risk premium.',
        'Use risk-free rate + beta × market risk premium.'),
      Dcol('capm-wacc-plus-beta-gap', (q) => `=${wacc}+(${q.beta}-1)*${mrp}`,
        'You adjusted the firm WACC for the project\'s beta. That treats the firm as if it had a beta of exactly 1, which it need not have. The CAPM starts from the risk-free rate.',
        'Use risk-free rate + beta × market risk premium.'),
      Dcol('capm-wacc-as-premium', (q) => `=${rf}+${q.beta}*${wacc}`,
        'You used the firm WACC in place of the market risk premium. Beta multiplies the market risk premium, the extra return the market pays above the risk-free rate.',
        'Use risk-free rate + beta × market risk premium.'),
      Dcol('capm-premium-over-beta', (q) => `=${rf}+${mrp}/${q.beta}`,
        'You divided the premium by beta. A riskier project (higher beta) must need MORE return, so multiply by beta.',
        'Use risk-free rate + beta × market risk premium.'),
      // a percent typed as a whole number (7 for 7%); the numbers typed in do not move with the question
      Dcol('capm-premium-typed-whole', (q) => `=${rf}+${q.beta}*${+(n.mrp * 100).toFixed(6)}`,
        'You typed the market risk premium as a whole number (for example 7 instead of 7%), so beta × premium is 100 times too big and every required return is in the hundreds of percent.',
        'Use the premium cell (with $ signs when you fill down), or type it with a % sign.'),
      Dcol('capm-typed-premium-whole', (q) => `=${+(n.rf * 100).toFixed(6)}%+${q.beta}*${+(n.mrp * 100).toFixed(6)}`,
        'You typed the numbers into the CAPM and wrote the market risk premium as a whole number (for example 6 instead of 6%), so beta × premium is 100 times too big and every required return is in the hundreds of percent.',
        'Use the cells of the risk-free rate and the premium (with $ signs), or type the premium with a % sign.'),
      Dcol('capm-rf-typed-whole', (q) => `=${+(n.rf * 100).toFixed(6)}+${q.beta}*${mrp}`,
        'You typed the risk-free rate as a whole number (for example 2.5 instead of 2.5%), so every required return is far too big.',
        'Use the risk-free rate cell (with $ signs when you fill down), or type it with a % sign.'),
      { id: 'capm-filled-down-no-dollars', step: `D${P[1].row}`,
        wrong: `=${col}${rfRow + 1}+${P[1].beta}*${col}${mrpRow + 1}`,
        over: Object.fromEntries(P.slice(1).map((q) => { const k = q.row - W.row; return [`D${q.row}`, `=${col}${rfRow + k}+${q.beta}*${col}${mrpRow + k}`]; })),
        why: 'You copied the CAPM formula down without $ signs, so the links to the risk-free rate and the premium slid down to other cells (some of them empty).',
        fix: 'Fix the risk-free rate and premium with $ signs (like $B$6) before you fill the formula down.' },
    ];
    const ifs = (f) => '=' + P.map((q) => `IF(${f(q)},1,0)`).join('+');
    // (b) accept with the CAPM rate (q.c expected return, q.req required return, q.b beta: the question's numbers)
    const eList = [
      { id: 'accept-rule-reversed', wrong: ifs((q) => `${q.exp}<D${q.row}`), k: P.filter((q) => q.c < q.req).length,
        why: 'You turned the rule around. A project is accepted when its expected return is ABOVE its required return, not below.',
        fix: 'Use IF(expected return > required return, 1, 0) and add up the 1s.' },
      { id: 'accept-capm-vs-wacc', wrong: ifs((q) => `${q.exp}>${wacc}`), k: P.filter((q) => q.c > n.wacc).length,
        why: 'In part (b) you compared each project with the firm WACC. Part (b) asks to judge each project by its own risk, so compare with its own CAPM required return.',
        fix: 'Compare the expected return with the project\'s CAPM required return.' },
      { id: 'count-all-capm', wrong: `=COUNT(${Erange})`, k: P.length,
        why: 'COUNT counts every cell with a number, the zeros too. You need to count only the accepted projects, the 1s.',
        fix: 'Add the 1s with SUM.' },
      { id: 'average-flags-capm', wrong: `=AVERAGE(${Erange})`, k: rightE / P.length,
        why: 'You took the average of the 1s and 0s, which is the share of projects accepted, not their number.',
        fix: 'Add up the 1s with SUM.' },
      { id: 'count-rejected-capm', wrong: `=${P.length}-SUM(${Erange})`, k: P.length - rightE,
        why: 'You counted the rejected projects. The question asks how many are accepted.',
        fix: 'Add up the 1s in the CAPM column with SUM.' },
      { id: 'accept-x-y-with-wacc', wrong: `=IF(${W.exp}>D${W.row},1,0)+IF(${P[1].exp}>${wacc},1,0)+IF(${P[2].exp}>${wacc},1,0)+IF(${Z.exp}>D${Z.row},1,0)`,
        k: (W.c > W.req) + (P[1].c > n.wacc) + (P[2].c > n.wacc) + (Z.c > Z.req),
        why: 'You worked out the CAPM rate only for the two projects asked in (a) and judged the other two against the WACC. Every project must be judged by its own CAPM rate.',
        fix: 'Work out the CAPM required return for all four projects and compare each one with it.' },
      { id: 'accept-z-vs-row-above', wrong: `=IF(${W.exp}>D${W.row},1,0)+IF(${P[1].exp}>D${P[1].row},1,0)+IF(${P[2].exp}>D${P[2].row},1,0)+IF(${Z.exp}>=D${P[2].row},1,0)`,
        k: (W.c > W.req) + (P[1].c > P[1].req) + (P[2].c > P[2].req) + (Z.c >= P[2].req),
        why: 'For project Z you compared with the required return in the row above (project Y). Each project must be compared with its own required return, in the same row.',
        fix: 'Compare Z\'s expected return with Z\'s own required return.' },
      { id: 'accept-vs-risk-free', wrong: ifs((q) => `${q.exp}>${rf}`), k: P.filter((q) => q.c > n.rf).length,
        why: 'You compared each project with the risk-free rate. Each project must beat its own required return, which also pays for its risk.',
        fix: 'Compare the expected return with the project\'s CAPM required return.' },
      { id: 'accept-required-vs-wacc', wrong: ifs((q) => `D${q.row}<=${wacc}`), k: P.filter((q) => q.req <= n.wacc).length,
        why: 'You compared the required return with the WACC. The test is whether the project\'s expected return beats its own required return.',
        fix: 'Compare the expected return (column C) with the required return.' },
      { id: 'accept-beta-below-one', wrong: ifs((q) => `${q.beta}<1`), k: P.filter((q) => q.b < 1).length,
        why: 'You accepted projects only because their beta is low. Risk alone does not decide: a risky project is fine if its expected return is high enough.',
        fix: 'Compare the expected return with the project\'s CAPM required return.' },
      { id: 'accept-excess-vs-premium', wrong: ifs((q) => `${q.exp}-${rf}>=${mrp}`), k: P.filter((q) => q.c - n.rf >= n.mrp).length,
        why: 'You tested the expected return above the risk-free rate against the market risk premium, so beta plays no part.',
        fix: 'Compare the expected return with risk-free rate + beta × market risk premium.' },
    ];
    // (c) accept with the firm WACC
    const fList = [
      { id: 'wacc-count-copied', wrong: `=${sumE}`, k: rightE,
        why: 'You copied the CAPM count into the WACC count. Part (c) needs its own test of each project against the WACC.',
        fix: 'Compare each expected return with the WACC and add up the 1s.' },
      { id: 'wacc-test-required', wrong: ifs((q) => `D${q.row}>=${wacc}`), k: P.filter((q) => q.req >= n.wacc).length,
        why: 'You compared the CAPM required return with the WACC. Part (c) asks whether each project\'s expected return beats the WACC.',
        fix: 'Compare the expected return (column C) with the WACC.' },
      { id: 'count-all-wacc', wrong: `=COUNT(${Frange})`, k: P.length,
        why: 'COUNT counts every cell with a number, the zeros too. You need to count only the accepted projects, the 1s.',
        fix: 'Add the 1s with SUM.' },
      { id: 'average-flags-wacc', wrong: `=AVERAGE(${Frange})`, k: rightF / P.length,
        why: 'You took the average of the 1s and 0s, which is the share of projects accepted, not their number.',
        fix: 'Add up the 1s with SUM.' },
      { id: 'wacc-plus-premium', wrong: ifs((q) => `${q.exp}>=${wacc}+${mrp}`), k: P.filter((q) => q.c >= n.wacc + n.mrp).length,
        why: 'You added the market risk premium on top of the WACC. The WACC already includes the reward for the firm\'s average risk.',
        fix: 'Compare the expected return with the WACC alone.' },
      { id: 'wacc-test-vs-premium', wrong: ifs((q) => `${q.exp}>${mrp}`), k: P.filter((q) => q.c > n.mrp).length,
        why: 'You compared the expected return with the market risk premium. In part (c) every project is compared with the firm WACC.',
        fix: 'Use IF(expected return > WACC, 1, 0).' },
    ];
    return [...capmList, ...counts(eList, rightE).map((e) => ({ ...e, step: sumE })), ...counts(fList, rightF).map((e) => ({ ...e, step: sumF }))];
  },
  // END project-hurdle
};
