// "Explain my mistake": reads the student's own spreadsheet and points to the place where the work goes wrong.
// No AI involved. It (1) matches the cells with the results of the solution steps, (2) follows the answer cell back
// through the cells it uses, and (3) inspects the formulas it cannot confirm: function, arguments, brackets, sign.
// Rule of the house: say less rather than guess. A cell is only called wrong when there is a concrete finding.
import { SheetModel, parse, FUNC_HELP } from './sheet.js';
import { esc, close, parseAnswer, candidates } from './core.js';
import { makeCx, findFixes, ast as astOf, ser as serOf, nf, tidy } from './diagnose.js';
import { alignFix, sev, dirtAfter, stepPath, stepNamesOf, numText } from './align.js';
import { helper } from './refs/helper.js';
import { libMatch, mapFormula } from './libcheck.js';

// the model solution sheet of an exercise (refs/l<n>.js), or null
export async function loadRef(lec, id, ex) {
  let ref = null;
  try { const m = await import(`./refs/l${lec}.js`); const f = m.default[id]; ref = f ? f(ex, helper(ex)) : null; } catch (_) { return null; }
  // the library of typical mistakes for this exercise (js/mistakes/l<n>.js), if there is one
  if (ref) try { const m = await import(`./mistakes/l${lec}.js`); const f = m.default[id]; ref.lib = f ? f(ex, helper(ex), ref) || [] : []; } catch (_) { ref.lib = []; }
  return ref;
}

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
  return { value: parseFloat(m[1].replace(/,/g, '')) / (pct ? 100 : 1), tol: 0.6 * Math.pow(10, -dec) / (pct ? 100 : 1), sd: m[1].replace(/[^\d]/g, '').replace(/^0+/, '').length };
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

// ---- what a formula uses, in plain words ----
function usesNote(cell, nameCell) {
  const refs = [...new Set(refsOf(cell.ast))].slice(0, 6);
  return `Your formula uses ${refs.map(nameCell).join(', ')}. Ask yourself: are these the numbers this step needs, and is each one in the right place?`;
}

// ---- error cells ----
const KNOWN = Object.keys(FUNC_HELP);
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function errNotes(cell, model, cells) {
  const e = cell.err, raw = cell.raw, notes = [];
  // the error may come from a cell this formula points to
  const from = cell.ast ? refsOf(cell.ast).map((r) => cells[r]).find((c) => c && c.err) : null;
  if (from && from !== cell) return [`The error comes from cell <b>${from.ref}</b>, which this formula uses. Fix ${from.ref} first.`];
  if (e === '#NAME?') {
    const names = (raw.toUpperCase().match(/[A-Z][A-Z0-9.]*(?=\s*\()/g) || []).filter((n) => !KNOWN.includes(n));
    const words = (raw.toUpperCase().match(/[A-Z]{2,}[A-Z0-9]*/g) || []).filter((n) => !KNOWN.includes(n) && !/^[A-Z]\d+$/.test(n));
    const bad = names[0] || words[0];
    if (bad) {
      const best = KNOWN.map((k) => ({ k, d: lev(bad, k) })).sort((x, y) => x.d - y.d)[0];
      notes.push(names.length ? `The sheet does not know the function <b>${esc(bad)}</b>.${best && best.d <= 2 ? ` Did you mean <b>${best.k}</b>? <code>${best.k}(${FUNC_HELP[best.k][0] || ''})</code>` : ' Check the spelling, or pick the function from the Formulas tab.'}` : `The sheet reads <b>${esc(bad)}</b> as a name it does not know. ${best && best.d <= 2 ? `Did you mean the function <b>${best.k}</b>? A function needs brackets: <code>${best.k}(…)</code>.` : 'Text cannot be used in a calculation. Point to a cell, like B2, or type a number.'}`);
    } else notes.push('The sheet does not know a name in this formula. Check how the function is spelled.');
  } else if (e === '#DIV/0!') {
    const empty = cell.ast ? refsOf(cell.ast).filter((r) => model.raw[r] === undefined || model.raw[r] === '') : [];
    notes.push(empty.length ? `The formula divides by an empty cell: <b>${empty.join(', ')}</b> has nothing in it. Check that you point to the right cell.` : 'The formula divides by zero. Check the cell or the part that you divide by: it gives 0.');
  } else if (e === '#NUM!') {
    const f = cell.ast ? fnsOf(cell.ast).find((q) => ['RATE', 'NPER', 'IRR'].includes(q.name)) : null;
    const short = cell.ast ? fnsOf(cell.ast).find((q) => FUNC_HELP[q.name] && q.args.filter((x) => x && x.k !== 'empty').length < FUNC_HELP[q.name][0].split(',').filter((x) => !x.includes('[')).length) : null;
    if (short) notes.push(`<b>${short.name}</b> is not finished. It needs these parts, with a comma between them: <code>${short.name}(${FUNC_HELP[short.name][0]})</code>. The parts in [ ] can be left out.`);
    else if (f && f.name === 'IRR') notes.push('IRR needs both money you pay (a minus number) and money you receive (plus numbers) in its range. Start the range at year 0, where the amount you pay is a negative number.');
    else if (f) {
      const v = f.args.map((x) => evalNode(model, x)), idx = f.name === 'RATE' ? [1, 2, 3] : [1, 2, 3], nm = FUNC_HELP[f.name][0].split(',').map((x) => x.trim().replace(/[\[\]]/g, ''));
      const money = idx.map((i) => ({ i, v: v[i] })).filter((q) => typeof q.v === 'number' && q.v !== 0);
      if (money.length >= 2 && (money.every((q) => q.v > 0) || money.every((q) => q.v < 0))) notes.push(`All the amounts in ${f.name} have the same sign (${money.map((q) => `${nm[q.i]} = ${num(q.v)}`).join(', ')}). ${f.name} needs money going both ways: what you <b>pay</b> is a minus number and what you <b>receive</b> is a plus number. Put a minus in front of one of them, for example the ${nm[money[0].i]}.`);
      else notes.push(`${f.name} cannot find an answer with these numbers. Check the sign of each amount (what you pay is minus, what you receive is plus) and that each number is in the right place: <code>${f.name}(${FUNC_HELP[f.name][0]})</code>.`);
    } else notes.push('The sheet cannot work this out with these numbers. A square root or LN of a negative number is a common reason. Check the numbers that go into the function.');
  } else if (e === '#CIRC!') notes.push('The formula points back to its own cell. A formula cannot use its own result.');
  else if (e === '#VALUE!') notes.push('The formula uses a cell with text, or an empty place where a number is needed. Check every cell it points to.');
  else if (e === '#REF!') notes.push('The formula points to a cell that does not exist. Check the cell names.');
  else {
    if (/\d,\d/.test(raw) && !/\d,\d{3}(?!\d)/.test(raw)) notes.push('Write decimals with a <b>point</b>: 0.05, not 0,05. In this sheet the comma splits the parts of a function.');
    else if (/\d,\d{3}(?!\d)/.test(raw)) notes.push('Do not use a comma inside a big number: write 12000, not 12,000. The comma splits the parts of a function. For decimals, use a point: 0.05.');
    else if (/[×÷]|\d\s*x\s*\d/i.test(raw)) notes.push('Use <code>*</code> to multiply and <code>/</code> to divide.');
    else if (/[+\-*/^,(]\s*$/.test(raw)) notes.push('The formula stops too early. Something is missing at the end.');
    else notes.push('The sheet cannot read this formula. Check the brackets and the commas.');
  }
  return notes;
}

// ---- main ----
// ex: generated exercise, ai: index of the answer, model: the student's SheetModel, typed: text in the answer box, dataRaw: the given cells
export function explain(ex, ai, model, typed, dataRaw, refSheet = null) {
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
  const t = String(typed || '').trim(), m = t.match(/^=?\$?([A-Za-z])\$?(\d{1,3})$/);
  let ansCell = m ? cells[(m[1] + m[2]).toUpperCase()] || null : null, typedC = [];
  if (!m) { typedC = candidates(parseAnswer(t), a.kind); ansCell = work.find((c) => typedC.some((u) => near(c.v, u, 0.006) && Math.abs(c.v - u) <= 0.006 * Math.max(1, Math.abs(u)))) || null; }
  const myValue = ansCell && typeof ansCell.v === 'number' ? ansCell.v : typedC.length ? typedC[typedC.length - 1] : null;

  // 4. what is already right
  const found = relevant.filter((c) => c !== myCp).map((c) => ({ c, cell: cellFor(c) })).filter((x) => x.cell);
  const lastFound = relevant.reduce((mx, c, i) => (c !== myCp && cellFor(c) ? i : mx), -1);
  const missing = relevant.filter((c, i) => i > lastFound && !cellFor(c));
  const nextStep = missing[0] || myCp;
  const relFns = [...new Set(relevant.flatMap((c) => finNames(c.st.x)))];

  // 4b. try small repairs of the student's own formulas: a finding counts only when the sheet then gives the right answer
  let rep = null, cx = null;
  const stepNames = refSheet ? stepNamesOf(dataRaw, refSheet) : null;
  try { cx = makeCx({ raw: { ...model.raw }, data: dataRaw, ansRef: ansCell ? ansCell.ref : '', a, targets: [], soft, text: '', stepNames }); } catch (_) { cx = null; }
  const nameCell = (ref) => { try { return cx ? cx.cell(ref) : `<code>${ref}</code>`; } catch (_) { return `<code>${ref}</code>`; } };
  // ----- step-by-step pieces of a finding -----
  const ROLE = { rate: 'the interest rate per period', nper: 'the number of periods', pmt: 'the payment every period', pv: 'the amount today', fv: 'the amount at the end', type: 'payments at the end (0) or start (1)', number1: 'a number', number2: 'another number' };
  // a formula read out in words: which cells it uses and, inside a function, which job each number has
  const wordsOf = (raw) => {
    const t = typeof raw === 'string' && raw[0] === '=' ? astOf(raw) : null; if (!t) return '';
    const parts = [];
    (function go(n) {
      if (!n) return;
      if (n.k === 'fn' && FUNC_HELP[n.name] && n.args.length && n.args.length <= 6 && n.args.every((x) => x.k !== 'range')) {
        const names = FUNC_HELP[n.name][0].split(',').map((x) => x.trim().replace(/[[\]]/g, ''));
        if (names.length >= n.args.length && !names.some((x) => x === '...')) {
          parts.push(`<b>${n.name}</b> gets ${n.args.map((x, i) => `${ROLE[names[i]] ? `${names[i]} (${ROLE[names[i]]})` : names[i]} = ${x.k === 'ref' ? nameCell(x.v) : x.k === 'neg' && x.e.k === 'ref' ? `minus ${nameCell(x.e.v)}` : `<code>${esc(serOf(x))}</code>`}`).join(', ')}.`);
          return;
        }
      }
      ['l', 'r', 'e'].forEach((k) => n[k] && go(n[k])); (n.args || []).forEach(go);
    })(t);
    if (parts.length) return parts.join(' ');
    const refs = [...new Set((raw.match(/\$?[A-Z]\$?\d+/g) || []).map((x) => x.replace(/\$/g, '')))].slice(0, 5);
    return refs.length ? `It uses ${refs.map(nameCell).join(', ')}.` : '';
  };
  // a formula written with its numbers instead of cell names: =B1*(1+B2*B3) -> 5,500 × (1 + 10.5% × 33)
  const numsOf = (raw, prior) => {
    const t = typeof raw === 'string' && raw[0] === '=' ? astOf(raw) : null; if (!t || !/[A-Z]\$?\d/.test(raw)) return '';
    let M = model; if (prior && Object.keys(prior).length) { try { M = new SheetModel({ ...model.raw, ...prior }); } catch (_) { M = model; } }
    // 3+--57,354 reads badly: minus a minus is a plus
    try { return numText(t, { num: (r) => { const v = M.value(r); return typeof v === 'number' ? v : NaN; } }, (r, v) => (cx ? cx.pctLike(r, v, model.raw) : false)).replace(/([+\-*\/(,]\s*)--/g, '$1').replace(/\+\s*-/g, '- ').replace(/-\s*-/g, '+ '); } catch (_) { return ''; }
  };
  // the value a cell shows after a change
  const afterVal = (cell, set, prior) => { try { const v = new SheetModel({ ...model.raw, ...(prior || {}), ...set }).value(cell); return typeof v === 'number' ? nf(v) + (a.kind === 'pct' && ansCell && cell === ansCell.ref && Math.abs(v) < 10 ? ` (that is ${+(v * 100).toFixed(2)}%)` : '') : ''; } catch (_) { return ''; } };
  // one mistake as numbered steps: what you wrote, what goes wrong, what the step should do, how to fix it
  const stepCard = (title, cell, whatWrong, stepName, set0, prior) => {
    // show the repair in its plainest form, as long as every changed cell still gives the same number
    let set = set0;
    if (set0) { const t = {}; Object.keys(set0).forEach((r) => { t[r] = typeof set0[r] === 'string' && set0[r][0] === '=' ? tidy(set0[r]) : set0[r]; }); try { const A = new SheetModel({ ...model.raw, ...set0 }), B = new SheetModel({ ...model.raw, ...t }); if (Object.keys(set0).every((r) => { const u = A.value(r), w = B.value(r); return typeof u === 'number' && typeof w === 'number' && Math.abs(u - w) <= 1e-9 * Math.max(1, Math.abs(u)); })) set = t; } catch (_) {} }
    const c = cells[cell], was = c ? (c.err ? esc(c.err) : typeof c.v === 'number' ? nf(c.v) : '') : '';
    const newRaw = set && set[cell], nv = set ? afterVal(cell, set, prior) : '';
    const out = [`<div class="xp-bad"><b>${title}</b> cell <b>${cell}</b>`];
    out.push(`<p class="xp-what"><b>What is wrong:</b> ${whatWrong.join(' ')}</p>`);
    if (newRaw) {
      // most of the text: how to fix it, one small step at a time, with the numbers
      const nn = numsOf(newRaw, prior), w = prior && Object.keys(prior).length ? '' : wordsOf(newRaw), li = [];
      li.push(`<li>Click cell ${cell}${was ? ` (it shows ${was} now)` : ''}.</li>`);
      if (stepName) { const i = stepName.indexOf(':'), head = i > 0 && i < 60 ? stepName.slice(0, i) : stepName, rest = i > 0 && i < 60 ? stepName.slice(i + 1).trim() : ''; li.push(`<li>This cell should work out the <b>${head.replace(/^[A-Z](?=[a-z])/, (x) => x.toLowerCase())}</b>${rest ? `: ${rest}` : ''}.</li>`); }
      li.push(`<li>Type this formula instead: <code>${esc(newRaw)}</code></li>`);
      if (nn) li.push(`<li>In numbers: <code>${esc(nn)}</code>.${w ? ` ${w}` : ''}</li>`);
      else if (w) li.push(`<li>${w}</li>`);
      const extra = Object.keys(set).filter((r) => r !== cell);
      if (extra.length) li.push(`<li>It needs ${extra.length > 1 ? 'these helper cells' : 'a helper cell'} too: ${extra.map((r) => `${r} <code>${esc(set[r])}</code>`).join(', ')}.</li>`);
      li.push(`<li>Press Enter.${nv ? ` ${cell} now shows <b>${nv}</b>${was ? ` instead of ${was}` : ''}.` : ''}</li>`);
      if (ansCell && ansCell.ref !== cell) { const av = afterVal(ansCell.ref, set, prior); if (av) li.push(`<li>Your answer cell ${ansCell.ref} then shows ${av}.</li>`); }
      out.push(`<p class="xp-how"><b>How to fix it, step by step:</b></p><ol class="xp-steps">${li.join('')}</ol>`);
    }
    return out.join('') + '</div>';
  };
  // the whole way to the answer: every step of the model, with the student's cell that shows it
  const pathHtml = (bad) => {
    if (!refSheet) return '';
    const ps = stepPath({ ...model.raw }, dataRaw, refSheet, ai); if (ps.length < 2) return '';
    const nm = (t) => { const x = String(t || ''); const i = x.indexOf(':'); return i > 0 && i < 60 ? [x.slice(0, i), x.slice(i + 1).trim()] : [x, '']; };
    const rows = ps.map((p, i) => {
      const [n, h] = nm(p.name);
      const mark = p.cell ? `<span class="xp-ok">✓ done right in your cell ${p.cell}</span>` : `<span class="xp-no">✗ not on your sheet yet: this step should give ${nf(p.value)}</span>`;
      return `<li><b>${esc(n || 'Step ' + (i + 1))}</b>${h ? `: ${esc(h)}` : ''} ${mark}</li>`;
    });
    return `<details class="xp-path"><summary><b>The whole way to the answer, step by step</b></summary><ol>${rows.join('')}</ol></details>`;
  };
  // 0. the mistake library: every mistake on the way to this answer is a known one, checked on the student's numbers
  if (ansCell && !hit(ansCell.v, myCp) && refSheet && refSheet.lib && refSheet.lib.length && globalThis.__XP_LIB !== 0) {
    let lm = null; try { lm = libMatch({ raw: { ...model.raw }, data: dataRaw, ref: refSheet, ai, ansRef: ansCell.ref }); } catch (_) { lm = null; }
    if (lm && lm.full && lm.hits.length > 1) {
      // a later hit that the earlier fixes already put right is no mistake of its own
      const fx = {}, keep = [];
      lm.hits.forEach((h) => { let v = NaN; try { v = new SheetModel({ ...model.raw, ...fx }).value(h.cell); } catch (_) {} if (keep.length && typeof v === 'number' && Math.abs(v - h.right) <= 1e-9 * Math.max(1, Math.abs(h.right))) return; keep.push(h); const f = mapFormula(refSheet, dataRaw, { ...model.raw, ...fx }, h.step, h.cell); if (f) fx[h.cell] = f; });
      lm.hits = keep;
    }
    if (lm && lm.full) {
      const k = lm.hits.length, o = [];
      if (k > 1) o.push(`<p>There are <b>${k} mistakes</b> on the way to your answer in ${ansCell.ref}. Fix them in this order: the answer only comes out right when all of them are fixed.</p>`);
      else if (lm.hits[0].cell !== ansCell.ref) o.push(`<p>Your answer cell ${ansCell.ref} builds on ${lm.hits[0].cell}. The mistake is in ${lm.hits[0].cell}.</p>`);
      const fixed = {};
      lm.hits.forEach((h, i) => {
        const prior = { ...fixed };
        const whole = h.cell === ansCell.ref && h.step !== refSheet.answers[ai];
        const f = mapFormula(refSheet, dataRaw, { ...model.raw, ...fixed }, whole ? refSheet.answers[ai] : h.step, h.cell);
        const set = f ? { [h.cell]: f } : null;
        if (set) Object.assign(fixed, set);
        o.push(stepCard(k === 1 ? 'Where it goes wrong:' : `Mistake ${i + 1} of ${k}:`, h.cell, [`${h.why}${h.fix ? ` <b>To fix it:</b> ${h.fix}` : ''}`], refSheet.names && refSheet.names[whole ? refSheet.answers[ai] : h.step], set, prior));
      });
      o.push(pathHtml(lm.hits.map((h) => h.cell)));
      o.push(`<p class="xp-check">✓ Your number${k > 1 ? 's match' : ' matches'} exactly ${k > 1 ? 'these known mistakes' : 'this known mistake'}, also when I change the numbers of the question a little.</p>`);
      return `<div class="xp" data-dx="lib${k}:${lm.hits.map((h) => h.id || 'x').join('+')}"><h4>Let's find the mistake in "${esc(a.label)}"</h4>${o.join('')}<p class="muted small">This check compares the cells of your spreadsheet with a model solution. It cannot see work done outside the sheet.</p></div>`;
    }
  }
  if (ansCell && !hit(ansCell.v, myCp)) {
    const targets = relevant.filter((c) => c !== myCp).map((c) => ({ value: c.value, tol: c.tol, exact: c.exact, text: c.ans !== undefined ? `“${esc(ex.answers[c.ans].label)}”` : short(c.st.t, 70), strong: (c.exact !== undefined || (c.sd || 0) >= 4) && !givenNums.some((g) => near(g, c.value, c.tol)) && Math.abs(c.value) > 1e-9 }));
    try { rep = findFixes(makeCx({ raw: { ...model.raw }, data: dataRaw, ansRef: ansCell.ref, a, targets, soft, text: strip((ex.text || '') + ' ' + ex.steps.map((st) => st.t).join(' ')), stepNames })); } catch (_) { rep = null; }
  }
  const fixCard = (fs, title) => {
    const f = fs[0], set = {}; fs.forEach((q) => Object.assign(set, q.set || { [q.ref]: q.raw }));
    return stepCard(title, f.ref, fs.map((q) => q.say()), '', set);
  };
  // a repair that makes the answer right but leaves an earlier cell different from every step of the model
  // is likely a lucky match; then the line-up with the model solution gets the first word
  // a lucky repair gives the right number only for these numbers (a cell that happens to be 1 or 0, two prices that
  // happen to be equal, LN(1) = 0 ...). Test every repair on the same sheet with slightly changed question numbers:
  // it must still give what the model solution gives there.
  // a repair that does nothing in one of its parts: ×100%, ÷100%, B3-B3, B3/B3, --, MAX(B4-B4,0)
  const noop = (set) => Object.values(set).some((r) => { const x = String(r).replace(/\s|\$/g, '').toUpperCase(); return /[*/]100%/.test(x) || /--/.test(x) || /(?<![A-Z])([A-Z]{1,2}\d+)([-/])\1(?![\d])/.test(x) || /[*/]1(?![\d.%])/.test(x) || /\+0(?![\d.])/.test(x); });
  const robust = (set) => {
    if (globalThis.__XP_NOOP !== 0 && noop(set)) return false;
    if (!refSheet || !ansCell || !Array.isArray(refSheet.answers) || !refSheet.answers[ai]) return true;
    const dataCells = Object.keys(dataRaw);
    if (dataCells.some((c) => String(model.raw[c] ?? '') !== String(dataRaw[c]))) return true; // the student moved or changed the data: no fair test
    const givens = dataCells.map((c) => parseFloat(String(dataRaw[c]).replace('%', ''))).filter((v) => isFinite(v) && Math.abs(v) > 1 && ![12, 100, 365, 360].includes(Math.abs(v)));
    const typedIn = Object.entries({ ...model.raw, ...set }).some(([c, r]) => typeof r === 'string' && r[0] === '=' && (r.match(/(?<![A-Z$\d.])\d+(\.\d+)?/g) || []).some((t) => givens.includes(+t)));
    if (typedIn) return true; // numbers of the question typed into a formula would not move with the data
    for (const seed of (globalThis.__XP_R5 !== 0 ? [7, 13, 29, 41, 53] : [7, 13])) {
      const ints = seed >= 41; // the last two tests also move whole numbers (strike = price 80, 2 shares, ...)
      let k = seed; const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647);
      const pd = {};
      dataCells.forEach((c) => {
        const r = String(dataRaw[c]), pct = /%\s*$/.test(r), v = parseFloat(r.replace('%', ''));
        if (!isFinite(v) || !/^\s*-?[\d.]+\s*%?\s*$/.test(r)) { pd[c] = r; return; }
        // a cell that holds 0 or 1 is where lucky repairs hide (drop a 0, multiply by a 1): move it too
        if (!pct && (v === 0 || v === 1) && globalThis.__XP_R01 !== 0) { pd[c] = String(v === 0 ? +(0.03 + 0.05 * rnd()).toFixed(6) : +(1 + 0.03 + 0.05 * rnd()).toFixed(6)); return; }
        if (!pct && Number.isInteger(v) && Math.abs(v) < 100 && !(ints && Math.abs(v) >= 2 && Math.abs(v) !== 12)) { pd[c] = r; return; } // years, counts, shares: keep
        const nv = v * (1 + 0.02 + 0.06 * rnd()); pd[c] = pct ? `${+nv.toFixed(6)}%` : String(+nv.toPrecision(10));
      });
      let mv, sv;
      try { mv = new SheetModel({ ...pd, ...refSheet.cells }).value(refSheet.answers[ai]); sv = new SheetModel({ ...model.raw, ...set, ...pd }).value(ansCell.ref); } catch (_) { if (ints) continue; return true; }
      if (typeof mv !== 'number' || !isFinite(mv)) { if (ints) continue; return true; }
      if (typeof sv !== 'number' || !isFinite(sv) || Math.abs(sv - mv) > 1e-6 * Math.max(1, Math.abs(mv))) return false;
    }
    return true;
  };
  // a repair at a cell that only patches what a helper cell gives (D4 -> D4*B1, D3 -> D2*B6) belongs IN that helper cell:
  // the mistake is there. Move it there when the sheet then still gives the right answer, also with changed numbers.
  const rightAt = (set) => { try { const mv = new SheetModel({ ...dataRaw, ...refSheet.cells }).value(refSheet.answers[ai]), sv = new SheetModel({ ...model.raw, ...set }).value(ansCell.ref); return typeof mv === 'number' && typeof sv === 'number' && Math.abs(mv - sv) <= 1e-6 * Math.max(1, Math.abs(mv)); } catch (_) { return false; } };
  const modelVals = (() => { try { const M = new SheetModel({ ...dataRaw, ...(refSheet ? refSheet.cells : {}) }); return refSheet ? Object.keys(refSheet.cells).map((c) => M.value(c)).filter((v) => typeof v === 'number') : []; } catch (_) { return []; } })();
  const pushDown = (cell, newRaw) => {
    if (!refSheet || !ansCell || typeof newRaw !== 'string' || newRaw[0] !== '=') return null;
    const o = astOf(String(model.raw[cell] || '')), n = astOf(newRaw); if (!o || !n) return null;
    const kids = (q) => (q.k === 'bin' ? [q.l, q.r] : q.k === 'neg' || q.k === 'pct' ? [q.e] : q.k === 'fn' ? q.args : []);
    const sameShape = (x, y) => x.k === y.k && (x.k !== 'bin' || x.op === y.op) && (x.k !== 'fn' || (x.name === y.name && x.args.length === y.args.length)) && (x.k !== 'ref' || x.v === y.v) && (x.k !== 'num' || x.v === y.v);
    const spot = (x, y) => { if (!sameShape(x, y)) return [x, y]; const kx = kids(x), ky = kids(y), d = kx.map((q, i) => (serOf(q) === serOf(ky[i]) ? -1 : i)).filter((i) => i >= 0); return d.length === 1 ? spot(kx[d[0]], ky[d[0]]) : null; };
    const sp = spot(o, n); if (!sp) return null;
    const [os, ns] = sp; if (os.k !== 'ref') return null;
    const R = os.v.replace(/\$/g, ''), rr = model.raw[R];
    if (typeof rr !== 'string' || rr[0] !== '=' || dataRaw[R] !== undefined) return null;
    const rAst = astOf(rr); if (!rAst) return null;
    const subst = (q) => (q.k === 'ref' && q.v.replace(/\$/g, '') === R ? rAst : q.k === 'bin' ? { ...q, l: subst(q.l), r: subst(q.r) } : q.k === 'neg' || q.k === 'pct' ? { ...q, e: subst(q.e) } : q.k === 'fn' ? { ...q, args: q.args.map(subst) } : q);
    const raw2 = tidy('=' + serOf(subst(ns))), set = { [R]: raw2 };
    if (new RegExp(`(^|[^A-Z$])\\$?${R[0]}\\$?${R.slice(1)}(?!\\d)`).test(raw2.slice(1))) return null; // would point at itself
    let v; try { v = new SheetModel({ ...model.raw, ...set }).value(R); } catch (_) { return null; }
    const isStep = (x) => typeof x === 'number' && modelVals.some((m) => Math.abs(m - x) <= 1e-9 * Math.max(1, Math.abs(m)));
    if (typeof v !== 'number' || isStep(model.value(R))) return null; // a helper that shows a step of the model is right: leave it
    // every other cell that shows a step of the model must still show it
    try { const A = new SheetModel({ ...model.raw, ...set }); if (Object.keys(model.raw).some((c) => c !== R && dataRaw[c] === undefined && isStep(model.value(c)) && !isStep(A.value(c)))) return null; } catch (_) { return null; }
    return rightAt(set) && robust(set) ? { cell: R, raw: raw2, from: cell } : null;
  };
  const safeFormula = () => {
    try {
      if (!refSheet || !refSheet.answers || !refSheet.answers[ai]) return null;
      if (Object.keys(dataRaw).some((c) => String(model.raw[c] ?? '') !== String(dataRaw[c]))) return null;
      const cells = refSheet.cells, seen = new Set();
      const inl = (q, d) => { if (d > 8) throw 0; if (q.k === 'ref') { const R = q.v.replace(/\$/g, ''); if (cells[R] !== undefined && dataRaw[R] === undefined) { if (seen.has(R) && d > 8) throw 0; const t = astOf(String(cells[R])); if (!t) throw 0; return inl(t, d + 1); } return q; } if (q.k === 'range') { if (refsOf(q).some((R) => cells[R] !== undefined && dataRaw[R] === undefined)) throw 0; return q; } return q.k === 'bin' ? { ...q, l: inl(q.l, d), r: inl(q.r, d) } : q.k === 'neg' || q.k === 'pct' ? { ...q, e: inl(q.e, d) } : q.k === 'fn' ? { ...q, args: q.args.map((x) => inl(x, d)) } : q; };
      const root = astOf(String(cells[refSheet.answers[ai]])); if (!root) return null;
      const raw2 = tidy('=' + serOf(inl(root, 0)));
      if (raw2.length > 110) return null;
      const v = new SheetModel({ ...dataRaw, [ansCell.ref]: raw2 }).value(ansCell.ref);
      if (typeof v !== 'number' || !hit(v, myCp) && !close(v, a.value)) return null;
      const t2 = astOf(raw2), S2 = new SheetModel({ ...dataRaw });
      return { raw: raw2, v, num: t2 ? numText(t2, { ev: () => NaN, num: (c) => S2.value(c) }) : raw2 };
    } catch (_) { return null; }
  };
  const movedNote = (pd) => `<b>The mistake sits in your helper cell ${pd.cell}.</b> ${pd.from} uses ${pd.cell}, so fix it at the source: then every cell that uses ${pd.cell} is right too.`;
  if (rep && rep.done && rep.fixes.length && globalThis.__XP_ROBUST !== 0) { const set = {}; rep.fixes.forEach((f) => Object.assign(set, f.set || { [f.ref]: f.raw })); if (!robust(set)) rep = null; }
    if (rep && rep.done && rep.fixes.length === 1 && (!rep.fixes[0].set || (Object.keys(rep.fixes[0].set).length === 1 && rep.fixes[0].set[rep.fixes[0].ref] !== undefined))) { const f = rep.fixes[0], pd = pushDown(f.ref, f.set ? f.set[f.ref] : f.raw); if (pd) { const say0 = f.say; rep.fixes = [{ ...f, ref: pd.cell, raw: pd.raw, set: { [pd.cell]: pd.raw }, say: () => `${movedNote(pd)} ${say0()}` }]; } }
  let al = null, alTried = false;
  const tryAlign = () => { if (alTried) return al; alTried = true; if (refSheet && ansCell && !hit(ansCell.v, myCp)) { try { al = alignFix({ raw: { ...model.raw }, data: dataRaw, ansRef: ansCell.ref, ai, a, ref: refSheet, cx }); } catch (_) { al = null; } if (al && al.fixes.length && globalThis.__XP_ROBUST !== 0) { const aset = {}; al.fixes.forEach((f) => Object.assign(aset, f.extraRaw || {}, { [f.cell]: f.newRaw })); if (!robust(aset)) al = null; } if (al && al.fixes.length) al.fixes = al.fixes.map((f) => { if (f.extraRaw && Object.keys(f.extraRaw).length) return f; const pd = pushDown(f.cell, f.newRaw); return pd ? { ...f, cell: pd.cell, newRaw: pd.raw, text: `${movedNote(pd)} ${f.text}` } : f; }); if (al && al.fixes.length === 1 && al.fixes[0].kind === 'method' && globalThis.__XP_LOCAL !== 0) al.fixes = [localSlip(al.fixes[0]) || al.fixes[0]]; } return al; };
  // "a different method" says little. Often the student's own formula is one small slip away from what this step
  // needs (a power one too low, a lost bracket, a wrong sign): look for that slip with the cell's model value as target
  function localSlip(f) {
    if (f.extraRaw && Object.keys(f.extraRaw).length) return null;
    let target; try { target = new SheetModel({ ...model.raw, [f.cell]: f.newRaw }).value(f.cell); } catch (_) { return null; }
    if (typeof target !== 'number' || !isFinite(target)) return null;
    let r2; try { r2 = findFixes(makeCx({ raw: { ...model.raw }, data: dataRaw, ansRef: f.cell, a: { value: target, kind: 'num' }, targets: [], soft, text: '', stepNames })); } catch (_) { return null; }
    if (!r2 || !r2.done || r2.fixes.length !== 1) return null;
    const g = r2.fixes[0], set = g.set || { [g.ref]: g.raw };
    if (Object.keys(set).length !== 1 || set[f.cell] === undefined) return null;
    if (!rightAt(set) || !robust(set)) return null;
    return { ...f, newRaw: set[f.cell], kind: g.kind || 'slip', text: g.say() };
  }
  if (rep && rep.done && rep.fixes.length && refSheet && globalThis.__XP_MODE !== 'diag') {
    const set = {}; rep.fixes.forEach((f) => Object.assign(set, f.set || { [f.ref]: f.raw }));
    const dD = dirtAfter({ ...model.raw }, set, dataRaw, refSheet, ansCell.ref);
    if (dD > 0) {
      const q = tryAlign();
      if (q && q.fixes.length) {
        const aset = {}; q.fixes.forEach((f) => { aset[f.cell] = f.newRaw; });
        if (dirtAfter({ ...model.raw }, aset, dataRaw, refSheet, ansCell.ref) < dD) return alignHtml(q, a, ansCell, refSheet, cells, nameCell, stepCard, pathHtml);
      }
    }
  }
  if (rep && rep.done && rep.fixes.length && !(globalThis.__XP_MODE === 'align' && refSheet)) {
    const fx = rep.fixes, k = fx.length, groups = [];
    fx.forEach((f) => { const g = groups.find((q) => q[0].ref === f.ref); if (g) g.push(f); else groups.push([f]); });
    // the biggest mistake first: a wrong formula or method before a small slip such as a missing minus
    groups.forEach((g) => g.sort((x, y) => sev(y.kind) - sev(x.kind)));
    groups.sort((x, y) => sev(y[0].kind) - sev(x[0].kind));
    const up = groups.filter((g) => g[0].ref !== ansCell.ref).map((g) => g[0].ref);
    if (k === 1) {
      if (up.length) out.push(`<p>Your answer cell ${ansCell.ref} builds on ${up[0]}. The mistake is in ${up[0]}.</p>`);
      out.push(fixCard(groups[0], 'Where it goes wrong:'));
      out.push(`<p class="xp-check">✓ I tried this change on your own sheet. With it, ${ansCell.ref} gives the right answer.</p>`);
    } else {
      out.push(`<p>There are <b>${k} mistakes</b> on the way to your answer in ${ansCell.ref}${groups.length === 1 ? `, both in the same formula` : ''}. Each one changes the result on its own, so the answer only comes out right when all of them are fixed. Take them one at a time.</p>`);
      let no = 0;
      groups.forEach((g) => { out.push(fixCard(g, g.length > 1 ? `Mistakes ${no + 1} and ${no + g.length} of ${k}:` : `Mistake ${no + 1} of ${k}:`)); no += g.length; });
      out.push(`<p class="xp-check">✓ I tried these ${k} changes on your own sheet. With all of them, ${ansCell.ref} gives the right answer.</p>`);
    }
    out.push(pathHtml(groups.map((g) => g[0].ref)));
    return `<div class="xp" data-dx="fix${k}:${fx.map((f) => f.kind).join('+')}"><h4>Let's find the mistake in "${esc(a.label)}"</h4>${out.join('')}<p class="muted small">This check reads the cells of your spreadsheet. It cannot see work done outside the sheet.</p></div>`;
  }
  // 4c. line the cells up with the model solution sheet: find the step that goes wrong and say how
  tryAlign();
  if (al && al.fixes.length) return alignHtml(al, a, ansCell, refSheet, cells, nameCell, stepCard, pathHtml);
  const sure = rep && rep.partial ? fixCard([rep.partial], 'One mistake I am sure about:') + `<p>With this change, ${rep.partial.ref} gives the value of the solution${rep.partial.target && rep.partial.target.text ? ` for: ${rep.partial.target.text}` : ''}. Something later is still different, so read on.</p>` : '';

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

  if (sure) out.push(sure);
  if (errCell) {
    const e = errCell.err;
    out.push(`<div class="xp-bad"><b>Where it goes wrong:</b> ${showCell(errCell)} shows ${esc(e)}.<ul>${errNotes(errCell, model, cells).map((x) => `<li>${x}</li>`).join('')}${errCell.isF ? bracketNotes(errCell.raw).map((x) => `<li>${x}</li>`).join('') : ''}</ul></div>`);
    const mine = errCell.ast ? fnsOf(errCell.ast).map((f) => f.name) : [];
    const tg = (errCell === ansCell && finNames(myCp.st.x).some((f) => mine.includes(f)) && myCp) || nextStep;
    out.push(stepBox(tg === myCp ? 'How this step should look:' : 'The next step to work out:', tg));
  } else if (!work.length) {
    out.push('<p>There are no calculations in your spreadsheet yet, so I cannot follow your steps.</p><p>Do the calculation in the cells, one step in each cell. Then click your result cell and press <b>← cell</b> next to the answer box. After that, Explain can show which step goes wrong.</p>');
    out.push(stepBox('The first step to work out:', relevant[0] || myCp));
  } else {
    const right = cellFor(myCp);
    const copyOf = ansCell && ansCell.isF && ansCell.ast ? (ansCell.ast.k === 'ref' ? ansCell.ast : (ansCell.ast.k === 'neg' || ansCell.ast.k === 'pct') && ansCell.ast.e && ansCell.ast.e.k === 'ref' ? ansCell.ast.e : null) : null;
    const src0 = copyOf ? cells[copyOf.v] : null;
    const strongCp = (c) => c !== myCp && (c.exact !== undefined || (c.sd || 0) >= 3) && !givenNums.some((g) => near(g, c.value, c.tol));
    const early = ansCell && typeof ansCell.v === 'number' && !ansCell.isGiven && !(ansCell.isF && bracketNotes(ansCell.raw).length) ? relevant.find((c) => c !== myCp && hit(ansCell.v, c)) || cps.find((c) => strongCp(c) && hit(ansCell.v, c)) : null;
    const mis = myValue !== null ? (a.mistakes || []).find((q) => close(myValue, q.value, a.kind) && q.msg) : null;
    const nearMiss = myValue !== null && a.value !== 0 && Math.abs(myValue - a.value) <= 0.01 * Math.abs(a.value);
    if (early) {
      const later = early.j > myCp.j;
      out.push(`<p>Your cell <b>${ansCell.ref}</b> = ${num(ansCell.v)} is the right number for ${early.ans !== undefined ? `"${esc(ex.answers[early.ans].label)}"` : later ? `a later step (${short(early.st.t, 70)})` : `an earlier step (${short(early.st.t, 70)})`}. But this box asks for "${esc(a.label)}", and that is a different number.</p>${early.ans !== undefined ? '<p>Check that each result goes into the right answer box.</p>' : ''}`);
      out.push(stepBox(later || nextStep === myCp ? 'What this box asks for:' : 'The next step to work out:', later ? myCp : nextStep));
    } else if (ansCell && (ansCell.isGiven || (src0 && (src0.isGiven || !src0.isF)))) {
      const g = ansCell.isGiven ? ansCell : src0;
      out.push(`<div class="xp-bad"><b>Where it goes wrong:</b> ${showCell(ansCell)}<ul><li>${ansCell.isGiven ? `This is ${typeof g.v === 'number' && cx && cx.label(g.ref, g.v) ? `the given number “${esc(cx.label(g.ref, g.v))}”` : 'a number from the question'}. Nothing is calculated yet.` : `This cell only copies ${nameCell(g.ref)}. Nothing is calculated yet.`}</li><li>The answer is not one of the given numbers. You have to work it out from them.</li></ul></div>`);
      out.push(stepBox('The first step to work out:', nextStep));
    } else if (nearMiss && !right) {
      const hand = chain.filter((c) => c.isF && c.ast).flatMap((c) => { const o = []; walk(c.ast, (nd) => { if (nd.k === 'num' && !Number.isInteger(nd.v) && !givenNums.some((g) => near(g, nd.v) || near(g, nd.v / 100))) o.push({ c, v: nd.v }); }); return o; }).concat(chain.filter((c) => !c.isF && !c.isGiven && typeof c.v === 'number' && !Number.isInteger(c.v)).map((c) => ({ c, v: c.v })));
      out.push(`<div class="xp-bad"><b>Very close:</b> your answer ${num(myValue)} is less than 1% away from the right one.<ul><li>The method looks right. A difference this small nearly always comes from <b>rounding</b> a number in the middle of the work.</li>${hand.length ? `<li>${hand.slice(0, 3).map((h) => `${num(h.v)} in ${h.c.ref}`).join(', ')} ${hand.length > 1 ? 'are numbers' : 'is a number'} typed by hand. If ${hand.length > 1 ? 'they are' : 'it is'} a rounded result, click the cell with the full result instead.</li>` : ansCell && !ansCell.isF ? '<li>You typed the answer as a number. Do the last step with a formula in the sheet, so that all decimals are kept.</li>' : '<li>Do not type results over by hand. Point to the cell with the result, so that all decimals are kept.</li>'}</ul></div>`);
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
        out.push(`<div class="xp-bad"><b>Where it goes wrong:</b> ${showCell(ansCell)}<ul><li>The cells this formula points to are fine. So the mistake is in the formula itself.</li><li>${usesNote(ansCell, nameCell)}</li>${mis ? `<li><b>A likely reason:</b> ${mis.msg}</li>` : '<li>I tried many small changes to your formula (signs, brackets, swapped cells, a missing step). None of them gives the right answer. So this is likely a <b>different method</b> than the question needs, or a step is missing. Compare it with the step below, part by part.</li>'}</ul></div>`);
      } else if (ansCell && chain.length > 1) {
        const first = chain[0];
        const okIn = chain.length > 2 ? chain.slice(0, -1).map((c) => c.ref).join(', ') : first.ref;
        const why = !first.isF ? `You typed ${num(first.v)} by hand in <b>${first.ref}</b>. This number is not in the question, and it is not a result in the solution. Where does it come from? If you worked it out yourself, do that with a formula in the sheet. Then I can check it.`
          : `Start with ${showCell(first)}. ${refsOf(first.ast).length ? 'The cells it points to are fine, but its' : 'Its'} result is not a number that the solution reaches. So the first mistake is most likely in this formula.`;
        out.push(`<div class="xp-bad"><b>Where to look:</b> your answer cell ${ansCell.ref} builds on ${okIn}.<ul><li>${why}</li><li>Compare it with the step below. When this cell is right, press Check again. If the answer is still wrong, Explain will point to the next place.</li></ul></div>`);
      } else if (ansCell && !ansCell.isF) {
        out.push(`<div class="xp-bad"><b>Where to look:</b> ${showCell(ansCell)} is a typed number, so I cannot see how you got it.<ul><li>Do the calculation with a formula in the sheet (start with <code>=</code>). Then each step can be checked.</li></ul></div>`);
      } else if (!ansCell) {
        out.push(`<p>I cannot find your answer in the spreadsheet. Click the cell with your result and press <b>← cell</b> next to the answer box, then press Check and Explain again.</p>${pool.length ? `<p>These cells do not match any step of the solution yet: ${pool.slice(0, 4).map((c) => c.ref).join(', ')}.</p>` : ''}`);
      } else {
        out.push(`<div class="xp-bad"><b>Where it goes wrong:</b> ${showCell(ansCell)}<ul><li>This does not match the solution. Compare it with the step below, part by part.</li></ul></div>`);
      }
      // nothing specific found: give one formula that surely works, built from the solution and the question's
      // numbers only (they sit in the same cells on every sheet), so the student can compare it part by part
      const safe = globalThis.__XP_SAFE !== 0 && !hitCell && ansCell && ansCell.isF ? safeFormula() : null;
      if (safe) out.push(`<div class="xp-how"><b>One formula that works for this box:</b><ul><li>Type in cell ${ansCell.ref}: <code>${esc(safe.raw)}</code></li><li>In numbers: <code>${esc(safe.num)}</code></li><li>It gives ${num(safe.v)}. Compare it with your formula, part by part: the first part that differs is where your way goes wrong.</li></ul></div>`);
      if (mis && !(!hitCell && ansCell && chain.length === 1 && ansCell.isF && refsOf(ansCell.ast).length)) out.push(`<p><b>A likely reason:</b> ${mis.msg}</p>`);
      const shares = ansCell && ansCell.ast && finNames(myCp.st.x).some((f) => fnsOf(ansCell.ast).some((q) => q.name === f));
      const tgt = hitCell && hitCell !== ansCell && !notes.source ? nextStep : missing.length <= 1 || shares ? myCp : nextStep;
      out.push(stepBox(tgt === myCp ? 'How this step should look:' : 'The next step to work out:', tgt));
      if (tgt !== myCp && missing.length > 2 && ansCell && chain.length === 1) out.push(`<p class="muted small">Tip: the solution reaches this answer in ${relevant.length} steps. Put each step in its own cell. Then it is easy to see which one goes wrong.</p>`);
    }
  }
  return `<div class="xp" data-dx="${sure ? 'partial' : 'old'}"><h4>Let's find the mistake in "${esc(a.label)}"</h4>${out.join('')}<p class="muted small">${myValue !== null ? `Your answer: ${a.kind === 'pct' ? (myValue * 100).toFixed(2) + '%' : num(myValue)}. ` : ''}This check reads the cells of your spreadsheet. It cannot see work done outside the sheet.</p></div>`;
}

// ---- the step line-up as html ----
function alignHtml(al, a, ansCell, refSheet, cells, nameCell, stepCard, pathHtml) {
  const out = [], fx = al.fixes.slice().sort((x, y) => sev(y.kind) - sev(x.kind)), k = fx.length;
  const good = Object.entries(al.rightSoFar).filter(([c, r]) => c !== ansCell.ref && refSheet.names[r]).sort((x, y) => Object.keys(refSheet.cells).indexOf(x[1]) - Object.keys(refSheet.cells).indexOf(y[1]));
  const nm = (t) => { const s = String(t || ''); const i = s.indexOf(':'); return i > 0 && i < 60 ? s.slice(0, i) : s; };
  const how = (t) => { const s = String(t || ''); const i = s.indexOf(':'); return i > 0 && i < 60 ? s.slice(i + 1).trim() : ''; };
  if (k === 1) {
    if (fx[0].cell !== ansCell.ref) out.push(`<p>Your answer cell ${ansCell.ref} builds on ${fx[0].cell}. The mistake is in ${fx[0].cell}.</p>`);
  } else out.push(`<p>There are <b>${k} mistakes</b> on the way to your answer in ${ansCell.ref}. The biggest one comes first. The answer only comes out right when all of them are fixed.</p>`);
  fx.forEach((f, i) => {
    const step = f.name ? `${esc(nm(f.name))}${how(f.name) ? `: ${esc(how(f.name))}` : ''}` : '';
    out.push(stepCard(k === 1 ? 'Where it goes wrong:' : `Mistake ${i + 1} of ${k}:`, f.cell, [f.text], step, { ...(f.extraRaw || {}), [f.cell]: f.newRaw }));
  });
  out.push(pathHtml(fx.map((f) => f.cell)));
  out.push(`<p class="xp-check">✓ I tried ${k === 1 ? 'this change' : `these ${k} changes`} on your own sheet. With ${k === 1 ? 'it' : 'all of them'}, ${ansCell.ref} gives the right answer.</p>`);
  return `<div class="xp" data-dx="step${k}:${fx.map((f) => f.kind).join('+')}"><h4>Let's find the mistake in "${esc(a.label)}"</h4>${out.join('')}<p class="muted small">This check compares the cells of your spreadsheet with a model solution. It cannot see work done outside the sheet.</p></div>`;
}

// Cell names in an explanation become links: a click selects that cell in the sheet, scrolls to it and makes it
// flash, so the student finds it at once. Works on the finished HTML, so every kind of explanation gets it.
export function linkCells(box, view) {
  if (!box || !view || !view.inputs) return;
  const ok = (r) => !!view.inputs[r];
  const RE = /\$?\b([A-Z])\$?(\d{1,3})\b/g;
  const go = (ref) => {
    const inp = view.inputs[ref]; if (!inp) return;
    try { view.clearRange?.(); } catch (_) {}
    inp.focus({ preventScroll: true });
    inp.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
    const td = inp.parentElement; td.classList.remove('xp-flash'); void td.offsetWidth; td.classList.add('xp-flash');
    setTimeout(() => td.classList.remove('xp-flash'), 1800);
  };
  const link = (ref, text) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'xp-cell'; b.dataset.cell = ref; b.textContent = text; b.title = `Show cell ${ref} in the sheet`; return b; };
  const walk = (root) => {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest('.xp-cell, button, a, summary') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    const list = []; while (tw.nextNode()) list.push(tw.currentNode);
    list.forEach((tn) => {
      const s = tn.nodeValue; RE.lastIndex = 0; if (!RE.test(s)) return; RE.lastIndex = 0;
      const frag = document.createDocumentFragment(); let at = 0, m, hit = false;
      while ((m = RE.exec(s))) { const ref = m[1] + m[2]; if (!ok(ref)) continue; hit = true; frag.append(s.slice(at, m.index), link(ref, m[0])); at = m.index + m[0].length; }
      if (!hit) return; frag.append(s.slice(at)); tn.replaceWith(frag);
    });
  };
  walk(box);
  box.addEventListener('click', (e) => { const b = e.target.closest('.xp-cell'); if (b && box.contains(b)) { e.preventDefault(); go(b.dataset.cell); } });
}
