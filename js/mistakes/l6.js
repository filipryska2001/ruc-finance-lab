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
  // BEGIN wacc
  'wacc': function lib(ex, d, ref) {
    const re = d.at(/Required return/), rd = d.at(/Borrowing rate/), t = d.at(/Tax rate/);
    const L = [];
    const num = (c) => { const r = String(d.raw[c] ?? ''); const v = parseFloat(r.replace(/[%,]/g, '')); return /%\s*$/.test(r) ? v / 100 : v; };
    const n = { t: num(t), rd: num(rd) };
    if (d.has(/Debt-equity ratio/)) { const x = num(d.at(/Debt-equity ratio/)); n.dw1 = Math.round(x / (1 + x) * 10) / 10; }
    const r6 = (x) => Math.round(x * 1e6) / 1e6;
    const add = (id, step, wrong, why, fix, over) => L.push(over ? { id, step, wrong, over, why, fix } : { id, step, wrong, why, fix });
    // (a) the weights
    if (d.has(/Debt-equity ratio/)) {
      const de = d.at(/Debt-equity ratio/);
      add('one-minus-de-equity', 'D1', `=1-${de}`,
        'You took the equity weight as 1 minus the debt-equity ratio (as if the ratio itself were the debt weight). That would only work if the ratio were debt divided by the whole firm, but it is debt divided by EQUITY.',
        'Take equity as 1 and debt as the ratio, so the whole firm is 1 + ratio: equity weight = 1 / (1 + ratio), debt weight = ratio / (1 + ratio).');
      add('de-inverted-equity', 'D1', `=1/${de}`,
        'You divided 1 by the debt-equity ratio. That gives equity compared with debt (equity / debt), not equity\'s share of the whole firm, so it is not a weight (it can be more than 100%).',
        'Divide 1 by (1 + debt-equity ratio): the whole firm counts equity as 1 plus the debt.');
      add('weights-swapped', 'D1', `=${de}/(1+${de})`,
        'You swapped the two weights: the equity weight got the debt share and the debt weight got the equity share. Then each cost is multiplied by the wrong share in the WACC.',
        'Equity weight = 1 / (1 + ratio); debt weight = ratio / (1 + ratio).',
        { D1: `=${de}/E1`, D2: '=1/E1' });
      add('weights-not-converted', 'D1', '=1',
        'You used 1 and the debt-equity ratio as the weights without turning them into shares of the whole firm. Weights must add up to 100%; 1 and the ratio add up to more.',
        'Divide both by the total (1 + ratio): equity weight 1 / (1 + ratio), debt weight ratio / (1 + ratio).',
        { D1: '=1', D2: `=${de}` });
      add('de-weight-only', 'D2', `=${de}`,
        'Your equity weight is right, but the debt weight is the debt-equity ratio itself. The ratio is debt per unit of equity, not debt\'s share of the whole firm, so the two weights add up to more than 100%.',
        'Divide the ratio by (1 + ratio) to get the debt weight.');
      add('brackets-equity-weight', 'D1', `=1/1+${de}`,
        'The brackets are missing: Excel works out 1/1 first and then adds the ratio, so the equity weight is more than 100%.',
        'Put brackets around the bottom: =1/(1+ratio).');
      add('brackets-debt-weight', 'D2', `=${de}/1+${de}`,
        'The brackets are missing: Excel divides the ratio by 1 first and then adds the ratio again, so the debt weight is twice the ratio.',
        'Put brackets around the bottom: =ratio/(1+ratio).',
        { D2: `=${de}/1+${de}` });
      add('debt-weight-one-minus-de', 'D1', `=1-${de}/(1-${de})`,
        'You divided the ratio by (1 minus the ratio). The whole firm is equity plus debt, so you must ADD the ratio to 1, not take it away.',
        'Debt weight = ratio / (1 + ratio); equity weight = 1 / (1 + ratio).',
        { D2: `=${de}/(1-${de})`, D1: '=1-D2' });
      add('debt-weight-divided-twice', 'D2', `=1/(1+${de})*${de}/(1+${de})`,
        'You divided by (1 + ratio) two times: you took the equity weight and multiplied it by ratio / (1 + ratio). The debt weight is the ratio divided by (1 + ratio) only once.',
        'Debt weight = ratio / (1 + ratio).',
        { D2: `=D1*${de}/E1` });
      add('tax-in-value', 'D1', `=1/(1+${de}*(1-${t}))`,
        'You put the tax into the size of the firm (1 + ratio × (1 − tax)). The weights only describe how the firm is financed; the tax belongs to the cost of debt in the WACC, not to the weights.',
        'Use 1 + ratio as the whole firm: equity weight 1 / (1 + ratio), debt weight ratio / (1 + ratio).',
        { E1: `=1+${de}*(1-${t})`, D1: '=1/E1', D2: '=1-D1' });
      add('rounded-debt-weight', 'D1', `=1-${n.dw1}`,
        'You typed a rounded debt weight. Rounding a weight in the middle of the work moves the WACC away from the right answer.',
        'Let Excel keep the full number: point to the cell with ratio / (1 + ratio) instead of typing it.',
        { D2: `=${n.dw1}`, D1: '=1-D2' });
      add('wacc-uses-de', 'D3', `=D1*${re}+${de}*${rd}*(1-${t})`,
        'Your weights are right, but in the WACC you multiplied the cost of debt by the debt-equity ratio instead of the debt weight. The ratio is not the share of debt in the whole firm.',
        'Use the debt weight cell (ratio / (1 + ratio)) in the debt part of the WACC.');
      add('wacc-brackets-weight', 'D3', `=D1*${re}+${de}/1+${de}*${rd}*(1-${t})`,
        'In your one long WACC formula the brackets around (1 + ratio) are missing in the debt weight, so Excel divides the ratio by 1 and then adds the rest.',
        'Write the debt weight as ratio/(1+ratio) with brackets, or point to the debt weight cell.');
      add('wacc-one-minus-de', 'D3', `=D1*${re}+D2*${rd}*(1-${de})`,
        'In the debt part you multiplied by (1 − debt-equity ratio) instead of (1 − tax rate). The debt cost is lowered by the tax, because interest is tax deductible.',
        'Multiply the borrowing rate by (1 − tax rate).');
      add('wacc-times-1-plus-de', 'D3', `=(D1*${re}+D2*${rd}*(1-${t}))*(1+${de})`,
        'You multiplied the WACC by (1 + debt-equity ratio) at the end. The weights already take care of the debt; the WACC is just the weighted sum.',
        'Stop at equity weight × cost of equity + debt weight × borrowing rate × (1 − tax rate).');
      add('mm-relever', 'D3', `=D1*(${re}+${de}*(${re}-${rd}))+D2*${rd}*(1-${t})`,
        'You raised the cost of equity again with the Modigliani-Miller formula. The question already gives the return shareholders require with this debt, so it must be used as it is.',
        'Use the required return on equity directly in the WACC.');
    } else if (d.has(/Debt share/)) {
      const dv = d.at(/Debt share/);
      add('share-as-ratio', 'D2', `=${dv}/(1+${dv})`,
        'You treated the debt share as a debt-equity ratio and divided it by (1 + share). The question already gives debt as a share of all financing, so it is the debt weight as it is.',
        'Debt weight = the debt share; equity weight = 1 − the debt share.',
        { D2: `=${dv}/(1+${dv})`, D1: `=1/(1+${dv})` });
      add('share-weights-swapped', 'D1', `=${dv}`,
        'You used the debt share as the equity weight. The share given is the part of financing that is DEBT; equity is the rest.',
        'Equity weight = 1 − debt share; debt weight = the debt share.',
        { D1: `=${dv}`, D2: `=1-${dv}` });
    } else {
      const eq = d.at(/Equity \(market/), dbt = d.at(/Debt \(market/);
      add('mv-ratio-not-weight', 'D1', `=${eq}/${dbt}`,
        'You divided equity by debt. A weight is a share of the WHOLE firm, so equity must be divided by equity plus debt.',
        'Equity weight = equity / (equity + debt); debt weight = debt / (equity + debt).');
      add('mv-debt-over-equity', 'D2', `=${dbt}/${eq}`,
        'You divided debt by equity. That is the debt-equity ratio, not the debt weight: the weight divides by the whole firm (equity plus debt).',
        'Debt weight = debt / (equity + debt).');
      add('mv-weights-swapped', 'D2', `=${eq}/(${eq}+${dbt})`,
        'You swapped the two weights: the debt weight got the equity share and the equity weight got the debt share.',
        'Equity weight = equity / total; debt weight = debt / total.',
        { D1: `=${dbt}/E1`, D2: `=${eq}/E1` });
    }
    // (b) the WACC itself
    add('simple-average', 'D3', `=(${re}+${rd}*(1-${t}))/2`,
        'You took the plain average of the two costs. The WACC is a WEIGHTED average: each cost counts as much as its share of the firm, so equity and debt do not count half each.',
        'Multiply each cost by its weight and add: equity weight × cost of equity + debt weight × after-tax cost of debt.');
    add('equity-only', 'D3', `=${re}`,
        d.has(/Debt-equity ratio/)
          ? 'Your WACC equals the return shareholders require. Either you left the debt out (the firm is also financed by cheaper debt, so it must be in the average), or you raised the cost of equity again with Modigliani-Miller and left out the tax, which lands on the same number. The required return given is already the levered one.'
          : 'You used the return shareholders require as the WACC and left the debt out. The firm is also financed by debt, which is cheaper, so it must be in the average.',
        'Add the debt part: debt weight × borrowing rate × (1 − tax rate).');
    add('rates-swapped', 'D3', `=D1*${rd}+D2*${re}*(1-${t})`,
        'You swapped the two rates: the equity weight is multiplied by the borrowing rate and the debt weight by the shareholders\' return.',
        'Equity weight × required return on equity + debt weight × borrowing rate × (1 − tax rate).');
    add('borrow-rate-for-equity', 'D3', `=D1*${rd}+D2*${rd}*(1-${t})`,
        'You used the borrowing rate as the cost of equity too. Shareholders carry more risk than lenders and require their own (higher) return.',
        'Use the required return on equity in the equity part.');
    add('equity-rate-for-debt', 'D3', `=D1*${re}+D2*${re}*(1-${t})`,
        'You used the shareholders\' required return as the rate in the debt part. Debt costs the borrowing rate, not the return on equity.',
        'Use the borrowing rate in the debt part: debt weight × borrowing rate × (1 − tax rate).');
    add('equity-weight-in-debt', 'D3', `=D1*${re}+D1*${rd}*(1-${t})`,
        'In the debt part you multiplied by the equity weight. Each cost must be multiplied by its own weight.',
        'Use the debt weight in the debt part.');
    add('no-tax', 'D3', `=D1*${re}+D2*${rd}`,
        'The tax saving on debt is missing: you used the borrowing rate before tax (or worked out the after-tax rate but pointed to the pre-tax one). Interest is tax deductible, so debt really costs only the rate times (1 − tax rate).',
        'Multiply the borrowing rate by (1 − tax rate) in the debt part.');
    add('equity-not-weighted', 'D3', `=${re}+D2*${rd}*(1-${t})`,
        'The cost of equity is not multiplied by the equity weight, so it counts in full and the WACC is far too high.',
        'Multiply the required return on equity by the equity weight.');
    add('debt-not-weighted', 'D3', `=D1*${re}+${rd}*(1-${t})`,
        'The after-tax cost of debt is not multiplied by the debt weight, so it counts as if the whole firm were debt.',
        'Multiply the after-tax cost of debt by the debt weight.');
    add('tax-on-everything', 'D3', `=(D1*${re}+D2*${rd})*(1-${t})`,
        'You took the tax off the cost of equity as well as the cost of debt. Only interest is tax deductible; dividends to shareholders are not, so the cost of equity stays as it is.',
        'Put (1 − tax rate) only on the borrowing rate.');
    add('tax-on-equity', 'D3', `=D1*${re}*(1-${t})+D2*${rd}`,
        'You put the (1 − tax rate) on the cost of equity instead of the cost of debt. The tax saving comes from interest on debt, not from what shareholders get.',
        'Move (1 − tax rate) to the debt part: debt weight × borrowing rate × (1 − tax rate).');
    add('tax-twice', 'D3', `=D1*${re}+D2*${rd}*(1-${t})*(1-${t})`,
        'You took the tax off the cost of debt two times. The tax saving is counted only once.',
        'Multiply the borrowing rate by (1 − tax rate) once.');
    add('tax-not-one-minus', 'D3', `=D1*${re}+D2*${rd}*${t}`,
        'You multiplied the borrowing rate by the tax rate. That is the tax SAVING, not what the debt costs after tax.',
        'Multiply by (1 − tax rate) instead of by the tax rate.');
    add('tax-divided', 'D3', `=D1*${re}+D2*${rd}/(1+${t})`,
        'You divided the borrowing rate by (1 + tax rate). The cost after tax is the rate times (1 − tax rate).',
        'Multiply the borrowing rate by (1 − tax rate).');
    add('tax-as-points', 'D3', `=D1*${re}+D2*(${rd}-${t})`,
        'You subtracted the tax rate from the borrowing rate. The tax takes away a PART of the interest, so you must multiply by (1 − tax rate), not subtract percentage points.',
        'Use borrowing rate × (1 − tax rate).');
    add('tax-saving-unweighted', 'D3', `=D1*${re}+D2*${rd}-${t}*${rd}`,
        'You took the tax saving (tax rate × borrowing rate) off the whole WACC without multiplying it by the debt weight. The saving only applies to the debt part.',
        'Write the debt part as debt weight × borrowing rate × (1 − tax rate).');
    add('rate-missing', 'D3', `=D1*${re}+D2*(1-${t})`,
        'The borrowing rate is missing from the debt part: you multiplied the debt weight only by (1 − tax rate).',
        'Debt part = debt weight × borrowing rate × (1 − tax rate).');
    add('debt-subtracted', 'D3', `=D1*${re}-D2*${rd}*(1-${t})`,
        'You subtracted the debt part instead of adding it. Debt is a cost too, so both parts are added.',
        'Use + between the equity part and the debt part.');
    add('tax-whole-number', 'D3', `=D1*${re}+D2*${rd}*(1-${r6(n.t * 100)})`,
        'You typed the tax rate as a whole number (like 28 instead of 28%), so (1 − tax) becomes a big negative number.',
        'Use the tax rate as a percent (point to its cell), so (1 − tax rate) is a number below 1.');
    add('rate-whole-number', 'D3', `=D1*${re}+D2*${r6(n.rd * 100)}*(1-${t})`,
        'You typed the borrowing rate as a whole number (like 7 instead of 7%), so the debt part is 100 times too big.',
        'Point to the cell with the borrowing rate, or type it with a % sign.');
    add('rounded-weights-in-wacc', 'D3', `=ROUND(D1,1)*${re}+ROUND(D2,1)*${rd}*(1-${t})`,
        'Your weights are right, but in the WACC you typed rounded weights instead of pointing to the weight cells, so the answer is a little off.',
        'Use the weight cells themselves in the WACC formula.');
    // the weights in numbers: when they are equal (or already round), some mistakes give the right number, so leave them out
    let wE;
    if (d.has(/Debt-equity ratio/)) wE = 1 / (1 + num(d.at(/Debt-equity ratio/)));
    else if (d.has(/Debt share/)) wE = 1 - num(d.at(/Debt share/));
    else { const a = num(d.at(/Equity \(market/)), b = num(d.at(/Debt \(market/)); wE = a / (a + b); }
    const drop = new Set();
    if (Math.abs(wE - 0.5) < 1e-9) ['weights-swapped', 'share-weights-swapped', 'mv-weights-swapped', 'simple-average', 'equity-weight-in-debt', 'rates-swapped'].forEach((x) => drop.add(x));
    if (Math.abs(wE * 10 - Math.round(wE * 10)) < 1e-9) ['rounded-weights-in-wacc', 'rounded-debt-weight'].forEach((x) => drop.add(x));
    return L.filter((e) => ref.cells[e.step] !== undefined && !drop.has(e.id));
  },
  // END wacc
  // BEGIN wacc-solve
  'wacc-solve': function lib(ex, d, ref) {
    const W = d.at(/WACC/), de = d.at(/Debt-equity/), t = d.at(/Tax rate/);
    const num = (c) => { const r = String(d.raw[c] ?? ''); const v = parseFloat(r.replace(/[%,]/g, '')); return /%\s*$/.test(r) ? v / 100 : v; };
    const r6 = (x) => Math.round(x * 1e6) / 1e6;
    const L = [];
    const add = (id, step, wrong, why, fix, over) => L.push(over ? { id, step, wrong, over, why, fix } : { id, step, wrong, why, fix });
    const nde = num(de), ew1 = Math.round(10 / (1 + nde)) / 10, dw1 = r6(1 - ew1);
    // the weights (all variants)
    add('one-minus-de-equity', 'D1', `=1-${de}`,
      'You took the equity weight as 1 minus the debt-equity ratio. The ratio is debt divided by EQUITY, not debt divided by the whole firm, so 1 minus it is not the equity share.',
      'Take equity as 1 and debt as the ratio: the whole firm is 1 + ratio, so the equity weight is 1 / (1 + ratio).');
    add('de-as-debt-weight', 'D2', `=${de}`,
      'You used the debt-equity ratio itself as the debt weight. The ratio compares debt with equity, but the weight must compare debt with the whole firm (debt plus equity).',
      'Debt weight = ratio / (1 + ratio).');
    add('total-two-plus-de-equity', 'D1', `=1/(2+${de})`,
      'You counted the whole firm as 1 + 1 + the ratio. With equity as 1, the firm is only equity plus debt: 1 + ratio.',
      'Equity weight = 1 / (1 + ratio), debt weight = ratio / (1 + ratio).');
    add('total-two-plus-de-debt', 'D2', `=${de}/(2+${de})`,
      'You counted the whole firm as 1 + 1 + the ratio. With equity as 1, the firm is only equity plus debt: 1 + ratio.',
      'Debt weight = ratio / (1 + ratio).');
    if (Math.abs(dw1 - nde / (1 + nde)) > 1e-9) add('rounded-weights', 'D2', `=${dw1}`,
      'You typed rounded weights instead of letting Excel keep the full numbers. The cost of equity comes from dividing by the equity weight, so even a small rounding moves the answer.',
      'Point to the weight cells (1 / (1 + ratio) and ratio / (1 + ratio)) instead of typing rounded numbers.',
      { D1: `=${ew1}`, D2: `=${dw1}` });
    if (d.has(/Cost of equity/)) {
      // the cost of equity is given, the pre-tax cost of debt is asked
      const re = d.at(/Cost of equity/);
      add('weights-swapped', 'D3', `=(${W}-${de}/(1+${de})*${re})/(1/(1+${de}))`,
        'You swapped the two weights: the equity part uses the debt share and you divide by the equity share. Each cost must go with its own weight.',
        'Equity weight = 1 / (1 + ratio) goes with the cost of equity; divide by the debt weight ratio / (1 + ratio).',
        { D1: `=${de}/(1+${de})`, D2: `=1/(1+${de})` });
      add('kd-no-weights', 'D3', `=${W}-${re}`,
        'You took the cost of equity straight off the WACC with no weights. The WACC is a weighted average, so the equity part is the equity weight times the cost of equity, and what is left must be divided by the debt weight.',
        'After-tax cost of debt = (WACC − equity weight × cost of equity) / debt weight.');
      add('kd-no-division', 'D3', `=${W}-D1*${re}`,
        'You took the equity part off the WACC but did not divide what is left by the debt weight. What is left is debt weight × cost of debt, not the cost of debt itself.',
        'Divide (WACC − equity weight × cost of equity) by the debt weight.');
      add('kd-divide-equity-weight', 'D3', `=(${W}-D1*${re})/D1`,
        'You divided by the equity weight. What is left after taking the equity part off the WACC is the DEBT part, so you must divide by the debt weight.',
        'Divide by the debt weight: (WACC − equity weight × cost of equity) / debt weight.');
      add('kd-debt-weight-on-equity', 'D3', `=(${W}-D2*${re})/D2`,
        'You multiplied the cost of equity by the debt weight. The cost of equity must be multiplied by the equity weight.',
        'Use (WACC − equity weight × cost of equity) / debt weight.');
      add('kd-brackets', 'D3', `=${W}-D1*${re}/D2`,
        'The brackets are missing: Excel divides only the equity part by the debt weight, not the whole difference.',
        'Put brackets around (WACC − equity weight × cost of equity) before dividing by the debt weight.');
      add('kd-sign', 'D3', `=(${W}+D1*${re})/D2`,
        'You added the equity part to the WACC instead of taking it off. To find what is left for debt, the equity part must be subtracted.',
        'Use (WACC − equity weight × cost of equity) / debt weight.');
      add('pretax-no-gross-up', 'D4', '=D3',
        'You stopped at the after-tax cost of debt. The WACC uses the cost of debt after tax, so to get the pre-tax cost you must undo the tax.',
        'Divide the after-tax cost of debt by (1 − tax rate).');
      add('pretax-times-one-minus-t', 'D4', `=D3*(1-${t})`,
        'You took the tax off once more instead of undoing it. The number from the WACC is already after tax; the pre-tax cost is higher.',
        'Divide by (1 − tax rate) instead of multiplying.');
      add('pretax-times-one-plus-t', 'D4', `=D3*(1+${t})`,
        'You multiplied by (1 + tax rate). Undoing "times (1 − tax rate)" means dividing by (1 − tax rate), which is not the same.',
        'Divide the after-tax cost of debt by (1 − tax rate).');
      add('pretax-divide-t', 'D4', `=D3/${t}`,
        'You divided by the tax rate instead of by (1 − tax rate).',
        'Divide the after-tax cost of debt by (1 − tax rate).');
      return L.filter((e) => ref.cells[e.step] !== undefined);
    }
    const pre = d.has(/Pre-tax cost of debt/);
    const kd = pre ? d.at(/Pre-tax cost of debt/) : d.at(/After-tax cost of debt/);
    const nkd = num(kd), nt = num(t);
    // the after-tax cost of debt
    if (pre) {
      add('no-tax', 'D3', `=${kd}`,
        'You did not take the tax off the cost of debt. Interest is tax deductible, so the WACC uses the cost of debt AFTER tax: the pre-tax cost times (1 − tax rate).',
        'Multiply the pre-tax cost of debt by (1 − tax rate).');
      add('tax-twice', 'D3', `=${kd}*(1-${t})*(1-${t})`,
        'You took the tax off the cost of debt two times. The tax saving is counted only once.',
        'Multiply the pre-tax cost of debt by (1 − tax rate) once.');
      add('tax-brackets', 'D3', `=${kd}*1-${t}`,
        'The brackets are missing: Excel multiplies by 1 and then subtracts the whole tax rate, so the cost of debt turns negative.',
        'Write it with brackets: =pre-tax cost*(1-tax rate).');
      add('tax-not-one-minus', 'D3', `=${kd}*${t}`,
        'You multiplied the cost of debt by the tax rate. That is the tax saving, not what the debt costs after tax.',
        'Multiply by (1 − tax rate).');
      add('tax-whole-number', 'D3', `=${kd}*(1-${r6(nt * 100)})`,
        'You typed the tax rate as a whole number (like 30 instead of 30%), so (1 − tax) becomes a big negative number.',
        'Point to the tax rate cell, so (1 − tax rate) is a number below 1.');
      add('kd-whole-number', 'D3', `=${r6(nkd * 100)}*(1-${t})`,
        'You typed the cost of debt as a whole number (like 5 instead of 5%), so it is 100 times too big.',
        'Point to the cell with the cost of debt, or type it with a % sign.');
      if (Math.abs(Math.round(nkd * (1 - nt) * 100) / 100 - nkd * (1 - nt)) > 1e-9) add('rounded-kd', 'D3', `=${Math.round(nkd * (1 - nt) * 100) / 100}`,
        'You typed a rounded after-tax cost of debt. Rounding a middle step moves the cost of equity away from the right answer.',
        'Let Excel keep the full number: =pre-tax cost*(1-tax rate).');
      add('tax-after-division', 'D4', `=(${W}-D2*${kd})/D1*(1-${t})`,
        'You put the (1 − tax rate) on the cost of equity at the end instead of on the cost of debt. The tax only lowers the cost of debt; the cost of equity is never taxed.',
        'Use the after-tax cost of debt inside: (WACC − debt weight × pre-tax cost × (1 − tax rate)) / equity weight.');
      add('tax-rate-in-debt-part', 'D4', `=(${W}-D2*${kd}*${t})/D1`,
        'In the debt part you multiplied by the tax rate instead of by (1 − tax rate), so you took off only the tax saving, not the cost of debt.',
        'Use pre-tax cost × (1 − tax rate) in the debt part.');
      add('wacc-minus-tax-shield', 'D4', `=${W}-${kd}*${t}`,
        'You took only the tax saving on debt off the WACC, with no weights. The debt part is debt weight × cost of debt after tax, and what is left must be divided by the equity weight.',
        'Cost of equity = (WACC − debt weight × after-tax cost of debt) / equity weight.');
      add('three-slips', 'D4', `=${W}-${de}*${kd}`,
        'Three things went wrong together: the debt-equity ratio was used as the debt weight, the tax was not taken off the cost of debt, and the result was not divided by the equity weight.',
        'Cost of equity = (WACC − debt weight × pre-tax cost × (1 − tax rate)) / equity weight, with debt weight = ratio / (1 + ratio).');
      add('swapped-pretax-debt-weight', 'D4', `=(${W}-D1*${kd})/D2`,
        'Several slips together: the weights are swapped (the debt part uses the equity weight and you divide by the debt weight), and the cost of debt is not after tax.',
        'Cost of equity = (WACC − debt weight × pre-tax cost × (1 − tax rate)) / equity weight.');
    } else {
      add('taxed-again', 'D3', `=${kd}*(1-${t})`,
        'The cost of debt in the question is already AFTER tax, but you took the tax off again. The tax saving is counted only once.',
        'Use the after-tax cost of debt as it is given.');
      add('grossed-up', 'D3', `=${kd}/(1-${t})`,
        'You turned the after-tax cost of debt back into a pre-tax cost. The WACC uses the cost of debt AFTER tax, which the question already gives you.',
        'Use the after-tax cost of debt as it is given.');
    }
    // the cost of equity
    add('weights-swapped', 'D4', `=(${W}-1/(1+${de})*D3)/(${de}/(1+${de}))`,
      'You swapped the two weights: the debt part uses the equity share and you divide by the debt share. Each cost must go with its own weight.',
      'Debt weight = ratio / (1 + ratio) goes with the cost of debt; divide by the equity weight 1 / (1 + ratio).',
      { D1: `=${de}/(1+${de})`, D2: `=1/(1+${de})` });
    add('weights-not-converted', 'D4', `=${W}-${de}*D3`,
      'Your answer is the WACC minus the debt-equity ratio times the cost of debt. Either you used 1 and the ratio as the weights without turning them into shares of the whole firm, or the brackets are missing so only the debt part was divided by the equity weight (which gives the same number).',
      'Use debt weight = ratio / (1 + ratio) and equity weight = 1 / (1 + ratio), and put brackets around the top: =(WACC-debt weight*cost of debt)/equity weight.',
      { D1: '=1', D2: `=${de}` });
    add('no-weights', 'D4', `=${W}-D3`,
      'You took the cost of debt straight off the WACC with no weights. The WACC is a weighted average, so only debt weight × cost of debt is taken off, and the rest is divided by the equity weight.',
      'Cost of equity = (WACC − debt weight × after-tax cost of debt) / equity weight.');
    add('re-is-wacc', 'D4', `=${W}`,
      'You took the WACC as the cost of equity. The WACC mixes equity and the cheaper debt, so the cost of equity must be higher than the WACC.',
      'Take the debt part off the WACC and divide by the equity weight.');
    add('wacc-over-one-plus-de', 'D4', `=${W}/(1+${de})`,
      'You divided the WACC by (1 + debt-equity ratio). That only multiplies the WACC by the equity weight; the debt part is never taken off.',
      'Cost of equity = (WACC − debt weight × after-tax cost of debt) / equity weight.');
    add('de-in-debt-part', 'D4', `=(${W}-${de}*D3)/D1`,
      'In the debt part you multiplied the cost of debt by the debt-equity ratio instead of the debt weight. The ratio is debt per unit of equity, not debt\'s share of the firm.',
      'Use the debt weight: ratio / (1 + ratio).');
    add('divide-debt-weight', 'D4', `=(${W}-D2*D3)/D2`,
      'You divided by the debt weight at the end. What is left after the debt part is the EQUITY part, so you must divide by the equity weight.',
      'Divide by the equity weight 1 / (1 + ratio).');
    add('equity-weight-in-debt-part', 'D4', `=(${W}-D1*D3)/D1`,
      'In the debt part you multiplied the cost of debt by the equity weight. The cost of debt goes with the debt weight.',
      'Use the debt weight in the debt part.');
    add('no-division', 'D4', `=${W}-D2*D3`,
      'You took the debt part off the WACC but did not divide by the equity weight. What is left is equity weight × cost of equity, not the cost of equity itself.',
      'Divide (WACC − debt weight × after-tax cost of debt) by the equity weight.');
    add('no-subtraction', 'D4', `=${W}/D1`,
      'You divided the WACC by the equity weight but never took the debt part off. Part of the WACC comes from debt, and that part must go first.',
      'Subtract debt weight × after-tax cost of debt from the WACC before dividing.');
    add('debt-not-weighted', 'D4', `=(${W}-D3)/D1`,
      'You took the whole after-tax cost of debt off the WACC instead of only the debt weight times it. Debt is only part of the firm.',
      'Take off debt weight × after-tax cost of debt, then divide by the equity weight.');
    add('divide-before-subtract', 'D4', `=${W}/D1-D2*D3`,
      'You divided only the WACC by the equity weight and then took off the debt part, which is not divided. The whole difference must be divided.',
      'Put brackets around (WACC − debt weight × cost of debt), then divide by the equity weight.');
    add('extra-tax', 'D4', `=(${W}-D2*D3)/D1*(1-${t})`,
      'After dividing by the equity weight you multiplied by (1 − tax rate) once more. The cost of equity is not taxed: only the cost of debt gets the tax saving.',
      'Stop at (WACC − debt weight × after-tax cost of debt) / equity weight.');
    add('divided-twice', 'D4', `=(${W}-D2*D3)/D1/D1`,
      'You divided by the equity weight two times. One division is enough to turn the equity part into the cost of equity.',
      'Divide by the equity weight once.');
    add('sign', 'D4', `=(${W}+D2*D3)/D1`,
      'You added the debt part to the WACC instead of taking it off. The debt part must be removed to leave only the equity part.',
      'Use (WACC − debt weight × after-tax cost of debt) / equity weight.');
    return L.filter((e) => ref.cells[e.step] !== undefined);
  },
  // END wacc-solve
  // BEGIN cost-of-debt
  'cost-of-debt': function lib(ex, d, ref) {
    const c = d.at(/^Coupon rate$/), T = d.at(/^Years left$/), q = d.at(/^Bond price/), face = d.at(/^Face value$/), t = d.at(/^Tax rate$/);
    const dp = d.at(/^Preference dividend$/), pp = d.at(/^Preference share price$/);
    const L = [];
    const num = (x) => { const r = String(d.raw[x] ?? ''); const v = parseFloat(r.replace(/[%,]/g, '')); return /%\s*$/.test(r) ? v / 100 : v; };
    // the half-year yield, worked out here (bisection) to get the rounded number a student types
    const n = { c: num(c), T: num(T), q: num(q), F: num(face) };
    const pv = (y) => { let s = 0; for (let k = 1; k <= 2 * n.T; k++) s += n.c * n.F / 2 / (1 + y) ** k; return s + n.F / (1 + y) ** (2 * n.T); };
    let lo = 0.000001, hi = 1; for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (pv(m) > n.q / 100 * n.F) lo = m; else hi = m; }
    const yR = Math.round(lo * 1000) / 1000;
    const add = (id, step, wrong, why, fix, over) => L.push(over ? { id, step, wrong, over, why, fix } : { id, step, wrong, why, fix });
    // (a) the inputs of RATE
    add('full-coupon', 'D3', `=RATE(2*${T},${c}*${face},-D2,${face})`,
      'You used the whole yearly coupon for each half-year. The bond pays twice a year, so each payment is only half of the yearly coupon.',
      'Divide the yearly coupon by 2: coupon rate × face value / 2.', { D1: `=${c}*${face}` });
    add('coupon-after-tax', 'D3', `=RATE(2*${T},${c}*${face}/2*(1-${t}),-D2,${face})`,
      'You took the tax off the coupon before finding the yield. RATE must find the yield the bond really pays BEFORE tax; the tax is taken off afterwards, in the after-tax step.',
      'Use the plain half-year coupon in RATE, and multiply the yearly yield by (1 − tax rate) only at the end.', { D1: `=${c}*${face}/2*(1-${t})` });
    add('price-at-face', 'D3', `=RATE(2*${T},D1,-${face},${face})`,
      'You used the face value as the bond price. The bond trades at a different price (a percent of face value), and the yield depends on what you pay for it today.',
      'Bond price = price in percent / 100 × face value.', { D2: `=${face}` });
    add('price-no-face', 'D3', `=RATE(2*${T},D1,-${q},${face})`,
      'You used the price in percent as if it were money. The price is a percent of the face value, so it must be turned into money first.',
      'Bond price = price in percent / 100 × face value.', { D2: `=${q}` });
    add('price-pref-price', 'D3', `=RATE(2*${T},D1,-${pp}/100*${face},${face})`,
      'You took the preference share price instead of the bond price. The bond yield must use the bond\'s own price.',
      'Use the bond price (percent of face) / 100 × face value.', { D2: `=${pp}/100*${face}` });
    add('price-not-percent', 'D3', `=RATE(2*${T},D1,-${q}*${face},${face})`,
      'You typed the price as a whole number instead of a percent: the price became 100 times the real price, so RATE gives an error or a nonsense rate.',
      'Divide the price by 100 (or type it with %): price / 100 × face value.', { D2: `=${q}*${face}` });
    // (b) RATE itself
    add('years-not-half', 'D3', `=RATE(${T},D1,-D2,${face})`,
      'You used the number of years in RATE, but the coupons are paid every half-year. With a half-year coupon the number of periods must be half-years too: twice the years.',
      'Use 2 × years as the number of periods in RATE.');
    add('rate-price-positive', 'D3', `=RATE(2*${T},D1,D2,${face})`,
      'The price in RATE has the wrong sign. You pay the price today (money out, a minus) and get the coupons and face value later (money in, a plus); with all signs the same RATE gives a nonsense rate.',
      'Put a minus in front of the price: RATE(periods, coupon, -price, face value).');
    add('rate-no-fv', 'D3', `=RATE(2*${T},D1,-D2)`,
      'The face value is missing in RATE, so the bond is treated as if it paid nothing back at the end. A bond repays its face value at maturity.',
      'Add the face value as the last part: RATE(periods, coupon, -price, face value).');
    add('rate-type-1', 'D3', `=RATE(2*${T},D1,-D2,${face},1)`,
      'You added type 1 in RATE, which means payments at the START of each period. Bond coupons are paid at the END of each half-year.',
      'Leave out the type (or use 0): RATE(periods, coupon, -price, face value).');
    add('rate-fv-price', 'D3', `=RATE(2*${T},D1,-D2,D2)`,
      'You put the bond price as the amount repaid at the end. At maturity the bond repays its face value, not today\'s price.',
      'Use the face value as the last part of RATE.');
    add('rounded-yield', 'D3', `=${yR}`,
      'You typed a rounded half-year yield instead of using the RATE result. The cost of debt is sensitive to small changes, so the rounded number gives wrong answers.',
      'Point to the RATE cell instead of typing the number.');
    // (c) half-year to year
    add('not-annualised', 'D4', '=D3',
      'You used the half-year yield as the yearly cost of debt. RATE gives the yield for one period, which is half a year here.',
      'Multiply the half-year yield by 2.');
    add('annualised-twice', 'D4', '=D3*4',
      'You multiplied the half-year yield by 4. A year has two half-years, so it is times 2.',
      'Multiply the half-year yield by 2 only once.');
    add('effective-annual', 'D4', '=(1+D3)^2-1',
      'You compounded the half-year yield to an effective yearly rate. The cost of debt of a bond is quoted as the half-year yield times 2 (the yearly yield to maturity), not compounded.',
      'Use half-year yield × 2.');
    add('coupon-as-yield', 'D4', `=${c}`,
      'Your cost of debt equals the coupon rate: you used the coupon rate itself, or put the face value in RATE as the price (which always gives back the coupon rate). The coupon only fixes the payments; the bond trades at a different price, so investors earn a different yield.',
      'Find the yield to maturity with RATE using the bond\'s price, then multiply by 2.');
    add('current-yield', 'D4', `=${c}*${face}/D2`,
      'Your cost of debt is the current yield (yearly coupon divided by the price). That ignores the gain or loss when the bond is repaid at face value, so it is not the yield to maturity. (RATE also gives this number if the price is put in as the amount repaid at the end.)',
      'Use RATE with the half-year coupon, the price and the face value, then multiply by 2.');
    add('approx-ytm', 'D4', `=(${c}*${face}+(${face}-D2)/${T})/((${face}+D2)/2)`,
      'You used the rule-of-thumb formula for the yield. It is only an approximation; the exercise wants the exact yield from RATE.',
      'Use RATE(2 × years, half-year coupon, -price, face value) and multiply by 2.');
    add('premium-current-yield', 'D4', `=(${c}*${face}-(D2-${face})/${T})/${face}`,
      'You took the premium per year off the coupon and divided by the face value. That is a rough shortcut, not the yield to maturity, and it ignores the timing of the payments.',
      'Use RATE(2 × years, half-year coupon, -price, face value) and multiply by 2.');
    // (d) after tax
    add('no-tax', 'D5', '=D4',
      'You did not take the tax off. Interest is tax deductible, so the firm\'s real cost of debt is the pre-tax cost times (1 − tax rate).',
      'Multiply the pre-tax cost of debt by (1 − tax rate).');
    add('tax-not-one-minus', 'D5', `=D4*${t}`,
      'You multiplied by the tax rate. That gives the tax saving, not the cost of debt after tax.',
      'Multiply by (1 − tax rate).');
    add('tax-twice', 'D5', `=D4*(1-${t})*(1-${t})`,
      'You took the tax off two times. The tax saving is counted only once.',
      'Multiply the pre-tax cost by (1 − tax rate) once.');
    add('tax-as-points', 'D5', `=D4-${t}`,
      'You subtracted the tax rate from the cost of debt. The tax takes away a PART of the interest, so you multiply by (1 − tax rate), not subtract percentage points.',
      'Use pre-tax cost × (1 − tax rate).');
    add('tax-brackets', 'D5', `=D4*1-${t}`,
      'The brackets are missing: Excel multiplies by 1 and then subtracts the whole tax rate.',
      'Write it with brackets: =pre-tax cost*(1-tax rate).');
    add('tax-divided', 'D5', `=D4/(1-${t})`,
      'You divided by (1 − tax rate), which makes the cost higher. The tax saving makes debt cheaper, so multiply instead.',
      'Multiply the pre-tax cost by (1 − tax rate).');
    add('tax-on-coupon-rate', 'D5', `=${c}*(1-${t})`,
      'In the after-tax step you used the coupon rate instead of the yield you found. The after-tax cost must start from the pre-tax cost of debt (the yield).',
      'Multiply the pre-tax cost of debt (the yearly yield) by (1 − tax rate).');
    add('tax-on-pref-cost', 'D5', '=D6*(1-${t})'.replace('${t}', t),
      'In the after-tax step you pointed to the cost of preference shares instead of the cost of debt.',
      'Multiply the pre-tax cost of debt (the yearly yield) by (1 − tax rate).');
    // (e) preference shares
    add('pref-taxed', 'D6', `=${dp}/${pp}*(1-${t})`,
      'You took the tax off the cost of preference shares. Preference dividends are paid out of profit after tax and are not tax deductible, so there is no tax saving.',
      'Cost of preference shares = dividend / price, with no tax.');
    add('pref-over-face', 'D6', `=${dp}/${face}`,
      'You divided the preference dividend by the bond\'s face value. The cost of preference shares uses the preference share price.',
      'Divide the dividend by the preference share price.');
    add('pref-over-bond-price', 'D6', `=${dp}/${q}`,
      'You divided the preference dividend by the bond price. The cost of preference shares uses the preference share price.',
      'Divide the dividend by the preference share price.');
    add('pref-halved', 'D6', `=${dp}/2/${pp}`,
      'You halved the preference dividend as if it were paid twice a year like the bond. The dividend given is per year, and we want a yearly cost.',
      'Divide the full yearly dividend by the preference share price.');
    add('pref-inverted', 'D6', `=${pp}/${dp}`,
      'You divided the price by the dividend. The cost is what you get per unit of money paid: dividend divided by price.',
      'Use dividend / preference share price.');
    // a bond that trades at face value: its yield is the coupon rate, so these mistakes give the right number
    const drop = new Set(Math.abs(n.q - 100) < 1e-9 ? ['price-at-face', 'years-not-half', 'rate-fv-price', 'coupon-as-yield', 'current-yield', 'approx-ytm', 'premium-current-yield', 'tax-on-coupon-rate'] : []);
    if (Math.abs(yR - lo) < 1e-9) drop.add('rounded-yield');
    return L.filter((e) => ref.cells[e.step] !== undefined && !drop.has(e.id));
  },
  // END cost-of-debt
  // BEGIN flotation
  'flotation': function lib(ex, d, ref) {
    const I = d.at(/Amount needed/), de = d.at(/Debt-equity/), fe = d.at(/Issue cost, shares/), fd = d.at(/Issue cost, bonds/), re = d.at(/Cost of equity/), rd = d.at(/coupon/), t = d.at(/Tax rate/), cf = d.at(/cash flow/i);
    const num = (x) => { const r = String(d.raw[x] ?? ''); const v = parseFloat(r.replace(/[%,]/g, '')); return /%\s*$/.test(r) ? v / 100 : v; };
    const r6 = (x) => Math.round(x * 1e6) / 1e6;
    const L = [];
    const add = (id, step, wrong, why, fix, over) => L.push(over ? { id, step, wrong, over, why, fix } : { id, step, wrong, why, fix });
    // (a) the weights
    add('de-as-equity-weight', 'D3', `=${de}*${fe}+(1-${de})*${fd}`,
      'You used the debt-equity ratio as the equity weight. The ratio is debt divided by equity, not a share of the whole firm; the equity weight is 1 / (1 + ratio).',
      'Take equity as 1 and debt as the ratio: equity weight = 1 / (1 + ratio), debt weight = 1 − equity weight.',
      { D1: `=${de}` });
    add('weights-swapped', 'D3', `=${de}/(1+${de})*${fe}+1/(1+${de})*${fd}`,
      'You swapped the two weights: the equity weight got the debt share and the debt weight got the equity share. So the share fee and the bond fee (and later the two costs in the WACC) are weighted the wrong way round.',
      'Equity weight = 1 / (1 + ratio) goes with the share fee and the cost of equity; debt weight = ratio / (1 + ratio) goes with the bond fee and the bond cost.',
      { D1: `=${de}/(1+${de})`, D2: '=1-D1' });
    add('de-as-debt-weight', 'D3', `=D1*${fe}+${de}*${fd}`,
      'You used the debt-equity ratio itself as the debt weight. The ratio compares debt with equity, not with the whole firm, so the two weights add up to more than 100%.',
      'Debt weight = ratio / (1 + ratio), or 1 minus the equity weight.',
      { D2: `=${de}` });
    add('one-minus-de-equity', 'D3', `=(1-${de})*${fe}+${de}*${fd}`,
      'You took the equity weight as 1 minus the debt-equity ratio. The ratio is debt divided by EQUITY, not by the whole firm.',
      'Equity weight = 1 / (1 + ratio).',
      { D1: `=1-${de}` });
    // (b) the weighted flotation cost
    add('fee-plain-average', 'D3', `=(${fe}+${fd})/2`,
      'You took the plain average of the two issue costs. The firm raises more of one kind of money than the other, so each fee must count with its weight.',
      'Weighted fee = equity weight × share fee + debt weight × bond fee.');
    add('fee-equity-only', 'D3', `=${fe}`,
      'You used only the share issue cost. Part of the money comes from new bonds, which have their own (lower) fee.',
      'Weighted fee = equity weight × share fee + debt weight × bond fee.');
    add('fee-bond-term-missing', 'D3', `=D1*${fe}`,
      'The bond part is missing: you only have equity weight × share fee. The debt part of the money also costs a fee.',
      'Add debt weight × bond fee.');
    add('fee-whole-numbers', 'D3', `=D1*${r6(num(fe) * 100)}+D2*${r6(num(fd) * 100)}`,
      'You typed the fees as whole numbers (like 11 instead of 11%), so the flotation cost is 100 times too big.',
      'Point to the fee cells (or type the fees with a % sign).');
    add('fee-weights-unweighted-sum', 'D3', `=${fe}+${fd}`,
      'You added the two fees without weights. Each fee only applies to its part of the money.',
      'Weighted fee = equity weight × share fee + debt weight × bond fee.');
    // (c) the amount to raise
    add('no-gross-up', 'D4', `=${I}`,
      'You raised only the amount needed. The fees are paid out of the money raised, so the firm must raise MORE to have the amount it needs left after fees.',
      'Amount to raise = amount needed / (1 − weighted flotation cost).');
    add('gross-up-multiply', 'D4', `=${I}*(1+D3)`,
      'You multiplied the amount by (1 + fee). The fee is a share of the amount RAISED, not of the amount needed, so this is a little too small.',
      'Divide instead: amount needed / (1 − weighted flotation cost).');
    add('gross-up-times-one-minus', 'D4', `=${I}*(1-D3)`,
      'You multiplied the amount by (1 − fee). That is what is left after paying fees on the amount needed, so it is less than the firm needs.',
      'Divide instead: amount needed / (1 − weighted flotation cost).');
    add('gross-up-bond-fee', 'D4', `=${I}/(1-${fd})`,
      'You grossed up with the bond fee only. The money comes from both shares and bonds, so you must use the weighted fee.',
      'Divide by (1 − weighted flotation cost).');
    add('gross-up-share-fee', 'D4', `=${I}/(1-${fe})`,
      'You grossed up with the share fee only. The money comes from both shares and bonds, so you must use the weighted fee.',
      'Divide by (1 − weighted flotation cost).');
    add('gross-up-twice', 'D4', `=${I}/(1-D3)/(1-D3)`,
      'You divided by (1 − fee) two times, so the fees are counted twice.',
      'Divide by (1 − weighted flotation cost) once.');
    add('gross-up-brackets', 'D4', `=${I}/1-D3`,
      'The brackets are missing: Excel divides by 1 and then subtracts the fee, so you get the amount minus a small percent.',
      'Write =amount/(1-fee) with brackets.');
    add('fee-added-as-money', 'D4', `=${I}+D3`,
      'You added the fee rate to the amount as if it were money. The fee is a percent of the amount raised, so it must gross the amount up by dividing.',
      'Amount to raise = amount needed / (1 − weighted flotation cost).');
    add('divide-by-fee', 'D4', `=${I}/D3`,
      'You divided the amount by the fee itself. You must divide by the part that is LEFT after the fee: 1 − fee.',
      'Amount to raise = amount needed / (1 − weighted flotation cost).');
    // (d) the WACC
    add('wacc-plain-average', 'D5', `=(${re}+${rd}*(1-${t}))/2`,
      'You took the plain average of the cost of equity and the after-tax bond cost. The WACC is a WEIGHTED average: each cost counts with its share of the firm.',
      'WACC = equity weight × cost of equity + debt weight × coupon × (1 − tax rate).');
    add('wacc-no-weights', 'D5', `=${re}+${rd}*(1-${t})`,
      'You added the two costs without weights. Each cost must be multiplied by its share of the firm.',
      'WACC = equity weight × cost of equity + debt weight × coupon × (1 − tax rate).');
    add('wacc-no-tax', 'D5', `=D1*${re}+D2*${rd}`,
      'The tax saving on debt is missing. Interest is tax deductible, so the bond really costs the coupon times (1 − tax rate).',
      'Multiply the bond coupon by (1 − tax rate) in the WACC.');
    add('wacc-tax-not-one-minus', 'D5', `=D1*${re}+D2*${rd}*${t}`,
      'You multiplied the bond cost by the tax rate. That is the tax saving, not the cost after tax.',
      'Multiply by (1 − tax rate).');
    add('wacc-tax-everything', 'D5', `=(D1*${re}+D2*${rd})*(1-${t})`,
      'You took the tax off the whole WACC, so the cost of equity is taxed too. Only interest on debt is tax deductible.',
      'Put (1 − tax rate) only on the bond coupon.');
    add('wacc-tax-twice', 'D5', `=D1*${re}+D2*${rd}*(1-${t})*(1-${t})`,
      'You took the tax off the bond cost two times. The tax saving counts only once.',
      'Multiply the coupon by (1 − tax rate) once.');
    add('wacc-equity-cost-for-debt', 'D5', `=D1*${re}+D2*${re}*(1-${t})`,
      'You used the cost of equity in the debt part. Bonds issued at par cost their coupon rate, which is lower.',
      'Use the bond coupon in the debt part: debt weight × coupon × (1 − tax rate).');
    add('wacc-fee-in-cost', 'D5', `=D1*${re}+D2*(${rd}*(1-${t})+${fd})`,
      'You added the bond issue cost into the cost of debt. In this method the fees are handled by raising more money (the amount to raise), so putting them in the discount rate counts them twice.',
      'Leave the fees out of the WACC: equity weight × cost of equity + debt weight × coupon × (1 − tax rate).');
    add('wacc-coupon-whole-number', 'D5', `=D1*${re}+D2*${r6(num(rd) * 100)}*(1-${t})`,
      'You typed the coupon as a whole number (like 5.5 instead of 5.5%), so the debt part is 100 times too big.',
      'Point to the coupon cell (or type it with a % sign).');
    add('wacc-brackets', 'D5', `=D1*${re}+D2*${rd}*1-${t}`,
      'The brackets are missing: Excel multiplies by 1 and then subtracts the whole tax rate from the WACC.',
      'Write the debt part as debt weight*coupon*(1-tax rate) with brackets.');
    // (e) the NPV
    add('npv-cost-of-equity', 'D6', `=${cf}/${re}-D4`,
      'You discounted the cash flow at the cost of equity. The plant is paid for with both shares and bonds, so the right rate is the WACC.',
      'Value of the plant = yearly cash flow / WACC; then subtract the amount raised.');
    add('npv-after-tax-coupon', 'D6', `=${cf}/(${rd}*(1-${t}))-D4`,
      'You discounted the cash flow at the after-tax bond cost. The plant is paid for with both shares and bonds, so the right rate is the WACC.',
      'Divide the yearly cash flow by the WACC.');
    add('npv-by-fee', 'D6', `=${cf}/D3-D4`,
      'You divided the cash flow by the flotation cost. The value of a cash flow for ever is cash flow divided by the discount rate, the WACC.',
      'Divide the yearly cash flow by the WACC.');
    add('npv-annuity', 'D6', `=PV(D5,20,-${cf})-D4`,
      'You valued the cash flow as an annuity for a fixed number of years. The plant gives the cash flow for ever, so its value is a perpetuity: cash flow divided by the WACC.',
      'Value of the plant = yearly cash flow / WACC.');
    add('npv-needed-not-raised', 'D6', `=${cf}/D5-${I}`,
      'You subtracted only the amount needed. The firm must really pay out the amount RAISED (needed plus fees), so that is the cost of the plant.',
      'Subtract the amount to raise (the grossed-up amount).');
    add('npv-subtract-before', 'D6', `=(${cf}-D4)/D5`,
      'You subtracted the amount raised from the yearly cash flow before dividing by the WACC. The amount raised is paid once, today; only the yearly cash flow is turned into a value by dividing by the WACC.',
      'NPV = yearly cash flow / WACC − amount to raise.');
    add('npv-extra-discount', 'D6', `=(${cf}/D5-D4)/(1+D5)`,
      'You discounted the NPV one more year. Cash flow / WACC is already the value today, and the amount raised is paid today too.',
      'NPV = yearly cash flow / WACC − amount to raise, with no extra discounting.');
    add('npv-taxed-cf', 'D6', `=${cf}*(1-${t})/D5-D4`,
      'You took tax off the cash flow, but the question already gives the AFTER-tax cash flow.',
      'Use the yearly cash flow as given.');
    add('npv-no-investment', 'D6', `=${cf}/D5`,
      'You found the value of the plant but did not subtract what it costs. NPV is the value minus the money paid today.',
      'Subtract the amount to raise.');
    // when the weighted fee happens to equal the WACC, dividing by the fee gives the right NPV
    const wE = 1 / (1 + num(de)), fee = wE * num(fe) + (1 - wE) * num(fd), wacc = wE * num(re) + (1 - wE) * num(rd) * (1 - num(t));
    const drop = new Set(Math.abs(fee - wacc) < 1e-9 ? ['npv-by-fee'] : []);
    return L.filter((e) => ref.cells[e.step] !== undefined && !drop.has(e.id));
  },
  // END flotation
  // BEGIN wacc-market
  'wacc-market': function lib(ex, d, ref) {
    const nb = d.at(/^Number of bonds/), c = d.at(/^Coupon rate/), T = d.at(/^Years to maturity/), q = d.at(/^Bond price/);
    const ns = d.at(/^Number of shares/), ps0 = d.at(/^Share price/), beta = d.at(/^Beta/);
    const np = d.at(/^Preference shares/), pp = d.at(/^Preference share price/), dp = d.at(/^Preference dividend/);
    const rf = d.at(/^Risk-free rate/), mrp = d.at(/^Market risk premium/), t = d.at(/^Tax rate/);
    const L = [];
    const add = (id, step, wrong, why, fix, over) => L.push(over ? { id, step, wrong, over, why, fix } : { id, step, wrong, why, fix });
    const rate = (n, pmt, pv) => `RATE(${n},${pmt},${pv},D1)`;
    // (a) market values
    add('debt-at-face', 'D2', `=${nb}*D1`,
      'You valued the bonds at their face value. The WACC weights use MARKET values, and the bonds trade at a percent of face value, not at face value.',
      'Market value of debt = number of bonds × face value × price in percent / 100.');
    add('debt-count-only', 'D2', `=${nb}`,
      'You used the number of bonds as their value. Each bond is worth its price, so the count must be multiplied by the price of one bond.',
      'Market value of debt = number of bonds × face value × price in percent / 100.');
    add('debt-no-face', 'D2', `=${nb}*${q}/100`,
      'You forgot the face value of one bond: the price in percent / 100 is only a fraction, it must be multiplied by the face value to get money.',
      'Market value of debt = number of bonds × face value × price in percent / 100.');
    add('debt-percent-by-10', 'D2', `=${nb}*D1*${q}/10`,
      'You divided the price in percent by 10 instead of 100, so the bonds are worth ten times too much.',
      'Divide the price in percent by 100.');
    add('debt-doubled', 'D2', `=${nb}*D1*${q}/100*2`,
      'You doubled the value of the bonds. Paying the coupon twice a year changes how often interest comes, not what the bonds are worth today; their value is just number × price.',
      'Market value of debt = number of bonds × face value × price in percent / 100, with no × 2.');
    add('pref-value-dividend', 'D4', `=${np}*${dp}`,
      'You multiplied the number of preference shares by their dividend. The market value uses their PRICE: number of shares × price.',
      'Market value of preference shares = number of preference shares × their price.');
    add('pref-value-share-price', 'D4', `=${np}*${ps0}`,
      'You used the price of the ordinary shares for the preference shares. Preference shares have their own price.',
      'Market value of preference shares = number × preference share price.');
    add('v-no-pref', 'D5', '=D2+D3',
      'You left the preference shares out of the total value. They are a third source of money, so V is debt + ordinary shares + preference shares, and the weights only add up to 1 with all three.',
      'Add the market value of the preference shares to V.');
    add('v-no-debt', 'D5', '=D3+D4',
      'You left the bonds out of the total value. Debt is a source of money too, so it must be in V and in the WACC.',
      'V = debt + ordinary shares + preference shares.');
    add('v-debt-twice', 'D5', '=D2+D3+D4+D2',
      'The bonds count two times in your total value: either you added them to V twice, or the value of the bonds itself was doubled. Each source belongs in V once, at its market value.',
      'V = debt + ordinary shares + preference shares, each once.');
    // (b) cost of equity (CAPM)
    add('capm-no-beta', 'D9', `=${rf}+${mrp}`,
      'You forgot the beta: risk-free rate + market risk premium is the return of the whole market. The CAPM multiplies the premium by the firm\'s own beta.',
      'Cost of equity = risk-free rate + beta × market risk premium.');
    add('capm-no-rf', 'D9', `=${beta}*${mrp}`,
      'The risk-free rate is missing. The CAPM starts from the risk-free rate and adds beta times the market risk premium.',
      'Cost of equity = risk-free rate + beta × market risk premium.');
    add('capm-mrp-twice', 'D9', `=${rf}+${beta}*${mrp}+${mrp}`,
      'You added the market risk premium one more time. The premium already is inside beta × market risk premium; it is not added again (it is a premium, not the market return).',
      'Cost of equity = risk-free rate + beta × market risk premium.');
    add('capm-brackets', 'D9', `=(${rf}+${beta})*${mrp}`,
      'The brackets are in the wrong place: the risk-free rate is multiplied by the premium too. Only beta multiplies the premium.',
      'Write =risk-free rate+beta*market risk premium.');
    add('capm-beta-added', 'D9', `=${rf}+${beta}+${mrp}`,
      'You added beta instead of multiplying the market risk premium by it.',
      'Cost of equity = risk-free rate + beta × market risk premium.');
    // (c) pre-tax cost of debt
    add('kd-coupon-rate', 'D13', `=${c}`,
      'You used the coupon rate as the cost of debt. The bonds do not trade at face value, so investors earn a different yield; the cost of debt is the yield to maturity.',
      'Find the half-year yield with RATE (coupon, price, face value) and multiply by 2.');
    add('kd-after-tax-coupon', 'D13', `=${c}*(1-${t})`,
      'You used the coupon after tax as the pre-tax cost of debt, and the WACC then takes the tax off a second time. The pre-tax cost is the bond\'s yield to maturity, with no tax yet.',
      'Use the yield to maturity from RATE × 2 here; the tax is taken off only once, in the WACC.');
    add('kd-current-yield', 'D13', `=${c}/(${q}/100)`,
      'You used the current yield (coupon divided by the price). That ignores the gain or loss when the bond is repaid at face value, so it is not the yield to maturity.',
      'Use RATE with the half-year coupon, the price and the face value, then multiply by 2.');
    add('kd-not-doubled', 'D13', '=D12',
      'You used the half-year yield from RATE as the yearly cost of debt. The coupons are paid every half-year, so RATE gives a half-year rate.',
      'Multiply the half-year yield by 2.');
    add('kd-effective', 'D13', '=(1+D12)^2-1',
      'You compounded the half-year yield. The cost of debt of a bond is quoted as half-year yield × 2, not compounded.',
      'Use 2 × the half-year yield.');
    add('kd-years-not-half', 'D13', `=2*${rate(T, 'D10', `-${q}*D1/100`)}`,
      'You used the number of years as the number of periods in RATE. The coupon is paid twice a year, so the periods are half-years: twice the years.',
      'Use 2 × years to maturity as the number of periods.',
      { D11: `=${T}` });
    add('kd-full-coupon', 'D13', `=2*${rate(`${T}*2`, `${c}*D1`, `-${q}*D1/100`)}`,
      'You put the whole yearly coupon in each half-year period of RATE. With half-year periods the coupon is half of the yearly coupon.',
      'Use coupon rate × face value / 2 as the payment in RATE.',
      { D10: `=${c}*D1` });
    add('kd-price-percent', 'D13', `=2*${rate('D11', 'D10', `-${q}`)}`,
      'In RATE you used the price in percent as if it were money. With a face value of 1,000 the price in money is the percent / 100 × 1,000.',
      'Use -price in percent / 100 × face value as the price in RATE.');
    add('kd-price-positive', 'D13', `=2*${rate('D11', 'D10', `${q}*D1/100`)}`,
      'The price in RATE has the wrong sign. You pay the price today (a minus) and get the coupons and face value later (a plus).',
      'Put a minus in front of the price in RATE.');
    add('kd-no-fv', 'D13', `=2*RATE(D11,D10,-${q}*D1/100)`,
      'The face value is missing in RATE, so the bond is treated as if it paid nothing back at the end.',
      'Add the face value as the last part of RATE.');
    // (d) preference shares
    add('kp-share-price', 'D14', `=${dp}/${ps0}`,
      'You divided the preference dividend by the ordinary share price. It must be divided by the preference share price.',
      'Cost of preference shares = preference dividend / preference share price.');
    add('kp-taxed', 'D14', `=${dp}/${pp}*(1-${t})`,
      'You took tax off the cost of preference shares. Preference dividends are not tax deductible, so there is no tax saving.',
      'Cost of preference shares = dividend / price, with no tax.');
    add('kp-inverted', 'D14', `=${pp}/${dp}`,
      'You divided the price by the dividend. The cost is dividend divided by price.',
      'Use dividend / preference share price.');
    // (e) WACC
    add('wacc-no-tax', 'D15', '=D6*D9+D7*D14+D8*D13',
      'The debt cost is used before tax. Interest is tax deductible, so in the WACC the cost of debt is multiplied by (1 − tax rate).',
      'Multiply the debt part by (1 − tax rate).');
    add('wacc-tax-everything', 'D15', `=(D6*D9+D7*D14+D8*D13)*(1-${t})`,
      'You took the tax off the whole WACC, so the costs of ordinary and preference shares are taxed too. Only interest on debt is tax deductible.',
      'Put (1 − tax rate) only on the debt part.');
    add('wacc-tax-twice', 'D15', `=D6*D9+D7*D14+D8*D13*(1-${t})*(1-${t})`,
      'You took the tax off the cost of debt two times. The tax saving counts only once.',
      'Multiply the cost of debt by (1 − tax rate) once.');
    add('wacc-plain-average', 'D15', `=(D9+D14+D13*(1-${t}))/3`,
      'You took the plain average of the three costs. The WACC is a WEIGHTED average: each cost counts with its market value share of the firm.',
      'Multiply each cost by its weight (its market value / V) and add them.');
    add('wacc-no-pref', 'D15', `=D6*D9+D8*D13*(1-${t})`,
      'The preference shares are missing from the WACC, so the weights do not add up to 1.',
      'Add preference weight × cost of preference shares.');
    add('wacc-no-pref-no-tax', 'D15', '=D6*D9+D8*D13',
      'Two things are missing in the WACC: the preference shares (so the weights do not add up to 1) and the tax on the cost of debt.',
      'Add preference weight × cost of preference shares, and multiply the debt cost by (1 − tax rate).');
    add('wacc-re-for-debt', 'D15', `=D6*D9+D7*D14+D8*D9*(1-${t})`,
      'In the debt part of the WACC you used the cost of equity instead of the pre-tax cost of debt.',
      'Use the cost of debt (the bond\'s yield) in the debt part.');
    add('wacc-equity-weight-two-sources', 'D15', `=D3/(D2+D3)*D9+D7*D14+D8*D13*(1-${t})`,
      'For the weight of ordinary shares you divided by debt + ordinary shares only. Every weight must divide by the same total V, which includes the preference shares.',
      'Weight of ordinary shares = their value / V.');
    add('wacc-weights-swapped', 'D15', `=D8*D9+D7*D14+D6*D13*(1-${t})`,
      'You swapped the weights of debt and ordinary shares: the cost of equity got the debt weight and the cost of debt got the equity weight.',
      'Multiply each cost by its own weight.');
    // a bond that trades at face value: its yield is the coupon rate, so these mistakes give the right number
    const atPar = Math.abs(parseFloat(String(d.raw[q] ?? '').replace(/[%,]/g, '')) - 100) < 1e-9;
    const drop = new Set(atPar ? ['debt-at-face', 'kd-coupon-rate', 'kd-current-yield', 'kd-years-not-half', 'kd-price-percent'] : []);
    return L.filter((e) => ref.cells[e.step] !== undefined && !drop.has(e.id));
  },
  // END wacc-market
  // BEGIN risk-adjusted
  'risk-adjusted': function lib(ex, d, ref) {
    const C = d.at(/First-year saving/), g = d.at(/^Growth/), de = d.at(/Debt-equity/), re = d.at(/Cost of equity/), rd = d.at(/After-tax cost of debt/), adj = d.at(/Risk adjustment/);
    const whole = (c) => parseFloat(String(d.raw[c] ?? '').replace(/[%,]/g, ''));
    const L = [
      { id: 'we-is-de', step: 'D1', wrong: `=${de}`,
        why: 'You used the debt-equity ratio itself as the equity weight. The ratio compares debt with equity; it is not the share of equity in the whole firm, so your two weights no longer add up to 1.',
        fix: 'Equity weight = 1 divided by (1 plus the debt-equity ratio).' },
      { id: 'wd-is-de', step: 'D2', wrong: `=${de}`,
        why: 'You used the debt-equity ratio itself as the debt weight. The ratio is debt divided by equity, not debt divided by the whole firm (debt plus equity), so the weights do not add up to 1.',
        fix: 'Debt weight = the debt-equity ratio divided by (1 plus the debt-equity ratio).' },
      { id: 'we-no-brackets', step: 'D1', wrong: `=1/1+${de}`,
        why: 'The brackets around (1 + debt-equity ratio) are missing. Excel divides first, so it works out 1/1 and then adds the ratio, which gives a weight above 1.',
        fix: 'Put brackets around the bottom: 1/(1 + debt-equity ratio).' },
      { id: 'wd-no-brackets', step: 'D2', wrong: `=${de}/1+${de}`,
        why: 'The brackets around (1 + debt-equity ratio) are missing. Excel divides the ratio by 1 first and then adds the ratio again, so the debt weight is far too big.',
        fix: 'Put brackets around the bottom: ratio/(1 + ratio).' },
      { id: 'wacc-is-re', step: 'D3', wrong: `=${re}`,
        why: 'You took the cost of equity as the whole WACC. The firm also uses debt, which is cheaper, so the WACC must mix both costs by their weights.',
        fix: 'WACC = equity weight × cost of equity + debt weight × after-tax cost of debt.' },
      { id: 'wacc-no-weights', step: 'D3', wrong: `=${re}+${rd}`,
        why: 'You added the cost of equity and the cost of debt without weights. The WACC is a weighted AVERAGE: each cost counts only for its share of the firm.',
        fix: 'Multiply each cost by its weight before adding: equity weight × cost of equity + debt weight × cost of debt.' },
      { id: 'wacc-no-debt-weight', step: 'D3', wrong: `=D1*${re}+${rd}`,
        why: 'You weighted the cost of equity but added the cost of debt in full. The cost of debt must also be multiplied by its weight.',
        fix: 'Multiply the after-tax cost of debt by the debt weight too.' },
      { id: 'wacc-weights-swapped', step: 'D3', wrong: `=D2*${re}+D1*${rd}`,
        why: 'You swapped the weights: the cost of equity got the debt weight and the cost of debt got the equity weight.',
        fix: 'Cost of equity goes with the equity weight, cost of debt with the debt weight.' },
      { id: 'wacc-plus-adj', step: 'D3', wrong: `=D1*${re}+D2*${rd}+${adj}`,
        why: 'You added the risk adjustment already inside the WACC. The WACC is the firm\'s normal rate; the extra percent belongs only to the project\'s discount rate in the next step.',
        fix: 'Leave the risk adjustment out of the WACC and add it only to get the project\'s discount rate.' },
      { id: 'adj-on-re', step: 'D3', wrong: `=D1*(${re}+${adj})+D2*${rd}`,
        why: 'You added the risk adjustment to the cost of equity before weighting. The question adds it to the WACC itself, and only once, for the project\'s rate.',
        fix: 'Work out the plain WACC first, then add the risk adjustment to it in the next step.' },
      { id: 'no-adj', step: 'D4', wrong: '=D3',
        why: 'You did not add the risk adjustment. The project is riskier than the firm\'s normal business, so its discount rate must be higher than the WACC.',
        fix: 'Discount rate for the project = WACC + the risk adjustment.' },
      { id: 'adj-as-whole', step: 'D4', wrong: '=D3+1',
        why: 'You typed the risk adjustment as a whole number, so Excel added 100% instead of one percent. A percent must be typed with the % sign or as a decimal.',
        fix: 'Click the risk adjustment cell instead of typing the number.' },
      { id: 'adj-plus-growth', step: 'D4', wrong: `=D3+${adj}+${g}`,
        why: 'You also added the growth rate to the discount rate. The growth belongs in the price formula, where it is subtracted from the rate; it is not part of the rate itself.',
        fix: 'Discount rate = WACC + risk adjustment only.' },
      { id: 'price-no-growth', step: 'D5', wrong: `=${C}/D4`,
        why: 'You used a plain perpetuity, which assumes the savings stay the same for ever. The savings grow every year, so the formula must take the growth into account.',
        fix: 'For savings that grow for ever: first-year saving / (discount rate − growth).' },
      { id: 'price-one-year', step: 'D5', wrong: `=${C}/(1+D4)`,
        why: 'You discounted only one payment of the saving. The saving comes every year for ever and keeps growing, so you need the growing-perpetuity formula.',
        fix: 'Use first-year saving / (discount rate − growth).' },
      { id: 'price-no-disc', step: 'D5', wrong: `=${C}`,
        why: 'You took the first-year saving as the value of the project. The project gives a saving every year for ever, and future money must be discounted to today.',
        fix: 'Value today = first-year saving / (discount rate − growth).' },
      { id: 'price-plus-g', step: 'D5', wrong: `=${C}/(D4+${g})`,
        why: 'You added the growth in the bottom of the formula. Growth makes the future savings bigger, so it must be SUBTRACTED from the discount rate.',
        fix: 'Use (discount rate − growth) in the bottom.' },
      { id: 'price-grow-value', step: 'D5', wrong: `=${C}/D4*(1+${g})`,
        why: 'You valued the savings as a flat perpetuity and then grew the result by one year. That grows the value instead of the cash flow; the growth must be inside the formula, as (rate − growth).',
        fix: 'Use first-year saving / (discount rate − growth).' },
      { id: 'price-grow-twice', step: 'D5', wrong: `=${C}*(1+${g})/(D4-${g})`,
        why: 'You grew the first saving one more year. The given saving already is the first year\'s saving, which is what the growing-perpetuity formula needs on top.',
        fix: 'Use the first-year saving as it is: saving / (discount rate − growth).' },
      { id: 'price-grow-wacc', step: 'D5', wrong: `=${C}*(1+D4)/(D4-${g})`,
        why: 'You grew the saving with the discount rate. The saving grows with the growth rate, and the first-year saving should not be grown at all.',
        fix: 'Use the first-year saving as it is: saving / (discount rate − growth).' },
      { id: 'price-shrink-g', step: 'D5', wrong: `=${C}/(1+${g})/(D4-${g})`,
        why: 'You shrank the first saving by one year of growth. The saving given is already next year\'s, which is exactly what the formula needs.',
        fix: 'Use the first-year saving as it is: saving / (discount rate − growth).' },
      { id: 'price-disc-twice', step: 'D5', wrong: `=${C}/(D4-${g})/(1+D4)`,
        why: 'You discounted one year too many. The growing-perpetuity formula already gives the value today when the first saving comes in one year.',
        fix: 'Stop at saving / (discount rate − growth); do not divide again by (1 + rate).' },
      { id: 'price-at-re', step: 'D5', wrong: `=${C}/(${re}-${g})`,
        why: 'You discounted at the cost of equity. The project is paid for with both debt and equity, so its rate is the WACC plus the risk adjustment.',
        fix: 'Use the project\'s discount rate in the price formula.' },
      { id: 'price-at-wacc', step: 'D5', wrong: `=${C}/(D3-${g})`,
        why: 'You discounted at the plain WACC. The project is riskier than normal, so its value must use the higher, risk-adjusted rate.',
        fix: 'Use the WACC plus the risk adjustment in the price formula.' },
      { id: 'adj-on-growth', step: 'D5', wrong: `=${C}/(D3-(${g}+${adj}))`, over: { D4: '=D3', D5: `=${C}/(D3-(${g}+${adj}))` },
        why: 'You put the risk adjustment on the growth rate instead of on the discount rate. Extra risk makes the discount rate higher; it does not change how fast the savings grow.',
        fix: 'Add the risk adjustment to the WACC to get the discount rate, and subtract only the growth in the price formula.' },
      { id: 'adj-in-wacc-only', step: 'D4', wrong: '=D3', over: { D3: `=D1*${re}+D2*${rd}+${adj}`, D4: '=D3' },
        why: 'You added the risk adjustment inside the WACC cell, so the WACC answer is too high. The WACC is the firm\'s normal rate; the extra percent is only for the project\'s rate.',
        fix: 'Keep the WACC without the risk adjustment, and add it in the discount-rate cell.' },
      { id: 'price-round-rate', step: 'D5', wrong: `=${C}/(ROUND(D4,2)-${g})`,
        why: 'You rounded the discount rate inside the price formula. The price divides by (rate − growth), a small number, so even a small rounding changes the price a lot.',
        fix: 'Use the exact discount rate cell, without ROUND.' },
      { id: 'price-times-adj', step: 'D5', wrong: `=${C}/(D4-${g})*(1-${adj})`,
        why: 'You cut the price by the risk adjustment at the end. The risk is already taken into account through the higher discount rate, so it must not be applied again to the price.',
        fix: 'Price = first-year saving / (discount rate − growth), with nothing more.' },
      { id: 'price-minus-adj', step: 'D5', wrong: `=${C}/(D4-${adj})`,
        why: 'You subtracted the risk adjustment in the bottom of the formula instead of the growth rate.',
        fix: 'Subtract the growth rate: saving / (discount rate − growth).' },
      { id: 'price-no-brackets', step: 'D5', wrong: `=${C}/D4-${g}`,
        why: 'The brackets are missing. Excel divides first and then subtracts the growth from the result, instead of subtracting the growth from the rate.',
        fix: 'Put brackets around the bottom: saving/(rate − growth).' },
      { id: 'growth-as-whole', step: 'D5', wrong: `=${C}/(D4-${whole(g)})`,
        why: 'You typed the growth rate as a whole number without the % sign, so Excel subtracts it as many hundreds of percent and the price turns negative.',
        fix: 'Click the growth cell instead of typing the number.' },
    ];
    // with a debt-equity ratio of 1 the two weights are equal, so swapping them changes nothing
    return L.filter((e) => ref.cells[e.step] !== undefined && !(e.id === 'wacc-weights-swapped' && whole(de) === 1));
  },
  // END risk-adjusted
  // BEGIN cost-of-equity
  'cost-of-equity': function lib(ex, d, ref) {
    const price = d.at(/Share price/), div = d.at(/Latest dividend/), g = d.at(/Dividend growth/), beta = d.at(/Beta/), rf = d.at(/Treasury bill yield/), rm = d.at(/Expected market return/);
    const whole = (c) => parseFloat(String(d.raw[c] ?? '').replace(/[%,]/g, ''));
    const L = [
      { id: 'div-not-grown', step: 'D2', wrong: `=${div}/${price}+${g}`,
        why: 'You used the latest dividend as next year\'s dividend. The dividend growth model needs NEXT year\'s dividend, which is the latest one grown by one year.',
        fix: 'Next year\'s dividend = latest dividend × (1 + growth).' },
      { id: 'div-grown-twice', step: 'D2', wrong: `=${div}*(1+${g})^2/${price}+${g}`,
        why: 'You grew the dividend two years. Next year\'s dividend is only one year away from the latest one, so grow it once.',
        fix: 'Next year\'s dividend = latest dividend × (1 + growth), only once.' },
      { id: 'grow-with-rm', step: 'D2', wrong: `=${div}*(1+${rm})/${price}+${rm}`,
        why: 'You used the expected market return as the growth rate, both to grow the dividend and as the growth added at the end. The dividend grows at the dividend growth rate given in the question; the market return belongs only in CAPM.',
        fix: 'Use the dividend growth rate in both places: next dividend = latest × (1 + growth), then / price + growth.' },
      { id: 'grow-with-rf', step: 'D2', wrong: `=${div}*(1+${rf})/${price}+${rf}`,
        why: 'You used the treasury bill yield as the growth rate, both to grow the dividend and as the growth added at the end. The dividend grows at the dividend growth rate given in the question; the treasury bill yield belongs only in CAPM.',
        fix: 'Use the dividend growth rate in both places: next dividend = latest × (1 + growth), then / price + growth.' },
      { id: 'ddm-no-g', step: 'D2', wrong: `=D1/${price}`,
        why: 'You stopped at the dividend yield (next dividend divided by the price). Shareholders also expect the dividend, and the share price, to grow, so the growth rate must be added.',
        fix: 'Cost of equity = next dividend / price + growth.' },
      { id: 'ddm-minus-g', step: 'D2', wrong: `=D1/${price}-${g}`,
        why: 'You subtracted the growth rate. Growth is part of what shareholders earn, so it must be ADDED to the dividend yield.',
        fix: 'Cost of equity = next dividend / price + growth.' },
      { id: 'ddm-g-whole', step: 'D2', wrong: `=D1/${price}+${whole(g)}`,
        why: 'You typed the growth rate as a whole number without the % sign, so Excel adds hundreds of percent.',
        fix: 'Click the growth cell instead of typing the number.' },
      { id: 'ddm-price-plus-g', step: 'D2', wrong: `=D1/(${price}+${g})`,
        why: 'You added the growth to the share price in the bottom of the fraction. The growth rate is added AFTER dividing the dividend by the price.',
        fix: 'Cost of equity = next dividend / price, and then + growth.' },
      { id: 'ddm-price-minus-g', step: 'D2', wrong: `=D1/(${price}-${g})`,
        why: 'You subtracted the growth from the share price in the bottom of the fraction. A rate cannot be taken from a price; the growth rate is added after dividing.',
        fix: 'Cost of equity = next dividend / price, and then + growth.' },
      { id: 'ddm-wrong-g', step: 'D2', wrong: `=D1/${price}+${rm}`,
        why: 'You added the expected market return instead of the dividend growth rate. In the dividend growth model the added part is how fast the dividend grows.',
        fix: 'Add the dividend growth rate after dividing.' },
      { id: 'ddm-rf-as-g', step: 'D2', wrong: `=D1/${price}+${rf}`,
        why: 'You added the treasury bill yield instead of the dividend growth rate. In the dividend growth model the added part is how fast the dividend grows.',
        fix: 'Add the dividend growth rate after dividing.' },
      { id: 'mrp-reversed', step: 'D3', wrong: `=${rf}-${rm}`,
        why: 'You subtracted the wrong way round. The market risk premium is how much MORE the market returns than safe treasury bills, so it is market return minus treasury bill yield.',
        fix: 'Market risk premium = expected market return − treasury bill yield.' },
      { id: 'capm-is-rm', step: 'D4', wrong: `=${rm}`,
        why: 'Your CAPM cost of equity is just the market return: beta is missing (treasury bill yield + premium, or the market return typed directly). That is only right for a share with beta 1; CAPM adjusts for how risky this share is through its beta.',
        fix: 'Multiply the premium by beta: treasury bill yield + beta × (market return − treasury bill yield).' },
      { id: 'capm-beta-rm-only', step: 'D4', wrong: `=${beta}*${rm}`,
        why: 'You multiplied beta by the whole market return and left out the safe rate. Beta only scales the EXTRA return above the safe rate, and the safe rate itself is earned on top.',
        fix: 'CAPM: treasury bill yield + beta × (market return − treasury bill yield).' },
      { id: 'capm-beta-rm', step: 'D4', wrong: `=${rf}+${beta}*${rm}`,
        why: 'You multiplied beta by the whole market return instead of the market risk premium. Beta scales only the extra return above the safe rate, so take the treasury bill yield off the market return first.',
        fix: 'CAPM: treasury bill yield + beta × (market return − treasury bill yield).' },
      { id: 'capm-beta-on-rf', step: 'D4', wrong: `=${rf}*${beta}+D3`,
        why: 'You multiplied the safe rate by beta and left the premium as it is. It is the other way round: the safe rate is the same for all shares, and beta scales the market risk premium.',
        fix: 'CAPM: treasury bill yield + beta × market risk premium.' },
      { id: 'capm-no-beta', step: 'D4', wrong: `=${rf}+D3`,
        why: 'You left beta out. Without beta you just get the market return; beta says how much more (or less) risky this share is than the market.',
        fix: 'Multiply the market risk premium by beta: treasury bill yield + beta × premium.' },
      { id: 'capm-no-rf', step: 'D4', wrong: `=${beta}*D3`,
        why: 'You left out the treasury bill yield. Beta × premium is only the extra return for risk; shareholders also earn the safe rate on top.',
        fix: 'Add the treasury bill yield: treasury bill yield + beta × premium.' },
      { id: 'capm-minus', step: 'D4', wrong: `=${rf}-${beta}*D3`,
        why: 'You subtracted the risk part. Taking risk must give a HIGHER expected return, so beta × premium is added to the safe rate.',
        fix: 'CAPM: treasury bill yield + beta × premium.' },
      { id: 'capm-beta-twice', step: 'D4', wrong: `=${rf}+${beta}*D3*${beta}`,
        why: 'You multiplied by beta twice. Beta scales the market risk premium only once.',
        fix: 'CAPM: treasury bill yield + beta × premium.' },
      { id: 'capm-g-as-beta', step: 'D4', wrong: `=${rf}+${g}*D3`,
        why: 'You used the dividend growth rate where beta belongs. Beta is the share\'s risk compared with the market and is given as its own number.',
        fix: 'Use the beta cell in the CAPM formula.' },
      { id: 'capm-rf-as-beta', step: 'D4', wrong: `=${rf}+${rf}*D3`,
        why: 'You used the treasury bill yield where beta belongs. Beta is the share\'s risk compared with the market and is given as its own number.',
        fix: 'Use the beta cell in the CAPM formula.' },
      { id: 'capm-div-as-beta', step: 'D4', wrong: `=${rf}+${div}*D3`,
        why: 'You used the dividend where beta belongs. Beta is the share\'s risk compared with the market and is given as its own number.',
        fix: 'Use the beta cell in the CAPM formula.' },
      { id: 'avg-sum', step: 'D5', wrong: '=D2+D4',
        why: 'You added the two costs but did not divide. An average of two numbers is their sum divided by 2.',
        fix: 'Average = (dividend model cost + CAPM cost) / 2.' },
      { id: 'avg-by-3', step: 'D5', wrong: '=(D2+D4)/3',
        why: 'You divided by 3, but there are only two costs to average, so divide by 2.',
        fix: 'Average = (dividend model cost + CAPM cost) / 2.' },
      { id: 'avg-no-brackets', step: 'D5', wrong: '=D2+D4/2',
        why: 'The brackets are missing, so Excel halves only the CAPM cost and then adds the full dividend-model cost.',
        fix: 'Put brackets around the sum: (D2 + D4)/2.' },
      { id: 'avg-copy-capm', step: 'D5', wrong: '=D4',
        why: 'You did not take the average: the cell just repeats the CAPM answer. The question asks for the average of both estimates.',
        fix: 'Average = (dividend model cost + CAPM cost) / 2.' },
      { id: 'avg-copy-ddm', step: 'D5', wrong: '=D2',
        why: 'You did not take the average: the cell just repeats the dividend-model answer. The question asks for the average of both estimates.',
        fix: 'Average = (dividend model cost + CAPM cost) / 2.' },
      { id: 'avg-plus-g', step: 'D5', wrong: `=(D2+D4)/2+${g}`,
        why: 'You added the growth rate again to the average. The growth is already inside the dividend-model cost, so it would be counted twice.',
        fix: 'Average = (dividend model cost + CAPM cost) / 2, with nothing added.' },
      { id: 'avg-capm-twice', step: 'D5', wrong: '=(D2+D4+D4)/3',
        why: 'You put the CAPM cost into the average twice, which gives it double weight. Each of the two estimates should count once.',
        fix: 'Average = (dividend model cost + CAPM cost) / 2.' },
      { id: 'avg-rounded', step: 'D5', wrong: '=ROUND((D2+D4)/2,2)',
        why: 'You rounded the average to 2 decimals. For a rate that cuts it to whole percents, which loses most of the answer.',
        fix: 'Do not round inside the formula; change only the number format if you want fewer decimals.' },
      { id: 'avg-with-rm', step: 'D5', wrong: `=(D2+${rm})/2`,
        why: 'You averaged with the expected market return instead of the CAPM cost of equity. The market return is only an input to CAPM, not this share\'s cost.',
        fix: 'Average the dividend-model cost and the CAPM cost.' },
    ];
    return L.filter((e) => ref.cells[e.step] !== undefined);
  },
  // END cost-of-equity
};
