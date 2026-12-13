import { rng, newSeed, parseAnswer, close, candidates, fmtAnswer, esc } from './core.js';
import { SheetModel, SheetView } from './sheet.js';
import { downloadLectureWorkbook } from './export.js';
import L1 from './lectures/l1.js';
import L2 from './lectures/l2.js';
import L3 from './lectures/l3.js';
import L4 from './lectures/l4.js';
import L5 from './lectures/l5.js';
import L6 from './lectures/l6.js';
import L7 from './lectures/l7.js';
import L8 from './lectures/l8.js';
import L9 from './lectures/l9.js';
import { renderExam } from './exam.js';
import { explain } from './explain.js';

const LECTURES = [L1, L2, L3, L4, L5, L6, L7, L8, L9];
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

// ---------- daily activity: streak, daily goal, "continue where you left off" ----------
const AKEY = 'rfl-activity-v1';
let activity = load(AKEY); // { days: { 'YYYY-MM-DD': solvedCount }, last: { hash, title, sub }, goal }
activity.days = activity.days || {};
const GOAL = () => activity.goal || 3;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayCount = () => activity.days[dayKey()] || 0;
function streak() {
  const d = new Date();
  if (!activity.days[dayKey(d)]) d.setDate(d.getDate() - 1); // today not done yet: the streak can still be alive from yesterday
  let n = 0;
  while (activity.days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function recordSolve(times = 1) {
  const k = dayKey();
  const before = activity.days[k] || 0;
  activity.days[k] = before + times;
  save(AKEY, activity);
  updateTopbar();
  return before < GOAL() && activity.days[k] >= GOAL(); // true when this solve completed the daily goal
}
function setLast(title, sub, hash = location.hash) { activity.last = { hash, title, sub }; save(AKEY, activity); }

// mastery level of one exercise type, like a skill level: new, tried, practised (solved once), mastered (solved 3 times)
const MASTER_AT = 3;
function mastery(pr) {
  if (!pr || !pr.tries) return { lv: 0, name: 'New' };
  if (!pr.solved) return { lv: 1, name: 'Tried' };
  if ((pr.correct || 0) >= MASTER_AT) return { lv: 3, name: 'Mastered' };
  return { lv: 2, name: 'Practised' };
}
const lectureMastery = (l) => l.exercises.map((e) => mastery(progress[key(l, e)]).lv);
const segsHTML = (lvs) => `<div class="segs">${lvs.map((v) => `<i class="lv${v}"></i>`).join('')}</div>`;

// progress ring (SVG)
function ring(frac, { size = 56, w = 6, label = '', cls = '' } = {}) {
  const r = (size - w) / 2, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac || 0));
  return `<span class="ring ${cls}" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${w}" class="ring-bg"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${w}" class="ring-fg" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - f)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><b>${label}</b></span>`;
}

// top bar: streak + today's goal
function updateTopbar() {
  const el = document.getElementById('topstats');
  if (!el) return;
  const s = streak(), t = todayCount(), g = GOAL();
  el.innerHTML = `
    <span class="chip ${s ? 'on' : ''}" title="Days in a row with at least one solved exercise">${LEAF}<b>${s}</b><span class="chiplbl"> day${s === 1 ? '' : 's'}</span></span>
    <span class="chip goalchip ${t >= g ? 'done' : ''}" title="Today's goal: solve ${g} exercises">${ring(t / g, { size: 22, w: 3 })}<b>${Math.min(t, g)}/${g}</b><span class="chiplbl"> today</span></span>`;
}
const LEAF = '<svg class="leaf" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M20 4C11 4 5 8.5 5 15c0 1.7.5 3.2 1.3 4.4L4 21.7l1.3 1.3 2.4-2.4C8.9 21.5 10.3 22 12 22c6.5 0 10-6 8-18Zm-8 15.5c-1 0-2-.3-2.8-.8 2.2-3.4 5-6.1 8.3-8.2-3.9 1.4-7.1 4-9.4 7.1-.4-.8-.6-1.7-.6-2.6C7.5 10.4 11.6 7 18.4 6.6c1 7.6-1.6 12.9-6.4 12.9Z" fill="currentColor"/></svg>';

// small celebration: leaves falling from the feedback bar
function celebrate() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  const cols = ['#2f5d50', '#9db3a2', '#c47b5c', '#e2b866', '#6f9a80'];
  for (let i = 0; i < 28; i++) {
    const s = document.createElement('i');
    s.style.left = 10 + Math.random() * 80 + '%';
    s.style.background = cols[i % cols.length];
    s.style.setProperty('--dx', (Math.random() * 2 - 1) * 120 + 'px');
    s.style.setProperty('--rot', Math.random() * 720 - 360 + 'deg');
    s.style.animationDelay = Math.random() * 0.15 + 's';
    box.appendChild(s);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 1600);
}
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const PRAISE = ['Nicely done!', 'Spot on!', 'Exactly right.', 'You’ve got it!', 'Well worked!'];
const NUDGE = ['Not quite yet.', 'Almost there.', 'Keep going.', 'Good try. Let’s fix it.'];

// sticky feedback bar at the bottom of exercise and test pages
function feedbackBar(innerButtons) {
  return `<div class="fbbar" id="fbbar" role="status" aria-live="polite"><div class="fbin">
    <div class="fbmsg"><span class="fbicon" id="fbicon"></span><div><b id="fbtitle">Work it out, then check your answer</b><div class="fbtext" id="fbtext"><span class="kbd">Enter ↵</span> checks from any answer box</div></div></div>
    <div class="fbbtns">${innerButtons}</div></div></div>`;
}
function setFeedback(kind, title, text) {
  const bar = document.getElementById('fbbar');
  if (!bar) return;
  bar.className = 'fbbar ' + kind;
  document.getElementById('fbicon').innerHTML = kind === 'ok' ? '✓' : kind === 'bad' ? '!' : '';
  document.getElementById('fbtitle').innerHTML = title;
  document.getElementById('fbtext').innerHTML = text;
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
function questionHTML(ex, inputs) {
  return `
    <div class="exgrid">
      <div class="left">
        <div class="panel problem"><span class="qtag">Problem</span>${ex.text}</div>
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
        </div>
        <div class="panel hints" id="hints"></div>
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
            <button class="btn small ghost" id="loadBtn" title="Fills in the numbers from the question for you (labels in column A, values next to them). Try to place them yourself first.">Paste the data</button>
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
  // the sheet starts empty: finding the numbers in the text is part of the exercise (Paste the data fills them in on request)
  if (!st.sheet) { st.sheet = {}; persist(); }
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
    // "Explain my mistake": reads the spreadsheet and shows where the work goes wrong
    row.querySelectorAll('.xpbtn, .xpbox').forEach((el) => el.remove());
    if (!r.ok && !r.empty) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'btn small ghost xpbtn'; btn.textContent = 'Explain my mistake';
      btn.onclick = () => {
        const old = row.querySelector('.xpbox');
        if (old) { old.remove(); btn.textContent = 'Explain my mistake'; return; }
        const box = document.createElement('div');
        box.className = 'xpbox';
        try { box.innerHTML = explain(ex, i, model, inputs[i].value, dataRaw()); } catch (_) { box.innerHTML = '<p>Sorry, I could not read this spreadsheet. Compare your steps with the solution.</p>'; }
        row.appendChild(box); btn.textContent = 'Hide explanation';
      };
      row.appendChild(btn);
    }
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
  const mastered = LECTURES.reduce((a, l) => a + lectureMastery(l).filter((v) => v === 3).length, 0);
  const next = LECTURES.find((l) => { const s = lectureStats(l); return s && s.done < s.total; }) || LECTURES[0];
  const s = streak(), t = todayCount(), g = GOAL();
  const last = activity.last;
  const examStore = load('rfl-exam-v1');
  const examStats = { n: (examStore.history || []).length, best: Math.round(Math.max(0, ...(examStore.history || []).map((x) => +x.score || 0))), cur: !!examStore.cur && !examStore.cur.done };
  // last 7 days for the streak strip
  const week = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { on: !!activity.days[dayKey(d)], today: i === 6, l: 'SMTWTFS'[d.getDay()] }; });
  const firstNew = (l) => l.exercises.find((e) => !progress[key(l, e)]?.solved) || l.exercises[0];
  const cont = last && last.hash ? { href: last.hash, title: last.title, sub: last.sub } : { href: `#/l/${next.n}/${firstNew(next).id}`, title: firstNew(next).title, sub: `Lecture ${next.n} · start here` };
  app.innerHTML = '';
  app.appendChild(h(`
    <section class="homehero">
      <div class="hero">
        <p class="eyebrow">Finance · Subject module 4/5</p>
        <h1>A student experiment</h1>
        <p class="lead">Practise every calculation from the course, lecture by lecture. Each exercise gets new numbers every time. Work it out in the built-in spreadsheet, check your answer, and see exactly where it went wrong.</p>
        <div class="herobtns">
          <a class="btn primary big" href="${cont.href}">${last ? 'Continue' : 'Start practising'} →</a>
          <a class="btn ghost big" href="#/exam">Try a mock exam</a>
        </div>
        <p class="muted small">Progress is saved in this browser only. No account needed.</p>
      </div>
      <aside class="panel today">
        <div class="todayhead">
          ${ring(t / g, { size: 84, w: 8, label: `${Math.min(t, g)}/${g}`, cls: t >= g ? 'done' : '' })}
          <div><h3>Today</h3><p class="todaymsg">${t >= g ? 'Daily goal reached. Nice work!' : t ? `${g - t} more to reach today’s goal.` : `Solve ${g} exercises to reach today’s goal.`}</p></div>
        </div>
        <div class="week">${week.map((d) => `<span class="wd ${d.on ? 'on' : ''} ${d.today ? 'now' : ''}"><i>${d.on ? '✓' : ''}</i>${d.l}</span>`).join('')}</div>
        <div class="todaystats">
          <div><b>${s}</b><span>day streak</span></div>
          <div><b>${totalDone}<small>/${total}</small></b><span>types solved</span></div>
          <div><b>${mastered}</b><span>mastered</span></div>
        </div>
        <a class="contcard" href="${cont.href}"><span class="muted small">${last ? 'Pick up where you left off' : 'Up next'}</span><b>${esc(cont.title)}</b><span class="muted small">${esc(cont.sub || '')}</span><span class="arrow">→</span></a>
      </aside>
    </section>

    <div class="sechead"><h2>Your path</h2><span class="legend"><i class="lv1"></i>Tried <i class="lv2"></i>Practised <i class="lv3"></i>Mastered (solved ${MASTER_AT}×)</span></div>
    <a class="examhero" href="#/exam">
      <div class="examtext">
        <p class="eyebrow">Ready to test yourself?</p>
        <h2>Mock exam</h2>
        <p>A full random exam with new stories and numbers every time, built like the 2024 and 2025 papers. Get a score out of 100, feedback on every answer and full solutions.</p>
        <div class="examfacts"><span>4 problems</span><span>100 points</span><span>4 hours, open book</span>${examStats.n ? `<span>Best so far: <b>${examStats.best} / 100</b></span>` : ''}</div>
      </div>
      <span class="btn big examstart">${examStats.cur ? 'Continue your exam' : 'Start a mock exam'} →</span>
    </a>
    <section class="cards lecgrid">
      ${LECTURES.map((l) => {
        const st = lectureStats(l);
        const best = tests[l.id]?.best;
        const bestTxt = best && Object.keys(best).length ? `Best test ${Math.max(...Object.values(best))}%` : '';
        const isNext = l === next && st.done < st.total;
        return `<a class="card ${isNext ? 'next' : ''} ${st.done === st.total ? 'complete' : ''}" href="#/l/${l.n}">
          <div class="cardtop"><span class="cardnum">${pad(l.n)}</span>${isNext ? '<span class="pill">Up next</span>' : st.done === st.total ? '<span class="pill okpill">✓ Complete</span>' : ''}${ring(st.done / st.total, { size: 40, w: 4 })}</div>
          <div class="cardtitle">${esc(l.title)}</div>
          <div class="cardmeta">${esc(l.chapters)}</div>
          ${segsHTML(lectureMastery(l))}
          <div class="cardmeta">${st.done} / ${st.total} solved${bestTxt ? ' · ' + bestTxt : ''}</div>
        </a>`;
      }).join('')}
    </section>

    <section class="howto">
      <h2>How it works</h2>
      <div class="howgrid">
        <div class="how"><span class="hownum">1</span><b>Read the recap</b><p>Every lecture opens with a short formula recap. Open it again any time with the Formulas button.</p></div>
        <div class="how"><span class="hownum">2</span><b>Practise or test</b><p>Train one exercise type at a time, or take a random test of 3, 5 or 10 questions for a score.</p></div>
        <div class="how"><span class="hownum">3</span><b>Use the spreadsheet</b><p>The spreadsheet starts empty. Type in the numbers from the question yourself, or press <b>Paste the data</b> if you get stuck. Use <code>=B1*(1+B2)^B3</code> or <code>PV</code>, <code>PMT</code>, <code>NPV</code>, <code>IRR</code> and more.</p></div>
        <div class="how"><span class="hownum">4</span><b>Check and learn</b><p>Type a number or a cell like <code>C4</code>. Stuck? Open hints one at a time. Wrong? Press <b>Explain my mistake</b> to see where it went wrong.</p></div>
      </div>
    </section>
  `));
}

// ---------- lecture page ----------
function renderLecture(l) {
  setTitle(`Lecture ${l.n}`);
  const st = lectureStats(l);
  const t = tests[l.id] || {};
  const cur = t.current && !t.current.finished ? t.current : null;
  const lvs = lectureMastery(l);
  const count = (v) => lvs.filter((x) => x === v).length;
  app.innerHTML = '';
  app.appendChild(h(`
    <nav class="crumbs"><a href="#/">Home</a> <span>/</span> Lecture ${l.n}</nav>
    <section class="lechead">
      <div>
        <p class="eyebrow">Lecture ${pad(l.n)} · ${esc(l.chapters)}</p>
        <h1>${esc(l.title)}</h1>
        ${segsHTML(lvs)}
        <p class="muted small lecstats"><span><i class="dotlv lv3"></i>${count(3)} mastered</span><span><i class="dotlv lv2"></i>${count(2)} practised</span><span><i class="dotlv lv1"></i>${count(1)} tried</span><span><i class="dotlv lv0"></i>${count(0)} new</span></p>
      </div>
      ${ring(st.done / st.total, { size: 104, w: 9, label: `${Math.round((100 * st.done) / st.total)}%`, cls: 'bigring' })}
    </section>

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
        const m = mastery(pr);
        return `<a class="exrow lvrow${m.lv}" href="#/l/${l.n}/${e.id}">
          <span class="exnum">${m.lv >= 2 ? '✓' : i + 1}</span>
          <span class="extitle">${esc(e.title)}<span class="exch">${esc(e.ch)}</span></span>
          <span class="exstat">${pr.solved ? `solved ${pr.correct}×` : pr.tries ? `${pr.tries} ${pr.tries === 1 ? 'try' : 'tries'}` : ''}</span>
          <span class="lvchip lv${m.lv}">${m.name}</span>
        </a>`;
      }).join('')}
    </div>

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
  setLast(`Lecture ${l.n} test`, `Question ${t.i + 1} of ${t.items.length}`);
  const last = t.i + 1 >= t.items.length;

  app.innerHTML = '';
  app.appendChild(h(`
    <nav class="crumbs"><a href="#/">Home</a> <span>/</span> <a href="#/l/${l.n}">Lecture ${l.n}</a> <span>/</span> Test</nav>
    <div class="exhead">
      <div><p class="eyebrow">Test · question ${t.i + 1} of ${t.items.length}</p><h1>${esc(e.title)}</h1></div>
      <div class="exbtns"><button class="btn ghost" id="recapBtn">Formulas</button><button class="btn ghost" id="quitBtn">End test</button></div>
    </div>
    ${dotsHTML(t)}
    ${questionHTML(ex, item.inputs)}
    ${feedbackBar(`<button class="btn primary big" id="checkBtn">Submit answer</button><button class="btn primary big hidden" id="nextBtn">${last ? 'See my score →' : 'Next question →'}</button>`)}
    <dialog id="recapDlg"><div class="dlghead"><b>Lecture ${l.n} formulas</b><button class="btn small ghost" id="closeDlg">Close</button></div><div class="recapbody">${l.recap}</div></dialog>
  `));
  document.body.classList.add('hasbar');
  setFeedback('', 'One try per question', '<span class="kbd">Enter ↵</span> submits. Hints are allowed, and counted.');

  const q = wireQuestion(ex, item, persist);
  const checkBtn = document.getElementById('checkBtn');
  const nextBtn = document.getElementById('nextBtn');
  const lock = (fresh) => {
    q.inputs.forEach((i) => (i.disabled = true));
    app.querySelectorAll('.cellbtn').forEach((b) => (b.disabled = true));
    checkBtn.classList.add('hidden'); nextBtn.classList.remove('hidden');
    document.getElementById('solution').classList.remove('hidden');
    const s = item.result;
    if (s.score === 1) setFeedback('ok', pick(PRAISE), 'Full marks on this one. The worked solution is on the left.');
    else setFeedback('bad', `${s.right} of ${s.total} correct`, 'Read the worked solution on the left, then go on.');
    if (fresh && s.score === 1) celebrate();
    app.querySelector('.steps').outerHTML = dotsHTML(t);
  };
  const submit = () => {
    if (item.result) return;
    const res = q.grade();
    if (res.every((r) => r.empty) && !window.confirm('You have not entered any answers. Submit anyway?')) return;
    const right = res.filter((r) => r.ok).length;
    item.result = { right, total: res.length, score: right / res.length, hints: q.hintsUsed() };
    if (item.result.score === 1 && recordSolve()) setTimeout(() => celebrate(), 300);
    persist(); lock(true);
  };
  checkBtn.onclick = submit;
  q.inputs.forEach((inp) => inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') submit(); }));
  if (item.result) { q.grade(); lock(false); }
  // Enter goes on to the next question once this one is submitted (the inputs are locked by then)
  document.onkeydown = (ev) => {
    if (ev.key !== 'Enter' || ev.repeat || nextBtn.classList.contains('hidden')) return;
    if (ev.target !== document.body) return; // not the keypress that submitted, and not while typing elsewhere
    ev.preventDefault(); nextBtn.click();
  };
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
  const msg = t.pct >= 90 ? 'You are ready for this lecture.' : t.pct >= 70 ? 'Practise the ones you missed, then try a longer test.' : t.pct >= 40 ? 'Go through the solutions and practise the weak types.' : 'Start with the formula recap and practise the types one by one.';
  app.innerHTML = '';
  app.appendChild(h(`
    <nav class="crumbs"><a href="#/">Home</a> <span>/</span> <a href="#/l/${l.n}">Lecture ${l.n}</a> <span>/</span> Test result</nav>
    <section class="panel result">
      <div class="resulthead">
        ${ring(t.pct / 100, { size: 120, w: 10, label: `${t.pct}%`, cls: t.pct >= 70 ? 'done' : '' })}
        <div>
          <p class="eyebrow">Lecture ${pad(l.n)} · ${t.size}-question test</p>
          <h2>${t.pct >= 90 ? 'Excellent!' : t.pct >= 70 ? 'Good work!' : t.pct >= 40 ? 'Getting there.' : 'Keep practising.'}</h2>
          <p class="muted" style="margin:0">${+t.points.toFixed(2)} of ${t.items.length} points · ${full} fully correct${tests[l.id]?.best?.[t.size] === t.pct && t.pct > 0 ? ' · your best on this test size' : ''}</p>
        </div>
      </div>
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
  setLast(`Lecture ${l.n}: ${l.title}`, `Test done: ${t.pct}%. Practise the ones you missed`, `#/l/${l.n}`);
  if (t.pct >= 70 && !t.celebrated) { t.celebrated = Date.now(); save(TKEY, tests); celebrate(); }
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
  setLast(e.title, `Lecture ${l.n} · exercise ${idx + 1} of ${l.exercises.length}`);
  const lvs = lectureMastery(l);

  app.innerHTML = '';
  app.appendChild(h(`
    <nav class="crumbs"><a href="#/">Home</a> <span>/</span> <a href="#/l/${l.n}">Lecture ${l.n}</a> <span>/</span> ${esc(e.title)}</nav>
    <div class="exhead">
      <div><p class="eyebrow">${esc(e.ch)} · exercise ${idx + 1} of ${l.exercises.length} · <span class="lvchip lv${mastery(progress[k]).lv}">${mastery(progress[k]).name}</span></p><h1>${esc(e.title)}</h1></div>
      <div class="exbtns">
        <button class="btn ghost" id="recapBtn">Formulas</button>
        <button class="btn ghost" id="newBtn">↻ New numbers</button>
      </div>
    </div>
    <nav class="lecpath" aria-label="Exercises in this lecture">${l.exercises.map((x, i) => `<a href="#/l/${l.n}/${x.id}" class="lv${lvs[i]} ${x === e ? 'cur' : ''}" title="${esc(x.title)}"></a>`).join('')}</nav>
    ${questionHTML(ex, st.inputs)}
    ${feedbackBar(`<button class="btn ghost big" id="solBtn">Show solution</button><button class="btn primary big" id="checkBtn">Check</button>${nextEx ? `<a class="btn primary big hidden" id="goNext" href="#/l/${l.n}/${nextEx.id}">Next exercise →</a>` : `<a class="btn primary big hidden" id="goNext" href="#/l/${l.n}">Back to lecture →</a>`}`)}
    <dialog id="recapDlg"><div class="dlghead"><b>Lecture ${l.n} formulas</b><button class="btn small ghost" id="closeDlg">Close</button></div><div class="recapbody">${l.recap}</div></dialog>
  `));
  document.body.classList.add('hasbar');

  const q = wireQuestion(ex, st, persist);
  const goNext = document.getElementById('goNext'), checkBtn = document.getElementById('checkBtn'), solBtn = document.getElementById('solBtn');
  const check = () => {
    const res = q.grade();
    const allOk = res.every((r) => r.ok);
    const p = progress[k] = progress[k] || { tries: 0, correct: 0, solved: false };
    p.tries++;
    if (allOk) {
      let goal = false;
      if (!st.counted) { p.correct++; st.counted = true; persist(); goal = recordSolve(); }
      p.solved = true;
      const m = mastery(p);
      setFeedback('ok', goal ? 'Daily goal reached!' : pick(PRAISE), `${m.lv === 3 ? 'Mastered. ' : ''}Solved ${p.correct}× so far. Try <a href="#" id="again">new numbers</a> to lock it in${nextEx ? ', or press Enter to move on' : ''}.`);
      const ag = document.getElementById('again'); if (ag) ag.onclick = (ev) => { ev.preventDefault(); newNumbers(); };
      document.getElementById('solution').classList.remove('hidden');
      checkBtn.classList.add('hidden'); goNext.classList.remove('hidden');
      celebrate();
    } else {
      const right = res.filter((r) => r.ok).length, near = res.some((r) => r.near);
      setFeedback('bad', right ? `${right} of ${res.length} correct. ${pick(NUDGE)}` : near ? 'So close.' : pick(NUDGE), 'Fix the red answers above. Open a hint if you are stuck, or look at the solution.');
      app.querySelector('.arow.bad input')?.focus();
    }
    save(PKEY, progress);
  };
  checkBtn.onclick = check;
  // Enter checks; once everything is right, Enter goes on (like the Continue button in learning apps)
  q.inputs.forEach((inp) => inp.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' || ev.repeat) return;
    ev.preventDefault();
    if (checkBtn.classList.contains('hidden')) goNext.click(); else check();
  }));
  q.inputs.forEach((inp) => inp.addEventListener('input', () => { if (!checkBtn.classList.contains('hidden')) return; checkBtn.classList.remove('hidden'); goNext.classList.add('hidden'); setFeedback('', 'Work it out, then check your answer', '<span class="kbd">Enter ↵</span> checks from any answer box'); }));
  solBtn.onclick = () => {
    const sol = document.getElementById('solution');
    sol.classList.remove('hidden'); sol.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const newNumbers = () => { state[k] = { seed: newSeed() }; persist(); renderExercise(l, e); window.scrollTo(0, 0); };
  document.getElementById('newBtn').onclick = newNumbers;
  const dlg = document.getElementById('recapDlg');
  document.getElementById('recapBtn').onclick = () => dlg.showModal();
  document.getElementById('closeDlg').onclick = () => dlg.close();
}

// ---------- router ----------
function route() {
  document.body.classList.remove('hasbar');
  document.onkeydown = null;
  updateTopbar();
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('on', (a.dataset.nav === 'exam') === (parts[0] === 'exam')));
  if (parts[0] === 'l') {
    const l = LECTURES.find((x) => String(x.n) === parts[1] && x.exercises);
    if (l) {
      if (parts[2] === 'test') return renderTest(l);
      const e = parts[2] && l.exercises.find((x) => x.id === parts[2]);
      if (e) return renderExercise(l, e);
      return renderLecture(l);
    }
  }
  if (parts[0] === 'exam') return renderExam(app, { gradeOne, setTitle });
  renderHome();
}
// light / dark theme (follows the system until the student picks one)
document.getElementById('themeBtn')?.addEventListener('click', () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('rfl-theme', root.dataset.theme); } catch (_) {}
});
window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
route();
