// Pictures on the spreadsheet: float above the cells, can be moved, resized and deleted.
// The picture files live in this browser's IndexedDB (no size trouble with localStorage);
// the sheet only saves where each picture is: { id, x, y, w, h } in px from the top-left of cell A1.

const DB = 'rfl-pics', STORE = 'pics';
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => { dbp = null; rej(r.error); };
  });
  return dbp;
}
const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(STORE, mode); const out = fn(t.objectStore(STORE)); t.oncomplete = () => res(out.result); t.onerror = () => rej(t.error); }); };
export const putPic = (id, blob) => tx('readwrite', (s) => s.put(blob, id));
export const getPic = (id) => tx('readonly', (s) => s.get(id)).catch(() => null);
export const clearPics = () => new Promise((res) => { try { const r = indexedDB.deleteDatabase(DB); r.onsuccess = r.onerror = r.onblocked = () => res(); } catch (_) { res(); } });

// saved data is untrusted: keep only sensible pictures
export function cleanPics(list) {
  if (!Array.isArray(list)) return [];
  const n = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi;
  return list.filter((p) => p && typeof p.id === 'string' && /^p[a-z0-9]{6,24}$/.test(p.id) && n(p.x, -50, 20000) && n(p.y, -50, 40000) && n(p.w, 8, 4000) && n(p.h, 8, 4000))
    .slice(0, 30).map((p) => ({ id: p.id, x: Math.round(p.x), y: Math.round(p.y), w: Math.round(p.w), h: Math.round(p.h) }));
}

// makes a big photo smaller before saving it (longest side 1600 px)
export async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
  const png = /png|gif|svg/.test(file.type);
  if (k === 1 && (file.type === 'image/png' || file.type === 'image/jpeg') && file.size < 1.5e6) { bmp.close?.(); return { blob: file, w, h }; }
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  if (!png) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
  ctx.drawImage(bmp, 0, 0, w, h); bmp.close?.();
  const blob = await new Promise((res) => cv.toBlob(res, png ? 'image/png' : 'image/jpeg', 0.85));
  return { blob, w, h };
}

const urls = new Map(); // id -> object URL (made once per page)
async function urlFor(id) {
  if (urls.has(id)) return urls.get(id);
  const b = await getPic(id);
  const u = b ? URL.createObjectURL(b) : null;
  if (u) urls.set(id, u);
  return u;
}

export function wirePics(view) {
  const layer = document.createElement('div');
  layer.className = 'piclayer';
  view.wrap.appendChild(layer);
  view.picLayer = layer;
  let selId = null;
  const origin = () => { const b = view.boxOf({ c1: 0, r1: 0, c2: 0, r2: 0 }); return { x: b.left, y: b.top }; };

  const place = () => {
    const o = origin();
    layer.querySelectorAll('.pic').forEach((el) => {
      const p = view.images.find((q) => q.id === el.dataset.id); if (!p) return;
      Object.assign(el.style, { left: `${o.x + p.x}px`, top: `${o.y + p.y}px`, width: `${p.w}px`, height: `${p.h}px` });
    });
  };
  const select = (id) => { selId = id; layer.querySelectorAll('.pic').forEach((el) => el.classList.toggle('on', el.dataset.id === id)); };
  const remove = (id) => { view.images = view.images.filter((p) => p.id !== id); render(); view.onFmt(); view.refocus(); };

  const render = () => {
    const have = new Set(view.images.map((p) => p.id));
    layer.querySelectorAll('.pic').forEach((el) => { if (!have.has(el.dataset.id)) el.remove(); });
    view.images.forEach((p) => {
      if (layer.querySelector(`.pic[data-id="${p.id}"]`)) return;
      const el = document.createElement('div');
      el.className = 'pic'; el.dataset.id = p.id; el.tabIndex = 0;
      el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Picture. Drag to move, drag a corner to resize, Delete to remove.');
      el.innerHTML = '<img alt="" draggable="false"><button type="button" class="picx" title="Delete picture" aria-label="Delete picture">×</button>'
        + ['nw', 'ne', 'sw', 'se'].map((k) => `<i class="ph ph-${k}" data-h="${k}"></i>`).join('');
      urlFor(p.id).then((u) => { const img = el.querySelector('img'); if (u) img.src = u; else el.classList.add('missing'); });
      el.addEventListener('pointerdown', (e) => start(e, p.id, el));
      el.querySelector('.picx').addEventListener('click', (e) => { e.stopPropagation(); remove(p.id); });
      el.addEventListener('keydown', (e) => {
        const q = view.images.find((x) => x.id === p.id); if (!q) return;
        if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(p.id); }
        else if (e.key === 'Escape') { select(null); view.refocus(); }
        else if (e.key.startsWith('Arrow')) {
          e.preventDefault(); const d = e.shiftKey ? 10 : 1;
          if (e.key === 'ArrowLeft') q.x -= d; if (e.key === 'ArrowRight') q.x += d; if (e.key === 'ArrowUp') q.y -= d; if (e.key === 'ArrowDown') q.y += d;
          place(); view.onFmt();
        }
      });
      el.addEventListener('focus', () => select(p.id));
      layer.appendChild(el);
    });
    place();
    select(selId && have.has(selId) ? selId : null);
  };

  // move, or resize from a corner (keeps the shape; hold Shift to stretch freely)
  const start = (e, id, el) => {
    if (e.button !== 0 || e.target.closest('.picx')) return;
    e.preventDefault(); el.focus({ preventScroll: true }); select(id);
    const p = view.images.find((q) => q.id === id); if (!p) return;
    const h = e.target.dataset.h, sx = e.clientX, sy = e.clientY, s = { ...p };
    el.setPointerCapture?.(e.pointerId);
    document.documentElement.classList.add('picdrag');
    const mv = (ev) => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (!h) { p.x = Math.max(-40, s.x + dx); p.y = Math.max(-40, s.y + dy); }
      else {
        let w = s.w + (h.includes('e') ? dx : -dx), hh = s.h + (h.includes('s') ? dy : -dy);
        if (!ev.shiftKey) {
          // one smooth scale from both directions (the bigger one wins), so the size never jumps
          const k = Math.max(16 / Math.min(s.w, s.h), w / s.w, hh / s.h);
          w = s.w * k; hh = s.h * k;
        }
        w = Math.max(16, w); hh = Math.max(16, hh);
        p.x = h.includes('w') ? s.x + s.w - w : s.x; p.y = h.includes('n') ? s.y + s.h - hh : s.y;
        p.w = Math.round(w); p.h = Math.round(hh);
      }
      place();
    };
    const up = () => {
      el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      document.documentElement.classList.remove('picdrag');
      p.x = Math.round(p.x); p.y = Math.round(p.y);
      if (p.x !== s.x || p.y !== s.y || p.w !== s.w || p.h !== s.h) view.onFmt();
    };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  };

  document.addEventListener('pointerdown', (e) => { if (selId && !e.target.closest('.pic')) select(null); }, true);

  view.renderPics = render;
  view.placePics = place;
  // adds a picture file at the active cell (or at a cell given by ref)
  view.insertPicture = async (file, ref) => {
    if (!file || !/^image\//.test(file.type)) return false;
    let out;
    try { out = await shrink(file); } catch (_) { view.toast?.('This picture could not be opened.'); return false; }
    const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    try { await putPic(id, out.blob); } catch (_) { view.toast?.('There is no room to save the picture in this browser.'); return false; }
    const k = Math.min(1, 360 / out.w, 280 / out.h);
    const at = ref || view.sel, [c, r] = [at.charCodeAt(0) - 65, +at.slice(1) - 1];
    const b = view.boxOf({ c1: c, r1: r, c2: c, r2: r }), o = origin();
    view.images.push({ id, x: Math.round(b.left - o.x), y: Math.round(b.top - o.y), w: Math.round(out.w * k), h: Math.round(out.h * k) });
    render(); view.onFmt();
    const el = layer.querySelector(`.pic[data-id="${id}"]`); if (el) { el.focus({ preventScroll: true }); select(id); }
    return true;
  };
  view.pickPicture = () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.addEventListener('change', () => { if (inp.files[0]) view.insertPicture(inp.files[0]); });
    inp.click();
  };
  render();
}
