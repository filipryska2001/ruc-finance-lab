// Drawing on the spreadsheet, like Excel's Draw tab: pens, a highlighter and an eraser.
// Lines float above the cells. The sheet saves them with its formats as
// { c: colour, w: width, h: 1 for highlighter, p: [x, y, x, y, ...] } in px from the top-left of cell A1.

export const PENS = [
  { id: 'black', c: '#1f2a2a', w: 2, name: 'Black pen' },
  { id: 'red', c: '#d0312d', w: 2, name: 'Red pen' },
  { id: 'pencil', c: '#7b8287', w: 1.5, name: 'Pencil' },
  { id: 'hl', c: '#ffe14d', w: 14, h: 1, name: 'Yellow highlighter' },
  { id: 'blue', c: '#1f5fbf', w: 2, name: 'Blue pen' },
  { id: 'green', c: '#2f8a4f', w: 2, name: 'Green pen' },
];
const MAX_STROKES = 300, MAX_POINTS = 12000;

// saved data is untrusted: keep only sensible lines
export function cleanInk(list) {
  if (!Array.isArray(list)) return [];
  let total = 0;
  const out = [];
  for (const s of list.slice(0, MAX_STROKES)) {
    if (!s || typeof s.c !== 'string' || !/^#[0-9a-f]{6}$/i.test(s.c) || !Array.isArray(s.p)) continue;
    const w = typeof s.w === 'number' && isFinite(s.w) ? Math.min(40, Math.max(0.5, s.w)) : 2;
    const p = s.p.slice(0, 4000).filter((v) => typeof v === 'number' && isFinite(v) && v > -100 && v < 40000).map(Math.round);
    if (p.length < 2 || p.length % 2) continue;
    total += p.length; if (total > MAX_POINTS * 2) break;
    out.push({ c: s.c, w, ...(s.h ? { h: 1 } : {}), p });
  }
  return out;
}

export function wireInk(view) {
  const cv = document.createElement('canvas');
  cv.className = 'inklayer';
  cv.setAttribute('aria-hidden', 'true');
  view.wrap.appendChild(cv);
  view.tool = null; // null = select cells; otherwise a pen from PENS, or 'eraser'
  view.penW = 1; // thickness: 0.6 thin, 1 medium, 2 thick
  const origin = () => { const b = view.boxOf({ c1: 0, r1: 0, c2: 0, r2: 0 }); return { x: b.left, y: b.top }; };
  let o = { x: 0, y: 0 };

  const strokePath = (ctx, s) => {
    ctx.beginPath();
    ctx.lineWidth = s.w; ctx.strokeStyle = s.c === '#1f2a2a' && view.dark() ? '#e9ece7' : s.c; // the black pen writes light on the dark theme
    ctx.globalAlpha = s.h ? 0.42 : 1;
    ctx.globalCompositeOperation = s.h && !view.dark() ? 'multiply' : 'source-over';
    const p = s.p;
    ctx.moveTo(p[0], p[1]);
    if (p.length === 2) ctx.lineTo(p[0] + 0.1, p[1]); // a single dot
    // smooth lines: a curve through the middle of each pair of points
    for (let i = 2; i < p.length - 2; i += 2) ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
    if (p.length > 2) ctx.lineTo(p[p.length - 2], p[p.length - 1]);
    ctx.stroke();
  };
  let live = null;
  const draw = () => {
    const t = view.table, w = t.offsetWidth, h = t.offsetHeight, k = Math.min(2, devicePixelRatio || 1);
    const need = (view.ink.length || live) ? 1 : 0;
    cv.classList.toggle('hidden', !need && !view.tool);
    if (!need && !view.tool) return;
    if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.style.width = `${w}px`; cv.style.height = `${h}px`; }
    o = origin();
    const ctx = cv.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(k, 0, 0, k, k * o.x, k * o.y);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // highlighter goes under the pens, like ink in Excel
    [...view.ink, ...(live ? [live] : [])].sort((a, b) => (b.h ? 1 : 0) - (a.h ? 1 : 0)).forEach((s) => strokePath(ctx, s));
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  };
  view.drawInk = draw;
  view.dark = () => document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);

  const at = (e) => { const r = cv.getBoundingClientRect(); return [Math.round(e.clientX - r.left - o.x), Math.round(e.clientY - r.top - o.y)]; };
  const eraseAt = ([x, y]) => {
    const before = view.ink.length;
    view.ink = view.ink.filter((s) => { const r = Math.max(8, s.w / 2 + 4); for (let i = 0; i < s.p.length; i += 2) if (Math.hypot(s.p[i] - x, s.p[i + 1] - y) <= r) return false; return true; });
    if (view.ink.length !== before) { draw(); return true; }
    return false;
  };
  let erased = false, lastP = null;
  cv.addEventListener('mousedown', (e) => { if (view.tool) e.preventDefault(); }); // no text gets selected while you draw
  cv.addEventListener('pointerdown', (e) => {
    if (!view.tool || e.button > 0) return;
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    o = origin();
    const p = at(e);
    if (view.tool === 'eraser') { erased = eraseAt(p); return; }
    const pen = view.tool;
    live = { c: pen.c, w: Math.round(pen.w * (pen.h ? 1 : view.penW) * 10) / 10, ...(pen.h ? { h: 1 } : {}), p: p.slice() };
    lastP = p; draw();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!view.tool || !(e.buttons & 1)) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    if (view.tool === 'eraser') { evs.forEach((ev) => { if (eraseAt(at(ev))) erased = true; }); return; }
    if (!live) return;
    evs.forEach((ev) => { const p = at(ev); if (Math.hypot(p[0] - lastP[0], p[1] - lastP[1]) >= 2) { live.p.push(p[0], p[1]); lastP = p; } });
    draw();
  });
  const end = () => {
    if (view.tool === 'eraser') { if (erased) { view.onFmt(); } erased = false; return; }
    if (!live) return;
    if (view.ink.length < MAX_STROKES) view.ink.push(live);
    else view.toast('The sheet is full of drawings. Erase some to draw more.');
    live = null; draw(); view.onFmt();
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);

  // pick a tool: a pen, 'eraser', or null to go back to selecting cells
  view.setTool = (t) => {
    view.tool = t;
    view.el.classList.toggle('drawing', !!t);
    view.el.classList.toggle('erasing', t === 'eraser');
    draw();
    view.onTool?.();
  };
  view.clearInk = () => { if (!view.ink.length) return; view.ink = []; draw(); view.onFmt(); view.toast('All drawings removed. Ctrl+Z brings them back.'); };
  // Esc puts the pen down and goes back to selecting cells
  const onKey = (e) => { if (!view.el.isConnected) { removeEventListener('keydown', onKey, true); return; } if (e.key === 'Escape' && view.tool) { e.preventDefault(); e.stopPropagation(); view.setTool(null); } };
  addEventListener('keydown', onKey, true);
  new ResizeObserver(draw).observe(view.table);
  draw();
}
