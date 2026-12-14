// "Explain my mistake": reads the student's own spreadsheet and points to the place where the work goes wrong.
// No AI involved. It (1) matches the cells with the results of the solution steps, (2) follows the answer cell back
// through the cells it uses, and (3) inspects the formulas it cannot confirm: function, arguments, brackets, sign.
// Rule of the house: say less rather than guess. A cell is only called wrong when there is a concrete finding.
import { SheetModel, parse, FUNC_HELP } from './sheet.js';
import { esc, close, parseAnswer, candidates } from './core.js';

const FIN = ['PV', 'FV', 'PMT', 'NPER', 'RATE', 'NPV', 'IRR', 'EFFECT', 'NOMINAL'];
const WHAT = {
  PV: 'what money is worth <b>today</b> (present value)', FV: 'what money grows to at a <b>later date</b> (future value)',
  PMT: 'the size of a <b>regular payment</b>', NPER: 'the <b>number of periods</b>', RATE: 'the <b>interest rate</b> per period',
  NPV: 'the value today of a list of <b>different</b> cash flows', IRR: 'the <b>rate</b> that makes the NPV zero',
  EFFECT: 'the <b>effective</b> yearly rate from a quoted rate', NOMINAL: 'the <b>quoted</b> rate from an effective rate',
};
const ARGWORD = { rate: 'the interest rate per period', nper: 'the number of periods', pmt: 'the payment each period', pv: 'the amount today', fv: 'the amount at the end', type: 'when payments come (0 = end, 1 = start of the period)' };
const num = (x) => (Math.abs(x) >= 1000 ? x.toLocaleString('en-US', { maximumFractionDigits: 2 }) : (+x.toFixed(Math.abs(x) < 1 ? 6 : 4)).toString());
const strip = (html) => String(html).replace(/<[^>]+>/g, '');
const short = (html, k = 110) => { const t = strip(html); return esc(t.length > k ? t.slice(0, k) + '…' : t); };

// first number of a step result such as "1,177.05", "12.34% per half-year", "3.46 years"
function stepValue(v) {
  const m = String(v ?? '').replace(/−/g, '-').match(/^\s*(-?\d[\d,]*(?:\.\d+)?)(\s*%)?/);
  if (!m) return null;
  const dec = (m[1].split('.')[1] || '').length, pct = !!m[2];
  return { value: parseFloat(m[1].replace(/,/g, '')) / (pct ? 100 : 1), tol: 0.6 * Math.pow(10, -dec) / (pct ? 100 : 1) };
}
const near = (u, v, tol = 0) => Math.abs(u - v) <= Math.max(tol, 0.002 * Math.abs(v), 1e-9);

function walk(n, f) {
  if (!n || typeof n !== 'object') return;
  f(n);
  if (n.k === 'bin') { walk(n.l, f); walk(n.r, f); } else if (n.k === 'neg' || n.k === 'pct') walk(n.e, f); else if (n.k === 'fn') n.args.forEach((a) => walk(a, f));
}
function refsOf(ast) {
  const out = new Set();
  walk(ast, (n) => {
    if (n.k === 'ref') out.add(n.v);
    if (n.k === 'range') {
      const c1 = n.a.charCodeAt(0), c2 = n.b.charCodeAt(0), r1 = +n.a.slice(1), r2 = +n.b.slice(1);
      if (Math.max(r1, r2) > 30) return;
      for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) out.add(String.fromCharCode(c) + r);
    }
  });
  return [...out];
}
const fnsOf = (ast) => { const out = []; walk(ast, (n) => { if (n.k === 'fn') out.push(n); }); return out; };
const tryParse = (src) => { try { return parse(String(src).replace(/^\s*=/, '')); } catch (_) { return null; } };
const evalNode = (model, node) => { try { const v = model.evalAst(node, new Set()); return v === undefined ? 0 : Array.isArray(v) ? v : v; } catch (_) { return NaN; } };
const finNames = (x) => (String(x || '').toUpperCase().match(/[A-Z][A-Z.]*(?=\()/g) || []).filter((f) => FIN.includes(f));

// ---- brackets and order of operations ----
function bracketNotes(raw) {
  const t = raw.replace(/\s/g, '').toUpperCase(), out = [];
  const REF = '\\$?[A-Z]\\$?\\d+', NUM = '\\d*\\.?\\d+%?';
  if (new RegExp(`/1\\+`).test(t)) out.push('Your formula has <code>/1+…</code>. Excel divides by 1 first and adds the rest afterwards. Put the sum in brackets: <code>/(1+r)</code>.');
  if (new RegExp(`(^|[^(\\w.])1\\+(${REF}|${NUM})\\^`).test(t)) out.push('In <code>1+r^t</code> only r is raised to the power. Put the sum in brackets: <code>(1+r)^t</code>.');
  if (new RegExp(`\\^-?(1|${REF})/(${REF}|\\d)`).test(t)) out.push('A fraction as a power needs brackets, like <code>^(1/12)</code>. Without them Excel raises to the first number and then divides.');
  return out;
}

// ---- compare the arguments of one function call with the solution's call ----
function argNotes(fn, mine, want) {
  const names = (FUNC_HELP[fn]?.[0] || '').split(',').map((x) => x.trim().replace(/[[\]]/g, ''));
  const out = [], nm = (i) => names[i] || `argument ${i + 1}`;
  const a = mine.map((x) => (typeof x === 'number' ? x : NaN)), b = want.map((x) => (typeof x === 'number' ? x : NaN));
  const k = Math.min(a.length, b.length, 4);
  if (k >= 2 && a.slice(0, k).every(isFinite) && b.slice(0, k).every(isFinite)) {
    const sa = a.slice(0, k).map(Math.abs).sort((x, y) => x - y), sb = b.slice(0, k).map(Math.abs).sort((x, y) => x - y);
    const perm = sa.every((x, i) => near(x, sb[i])), moved = a.slice(0, k).filter((x, i) => !near(Math.abs(x), Math.abs(b[i]))).length;
    if (perm && moved >= 2) return { notes: [`You have the right numbers, but in the <b>wrong order</b>. ${fn} wants them like this: <code>${fn}(${FUNC_HELP[fn][0]})</code>. You wrote them as ${a.slice(0, k).map(num).join(', ')}.`], diff: moved, idx: [] };
  }
  let diff = 0, omit = false; const idx = [];
  for (let i = 0; i < b.length; i++) {
    if (!isFinite(b[i])) continue;
    const mi = i < a.length ? a[i] : 0;
    if (!isFinite(mi) || near(Math.abs(mi), Math.abs(b[i]))) continue;
    diff++;
    let why = '';
    const ratio = b[i] !== 0 ? mi / b[i] : NaN, name = nm(i);
    if (/rate/.test(name)) {
      if ([12, 2, 4, 52, 365].some((m) => near(ratio, m))) why = ` You used the rate for a whole year. The periods here are shorter, so divide the yearly rate by ${Math.round(ratio)}.`;
      else if (near(ratio, 100)) why = ' It looks like you typed the percentage as a whole number. Type 6% or 0.06, not 6.';
      else if ([1 / 12, 1 / 2, 1 / 4].some((m) => near(ratio, m))) why = ' You divided the rate, but here one period is a whole year.';
    } else if (/nper/.test(name)) {
      if ([12, 2, 4].some((m) => near(1 / ratio, m))) why = ` You used the number of years. There are ${Math.round(1 / ratio)} payments each year, so multiply the years by ${Math.round(1 / ratio)}.`;
      else if (Math.abs(Math.abs(mi - b[i]) - 1) < 1e-9) why = ' You are one period off. Count the payments from the first to the last.';
    } else if (/type/.test(name)) why = b[i] === 1 ? ' Payments come at the <b>start</b> of each period here, so this must be 1.' : ' Payments come at the <b>end</b> of each period here, so this must be 0 or left empty.';
    else if (b[i] === 0) why = ' There is no such cash flow in this step, so this should be 0 or left empty.';
    else if (mi === 0) { why = ' You left this out, but this step needs it.'; omit = true; }
    out.push(`<b>${esc(name)}</b>, ${ARGWORD[name] || `argument ${i + 1}`}: you have ${num(mi)}, but it should be ${num(Math.abs(b[i]))}.${why}`);
    idx.push(i);
  }
  return { notes: out, diff, idx, omit };
}

// ---- main ----
// ex: generated exercise, ai: index of the answer, model: the student's SheetModel, typed: text in the answer box, dataRaw: the given cells
export function explain(ex, ai, model, typed, dataRaw) {
  const a = ex.answers[ai], out = [];
  const given = new SheetModel(dataRaw), givenVals = new Set(Object.values(dataRaw).map(String));
  // numbers the student typed in themselves count as given when they equal a number from the question (6% and 0.06 are the same)
  const givenNums = Object.keys(dataRaw).map((r) => { try { return given.value(r); } catch (_) { return null; } }).filter((x) => typeof x === 'number');

  // 1. the cells
  const cells = {};
  Object.keys(model.raw).forEach((ref) => {
    let v; try { v = model.value(ref); } catch (_) { v = { error: '#CIRC!' }; }
    const raw = String(model.raw[ref]), isF = raw[0] === '=';
    cells[ref] = { ref, raw, v, isF, isGiven: !isF && (givenVals.has(raw) || (typeof v === 'number' && givenNums.some((g) => Math.abs(g - v) <= 1e-9 * Math.max(1, Math.abs(g))))), err: v && v.error, ast: isF ? tryParse(raw) : null };
  });
  const byPos = (x, y) => x.ref.slice(1) - y.ref.slice(1) || x.ref.localeCompare(y.ref);
  const work = Object.values(cells).filter((c) => typeof c.v === 'number' && !c.isGiven).sort(byPos);

  // 2. checkpoints: the results of the solution steps, in order, plus the answers
  const cps = [];
  ex.steps.forEach((st, j) => { const sv = st.v ? stepValue(strip(st.v)) : null; if (sv) cps.push({ j, st, ...sv }); });
  ex.answers.forEach((b, j) => {
    const c = cps.find((q) => q.ans === undefined && near(q.value, b.value, q.tol));
    if (c) { c.ans = j; c.kind = b.kind; c.exact = b.value; return; }
    // the answer may be the second result of a step, such as "12.1% and 14.3%"
    const sj = ex.steps.findIndex((st) => st.v && (strip(st.v).replace(/−/g, '-').match(/-?\d[\d,]*(?:\.\d+)?\s*%?/g) || []).some((s0) => { const q = stepValue(s0); return q && near(q.value, b.value, q.tol); }));
    if (sj >= 0) cps.push({ j: sj + 0.5, st: ex.steps[sj], value: b.value, tol: 0, ans: j, kind: b.kind, exact: b.value });
    else cps.push({ j: 1000 + j, st: { t: esc(b.label) }, value: b.value, tol: 0, ans: j, kind: b.kind, exact: b.value });
  });
  cps.sort((x, y) => x.j - y.j);
  // the formula of a step; when a step shows two formulas, the one that gives this result
  const stepAst = (cp) => {
    const parts = String(cp.st.x || '').split(/\s+and\s+|\s{2,}|;/).map((x) => x.trim()).filter(Boolean);
    for (const x of parts.length > 1 ? parts : [String(cp.st.x || '')]) {
      const ast = tryParse(x), v = ast ? evalNode(given, ast) : NaN;
      if (ast && typeof v === 'number' && (near(v, cp.value, cp.tol) || near(-v, cp.value, cp.tol))) return ast;
    }
    return null;
  };
  const hit = (v, c) => (c.exact !== undefined ? close(v, c.exact, c.kind) : near(v, c.value, c.tol));
  const myCp = cps.find((c) => c.ans === ai);
  const relevant = cps.filter((c) => c.j <= myCp.j);
  const matchAny = (v) => cps.find((c) => hit(v, c));
  const cellFor = (cp) => work.find((w) => hit(w.v, cp));
  // numbers that appear inside the text of the solution steps (helper values such as a monthly rate)
  const soft = [];
  ex.steps.forEach((st) => (strip(st.t).replace(/−/g, '-').match(/-?\d[\d,]*(?:\.\d+)?%?/g) || []).forEach((s0) => {
    const pct = s0.endsWith('%'), body = s0.replace(/[%,]/g, ''), dec = (body.split('.')[1] || '').length, v = parseFloat(body) / (pct ? 100 : 1);
    if (isFinite(v) && (Math.abs(parseFloat(body)) > 12 || dec > 0)) soft.push({ v, tol: 0.6 * Math.pow(10, -dec) / (pct ? 100 : 1) });
  }));
  const isSoft = (v) => soft.some((q) => Math.abs(v - q.v) <= Math.max(q.tol, 1e-9 * Math.abs(q.v)));
  // a cell is trusted when it is given, matches a step, shows a helper value of the solution, or feeds a cell that matches a step
  const trusted = new Set();
  const trust = (c) => { if (!c || trusted.has(c.ref)) return; trusted.add(c.ref); if (c.ast) refsOf(c.ast).forEach((r) => trust(cells[r])); };
  Object.values(cells).forEach((c) => { if (c.isF && typeof c.v === 'number' && matchAny(c.v)) trust(c); });
  const isOk = (c) => c.isGiven || trusted.has(c.ref) || (typeof c.v === 'number' && (!!matchAny(c.v) || isSoft(c.v)));

  // 3. which cell is the student's answer?
  const t = String(typed || '').trim(), m = t.match(/^=?\$?([A-Ha-h])\$?(\d{1,2})$/);
  let ansCell = m ? cells[(m[1] + m[2]).toUpperCase()] || null : null, typedC = [];
  if (!m) { typedC = candidates(parseAnswer(t), a.kind); ansCell = work.find((c) => typedC.some((u) => near(c.v, u, 0.006) && Math.abs(c.v - u) <= 0.006 * Math.max(1, Math.abs(u)))) || null; }
  const myValue = ansCell && typeof ansCell.v === 'number' ? ansCell.v : typedC.length ? typedC[typedC.length - 1] : null;

  // 4. what is already right
  const found = relevant.filter((c) => c !== myCp).map((c) => ({ c, cell: cellFor(c) })).filter((x) => x.cell);
  if (found.length) out.push(`<div class="xp-good"><b>Right so far</b><ul>${found.map((x) => `<li>${x.c.ans !== undefined ? esc(ex.answers[x.c.ans].label) : short(x.c.st.t)} <span class="muted">(your cell ${x.cell.ref})</span></li>`).join('')}</ul></div>`);
  const lastFound = relevant.reduce((mx, c, i) => (c !== myCp && cellFor(c) ? i : mx), -1);
  const missing = relevant.filter((c, i) => i > lastFound && !cellFor(c));
  const nextStep = missing[0] || myCp;
  const relFns = [...new Set(relevant.flatMap((c) => finNames(c.st.x)))];

  // 5. findings for one cell
  const inspect = (cell, isAns) => {
    const notes = [];
    if (typeof cell.v !== 'number') return notes;
    const sgn = relevant.find((c) => hit(-cell.v, c) && Math.abs(cell.v) > 1e-9), pc = relevant.find((c) => hit(cell.v / 100, c)), pc2 = relevant.find((c) => hit(cell.v / 10000, c));
    if (sgn) { notes.push(`The size is right, but the <b>sign</b> is wrong (plus and minus are swapped). ${cell.isF && fnsOf(cell.ast).some((f) => ['PV', 'FV', 'PMT'].includes(f.name)) ? 'Excel\'s PV, FV and PMT give a negative number when the other amount is positive. Put a minus in front of the function, or type the amount you pay as a negative number.' : 'Check which way the money flows, or the order of a subtraction.'}`); return notes; }
    if (pc || pc2) { notes.push(`The number is ${pc ? 100 : '10,000'} times too big. You worked with whole percentages. Type 6% or 0.06, not 6.`); return notes; }
    if (!cell.isF || !cell.ast) return notes;
    const mineFns = fnsOf(cell.ast), mineFin = [...new Set(mineFns.map((f) => f.name).filter((f) => FIN.includes(f)))];
    // the solution step this formula most likely tries to do: first missing step that uses the same function, else the next missing step
    const wantCp = (isAns && finNames(myCp.st.x).some((f) => mineFin.includes(f)) && myCp) || missing.find((c) => finNames(c.st.x).some((f) => mineFin.includes(f))) || (isAns && missing.length <= 1 ? myCp : nextStep);
    const wantFns = finNames(wantCp.st.x);
    const other = mineFin.find((f) => relFns.length && !relFns.includes(f));
    if (other && wantFns.length) notes.push(`You used <b>${other}</b>. ${other} finds ${WHAT[other]}. This step asks for ${WHAT[wantFns[0]]}, so use <b>${wantFns[0]}</b>: <code>${wantFns[0]}(${FUNC_HELP[wantFns[0]]?.[0] || ''})</code>.`);
    else if (wantFns.length && mineFin.includes(wantFns[0])) {
      const wantAst = stepAst(wantCp), wNode = wantAst && fnsOf(wantAst).find((f) => f.name === wantFns[0]), mNode = mineFns.find((f) => f.name === wantFns[0]);
      // only trust the solution's formula if it really gives the step's result on the original data
      const whole = wantAst ? evalNode(given, wantAst) : NaN;
      if (wNode && mNode && typeof whole === 'number' && (near(whole, wantCp.value, wantCp.tol) || near(-whole, wantCp.value, wantCp.tol))) {
        const wa = wNode.args.map((x) => evalNode(given, x)), ma = mNode.args.map((x) => evalNode(model, x));
        const cnt = (nd) => nd.args.slice(1).reduce((s, x) => s + (x.k === 'range' ? refsOf(x).length : 1), 0);
        if (wantFns[0] === 'NPV') {
          if (cnt(mNode) === cnt(wNode) + 1) notes.push('You put the year-0 amount inside NPV. Excel\'s NPV thinks the first number arrives after one year, so everything is discounted one year too much. Keep year 0 outside: <code>=NPV(rate, year 1 to last year) + year 0</code>.');
          else if (typeof ma[0] === 'number' && typeof wa[0] === 'number' && !near(ma[0], wa[0])) notes.push(`<b>rate</b>, the discount rate (the yearly return you require): you have ${num(ma[0])}, but it should be ${num(wa[0])}.${near(ma[0] / wa[0], 100) ? ' Type the percentage as 6% or 0.06, not 6.' : ''}`);
        } else if (wantFns[0] === 'IRR') {
          if (cnt({ args: [0, ...mNode.args.slice(0, 1)] }) === cnt({ args: [0, ...wNode.args.slice(0, 1)] }) - 1) notes.push('The IRR range must also hold the amount you pay at the start (year 0, a negative number). Start the range one cell earlier.');
        } else {
          const r = argNotes(wantFns[0], ma, wa);
          // a helper cell may hold only one part of a step on purpose, so a left-out argument there is not a mistake
          if (isAns ? true : !r.omit && r.diff <= 1) {
            // if the wrong argument is just a pointer to another of the student's cells, the mistake sits in that cell
            const src = r.idx.length === 1 && mNode.args[r.idx[0]] && mNode.args[r.idx[0]].k === 'ref' ? cells[mNode.args[r.idx[0]].v] : null;
            if (src && src.isF && !trusted.has(src.ref)) { notes.source = src; notes.push(`${cell.ref} uses this cell as ${r.notes[0].replace(/^(<b>[^<]*<\/b>), ([^:]*): /, '$1 ($2). Here ')}`); }
            else notes.push(...r.notes);
          }
        }
        // the function call itself is right, so the difference is in what is around it
        const mv = evalNode(model, mNode), wv = evalNode(given, wNode);
        if (!notes.length && typeof mv === 'number' && typeof wv === 'number' && near(mv, wv)) notes.push(`The <code>${wantFns[0]}(…)</code> part of your formula is right. The rest of the formula is different from the solution. Look at what is added, subtracted or multiplied around it.`);
      }
    }
    notes.push(...bracketNotes(cell.raw));
    const lits = []; walk(cell.ast, (nd) => { if (nd.k === 'num') lits.push(nd.v); });
    const rounded = lits.map((v) => ({ v, c: cps.find((c) => c.value !== 0 && !near(v, c.value, c.tol) && Math.abs(v - c.value) <= 0.02 * Math.abs(c.value)) })).find((x) => x.c);
    if (rounded) notes.push(`You typed ${num(rounded.v)} into the formula. That is a rounded copy of an earlier result (${num(rounded.c.value)}). Click the cell with that result instead, so no decimals are lost.`);
    return notes;
  };

  // 6. the cells that lead to the answer and cannot be confirmed
  const chain = [];
  if (ansCell && ansCell.isF && ansCell.ast) {
    const seen = new Set();
    const visit = (c) => {
      if (seen.has(c.ref)) return; seen.add(c.ref);
      if (c.ast) refsOf(c.ast).map((r) => cells[r]).filter(Boolean).forEach((p) => { if (!isOk(p) && (p.isF || typeof p.v === 'number')) visit(p); });
      chain.push(c); // deepest first
    };
    visit(ansCell);
  } else if (ansCell) chain.push(ansCell);
  const pool = chain.length ? chain : work.filter((c) => c.isF && !isOk(c));
  const errCell = (chain.length ? Object.values(cells).filter((c) => c.err && (chain.some((q) => q.ast && refsOf(q.ast).includes(c.ref)) || c === ansCell)) : Object.values(cells).filter((c) => c.err)).sort(byPos)[0];

  const showCell = (c) => `cell <b>${c.ref}</b>${c.isF ? ` <code>${esc(c.raw)}</code>` : ''}${typeof c.v === 'number' ? ` = ${num(c.v)}` : ''}`;
  const stepBox = (title, cp) => `<div class="xp-next"><b>${title}</b> ${cp.ans !== undefined && cp.j >= 1000 ? esc(ex.answers[cp.ans].label) : cp.st.t}${cp.st.x ? ` <code>${esc(cp.st.x)}</code>` : ''}</div>`;

  if (errCell) {
    const e = errCell.err;
    out.push(`<div class="xp-bad"><b>Where it goes wrong:</b> ${showCell(errCell)} shows ${esc(e)}.<ul><li>${e === '#NAME?' ? 'Excel does not know a name in this formula. Check how the function is spelled.' : e === '#DIV/0!' ? 'The formula divides by zero or by an empty cell. Check that every cell it points to has a number.' : e === '#NUM!' ? 'The function cannot find an answer with these numbers. For RATE and IRR, the numbers must hold both money you pay (minus) and money you receive (plus). For IRR, the range must include the amount paid at the start (year 0).' : e === '#CIRC!' ? 'The formula points back to its own cell.' : 'The formula cannot be read. Check the brackets and the commas.'}</li>${errCell.isF ? bracketNotes(errCell.raw).map((x) => `<li>${x}</li>`).join('') : ''}</ul></div>`);
    const mine = errCell.ast ? fnsOf(errCell.ast).map((f) => f.name) : [];
    const tg = (errCell === ansCell && finNames(myCp.st.x).some((f) => mine.includes(f)) && myCp) || nextStep;
    out.push(stepBox(tg === myCp ? 'How this step should look:' : 'The next step to work out:', tg));
  } else if (!work.length) {
    out.push('<p>There are no calculations in your spreadsheet yet, so I cannot follow your steps.</p><p>Do the calculation in the cells, one step in each cell. Then click your result cell and press <b>← cell</b> next to the answer box. After that, Explain can show which step goes wrong.</p>');
    out.push(stepBox('The first step to work out:', relevant[0] || myCp));
  } else {
    const right = cellFor(myCp);
    const early = ansCell && typeof ansCell.v === 'number' && !(ansCell.isF && bracketNotes(ansCell.raw).length) ? relevant.find((c) => c !== myCp && hit(ansCell.v, c)) : null;
    if (early) {
      out.push(`<p>Your cell <b>${ansCell.ref}</b> = ${num(ansCell.v)} is the right number for ${early.ans !== undefined ? `"${esc(ex.answers[early.ans].label)}"` : 'an earlier step'}. But this question asks for "${esc(a.label)}", and that is a different number.</p>`);
      out.push(stepBox('The next step to work out:', nextStep));
    } else if (right && !ansCell) out.push(`<p>Your cell <b>${right.ref}</b> already holds the right value (${num(right.v)}). The number in the answer box is different. Press <b>← cell</b> to use the cell, or check how you typed it (decimals, % sign).</p>`);
    else {
      let hitCell = null, notes = [];
      for (const c of pool) { notes = inspect(c, c === ansCell); if (notes.length) { hitCell = c; break; } }
      if (hitCell && notes.source) {
        const user = hitCell; hitCell = notes.source;
        out.push(`<p>Your formula in ${user.ref} is set up the right way. The problem starts one step earlier, in ${hitCell.ref}.</p>`);
        out.push(`<div class="xp-bad"><b>Where it goes wrong:</b> ${showCell(hitCell)}<ul>${notes.map((x) => `<li>${x}</li>`).join('')}</ul></div>`);
      } else if (hitCell) {
        const via = ansCell && hitCell !== ansCell ? `<p>Your answer cell ${ansCell.ref} uses ${hitCell.ref}, and that is where the problem starts.</p>` : '';
        out.push(`${via}<div class="xp-bad"><b>Where it goes wrong:</b> ${showCell(hitCell)}<ul>${notes.map((x) => `<li>${x}</li>`).join('')}</ul></div>`);
      } else if (ansCell && chain.length === 1 && ansCell.isF && refsOf(ansCell.ast).length) {
        out.push(`<div class="xp-bad"><b>Where it goes wrong:</b> ${showCell(ansCell)}<ul><li>The cells this formula points to are fine. So the mistake is in the formula itself: a wrong formula, a missing part, or the steps in the wrong order.</li><li>Compare it with the step below, part by part.</li></ul></div>`);
      } else if (ansCell && chain.length > 1) {
        const first = chain[0];
        out.push(`<div class="xp-bad"><b>Where to look:</b> your answer cell ${ansCell.ref} uses ${chain.slice(0, -1).map((c) => c.ref).join(', ')}.<ul><li>I cannot tell if ${showCell(first)} is right, because it is not a step in my solution. Check this cell first.</li><li>If it is right, the mistake is in ${chain.length === 2 ? `the formula of ${ansCell.ref}` : 'the next cell that uses it'}.</li></ul></div>`);
      } else if (ansCell && !ansCell.isF) {
        out.push(`<div class="xp-bad"><b>Where to look:</b> ${showCell(ansCell)} is a typed number, so I cannot see how you got it.<ul><li>Do the calculation with a formula in the sheet (start with <code>=</code>). Then each step can be checked.</li></ul></div>`);
      } else if (!ansCell) {
        out.push(`<p>I cannot find your answer in the spreadsheet. Click the cell with your result and press <b>← cell</b> next to the answer box, then press Check and Explain again.</p>${pool.length ? `<p>These cells do not match any step of the solution yet: ${pool.slice(0, 4).map((c) => c.ref).join(', ')}.</p>` : ''}`);
      } else {
        out.push(`<div class="xp-bad"><b>Where it goes wrong:</b> ${showCell(ansCell)}<ul><li>This does not match the solution. Compare it with the step below, part by part.</li></ul></div>`);
      }
      const shares = ansCell && ansCell.ast && finNames(myCp.st.x).some((f) => fnsOf(ansCell.ast).some((q) => q.name === f));
      const tgt = hitCell && hitCell !== ansCell && !notes.source ? nextStep : missing.length <= 1 || shares ? myCp : nextStep;
      out.push(stepBox(tgt === myCp ? 'How this step should look:' : 'The next step to work out:', tgt));
      if (tgt !== myCp && missing.length > 2 && ansCell && chain.length === 1) out.push(`<p class="muted small">Tip: the solution reaches this answer in ${relevant.length} steps. Put each step in its own cell. Then it is easy to see which one goes wrong.</p>`);
    }
  }
  return `<div class="xp"><h4>Let's find the mistake in "${esc(a.label)}"</h4>${out.join('')}<p class="muted small">${myValue !== null ? `Your answer: ${a.kind === 'pct' ? (myValue * 100).toFixed(2) + '%' : num(myValue)}. ` : ''}This check reads the cells of your spreadsheet. It cannot see work done outside the sheet.</p></div>`;
}
