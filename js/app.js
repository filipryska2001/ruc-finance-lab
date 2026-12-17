import { openReport, reportButton } from './report.js';
import { rng, newSeed, parseAnswer, close as closeTo, candidates, fmtAnswer, esc } from './core.js';
// The start page ("Choose your course") does not need the lectures or the spreadsheet, so they are not part of the first download.
// loadCourse() fetches them: at once when the page opens inside the course, otherwise in the background right after the start page shows.
let LECTURES = [], SheetModel, SheetView, courseLoaded = false, coursePromise = null;
const LECTURE_FILES = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const loadCourse = () => (coursePromise ||= Promise.all([import('./sheet.js'), ...LECTURE_FILES.map((n) => import(`./lectures/l${n}.js`))])
  .then(([sheet, ...ls]) => { ({ SheetModel, SheetView } = sheet); LECTURES = ls.map((m) => m.default); courseLoaded = true; })
  .catch((e) => { coursePromise = null; throw e; }));
const needsCourse = (hash) => /^#\/?(l|exam|finance)(\/|$)/.test(hash || '');
// Big parts that most visits never need (mock exam, "Explain my mistake", Excel download) load only when used,
// so the first page has less to download. lazy() keeps one copy of each, and warmUp() fetches them in the background later.
const LAZY = { exam: () => import('./exam.js'), explain: () => import('./explain.js'), export: () => import('./export.js'), xlsximport: () => import('./xlsximport.js') };
const lazyDone = {};
const lazy = (k) => (lazyDone[k] ||= LAZY[k]().catch((e) => { delete lazyDone[k]; throw e; }));
import { SITE } from './site.js';
import { mountGreenhouse, syncCritters, animalAt, playWithAnimal, animalsMoving } from './greenhouse.js';
import { lbEnabled, lbAward, lbFlush, lbSettingsHTML, wireLbSettings, renderLeaderboard, renderLbPreview } from './leaderboard.js';
import { renderPrivacy } from './privacy.js';
import { COURSES } from './courses.js';
import { wireLayout } from './layout.js';
import { wireAnswer, answerFrom } from './ansfield.js';

const TEST_SIZES = [3, 5, 10];

// ---------- storage ----------
const PKEY = 'rfl-progress-v1', SKEY = 'rfl-state-v1', TKEY = 'rfl-tests-v1';
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (_) { return {}; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
let progress = load(PKEY);
let state = load(SKEY);
let tests = load(TKEY); // { [lectureId]: { current, best: {3: pct, 5: pct, 10: pct}, history } }
// the student's own notes, one per exercise type: { 'l3/bond-price': { t: text, at: time } }. Only in this browser (and backups).
const NKEY = 'rfl-notes-v1';
let notes = load(NKEY);
// a copy of the work that solved each exercise type (kept when the student asks for new numbers), for "Download my solved exercises"
const DKEY = 'rfl-done-v1';
let doneWork = load(DKEY);
function saveSolvedWork(k, st, from) {
  try {
    doneWork[k] = JSON.parse(JSON.stringify({ seed: st.seed, inputs: st.inputs || {}, sheet: st.sheet || {}, fmt: st.fmt, sizes: st.sizes, from, at: Date.now() }));
    save(DKEY, doneWork);
  } catch (_) { /* storage full: the download then uses the latest attempt */ }
}
const key = (l, e) => `${l.id}/${e.id}`;

function lectureStats(l) {
  if (!l.exercises) return null;
  const done = l.exercises.filter((e) => progress[key(l, e)]?.solved).length;
  return { done, total: l.exercises.length };
}

// ---------- daily activity: streak, daily goal, "continue where you left off" ----------
const AKEY = 'rfl-activity-v1';
let activity = load(AKEY); // { days: { 'YYYY-MM-DD': solvedCount }, last: { hash, title, sub }, goal }
activity.days = activity.days && typeof activity.days === 'object' ? activity.days : {};
// saved data can come from a backup file, so it is checked before it is shown
if (![1, 3, 5, 10].includes(activity.goal)) delete activity.goal;
for (const d of Object.keys(activity.days)) activity.days[d] = +activity.days[d] || 0;
const GOAL = () => activity.goal || 3;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayCount = () => activity.days[dayKey()] || 0;
// Streak: forgiving on purpose. It does not reset after one day off. It stays alive as long as you solve
// at least STREAK_MIN exercises in every STREAK_DAYS-day window. The number shown is the days since the streak began.
const STREAK_DAYS = 5, STREAK_MIN = 3;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dayDiff = (a, b) => Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / DAY_MS);
const DAY_MS = 86400000;
const countOn = (d) => activity.days[dayKey(d)] || 0;
const windowCount = (end) => { let n = 0; for (let i = 0; i < STREAK_DAYS; i++) n += countOn(addDays(end, -i)); return n; };
function streakInfo(now = new Date()) {
  const keys = Object.keys(activity.days).filter((k) => activity.days[k] > 0).sort();
  if (!keys.length) return { days: 0, start: null };
  const [y, m, dd] = keys[0].split('-').map(Number);
  let d = new Date(y, m - 1, dd), start = null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (; d <= today; d = addDays(d, 1)) {
    if (!start && countOn(d) > 0) start = new Date(d);
    // a full window that has ended (before today) with too few solves breaks the streak
    if (start && d < today && dayDiff(start, d) >= STREAK_DAYS - 1 && windowCount(d) < STREAK_MIN) start = null;
  }
  if (!start) return { days: 0, start: null };
  // the window that must still be filled: it ends today, or at the end of the first full window
  const due = dayDiff(start, today) >= STREAK_DAYS - 1 ? today : addDays(start, STREAK_DAYS - 1);
  let have = 0; for (let i = 0; i < STREAK_DAYS; i++) { const x = addDays(due, -i); if (x <= today && x >= start) have += countOn(x); }
  return { days: dayDiff(start, today) + 1, start, due, need: Math.max(0, STREAK_MIN - have) };
}
const streak = () => streakInfo().days;
function streakNote() {
  const s = streakInfo();
  if (!s.days) return `Start a streak: solve ${STREAK_MIN} exercises within ${STREAK_DAYS} days.`;
  if (!s.need) return `Your streak is safe. Keep solving ${STREAK_MIN} exercises every ${STREAK_DAYS} days.`;
  const when = dayDiff(new Date(), s.due) === 0 ? 'today' : dayDiff(new Date(), s.due) === 1 ? 'tomorrow' : s.due.toLocaleDateString('en-GB', { weekday: 'long' });
  return `Solve ${s.need} more by ${when} to keep your streak.`;
}
function recordSolve(times = 1) {
  const k = dayKey();
  const before = activity.days[k] || 0;
  activity.days[k] = before + times;
  save(AKEY, activity);
  lbAward(times); // only does something if the student joined the leaderboard
  updateTopbar();
  return before < GOAL() && activity.days[k] >= GOAL(); // true when this solve completed the daily goal
}
// only an in-site link like #/l/3/npv is ever saved or shown (a crafted link or backup file cannot add code)
const safeHash = (h) => (typeof h === 'string' && /^#\/[A-Za-z0-9/_-]*$/.test(h) ? h : '');
function setLast(title, sub, hash = location.hash) { hash = safeHash(hash) || '#/finance'; activity.last = { hash, title, sub }; save(AKEY, activity); }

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
    <span class="chip ${s ? 'on' : ''}" title="${esc(streakNote())} (the streak lasts while you solve ${STREAK_MIN} exercises within any ${STREAK_DAYS} days)">${LEAF}<b>${s}</b><span class="chiplbl"> day${s === 1 ? '' : 's'}</span></span>
    <span class="chip goalchip ${t >= g ? 'done' : ''}" title="Today's goal: solve ${g} exercises. Click to change it." role="button" tabindex="0">${ring(t / g, { size: 22, w: 3 })}<b>${Math.min(t, g)}/${g}</b><span class="chiplbl"> today</span></span>`;
}
const LEAF = '<svg class="leaf" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M20 4C11 4 5 8.5 5 15c0 1.7.5 3.2 1.3 4.4L4 21.7l1.3 1.3 2.4-2.4C8.9 21.5 10.3 22 12 22c6.5 0 10-6 8-18Zm-8 15.5c-1 0-2-.3-2.8-.8 2.2-3.4 5-6.1 8.3-8.2-3.9 1.4-7.1 4-9.4 7.1-.4-.8-.6-1.7-.6-2.6C7.5 10.4 11.6 7 18.4 6.6c1 7.6-1.6 12.9-6.4 12.9Z" fill="currentColor"/></svg>';

// small celebration: leaves falling from the feedback bar
function celebrate() {
  if (reduceMotion()) return;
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
const setTitle = (t) => { document.title = t ? `${t} · ${SITE.name}` : SITE.name; };
const pad = (n) => String(n).padStart(2, '0');

// ---------- grading ----------
function gradeOne(a, parsed) {
  if (!parsed || parsed.error) return { ok: false, empty: true, cellErr: !!parsed?.cellErr, msg: parsed?.error || 'Enter a number (or a cell reference like C5).' };
  const cands = candidates(parsed, a.kind);
  const close = (u, c, k) => closeTo(u, c, k, a.dp);
  if (cands.some((c) => close(c, a.value, a.kind))) return { ok: true, msg: `Correct: ${fmtAnswer(a.value, a.kind)}` };
  const mistake = (a.mistakes || []).find((m) => isFinite(m.value) && !close(m.value, a.value, a.kind) && cands.some((c) => close(c, m.value, a.kind)));
  if (mistake) return { ok: false, msg: mistake.msg };
  if (cands.some((c) => close(-c, a.value, a.kind))) return { ok: false, msg: a.kind === 'money'
    ? 'Right size, wrong sign. Excel returns PV, FV and PMT as negative numbers when the other amount is positive (money in vs money out). Flip the sign.'
    : 'Right size, wrong sign. Check which amounts are money in and which are money out, and the order of any subtraction.' };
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
function questionHTML(ex, inputs, extra = '') {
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
      <div class="rightcol">
      <div class="panel right">
        <div class="sheethead">
          <h3>Spreadsheet</h3>
          <div>
            <button class="btn small ghost" id="loadBtn" title="Fills in the numbers from the question for you (labels in column A, values next to them). Try to place them yourself first.">Paste the data</button>
            <button class="btn small ghost" id="clearBtn">Clear</button>
          </div>
        </div>
        <div id="sheet"></div>
        <p class="muted small">Start a formula with <code>=</code>. Type a few letters for function suggestions (Tab or Enter to pick). While typing a formula, click another cell to insert its reference. Drag any corner ⤡ of this card to make the spreadsheet bigger, and the edges of the column letters or row numbers to resize them.</p>
      </div>
      ${extra}
      </div>
    </div>`;
}

// Wires the sheet and the answer inputs. Returns helpers to grade.
function wireQuestion(ex, st, persist, where = null) {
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
  let refreshFields = () => {};
  const view = new SheetView(document.getElementById('sheet'), model, (raw) => { st.sheet = { ...raw }; persist(); refreshFields(); }, { sizes: st.sizes, onSizes: (sz) => { st.sizes = JSON.parse(JSON.stringify(sz)); persist(); }, fmt: st.fmt, onFmt: (f) => { st.fmt = JSON.parse(JSON.stringify(f)); persist(); } });
  wireLayout(app.querySelector('.exgrid'));
  document.getElementById('loadBtn').onclick = () => { const m = { ...model.raw, ...dataRaw() }; view.setAll(m); st.sheet = m; persist(); };
  document.getElementById('clearBtn').onclick = () => { view.setAll({}); view.resetFmt(); st.sheet = {}; persist(); };

  const inputs = ex.answers.map((_, i) => document.getElementById('ans' + i));
  inputs.forEach((inp, i) => inp.addEventListener('input', () => { st.inputs = st.inputs || {}; st.inputs[i] = inp.value; persist(); }));
  st.links = st.links || {};
  const fields = inputs.map((inp, i) => wireAnswer(inp, i, { view, links: st.links, save: persist }));
  refreshFields = () => fields.forEach((f) => f.refresh());
  app.querySelectorAll('.cellbtn').forEach((b) => {
    b.addEventListener('mousedown', (ev) => ev.preventDefault());
    b.onclick = () => { const i = +b.dataset.i; fields[i].linkTo(view.sel, b); };
  });

  const resolve = (txt) => {
    const t = txt.trim();
    const m = t.match(/^=?\$?([A-Za-z])\$?(\d{1,3})$/);
    if (m) {
      const v = view.valueOf(m[1] + m[2]);
      if (typeof v === 'number') return { v, pct: false };
      if (v && v.error) return { error: `Cell ${m[1].toUpperCase()}${m[2]} shows ${v.error}, so there is no number yet. Press “Explain my mistake” to see why.`, cellErr: true };
      return { error: `Cell ${m[1].toUpperCase()}${m[2]} does not contain a number.` };
    }
    return parseAnswer(t);
  };

  const grade = () => ex.answers.map((a, i) => {
    refreshFields();
    const r = gradeOne(a, answerFrom(inputs[i].value, st.links[i], resolve));
    const fb = document.getElementById('fb' + i), row = fb.parentElement;
    row.classList.remove('ok', 'bad', 'near');
    row.classList.add(r.ok ? 'ok' : 'bad');
    if (r.near) row.classList.add('near');
    fb.innerHTML = r.msg;
    // "Explain my mistake": reads the spreadsheet and shows where the work goes wrong
    row.querySelectorAll('.xpbtn, .xpbox').forEach((el) => el.remove());
    if (!r.ok && (!r.empty || r.cellErr)) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'btn small ghost xpbtn'; btn.textContent = 'Explain my mistake';
      btn.onclick = async () => {
        const old = row.querySelector('.xpbox');
        if (old) { old.remove(); btn.textContent = 'Explain my mistake'; return; }
        const box = document.createElement('div');
        box.className = 'xpbox';
        try { const { explain, loadRef, linkCells } = await lazy('explain'); const refSheet = where ? await loadRef(where.lec, where.id, ex) : null; box.innerHTML = explain(ex, i, model, (st.links[i] && st.links[i].ref && inputs[i].value.trim() === st.links[i].txt) ? st.links[i].ref : inputs[i].value, dataRaw(), refSheet); try { linkCells(box, view); } catch (_) {} } catch (_) { box.innerHTML = '<p>Sorry, I could not read this spreadsheet. Compare your steps with the solution.</p>'; }
        const x = document.createElement('button'); x.type = 'button'; x.className = 'hintx'; x.textContent = '×'; x.title = 'Close the explanation'; x.setAttribute('aria-label', 'Close the explanation'); x.onclick = () => btn.click(); box.prepend(x);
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
    const i = ex.answers.findIndex((a, j) => !gradeOne(a, answerFrom(inputs[j].value, st.links[j], resolve)).ok);
    return i;
  };
  const renderHints = () => {
    const ai = firstOpen();
    if (ai < 0) { hintsEl.innerHTML = '<h3>Hints</h3><p class="muted small">All your answers are correct, so there is nothing left to hint at.</p>'; return; }
    const list = hintsFor(ex, ai);
    // exercise-wide hints keep one shared counter; per-answer hints count per answer
    const hk = Array.isArray(ex.answers[ai].hints) || !Array.isArray(ex.hints) ? ai : 'ex';
    const open = Math.min(st.hintsOpen[hk] || 0, list.length);
    st.hintsHid = st.hintsHid || {}; const hid = st.hintsHid[hk] || [];
    const doneBefore = ai > 0 ? `You have ${ai === 1 ? 'the first part' : `the first ${ai} parts`} right. ` : '';
    hintsEl.innerHTML = `<h3>Hints</h3>
      <p class="muted small">${doneBefore}${ex.answers.length > 1 ? (hk === 'ex' ? `Next to solve: <b>${esc(ex.answers[ai].label)}</b>.` : `These hints are for <b>${esc(ex.answers[ai].label)}</b>.`) : 'Open a hint only when you are stuck.'}</p>
      ${list.map((t, i) => i < open
        ? (hid.includes(i)
          ? `<button type="button" class="hint reopen" data-i="${i}"><span class="hn">${i + 1}</span><span>Hint ${i + 1} is closed</span><span class="hk">Show it again</span></button>`
          : `<div class="hint open"><span class="hn">${i + 1}</span><div>${t}</div><button type="button" class="hintx" data-i="${i}" aria-label="Close hint ${i + 1}" title="Close this hint">×</button></div>`)
        : `<button class="hint closed" data-i="${i}" ${i === open ? '' : 'disabled'}><span class="hn">${i + 1}</span><span>${i === open ? `Show hint ${i + 1}` : `Hint ${i + 1}`}</span><span class="hk">${['Where to start', 'How to set it up', 'The last step'][i] || ''}</span></button>`).join('')}`;
    const b = hintsEl.querySelector('.hint.closed:not([disabled])');
    if (b) b.onclick = () => { st.hintsOpen[hk] = open + 1; persist(); renderHints(); };
    // a hint once opened can be closed (×) and opened again; it still counts as used
    hintsEl.querySelectorAll('.hintx, .hint.reopen').forEach((x) => { x.onclick = () => { const i = +x.dataset.i, h = new Set(st.hintsHid[hk] || []); if (x.classList.contains('hintx')) h.add(i); else h.delete(i); st.hintsHid[hk] = [...h]; persist(); renderHints(); }; });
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
// slides in the "What you get" gallery (small drawings are plain HTML/CSS)
const GALLERY = [
  { k: 'Spreadsheet', t: 'Work it out like in Excel.', p: 'A real spreadsheet next to every question. Formulas like PV, PMT, NPV and IRR work the way you know them.',
    v: '<div class="vsheet"><span></span><span>A</span><span>B</span><span>1</span><span>Payment</span><span>2 500</span><span>2</span><span>Rate</span><span>4%</span><span>3</span><span>Years</span><span>10</span><span>4</span><span>Value</span><span class="vsel">=PV(B2,B3,-B1)</span></div>' },
  { k: 'Hints', t: 'Stuck? One hint at a time.', p: 'Three hints for every answer. The first one gives a small push, the last one shows the way.',
    v: '<div class="vhints"><span>1 · Which formula fits?</span><span>2 · Which number is the rate?</span><span class="dim">3 · Put it together</span></div>' },
  { k: 'Explain my mistake', t: 'See where it went wrong.', p: 'Got it wrong? The site reads your cells and tells you which step to look at again.',
    v: '<div class="vfb"><span class="vbad">✕ 18 532.10</span><span class="vtip">You used the yearly rate. The payments are monthly, so divide by 12.</span><span class="vok">✓ 20 213.45</span></div>' },
  { k: 'Mock exam', t: 'A new exam every time.', p: 'Four problems with new stories and numbers, a score out of 100 and full solutions.',
    v: '<div class="vring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50"/><circle class="fg" cx="60" cy="60" r="50" pathLength="100"/></svg><b>78<small>/100</small></b></div>' },
  { k: 'Streak', t: 'Small steps, every few days.', p: 'Solve 3 exercises within 5 days to keep your streak. No stress about a missed day.',
    v: '<div class="vweek"><i class="on"></i><i class="on"></i><i></i><i class="on"></i><i class="on"></i><i></i><i class="on now"></i></div>' },
  { k: 'Leaderboard', t: 'Practise with friends.', p: 'Join the leaderboard with a nickname if you like. It is optional and resets every month.',
    v: '<div class="vbars"><span style="--h:92%"></span><span style="--h:70%"></span><span style="--h:56%"></span><span style="--h:38%"></span></div>' },
];

// Scroll effects on the home page: content fades up as it comes into view, the exam card zooms in,
// numbers count up and the gallery slides sideways. All of it is off with reduced motion.
let revealObs = null;
const homeFx = { on: false, zoom: null, hero: null };
function homeTick() {
  const { zoom, hero } = homeFx;
  if (!hero?.isConnected) { homeFx.on = false; return; }
  const vh = window.innerHeight;
  if (zoom) { const z = zoom.getBoundingClientRect(); const q = Math.min(1, Math.max(0, (vh - z.top) / (vh * .6))); zoom.style.setProperty('--z', q.toFixed(3)); }
  if (hero) { const q = Math.min(1, window.scrollY / (vh * .7)); hero.style.setProperty('--h', q.toFixed(3)); }
}
let tickQueued = false;
window.addEventListener('scroll', () => { if (!tickQueued && homeFx.on) { tickQueued = true; requestAnimationFrame(() => { tickQueued = false; homeTick(); }); } }, { passive: true });
window.addEventListener('resize', () => homeFx.on && homeTick());
function countUp(el) {
  const to = +el.dataset.to, t0 = performance.now(), dur = 1100;
  const step = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
  el.textContent = '0'; requestAnimationFrame(step);
}
function wireHomeMotion() {
  const still = reduceMotion() || !('IntersectionObserver' in window);
  document.documentElement.classList.toggle('still', still);
  revealObs?.disconnect();
  homeFx.zoom = app.querySelector('.zoomin');
  homeFx.hero = app.querySelector('.homehero .hero');
  homeFx.on = !still;
  if (still) app.querySelectorAll('.reveal').forEach((e) => e.classList.add('in'));
  else {
    revealObs = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in'); revealObs.unobserve(en.target);
      en.target.querySelectorAll?.('[data-to]').forEach(countUp);
    }), { rootMargin: '0px 0px -12% 0px', threshold: .08 });
    app.querySelectorAll('.reveal').forEach((e) => revealObs.observe(e));
    homeTick();
  }
  // gallery: arrows, dots and keyboard, synced with the swipe position
  const track = app.querySelector('.gtrack');
  if (track) {
    const cards = [...track.children], dots = [...app.querySelectorAll('.gdots button')];
    const prev = app.querySelector('.gprev'), next = app.querySelector('.gnext');
    const cur = () => { const x = track.scrollLeft; let best = 0; cards.forEach((c, i) => { if (Math.abs(c.offsetLeft - track.offsetLeft - x) < Math.abs(cards[best].offsetLeft - track.offsetLeft - x)) best = i; }); return best; };
    const go = (i) => { i = Math.max(0, Math.min(cards.length - 1, i)); track.scrollTo({ left: cards[i].offsetLeft - track.offsetLeft, behavior: still ? 'auto' : 'smooth' }); };
    const sync = () => {
      const i = cur(), end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      const at = end ? cards.length - 1 : i;
      dots.forEach((d, k) => d.classList.toggle('on', k === at));
      cards.forEach((c, k) => c.classList.toggle('cur', k === at));
      prev.disabled = track.scrollLeft < 4; next.disabled = end;
    };
    let q = false;
    track.addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; sync(); }); } }, { passive: true });
    prev.onclick = () => go(cur() - 1); next.onclick = () => go(cur() + 1);
    dots.forEach((d, i) => { d.onclick = () => go(i); });
    track.addEventListener('keydown', (ev) => { if (ev.key === 'ArrowRight') { ev.preventDefault(); go(cur() + 1); } if (ev.key === 'ArrowLeft') { ev.preventDefault(); go(cur() - 1); } });
    sync();
  }
  // the leaderboard sits at the bottom of the page: it is fetched and drawn only when you scroll near it
  lbObs?.disconnect();
  const lbEl = app.querySelector('.lbhome .lbin');
  if (lbEl && 'IntersectionObserver' in window) {
    lbObs = new IntersectionObserver((ents) => { if (ents.some((en) => en.isIntersecting)) { lbObs.disconnect(); renderLbPreview(lbEl); } }, { rootMargin: '700px 0px' });
    lbObs.observe(lbEl);
  } else renderLbPreview(lbEl);
}
let lbObs = null;

function renderHome() {
  setTitle('');
  const totalDone = LECTURES.reduce((a, l) => a + (lectureStats(l)?.done || 0), 0);
  const total = LECTURES.reduce((a, l) => a + (lectureStats(l)?.total || 0), 0);
  const mastered = LECTURES.reduce((a, l) => a + lectureMastery(l).filter((v) => v === 3).length, 0);
  const next = LECTURES.find((l) => { const s = lectureStats(l); return s && s.done < s.total; }) || LECTURES[0];
  const s = streak(), t = todayCount(), g = GOAL();
  const last = activity.last;
  const review = reviewQueue();
  const examStore = load('rfl-exam-v1');
  const examStats = { n: (examStore.history || []).length, best: Math.round(Math.max(0, ...(examStore.history || []).map((x) => +x.score || 0))), cur: !!examStore.cur && !examStore.cur.done, study: !!examStore.study && !examStore.study.done };
  // last 7 days for the streak strip
  const week = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { on: !!activity.days[dayKey(d)], today: i === 6, l: 'SMTWTFS'[d.getDay()] }; });
  const firstNew = (l) => l.exercises.find((e) => !progress[key(l, e)]?.solved) || l.exercises[0];
  const cont = last && safeHash(last.hash) ? { href: safeHash(last.hash), title: last.title, sub: last.sub } : { href: `#/l/${next.n}/${firstNew(next).id}`, title: firstNew(next).title, sub: `Lecture ${next.n} · start here` };
  app.innerHTML = '';
  app.appendChild(h(`
    <section class="homehero">
      <div class="hero">
        <p class="eyebrow">Finance · Subject module 4/5</p>
        <h1>A student project</h1>
        <p class="lead">Practise every calculation from the course, lecture by lecture. Each exercise gets new numbers every time. Work it out in the built-in spreadsheet, check your answer, and see exactly where it went wrong.</p>
        <div class="herobtns">
          <a class="btn primary big" href="${esc(cont.href)}">${last ? 'Continue' : 'Start practising'} →</a>
          <a class="btn mockbtn big" href="#/exam"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M9 4h6v3H9zM7 5.5H5.5v15h13v-15H17M8.5 12l2 2 4-4M8.5 17h7"/></svg>Try a mock exam</a>
          <span class="studywrap">
            <a class="btn mockbtn studybtn big" href="#/exam/study"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/></svg>${examStats.study ? 'Continue study exam' : 'Try a study exam'}</a>
            <button type="button" class="qmark" id="examDiffBtn" aria-expanded="false" aria-controls="examDiff" title="What is the difference?" aria-label="What is the difference between the mock exam and the study exam?">?</button>
          </span>
        </div>
        <div class="panel examdiff" id="examDiff" hidden>
          <button type="button" class="examdiffx" id="examDiffX" aria-label="Close">×</button>
          <div><b>Mock exam</b><p>Like the real exam. A clock runs, and you get no help until you hand in. Then you see your score and all the solutions.</p></div>
          <div><b>Study exam</b><p>The same kind of exam, but no clock. You can check each problem, open hints and formulas, see where you went wrong, look at the solution and write notes. Ideal for studying.</p></div>
        </div>
        <p class="muted small">Progress is saved in this browser only. No account needed.</p>
      </div>
      <aside class="panel today">
        <div class="todayhead">
          ${ring(t / g, { size: 84, w: 8, label: `${Math.min(t, g)}/${g}`, cls: t >= g ? 'done' : '' })}
          <div><h3>Today</h3><p class="todaymsg">${t >= g ? 'Daily goal reached. Nice work!' : t ? `${g - t} more to reach today’s goal.` : `Solve ${g} exercises to reach today’s goal.`}</p></div>
        </div>
        <div class="week">${week.map((d) => `<span class="wd ${d.on ? 'on' : ''} ${d.today ? 'now' : ''}"><i>${d.on ? '✓' : ''}</i>${d.l}</span>`).join('')}</div>
        <p class="streaknote">${LEAF}<span>${esc(streakNote())}</span></p>
        <div class="todaystats">
          <div><b>${s}</b><span>day streak</span></div>
          <div><b>${totalDone}<small>/${total}</small></b><span>types solved</span></div>
          <div><b>${mastered}</b><span>mastered</span></div>
        </div>
        <a class="contcard" href="${esc(cont.href)}"><span class="muted small">${last ? 'Pick up where you left off' : 'Up next'}</span><b>${esc(cont.title)}</b><span class="muted small">${esc(cont.sub || '')}</span><span class="arrow">→</span></a>
      </aside>
    </section>

    ${review.length ? `<section class="review">
      <div class="sechead"><h2>Review</h2><a class="btn ghost small" href="${surprise()}">Surprise me ↻</a></div>
      <p class="muted small">Exercises worth another go: ones you have not solved yet, missed in a test, or not practised for a while. Coming back to them later is what makes it stick.</p>
      <div class="revlist">${review.slice(0, 6).map((x) => `<a class="revitem" href="#/l/${x.l.n}/${x.e.id}"><span class="revwhy">${x.why}</span><b>${esc(x.e.title)}</b><span class="muted small">Lecture ${x.l.n} · ${esc(x.e.ch)}</span></a>`).join('')}</div>
    </section>` : ''}
    <div class="sechead reveal"><h2>Your path</h2><span class="legend"><i class="lv1"></i>Tried <i class="lv2"></i>Practised <i class="lv3"></i>Mastered (solved ${MASTER_AT}×)</span></div>
    <a class="examhero zoomin" href="#/exam">
      <div class="examtext">
        <p class="eyebrow">Ready to test yourself?</p>
        <h2>Mock exam</h2>
        <p>A full random exam with new stories and numbers every time, built like the real exam papers from 2024, 2025 and spring 2026. Get a score out of 100, feedback on every answer and full solutions.</p>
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

    <section class="panel dlall reveal" aria-labelledby="dlAllTitle">
      <div class="dlallico" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M5 3.5h9l5 5v12H5zM14 3.5v5h5M8.5 12.5l2.5 3 2.5-3M11 9v6.5M8 18.5h6"/></svg></div>
      <div class="dlalltext">
        <h2 id="dlAllTitle">Download my solved exercises</h2>
        <p class="muted small">One Excel file with a tab for each exercise you have solved: the question, your own spreadsheet with all your calculations, your answers, the full solution, your notes, and the formulas and tips to use next time.</p>
      </div>
      <button type="button" class="btn primary" id="dlAllBtn" ${totalDone ? '' : 'disabled'}>${totalDone ? `↓ Download Excel (${totalDone} exercise${totalDone === 1 ? '' : 's'})` : 'Solve an exercise first'}</button>
    </section>

    <section class="gallery reveal" aria-label="What you get">
      <div class="sechead"><h2>What you get</h2><span class="muted small">Swipe, drag or use the arrows</span></div>
      <div class="gtrack" tabindex="0">${GALLERY.map((g, i) => `<article class="gcard g${i}" aria-roledescription="slide" aria-label="${i + 1} of ${GALLERY.length}">
        <p class="eyebrow">${g.k}</p><h3>${g.t}</h3><p class="gtext">${g.p}</p><div class="gvis" aria-hidden="true">${g.v}</div>
      </article>`).join('')}</div>
      <div class="gnav"><button class="gbtn gprev" aria-label="Previous">‹</button><div class="gdots">${GALLERY.map((_, i) => `<button aria-label="Show ${i + 1}"${i ? '' : ' class="on"'}></button>`).join('')}</div><button class="gbtn gnext" aria-label="Next">›</button></div>
    </section>

    <section class="lbhome reveal" aria-label="Leaderboard"><div class="lbin"></div></section>
  `));
  // the ? next to the study exam button opens a short note on mock exam vs study exam
  const diff = document.getElementById('examDiff'), diffBtn = document.getElementById('examDiffBtn');
  const setDiff = (on) => { diff.hidden = !on; diffBtn.setAttribute('aria-expanded', String(on)); diffBtn.classList.toggle('on', on); };
  diffBtn.onclick = () => setDiff(diff.hidden);
  document.getElementById('examDiffX').onclick = () => { setDiff(false); diffBtn.focus(); };
  const dlAll = document.getElementById('dlAllBtn');
  dlAll.onclick = async () => {
    dlAll.disabled = true;
    try {
      const { downloadAllWorkbook } = await lazy('export');
      const res = await downloadAllWorkbook(LECTURES, { progress, state, done: doneWork, notes });
      toast(res.exercises ? `Downloaded ${res.exercises} exercise${res.exercises === 1 ? '' : 's'}. Open the file in Excel, Numbers or Google Sheets.` : 'Solve an exercise first, then you can download it.');
    } catch (_) { toast('Sorry, the download did not work. Try again.'); }
    dlAll.disabled = false;
  };
  wireHomeMotion();
}

// ---------- start page: choose a course ----------
function renderCourses() {
  setTitle('');
  // Before the lectures have loaded, the card uses the counts saved in courses.js and the solved marks saved in this browser.
  const fin = COURSES.find((c) => c.id === 'finance');
  const total = courseLoaded ? LECTURES.reduce((a, l) => a + (lectureStats(l)?.total || 0), 0) : fin.types;
  const done = courseLoaded ? LECTURES.reduce((a, l) => a + (lectureStats(l)?.done || 0), 0) : Math.min(total, Object.values(progress).filter((v) => v && v.solved).length);
  const last = activity.last;
  const stats = {
    finance: { frac: done / total, line: `${courseLoaded ? LECTURES.length : fin.lectures} lectures · ${total} exercise types · mock exam`, prog: done ? `${done} of ${total} solved` : '', cont: last && safeHash(last.hash) ? last : null },
  };
  app.innerHTML = '';
  app.appendChild(h(`
    <section class="hero coursehero">
      <p class="eyebrow">${esc(SITE.name)}</p>
      <h1>Choose your course</h1>
      <p class="lead">Pick a course to start practising. Every exercise gets new numbers each time, and your progress is saved in this browser.</p>
    </section>
    <section class="coursegrid" aria-label="Courses">
      ${COURSES.map((c) => {
        const st = stats[c.id];
        const soon = c.status !== 'live';
        const inner = `
          <div class="cardtop"><span class="pill ${soon ? 'soonpill' : ''}">${soon ? 'Coming soon' : esc(c.module)}</span>${!soon && st ? ring(st.frac, { size: 44, w: 4 }) : ''}</div>
          <h2 class="coursename">${esc(c.name)}</h2>
          <p class="cardmeta">${esc(c.blurb)}</p>
          ${!soon && st ? `<p class="cardmeta courseline">${esc(st.line)}${st.prog ? ` · <b>${esc(st.prog)}</b>` : ''}</p>` : ''}
          ${soon ? '' : `<span class="btn primary coursego">${st?.cont ? 'Continue' : 'Open course'} →</span>`}`;
        return soon
          ? `<div class="card course soon s-${esc(c.sprout)}" aria-disabled="true">${inner}</div>`
          : `<a class="card course s-${esc(c.sprout)}" href="${c.home}">${inner}</a>`;
      }).join('')}
    </section>
    ${stats.finance.cont ? `<a class="contcard coursecont" href="${esc(safeHash(stats.finance.cont.hash))}"><span class="muted small">Pick up where you left off in Finance</span><b>${esc(stats.finance.cont.title)}</b><span class="muted small">${esc(stats.finance.cont.sub || '')}</span><span class="arrow">→</span></a>` : ''}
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
    <nav class="crumbs"><a href="#/finance">Finance</a> <span>/</span> Lecture ${l.n}</nav>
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
        ${t.best && Object.keys(t.best).length ? `<p class="small">Best: ${TEST_SIZES.filter((n) => t.best[n] != null).map((n) => `${n} questions <b>${+t.best[n] || 0}%</b>`).join(' · ')}</p>` : ''}
      </div>
      <div class="testbtns">
        ${TEST_SIZES.map((n) => `<button class="testbtn" data-n="${n}"><span class="big">${n}</span><span class="lbl">${n === 3 ? 'Quick' : n === 5 ? 'Standard' : 'Long'}</span></button>`).join('')}
      </div>
      ${cur ? `<a class="btn ghost resume" href="#/l/${l.n}/test">Resume your test (question ${(+cur.i || 0) + 1} of ${+cur.items?.length || 0})</a>` : ''}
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
          ${notes[key(l, e)] ? '<span class="exnote" title="You have notes here" aria-label="You have notes here">✎</span>' : ''}
          <span class="exstat">${pr.solved ? `solved ${+pr.correct || 0}×` : pr.tries ? `${+pr.tries || 0} ${pr.tries === 1 ? 'try' : 'tries'}` : ''}</span>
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
  app.querySelectorAll('.dlbtn').forEach((b) => b.onclick = async () => {
    try { const { downloadLectureWorkbook } = await lazy('export'); await downloadLectureWorkbook(l, { progress, state, tests }); }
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
    <nav class="crumbs"><a href="#/finance">Finance</a> <span>/</span> <a href="#/l/${l.n}">Lecture ${l.n}</a> <span>/</span> Test</nav>
    <div class="exhead">
      <div><p class="eyebrow">Test · question ${t.i + 1} of ${t.items.length}</p><h1>${esc(e.title)}</h1></div>
      <div class="exbtns"><button class="btn ghost" id="recapBtn">Formulas</button><button class="btn ghost" id="quitBtn">End test</button></div>
    </div>
    ${dotsHTML(t)}
    ${questionHTML(ex, item.inputs)}
    <p class="reportrow">${reportButton()}</p>
    ${feedbackBar(`<button class="btn primary big" id="checkBtn">Submit answer</button><button class="btn primary big hidden" id="nextBtn">${last ? 'See my score →' : 'Next question →'}</button>`)}
    <dialog id="recapDlg"><div class="dlghead"><b>Lecture ${l.n} formulas</b><button class="btn small ghost" id="closeDlg">Close</button></div><div class="recapbody">${l.recap}</div></dialog>
  `));
  document.body.classList.add('hasbar');
  setFeedback('', 'One try per question', '<span class="kbd">Enter ↵</span> submits. Hints are allowed, and counted.');

  const q = wireQuestion(ex, item, persist, { lec: l.n, id: e.id });
  document.getElementById('reportBtn').onclick = () => openReport(`Lecture ${l.n} test · ${e.title} (${e.id})`, item.seed);
  const checkBtn = document.getElementById('checkBtn');
  const nextBtn = document.getElementById('nextBtn');
  const lock = (fresh) => {
    q.inputs.forEach((i) => (i.disabled = true));
    app.querySelectorAll('.cellbtn').forEach((b) => (b.disabled = true));
    checkBtn.classList.add('hidden'); nextBtn.classList.remove('hidden');
    document.getElementById('solution').classList.remove('hidden');
    const s = item.result;
    if (s.score === 1) setFeedback('ok', pick(PRAISE), 'Full marks on this one. The worked solution is under your answers.');
    else setFeedback('bad', `${s.right} of ${s.total} correct`, 'Read the worked solution under your answers, then go on.');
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
  const toggleF = wireFormulas(l);
  pageKeys = { f: toggleF, h: () => document.querySelector('#hints .hint.closed:not([disabled])')?.click() };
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
    const k = `${l.id}/${it.id}`;
    const p = progress[k] = progress[k] || { tries: 0, correct: 0, solved: false };
    if (it.result && it.result.score === 1) { p.tries++; p.correct++; p.solved = true; p.last = Date.now(); saveSolvedWork(k, it, 'test'); }
    else if (it.result) { p.tries++; p.missed = Date.now(); } // comes back in Review
  });
  save(PKEY, progress);
}

function renderTestResult(l, t) {
  setTitle(`Lecture ${l.n} test result`);
  // a saved test can come from a backup file: make sure its numbers are numbers before they are shown
  t.pct = +t.pct || 0; t.size = +t.size || 0; t.points = +t.points || 0;
  t.items.forEach((it) => { const r = it.result; if (r) { r.right = +r.right || 0; r.total = +r.total || 0; r.hints = +r.hints || 0; } });
  const full = t.items.filter((it) => it.result?.score === 1).length;
  const msg = t.pct >= 90 ? 'You are ready for this lecture.' : t.pct >= 70 ? 'Practise the ones you missed, then try a longer test.' : t.pct >= 40 ? 'Go through the solutions and practise the weak types.' : 'Start with the formula recap and practise the types one by one.';
  app.innerHTML = '';
  app.appendChild(h(`
    <nav class="crumbs"><a href="#/finance">Finance</a> <span>/</span> <a href="#/l/${l.n}">Lecture ${l.n}</a> <span>/</span> Test result</nav>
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

// ---------- my notes: a private notepad under each exercise type ----------
const NOTE_MAX = 5000;
function notesHTML(k) {
  const t = notes[k]?.t || '';
  return `<details class="panel notes" id="notes" ${t ? 'open' : ''}>
    <summary><span class="notesico" aria-hidden="true">✎</span> My notes <span class="muted small notestate" id="noteState">${t ? 'Saved' : 'Only you can see these'}</span></summary>
    <textarea id="noteText" rows="5" maxlength="${NOTE_MAX}" spellcheck="true" aria-label="My notes for this exercise" placeholder="Write anything that helps you. For example: which formula to use, a trick to remember, or where you went wrong last time.">${esc(t)}</textarea>
    <p class="muted small notehelp">Saves by itself in this browser and stays when you get new numbers. Use <b>Save backup</b> in Settings to take your notes to another device. Drag any corner ⤡ of this card to make the box bigger.</p>
  </details>`;
}
function wireNotes(k) {
  const ta = document.getElementById('noteText'), stEl = document.getElementById('noteState');
  if (!ta) return;
  let timer;
  const store = () => {
    clearTimeout(timer);
    if (!ta.isConnected) return; // this exercise is no longer on screen: an old copy must not overwrite newer notes
    const t = ta.value.replace(/\s+$/, '');
    if (t) notes[k] = { t, at: Date.now() }; else delete notes[k];
    save(NKEY, notes);
    stEl.textContent = t ? 'Saved' : 'Only you can see these';
  };
  ta.addEventListener('input', () => { stEl.textContent = 'Saving…'; clearTimeout(timer); timer = setTimeout(store, 400); });
  ta.addEventListener('blur', store);
  window.addEventListener('pagehide', store, { once: true });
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
    <nav class="crumbs"><a href="#/finance">Finance</a> <span>/</span> <a href="#/l/${l.n}">Lecture ${l.n}</a> <span>/</span> ${esc(e.title)}</nav>
    <div class="exhead">
      <div><p class="eyebrow">${esc(e.ch)} · exercise ${idx + 1} of ${l.exercises.length} · <span class="lvchip lv${mastery(progress[k]).lv}">${mastery(progress[k]).name}</span></p><h1>${esc(e.title)}</h1></div>
      <div class="exbtns">
        <a class="btn ghost iconish ${idx ? '' : 'off'}" ${idx ? `href="#/l/${l.n}/${l.exercises[idx - 1].id}"` : ''} title="Previous exercise ( [ )" aria-label="Previous exercise">←</a>
        <a class="btn ghost iconish ${nextEx ? '' : 'off'}" ${nextEx ? `href="#/l/${l.n}/${nextEx.id}"` : ''} title="Next exercise ( ] )" aria-label="Next exercise">→</a>
        <button class="btn ghost" id="recapBtn" title="Formulas (F)">Formulas</button>
        <button class="btn ghost" id="newBtn" title="New numbers (N)">↻ New numbers</button>
        <button class="btn ghost" id="dlBtn" title="Download this exercise as an Excel file: your spreadsheet with its formulas, the question, your answers, your notes and the solution">↓ Download</button>
      </div>
    </div>
    <nav class="lecpath" aria-label="Exercises in this lecture">${l.exercises.map((x, i) => `<a href="#/l/${l.n}/${x.id}" class="lv${lvs[i]} ${x === e ? 'cur' : ''}" title="${esc(x.title)}"></a>`).join('')}</nav>
    ${questionHTML(ex, st.inputs, notesHTML(k))}
    <p class="reportrow">${reportButton()}</p>
    ${feedbackBar(`<button class="btn ghost big" id="solBtn" title="Show solution (S)">Show solution</button><button class="btn primary big" id="checkBtn">Check</button>${nextEx ? `<a class="btn primary big hidden" id="goNext" href="#/l/${l.n}/${nextEx.id}">Next exercise →</a>` : `<a class="btn primary big hidden" id="goNext" href="#/l/${l.n}">Back to lecture →</a>`}`)}
    <dialog id="recapDlg"><div class="dlghead"><b>Lecture ${l.n} formulas</b><button class="btn small ghost" id="closeDlg">Close</button></div><div class="recapbody">${l.recap}</div></dialog>
  `));
  document.body.classList.add('hasbar');

  const q = wireQuestion(ex, st, persist, { lec: l.n, id: e.id });
  const goNext = document.getElementById('goNext'), checkBtn = document.getElementById('checkBtn'), solBtn = document.getElementById('solBtn');
  const check = () => {
    const res = q.grade();
    const allOk = res.every((r) => r.ok);
    const p = progress[k] = progress[k] || { tries: 0, correct: 0, solved: false };
    p.tries++;
    if (allOk) {
      let goal = false;
      if (!st.counted) { p.correct++; st.counted = true; persist(); goal = recordSolve(); }
      const wasLv = mastery(p).lv;
      p.solved = true; p.last = Date.now();
      saveSolvedWork(k, state[k] || st, 'practice');
      const m = mastery(p);
      if (m.lv === 3 && wasLv < 3) setTimeout(() => toast(`${LEAF} <b>Mastered:</b> ${esc(e.title)}`), 400);
      if (goal) setTimeout(() => toast(`<b>Daily goal reached!</b> ${streak()} day streak.`), 900);
      setFeedback('ok', goal ? 'Daily goal reached!' : pick(PRAISE), `${m.lv === 3 ? 'Mastered. ' : ''}Solved ${+p.correct || 0}× so far. Try <a href="#" id="again">new numbers</a> to lock it in${nextEx ? ', or press Enter to move on' : ''}.`);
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
  document.getElementById('reportBtn').onclick = () => openReport(`Lecture ${l.n} · ${e.title} (${e.id})`, st.seed);
  wireNotes(k);
  document.getElementById('dlBtn').onclick = async () => {
    try {
      const { downloadExerciseWorkbook } = await lazy('export');
      const ta = document.getElementById('noteText');
      await downloadExerciseWorkbook(l, e, ex, state[k] || st, ta ? ta.value : (notes[k]?.t || ''));
      toast('Downloaded. Open the file in Excel, Numbers or Google Sheets.');
    } catch (_) { toast('Sorry, the download did not work. Try again.'); }
  };
  const toggleF = wireFormulas(l);
  // practice exercises open with the formulas already showing, where there is room beside the exercise
  if (window.matchMedia('(min-width: 1200px)').matches) toggleF(true);
  const prevEx = l.exercises[idx - 1];
  pageKeys = {
    f: toggleF, n: newNumbers, s: () => solBtn.click(),
    h: () => { const b = document.querySelector('#hints .hint.closed:not([disabled])'); if (b) { b.click(); const op = document.querySelectorAll('#hints .hint.open'); (op[op.length - 1] || document.getElementById('hints')).scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } },
    '[': () => { if (prevEx) location.hash = `#/l/${l.n}/${prevEx.id}`; },
    ']': () => { if (nextEx) location.hash = `#/l/${l.n}/${nextEx.id}`; },
  };
}


// ================= quality of life =================
const ALL = () => LECTURES.flatMap((l) => l.exercises.map((e, i) => ({ l, e, i, k: key(l, e) })));
const DAY = 86400000;

// ----- weak spots and review: things to come back to, like the review queue in learning apps -----
// 1. tried but never solved, 2. missed in a test since the last solve, 3. solved but not practised for a while (spaced review)
function reviewQueue() {
  const now = Date.now(), out = [];
  ALL().forEach((x) => {
    const p = progress[x.k];
    if (!p || !p.tries) return;
    if (!p.solved) out.push({ ...x, why: 'Not solved yet', w: 3 });
    else if (p.missed && p.missed > (p.last || 0)) out.push({ ...x, why: 'Missed in a test', w: 2 });
    else if (p.last && (p.correct || 0) < MASTER_AT + 2 && now - p.last > (p.correct >= MASTER_AT ? 7 : 3) * DAY) out.push({ ...x, why: `Last solved ${Math.round((now - p.last) / DAY)} days ago`, w: 1 });
  });
  return out.sort((a, b) => b.w - a.w);
}
function surprise() {
  // mixed practice across lectures: prefer review items, then unsolved types, then anything
  const q = reviewQueue();
  const pool = q.length ? q : ALL().filter((x) => !progress[x.k]?.solved);
  const pickFrom = pool.length ? pool : ALL();
  const x = pickFrom[Math.floor(Math.random() * Math.min(pickFrom.length, q.length ? 5 : pickFrom.length))];
  return `#/l/${x.l.n}/${x.e.id}`;
}

// ----- toast -----
function toast(html, ms = 3200) {
  let box = document.getElementById('toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.className = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
  const t = document.createElement('div');
  t.className = 'toast'; t.innerHTML = html;
  box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms);
}

// ----- search palette (Ctrl+K or /) -----
function openSearch() {
  if (document.getElementById('palette')) return;
  if (!courseLoaded) { loadCourse().then(openSearch, () => toast('The course could not load. Check your internet.')); return; }
  const items = [
    { t: 'Mock exam', s: 'A full random exam with a score', href: '#/exam', g: 'Go to' },
    { t: 'Study exam', s: 'A full exam with hints, formulas, Check and solutions', href: '#/exam/study', g: 'Go to' },
    { t: 'Surprise me', s: 'A random exercise, weak spots first', href: null, act: () => { location.hash = surprise(); }, g: 'Go to' },
    { t: 'All courses', s: 'The start page: choose a course', href: '#/', g: 'Go to' },
    { t: 'Finance home', s: 'Your path and today’s goal', href: '#/finance', g: 'Go to' },
    ...LECTURES.map((l) => ({ t: `Lecture ${l.n}: ${l.title}`, s: l.chapters, href: `#/l/${l.n}`, g: 'Lectures' })),
    ...ALL().map((x) => ({ t: x.e.title, s: `Lecture ${x.l.n} · ${x.e.ch} · ${mastery(progress[x.k]).name}`, href: `#/l/${x.l.n}/${x.e.id}`, g: 'Exercises' })),
  ];
  const wrap = document.createElement('div');
  wrap.id = 'palette'; wrap.className = 'palette';
  wrap.innerHTML = `<div class="palbox" role="dialog" aria-label="Search">
    <div class="palin"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
    <input id="palq" placeholder="Search exercises and lectures, e.g. NPV, bond, WACC" autocomplete="off"><span class="kbd">Esc</span></div>
    <div class="pallist" id="pallist"></div>
    <div class="palfoot"><span><span class="kbd">↑</span><span class="kbd">↓</span> move</span><span><span class="kbd">Enter ↵</span> open</span><span><span class="kbd">?</span> all shortcuts</span></div></div>`;
  document.body.appendChild(wrap);
  const q = wrap.querySelector('#palq'), list = wrap.querySelector('#pallist');
  let shown = [], idx = 0;
  const norm = (x) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const draw = () => {
    const words = norm(q.value).split(/\s+/).filter(Boolean);
    shown = items.filter((it) => { const hay = norm(it.t + ' ' + it.s); return words.every((w) => hay.includes(w)); }).slice(0, 40);
    idx = Math.min(idx, Math.max(0, shown.length - 1));
    let g = '';
    list.innerHTML = shown.length ? shown.map((it, i) => `${it.g !== g ? `<div class="palg">${(g = it.g)}</div>` : ''}<a class="palitem ${i === idx ? 'on' : ''}" data-i="${i}" ${it.href ? `href="${it.href}"` : 'href="#"'}><b>${esc(it.t)}</b><span>${esc(it.s)}</span></a>`).join('') : '<p class="muted small" style="padding:12px 16px">Nothing found. Try another word.</p>';
    list.querySelector('.palitem.on')?.scrollIntoView({ block: 'nearest' });
  };
  const close = () => wrap.remove();
  const go = (i) => { const it = shown[i]; if (!it) return; close(); if (it.act) it.act(); else location.hash = it.href; };
  q.addEventListener('input', () => { idx = 0; draw(); });
  q.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown') { idx = Math.min(idx + 1, shown.length - 1); draw(); ev.preventDefault(); }
    else if (ev.key === 'ArrowUp') { idx = Math.max(idx - 1, 0); draw(); ev.preventDefault(); }
    else if (ev.key === 'Enter') { go(idx); ev.preventDefault(); }
    else if (ev.key === 'Escape') close();
  });
  list.addEventListener('click', (ev) => { const a = ev.target.closest('.palitem'); if (a) { ev.preventDefault(); go(+a.dataset.i); } });
  wrap.addEventListener('mousedown', (ev) => { if (ev.target === wrap) close(); });
  draw(); q.focus();
}

// ----- shortcuts -----
const SHORTCUTS = [
  ['Ctrl K  or  /', 'Search exercises and lectures'],
  ['Enter', 'Check your answer, then go on'],
  ['H', 'Open the next hint'],
  ['N', 'New numbers'],
  ['S', 'Show the solution'],
  ['F', 'Formulas side panel'],
  ['[  and  ]', 'Previous / next exercise'],
  ['R', 'Surprise me: a random exercise'],
  ['D', 'Switch light / dark'],
  ['?', 'This list'],
];
function showShortcuts() {
  const d = document.getElementById('kbdDlg') || document.body.appendChild(Object.assign(document.createElement('dialog'), { id: 'kbdDlg', className: 'smalldlg' }));
  d.innerHTML = `<div class="dlghead"><b>Keyboard shortcuts</b><button class="btn small ghost" data-x="close">Close</button></div>
    <div class="kbdlist">${SHORTCUTS.map(([k, t]) => `<div><span>${k.split('  ').map((x) => /^(or|and)$/.test(x.trim()) ? `<i>${x.trim()}</i>` : `<span class="kbd">${x.trim()}</span>`).join(' ')}</span><span>${t}</span></div>`).join('')}</div>
    <p class="muted small">Letter shortcuts work when you are not typing in a box.</p>`;
  d.querySelector('[data-x="close"]').onclick = () => d.close();
  if (!d.open) d.showModal();
}
const typing = (el) => el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
// page-specific actions, set by the exercise page
let pageKeys = {};
const modalOpen = () => { try { return !!document.querySelector('dialog[open]:modal'); } catch (_) { return [...document.querySelectorAll('dialog[open]')].some((d) => !d.classList.contains('drawer')); } };
document.addEventListener('keydown', (ev) => {
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); openSearch(); return; }
  if (ev.ctrlKey || ev.metaKey || ev.altKey || typing(ev.target) || modalOpen() || document.getElementById('palette')) return;
  const k = ev.key;
  if (k === '/') { ev.preventDefault(); openSearch(); }
  else if (k === '?') showShortcuts();
  else if (k === 'r' || k === 'R') loadCourse().then(() => { location.hash = surprise(); }, () => {});
  else if (k === 'd' || k === 'D') document.getElementById('themeBtn')?.click();
  else if (pageKeys[k.toLowerCase()] || pageKeys[k]) { ev.preventDefault(); (pageKeys[k] || pageKeys[k.toLowerCase()])(); }
});

// ----- formulas as a side panel (the spreadsheet stays usable) -----
function wireFormulas(l) {
  const dlg = document.getElementById('recapDlg');
  dlg.classList.add('drawer');
  const toggle = (quiet) => { if (dlg.open) dlg.close(); else { const was = document.activeElement; dlg.show(); dlg.scrollTop = 0; if (quiet !== true) document.getElementById('closeDlg').focus({ preventScroll: true }); else if (was && was !== document.body) was.focus({ preventScroll: true }); else document.activeElement?.blur(); document.body.classList.add('drawer-open'); } };
  dlg.addEventListener('close', () => document.body.classList.remove('drawer-open'));
  dlg.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') dlg.close(); });
  document.getElementById('recapBtn').onclick = toggle;
  document.getElementById('closeDlg').onclick = () => dlg.close();
  return toggle;
}

// ----- settings: daily goal, backup and restore, reset -----
const STORE_KEYS = ['rfl-progress-v1', 'rfl-state-v1', 'rfl-tests-v1', 'rfl-exam-v1', 'rfl-activity-v1', 'rfl-theme', 'rfl-lb-v1', 'rfl-notes-v1', 'rfl-done-v1'];
function openSettings() {
  const d = document.getElementById('setDlg') || document.body.appendChild(Object.assign(document.createElement('dialog'), { id: 'setDlg', className: 'smalldlg' }));
  const g = GOAL();
  d.innerHTML = `<div class="dlghead"><b>Settings</b><button class="btn small ghost" data-x="close">Close</button></div>
    <h3>Daily goal</h3>
    <p class="muted small">How many exercises do you want to solve each day?</p>
    <div class="seg">${[1, 3, 5, 10].map((n) => `<button class="${n === g ? 'on' : ''}" data-goal="${n}">${n}<span>${n === 1 ? 'Casual' : n === 3 ? 'Regular' : n === 5 ? 'Serious' : 'Exam week'}</span></button>`).join('')}</div>
    <h3>Theme</h3>
    <div class="checkrow" style="margin-top:0"><button class="btn ghost" data-x="theme">Switch light / dark</button></div>
    <h3>Your progress</h3>
    <p class="muted small">Progress and your notes live in this browser only. Save a backup file to move it to another computer or phone, then load it there.</p>
    <div class="checkrow"><button class="btn ghost" data-x="export">↓ Save backup</button><label class="btn ghost">↑ Load backup<input type="file" accept=".json,application/json" hidden data-x="import"></label><button class="btn ghost danger" data-x="reset">Reset everything</button></div>
    ${lbEnabled() ? '<p class="muted small">Reset does not touch the leaderboard. To leave it, use <b>Remove me</b> below.</p>' : ''}
    ${lbSettingsHTML()}
    <h3>Privacy</h3>
    <p class="muted small">No account, no cookies, no tracking. <a href="#/privacy" data-x="close">Read the privacy note</a>.</p>
    <h3>Shortcuts</h3>
    <p class="muted small">Press <span class="kbd">?</span> anywhere to see all keyboard shortcuts, and <span class="kbd">Ctrl K</span> to search.</p>`;
  d.onclick = (ev) => {
    const b = ev.target.closest('[data-goal],[data-x]');
    if (!b) return;
    if (b.dataset.goal) { activity.goal = +b.dataset.goal; save(AKEY, activity); updateTopbar(); openSettings(); if (location.hash === '#/finance') renderHome(); toast(`Daily goal set to <b>${b.dataset.goal}</b> exercise${b.dataset.goal === '1' ? '' : 's'}.`); }
    else if (b.dataset.x === 'close') d.close();
    else if (b.dataset.x === 'lbremove') return;
    else if (b.dataset.x === 'theme') document.getElementById('themeBtn')?.click();
    else if (b.dataset.x === 'export') {
      const data = { app: 'study-greenhouse', version: 1, saved: new Date().toISOString(), data: Object.fromEntries(STORE_KEYS.map((k) => [k, localStorage.getItem(k)])) };
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
      a.download = `study-greenhouse-backup-${dayKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } else if (b.dataset.x === 'reset') {
      if (!window.confirm('Delete all your progress, notes, tests, exams and streak in this browser? This cannot be undone. Save a backup first if you might want it back.')) return;
      STORE_KEYS.filter((k) => k !== 'rfl-theme' && k !== 'rfl-lb-v1').forEach((k) => localStorage.removeItem(k));
      try { indexedDB.deleteDatabase('rfl-pics'); } catch (_) {} // pictures on the sheets
      location.hash = '#/'; setTimeout(() => location.reload(), 150);
    }
  };
  d.querySelector('[data-x="import"]').onchange = async (ev) => {
    const f = ev.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!['study-greenhouse', 'ruc-finance-lab'].includes(j.app) || !j.data) throw new Error('not ours');
      if (!window.confirm(`Load the backup from ${new Date(j.saved).toLocaleString('en-GB')}? It replaces the progress in this browser.`)) return;
      // only our own keys, and only values of the right shape, are taken from the file
      const okValue = (k, v) => typeof v === 'string' && v.length < 5e6 && (k === 'rfl-theme' ? ['light', 'dark'].includes(v) : (() => { const o = JSON.parse(v); return o && typeof o === 'object' && !Array.isArray(o); })());
      const entries = Object.entries(j.data).filter(([k]) => STORE_KEYS.includes(k));
      entries.forEach(([k, v]) => { if (v != null && !okValue(k, v)) throw new Error('bad value'); });
      entries.forEach(([k, v]) => { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); });
      location.reload();
    } catch (_) { window.alert('That file is not a backup from this site.'); }
  };
  wireLbSettings(d, { rerender: openSettings, toast, after: () => { if (/^#\/leaderboard/.test(location.hash)) route(); } });
  if (!d.open) d.showModal();
}

// ---------- router ----------
function route() {
  document.body.classList.remove('hasbar');
  document.documentElement.classList.remove('workview'); app.style.removeProperty('--workh'); app.style.removeProperty('--lw');
  document.onkeydown = null;
  pageKeys = {};
  document.body.classList.remove('drawer-open');
  document.getElementById('palette')?.remove();
  updateTopbar();
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  // the greenhouse is bright while browsing and calms down while you work on an exercise, a test or the exam
  document.documentElement.classList.toggle('gh-calm', (parts[0] === 'l' && !!parts[2]) || parts[0] === 'exam');
  syncCritters();
  document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.nav === ({ exam: 'exam', leaderboard: 'leaderboard' }[parts[0]] || 'learn')));
  if (!courseLoaded && needsCourse(location.hash)) {
    // the lectures are still on their way (first visit straight into the course): draw the page as soon as they arrive
    const want = location.hash;
    const slow = setTimeout(() => { if (!courseLoaded && location.hash === want) app.innerHTML = '<p class="muted">Loading the course…</p>'; }, 500);
    loadCourse().then(() => { clearTimeout(slow); if (location.hash === want) { route(); moveNavPill(false); } })
      .catch(() => { clearTimeout(slow); if (location.hash === want) app.innerHTML = '<p>Sorry, the course could not load. Check your internet and reload the page.</p>'; });
    return;
  }
  if (parts[0] === 'l') {
    const l = LECTURES.find((x) => String(x.n) === parts[1] && x.exercises);
    if (l) {
      if (parts[2] === 'test') return renderTest(l);
      const e = parts[2] && l.exercises.find((x) => x.id === parts[2]);
      if (e) return renderExercise(l, e);
      return renderLecture(l);
    }
  }
  if (parts[0] === 'exam') {
    const want = location.hash;
    const study = parts[1] === 'study';
    if (!lazyDone.exam) app.innerHTML = `<p>Loading the ${study ? 'study' : 'mock'} exam…</p>`;
    const recaps = Object.fromEntries(LECTURES.map((l) => [l.n, l.recap]));
    return lazy('exam').then(({ renderExam }) => { if (location.hash === want) renderExam(app, { gradeOne, setTitle, study, recaps, notesHTML, wireNotes }); })
      .catch(() => { app.innerHTML = '<p>Sorry, the mock exam could not load. Check your internet and reload the page.</p>'; });
  }
  if (parts[0] === 'leaderboard') return renderLeaderboard(app, { setTitle, toast, openSettings });
  if (parts[0] === 'privacy') return renderPrivacy(app, { setTitle });
  if (parts[0] === 'finance') return renderHome();
  renderCourses();
}
// light / dark theme (follows the system until the student picks one)
document.getElementById('searchBtn')?.addEventListener('click', openSearch);
document.getElementById('setBtn')?.addEventListener('click', openSettings);
document.getElementById('topstats')?.addEventListener('click', (ev) => { if (ev.target.closest('.goalchip')) openSettings(); });
// pause / play all movement (falling leaves, animals, page slides, scroll effects); the choice is remembered
function syncMotionBtn() {
  const b = document.getElementById('motionBtn'); if (!b) return;
  const off = document.documentElement.classList.contains('nomotion');
  b.setAttribute('aria-pressed', off ? 'true' : 'false');
  b.title = off ? 'Animations are off. Click to turn them on' : 'Stop all animations';
  b.setAttribute('aria-label', b.title);
}
document.getElementById('motionBtn')?.addEventListener('click', () => {
  const off = !document.documentElement.classList.contains('nomotion');
  document.documentElement.classList.toggle('nomotion', off);
  try { localStorage.setItem('rfl-motion', off ? 'off' : 'on'); } catch (_) {}
  syncMotionBtn();
  toast(off ? 'Animations are off' : 'Animations are on');
  // no page reload: the animals glide to a stop or start again, and the home page effects follow the switch
  syncCritters();
  const still = reduceMotion() || !('IntersectionObserver' in window);
  document.documentElement.classList.toggle('still', still);
  homeFx.on = !still && !!homeFx.hero?.isConnected;
  if (still) app.querySelectorAll('.reveal').forEach((e) => e.classList.add('in')); else if (homeFx.on) homeTick();
});
syncMotionBtn();
const PET_SKIP = 'a,button,input,textarea,select,label,summary,dialog,[contenteditable],.card,.topbar,.fbbar,table,p,h1,h2,h3,h4,li,img,svg:not(.gh-critters)';
// always on (Filip): a click on an animal in the background makes it react
const petOn = () => true;
const petTarget = (ev) => (petOn() && !ev.target.closest?.(PET_SKIP) ? animalAt(ev.clientX, ev.clientY) : null);
let petHoverQ = false;
document.addEventListener('pointermove', (ev) => {
  if (!petOn() || petHoverQ) return;
  petHoverQ = true;
  requestAnimationFrame(() => { petHoverQ = false; document.documentElement.classList.toggle('ghpet-hover', !!petTarget(ev) && animalsMoving()); });
}, { passive: true });
// a double or triple click on an animal must not select the page text next to it (that opened Google Translate's
// pop-up in Filip's Chrome), so a press on an animal never starts a text selection
document.addEventListener('mousedown', (ev) => { if (ev.button === 0 && petTarget(ev)) ev.preventDefault(); });
// quick double or triple clicks (on buttons, labels, headings, the greenhouse around the page...) must not select
// text either: Chrome then shows Google Translate's pop-up (Filip). A double or triple click only selects words in
// the text people read and copy: the problem, answers boxes, hints, solutions, notes, formulas and the spreadsheet.
// Selecting by dragging still works everywhere.
const READ_TEXT = 'input,textarea,select,[contenteditable],table.grid,.problem,.fb,.hints,.solution,.notes,.recapbody,.examsol,.model,.qt,.revwhy,.vfb,.vhints,.prose,code';
document.addEventListener('mousedown', (ev) => {
  if (ev.button !== 0 || ev.detail < 2) return;
  const t = ev.target.nodeType === 1 ? ev.target : ev.target.parentElement;
  if (!t?.closest?.(READ_TEXT)) ev.preventDefault();
});
// the same while the pointer is swollen from a bee sting: no text selection anywhere until it is over (CSS does the
// rest; this also catches browsers that start a word selection on a double click anyway)
document.addEventListener('selectstart', (ev) => { if (document.documentElement.classList.contains('gh-nosel') && !ev.target.closest?.('input,textarea')) ev.preventDefault(); });
document.addEventListener('click', (ev) => {
  const el = petTarget(ev); if (!el) return;
  if (document.documentElement.classList.contains('nomotion')) { toast('Turn the animations on (▶) to play with the animals.'); return; }
  playWithAnimal(el, ev.clientX, ev.clientY, ev.pointerType === 'touch');
});
document.getElementById('themeBtn')?.addEventListener('click', () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('rfl-theme', root.dataset.theme); } catch (_) {}
});
// ---------- Apple-style motion: pages slide in the direction you move, a pill slides under the active tab ----------
// motion is off when the system asks for it, or when the student pressed the pause button in the top bar
const reduceMotion = () => document.documentElement.classList.contains('nomotion') || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const TAB_ORDER = { learn: 0, exam: 1, leaderboard: 2, privacy: 3 };
// depth: start page 0, a course home 1, a lecture 2, an exercise 3 (pages slide forward as you go deeper)
function place(hash) {
  const p = (hash || '').replace(/^#\/?/, '').split('/').filter(Boolean);
  const tab = { exam: 'exam', leaderboard: 'leaderboard', privacy: 'privacy' }[p[0]] || 'learn';
  const depth = p[0] === 'l' ? (p[2] ? 3 : 2) : p[0] ? 1 : 0;
  return { tab, depth };
}
function moveNavPill(animate = true) {
  const nav = document.querySelector('.nav'); if (!nav) return;
  let pill = nav.querySelector('.navpill');
  if (!pill) { pill = document.createElement('span'); pill.className = 'navpill'; pill.setAttribute('aria-hidden', 'true'); nav.prepend(pill); }
  const on = nav.querySelector('a.on');
  if (!on) { pill.style.opacity = 0; return; }
  if (!animate) pill.style.transition = 'none';
  pill.style.opacity = 1;
  pill.style.width = on.offsetWidth + 'px';
  pill.style.transform = `translateX(${on.offsetLeft - 4}px)`;
  if (!animate) { pill.offsetWidth; pill.style.transition = ''; }
}
let lastHash = location.hash;
function navigate() {
  // a click into the course before its files have arrived: wait for them, then slide to the page as usual
  if (!courseLoaded && needsCourse(location.hash)) { const want = location.hash; loadCourse().then(() => { if (location.hash === want) navigate(); }, () => { if (location.hash === want) route(); }); return; }
  const a = place(lastHash), b = place(location.hash);
  lastHash = location.hash;
  const dir = b.tab !== a.tab ? (TAB_ORDER[b.tab] > TAB_ORDER[a.tab] ? 'fwd' : 'back') : b.depth > a.depth ? 'fwd' : b.depth < a.depth ? 'back' : 'same';
  document.documentElement.dataset.dir = dir;
  const run = () => { route(); window.scrollTo(0, 0); moveNavPill(true); };
  if (reduceMotion()) return run();
  // Only the page content animates. The background, top bar and bottom bar stay still.
  // (document.startViewTransition snapshots the whole window, which made the background and top bar blink on every click.)
  // The old page stays on screen as a lifeless copy that slides out while the new page slides in.
  document.querySelectorAll('.pgghost').forEach((g) => g.remove());
  let ghost = null;
  try {
    const r = app.getBoundingClientRect();
    if (app.childElementCount && r.bottom > 0) {
      ghost = document.createElement('div'); ghost.className = 'pgghost out-' + dir; ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true;
      const inner = app.cloneNode(true); inner.removeAttribute('id'); inner.className = 'pgghost-in';
      inner.querySelectorAll('.fbbar, dialog, .confetti').forEach((e) => e.remove());
      inner.querySelectorAll('[id]').forEach((e) => { e.dataset.gid = e.id; }); // ids stay for styling; the copy sits after <main>, so getElementById still finds the live page
      inner.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;margin:0;`;
      ghost.appendChild(inner);
    }
  } catch (_) { ghost = null; }
  run();
  if (ghost) { app.after(ghost); ghost.addEventListener('animationend', (ev) => { if (ev.target === ghost) ghost.remove(); }); setTimeout(() => ghost.remove(), 700); }
  app.classList.remove('enter-fwd', 'enter-back', 'enter-same'); void app.offsetWidth; app.classList.add('enter-' + dir);
  clearTimeout(navigate.t); navigate.t = setTimeout(() => app.classList.remove('enter-fwd', 'enter-back', 'enter-same'), 1000); // after the cards' own entrance would have ended
}
window.addEventListener('hashchange', navigate);
window.addEventListener('resize', () => moveNavPill(false));
document.fonts?.ready.then(() => moveNavPill(false));
// the top bar gets a hairline and soft shadow once the page scrolls under it
const topEl = document.querySelector('.top');
const onScroll = () => topEl?.classList.toggle('scrolled', window.scrollY > 4);
window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
// installable app with offline support
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
// a different greenhouse behind the page on every load (?scene=N shows layout N)
const sceneQ = new URLSearchParams(location.search).get('scene');
// The page itself is drawn first; the greenhouse follows one frame later, so the text shows a bit sooner.
route();
moveNavPill(false);
requestAnimationFrame(() => { try { mountGreenhouse(document.getElementById('greenhouse'), sceneQ === null ? undefined : +sceneQ); } catch (e) { console.warn(e); } });
// When the browser is idle, fetch the parts that load on demand, so they open at once later and also work offline.
// The lectures come first (one click away), then the mock exam and the other extras.
// The little plants on cards and buttons are fetched too, so they are already there when the next page slides in.
const SPROUTS = ['cactus', 'calathea', 'fern', 'ivy', 'monstera', 'moss', 'snake', 'sprout', 'succulent', 'trail', 'vine-corner'];
const warmUp = () => {
  SPROUTS.forEach((n) => { const im = new Image(); im.decoding = 'async'; im.src = `img/sprouts/${n}.svg`; });
  loadCourse().catch(() => {}).then(() => Object.keys(LAZY).forEach((k) => lazy(k).catch(() => {})));
};
// Pointing at a link (mouse over it, finger down on it, or Tab onto it) starts loading that page's files right away,
// so they are usually there before the click is over, even if the background loading above has not finished yet.
const hint = (ev) => {
  const a = ev.target.closest?.('a[href^="#/"]'); if (!a) return;
  const to = a.getAttribute('href');
  if (needsCourse(to)) loadCourse().catch(() => {});
  if (/^#\/exam/.test(to)) lazy('exam').catch(() => {});
};
['pointerover', 'touchstart', 'focusin'].forEach((t) => document.addEventListener(t, hint, { passive: true }));
if ('requestIdleCallback' in window) requestIdleCallback(warmUp, { timeout: 2000 }); else setTimeout(warmUp, 1000);
lbFlush(); // send points that were saved while offline
// js/boot.js brought the progress over from the old address: say so once.
try { if (sessionStorage.getItem('rfl-moved-toast')) { sessionStorage.removeItem('rfl-moved-toast'); setTimeout(() => toast(`${LEAF} Welcome to the new address! Your progress came with you.`, 5000), 600); } } catch (_) {}
