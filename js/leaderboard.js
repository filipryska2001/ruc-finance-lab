// Opt-in leaderboard. Nothing is sent anywhere until a student picks a nickname and presses Join.
// Then: 1 point per solved exercise goes to the backend (see supabase/leaderboard.sql).
// The browser keeps a random secret (token) that proves "this is me" for adding points and "Remove me".
import { LEADERBOARD } from './config.js';
import { esc } from './core.js';
import { withRivals, isRivalName, nickIdea } from './rivals.js';
import { podiumHTML, raceHTML, barHTML } from './lbviz.js';
import { humanToken } from './captcha.js';

const LKEY = 'rfl-lb-v1';
const load = () => { try { return JSON.parse(localStorage.getItem(LKEY)) || {}; } catch (_) { return {}; } };
let lb = load();
const save = () => { try { localStorage.setItem(LKEY, JSON.stringify(lb)); } catch (_) {} };

export const lbEnabled = () => !!(LEADERBOARD.url && LEADERBOARD.key);
export const lbJoined = () => !!(lb.token && lb.nick);
export const lbNick = () => lb.nick || '';

const MESSAGES = {
  bad_nick: 'Use 3 to 20 letters or numbers. Spaces, dots, dashes and _ are fine too.',
  rude_nick: 'Please pick a friendlier nickname.',
  nick_taken: 'Someone already has that nickname. Try another one.',
  busy: 'Lots of people are joining right now. Please try again in a while.',
  not_joined: 'You are not on the leaderboard any more.',
  slow_down: 'Too many new players from your internet connection in the last hour. Please try again later.',
  captcha: 'The "I am human" check did not work. Please try again.',
  captcha_load: 'The "I am human" check could not load. Check your internet, or turn off a blocker for this site, and try again.',
  network: 'Could not reach the leaderboard. Check your internet and try again.',
};
const msg = (code) => MESSAGES[code] || 'Something went wrong. Please try again later.';

async function api(fn, args) {
  const headers = { 'Content-Type': 'application/json', apikey: LEADERBOARD.key };
  if (LEADERBOARD.key.startsWith('eyJ')) headers.Authorization = `Bearer ${LEADERBOARD.key}`; // legacy anon key
  let res;
  try {
    res = await fetch(`${LEADERBOARD.url.replace(/\/$/, '')}/rest/v1/rpc/${fn}`, { method: 'POST', headers, body: JSON.stringify(args), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
  } catch (_) { throw Object.assign(new Error('network'), { code: 'network' }); }
  const body = await res.json().catch(() => null);
  if (!res.ok) { const code = (body && body.message) || 'error'; throw Object.assign(new Error(code), { code }); }
  return body;
}

const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('');

// Same rule as the server, so most mistakes show up before anything is sent.
export function checkNick(raw) {
  const v = String(raw || '').trim().replace(/\s+/g, ' ');
  if (v.length < 3 || v.length > 20 || !/^[A-Za-z0-9ÆØÅæøåÄÖÜäöüÉéÈè][A-Za-z0-9ÆØÅæøåÄÖÜäöüÉéÈè ._-]*$/.test(v)) return { error: msg('bad_nick') };
  if (isRivalName(v)) return { error: msg('nick_taken') };
  return { nick: v };
}

// host: where the "I am human" check may show (only asked when joining, not when changing the nickname)
export async function lbJoin(raw, host) {
  const c = checkNick(raw);
  if (c.error) throw Object.assign(new Error(c.error), { code: 'bad_nick', text: c.error });
  const token = lb.token || newToken();
  try {
    const first = !lb.nick;
    const args = { p_token: token, p_nick: c.nick };
    if (first && host) { const t = await humanToken(host); if (t) args.p_captcha = t; }
    const r = await api('lb_join', args);
    lb = { ...lb, token, nick: r.nickname, joined: lb.joined || Date.now(), pending: first ? 0 : lb.pending || 0 };
    save();
    return r.nickname;
  } catch (e) { e.text = msg(e.code); throw e; }
}

export async function lbRemove() {
  if (lb.token) {
    try { await api('lb_remove', { p_token: lb.token }); }
    catch (e) { e.text = msg(e.code); throw e; }
  }
  lb = {}; try { localStorage.removeItem(LKEY); } catch (_) {}
}

// 1 point per solved exercise. Points wait in this browser if the internet is gone, and are sent later.
let sending = false, timer = null;
export function lbAward(n = 1) {
  if (!lbEnabled() || !lbJoined()) return;
  lb.pending = Math.min(150, (lb.pending || 0) + n);
  save();
  lbFlush();
}
export async function lbFlush() {
  if (!lbEnabled() || !lbJoined() || sending || !(lb.pending > 0)) return;
  sending = true; clearTimeout(timer);
  const n = Math.min(3, lb.pending);
  let again = 0;
  try {
    const r = await api('lb_add', { p_token: lb.token, p_points: n });
    lb.pending -= n; lb.month = r.month; lb.total = r.total;
    if (lb.pending > 0) again = 9000;
  } catch (e) {
    if (e.code === 'too_fast') again = 9000;
    else if (e.code === 'day_cap') lb.pending = 0;
    else if (e.code === 'not_joined') { lb = {}; }
    // network or other errors: keep the points and try again next time
  }
  save();
  sending = false;
  if (again) timer = setTimeout(lbFlush, again);
}

// ---------- page ----------
const monthName = (d) => d.toLocaleDateString('en-GB', { month: 'long' });
const fmtDay = (s) => s ? new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';

export function renderLeaderboard(app, { setTitle, toast, openSettings }) {
  setTitle('Leaderboard');
  const board = sessionStorage.getItem('rfl-lb-board') === 'all' ? 'all' : 'month';
  const now = new Date(), next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  app.innerHTML = `
    <nav class="crumbs"><a href="#/">Home</a> <span>/</span> Leaderboard</nav>
    <section class="lbhead">
      <div><p class="eyebrow">Optional · just for fun</p><h1>Leaderboard</h1>
      <p class="muted">Every exercise you solve after joining gives <b>1 point</b>. The monthly board starts again from zero on the 1st of each month, so everyone gets a fresh chance. The all-time board keeps every point.</p></div>
    </section>
    ${lbEnabled() ? '' : '<section class="panel lbpanel"><h2>Coming soon</h2><p class="muted">The leaderboard is not switched on yet. Your progress is still saved in this browser as usual.</p></section>'}
    ${lbEnabled() && !lbJoined() ? `
    <section class="panel lbpanel lbjoin">
      <h2>Join with a nickname</h2>
      <p class="muted small">Pick a nickname, not your real name. Only your nickname, your points and the date you last practised are saved on the leaderboard server (in the EU). You can leave at any time and everything is deleted. <a href="#/privacy">Privacy note</a></p>
      <form class="lbform" id="lbForm" autocomplete="off">
        <input id="lbNick" maxlength="20" placeholder="e.g. ${esc(nickIdea())}" aria-label="Nickname" spellcheck="false">
        <button class="btn ghost" type="button" data-idea title="Suggest a nickname">🎲 Suggest one</button>
        <button class="btn primary" type="submit">Join the leaderboard</button>
      </form>
      <p class="lberr small" id="lbErr" role="alert"></p>
    </section>` : ''}
    ${lbEnabled() && lbJoined() ? `<section class="panel lbpanel lbme"><p>You are on the leaderboard as <b>${esc(lbNick())}</b>. <a href="#" id="lbSettings">Change nickname or leave</a></p></section>` : ''}
    ${lbEnabled() ? `
    <section class="panel lbpanel">
      <div class="lbtabs" role="tablist">
        <button role="tab" class="${board === 'month' ? 'on' : ''}" data-b="month">${monthName(now)}</button>
        <button role="tab" class="${board === 'all' ? 'on' : ''}" data-b="all">All time</button>
      </div>
      <p class="muted small lbnote">${board === 'month' ? `Points from ${monthName(now)}. Starts again on 1 ${monthName(next)}.` : 'All points since the leaderboard started. Never reset.'}</p>
      <div id="lbTable"><p class="muted">Loading…</p></div>
    </section>` : ''}`;

  document.getElementById('lbSettings')?.addEventListener('click', (ev) => { ev.preventDefault(); openSettings(); });
  app.querySelectorAll('.lbtabs button').forEach((b) => b.onclick = () => { sessionStorage.setItem('rfl-lb-board', b.dataset.b); renderLeaderboard(app, { setTitle, toast, openSettings }); });
  const form = document.getElementById('lbForm');
  wireIdeas(app);
  if (form) form.onsubmit = async (ev) => {
    ev.preventDefault();
    const err = document.getElementById('lbErr'), btn = form.querySelector('button');
    err.textContent = ''; btn.disabled = true;
    try {
      const nick = await lbJoin(document.getElementById('lbNick').value, form.parentElement);
      toast(`Welcome, <b>${esc(nick)}</b>! Solve exercises to collect points.`);
      renderLeaderboard(app, { setTitle, toast, openSettings });
    } catch (e) { err.textContent = e.text || msg(e.code); btn.disabled = false; }
  };
  if (!lbEnabled()) return;
  lbFlush().catch(() => {}).then(() => api('lb_board', { p_board: board, p_token: lb.token || null })).then((r) => {
    const el = document.getElementById('lbTable'); if (!el) return;
    r.rows = withRivals(r.rows);
    if (!r.rows.length) { el.innerHTML = `<p class="muted">No points yet${board === 'month' ? ' this month' : ''}. Solve an exercise to be first!</p>`; return; }
    const max = r.rows[0].points;
    el.innerHTML = `${podiumHTML(r.rows)}${raceHTML(r.rows, { joined: lbJoined(), nick: lbNick() })}<table class="lbtable"><thead><tr><th>#</th><th>Nickname</th><th class="num">Points</th><th class="num">Last practised</th></tr></thead><tbody>
      ${r.rows.map((x, i) => `<tr class="${x.me ? 'me' : ''} ${x.rank <= 3 ? 'top' + x.rank : ''}"><td>${x.rank}</td><td>${esc(x.nickname)}${x.me ? ' <span class="youtag">you</span>' : ''}${barHTML(x.points, max)}</td><td class="num">${x.points}</td><td class="num muted">${fmtDay(x.last)}</td></tr>`).join('')}
      </tbody></table>`;
  }).catch((e) => { const el = document.getElementById('lbTable'); if (el) el.innerHTML = `<p class="muted">${esc(msg(e.code))}</p>`; });
}

// ---------- small preview for the home page: top 10 this month ----------
export function renderLbPreview(el) {
  if (!el) return;
  const now = new Date();
  const head = `<div class="sechead"><h2>Leaderboard</h2><a class="btn ghost small" href="#/leaderboard">See the full board →</a></div>`;
  if (!lbEnabled()) { el.innerHTML = head + '<div class="panel lbprev"><p class="muted">Coming soon.</p></div>'; return; }
  const me = lbJoined() ? `<p class="lbprevme">You are on the board as <b>${esc(lbNick())}</b>. Every exercise you solve gives 1 point.</p>`
    : `<div class="lbprevjoin"><p>Join with a nickname and collect 1 point for every exercise you solve. It is optional, and you can leave at any time.</p><a class="btn primary" href="#/leaderboard">Join the leaderboard</a></div>`;
  el.innerHTML = `${head}<div class="panel lbprev"><p class="muted small lbnote">Top 10 in ${monthName(now)}. The board starts again on the 1st of every month.</p><div class="lbprevtable"><p class="muted">Loading…</p></div>${me}</div>`;
  // The board was fetched in the background (lbPrefetch) or on an earlier visit to this page, so it can be drawn at once
  // and the page does not jump while it slides in. A fresh copy is still fetched and swapped in quietly.
  const draw = (r) => {
    const t = el.querySelector('.lbprevtable'); if (!t) return;
    const all = withRivals(r.rows), rows = all.filter((x) => x.rank <= 10 || x.me).slice(0, 11), max = rows.length ? rows[0].points : 0;
    if (!rows.length) { t.innerHTML = `<p class="muted">No points yet this month. Solve an exercise to be first!</p>`; return; }
    t.innerHTML = `<div class="lbprevviz">${podiumHTML(all)}${lbJoined() ? raceHTML(all, { joined: true, nick: lbNick() }) : ''}</div><table class="lbtable"><thead><tr><th>#</th><th>Nickname</th><th class="num">Points</th></tr></thead><tbody>
      ${rows.filter((x) => x.rank > 3 || x.me).map((x) => `<tr class="${x.me ? 'me' : ''} ${x.rank <= 3 ? 'top' + x.rank : ''}"><td>${x.rank}</td><td>${esc(x.nickname)}${x.me ? ' <span class="youtag">you</span>' : ''}${barHTML(x.points, max)}</td><td class="num">${x.points}</td></tr>`).join('')}
      </tbody></table>`;
  };
  const had = prevBoard && prevBoard.token === (lb.token || null) ? prevBoard.r : null;
  if (had) draw(had);
  if (had && Date.now() - prevBoard.at < 30000) return; // just fetched
  const fresh = prevPending || fetchPrev();
  fresh.then((r) => { if (!had || JSON.stringify(r.rows) !== JSON.stringify(had.rows)) draw(r); })
    .catch((e) => { if (had) return; const t = el.querySelector('.lbprevtable'); if (t) t.innerHTML = `<p class="muted">${esc(msg(e.code))}</p>`; });
}
let prevBoard = null, prevPending = null;
function fetchPrev() {
  const token = lb.token || null;
  const p = prevPending = api('lb_board', { p_board: 'month', p_token: token }).then((r) => { prevBoard = { token, r, at: Date.now() }; return r; });
  p.catch(() => {}).then(() => { if (prevPending === p) prevPending = null; });
  return p;
}
// called while the browser is idle on the start page, so the preview is ready before the course opens
export function lbPrefetch() { if (lbEnabled() && !prevBoard && !prevPending) fetchPrev().catch(() => {}); }

// ---------- settings section ----------
export function lbSettingsHTML() {
  if (!lbEnabled()) return '';
  return `<h3>Leaderboard</h3>
    ${lbJoined() ? `<p class="muted small">You are on the leaderboard as <b>${esc(lbNick())}</b>. Change your nickname, or leave: that deletes your nickname and points from the server right away.</p>
      <form class="lbform" data-lbform="rename" autocomplete="off"><input name="nick" maxlength="20" value="${esc(lbNick())}" aria-label="Nickname" spellcheck="false"><button class="btn ghost" type="button" data-idea title="Suggest a nickname">🎲</button><button class="btn ghost" type="submit">Save nickname</button></form>
      <p class="lberr small" data-lberr role="alert"></p>
      <div class="checkrow"><a class="btn ghost" href="#/leaderboard" data-x="close">See the leaderboard</a><button class="btn ghost danger" data-x="lbremove">Remove me from the leaderboard</button></div>`
    : `<p class="muted small">Optional. Join with a nickname to collect points for solved exercises. Nothing is shared until you join. <a href="#/privacy" data-x="close">Privacy note</a></p>
      <form class="lbform" data-lbform="join" autocomplete="off"><input name="nick" maxlength="20" placeholder="e.g. ${esc(nickIdea())}" aria-label="Nickname" spellcheck="false"><button class="btn ghost" type="button" data-idea title="Suggest a nickname">🎲</button><button class="btn ghost" type="submit">Join</button></form>
      <p class="lberr small" data-lberr role="alert"></p>`}`;
}
// 🎲 buttons fill the nickname box next to them with a random plant-and-finance name
function wireIdeas(root) {
  root.querySelectorAll('[data-idea]').forEach((b) => b.onclick = () => {
    const inp = b.parentElement.querySelector('input');
    let v; do { v = nickIdea(); } while (v === inp.value);
    inp.value = v; inp.focus();
  });
}
export function wireLbSettings(d, { rerender, toast, after }) {
  wireIdeas(d);
  const form = d.querySelector('[data-lbform]');
  if (form) form.onsubmit = async (ev) => {
    ev.preventDefault();
    const err = d.querySelector('[data-lberr]');
    err.textContent = '';
    try {
      const nick = await lbJoin(form.nick.value, form.parentElement);
      toast(form.dataset.lbform === 'join' ? `You joined the leaderboard as <b>${esc(nick)}</b>.` : `Nickname changed to <b>${esc(nick)}</b>.`);
      rerender(); after();
    } catch (e) { err.textContent = e.text || msg(e.code); }
  };
  const rm = d.querySelector('[data-x="lbremove"]');
  if (rm) rm.onclick = async () => {
    if (!window.confirm('Remove your nickname and all your points from the leaderboard? This deletes them from the server and cannot be undone. Your own progress in this browser stays.')) return;
    try { await lbRemove(); toast('You left the leaderboard. Your nickname and points are deleted.'); rerender(); after(); }
    catch (e) { const err = d.querySelector('[data-lberr]'); if (err) err.textContent = e.text || msg(e.code); }
  };
}
