import { rng, newSeed, parseAnswer, close, candidates, fmtAnswer, esc } from './core.js';
import { SheetModel, SheetView } from './sheet.js';
import { downloadLectureWorkbook } from './export.js';
import L1 from './lectures/l1.js';
import L2 from './lectures/l2.js';

const LECTURES = [
  L1, L2,
  { id: 'l3', n: 3, title: 'Bonds, interest rates and equity valuation', chapters: 'Ch 6–7 · Lists 3a, 3b' },
  { id: 'l4', n: 4, title: 'Capital budgeting: NPV, IRR and other rules', chapters: 'Ch 8 · List 4' },
  { id: 'l5', n: 5, title: 'Risk, return, diversification and the SML', chapters: 'Ch 11–12 · Lists 5a, 5b' },
  { id: 'l6', n: 6, title: 'Cost of capital and WACC', chapters: 'Ch 13 · List 6' },
  { id: 'l7', n: 7, title: 'Leverage and Modigliani–Miller', chapters: 'Ch 15 · List 7' },
  { id: 'l8', n: 8, title: 'Hedging with derivatives', chapters: 'Ch 20 · List 9a' },
  { id: 'l9', n: 9, title: 'Options: put–call parity, binomial, Black–Scholes', chapters: 'Ch 21 · List 9b' },
];
const TEST_SIZES = [3, 5, 10];

// ---------- storage ----------
const PKEY = 'rfl-progress-v1', SKEY = 'rfl-state-v1', TKEY = 'rfl-tests-v1';
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (_) { return {}; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
let progress = load(PKEY);
let state = load(SKEY);
let tests = load(TKEY); // { [lectureId]: { current, best: {3: pct, 5: pct, 10: pct}, history } }
const key = (l, e) => `${l.id}/${e.id}`;

function lectureStats(l) {
  if (!l.exercises) return null;
  const done = l.exercises.filter((e) => progress[key(l, e)]?.solved).length;
  return { done, total: l.exercises.length };
}

const app = document.getElementById('app');
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content; };
const setTitle = (t) => { document.title = t ? `${t} · RUC Finance Lab` : 'RUC Finance Lab'; };
const pad = (n) => String(n).padStart(2, '0');

// ---------- grading ----------
function gradeOne(a, parsed) {
  if (!parsed || parsed.error) return { ok: false, empty: true, msg: parsed?.error || 'Enter a number (or a cell reference like C5).' };
  const cands = candidates(parsed, a.kind);
  if (cands.some((c) => close(c, a.value, a.kind))) return { ok: true, msg: `Correct: ${fmtAnswer(a.value, a.kind)}` };
  const mistake = (a.mistakes || []).find((m) => isFinite(m.value) && !close(m.value, a.value, a.kind) && cands.some((c) => close(c, m.value, a.kind)));
  if (mistake) return { ok: false, msg: mistake.msg };
  if (cands.some((c) => close(-c, a.value, a.kind))) return { ok: false, msg: 'Right size, wrong sign. Excel returns PV, FV and PMT as negative numbers when the other amount is positive (money in vs money out). Flip the sign.' };
  if (cands.some((c) => Math.abs(c - a.value) <= 0.02 * Math.abs(a.value))) return { ok: false, near: true, msg: 'Very close, but not within rounding. Did you round an intermediate result (for example a rate)? Use the full value through cell references.' };
  return { ok: false, msg: 'Not correct. Check which formula applies, then compare your steps with the solution.' };
}

// ---------- hints ----------
// Hint data format (written in the lecture files):
//   answer.hints = [h1, h2, h3]   hints for that answer (HTML strings), from gentle to almost-the-solution:
//                                 h1 where to start / which formula, h2 how to set it up with this exercise's
//                                 numbers, h3 the last step (e.g. the Excel formula) without the final result.
//   ex.hints = [h1, h2, h3]       optional fallback for the whole exercise, used for answers without their own.
// The app shows the hints of the first answer that is not yet correct, so hints follow the student's progress.
// If neither is given, hints are derived from the solution steps (answer.step = index of its step, optional).
function hintsFor(ex, ai) {
  const a = ex.answers[ai];
  if (Array.isArray(a.hints) && a.hints.length) return a.hints.slice(0, 3);
  if (Array.isArray(ex.hints) && ex.hints.length) return ex.hints.slice(0, 3);
  const n = ex.steps.length;
  const si = Number.isInteger(a.step) ? a.step : Math.min(n - 1, ex.answers.length === 1 ? n - 1 : Math.round((ai * (n - 1)) / Math.max(1, ex.answers.length - 1)));
  const step = ex.steps[si];
  const parts = step.t.split(' = ');
  const earlier = ex.steps.slice(0, si).map((x) => x.t.split(' = ')[0]).filter((x) => x.length < 60);
  const h1 = `Work towards <b>${esc(a.label)}</b>.${earlier.length ? ` You will first need: ${earlier.join('; ')}.` : ''} Press <b>Formulas</b> to find the one that fits.`;
  const h2 = parts.length > 1 ? `Use this relationship: ${parts.slice(0, 2).join(' = ')}` : step.t;
  const h3 = step.x ? `In the spreadsheet you can type something like <code>${esc(step.x)}</code>` : `Put in the numbers: ${step.t}`;
  return [h1, h2, h3];
}

// ---------- shared question block (problem + answers + sheet + solution) ----------
function questionHTML(ex, inputs, { checkLabel = 'Check', extraButtons = '' } = {}) {
  return `
    <div class="exgrid">
      <div class="left">
        <div class="panel problem">${ex.text}</div>
        <div class="panel hints" id="hints"></div>
        <div class="panel answers">
          <h3>Your answers</h3>
          ${ex.answers.map((a, i) => `
            <div class="arow" data-i="${i}">
              <label for="ans${i}">${esc(a.label)}</label>
              <div class="ainput">
                <input id="ans${i}" inputmode="decimal" autocomplete="off" placeholder="${a.kind === 'pct' ? 'e.g. 7.12%' : 'number or cell, e.g. C5'}" value="${esc(inputs?.[i] ?? '')}">
                <button class="btn small ghost cellbtn" data-i="${i}" title="Use the selected spreadsheet cell">← cell</button>
              </div>
              <div class="fb" id="fb${i}"></div>
            </div>`).join('')}
          <div class="checkrow">
            <button class="btn primary" id="checkBtn">${checkLabel}</button>
            ${extraButtons}
          </div>
          <div class="summary" id="summary"></div>
        </div>
        <div class="panel solution hidden" id="solution">
          <h3>Step-by-step solution</h3>
          <ol>${ex.steps.map((s) => `<li><div>${s.t}</div>${s.x ? `<code class="xl">${esc(s.x)}</code>` : ''}${s.v ? `<div class="sv">= <b>${s.v}</b></div>` : ''}</li>`).join('')}</ol>
          <div class="final">${ex.answers.map((a) => `<div>${esc(a.label)}: <b>${fmtAnswer(a.value, a.kind)}</b></div>`).join('')}</div>
        </div>
      </div>
      <div class="panel right">
        <div class="sheethead">
          <h3>Spreadsheet</h3>
          <div>
            <button class="btn small ghost" id="loadBtn" title="Put the given numbers in columns A and B">Reload data</button>
            <button class="btn small ghost" id="clearBtn">Clear</button>
          </div>
        </div>
        <div id="sheet"></div>
        <p class="muted small">Start a formula with <code>=</code>. Type a few letters for function suggestions (Tab or Enter to pick). While typing a formula, click another cell to insert its reference.</p>
      </div>
    </div>`;
}

// Wires the sheet and the answer inputs. Returns helpers to grade.
function wireQuestion(ex, st, persist) {
  const dataRaw = () => {
    const raw = {};
    // each row is [label, v1, v2, ...] and fills columns A, B, C, ...
    ex.data.forEach((row, i) => {
      row.forEach((v, c) => { if (v !== '' && v !== null && v !== undefined) raw['ABCDEFGH'[c] + (i + 1)] = String(v); });
    });
    return raw;
  };
  if (!st.sheet) { st.sheet = dataRaw(); persist(); }
  const model = new SheetModel(st.sheet);
  const view = new SheetView(document.getElementById('sheet'), model, (raw) => { st.sheet = { ...raw }; persist(); });
  document.getElementById('loadBtn').onclick = () => { const m = { ...model.raw, ...dataRaw() }; view.setAll(m); st.sheet = m; persist(); };
  document.getElementById('clearBtn').onclick = () => { view.setAll({}); st.sheet = {}; persist(); };

  const inputs = ex.answers.map((_, i) => document.getElementById('ans' + i));
  inputs.forEach((inp, i) => inp.addEventListener('input', () => { st.inputs = st.inputs || {}; st.inputs[i] = inp.value; persist(); }));
  app.querySelectorAll('.cellbtn').forEach((b) => {
    b.addEventListener('mousedown', (ev) => ev.preventDefault());
    b.onclick = () => { const i = +b.dataset.i; inputs[i].value = view.sel; st.inputs = st.inputs || {}; st.inputs[i] = view.sel; persist(); };
  });

  const resolve = (txt) => {
    const t = txt.trim();
    const m = t.match(/^=?\$?([A-Ha-h])\$?(\d{1,2})$/);
    if (m) {
      const v = view.valueOf(m[1] + m[2]);
      if (typeof v === 'number') return { v, pct: false };
      return { error: `Cell ${m[1].toUpperCase()}${m[2]} does not contain a number.` };
    }
    return parseAnswer(t);
  };

  const grade = () => ex.answers.map((a, i) => {
    const r = gradeOne(a, resolve(inputs[i].value));
    const fb = document.getElementById('fb' + i), row = fb.parentElement;
    row.classList.remove('ok', 'bad', 'near');
    row.classList.add(r.ok ? 'ok' : 'bad');
    if (r.near) row.classList.add('near');
    fb.innerHTML = r.msg;
    return r;
  });
  // ---- hints: three per answer, opened one at a time, aimed at the first answer that is not yet correct ----
  const hintsEl = document.getElementById('hints');
  st.hintsOpen = st.hintsOpen || {};
  const firstOpen = () => {
    const i = ex.answers.findIndex((a, j) => !gradeOne(a, resolve(inputs[j].value)).ok);
    return i;
  };
  const renderHints = () => {
    const ai = firstOpen();
    if (ai < 0) { hintsEl.innerHTML = '<h3>Hints</h3><p class="muted small">All your answers are correct, so there is nothing left to hint at.</p>'; return; }
    const list = hintsFor(ex, ai);
    // exercise-wide hints keep one shared counter; per-answer hints count per answer
    const hk = Array.isArray(ex.answers[ai].hints) || !Array.isArray(ex.hints) ? ai : 'ex';
    const open = Math.min(st.hintsOpen[hk] || 0, list.length);
    const doneBefore = ai > 0 ? `You have ${ai === 1 ? 'the first part' : `the first ${ai} parts`} right. ` : '';
    hintsEl.innerHTML = `<h3>Hints</h3>
      <p class="muted small">${doneBefore}${ex.answers.length > 1 ? (hk === 'ex' ? `Next to solve: <b>${esc(ex.answers[ai].label)}</b>.` : `These hints are for <b>${esc(ex.answers[ai].label)}</b>.`) : 'Open a hint only when you are stuck.'}</p>
      ${list.map((t, i) => i < open
        ? `<div class="hint open"><span class="hn">${i + 1}</span><div>${t}</div></div>`
        : `<button class="hint closed" data-i="${i}" ${i === open ? '' : 'disabled'}><span class="hn">${i + 1}</span><span>${i === open ? `Show hint ${i + 1}` : `Hint ${i + 1}`}</span><span class="hk">${['Where to start', 'How to set it up', 'The last step'][i] || ''}</span></button>`).join('')}`;
    const b = hintsEl.querySelector('.hint.closed:not([disabled])');
    if (b) b.onclick = () => { st.hintsOpen[hk] = open + 1; persist(); renderHints(); };
  };
  renderHints();
  let hintTimer;
  const hintsSoon = () => { clearTimeout(hintTimer); hintTimer = setTimeout(renderHints, 400); };
  inputs.forEach((inp) => inp.addEventListener('input', hintsSoon));
  const hintsUsed = () => Object.values(st.hintsOpen).reduce((a, b) => a + b, 0);
  const grade0 = grade;
  const gradeAndHints = () => { const r = grade0(); renderHints(); return r; };
  return { grade: gradeAndHints, inputs, view, hintsUsed };
}

// ---------- home ----------
function renderHome() {
  setTitle('');
  const totalDone = LECTURES.reduce((a, l) => a + (lectureStats(l)?.done || 0), 0);
  const total = LECTURES.reduce((a, l) => a + (lectureStats(l)?.total || 0), 0);
  app.innerHTML = '';
  app.appendChild(h(`
    <section class="hero">
      <p class="eyebrow">Finance · Subject module 4/5</p>
      <h1>Learn finance by doing the maths.</h1>
      <p class="lead">Practise every calculation from the course, lecture by lecture. Each exercise gets new numbers every time. Work it out in the built-in spreadsheet, check your answer, and see exactly where it went wrong.</p>
      <p class="muted small">Progress is saved in this browser only.${total ? ` ${totalDone} of ${total} exercise types solved.` : ''}</p>
    </section>
    <section class="cards">
      ${LECTURES.map((l) => {
        const st = lectureStats(l);
        const ready = !!l.exercises;
        const best = tests[l.id]?.best;
        const bestTxt = best && Object.keys(best).length ? `best test ${Math.max(...Object.values(best))}%` : '';
        return `<a class="card ${ready ? '' : 'soon'}" ${ready ? `href="#/l/${l.n}"` : ''}>
          <div class="cardnum">${pad(l.n)}</div>
          <div class="cardtitle">${esc(l.title)}</div>
          <div class="cardmeta">${esc(l.chapters)}</div>
          ${ready ? `<div class="bar"><span style="width:${(100 * st.done) / st.total}%"></span></div><div class="cardmeta">${st.done} / ${st.total} solved${bestTxt ? ' · ' + bestTxt : ''}</div>` : '<div class="badge">Coming soon</div>'}
        </a>`;
      }).join('')}
    </section>
    <section class="panel howto">
      <h2>How it works</h2>
      <ol>
        <li>Pick a lecture and read the short formula recap.</li>
        <li>Practise one exercise type at a time, or take a random <b>test</b> of 3, 5 or 10 questions for a score.</li>
        <li>The given numbers are already in the spreadsheet (labels in column A, values in column B). Use formulas like <code>=B1*(1+B2)^B3</code> or <code>PV</code>, <code>FV</code>, <code>PMT</code>, <code>RATE</code>, <code>NPER</code>, <code>NPV</code>, <code>IRR</code>.</li>
        <li>Type an answer (a number, or a cell like <code>C4</code>). Percentages can be typed as 7.12, 7.12% or 0.0712.</li>
      </ol>
    </section>
  `));
}

// ---------- lecture page ----------
function renderLecture(l) {
  setTitle(`Lecture ${l.n}`);
  const st = lectureStats(l);
  const t = tests[l.id] || {};
  const cur = t.current && !t.current.finished ? t.current : null;
  app.innerHTML = '';
  app.appendChild(h(`
    <nav class="crumbs"><a href="#/">Home</a> <span>/</span> Lecture ${l.n}</nav>
    <p class="eyebrow">Lecture ${pad(l.n)} · ${esc(l.chapters)}</p>
    <h1>${esc(l.title)}</h1>

    <section class="panel testbox">
      <div class="testintro">
        <h2>Test yourself</h2>
        <p class="muted">Random questions from the whole lecture, with new numbers every time. One try per question, and a score at the end.</p>
        ${t.best && Object.keys(t.best).length ? `<p class="small">Best: ${TEST_SIZES.filter((n) => t.best[n] != null).map((n) => `${n} questions <b>${t.best[n]}%</b>`).join(' · ')}</p>` : ''}
      </div>
      <div class="testbtns">
        ${TEST_SIZES.map((n) => `<button class="testbtn" data-n="${n}"><span class="big">${n}</span><span class="lbl">${n === 3 ? 'Quick' : n === 5 ? 'Standard' : 'Long'}</span></button>`).join('')}
      </div>
      ${cur ? `<a class="btn ghost resume" href="#/l/${l.n}/test">Resume your test (question ${cur.i + 1} of ${cur.items.length})</a>` : ''}
    </section>

    <details class="panel recap"><summary>Formula recap</summary><div class="recapbody">${l.recap}</div></details>

    <h2>Practise by exercise type</h2>
    <div class="exlist">
      ${l.exercises.map((e, i) => {
        const pr = progress[key(l, e)] || {};
        return `<a class="exrow ${pr.solved ? 'solved' : ''}" href="#/l/${l.n}/${e.id}">
          <span class="exnum">${pr.solved ? '✓' : i + 1}</span>
          <span class="extitle">${esc(e.title)}<span class="exch">${esc(e.ch)}</span></span>
          <span class="exstat">${pr.solved ? `solved ${pr.correct}×` : pr.tries ? `${pr.tries} tries` : ''}</span>
        </a>`;
      }).join('')}
    </div>
    <p class="muted small">${st.done} of ${st.total} exercise types solved.</p>

    <section class="panel dlbox">
      <div>
        <h2>Save your work</h2>
        <p class="muted">Download an Excel file with a summary of this lecture: every exercise you worked on with your own spreadsheet and formulas, your answers, the correct answers and solutions, your test scores, and the formula recap.</p>
      </div>
      <button class="btn dlbtn">↓ Download Excel file</button>
    </section>
  `));
  app.querySelectorAll('.testbtn').forEach((b) => b.onclick = () => startTest(l, +b.dataset.n));
  wireDownload(l);
}

// ---------- Excel download of the student's work ----------
function wireDownload(l) {
  app.querySelectorAll('.dlbtn').forEach((b) => b.onclick = () => {
    try { downloadLectureWorkbook(l, { progress, state, tests }); }
    catch (err) { console.error(err); window.alert('Sorry, the Excel file could not be created.'); }
  });
}

// ---------- tests ----------
function startTest(l, size) {
  const ids = l.exercises.map((e) => e.id);
  const types = [];
  while (types.length < size) types.push(...rng(newSeed()).shuffle(ids));
  const items = types.slice(0, size).map((id) => ({ id, seed: newSeed(), inputs: {}, sheet: null, result: null }));
  tests[l.id] = tests[l.id] || {};
  tests[l.id].current = { size, items, i: 0, started: Date.now(), finished: false };
  save(TKEY, tests);
  if (location.hash === `#/l/${l.n}/test`) { route(); window.scrollTo(0, 0); } else location.hash = `#/l/${l.n}/test`;
}

const dotsHTML = (t) => `<div class="steps">${t.items.map((it, j) => `<span class="dot ${j === t.i ? 'cur' : ''} ${it.result ? (it.result.score === 1 ? 'good' : it.result.score > 0 ? 'part' : 'miss') : ''}"></span>`).join('')}</div>`;

function renderTest(l) {
  const t = tests[l.id]?.current;
  if (!t) { location.hash = `#/l/${l.n}`; return; }
  if (t.finished) return renderTestResult(l, t);
  const item = t.items[t.i];
  const e = l.exercises.find((x) => x.id === item.id);
  const ex = e.gen(rng(item.seed));
  const persist = () => save(TKEY, tests);
  setTitle(`Lecture ${l.n} test`);

  app.innerHTML = '';
  app.appendChild(h(`
    <nav class="crumbs"><a href="#/">Home</a> <span>/</span> <a href="#/l/${l.n}">Lecture ${l.n}</a> <span>/</span> Test</nav>
    <div class="exhead">
      <div><p class="eyebrow">Test · question ${t.i + 1} of ${t.items.length}</p><h1>${esc(e.title)}</h1></div>
      <div class="exbtns"><button class="btn ghost" id="recapBtn">Formulas</button><button class="btn ghost" id="quitBtn">End test</button></div>
    </div>
    ${dotsHTML(t)}
    ${questionHTML(ex, item.inputs, {
      checkLabel: 'Submit answer',
      extraButtons: `<button class="btn" id="nextBtn" disabled>${t.i + 1 < t.items.length ? 'Next question →' : 'See my score →'}</button>`,
    })}
    <dialog id="recapDlg"><div class="dlghead"><b>Lecture ${l.n} formulas</b><button class="btn small ghost" id="closeDlg">Close</button></div><div class="recapbody">${l.recap}</div></dialog>
  `));

  const q = wireQuestion(ex, item, persist);
  const checkBtn = document.getElementById('checkBtn');
  const nextBtn = document.getElementById('nextBtn');
  const lock = () => {
    q.inputs.forEach((i) => (i.disabled = true));
    app.querySelectorAll('.cellbtn').forEach((b) => (b.disabled = true));
    checkBtn.disabled = true; nextBtn.disabled = false;
    document.getElementById('solution').classList.remove('hidden');
    const s = item.result;
    const sum = document.getElementById('summary');
    sum.className = 'summary ' + (s.score === 1 ? 'ok' : 'bad');
    sum.innerHTML = s.score === 1 ? '<b>Correct.</b> The worked solution is below.' : `${s.right} of ${s.total} correct. Read the solution below, then go on.`;
    app.querySelector('.steps').outerHTML = dotsHTML(t);
  };
  const submit = () => {
    if (item.result) return;
    const res = q.grade();
    if (res.every((r) => r.empty) && !window.confirm('You have not entered any answers. Submit anyway?')) return;
    const right = res.filter((r) => r.ok).length;
    item.result = { right, total: res.length, score: right / res.length, hints: q.hintsUsed() };
    persist(); lock();
  };
  checkBtn.onclick = submit;
  q.inputs.forEach((inp) => inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') submit(); }));
  if (item.result) { q.grade(); lock(); }
  nextBtn.onclick = () => {
    if (t.i + 1 < t.items.length) t.i++;
    else finishTest(l, t);
    persist(); route(); window.scrollTo(0, 0);
  };
  document.getElementById('quitBtn').onclick = () => {
    if (!window.confirm('End the test now? Unanswered questions count as 0.')) return;
    finishTest(l, t); persist(); route(); window.scrollTo(0, 0);
  };
  const dlg = document.getElementById('recapDlg');
  document.getElementById('recapBtn').onclick = () => dlg.showModal();
  document.getElementById('closeDlg').onclick = () => dlg.close();
}

function finishTest(l, t) {
  t.finished = true;
  t.points = t.items.reduce((a, it) => a + (it.result ? it.result.score : 0), 0);
  t.pct = Math.round((100 * t.points) / t.items.length);
  const rec = tests[l.id];
  rec.best = rec.best || {};
  rec.best[t.size] = Math.max(rec.best[t.size] ?? 0, t.pct);
  rec.history = (rec.history || []).concat([{ size: t.size, pct: t.pct, at: Date.now() }]).slice(-20);
  t.items.forEach((it) => {
    if (it.result && it.result.score === 1) {
      const k = `${l.id}/${it.id}`;
      const p = progress[k] = progress[k] || { tries: 0, correct: 0, solved: false };
      p.tries++; p.correct++; p.solved = true;
    }
  });
  save(PKEY, progress);
}

function renderTestResult(l, t) {
  setTitle(`Lecture ${l.n} test result`);
  const full = t.items.filter((it) => it.result?.score === 1).length;
  const msg = t.pct >= 90 ? 'Excellent. You are ready for this lecture.' : t.pct >= 70 ? 'Good work. Practise the ones you missed.' : t.pct >= 40 ? 'Getting there. Go through the solutions and practise the weak types.' : 'Start with the formula recap and practise the types one by one.';
  app.innerHTML = '';
  app.appendChild(h(`
    <nav class="crumbs"><a href="#/">Home</a> <span>/</span> <a href="#/l/${l.n}">Lecture ${l.n}</a> <span>/</span> Test result</nav>
    <section class="panel result">
      <p class="eyebrow">Lecture ${pad(l.n)} · ${t.size}-question test</p>
      <div class="score"><span class="pct">${t.pct}%</span><span class="muted">${+t.points.toFixed(2)} of ${t.items.length} points · ${full} fully correct</span></div>
      <p>${msg}</p>
      <div class="checkrow">
        ${TEST_SIZES.map((n) => `<button class="btn ${n === t.size ? '' : 'ghost'} again" data-n="${n}">New ${n}-question test</button>`).join('')}
        <a class="btn ghost" href="#/l/${l.n}">Back to lecture</a>
        <button class="btn ghost dlbtn">↓ Download Excel file</button>
      </div>
    </section>
    <h2>Question by question</h2>
    <div class="exlist">
      ${t.items.map((it, j) => {
        const e = l.exercises.find((x) => x.id === it.id);
        const r = it.result;
        const cls = !r ? 'miss' : r.score === 1 ? 'good' : r.score > 0 ? 'part' : 'miss';
        return `<a class="exrow resrow ${cls}" href="#/l/${l.n}/${e.id}">
          <span class="exnum">${j + 1}</span>
          <span class="extitle">${esc(e.title)}<span class="exch">${esc(e.ch)}</span></span>
          <span class="exstat">${r ? `${r.right} / ${r.total}${r.hints ? ` · ${r.hints} hint${r.hints > 1 ? 's' : ''}` : ''}` : 'not answered'} · practise →</span>
        </a>`;
      }).join('')}
    </div>
  `));
  app.querySelectorAll('.again').forEach((b) => b.onclick = () => startTest(l, +b.dataset.n));
  wireDownload(l);
}

// ---------- single exercise practice ----------
function renderExercise(l, e) {
  setTitle(e.title);
  const k = key(l, e);
  let st = state[k];
  if (!st) { st = state[k] = { seed: newSeed() }; save(SKEY, state); }
  const ex = e.gen(rng(st.seed));
  const idx = l.exercises.indexOf(e);
  const nextEx = l.exercises[idx + 1];
  const persist = () => save(SKEY, state);

  app.innerHTML = '';
  app.appendChild(h(`
    <nav class="crumbs"><a href="#/">Home</a> <span>/</span> <a href="#/l/${l.n}">Lecture ${l.n}</a> <span>/</span> ${esc(e.title)}</nav>
    <div class="exhead">
      <div><p class="eyebrow">${esc(e.ch)} · exercise ${idx + 1} of ${l.exercises.length}</p><h1>${esc(e.title)}</h1></div>
      <div class="exbtns">
        <button class="btn ghost" id="recapBtn">Formulas</button>
        <button class="btn" id="newBtn">New numbers</button>
      </div>
    </div>
    ${questionHTML(ex, st.inputs, {
      extraButtons: `<button class="btn ghost" id="solBtn">Show solution</button>${nextEx ? `<a class="btn ghost" href="#/l/${l.n}/${nextEx.id}">Next exercise →</a>` : `<a class="btn ghost" href="#/l/${l.n}">Back to lecture</a>`}`,
    })}
    <dialog id="recapDlg"><div class="dlghead"><b>Lecture ${l.n} formulas</b><button class="btn small ghost" id="closeDlg">Close</button></div><div class="recapbody">${l.recap}</div></dialog>
  `));

  const q = wireQuestion(ex, st, persist);
  const check = () => {
    const res = q.grade();
    const allOk = res.every((r) => r.ok);
    const p = progress[k] = progress[k] || { tries: 0, correct: 0, solved: false };
    p.tries++;
    const summary = document.getElementById('summary');
    if (allOk) {
      if (!st.counted) { p.correct++; st.counted = true; persist(); }
      p.solved = true;
      summary.innerHTML = `<b>All correct.</b> Press <b>New numbers</b> to try another version${nextEx ? ', or go to the next exercise' : ''}.`;
      summary.className = 'summary ok';
      document.getElementById('solution').classList.remove('hidden');
    } else {
      summary.innerHTML = `${res.filter((r) => r.ok).length} of ${res.length} correct. Fix the red ones, or press <b>Show solution</b>.`;
      summary.className = 'summary bad';
    }
    save(PKEY, progress);
  };
  document.getElementById('checkBtn').onclick = check;
  q.inputs.forEach((inp) => inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') check(); }));
  document.getElementById('solBtn').onclick = () => {
    const sol = document.getElementById('solution');
    sol.classList.remove('hidden'); sol.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  document.getElementById('newBtn').onclick = () => { state[k] = { seed: newSeed() }; persist(); renderExercise(l, e); window.scrollTo(0, 0); };
  const dlg = document.getElementById('recapDlg');
  document.getElementById('recapBtn').onclick = () => dlg.showModal();
  document.getElementById('closeDlg').onclick = () => dlg.close();
}

// ---------- router ----------
function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'l') {
    const l = LECTURES.find((x) => String(x.n) === parts[1] && x.exercises);
    if (l) {
      if (parts[2] === 'test') return renderTest(l);
      const e = parts[2] && l.exercises.find((x) => x.id === parts[2]);
      if (e) return renderExercise(l, e);
      return renderLecture(l);
    }
  }
  renderHome();
}
window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
route();
