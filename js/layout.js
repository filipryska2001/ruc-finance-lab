// Resizable work area. Drag the bar between the question and the spreadsheet to share the width between them.
// Drag the corner of the spreadsheet to make it wider and taller: the work area then grows out of the centred
// page column, on both sides (the question slides towards the left edge of the screen), up to almost
// the full screen. Drag the corner of My notes to change its height. Sizes are remembered.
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
  const maxLeft = kind === 'exam' ? 760 : 560;
  const setLeft = (px) => {
    if (px == null) { grid.style.removeProperty('--exl'); return null; }
    const w = grid.clientWidth, v = Math.round(Math.max(260, Math.min(w - 380, maxLeft, px))); // the question never gets stretched wide
    grid.style.setProperty('--exl', `${v}px`);
    return v;
  };
  if (lay[leftKey] && wide()) setLeft(lay[leftKey]);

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

  // the corner grip of the spreadsheet: drag right to widen (the work area grows), down to make it taller
  const gw = grid.querySelector('.gridwrap');
  if (gw) {
    if (lay.sheetH) gw.style.height = `${Math.max(180, Math.min(1400, lay.sheetH))}px`;
    // a grip on each corner of the spreadsheet card; each one grows the sheet away from its own corner
    const card = gw.closest('.panel') || gw.parentElement;
    const reset = () => {
      grow = applyGrow(0); setLeft(null); gw.style.height = '';
      const l = load(); delete l[growKey]; delete l[leftKey]; delete l.sheetH; save(l); fit();
    };
    ['br', 'bl', 'tr', 'tl'].forEach((corner) => {
      const sx = corner[1] === 'r' ? 1 : -1, sy = corner[0] === 'b' ? 1 : -1;
      const grip = document.createElement('div');
      grip.className = `sheetgrip g-${corner}`;
      grip.title = 'Drag to make the spreadsheet bigger or smaller (wider and taller). Double-click to reset.';
      grip.setAttribute('aria-hidden', 'true');
      card.appendChild(grip);
      grip.addEventListener('pointerdown', (ev) => {
        ev.preventDefault(); grip.setPointerCapture(ev.pointerId);
        document.documentElement.classList.add('draggrip', `drag-${corner}`);
        const x0 = ev.clientX, y0 = ev.clientY, g0 = grow, h0 = gw.offsetHeight;
        const lw0 = grid.firstElementChild.offsetWidth;
        const move = (e) => {
          const dx = (e.clientX - x0) * sx;
          if (wide()) {
            // the question keeps its width; the extra room all goes to the spreadsheet
            const want = g0 + 2 * dx;
            grow = applyGrow(want);
            setLeft(want < 0 ? lw0 - want : lw0); // smaller than normal: the question gets the room
          }
          gw.style.height = `${Math.max(180, Math.min(1400, h0 + (e.clientY - y0) * sy))}px`;
          fit();
        };
        const up = () => {
          grip.removeEventListener('pointermove', move); document.documentElement.classList.remove('draggrip', `drag-${corner}`);
          const l = load(); l[growKey] = grow; l.sheetH = gw.offsetHeight;
          if (grid.style.getPropertyValue('--exl')) l[leftKey] = grid.firstElementChild.offsetWidth;
          save(l);
        };
        grip.addEventListener('pointermove', move);
        grip.addEventListener('pointerup', up, { once: true });
        grip.addEventListener('pointercancel', up, { once: true });
      });
      grip.addEventListener('dblclick', reset);
    });
  }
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
  const onResize = () => { if (!grid.isConnected) { window.removeEventListener('resize', onResize); return; } applyGrow(grow); fit(); };
  window.addEventListener('resize', onResize);
  // the formulas drawer changes the room on the right
  new MutationObserver(() => { if (grid.isConnected) { applyGrow(grow); fit(); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  fit();
}
