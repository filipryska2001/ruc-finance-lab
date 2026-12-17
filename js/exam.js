// Mock exam page: a new random exam every time, graded on hand-in.
import { newSeed, parseAnswer, fmtAnswer, esc } from './core.js';
import { SheetModel, SheetView } from './sheet.js';
import { wireLayout } from './layout.js';
import { buildExam } from './exam-problems.js';
import { openReport } from './report.js';
import { wireAnswer, answerFrom } from './ansfield.js';

const KEY = 'rfl-exam-v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
let store = load();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (_) {} };
const pad = (x) => String(x).padStart(2, '0');
const clock = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(t / 3600)}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`; };
const pts = (x) => (+x.toFixed(1)).toString();
const LETTERS = 'abcdefgh';
let timer = null;

// State of the running exam (store.cur):
//   seed, start (id of this attempt), elapsed (ms the clock has run, pauses not counted), paused, slide (index of the
//   problem on screen), hintsOpen { 'pi-qi': how many hints were opened }, inputs, mc, texts, marks, sheet, done.
const HINT_KIND = ['Where to start', 'How to set it up', 'The last step'];
const hintList = (x) => (Array.isArray(x && x.hints) ? x.hints.filter(Boolean).slice(0, 3) : []);

// Two kinds: the mock exam (#/exam: clock, no help until you hand in) and the study exam (#/exam/study: the same kind
// of exam, but with all the help of the practice exercises: hints, formulas, Check, Explain my mistake, solutions, notes).
// They are saved apart (store.cur / store.study), so a student can have one of each going.
export function renderExam(app, opts) {
  const { gradeOne, setTitle, study = false, recaps = {}, notesHTML, wireNotes } = opts;
  clearInterval(timer);
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content; };
  const S = study ? 'study' : 'cur', HK = study ? 'studyHistory' : 'history';
  const NAME = study ? 'Study exam' : 'Mock exam';
  const cur = store[S];
  const again = () => { renderExam(app, opts); window.scrollTo(0, 0); };
  setTitle(NAME);
  if (!cur) return renderStart();
  // exams saved by an older version only have a start time
  if (typeof cur.elapsed !== 'number') cur.elapsed = Math.max(0, Date.now() - (cur.start || Date.now()));
  cur.hintsOpen = cur.hintsOpen || {}; cur.inputs = cur.inputs || {}; cur.mc = cur.mc || {}; cur.texts = cur.texts || {}; cur.marks = cur.marks || {};
  return renderPaper();

  // ---------------------------------------------------------------- start screen
  function renderStart() {
    const hist = store[HK] || [];
    app.innerHTML = '';
    if (study) {
      app.appendChild(h(`
      <nav class="crumbs"><a href="#/finance">Finance</a><span>›</span><a href="#/exam">Mock exam</a><span>›</span>Study exam</nav>
      <section class="hero">
        <p class="eyebrow">Study exam</p>
        <h1>A full exam, with all the help switched on.</h1>
        <p class="lead">The same kind of exam as the mock exam, with new stories and numbers each time. But here you get all the help you know from the exercises, so you can learn while you go.</p>
      </section>
      <section class="panel howto">
        <h2>How it works</h2>
        <ol>
          <li>There is <b>no clock</b>. Take as long as you need.</li>
          <li>You see <b>one problem at a time</b>. Use <b>Back</b> and <b>Next</b>, or the numbers at the top, to move between them.</li>
          <li>Press <b>Check</b> under a problem at any time. You see right away which answers are right. If one is wrong, press <b>Explain my mistake</b> and it looks at your spreadsheet to find where it went wrong.</li>
          <li>Each question has up to <b>3 hints</b>. Open them one at a time. <b>Formulas</b> at the top shows the formulas you need for the problem on screen.</li>
          <li><b>Show solution</b> shows the full steps of a problem, and the key points for the "explain in your own words" parts.</li>
          <li>Write your own notes under the spreadsheet. They are saved for that type of problem, so you see them again next time.</li>
          <li>When you are done, press <b>Finish</b> on the last problem to see your score. Your score here is just for you. It is kept apart from your mock exam results.</li>
        </ol>
        <p><button class="btn primary" id="startBtn">Start study exam</button></p>
        <p class="muted small">Your study exam is saved in this browser, so you can close the page and continue later. Want the real feeling, with a clock and no help? Try the <a href="#/exam">mock exam</a>.</p>
      </section>
      ${hist.length ? `<section class="panel result examhist"><h3>Your earlier study exams</h3>
        ${hist.slice(0, 8).map((x) => `<div class="histrow hist4"><span>${esc(new Date(x.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }))}</span><span class="muted">${typeof x.hints === 'number' ? `${x.hints} hint${x.hints === 1 ? '' : 's'} used` : ''}</span><span class="muted">${typeof x.checks === 'number' ? `${x.checks} check${x.checks === 1 ? '' : 's'}` : ''}</span><b>${pts(x.score)} / 100</b></div>`).join('')}</section>` : ''}
      `));
      document.getElementById('startBtn').onclick = () => { store.study = { seed: newSeed(), start: Date.now(), elapsed: 0, slide: 0, hintsOpen: {}, inputs: {}, mc: {}, texts: {}, marks: {}, sheet: {}, checks: 0, shown: {} }; persist(); again(); };
      return;
    }
    app.appendChild(h(`
      <nav class="crumbs"><a href="#/finance">Finance</a><span>›</span>Mock exam</nav>
      <section class="hero">
        <p class="eyebrow">Mock exam</p>
        <h1>A full exam, new every time.</h1>
        <p class="lead">Four problems and 100 points, built like the real papers but with new stories and new numbers each time you start.</p>
      </section>
      <section class="panel howto">
        <h2>How it works</h2>
        <ol>
          <li>The real exam lasts <b>4 hours</b> and is open book. A clock counts up so you can see how you are doing, but nothing stops you at 4 hours. Press <b>Pause</b> when you need a break. The clock stops and the questions are hidden until you come back.</li>
          <li>You see <b>one problem at a time</b>. Use <b>Back</b> and <b>Next</b>, or the numbers at the top, to move between the problems. Your answers stay where they are.</li>
          <li>Some exams start with multiple-choice questions. The other problems are calculations around a small case, with sub-questions a), b), c) and the points for each.</li>
          <li>Type each answer as a number, or as a cell in the spreadsheet such as <code>C4</code>. Percentages can be typed as 7.12, 7.12% or 0.0712.</li>
          <li>Stuck? Each question has up to <b>3 hints</b>. Open them one at a time. They cost no points, but the result shows how many you used.</li>
          <li>The last part of each problem asks you to <b>explain in your own words</b>. Write your answer, and after you hand in you compare it with the key points and mark it yourself.</li>
          <li>You get no feedback until you press <b>Hand in exam</b> on the last problem. Then you see everything on one page: your score, what went wrong in each answer, all the hints, and the full solutions.</li>
        </ol>
        <p><button class="btn primary" id="startBtn">Start exam</button></p>
        <p class="muted small">Your exam is saved in this browser, so you can close the page and continue later.</p>
      </section>
      <section class="panel studyoffer">
        <div><h2>Want to practise with help first?</h2>
        <p>Try a <b>study exam</b>. It is the same kind of exam, but without a clock and with all the help from the exercises: hints, formulas, Check, Explain my mistake, solutions and your own notes.</p></div>
        <a class="btn" href="#/exam/study">Start a study exam →</a>
      </section>
      ${hist.length ? `<section class="panel result examhist"><h3>Your earlier exams</h3>
        ${hist.slice(0, 8).map((x) => `<div class="histrow hist4"><span>${esc(new Date(x.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }))}</span><span class="muted">${clock(x.elapsed || 0)}</span><span class="muted">${typeof x.hints === 'number' ? `${x.hints} hint${x.hints === 1 ? '' : 's'} used` : ''}</span><b>${pts(x.score)} / 100</b></div>`).join('')}</section>` : ''}
    `));
    document.getElementById('startBtn').onclick = () => { store.cur = { seed: newSeed(), start: Date.now(), elapsed: 0, paused: false, slide: 0, hintsOpen: {}, inputs: {}, mc: {}, texts: {}, marks: {}, sheet: {} }; persist(); again(); };
  }

  // ---------------------------------------------------------------- the paper (slides) and the result (one page)
  function renderPaper() {
    const exam = buildExam(cur.seed), done = !!cur.done, N = exam.problems.length;
    cur.shown = cur.shown || {};
    const shownSol = (pi) => !done && study && !!cur.shown[pi];
    cur.slide = Math.min(Math.max(0, cur.slide | 0), N - 1);

    // hints: every question that has hints, with its key
    const hintItems = [];
    exam.problems.forEach((pr, pi) => (pr.mc ? pr.questions : pr.parts).forEach((x, qi) => { const list = hintList(x); if (list.length) hintItems.push({ key: `${pi}-${qi}`, list }); }));
    const hintOf = Object.fromEntries(hintItems.map((x) => [x.key, x.list]));
    const usedOf = (key) => Math.min(cur.hintsOpen[key] || 0, (hintOf[key] || []).length);
    const hintsMax = hintItems.reduce((a, x) => a + x.list.length, 0);
    const hintsUsed = () => hintItems.reduce((a, x) => a + usedOf(x.key), 0);
    const hintsInner = (key) => {
      const list = hintOf[key], open = usedOf(key);
      if (done) return `<div class="exhl">Hints for this question${open ? ` (you used ${open} of ${list.length})` : ' (you used none)'}</div>` + list.map((t, i) =>
        `<div class="hint open ${i < open ? 'used' : 'unused'}"><span class="hn">${i + 1}</span><div class="ht">${t}</div><span class="hk">${i < open ? 'you used this hint' : 'not used'}</span></div>`).join('');
      cur.hintsHid = cur.hintsHid || {}; const hid = cur.hintsHid[key] || [];
      return list.slice(0, open).map((t, i) => (hid.includes(i)
        ? `<button type="button" class="hint reopen" data-i="${i}"><span class="hn">${i + 1}</span><span>Hint ${i + 1} is closed</span><span class="hk">Show it again</span></button>`
        : `<div class="hint open"><span class="hn">${i + 1}</span><div class="ht">${t}</div><button type="button" class="hintx" data-i="${i}" aria-label="Close hint ${i + 1}" title="Close this hint">×</button></div>`)).join('')
        + (open < list.length ? `<button type="button" class="hint closed" data-key="${key}"><span class="hn">${open + 1}</span><span>Show hint ${open + 1}</span><span class="hk">${HINT_KIND[open] || ''} · ${open + 1} of ${list.length}</span></button>` : '');
    };
    const hintsHTML = (key) => (hintOf[key] ? `<div class="exhints${done ? ' done' : ''}" data-h="${key}">${hintsInner(key)}</div>` : '');

    const partHTML = (pr, pi, part, qi) => {
      const head = `<div class="qhead"><span class="ql">${LETTERS[qi]})</span><div class="qt">${part.text}</div><span class="qp">${part.points} p</span></div>`;
      const id2 = `${pi}-${qi}`;
      if (part.explain) {
        return `<div class="qpart" data-part="${id2}">${head}
          <textarea class="expl" data-id="${id2}" rows="5" placeholder="Write your explanation here" ${done ? 'readonly' : ''}>${esc(cur.texts[id2] || '')}</textarea>
          ${hintsHTML(id2)}
          ${!done && study ? `<div class="model studymodel" data-model="${pi}" ${shownSol(pi) ? '' : 'hidden'}><h3>Key points of a good answer</h3>${part.model}</div>` : ''}
          ${done ? `<div class="model"><h3>Key points of a good answer</h3>${part.model}
            <div class="selfmark" data-id="${id2}"><span>How much of this did you cover?</span>${[['1', 'All of it'], ['0.5', 'About half'], ['0', 'Little or nothing']].map(([v, l]) => `<label><input type="radio" name="sm${id2}" value="${v}" ${String(cur.marks[id2] ?? 0) === v ? 'checked' : ''}> ${l}</label>`).join('')}</div></div>` : ''}
        </div>`;
      }
      return `<div class="qpart">${head}${part.answers.map((a, ai) => {
        const id = `${pi}-${qi}-${ai}`;
        return `<div class="arow" data-a="${id}">
          <label for="x${id}">${esc(a.label)}</label>
          <div class="ainput"><input id="x${id}" data-id="${id}" class="num" inputmode="decimal" autocomplete="off" placeholder="${a.kind === 'pct' ? 'e.g. 7.12%' : 'number or cell, e.g. C5'}" value="${esc(cur.inputs[id] ?? '')}" ${done ? 'readonly' : ''}>
          ${done ? '' : `<button class="btn small ghost cellbtn" data-id="${id}" title="Use the selected spreadsheet cell">← cell</button>`}</div>
          <div class="fb"></div></div>`;
      }).join('')}${hintsHTML(id2)}</div>`;
    };
    const solList = (pr) => `<ol>${pr.steps.map((st) => `<li><div>${st.t}</div>${st.x ? `<code class="xl">${esc(st.x)}</code>` : ''}${st.v ? `<div class="sv">= <b>${st.v}</b></div>` : ''}</li>`).join('')}</ol>`;
    const hasExplain = (pr) => !pr.mc && pr.parts.some((p) => p.explain);
    const studyBar = (pi) => {
      const pr = exam.problems[pi];
      return `<div class="studybar" data-pi="${pi}"><button type="button" class="btn primary checkp" data-pi="${pi}">Check ${pr.mc ? 'my answers' : 'this problem'}</button>
        ${pr.mc ? '' : `<button type="button" class="btn ghost solp" data-pi="${pi}">${shownSol(pi) ? 'Hide solution' : hasExplain(pr) ? 'Show solution and key points' : 'Show solution'}</button>`}
        <span class="studymsg muted small" id="sm${pi}"></span></div>`;
    };
    const problemHTML = (pr, pi) => `
      <section class="panel exprob${done ? '' : ' exslide'}${!done && pi === cur.slide ? ' cur' : ''}" id="prob${pi}" data-slide="${pi}">
        <div class="probhead"><h2>Problem ${pi + 1} <span class="muted">[max ${pr.points} points]</span></h2><span class="probscore" id="ps${pi}"></span></div>
        <p class="probtitle">${esc(pr.title)}</p>
        <div class="problem">${pr.intro}</div>
        <p class="reportrow"><button class="linkbtn reportlink" type="button" data-report="${pi}" title="Tell us about a wrong answer or a confusing question">⚑ Report a mistake</button></p>
        ${pr.mc ? pr.questions.map((q, qi) => `<div class="qpart mcq" data-mc="${pi}-${qi}">
            <div class="qhead"><span class="ql">${pi + 1}.${qi + 1}</span><div class="qt">${esc(q.q)}</div><span class="qp">${pts(q.points)} p</span></div>
            ${q.opts.map((o, oi) => `<label class="mcopt"><input type="radio" name="mc${pi}-${qi}" value="${oi}" ${cur.mc[`${pi}-${qi}`] === oi ? 'checked' : ''} ${done ? 'disabled' : ''}><span>${LETTERS[oi]}) ${esc(o)}</span></label>`).join('')}
            <div class="fb"></div>${hintsHTML(`${pi}-${qi}`)}</div>`).join('') + (!done && study ? studyBar(pi) : '')
        : `${done ? '' : `<p><button class="btn small ghost loadData" data-pi="${pi}" title="Replaces everything in the spreadsheet with the numbers of this problem">Paste the data</button></p>`}
          ${pr.parts.map((part, qi) => partHTML(pr, pi, part, qi)).join('')}
          ${!done && study ? `<div class="examsol studysol" data-sol="${pi}" ${shownSol(pi) ? '' : 'hidden'}><h3>Step-by-step solution</h3>${solList(pr)}</div>${studyBar(pi)}` : ''}
          ${done ? `<details class="examsol" open><summary>Step-by-step solution</summary>${solList(pr)}</details>` : ''}`}
      </section>`;

    // study exam: my notes under the spreadsheet, one note per kind of problem (it comes back with new numbers)
    const useNotes = study && !done && typeof notesHTML === 'function';
    const noteKey = (pi) => `exam/${exam.problems[pi].pool || 'problem'}`;
    app.innerHTML = '';
    app.appendChild(h(`
      <nav class="crumbs"><a href="#/finance">Finance</a><span>›</span>${study ? '<a href="#/exam">Mock exam</a><span>›</span>Study exam' : 'Mock exam'}</nav>
      <div class="exhead">
        <div><p class="eyebrow">${NAME} · ${exam.problems[0].mc ? `multiple choice + ${N - 1} problems` : `${N} problems`}</p><h1>${done ? 'Your result' : study ? 'Corporate Finance, with all the help switched on' : 'Corporate Finance, 4 hours, open book'}</h1></div>
        <div class="exbtns">${study ? '' : `<span class="examclock" title="Time used, breaks not counted. The real exam lasts 4 hours."><b id="clock">0:00:00</b> <span class="muted">/ 4:00:00</span></span>`}
          ${study && !done ? '<button class="btn ghost" id="recapBtn" title="The formulas for the problem on screen">Formulas</button> ' : ''}${done ? `<button class="btn primary" id="newExam">New ${study ? 'study exam' : 'exam'}</button>` : `${study ? '' : '<button class="btn" id="pauseBtn">Pause</button> '}<button class="btn ghost" id="quitExam">Give up this exam</button>`}</div>
      </div>
      ${done ? '<section class="panel result examresult" id="scorebox"></section>' : study ? '' : `
      <section class="panel expause" id="pausePanel" hidden>
        <h2>Exam paused</h2>
        <p>The clock has stopped. Your answers and your spreadsheet are saved. The questions are hidden until you continue.</p>
        <p><button class="btn primary" id="resumeBtn">Resume exam</button></p>
      </section>`}
      <div class="exwork" id="exwork">
        ${done ? '' : `<div class="exstrip" id="strip" role="tablist" aria-label="Problems">${exam.problems.map((pr, pi) => `<button type="button" class="exdot" data-go="${pi}" role="tab"><span class="exnum">${pi + 1}</span><span class="exdt"><b>${pr.mc ? 'Multiple choice' : `Problem ${pi + 1}`}</b><span class="exfill"></span></span></button>`).join('')}</div>`}
        <div class="exgrid examgrid">
          <div class="left">
            ${exam.problems.map(problemHTML).join('')}
            ${done ? `<p><button class="btn primary" id="newExam2">New ${study ? 'study exam' : 'exam'}</button></p>` : `<section class="panel handin exnav">
              <div class="exnavrow"><button class="btn" id="prevBtn">← Back</button><span class="muted" id="navTxt"></span><button class="btn primary" id="nextBtn">Next →</button><button class="btn primary" id="handIn" hidden>${study ? 'Finish' : 'Hand in exam'}</button></div>
              <p class="muted small" id="handNote" hidden>${study ? 'This is the last problem. When you finish, you see your score and all the solutions on one page, and you can no longer change your answers.' : 'This is the last problem. When you hand in, the exam is graded and you can no longer change your answers.'}</p>
              <p class="muted small" id="leftTxt"></p></section>`}
          </div>
          <div class="rightcol"><div class="panel right">
            <div class="sheethead"><h3>Spreadsheet</h3><div><button class="btn small ghost" id="clearBtn">Clear</button></div></div>
            <div id="sheet"></div>
            <p class="muted small">One spreadsheet for the whole exam. It stays the same when you move between problems. Start a formula with <code>=</code>. Type a few letters for function suggestions. While typing a formula, click another cell to insert its reference. Drag any corner ⤡ of this card to make the spreadsheet bigger, and the edges of the column letters or row numbers to resize them.</p>
          </div>${useNotes ? `<div id="notesSlot">${notesHTML(noteKey(cur.slide))}</div>` : ''}</div>
        </div>
      </div>
      ${study && !done ? '<dialog id="recapDlg" class="drawer" aria-label="Formulas"><div class="dlghead"><b id="recapTitle">Formulas</b><button class="btn small ghost" id="closeDlg">Close</button></div><div class="recapbody" id="recapBody"></div></dialog>' : ''}`));

    // spreadsheet (made once; slides and pause only hide and show it)
    let refreshFields = () => {};
    const model = new SheetModel(cur.sheet || {});
    const view = new SheetView(document.getElementById('sheet'), model, (raw) => { cur.sheet = { ...raw }; snapRefs(); persist(); }, { sizes: cur.sizes, onSizes: (sz) => { cur.sizes = JSON.parse(JSON.stringify(sz)); persist(); }, fmt: cur.fmt, onFmt: (f) => { cur.fmt = JSON.parse(JSON.stringify(f)); persist(); } });
    wireLayout(app.querySelector('.examgrid'), 'exam', { work: !done });
    document.getElementById('clearBtn').onclick = () => { view.setAll({}); view.resetFmt(); cur.sheet = {}; snapRefs(); persist(); };
    app.querySelectorAll('[data-report]').forEach((b) => b.onclick = () => { const pi = +b.dataset.report; openReport(`${NAME} (${exam.style}) · problem ${pi + 1}: ${exam.problems[pi].title}`, cur.seed); });
    app.querySelectorAll('.loadData').forEach((b) => b.onclick = () => {
      const raw = {};
      exam.problems[+b.dataset.pi].data.forEach((row, i) => row.forEach((v, c) => { if (v !== '' && v !== null && v !== undefined) raw['ABCDEFGH'[c] + (i + 1)] = String(v); }));
      view.setAll(raw); cur.sheet = raw; snapRefs(); persist();
    });

    const clockEl = document.getElementById('clock');
    const showClock = () => { if (clockEl) clockEl.textContent = clock(cur.elapsed); };
    showClock();

    const resolve = (txt) => {
      const t = String(txt || '').trim();
      const m = t.match(/^=?\$?([A-Za-z])\$?(\d{1,3})$/);
      if (m) {
        const v = view.valueOf(m[1] + m[2]);
        if (typeof v === 'number') return { v, pct: false };
        if (v && v.error) return { error: `Cell ${m[1].toUpperCase()}${m[2]} shows ${v.error}, so there is no number yet. Press “Explain my mistake” to see why.`, cellErr: true };
      return { error: `Cell ${m[1].toUpperCase()}${m[2]} does not contain a number.` };
      }
      return parseAnswer(t);
    };
    // One sheet serves the whole exam, so "Paste the data" on a later problem can wipe the cells an earlier answer
    // points to (like C4). An answer given as a cell keeps the value the cell had while its own problem was on screen.
    cur.refv = cur.refv || {};
    const isRef = (t) => /^=?\$?[A-Za-z]\$?\d{1,3}$/.test(String(t || '').trim());
    function snapRefs() {
      if (done) return;
      Object.keys(cur.inputs).forEach((id) => {
        if (!id.startsWith(`${cur.slide}-`)) return;
        const r = isRef(cur.inputs[id]) ? resolve(cur.inputs[id]) : null;
        if (r && typeof r.v === 'number') cur.refv[id] = r.v; else delete cur.refv[id];
      });
      refreshFields();
    }
    cur.links = cur.links || {};
    const answerOf = (id, typed) => answerFrom(typed, cur.links[id], (t) => (isRef(t) && typeof cur.refv[id] === 'number' ? { v: cur.refv[id], pct: false } : resolve(t)));
    const linkedRef = (id, typed) => { const l = cur.links[id]; return l && l.ref && String(typed || '').trim() === l.txt ? l.ref : typed; };

    if (!done) {
      // ---- clock: add up the time the exam is open and not paused
      // (the study exam has no clock and no pause: there is no time limit)
      let last = Date.now();
      const tick = () => {
        if (!clockEl || !document.body.contains(clockEl) || store[S] !== cur) return clearInterval(timer);
        const now = Date.now();
        if (!cur.paused) { cur.elapsed += Math.min(now - last, 120000); persist(); showClock(); }
        last = now;
      };
      if (!study) {
        timer = setInterval(tick, 1000);
        // ---- pause
        const work = document.getElementById('exwork'), pp = document.getElementById('pausePanel'), pb = document.getElementById('pauseBtn');
        const showPause = () => { work.hidden = !!cur.paused; pp.hidden = !cur.paused; pb.textContent = cur.paused ? 'Resume' : 'Pause'; clockEl.parentElement.classList.toggle('stopped', !!cur.paused); };
        const setPause = (on) => { tick(); cur.paused = on; last = Date.now(); persist(); showPause(); };
        pb.onclick = () => setPause(!cur.paused);
        document.getElementById('resumeBtn').onclick = () => setPause(false);
        showPause();
      }

      // ---- what is filled in
      const fillOf = (pr, pi) => {
        let open = 0, all = 0;
        if (pr.mc) pr.questions.forEach((_, qi) => { all++; if (cur.mc[`${pi}-${qi}`] === undefined) open++; });
        else pr.parts.forEach((part, qi) => { if (part.explain) { all++; if (!(cur.texts[`${pi}-${qi}`] || '').trim()) open++; } else part.answers.forEach((_, ai) => { all++; if (!(cur.inputs[`${pi}-${qi}-${ai}`] || '').trim()) open++; }); });
        return { open, all };
      };
      const dots = [...app.querySelectorAll('.exdot')];
      let armed = false;
      const hb = document.getElementById('handIn');
      const countLeft = () => {
        let open = 0;
        exam.problems.forEach((pr, pi) => {
          const f = fillOf(pr, pi); open += f.open;
          const d = dots[pi];
          d.classList.toggle('full', f.open === 0); d.classList.toggle('part', f.open > 0 && f.open < f.all);
          d.querySelector('.exfill').textContent = f.open === 0 ? 'all filled in' : `${f.all - f.open} of ${f.all} filled in`;
        });
        document.getElementById('leftTxt').textContent = open ? `${open} answer${open === 1 ? ' is' : 's are'} still empty in the whole exam.` : 'Everything is filled in.';
        return open;
      };

      // ---- study exam: formulas, notes, Check, Explain my mistake and solutions
      const studySlide = (i) => {
        const pr = exam.problems[i];
        if (useNotes) { document.getElementById('notesSlot').innerHTML = notesHTML(noteKey(i)); if (wireNotes) wireNotes(noteKey(i)); }
        const body = document.getElementById('recapBody');
        if (body) {
          const lecs = (pr.lectures || []).filter((n) => recaps[n]);
          document.getElementById('recapTitle').textContent = lecs.length ? `Formulas for problem ${i + 1}` : 'Formulas';
          body.innerHTML = lecs.length
            ? `<p class="muted small">From ${lecs.length === 1 ? 'lecture' : 'lectures'} ${lecs.join(' and ')}, the ones this problem is about.</p>` + lecs.map((n) => `<h2 class="recaplec">Lecture ${n}</h2>${recaps[n]}`).join('')
            : '<p>This problem uses ideas from several lectures. Open the lecture pages for their formulas.</p>';
          body.parentElement.scrollTop = 0;
        }
      };
      if (study) {
        const dlg = document.getElementById('recapDlg');
        const toggleF = (quiet) => { if (dlg.open) dlg.close(); else { dlg.show(); dlg.scrollTop = 0; document.body.classList.add('drawer-open'); if (quiet !== true) document.getElementById('closeDlg').focus({ preventScroll: true }); } };
        dlg.addEventListener('close', () => document.body.classList.remove('drawer-open'));
        dlg.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') dlg.close(); });
        document.getElementById('recapBtn').onclick = toggleF;
        document.getElementById('closeDlg').onclick = () => dlg.close();
        if (window.matchMedia('(min-width: 1200px)').matches) toggleF(true);

        const dataOf = (pi) => { const raw = {}; (exam.problems[pi].data || []).forEach((row, i) => row.forEach((v, c) => { if (v !== '' && v !== null && v !== undefined) raw['ABCDEFGH'[c] + (i + 1)] = String(v); })); return raw; };
        const checkProblem = (pi) => {
          const pr = exam.problems[pi];
          let right = 0, all = 0, empty = 0;
          if (pr.mc) {
            pr.questions.forEach((q, qi) => {
              const box = app.querySelector(`[data-mc="${pi}-${qi}"]`), pick = cur.mc[`${pi}-${qi}`];
              box.classList.remove('ok', 'bad'); box.querySelectorAll('.mcopt').forEach((l) => l.classList.remove('right', 'wrong'));
              all++;
              if (pick === undefined) { empty++; box.querySelector('.fb').innerHTML = 'Choose an answer first.'; return; }
              const ok = pick === q.correct;
              box.querySelectorAll('.mcopt').forEach((l, oi) => { if (oi === pick) l.classList.add(ok ? 'right' : 'wrong'); });
              box.classList.add(ok ? 'ok' : 'bad');
              // a wrong pick does not give the answer away: the student can try again, and see the reason after
              box.querySelector('.fb').innerHTML = ok ? `Correct. ${esc(q.why)}` : 'Not this one. Read the question again and try another answer. A hint can help.';
              if (ok) right++;
            });
          } else {
            const raw = dataOf(pi);
            pr.parts.forEach((part, qi) => {
              if (part.explain) return;
              part.answers.forEach((a, ai) => {
                const id = `${pi}-${qi}-${ai}`, row = app.querySelector(`[data-a="${id}"]`), typed = cur.inputs[id];
                row.classList.remove('ok', 'bad', 'near'); row.querySelectorAll('.xpbtn, .xpbox').forEach((el) => el.remove());
                all++;
                if (!(typed || '').trim()) { empty++; row.querySelector('.fb').innerHTML = ''; return; }
                const res = gradeOne(a, answerOf(id, typed));
                row.classList.add(res.ok ? 'ok' : 'bad'); if (res.near) row.classList.add('near');
                row.querySelector('.fb').innerHTML = res.msg;
                if (res.ok) { right++; return; }
                if (res.empty && !res.cellErr) return;
                const btn = document.createElement('button');
                btn.type = 'button'; btn.className = 'btn small ghost xpbtn'; btn.textContent = 'Explain my mistake';
                btn.onclick = async () => {
                  const old = row.querySelector('.xpbox');
                  if (old) { old.remove(); btn.textContent = 'Explain my mistake'; return; }
                  const box = document.createElement('div'); box.className = 'xpbox';
                  try { const { explain, linkCells } = await import('./explain.js'); box.innerHTML = explain({ answers: part.answers, steps: pr.steps }, ai, model, linkedRef(id, typed), raw); try { linkCells(box, view); } catch (_) {} }
                  catch (_) { box.innerHTML = '<p>Sorry, I could not read this spreadsheet. Compare your steps with the solution.</p>'; }
                  const x = document.createElement('button'); x.type = 'button'; x.className = 'hintx'; x.textContent = '×'; x.title = 'Close the explanation'; x.setAttribute('aria-label', 'Close the explanation'); x.onclick = () => btn.click(); box.prepend(x);
                  row.appendChild(box); btn.textContent = 'Hide explanation';
                };
                row.appendChild(btn);
              });
            });
          }
          cur.checks = (cur.checks || 0) + 1; persist();
          const msg = document.getElementById('sm' + pi);
          const filled = all - empty;
          msg.textContent = !filled ? 'Fill in an answer first, then check.'
            : right === all ? (pr.mc ? 'All correct. Well done!' : `All ${all} calculated answers are correct. Well done!${hasExplain(pr) ? ' Compare your written answer with the key points under Show solution.' : ''}`)
            : `${right} of ${all} correct${empty ? `, ${empty} still empty` : ''}. ${pr.mc ? 'Try the red ones again.' : 'Fix the red ones. Explain my mistake shows where it goes wrong.'}`;
          msg.classList.toggle('good', !!filled && right === all);
        };
        app.querySelectorAll('.checkp').forEach((b) => b.onclick = () => checkProblem(+b.dataset.pi));
        app.querySelectorAll('.solp').forEach((b) => b.onclick = () => {
          const pi = +b.dataset.pi, on = !cur.shown[pi];
          if (on) cur.shown[pi] = true; else delete cur.shown[pi];
          persist();
          app.querySelectorAll(`[data-sol="${pi}"], [data-model="${pi}"]`).forEach((el) => { el.hidden = !on; });
          b.textContent = on ? 'Hide solution' : hasExplain(exam.problems[pi]) ? 'Show solution and key points' : 'Show solution';
          if (on) app.querySelector(`[data-sol="${pi}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }

      // ---- slides
      const slides = [...app.querySelectorAll('.exslide')];
      const showSlide = (i, dir) => {
        cur.slide = i; persist();
        slides.forEach((s, k) => { s.classList.toggle('cur', k === i); s.classList.remove('fromL', 'fromR'); });
        if (dir) slides[i].classList.add(dir > 0 ? 'fromR' : 'fromL');
        dots.forEach((d, k) => { d.classList.toggle('on', k === i); d.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
        document.getElementById('prevBtn').disabled = i === 0;
        document.getElementById('nextBtn').hidden = i === N - 1;
        hb.hidden = i !== N - 1; document.getElementById('handNote').hidden = i !== N - 1;
        document.getElementById('navTxt').textContent = `Problem ${i + 1} of ${N}`;
        armed = false; hb.textContent = study ? 'Finish' : 'Hand in exam';
        countLeft();
        if (study) studySlide(i);
      };
      const go = (i) => {
        if (i < 0 || i >= N || i === cur.slide) return;
        const dir = i > cur.slide ? 1 : -1;
        showSlide(i, dir);
        const strip = document.getElementById('strip');
        if (strip.getBoundingClientRect().top < 80) strip.scrollIntoView({ block: 'start' });
        const lc = app.querySelector('.examgrid > .left'); if (lc) lc.scrollTop = 0; // a new problem starts at its top
      };
      dots.forEach((d) => d.onclick = () => go(+d.dataset.go));
      document.getElementById('prevBtn').onclick = () => go(cur.slide - 1);
      document.getElementById('nextBtn').onclick = () => go(cur.slide + 1);
      showSlide(cur.slide, 0);

      // ---- hints: opened one at a time
      app.querySelectorAll('.exhints').forEach((box) => box.addEventListener('click', (ev) => {
        const key = box.dataset.h;
        const x = ev.target.closest('.hintx, .hint.reopen');
        if (x) { const i = +x.dataset.i, h = new Set(cur.hintsHid[key] || []); if (x.classList.contains('hintx')) h.add(i); else h.delete(i); cur.hintsHid[key] = [...h]; persist(); box.innerHTML = hintsInner(key); return; }
        const b = ev.target.closest('.hint.closed'); if (!b) return;
        cur.hintsOpen[key] = usedOf(key) + 1; persist();
        box.innerHTML = hintsInner(key);
      }));

      // ---- answers
      app.querySelectorAll('input.num').forEach((inp) => inp.addEventListener('input', () => { cur.inputs[inp.dataset.id] = inp.value; snapRefs(); persist(); countLeft(); }));
      app.querySelectorAll('textarea.expl').forEach((ta) => ta.addEventListener('input', () => { cur.texts[ta.dataset.id] = ta.value; persist(); countLeft(); }));
      app.querySelectorAll('.mcq input').forEach((rb) => rb.addEventListener('change', () => { cur.mc[rb.name.slice(2)] = +rb.value; persist(); countLeft(); }));
      // a linked box follows its cell only while its own problem is on screen (one sheet serves the whole exam)
      const fieldOf = {};
      app.querySelectorAll('input.num').forEach((inp) => { const id = inp.dataset.id; fieldOf[id] = wireAnswer(inp, id, { view, links: cur.links, save: persist, canRefresh: () => id.startsWith(`${cur.slide}-`) }); });
      refreshFields = () => Object.values(fieldOf).forEach((f) => f.refresh());
      app.querySelectorAll('.cellbtn').forEach((b) => {
        b.addEventListener('mousedown', (ev) => ev.preventDefault());
        b.onclick = () => fieldOf[b.dataset.id].linkTo(view.sel, b);
      });

      hb.onclick = () => {
        const open = countLeft();
        if (open && !armed) { armed = true; hb.textContent = study ? 'Finish anyway' : 'Hand in anyway'; document.getElementById('leftTxt').textContent = `${open} answer${open === 1 ? ' is' : 's are'} still empty in the whole exam. Press again to hand in anyway.`; return; }
        tick(); cur.done = true; cur.paused = false; persist();
        again();
      };
      let quitArmed = false;
      const qb = document.getElementById('quitExam');
      qb.onclick = () => { if (!quitArmed) { quitArmed = true; qb.textContent = 'Press again to delete this exam'; return; } delete store[S]; persist(); again(); };
      return;
    }

    // ---------------------------------------------------------------- grading
    const auto = exam.problems.map((pr, pi) => {
      let got = 0;
      if (pr.mc) {
        pr.questions.forEach((q, qi) => {
          const box = app.querySelector(`[data-mc="${pi}-${qi}"]`), pick = cur.mc[`${pi}-${qi}`], ok = pick === q.correct;
          box.querySelectorAll('.mcopt').forEach((l, oi) => { if (oi === q.correct) l.classList.add('right'); else if (oi === pick) l.classList.add('wrong'); });
          box.classList.add(ok ? 'ok' : 'bad');
          box.querySelector('.fb').innerHTML = `${ok ? 'Correct.' : pick === undefined ? `Not answered. The best answer is ${LETTERS[q.correct]}).` : `The best answer is ${LETTERS[q.correct]}).`} ${esc(q.why)}`;
          if (ok) got += q.points;
        });
        return got;
      }
      pr.parts.forEach((part, qi) => {
        if (part.explain) return;
        part.answers.forEach((a, ai) => {
          const id = `${pi}-${qi}-${ai}`, row = app.querySelector(`[data-a="${id}"]`), typed = cur.inputs[id];
          const res = (typed || '').trim() ? gradeOne(a, answerOf(id, typed)) : { ok: false, msg: 'Not answered.' };
          row.classList.add(res.ok ? 'ok' : 'bad'); if (res.near) row.classList.add('near');
          row.querySelector('.fb').innerHTML = res.ok ? res.msg : `${res.msg} <span class="rightval">Correct answer: <b>${fmtAnswer(a.value, a.kind)}</b></span>`;
          if (res.ok) got += part.points / part.answers.length;
        });
      });
      return got;
    });
    const selfPts = (pi) => exam.problems[pi].mc ? 0 : exam.problems[pi].parts.reduce((acc, part, qi) => acc + (part.explain ? part.points * (+cur.marks[`${pi}-${qi}`] || 0) : 0), 0);
    const used = hintsUsed();
    const showScore = () => {
      const per = exam.problems.map((pr, pi) => auto[pi] + selfPts(pi)), total = per.reduce((a, b) => a + b, 0);
      const explMax = exam.problems.reduce((a, pr) => a + (pr.mc ? 0 : pr.parts.reduce((x, part) => x + (part.explain ? part.points : 0), 0)), 0);
      exam.problems.forEach((pr, pi) => { document.getElementById('ps' + pi).textContent = `${pts(per[pi])} / ${pr.points}`; });
      document.getElementById('scorebox').innerHTML = `
        <div class="scorebig"><span class="big">${pts(total)}</span><span class="of">/ 100 points</span></div>
        <div class="scoreside">
          <div class="bar"><span style="width:${Math.min(100, total)}%"></span></div>
          <div class="scorerows">${exam.problems.map((pr, pi) => `<a href="#prob${pi}" class="scorerow" data-pi="${pi}"><span>Problem ${pi + 1}: ${esc(pr.title)}</span><b>${pts(per[pi])} / ${pr.points}</b></a>`).join('')}</div>
          <div class="exfacts">${study ? `<span>Study exam, with help. Checks used: <b>${+cur.checks || 0}</b></span>` : `<span id="timeUsed">Time used: <b>${clock(cur.elapsed)}</b> (breaks not counted)</span>`}${hintsMax ? `<span id="hintsUsed">Hints used: <b>${used} of ${hintsMax}</b></span>` : ''}</div>
          <p class="muted small">All problems are shown below on one page, with your answers, the correct values, the hints and the solutions. The calculations and multiple-choice answers are graded automatically. The ${explMax} points for the written explanations count only when you mark them yourself below, next to each model answer.</p>
        </div>`;
      document.querySelectorAll('.scorerow').forEach((a) => a.onclick = (ev) => { ev.preventDefault(); document.getElementById('prob' + a.dataset.pi).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      // keep the history entry of this exam up to date
      const hist = store[HK] = store[HK] || [];
      const entry = hist.find((x) => x.seed === cur.seed && x.start === cur.start);
      if (entry) { entry.score = total; entry.hints = used; entry.hintsMax = hintsMax; }
      else hist.unshift({ seed: cur.seed, start: cur.start, date: Date.now(), score: total, elapsed: cur.elapsed, style: exam.style, hints: used, hintsMax, ...(study ? { checks: cur.checks || 0 } : {}) });
      store[HK] = hist.slice(0, 20);
      persist();
    };
    app.querySelectorAll('.selfmark input').forEach((rb) => rb.addEventListener('change', () => { cur.marks[rb.closest('.selfmark').dataset.id] = +rb.value; showScore(); }));
    showScore();
    const fresh = () => { delete store[S]; persist(); again(); };
    document.getElementById('newExam').onclick = fresh; document.getElementById('newExam2').onclick = fresh;
  }
}
