// Resizable work area. The question column keeps one width.
// Drag the corner of the spreadsheet to make it wider and taller: the work area then grows out of the centred
// page column, on both sides (the question slides towards the left edge of the screen), up to almost
// the full screen. My notes has the same grips. Sizes are remembered.
const LKEY = 'rfl-layout-v1';
const load = () => { try { return JSON.parse(localStorage.getItem(LKEY)) || {}; } catch (_) { return {}; } };
const save = (v) => { try { localStorage.setItem(LKEY, JSON.stringify(v)); } catch (_) {} };
const wide = () => window.matchMedia('(min-width: 981px)').matches;

// Formulas drawer width: drag its left edge (like a column edge in Excel), double-click for the normal width.
// Kept in rfl-layout-v1 as drawerW and set as --drw on <html>, which the drawer and the page margins use.
const DRW = 460;
const clampDW = (px) => Math.max(280, Math.min(px, window.innerWidth - 560));
const drawerW = () => Math.min(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--drw')) || DRW, window.innerWidth * 0.92);
const setDW = (px) => { if (px) document.documentElement.style.setProperty('--drw', `${Math.round(px)}px`); else document.documentElement.style.removeProperty('--drw'); };
let wantDW = load().drawerW || 0, draggingDW = false;
if (wantDW) setDW(clampDW(wantDW));
function drawerSplit() {
  if (document.querySelector('.drwsplit')) return;
  const sp = document.createElement('div');
  sp.className = 'drwsplit'; sp.tabIndex = 0; sp.setAttribute('role', 'separator'); sp.setAttribute('aria-orientation', 'vertical');
  sp.setAttribute('aria-label', 'Drag to change the width of the formulas'); sp.title = 'Drag to make the formulas wider or narrower. Double-click to reset.';
  document.body.appendChild(sp);
  const store = (px) => { wantDW = px ? Math.round(px) : 0; const l = load(); if (wantDW) l.drawerW = wantDW; else delete l.drawerW; save(l); };
  sp.addEventListener('pointerdown', (ev) => {
    ev.preventDefault(); sp.setPointerCapture(ev.pointerId); document.documentElement.classList.add('dragcol'); draggingDW = true;
    const x0 = ev.clientX, w0 = drawerW(); let w = w0;
    const move = (e) => { w = clampDW(w0 - (e.clientX - x0)); setDW(w); window.dispatchEvent(new Event('resize')); };
    const up = () => { sp.removeEventListener('pointermove', move); document.documentElement.classList.remove('dragcol'); draggingDW = false; store(w); };
    sp.addEventListener('pointermove', move);
    sp.addEventListener('pointerup', up, { once: true });
    sp.addEventListener('pointercancel', up, { once: true });
  });
  sp.addEventListener('dblclick', () => { setDW(0); store(0); window.dispatchEvent(new Event('resize')); });
  sp.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); const w = clampDW(drawerW() + (e.key === 'ArrowLeft' ? 20 : -20)); setDW(w); store(w); window.dispatchEvent(new Event('resize'));
  });
  // a smaller window: keep the saved width but fit it (never while dragging)
  window.addEventListener('resize', () => { if (!draggingDW && wantDW) setDW(clampDW(wantDW)); });
}

// grid: the .exgrid element. kind: 'practice' or 'exam' (they keep their own column widths)
export function wireLayout(grid, kind = 'practice', { work = true } = {}) {
  drawerSplit();
  if (!grid) return;
  // the formulas drawer may be gone after a redraw (e.g. the exam result page): don't keep its room
  if (!document.querySelector('dialog.drawer[open], dialog#recapDlg[open]')) document.body.classList.remove('drawer-open');
  const sticky = grid.querySelector(':scope > .rightcol') || grid.querySelector(':scope > .panel.right');
  const lay = load();
  // the question column has one fixed width (set in CSS, never a % of the growing area), so it keeps its shape and only slides
  // how far the work area reaches out of the page column (px in total, split over both sides)
  const growKey = `${kind}Grow`;
  let grow = lay[growKey] || 0;
  // where the work area sits without growing: the page column (measured on main, which never slides, so the
  // page-change animation of its children can't fool it)
  const natural = () => {
    const m = grid.closest('main') || grid.parentElement, r = m.getBoundingClientRect(), cs = getComputedStyle(m);
    return { left: r.left + parseFloat(cs.paddingLeft), right: r.right - parseFloat(cs.paddingRight) };
  };
  const applyGrow = (want) => {
    grid.style.marginLeft = ''; grid.style.marginRight = '';
    if (!wide() || (work && grid.isConnected)) return 0;
    const n = natural();
    const vw = document.documentElement.clientWidth - (document.body.classList.contains('drawer-open') && window.innerWidth >= 1200 ? drawerW() + 10 : 0);
    const roomL = Math.max(0, n.left - 16), roomR = Math.max(0, vw - 16 - n.right);
    const g = Math.max(0, Math.min(want, roomL + roomR));
    // grow evenly on both sides (the question slides left, the sheet's right edge follows the mouse); when one side runs out of room, use the other
    let gl = Math.min(g / 2, roomL); const gr = Math.min(g - gl, roomR); gl = Math.min(g - gr, roomL);
    if (gl) grid.style.marginLeft = `${-gl}px`;
    if (gr) grid.style.marginRight = `${-gr}px`;
    return gl + gr;
  };
  applyGrow(grow);

  
  // grips on all four outer corners of a card: each one grows the box away from its own corner.
  // Width: the whole work area grows (the question keeps its width and slides). Height: the box inside the card (hEl).
  const addGrips = (card, hEl, hKey, minH, maxH, what) => {
    if (!card || !hEl) return;
    if (lay[hKey]) hEl.style.height = `${Math.max(minH, Math.min(maxH, lay[hKey]))}px`;
    const reset = () => {
      grow = applyGrow(0); hEl.style.height = '';
      const l = load(); delete l[growKey]; delete l[hKey]; save(l); fit();
    };
    ['br', 'bl'].forEach((corner) => { // only the bottom corners: the card grows downwards anyway
      const sx = corner[1] === 'r' ? 1 : -1, sy = corner[0] === 'b' ? 1 : -1;
      const grip = document.createElement('div');
      grip.className = `sheetgrip g-${corner}`;
      grip.title = `Drag to make ${what} bigger or smaller (wider and taller). Double-click to reset.`;
      grip.setAttribute('aria-hidden', 'true');
      card.appendChild(grip);
      grip.addEventListener('pointerdown', (ev) => {
        ev.preventDefault(); ev.stopPropagation(); grip.setPointerCapture(ev.pointerId);
        document.documentElement.classList.add('draggrip', `drag-${corner}`);
        const x0 = ev.clientX, y0 = ev.clientY, g0 = grow, h0 = hEl.offsetHeight;
        const move = (e) => {
          if (wide()) grow = applyGrow(Math.max(0, g0 + 2 * (e.clientX - x0) * sx));
          if (hEl.offsetParent) hEl.style.height = `${Math.max(minH, Math.min(maxH, h0 + (e.clientY - y0) * sy))}px`;
          fit();
        };
        const up = () => {
          grip.removeEventListener('pointermove', move); document.documentElement.classList.remove('draggrip', `drag-${corner}`);
          const l = load(); l[growKey] = grow; if (hEl.offsetParent) l[hKey] = hEl.offsetHeight; save(l);
        };
        grip.addEventListener('pointermove', move);
        grip.addEventListener('pointerup', up, { once: true });
        grip.addEventListener('pointercancel', up, { once: true });
      });
      grip.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); }); // a grip on the notes header must not fold the notes
      grip.addEventListener('dblclick', reset);
    });
  };
  const gw = grid.querySelector('.gridwrap');
  addGrips(gw && (gw.closest('.panel') || gw.parentElement), gw, 'sheetH', 180, 1400, 'the spreadsheet');
  // My notes: same grips. In the exam the notes card is redrawn for each problem, so add them again when that happens.
  const notesGrips = () => {
    const nt = grid.querySelector('#noteText'), card = nt && nt.closest('.notes');
    if (card && !card.querySelector(':scope > .sheetgrip')) addGrips(card, nt, 'notesH', 80, 900, 'your notes');
  };
  notesGrips();
  new MutationObserver(() => { if (grid.isConnected) notesGrips(); }).observe(grid, { childList: true, subtree: true });

  // Work view (wide screens): the page itself never scrolls. Three parts sit side by side and each scrolls on its own:
  // the exercise on the left (top to bottom), the title + spreadsheet in the middle, the formulas drawer on the right.
  // The title moves above the spreadsheet with CSS only (html.workview: main becomes a grid, .exgrid/.exwork use
  // display: contents), so nothing in the page is moved around.
  const left = grid.querySelector(':scope > .left');
  const panes = [left, sticky].filter(Boolean);
  const main = grid.closest('main');
  const root = document.documentElement;
  let wantLW = 0, draggingLW = false; // the exercise width the student chose (px, 0 = normal) and whether they are dragging it now
  const fit = () => {
    if (!grid.isConnected) { root.classList.remove('workview'); if (main) { main.style.removeProperty('--workh'); main.style.removeProperty('--lw'); } return; }
    if (!wide() || !work) {
      root.classList.remove('workview'); if (main) { main.style.removeProperty('--workh'); main.style.removeProperty('--lw'); }
      panes.forEach((el) => { el.classList.remove('ownscroll'); el.style.maxHeight = ''; });
      // a normal scrolling page (e.g. the exam result): the spreadsheet follows you down and fits in the window
      if (wide() && sticky) { sticky.classList.add('ownscroll'); sticky.style.maxHeight = `${Math.max(240, window.innerHeight - 96)}px`; }
      return;
    }
    root.classList.add('workview');
    if (wantLW && !draggingLW) setLW(clampLW(wantLW)); // own exercise width, fitted again after the window changed size (never while dragging)
    panes.forEach((el) => el.classList.add('ownscroll'));
    if (window.scrollY) window.scrollTo(0, 0);
    const bar = document.getElementById('fbbar'); // the answer bar at the bottom of practice pages covers the window's bottom
    const bh = bar ? bar.getBoundingClientRect().height : 0;
    const top = main ? main.getBoundingClientRect().top : 76;
    if (main) main.style.setProperty('--workh', `${Math.max(320, window.innerHeight - top - bh)}px`);
  };
  // drag edge between the exercise and the spreadsheet: drag it to make the exercise wider or narrower,
  // like the edge of a column in Excel. Double-click goes back to the normal width. Remembered per kind.
  const lwKey = `${kind}LeftW`;
  wantLW = lay[lwKey] || 0;
  const setLW = (px) => { if (!main) return; if (px) main.style.setProperty('--lw', `${Math.round(px)}px`); else main.style.removeProperty('--lw'); };
  const clampLW = (px) => { const w = main ? main.clientWidth - 32 : window.innerWidth; return Math.max(260, Math.min(px, w - 340)); };
  const trackW = () => parseFloat(getComputedStyle(main).gridTemplateColumns) || left.getBoundingClientRect().width; // the exercise column's width in px
  if (left && main) {
    if (lay[lwKey]) setLW(clampLW(lay[lwKey]));
    const sp = document.createElement('div');
    sp.className = 'colsplit'; sp.tabIndex = 0; sp.setAttribute('role', 'separator'); sp.setAttribute('aria-orientation', 'vertical');
    sp.setAttribute('aria-label', 'Drag to change the width of the exercise'); sp.title = 'Drag to make the exercise wider or narrower. Double-click to reset.';
    grid.appendChild(sp);
    const store = (px) => { wantLW = px ? Math.round(px) : 0; const l = load(); if (px) l[lwKey] = Math.round(px); else delete l[lwKey]; save(l); };
    sp.addEventListener('pointerdown', (ev) => {
      ev.preventDefault(); sp.setPointerCapture(ev.pointerId); root.classList.add('dragcol'); draggingLW = true;
      const x0 = ev.clientX, w0 = trackW();
      let w = w0;
      const move = (e) => { w = clampLW(w0 + e.clientX - x0); setLW(w); };
      const up = () => { sp.removeEventListener('pointermove', move); root.classList.remove('dragcol'); draggingLW = false; store(w); };
      sp.addEventListener('pointermove', move);
      sp.addEventListener('pointerup', up, { once: true });
      sp.addEventListener('pointercancel', up, { once: true });
    });
    sp.addEventListener('dblclick', () => { setLW(0); store(0); });
    sp.addEventListener('keydown', (e) => { // arrow keys move the edge too
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); const w = clampLW(trackW() + (e.key === 'ArrowRight' ? 20 : -20)); setLW(w); store(w);
    });
  }
  // nothing may scroll the page itself in the work view (e.g. "Show solution" jumping to the solution)
  const onScroll = () => {
    if (!grid.isConnected) { window.removeEventListener('scroll', onScroll); return; }
    if (root.classList.contains('workview') && window.scrollY) window.scrollTo(0, 0);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  const ro = new ResizeObserver(fit);
  ro.observe(grid); panes.forEach((el) => ro.observe(el));
  const onResize = () => { if (!grid.isConnected) { window.removeEventListener('resize', onResize); return; } applyGrow(grow); fit(); };
  window.addEventListener('resize', onResize);
  // the formulas drawer changes the room on the right
  new MutationObserver(() => { if (grid.isConnected) { applyGrow(grow); fit(); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  fit();
}
