import { rng, newSeed, parseAnswer, close, candidates, fmtAnswer, esc } from './core.js';
import { SheetModel, SheetView, parseLiteral } from './sheet.js';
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

// ---------- storage ----------
const PKEY = 'rfl-progress-v1', SKEY = 'rfl-state-v1';
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (_) { return {}; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
let progress = load(PKEY);
let state = load(SKEY);
const key = (l, e) => `${l.id}/${e.id}`;

function lectureStats(l) {
  if (!l.exercises) return null;
  const done = l.exercises.filter((e) => progress[key(l, e)]?.solved).length;
  return { done, total: l.exercises.length };
}

// ---------- rendering helpers ----------
const app = document.getElementById('app');
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content; };

function setTitle(t) { document.title = t ? `${t} · RUC Finance Lab` : 'RUC Finance Lab'; }

// ---------- home ----------
function renderHome() {
  setTitle('');
  const totalDone = LECTURES.reduce((a, l) => a + (lectureStats(l)?.done || 0), 0);
  const total = LECTURES.reduce((a, l) => a + (lectureStats(l)?.total || 0), 0);
  app.innerHTML = '';
  app.appendChild(h(`
    <section class="hero">
      <h1>RUC Finance Lab</h1>
      <p>Practise the calculations from the RUC Finance course, lecture by lecture. Every exercise gets new numbers each time, you work it out in the built-in spreadsheet, and the app checks your answer, tells you what went wrong and shows the full solution.</p>
      <p class="muted">Your progress is saved in this browser only. ${total ? `You have solved ${totalDone} of ${total} exercise types so far.` : ''}</p>
    </section>
    <section class="cards">
      ${LECTURES.map((l) => {
        const st = lectureStats(l);
        const ready = !!l.exercises;
        return `<a class="card ${ready ? '' : 'soon'}" ${ready ? `href="#/l/${l.n}"` : ''}>
          <div class="cardnum">Lecture ${l.n}</div>
          <div class="cardtitle">${esc(l.title)}</div>
          <div class="cardmeta">${esc(l.chapters)}</div>
          ${ready ? `<div class="bar"><span style="width:${(100 * st.done) / st.total}%"></span></div><div class="cardmeta">${st.done} / ${st.total} solved</div>` : '<div class="badge">Coming soon</div>'}
        </a>`;
      }).join('')}
      <a class="card soon"><div class="cardnum">Mock exam</div><div class="cardtitle">Timed exam in the style of the 2024 and 2025 papers</div><div class="badge">Coming soon</div></a>
    </section>
    <section class="howto">
      <h2>How it works</h2>
      <ol>
        <li>Pick a lecture and read the short formula recap.</li>
        <li>Open an exercise. The given numbers are already placed in the spreadsheet (column A labels, column B values).</li>
        <li>Calculate in the spreadsheet with formulas like <code>=B1*(1+B2)^B3</code> or Excel functions <code>PV</code>, <code>FV</code>, <code>PMT</code>, <code>RATE</code>, <code>NPER</code>, <code>NPV</code>, <code>IRR</code>, <code>EXP</code>, <code>LN</code>.</li>
        <li>Type your answers (a number, or a cell like <code>C4</code>) and press <b>Check</b>. Percentages can be typed as 7.12, 7.12% or 0.0712.</li>
        <li>Press <b>New numbers</b> to practise the same type again.</li>
      </ol>
    </section>
  `));
}

// ---------- lecture page ----------
function renderLecture(l) {
  setTitle(`Lecture ${l.n}`);
  const st = lectureStats(l);
  app.innerHTML = '';
  app.appendChild(h(`
    <nav class="crumbs"><a href="#/">Home</a> › Lecture ${l.n}</nav>
    <h1>Lecture ${l.n}: ${esc(l.title)}</h1>
    <p class="muted">${esc(l.chapters)} · ${st.done} of ${st.total} exercise types solved</p>
    <details class="recap" open><summary>Formula recap</summary><div class="recapbody">${l.recap}</div></details>
    <h2>Exercises</h2>
    <div class="exlist">
      ${l.exercises.map((e, i) => {
        const pr = progress[key(l, e)] || {};
        return `<a class="exrow ${pr.solved ? 'solved' : ''}" href="#/l/${l.n}/${e.id}">
          <span class="exnum">${i + 1}</span>
          <span class="extitle">${esc(e.title)}<span class="exch">${esc(e.ch)}</span></span>
          <span class="exstat">${pr.solved ? `✓ solved ${pr.correct}×` : pr.tries ? `${pr.tries} tries` : ''}</span>
        </a>`;
      }).join('')}
    </div>
  `));
}

// ---------- exercise page ----------
function renderExercise(l, e) {
  setTitle(e.title);
  const k = key(l, e);
  let st = state[k];
  if (!st) { st = state[k] = { seed: newSeed() }; save(SKEY, state); }
  const ex = e.gen(rng(st.seed));
  const idx = l.exercises.indexOf(e);
  const nextEx = l.exercises[idx + 1];
  const pr = progress[k] || {};

  app.innerHTML = '';
  app.appendChild(h(`
    <nav class="crumbs"><a href="#/">Home</a> › <a href="#/l/${l.n}">Lecture ${l.n}</a> › ${esc(e.title)}</nav>
    <div class="exhead">
      <h1>${esc(e.title)}</h1>
      <div class="exbtns">
        <button class="btn ghost" id="recapBtn">Formulas</button>
        <button class="btn" id="newBtn">New numbers</button>
      </div>
    </div>
    <div class="exgrid">
      <div class="left">
        <div class="problem">${ex.text}</div>
        <div class="answers" id="answers">
          <h3>Your answers</h3>
          ${ex.answers.map((a, i) => `
            <div class="arow" data-i="${i}">
              <label for="ans${i}">${esc(a.label)}</label>
              <div class="ainput">
                <input id="ans${i}" inputmode="decimal" autocomplete="off" placeholder="${a.kind === 'pct' ? 'e.g. 7.12%' : 'number or cell, e.g. C5'}" value="${esc(st.inputs?.[i] ?? '')}">
                <button class="btn small ghost cellbtn" data-i="${i}" title="Use the selected spreadsheet cell">← cell</button>
              </div>
              <div class="fb" id="fb${i}"></div>
            </div>`).join('')}
          <div class="checkrow">
            <button class="btn primary" id="checkBtn">Check</button>
            <button class="btn ghost" id="solBtn">Show solution</button>
            ${nextEx ? `<a class="btn ghost" href="#/l/${l.n}/${nextEx.id}">Next exercise →</a>` : `<a class="btn ghost" href="#/l/${l.n}">Back to lecture</a>`}
          </div>
          <div class="summary" id="summary"></div>
        </div>
        <div class="solution hidden" id="solution">
          <h3>Step-by-step solution</h3>
          <ol>${ex.steps.map((s) => `<li><div>${s.t}</div>${s.x ? `<code class="xl">${esc(s.x)}</code>` : ''}${s.v ? `<div class="sv">= <b>${s.v}</b></div>` : ''}</li>`).join('')}</ol>
          <div class="final">${ex.answers.map((a) => `<div>${esc(a.label)}: <b>${fmtAnswer(a.value, a.kind)}</b></div>`).join('')}</div>
        </div>
      </div>
      <div class="right">
        <div class="sheethead">
          <h3>Spreadsheet</h3>
          <div>
            <button class="btn small ghost" id="loadBtn" title="Put the given numbers in columns A and B">Reload data</button>
            <button class="btn small ghost" id="clearBtn">Clear</button>
          </div>
        </div>
        <div id="sheet"></div>
        <p class="muted small">Start a formula with <code>=</code>. While typing a formula, click another cell to insert its reference. Functions: PV, FV, PMT, RATE, NPER, NPV, IRR, EFFECT, EXP, LN, SQRT, SUM, AVERAGE, MAX, MIN, ROUND, POWER.</p>
      </div>
    </div>
    <dialog id="recapDlg"><div class="dlghead"><b>Lecture ${l.n} formulas</b><button class="btn small ghost" id="closeDlg">Close</button></div><div class="recapbody">${l.recap}</div></dialog>
  `));

  // spreadsheet
  const dataRaw = () => {
    const raw = {};
    ex.data.forEach(([label, v], i) => {
      raw['A' + (i + 1)] = label;
      if (v !== '' && v !== null && v !== undefined) raw['B' + (i + 1)] = String(v);
    });
    return raw;
  };
  if (!st.sheet) { st.sheet = dataRaw(); save(SKEY, state); }
  const model = new SheetModel(st.sheet);
  const view = new SheetView(document.getElementById('sheet'), model, (raw) => { st.sheet = { ...raw }; save(SKEY, state); });

  document.getElementById('loadBtn').onclick = () => {
    const merged = { ...model.raw, ...dataRaw() };
    view.setAll(merged); st.sheet = merged; save(SKEY, state);
  };
  document.getElementById('clearBtn').onclick = () => { view.setAll({}); st.sheet = {}; save(SKEY, state); };

  // answers
  const inputs = ex.answers.map((_, i) => document.getElementById('ans' + i));
  inputs.forEach((inp, i) => inp.addEventListener('input', () => { st.inputs = st.inputs || {}; st.inputs[i] = inp.value; save(SKEY, state); }));
  inputs.forEach((inp) => inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') check(); }));
  app.querySelectorAll('.cellbtn').forEach((b) => b.addEventListener('mousedown', (ev) => ev.preventDefault()));
  app.querySelectorAll('.cellbtn').forEach((b) => b.onclick = () => {
    const i = +b.dataset.i; inputs[i].value = view.sel; st.inputs = st.inputs || {}; st.inputs[i] = view.sel; save(SKEY, state);
  });

  const resolve = (txt) => {
    const t = txt.trim();
    const m = t.match(/^=?\$?([A-Ha-h])\$?(\d{1,2})$/);
    if (m) {
      const v = view.valueOf(m[1] + m[2]);
      if (typeof v === 'number') {
        const raw = model.get((m[1] + m[2]).toUpperCase());
        return { v, pct: false, fromCell: true, rawPct: /%$/.test(raw) };
      }
      return { error: `Cell ${m[1].toUpperCase()}${m[2]} does not contain a number.` };
    }
    return parseAnswer(t);
  };

  function check() {
    let allOk = true;
    const results = ex.answers.map((a, i) => {
      const fb = document.getElementById('fb' + i);
      const row = fb.parentElement;
      row.classList.remove('ok', 'bad', 'near');
      const parsed = resolve(inputs[i].value);
      if (!parsed || parsed.error) {
        allOk = false;
        fb.innerHTML = parsed?.error || 'Enter a number (or a cell reference like C5).';
        row.classList.add('bad');
        return false;
      }
      // a value from a cell is already a decimal; typed percentages may be 7.12 or 0.0712
      const cands = candidates(parsed, a.kind);
      if (cands.some((c) => close(c, a.value, a.kind))) {
        fb.innerHTML = `Correct: ${fmtAnswer(a.value, a.kind)}`;
        row.classList.add('ok');
        return true;
      }
      allOk = false;
      const u = cands[0];
      const mistake = (a.mistakes || []).find((m) => isFinite(m.value) && !close(m.value, a.value, a.kind) && cands.some((c) => close(c, m.value, a.kind)));
      let msg;
      if (mistake) msg = mistake.msg;
      else if (cands.some((c) => close(-c, a.value, a.kind))) msg = 'Right size, wrong sign. Excel returns PV, FV and PMT as negative numbers when the other amount is positive (money in vs money out). Flip the sign.';
      else if (cands.some((c) => Math.abs(c - a.value) <= 0.02 * Math.abs(a.value))) {
        msg = 'Very close, but not within rounding. Did you round an intermediate result (for example a rate)? Use the full value through cell references.';
        row.classList.add('near');
      } else msg = 'Not correct. Check which formula applies, then compare your steps with the solution.';
      fb.innerHTML = msg;
      row.classList.add('bad');
      return false;
    });

    const p = progress[k] = progress[k] || { tries: 0, correct: 0, solved: false };
    p.tries++;
    const summary = document.getElementById('summary');
    if (allOk) {
      if (!st.counted) { p.correct++; st.counted = true; save(SKEY, state); }
      p.solved = true;
      summary.innerHTML = `<b>All correct.</b> Press <b>New numbers</b> to try another version${nextEx ? ', or go to the next exercise' : ''}.`;
      summary.className = 'summary ok';
      document.getElementById('solution').classList.remove('hidden');
    } else {
      const nOk = results.filter(Boolean).length;
      summary.innerHTML = `${nOk} of ${results.length} correct. Fix the red ones, or press <b>Show solution</b>.`;
      summary.className = 'summary bad';
    }
    save(PKEY, progress);
  }
  document.getElementById('checkBtn').onclick = check;
  document.getElementById('solBtn').onclick = () => {
    const sol = document.getElementById('solution');
    sol.classList.remove('hidden'); sol.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  document.getElementById('newBtn').onclick = () => {
    state[k] = { seed: newSeed() }; save(SKEY, state); renderExercise(l, e); window.scrollTo(0, 0);
  };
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
      const e = parts[2] && l.exercises.find((x) => x.id === parts[2]);
      if (e) return renderExercise(l, e);
      return renderLecture(l);
    }
  }
  renderHome();
}
window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
route();

export { LECTURES, parseLiteral };
