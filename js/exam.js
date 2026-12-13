// Mock exam page: a new random exam every time, graded on hand-in.
import { newSeed, parseAnswer, fmtAnswer, esc } from './core.js';
import { SheetModel, SheetView } from './sheet.js';
import { buildExam } from './exam-problems.js';

const KEY = 'rfl-exam-v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
let store = load();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (_) {} };
const pad = (x) => String(x).padStart(2, '0');
const clock = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(t / 3600)}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`; };
const pts = (x) => (+x.toFixed(1)).toString();
const LETTERS = 'abcdefgh';
let timer = null;

export function renderExam(app, { gradeOne, setTitle }) {
  clearInterval(timer);
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content; };
  const cur = store.cur;
  setTitle('Mock exam');
  if (!cur) return renderStart();
  return renderPaper();

  // ---------------------------------------------------------------- start screen
  function renderStart() {
    const hist = store.history || [];
    app.innerHTML = '';
    app.appendChild(h(`
      <nav class="crumbs"><a href="#/">Home</a><span>›</span>Mock exam</nav>
      <section class="hero">
        <p class="eyebrow">Mock exam</p>
        <h1>A full exam, new every time.</h1>
        <p class="lead">Four problems and 100 points, built like the 2024 and 2025 papers but with new stories and new numbers each time you start.</p>
      </section>
      <section class="panel howto">
        <h2>How it works</h2>
        <ol>
          <li>The real exam lasts <b>4 hours</b> and is open book. A clock counts up so you can see how you are doing, but nothing stops you at 4 hours.</li>
          <li>Some exams start with five multiple-choice questions. The other problems are calculations around a small case, with sub-questions a), b), c) and the points for each.</li>
          <li>Type each answer as a number, or as a cell in the spreadsheet such as <code>C4</code>. Percentages can be typed as 7.12, 7.12% or 0.0712.</li>
          <li>The last part of each problem asks you to <b>explain in your own words</b>. Write your answer, and after you hand in you compare it with the key points and mark it yourself.</li>
          <li>There are no hints and no feedback until you press <b>Hand in exam</b>. Then you get your score, what went wrong in each answer, and the full solutions.</li>
        </ol>
        <p><button class="btn primary" id="startBtn">Start exam</button></p>
        <p class="muted small">Your exam is saved in this browser, so you can close the page and continue later.</p>
      </section>
      ${hist.length ? `<section class="panel result examhist"><h3>Your earlier exams</h3>
        ${hist.slice(0, 8).map((x) => `<div class="histrow"><span>${esc(new Date(x.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }))}</span><span class="muted">${clock(x.elapsed || 0)}</span><b>${pts(x.score)} / 100</b></div>`).join('')}</section>` : ''}
    `));
    document.getElementById('startBtn').onclick = () => { store.cur = { seed: newSeed(), start: Date.now(), inputs: {}, mc: {}, texts: {}, marks: {}, sheet: {} }; persist(); renderExam(app, { gradeOne, setTitle }); window.scrollTo(0, 0); };
  }

  // ---------------------------------------------------------------- the paper (and the result after hand-in)
  function renderPaper() {
    const exam = buildExam(cur.seed), done = !!cur.done;
    const partHTML = (pr, pi, part, qi) => {
      const head = `<div class="qhead"><span class="ql">${LETTERS[qi]})</span><div class="qt">${part.text}</div><span class="qp">${part.points} p</span></div>`;
      if (part.explain) {
        const id = `${pi}-${qi}`;
        return `<div class="qpart" data-part="${id}">${head}
          <textarea class="expl" data-id="${id}" rows="5" placeholder="Write your explanation here" ${done ? 'readonly' : ''}>${esc(cur.texts[id] || '')}</textarea>
          ${done ? `<div class="model"><h3>Key points of a good answer</h3>${part.model}
            <div class="selfmark" data-id="${id}"><span>How much of this did you cover?</span>${[['1', 'All of it'], ['0.5', 'About half'], ['0', 'Little or nothing']].map(([v, l]) => `<label><input type="radio" name="sm${id}" value="${v}" ${String(cur.marks[id] ?? 0) === v ? 'checked' : ''}> ${l}</label>`).join('')}</div></div>` : ''}
        </div>`;
      }
      return `<div class="qpart">${head}${part.answers.map((a, ai) => {
        const id = `${pi}-${qi}-${ai}`;
        return `<div class="arow" data-a="${id}">
          <label for="x${id}">${esc(a.label)}</label>
          <div class="ainput"><input id="x${id}" data-id="${id}" class="num" inputmode="decimal" autocomplete="off" placeholder="${a.kind === 'pct' ? 'e.g. 7.12%' : 'number or cell, e.g. C5'}" value="${esc(cur.inputs[id] ?? '')}" ${done ? 'readonly' : ''}>
          ${done ? '' : `<button class="btn small ghost cellbtn" data-id="${id}" title="Use the selected spreadsheet cell">← cell</button>`}</div>
          <div class="fb"></div></div>`;
      }).join('')}</div>`;
    };
    const problemHTML = (pr, pi) => `
      <section class="panel exprob" id="prob${pi}">
        <div class="probhead"><h2>Problem ${pi + 1} <span class="muted">[max ${pr.points} points]</span></h2><span class="probscore" id="ps${pi}"></span></div>
        <p class="probtitle">${esc(pr.title)}</p>
        <div class="problem">${pr.intro}</div>
        ${pr.mc ? pr.questions.map((q, qi) => `<div class="qpart mcq" data-mc="${pi}-${qi}">
            <div class="qhead"><span class="ql">${pi + 1}.${qi + 1}</span><div class="qt">${esc(q.q)}</div><span class="qp">${pts(q.points)} p</span></div>
            ${q.opts.map((o, oi) => `<label class="mcopt"><input type="radio" name="mc${pi}-${qi}" value="${oi}" ${cur.mc[`${pi}-${qi}`] === oi ? 'checked' : ''} ${done ? 'disabled' : ''}><span>${LETTERS[oi]}) ${esc(o)}</span></label>`).join('')}
            <div class="fb"></div></div>`).join('')
        : `${done ? '' : `<p><button class="btn small ghost loadData" data-pi="${pi}" title="Replaces everything in the spreadsheet with the numbers of this problem">Put this problem's numbers in the spreadsheet</button></p>`}
          ${pr.parts.map((part, qi) => partHTML(pr, pi, part, qi)).join('')}
          ${done ? `<details class="examsol" open><summary>Step-by-step solution</summary><ol>${pr.steps.map((st) => `<li><div>${st.t}</div>${st.x ? `<code class="xl">${esc(st.x)}</code>` : ''}${st.v ? `<div class="sv">= <b>${st.v}</b></div>` : ''}</li>`).join('')}</ol></details>` : ''}`}
      </section>`;

    app.innerHTML = '';
    app.appendChild(h(`
      <nav class="crumbs"><a href="#/">Home</a><span>›</span>Mock exam</nav>
      <div class="exhead">
        <div><p class="eyebrow">Mock exam · ${exam.style === 2025 ? 'multiple choice + 3 problems' : '4 problems'}</p><h1>${done ? 'Your result' : 'Corporate Finance, 4 hours, open book'}</h1></div>
        <div class="exbtns"><span class="examclock" title="Time used. The real exam lasts 4 hours."><b id="clock">0:00:00</b> <span class="muted">/ 4:00:00</span></span>
          ${done ? '<button class="btn primary" id="newExam">New exam</button>' : '<button class="btn ghost" id="quitExam">Give up this exam</button>'}</div>
      </div>
      ${done ? '<section class="panel result examresult" id="scorebox"></section>' : ''}
      <div class="exgrid examgrid">
        <div class="left">
          ${exam.problems.map(problemHTML).join('')}
          ${done ? '<p><button class="btn primary" id="newExam2">New exam</button></p>' : `<section class="panel handin"><p>When you hand in, the exam is graded and you can no longer change your answers.</p><button class="btn primary" id="handIn">Hand in exam</button> <span class="muted small" id="leftTxt"></span></section>`}
        </div>
        <div class="panel right">
          <div class="sheethead"><h3>Spreadsheet</h3><div><button class="btn small ghost" id="clearBtn">Clear</button></div></div>
          <div id="sheet"></div>
          <p class="muted small">One spreadsheet for the whole exam. Start a formula with <code>=</code>. Type a few letters for function suggestions. While typing a formula, click another cell to insert its reference.</p>
        </div>
      </div>`));

    // spreadsheet
    const model = new SheetModel(cur.sheet || {});
    const view = new SheetView(document.getElementById('sheet'), model, (raw) => { cur.sheet = { ...raw }; persist(); });
    document.getElementById('clearBtn').onclick = () => { view.setAll({}); cur.sheet = {}; persist(); };
    app.querySelectorAll('.loadData').forEach((b) => b.onclick = () => {
      const raw = {};
      exam.problems[+b.dataset.pi].data.forEach((row, i) => row.forEach((v, c) => { if (v !== '' && v !== null && v !== undefined) raw['ABCDEFGH'[c] + (i + 1)] = String(v); }));
      view.setAll(raw); cur.sheet = raw; persist();
    });

    // clock
    const tick = () => { const el = document.getElementById('clock'); if (!el) return clearInterval(timer); el.textContent = clock(done ? cur.elapsed : Date.now() - cur.start); };
    tick(); if (!done) timer = setInterval(tick, 1000);

    const resolve = (txt) => {
      const t = String(txt || '').trim();
      const m = t.match(/^=?\$?([A-Ha-h])\$?(\d{1,2})$/);
      if (m) {
        const v = view.valueOf(m[1] + m[2]);
        if (typeof v === 'number') return { v, pct: false };
        return { error: `Cell ${m[1].toUpperCase()}${m[2]} does not contain a number.` };
      }
      return parseAnswer(t);
    };

    if (!done) {
      const countLeft = () => {
        let open = 0;
        exam.problems.forEach((pr, pi) => {
          if (pr.mc) pr.questions.forEach((_, qi) => { if (cur.mc[`${pi}-${qi}`] === undefined) open++; });
          else pr.parts.forEach((part, qi) => { if (part.explain) { if (!(cur.texts[`${pi}-${qi}`] || '').trim()) open++; } else part.answers.forEach((_, ai) => { if (!(cur.inputs[`${pi}-${qi}-${ai}`] || '').trim()) open++; }); });
        });
        document.getElementById('leftTxt').textContent = open ? `${open} answer${open === 1 ? ' is' : 's are'} still empty.` : 'Everything is filled in.';
        return open;
      };
      app.querySelectorAll('input.num').forEach((inp) => inp.addEventListener('input', () => { cur.inputs[inp.dataset.id] = inp.value; persist(); countLeft(); }));
      app.querySelectorAll('textarea.expl').forEach((ta) => ta.addEventListener('input', () => { cur.texts[ta.dataset.id] = ta.value; persist(); countLeft(); }));
      app.querySelectorAll('.mcq input').forEach((rb) => rb.addEventListener('change', () => { cur.mc[rb.name.slice(2)] = +rb.value; persist(); countLeft(); }));
      app.querySelectorAll('.cellbtn').forEach((b) => {
        b.addEventListener('mousedown', (ev) => ev.preventDefault());
        b.onclick = () => { const inp = document.getElementById('x' + b.dataset.id); inp.value = view.sel; cur.inputs[b.dataset.id] = view.sel; persist(); countLeft(); };
      });
      countLeft();
      let armed = false;
      const hb = document.getElementById('handIn');
      hb.onclick = () => {
        const open = countLeft();
        if (open && !armed) { armed = true; hb.textContent = 'Hand in anyway'; document.getElementById('leftTxt').textContent = `${open} answer${open === 1 ? ' is' : 's are'} still empty. Press again to hand in anyway.`; return; }
        cur.done = true; cur.elapsed = Date.now() - cur.start; persist();
        renderExam(app, { gradeOne, setTitle }); window.scrollTo(0, 0);
      };
      let quitArmed = false;
      const qb = document.getElementById('quitExam');
      qb.onclick = () => { if (!quitArmed) { quitArmed = true; qb.textContent = 'Press again to delete this exam'; return; } delete store.cur; persist(); renderExam(app, { gradeOne, setTitle }); window.scrollTo(0, 0); };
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
          const res = (typed || '').trim() ? gradeOne(a, resolve(typed)) : { ok: false, msg: 'Not answered.' };
          row.classList.add(res.ok ? 'ok' : 'bad'); if (res.near) row.classList.add('near');
          row.querySelector('.fb').innerHTML = res.ok ? res.msg : `${res.msg} <span class="rightval">Correct answer: <b>${fmtAnswer(a.value, a.kind)}</b></span>`;
          if (res.ok) got += part.points / part.answers.length;
        });
      });
      return got;
    });
    const selfPts = (pi) => exam.problems[pi].mc ? 0 : exam.problems[pi].parts.reduce((acc, part, qi) => acc + (part.explain ? part.points * (+cur.marks[`${pi}-${qi}`] || 0) : 0), 0);
    const showScore = () => {
      const per = exam.problems.map((pr, pi) => auto[pi] + selfPts(pi)), total = per.reduce((a, b) => a + b, 0);
      const explMax = exam.problems.reduce((a, pr) => a + (pr.mc ? 0 : pr.parts.reduce((x, part) => x + (part.explain ? part.points : 0), 0)), 0);
      exam.problems.forEach((pr, pi) => { document.getElementById('ps' + pi).textContent = `${pts(per[pi])} / ${pr.points}`; });
      document.getElementById('scorebox').innerHTML = `
        <div class="scorebig"><span class="big">${pts(total)}</span><span class="of">/ 100 points</span></div>
        <div class="scoreside">
          <div class="bar"><span style="width:${total}%"></span></div>
          <div class="scorerows">${exam.problems.map((pr, pi) => `<a href="#prob${pi}" class="scorerow" data-pi="${pi}"><span>Problem ${pi + 1}: ${esc(pr.title)}</span><b>${pts(per[pi])} / ${pr.points}</b></a>`).join('')}</div>
          <p class="muted small">Time used: ${clock(cur.elapsed)}. The calculations and multiple-choice answers are graded automatically. The ${explMax} points for the written explanations count only when you mark them yourself below, next to each model answer.</p>
        </div>`;
      document.querySelectorAll('.scorerow').forEach((a) => a.onclick = (ev) => { ev.preventDefault(); document.getElementById('prob' + a.dataset.pi).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      // keep the history entry of this exam up to date
      store.history = store.history || [];
      const entry = store.history.find((x) => x.seed === cur.seed && x.start === cur.start);
      if (entry) entry.score = total; else store.history.unshift({ seed: cur.seed, start: cur.start, date: Date.now(), score: total, elapsed: cur.elapsed, style: exam.style });
      store.history = store.history.slice(0, 20);
      persist();
    };
    app.querySelectorAll('.selfmark input').forEach((rb) => rb.addEventListener('change', () => { cur.marks[rb.closest('.selfmark').dataset.id] = +rb.value; showScore(); }));
    showScore();
    const fresh = () => { delete store.cur; persist(); renderExam(app, { gradeOne, setTitle }); window.scrollTo(0, 0); };
    document.getElementById('newExam').onclick = fresh; document.getElementById('newExam2').onclick = fresh;
  }
}
