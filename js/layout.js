// Resizable work area. The question column keeps one width.
// Drag the corner of the spreadsheet to make it wider and taller: the work area then grows out of the centred
// page column, on both sides (the question slides towards the left edge of the screen), up to almost
// the full screen. My notes has the same grips. Sizes are remembered.
const LKEY = 'rfl-layout-v1';
const load = () => { try { return JSON.parse(localStorage.getItem(LKEY)) || {}; } catch (_) { return {}; } };
const save = (v) => { try { localStorage.setItem(LKEY, JSON.stringify(v)); } catch (_) {} };
const wide = () => window.matchMedia('(min-width: 981px)').matches;

// grid: the .exgrid element. kind: 'practice' or 'exam' (they keep their own column widths)
export function wireLayout(grid, kind = 'practice') {
  if (!grid) return;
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
    if (!wide()) return 0;
    const n = natural();
    const vw = document.documentElement.clientWidth - (document.body.classList.contains('drawer-open') && window.innerWidth >= 1200 ? 470 : 0);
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

  // both columns stay in place and scroll on their own, like the formulas drawer: scrolling with the mouse over the
  // spreadsheet side moves only that side, and scrolling over the question side moves only the questions
  const left = grid.querySelector(':scope > .left');
  const panes = [left, sticky].filter(Boolean);
  const fit = () => {
    if (!panes.length) return;
    if (!wide()) { panes.forEach((el) => { el.classList.remove('ownscroll'); el.style.top = ''; el.style.maxHeight = ''; }); grid.style.paddingBottom = ''; return; }
    const top = 84;
    const bar = document.getElementById('fbbar'); // the answer bar at the bottom of practice pages covers the window's bottom
    const bh = bar ? bar.getBoundingClientRect().height : 0;
    // measured from where the columns start on screen now, so their bottoms are always reachable,
    // also at the top of the page before they start to stick
    const now = Math.max(top, grid.getBoundingClientRect().top);
    const mh = `${Math.max(240, window.innerHeight - now - bh - 12)}px`;
    panes.forEach((el) => { el.classList.add('ownscroll'); el.style.top = `${top}px`; el.style.maxHeight = mh; });
    // keep the page just long enough that the columns can always reach the top bar (the room is empty and below the window)
    grid.style.paddingBottom = `${Math.max(0, now - top)}px`;
  };
  // Scrolling down over a column first slides the page title away until the columns reach the top bar, then only that
  // column scrolls. Scrolling up: the column goes back to its top first, then the title comes back.
  const stuck = () => grid.getBoundingClientRect().top <= 85;
  panes.forEach((el) => el.addEventListener('wheel', (e) => {
    if (!el.classList.contains('ownscroll') || e.ctrlKey || !e.deltaY) return;
    if (e.target.closest && e.target.closest('.gridwrap, .rbmenu, .suggest, textarea')) {
      // the spreadsheet / notes scroll by themselves first; only take over once they can't move any more
      const inner = e.target.closest('.gridwrap, .rbmenu, .suggest, textarea');
      const can = e.deltaY > 0 ? inner.scrollTop + inner.clientHeight < inner.scrollHeight - 1 : inner.scrollTop > 0;
      if (can) return;
    }
    const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
    if (px > 0 && !stuck()) { e.preventDefault(); window.scrollBy(0, Math.min(px, grid.getBoundingClientRect().top - 84)); }
    else if (px < 0 && el.scrollTop <= 0 && window.scrollY > 0) { e.preventDefault(); window.scrollBy(0, px); }
  }, { passive: false }));
  let raf = 0;
  const onScroll = () => {
    if (!grid.isConnected) { window.removeEventListener('scroll', onScroll); return; }
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; fit(); });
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
