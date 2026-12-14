// Resizable work area: drag the bar between the question and the spreadsheet to change their widths,
// drag the bottom edge of the spreadsheet (or of My notes) to change its height. Sizes are remembered.
const LKEY = 'rfl-layout-v1';
const load = () => { try { return JSON.parse(localStorage.getItem(LKEY)) || {}; } catch (_) { return {}; } };
const save = (v) => { try { localStorage.setItem(LKEY, JSON.stringify(v)); } catch (_) {} };
const wide = () => window.matchMedia('(min-width: 981px)').matches;

// remembers the height of a box with resize: vertical (CSS) under layout[name]
function rememberHeight(el, name, min, max) {
  if (!el) return;
  const lay = load();
  if (lay[name]) el.style.height = `${Math.max(min, Math.min(max, lay[name]))}px`;
  let t;
  new ResizeObserver(() => {
    if (!el.isConnected || !el.offsetHeight || !el.style.height) return; // only sizes the student set by dragging
    clearTimeout(t);
    t = setTimeout(() => { const l = load(); l[name] = Math.round(el.offsetHeight); save(l); }, 250);
  }).observe(el);
}

// grid: the .exgrid element. kind: 'practice' or 'exam' (they keep their own column widths)
export function wireLayout(grid, kind = 'practice') {
  if (!grid) return;
  const sticky = grid.querySelector(':scope > .rightcol') || grid.querySelector(':scope > .panel.right');
  const leftKey = `${kind}Left`;
  const lay = load();
  const setLeft = (px) => {
    if (px == null) { grid.style.removeProperty('--exl'); return null; }
    const w = grid.clientWidth, v = Math.round(Math.max(260, Math.min(w - 380, px)));
    grid.style.setProperty('--exl', `${v}px`);
    return v;
  };
  if (lay[leftKey] && wide()) setLeft(lay[leftKey]);

  // the drag bar sits in the gap between the two columns
  const bar = document.createElement('div');
  bar.className = 'exsplit';
  bar.setAttribute('role', 'separator'); bar.setAttribute('aria-orientation', 'vertical'); bar.tabIndex = 0;
  bar.title = 'Drag to make the spreadsheet wider or narrower. Double-click to reset.';
  bar.setAttribute('aria-label', 'Resize the spreadsheet');
  grid.appendChild(bar);
  const left = grid.firstElementChild;
  const place = () => { bar.style.left = `${left.offsetWidth + 2}px`; };
  const store = (v) => { const l = load(); if (v == null) delete l[leftKey]; else l[leftKey] = v; save(l); };
  bar.addEventListener('pointerdown', (ev) => {
    if (!wide()) return;
    ev.preventDefault(); bar.setPointerCapture(ev.pointerId);
    document.documentElement.classList.add('dragsplit');
    const x0 = grid.getBoundingClientRect().left;
    let v = null;
    const move = (e) => { v = setLeft(e.clientX - x0 - 10); place(); };
    const up = () => { bar.removeEventListener('pointermove', move); document.documentElement.classList.remove('dragsplit'); if (v != null) store(v); };
    bar.addEventListener('pointermove', move);
    bar.addEventListener('pointerup', up, { once: true });
    bar.addEventListener('pointercancel', up, { once: true });
  });
  bar.addEventListener('dblclick', () => { setLeft(null); store(null); place(); });
  bar.addEventListener('keydown', (ev) => {
    if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
    ev.preventDefault();
    store(setLeft(left.offsetWidth + (ev.key === 'ArrowRight' ? 40 : -40))); place();
  });

  // heights
  rememberHeight(grid.querySelector('.gridwrap'), 'sheetH', 180, 1000);
  rememberHeight(grid.querySelector('#noteText'), 'notesH', 80, 900);

  // the right column follows you down the page; if it is taller than the window, it scrolls until its bottom shows, then stays
  const fit = () => {
    place();
    if (!sticky) return;
    const h = sticky.offsetHeight;
    sticky.style.top = `${Math.min(84, window.innerHeight - h - 16)}px`;
  };
  const ro = new ResizeObserver(fit);
  ro.observe(grid); if (sticky) ro.observe(sticky);
  window.addEventListener('resize', fit);
  fit();
}
