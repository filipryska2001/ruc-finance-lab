// Reads an Excel file (.xlsx) or a CSV file in the browser, with no libraries.
// Gives back the cells (values and formulas), formats, merged cells and column / row sizes,
// in the same shape the spreadsheet uses. Only columns A–Z and rows 1–200 fit in the sheet.

const MAXC = 26, MAXR = 200;
const colIdx = (s) => s.split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
const refName = (c, r) => String.fromCharCode(65 + c) + (r + 1);
const splitA1 = (ref) => { const m = /^\$?([A-Z]{1,3})\$?(\d+)$/i.exec(ref || ''); return m ? [colIdx(m[1].toUpperCase()), +m[2] - 1] : null; };

// ---------- zip ----------
async function unzip(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf);
  let e = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('not a zip');
  const n = dv.getUint16(e + 10, true);
  let p = dv.getUint32(e + 16, true);
  const files = {}, dec = new TextDecoder();
  for (let k = 0; k < n; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
    const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
    files[name] = { method, data: u8.subarray(start, start + csize) };
    p += 46 + nl + xl + cl;
  }
  return files;
}
async function inflate(f) {
  if (f.method === 0) return f.data;
  if (f.method !== 8 || typeof DecompressionStream === 'undefined') throw new Error('unsupported');
  const s = new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

const els = (n, name) => (n ? [...n.getElementsByTagNameNS('*', name)] : []);
const el = (n, name) => els(n, name)[0] || null;
const kids = (n, name) => (n ? [...n.children].filter((c) => c.localName === name) : []);
const on = (n) => n && !['0', 'false'].includes(n.getAttribute('val') ?? '1');
const rgb = (n) => { const v = n?.getAttribute('rgb'); return v && /^[0-9a-f]{6,8}$/i.test(v) ? '#' + v.slice(-6).toLowerCase() : null; };

const FONTS = ['Calibri', 'Arial', 'Times New Roman', 'Courier New', 'Georgia'];
const BUILTIN = { 1: ['num', 0], 2: ['num', 2], 3: ['num', 0], 4: ['num', 2], 5: ['cur', 0], 6: ['cur', 0], 7: ['cur', 2], 8: ['cur', 2], 9: ['pct', 0], 10: ['pct', 2], 11: ['sci', 2], 37: ['num', 0], 38: ['num', 0], 39: ['num', 2], 40: ['num', 2], 48: ['sci', 1], 49: ['txt'] };
function numFmt(code) {
  const c = code.replace(/"[^"]*"|\\.|\[[^\]]*\]/g, (m) => (/kr|€|\$|DKK|EUR|USD/i.test(m) ? m : '')).split(';')[0];
  const dpm = /\.(0+)/.exec(c), dp = dpm ? dpm[1].length : 0;
  if (/%/.test(c)) return { nf: 'pct', dp };
  if (/E[+-]/i.test(c)) return { nf: 'sci', dp };
  if (c.trim() === '@') return { nf: 'txt' };
  if (/[yd]|mm|h{1,2}|ss/i.test(c) && !/[0#]/.test(c)) return null; // dates and times: shown as plain numbers
  if (/€|EUR/i.test(c)) return { nf: 'cur', sym: '€', dp };
  if (/\$|USD/.test(c)) return { nf: 'cur', sym: '$', dp };
  if (/kr|DKK/i.test(c)) return { nf: 'cur', sym: 'kr', dp };
  if (/[0#]/.test(c)) return { nf: 'num', dp };
  return null;
}

function readStyles(doc) {
  if (!doc) return [];
  const codes = {};
  els(doc, 'numFmt').forEach((n) => { codes[n.getAttribute('numFmtId')] = n.getAttribute('formatCode') || ''; });
  const fonts = kids(el(doc, 'fonts'), 'font').map((f) => ({
    b: on(el(f, 'b')), i: on(el(f, 'i')), u: !!el(f, 'u') && el(f, 'u').getAttribute('val') !== 'none', s: on(el(f, 'strike')),
    sz: +(el(f, 'sz')?.getAttribute('val') || 11), color: rgb(el(f, 'color')), name: el(f, 'name')?.getAttribute('val') || '',
  }));
  const fills = kids(el(doc, 'fills'), 'fill').map((f) => { const p = el(f, 'patternFill'); return p && p.getAttribute('patternType') === 'solid' ? rgb(el(p, 'fgColor')) : null; });
  const side = (b, k) => { const s = kids(b, k)[0]?.getAttribute('style'); return !s || s === 'none' ? 0 : ['medium', 'thick', 'double', 'mediumDashed', 'mediumDashDot', 'slantDashDot'].includes(s) ? 2 : true; };
  const borders = kids(el(doc, 'borders'), 'border').map((b) => ({ bl: side(b, 'left'), br: side(b, 'right'), bt: side(b, 'top'), bb: side(b, 'bottom') }));
  const f0 = fonts[0] || { sz: 11, name: 'Calibri' };
  return kids(el(doc, 'cellXfs'), 'xf').map((x) => {
    const o = {};
    const font = fonts[+x.getAttribute('fontId') || 0];
    if (font) {
      ['b', 'i', 'u', 's'].forEach((k) => { if (font[k]) o[k] = true; });
      if (font.color && font.color !== '#000000') o.color = font.color;
      if (font.sz !== f0.sz && font.sz >= 8 && font.sz <= 36) o.fs = font.sz;
      if (font.name !== f0.name && FONTS.includes(font.name)) o.font = font.name;
    }
    const fill = fills[+x.getAttribute('fillId') || 0]; if (fill) o.fill = fill;
    const bd = borders[+x.getAttribute('borderId') || 0]; if (bd) Object.entries(bd).forEach(([k, v]) => { if (v) o[k] = v; });
    const al = el(x, 'alignment');
    if (al) {
      const h = al.getAttribute('horizontal'), v = al.getAttribute('vertical');
      if (h === 'left' || h === 'right') o.al = h[0]; if (h === 'center' || h === 'centerContinuous') o.al = 'c';
      if (v === 'top') o.va = 't'; if (v === 'center') o.va = 'm';
      if (al.getAttribute('wrapText') === '1' || al.getAttribute('wrapText') === 'true') o.wrap = true;
    }
    const id = +x.getAttribute('numFmtId') || 0;
    const nf = id >= 164 || (codes[id] && !BUILTIN[id]) ? numFmt(codes[id] || '') : BUILTIN[id] ? { nf: BUILTIN[id][0], ...(BUILTIN[id][1] !== undefined ? { dp: BUILTIN[id][1] } : {}) } : null;
    if (nf) Object.assign(o, nf);
    return o;
  });
}

// ---------- .xlsx ----------
export async function readXlsx(buf, pick) {
  const files = await unzip(buf);
  const dec = new TextDecoder();
  const text = async (name) => { const f = files[name]; return f ? dec.decode(await inflate(f)) : null; };
  const xml = async (name) => { const t = await text(name); return t ? new DOMParser().parseFromString(t, 'application/xml') : null; };
  const wb = await xml('xl/workbook.xml');
  if (!wb) throw new Error('no workbook');
  const rels = {};
  els(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').forEach((r) => {
    let t = r.getAttribute('Target') || '';
    t = t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, '');
    rels[r.getAttribute('Id')] = t;
  });
  const sheets = els(wb, 'sheet').map((s) => ({ name: s.getAttribute('name') || 'Sheet', path: rels[s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || s.getAttribute('r:id')] }))
    .filter((s) => s.path && files[s.path]);
  if (!sheets.length) throw new Error('no sheets');
  const which = sheets.length > 1 && pick ? await pick(sheets.map((s) => s.name)) : 0;
  if (which == null || which < 0) return null;
  const sheet = sheets[which] || sheets[0];
  const strings = els(await xml('xl/sharedStrings.xml'), 'si').map((si) => els(si, 't').filter((t) => t.parentNode.localName !== 'rPh').map((t) => t.textContent).join(''));
  const styles = readStyles(await xml('xl/styles.xml'));
  const doc = await xml(sheet.path);
  const raw = {}, fmt = {}, merges = [], sizes = { cols: {}, rows: {} };
  const shared = {};
  let skipped = 0, maxC = 0, maxR = 0;
  let rowNo = -1;
  els(doc, 'row').forEach((row) => {
    rowNo = row.getAttribute('r') ? +row.getAttribute('r') - 1 : rowNo + 1;
    const r = rowNo;
    if (row.getAttribute('customHeight') === '1' && r < MAXR) { const ht = +row.getAttribute('ht'); if (ht > 0) sizes.rows[r] = Math.max(14, Math.min(400, Math.round(ht / 0.75))); }
    let colNo = -1;
    kids(row, 'c').forEach((c) => {
      const pos = splitA1(c.getAttribute('r')); const ci = pos ? pos[0] : colNo + 1; colNo = ci;
      const f = kids(c, 'f')[0], v = kids(c, 'v')[0]?.textContent ?? null, t = c.getAttribute('t') || 'n';
      let formula = f && f.textContent ? f.textContent : null;
      if (f && f.getAttribute('t') === 'shared') {
        const si = f.getAttribute('si');
        if (formula) shared[si] = { f: formula, c: ci, r };
        else if (shared[si]) formula = shiftRefs(shared[si].f, ci - shared[si].c, r - shared[si].r);
      }
      let value = null;
      if (formula) value = '=' + formula.replace(/_xlfn\.|_xlws\./g, '');
      else if (t === 's') value = strings[+v] ?? '';
      else if (t === 'inlineStr') value = els(c, 't').map((x) => x.textContent).join('');
      else if (t === 'b') value = v === '1' ? 'TRUE' : 'FALSE';
      else if (v != null) value = v;
      const st = styles[+c.getAttribute('s') || 0];
      const has = value != null && value !== '', styled = st && Object.keys(st).length;
      if (!has && !styled) return;
      if (ci >= MAXC || r >= MAXR) { if (has) skipped++; return; }
      const ref = refName(ci, r);
      if (has) { raw[ref] = String(value); maxC = Math.max(maxC, ci); maxR = Math.max(maxR, r); }
      if (styled) fmt[ref] = { ...st };
    });
  });
  els(doc, 'mergeCell').forEach((m) => {
    const [a, b] = (m.getAttribute('ref') || '').split(':'); const p = splitA1(a), q = splitA1(b);
    if (!p || !q) return;
    const g = { c1: Math.min(p[0], q[0]), r1: Math.min(p[1], q[1]), c2: Math.max(p[0], q[0]), r2: Math.max(p[1], q[1]) };
    if (g.c2 < MAXC && g.r2 < MAXR && (g.c2 > g.c1 || g.r2 > g.r1)) merges.push(g);
  });
  els(doc, 'col').forEach((col) => {
    const w = +col.getAttribute('width'); if (!(w > 0) || col.getAttribute('customWidth') !== '1') return;
    for (let i = +col.getAttribute('min') - 1; i <= Math.min(MAXC - 1, +col.getAttribute('max') - 1); i++) sizes.cols[i] = Math.max(30, Math.min(800, Math.round(w * 7)));
  });
  return { raw, fmt, merges, sizes, sheet: sheet.name, sheets: sheets.length, skipped, maxC, maxR };
}

// moves references in a shared formula, like copying it (a $ keeps a column or row fixed)
function shiftRefs(f, dc, dr) {
  return f.replace(/(^|[^A-Za-z0-9_.!])(\$?)([A-Z]{1,3})(\$?)(\d+)(?![A-Za-z0-9_(])/g, (m, pre, d1, col, d2, row) => {
    const c = d1 ? colIdx(col) : colIdx(col) + dc, r = d2 ? +row : +row + dr;
    if (c < 0 || r < 1) return pre + '#REF!';
    let s = '', n = c + 1; while (n > 0) { const k = (n - 1) % 26; s = String.fromCharCode(65 + k) + s; n = Math.floor((n - 1) / 26); }
    return pre + d1 + s + d2 + r;
  });
}

// ---------- .csv ----------
export function readCsv(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/)[0] || '';
  const delim = ['\t', ';', ','].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
    if (ch === '"' && cell === '') q = true;
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const raw = {}; let skipped = 0, maxC = 0, maxR = 0;
  rows.forEach((cols, r) => cols.forEach((v, c) => {
    v = v.trim(); if (!v) return;
    if (c >= MAXC || r >= MAXR) { skipped++; return; }
    if (delim === ';' && /^-?\d+,\d+$/.test(v)) v = v.replace(',', '.'); // Danish CSV: 1,5 means 1.5
    raw[refName(c, r)] = v; maxC = Math.max(maxC, c); maxR = Math.max(maxR, r);
  }));
  return { raw, fmt: {}, merges: [], sizes: { cols: {}, rows: {} }, sheet: 'CSV', sheets: 1, skipped, maxC, maxR };
}

export async function readSpreadsheetFile(file, pick) {
  const name = (file.name || '').toLowerCase();
  if (/\.(csv|txt|tsv)$/.test(name) || /csv|text\/plain/.test(file.type)) return readCsv(await file.text());
  if (/\.xls$/.test(name)) throw new Error('old-xls');
  return readXlsx(await file.arrayBuffer(), pick);
}
