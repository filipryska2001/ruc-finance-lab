// Find and Replace, Go To and Sort, like Excel's Home > Editing group.
// Find looks in what you typed (formulas) or in what the cells show (values); Replace changes what you typed.
import { COLS, shiftFormula, splitRef, refName } from './sheet.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reEsc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

let dlg = null; // one Find window at a time

// every cell in the order Excel walks through them: row by row
function cellsInOrder(view) {
  const refs = Object.keys(view.model.raw).filter((r) => view.model.get(r) !== '');
  return refs.map((r) => [r, ...splitRef(r)]).sort((a, b) => a[2] - b[2] || a[1] - b[1]).map((x) => x[0]);
}

export function showFind(view, tab = 'find') {
  if (dlg && dlg.isConnected) { dlg.setTab(tab); return; }
  const d = document.createElement('dialog');
  d.className = 'finddlg';
  d.setAttribute('aria-label', 'Find and Replace');
  d.innerHTML = `<div class="fdhead"><div class="fdtabs" role="tablist">
      <button type="button" data-t="find" role="tab">Find</button><button type="button" data-t="replace" role="tab">Replace</button><button type="button" data-t="goto" role="tab">Go To</button></div>
      <button type="button" class="fdx" data-x aria-label="Close">×</button></div>
    <div class="fdbody" data-p="find">
      <label class="fdrow"><span>Find what</span><input type="text" data-f="what" autocomplete="off" spellcheck="false"></label>
      <label class="fdrow fdrep"><span>Replace with</span><input type="text" data-f="with" autocomplete="off" spellcheck="false"></label>
      <div class="fdopts">
        <label><input type="checkbox" data-f="case"> Match case</label>
        <label><input type="checkbox" data-f="whole"> Match entire cell</label>
        <label class="fdlook">Look in <select data-f="look"><option value="f">Formulas</option><option value="v">Values</option></select></label>
      </div>
      <div class="fdbtns">
        <button type="button" class="btn small ghost fdrep" data-a="repall">Replace All</button>
        <button type="button" class="btn small ghost fdrep" data-a="rep">Replace</button>
        <button type="button" class="btn small ghost" data-a="all">Find All</button>
        <button type="button" class="btn small" data-a="next">Find Next</button>
      </div>
      <p class="fdmsg" role="status"></p>
      <div class="fdlist hidden"></div>
    </div>
    <div class="fdbody hidden" data-p="goto">
      <label class="fdrow"><span>Go to cell</span><input type="text" data-f="ref" placeholder="e.g. B5 or A1:C10" autocomplete="off" spellcheck="false"></label>
      <div class="fdbtns"><button type="button" class="btn small" data-a="go">Go</button></div>
      <p class="fdmsg fdgomsg" role="status"></p>
    </div>`;
  document.body.appendChild(d);
  dlg = d;
  const q = (s) => d.querySelector(s);
  const f = (k) => q(`[data-f="${k}"]`);
  const msg = q('.fdmsg'), list = q('.fdlist');
  let mode = tab;
  d.setTab = (t) => {
    mode = t;
    d.querySelectorAll('.fdtabs button').forEach((b) => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-selected', String(b.dataset.t === t)); });
    q('[data-p="find"]').classList.toggle('hidden', t === 'goto');
    q('[data-p="goto"]').classList.toggle('hidden', t !== 'goto');
    d.querySelectorAll('.fdrep').forEach((el) => el.classList.toggle('hidden', t !== 'replace'));
    if (t === 'replace') f('look').value = 'f'; // like Excel: Replace works on what you typed
    f('look').disabled = t === 'replace';
    const inp = t === 'goto' ? f('ref') : f('what');
    if (t === 'goto') inp.value = view.range ? `${refName(view.range.c1, view.range.r1)}:${refName(view.range.c2, view.range.r2)}` : view.sel;
    requestAnimationFrame(() => { inp.focus(); inp.select(); });
  };

  const textOf = (ref) => (f('look').value === 'v' ? view.shown(ref) : view.model.get(ref));
  const matcher = () => {
    const what = f('what').value;
    if (!what) return null;
    const flags = f('case').checked ? '' : 'i';
    const body = reEsc(what);
    return { test: new RegExp(f('whole').checked ? `^${body}$` : body, flags), all: new RegExp(f('whole').checked ? `^${body}$` : body, flags + 'g') };
  };
  // inside a selected block only, like Excel; otherwise the whole sheet
  const scope = () => {
    const g = view.range;
    const refs = cellsInOrder(view);
    if (!g) return refs;
    return refs.filter((r) => { const [c, rr] = splitRef(r); return c >= g.c1 && c <= g.c2 && rr >= g.r1 && rr <= g.r2; });
  };
  const hits = () => { const m = matcher(); if (!m) return []; return scope().filter((r) => m.test.test(textOf(r))); };
  const say = (t) => { msg.textContent = t; };
  const select = (ref) => {
    if (view.range) { // keep the block, move the active cell inside it
      view.keepRange = true; view.inputs[ref]?.focus(); view.keepRange = false;
    } else view.goTo(ref);
    view.inputs[ref]?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    // the Find window keeps the keyboard, so Enter finds the next one
    requestAnimationFrame(() => (mode === 'goto' ? f('ref') : f('what')).focus());
  };
  const next = () => {
    const h = hits();
    if (!f('what').value) return say('Type what you are looking for.');
    if (!h.length) return say(`Nothing found for “${f('what').value}”.`);
    const [sc, sr] = splitRef(view.sel);
    const after = h.find((r) => { const [c, rr] = splitRef(r); return rr > sr || (rr === sr && c > sc); }) || h[0];
    select(after);
    say(`${h.indexOf(after) + 1} of ${h.length}`);
    return after;
  };
  const findAll = () => {
    const h = hits();
    if (!f('what').value) return say('Type what you are looking for.');
    say(h.length ? `${h.length} cell${h.length === 1 ? '' : 's'} found` : `Nothing found for “${f('what').value}”.`);
    list.classList.toggle('hidden', !h.length);
    list.innerHTML = h.slice(0, 200).map((r) => `<button type="button" data-r="${r}"><b>${r}</b><span>${esc(view.model.get(r))}</span><span>${esc(view.shown(r))}</span></button>`).join('');
  };
  const replaceIn = (ref, m) => {
    const raw = view.model.get(ref);
    const out = f('whole').checked ? f('with').value : raw.replace(m.all, () => f('with').value);
    if (out === raw) return false;
    view.model.set(ref, out);
    return true;
  };
  const after = () => { view.onChange(view.model.raw); view.inEdit = false; view.fbar.value = view.model.get(view.sel); view.refresh(); if (view.range) view.showStats(); };
  const rep = () => {
    const m = matcher(); if (!m) return say('Type what you are looking for.');
    // Excel: Replace changes the selected cell if it matches, then jumps to the next match
    if (m.test.test(view.model.get(view.sel)) && replaceIn(view.sel, m)) after();
    const h = hits();
    if (!h.length) return say('Done. There are no more matches.');
    next();
  };
  const repAll = () => {
    const m = matcher(); if (!m) return say('Type what you are looking for.');
    const h = hits();
    let n = 0;
    h.forEach((r) => { if (replaceIn(r, m)) n++; });
    if (n) after();
    say(n ? `Done. ${n} cell${n === 1 ? '' : 's'} changed. Ctrl+Z undoes it.` : `Nothing found for “${f('what').value}”.`);
    list.classList.add('hidden');
  };
  const go = () => {
    const t = f('ref').value.trim().toUpperCase().replace(/\$/g, '');
    const gm = q('.fdgomsg');
    const m = t.match(/^([A-Z])(\d{1,3})(?::([A-Z])(\d{1,3}))?$/);
    const ok = (c, r) => COLS.indexOf(c) >= 0 && +r >= 1 && +r <= 200;
    if (!m || !ok(m[1], m[2]) || (m[3] && !ok(m[3], m[4]))) { gm.textContent = 'Write a cell like B5, or a block like A1:C10.'; return; }
    const a = m[1] + m[2], b = m[3] ? m[3] + m[4] : null;
    const [c1, r1] = splitRef(a), [c2, r2] = b ? splitRef(b) : [c1, r1];
    view.ensure(Math.max(c1, c2), Math.max(r1, r2));
    view.goTo(a);
    if (b && b !== a) view.setRange(a, b);
    view.inputs[a]?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    d.close();
  };

  d.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x !== undefined) return d.close();
    if (b.dataset.t) return d.setTab(b.dataset.t);
    if (b.dataset.r) return select(b.dataset.r);
    ({ next, all: findAll, rep, repall: repAll, go })[b.dataset.a]?.();
  });
  d.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); d.close(); return; }
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type === 'text') { e.preventDefault(); if (mode === 'goto') go(); else next(); }
  });
  d.addEventListener('input', () => { say(''); list.classList.add('hidden'); });
  d.addEventListener('close', () => { d.remove(); if (dlg === d) dlg = null; view.refocus(); });
  // drag the window by its top bar, so it never covers what you need
  const head = q('.fdhead');
  head.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    const r = d.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const mv = (ev) => { d.style.left = `${Math.max(0, Math.min(innerWidth - 80, ev.clientX - dx))}px`; d.style.top = `${Math.max(0, Math.min(innerHeight - 40, ev.clientY - dy))}px`; d.style.right = 'auto'; };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });
  d.show(); // not modal: you can still click cells while it is open, like in Excel
  d.setTab(tab);
}

// the block of filled cells around the active cell (Excel's "current region")
function region(view) {
  const filled = (c, r) => c >= 0 && r >= 0 && view.model.get(refName(c, r)) !== '';
  let [c1, r1] = splitRef(view.sel), c2 = c1, r2 = r1;
  if (!filled(c1, r1)) return null;
  let grew = true;
  while (grew) {
    grew = false;
    const rowHas = (r) => { for (let c = c1; c <= c2; c++) if (filled(c, r)) return true; return false; };
    const colHas = (c) => { for (let r = r1; r <= r2; r++) if (filled(c, r)) return true; return false; };
    if (r1 > 0 && rowHas(r1 - 1)) { r1--; grew = true; }
    if (r2 < view.nr - 1 && rowHas(r2 + 1)) { r2++; grew = true; }
    if (c1 > 0 && colHas(c1 - 1)) { c1--; grew = true; }
    if (c2 < view.nc - 1 && colHas(c2 + 1)) { c2++; grew = true; }
  }
  return { c1, r1, c2, r2 };
}

// Sort A to Z (or Z to A) by the column of the active cell. Whole rows of the block move together,
// with their formats; formulas move along like in Excel. A first row with titles stays on top.
export function sortBlock(view, desc) {
  const g = view.range && (view.range.r2 > view.range.r1) ? { ...view.range } : region(view);
  if (!g || g.r2 <= g.r1) { view.toast('Click a cell inside a list (or select the list) to sort it.'); return; }
  if (view.merges.some((m) => !(m.c2 < g.c1 || m.c1 > g.c2 || m.r2 < g.r1 || m.r1 > g.r2))) { view.toast('Unmerge the cells first, then sort.'); return; }
  const key = Math.min(Math.max(splitRef(view.sel)[0], g.c1), g.c2);
  const val = (r) => { const ref = refName(key, r); if (view.model.get(ref) === '') return null; try { return view.model.value(ref); } catch (_) { return null; } };
  const isNum = (v) => typeof v === 'number';
  // a title row: text on top of numbers
  const first = val(g.r1);
  let start = g.r1;
  if (first != null && !isNum(first)) { let nums = 0; for (let r = g.r1 + 1; r <= g.r2; r++) if (isNum(val(r))) nums++; if (nums) start = g.r1 + 1; }
  const rows = [];
  for (let r = start; r <= g.r2; r++) rows.push({ r, v: val(r) });
  // numbers before text, empty cells always last (like Excel)
  const rank = (v) => (v == null || v === '' ? 2 : isNum(v) ? 0 : 1);
  rows.sort((a, b) => {
    const ra = rank(a.v), rb = rank(b.v);
    if (ra !== rb) return ra === 2 || rb === 2 ? ra - rb : desc ? rb - ra : ra - rb;
    if (ra === 2) return a.r - b.r;
    const c = ra === 0 ? a.v - b.v : String(a.v).localeCompare(String(b.v), undefined, { sensitivity: 'base', numeric: true });
    return (desc ? -c : c) || a.r - b.r;
  });
  if (rows.every((x, i) => x.r === start + i)) { view.toast('Already in that order.'); return; }
  const raw = {}, fmt = {};
  for (let r = start; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) { const ref = refName(c, r); raw[ref] = view.model.get(ref); fmt[ref] = view.fmt[ref]; }
  rows.forEach((x, i) => {
    const to = start + i;
    for (let c = g.c1; c <= g.c2; c++) {
      const from = refName(c, x.r), ref = refName(c, to), v = raw[from];
      view.model.set(ref, v.startsWith('=') ? shiftFormula(v, 0, to - x.r) : v);
      if (fmt[from]) view.fmt[ref] = { ...fmt[from] }; else delete view.fmt[ref];
    }
  });
  view.onChange(view.model.raw); view.onFmt(view.fmt);
  view.inEdit = false; view.fbar.value = view.model.get(view.sel);
  view.refresh();
  view.setRange(refName(g.c1, start), refName(g.c2, g.r2));
  view.toast(`Sorted ${rows.length} rows by column ${COLS[key]}, ${desc ? 'largest to smallest (Z to A)' : 'smallest to largest (A to Z)'}. Ctrl+Z undoes it.`);
}
