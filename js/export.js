// "Download my work": builds a real .xlsx file in the browser (no libraries).
// One Summary sheet, one Formulas sheet, and one sheet per exercise the student worked on,
// with their own spreadsheet cells (formulas kept live), their answers, the correct answers and the solution.
import { SITE } from './site.js';
import { rng, parseAnswer, candidates, close, fmtAnswer } from './core.js';
import { SheetModel, parseLiteral, parse, closeBrackets, cleanFmt, FUNC_HELP } from './sheet.js';
import { cleanPics, getPic } from './sheetpics.js';

// reads the picture files (from this browser's storage) for every sheet that has pictures
async function loadPics(sheets) {
  for (const s of sheets) {
    if (!s.pics?.length) continue;
    s.picData = [];
    for (const p of s.pics) {
      const b = await getPic(p.id); if (!b) continue;
      const ext = /png/.test(b.type) ? 'png' : /gif/.test(b.type) ? 'gif' : 'jpeg';
      s.picData.push({ ...p, ext, bytes: new Uint8Array(await b.arrayBuffer()) });
    }
  }
}

// ---------- tiny zip writer (stored, no compression) ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function zip(files) {
  const enc = new TextEncoder();
  const parts = [], central = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name), data = f.data || enc.encode(f.text), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
    h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
    parts.push(new Uint8Array(h.buffer), name, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
    c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
    central.push(new Uint8Array(c.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const csize = central.reduce((a, b) => a + b.length, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

// ---------- xlsx parts ----------
const x = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const colName = (i) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
// styles: 0 normal, 1 bold, 2 title, 3 percent, 4 two decimals, 5 wrapped text, 6 table header, 7 green, 8 red, 9 muted, 10 section heading
const S = { bold: 1, title: 2, pct: 3, num2: 4, wrap: 5, head: 6, ok: 7, bad: 8, muted: 9, section: 10 };
// The fixed styles above, plus one style per format the student gave their own cells (bold, fill, borders, number format ...).
const BASE = {
  fonts: [
  '<font><sz val="11"/><name val="Calibri"/></font>',
  '<font><b/><sz val="11"/><name val="Calibri"/></font>',
  '<font><b/><sz val="16"/><color rgb="FF2F5D50"/><name val="Calibri"/></font>',
  '<font><b/><sz val="11"/><color rgb="FF2F7A55"/><name val="Calibri"/></font>',
  '<font><b/><sz val="11"/><color rgb="FFB2513A"/><name val="Calibri"/></font>',
  '<font><i/><sz val="10"/><color rgb="FF6E7571"/><name val="Calibri"/></font>',
  '<font><b/><sz val="12"/><color rgb="FFC47B5C"/><name val="Calibri"/></font>',
],
  fills: [
  '<fill><patternFill patternType="none"/></fill>',
  '<fill><patternFill patternType="gray125"/></fill>',
  '<fill><patternFill patternType="solid"><fgColor rgb="FFE3EBE4"/><bgColor indexed="64"/></patternFill></fill>',
],
  borders: ['<border><left/><right/><top/><bottom/><diagonal/></border>'],
  xfs: [
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>',
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>',
  '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>',
  '<xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>',
  '<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>',
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>',
  '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>',
  '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>',
  '<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>',
  '<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1"/>',
  '<xf numFmtId="0" fontId="6" fillId="0" borderId="0" xfId="0" applyFont="1"/>',
],
};
let book = null;
function newBook() { book = { fonts: [...BASE.fonts], fills: [...BASE.fills], borders: [...BASE.borders], xfs: [...BASE.xfs], numFmts: [], seen: new Map() }; return book; }
const idx = (arr, item) => { let i = arr.indexOf(item); if (i < 0) { arr.push(item); i = arr.length - 1; } return i; };
const argb = (hex) => `FF${hex.slice(1).toUpperCase()}`;
// Excel number format code for a format from the ribbon
function numFmtCode(f) {
  const dp = f.dp ?? 2, d = dp ? '.' + '0'.repeat(dp) : '';
  if (f.nf === 'num') return `#,##0${d}`;
  if (f.nf === 'pct') return `0${d}%`;
  if (f.nf === 'sci') return `0${d}E+00`;
  if (f.nf === 'cur') { const sym = f.sym || 'kr'; return sym === 'kr' ? `#,##0${d} "kr"` : `"${sym}"#,##0${d}`; }
  return null;
}
// style index for a student's cell format (pct = the value was typed with a % sign)
function cellStyle(f, pct) {
  if (!book) newBook();
  f = f || {};
  const key = JSON.stringify([f, !!pct]);
  if (book.seen.has(key)) return book.seen.get(key);
  let numFmtId = 0;
  if (f.nf === 'txt') numFmtId = 49;
  else if (f.nf) { const code = numFmtCode(f); let k = book.numFmts.indexOf(code); if (k < 0) { book.numFmts.push(code); k = book.numFmts.length - 1; } numFmtId = 164 + k; }
  else if (pct) numFmtId = 10;
  const fontId = f.b || f.i || f.u || f.s || f.color || f.font || f.fs
    ? idx(book.fonts, `<font>${f.b ? '<b/>' : ''}${f.i ? '<i/>' : ''}${f.s ? '<strike/>' : ''}${f.u ? '<u/>' : ''}<sz val="${f.fs || 11}"/>${f.color ? `<color rgb="${argb(f.color)}"/>` : ''}<name val="${x(f.font || 'Calibri')}"/></font>`)
    : 0;
  const fillId = f.fill ? idx(book.fills, `<fill><patternFill patternType="solid"><fgColor rgb="${argb(f.fill)}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
  const side = (tag, v) => (v ? `<${tag} style="${v === 2 ? 'medium' : 'thin'}"><color auto="1"/></${tag}>` : `<${tag}/>`);
  const borderId = f.bl || f.br || f.bt || f.bb ? idx(book.borders, `<border>${side('left', f.bl)}${side('right', f.br)}${side('top', f.bt)}${side('bottom', f.bb)}<diagonal/></border>`) : 0;
  const al = [f.al ? `horizontal="${{ l: 'left', c: 'center', r: 'right' }[f.al]}"` : '', f.va ? `vertical="${{ t: 'top', m: 'center', b: 'bottom' }[f.va]}"` : '', f.wrap ? 'wrapText="1"' : ''].filter(Boolean).join(' ');
  const xf = `<xf numFmtId="${numFmtId}" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0"${numFmtId ? ' applyNumberFormat="1"' : ''}${fontId ? ' applyFont="1"' : ''}${fillId ? ' applyFill="1"' : ''}${borderId ? ' applyBorder="1"' : ''}${al ? ` applyAlignment="1"><alignment ${al}/></xf>` : '/>'}`;
  const out = idx(book.xfs, xf);
  book.seen.set(key, out);
  return out;
}
function stylesXml() {
  const b = book || newBook();
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${b.numFmts.length ? `<numFmts count="${b.numFmts.length}">${b.numFmts.map((c, i) => `<numFmt numFmtId="${164 + i}" formatCode="${x(c)}"/>`).join('')}</numFmts>` : ''}
<fonts count="${b.fonts.length}">${b.fonts.join('')}</fonts>
<fills count="${b.fills.length}">${b.fills.join('')}</fills>
<borders count="${b.borders.length}">${b.borders.join('')}</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="${b.xfs.length}">${b.xfs.join('')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
}

// A sheet is a sparse map { 'A1': cell }, cell = { v: number|string, f?: formula without '=', s?: style index }
class WS {
  constructor(name) { this.name = name; this.cells = {}; this.widths = {}; this.heights = {}; this.merges = []; this.pics = []; this.picData = null; }
  // a style on a cell that may be empty (fill, borders)
  style(col, row, s) { const k = colName(col) + (row + 1); if (this.cells[k]) this.cells[k].s = s; else this.cells[k] = { v: '', s, col, row, blank: true }; return this; }
  set(col, row, v, s, f) { if (v === '' || v == null) { if (!f) return this; } this.cells[colName(col) + (row + 1)] = { v, s, f, col, row }; return this; }
  width(col, w) { this.widths[col] = w; return this; }
  xml() {
    const rows = {};
    Object.values(this.cells).forEach((c) => { (rows[c.row] = rows[c.row] || []).push(c); });
    Object.keys(this.heights).forEach((r) => { rows[r] = rows[r] || []; });
    const cols = Object.keys(this.widths).map(Number).sort((a, b) => a - b).map((c) => `<col min="${c + 1}" max="${c + 1}" width="${this.widths[c]}" customWidth="1"/>`).join('');
    const body = Object.keys(rows).map(Number).sort((a, b) => a - b).map((r) => {
      const cs = rows[r].sort((a, b) => a.col - b.col).map((c) => {
        const ref = colName(c.col) + (r + 1), st = c.s ? ` s="${c.s}"` : '';
        if (c.blank) return `<c r="${ref}"${st}/>`;
        if (c.f) {
          const cached = typeof c.v === 'number' && isFinite(c.v) ? `<v>${c.v}</v>` : '';
          return `<c r="${ref}"${st}><f>${x(c.f)}</f>${cached}</c>`;
        }
        if (typeof c.v === 'number' && isFinite(c.v)) return `<c r="${ref}"${st}><v>${c.v}</v></c>`;
        return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${x(c.v)}</t></is></c>`;
      }).join('');
      const ht = this.heights[r] ? ` ht="${this.heights[r]}" customHeight="1"` : '';
      return `<row r="${r + 1}"${ht}>${cs}</row>`;
    }).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${cols ? `<cols>${cols}</cols>` : ''}<sheetData>${body}</sheetData>${this.merges.length ? `<mergeCells count="${this.merges.length}">${this.merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}${this.picData?.length ? '<drawing r:id="rId1"/>' : ''}</worksheet>`;
  }
}

function workbook(sheets) {
  const used = new Set();
  sheets.forEach((s) => {
    let n = s.name.replace(/[\[\]:*?/\\]/g, ' ').replace(/\s+/g, ' ').slice(0, 31).trim().replace(/^'+|'+$/g, '') || 'Sheet'; // Excel: no ' at either end
    let k = 2; const base = n;
    while (used.has(n.toLowerCase())) { const suf = ` (${k++})`; n = base.slice(0, 31 - suf.length) + suf; }
    used.add(n.toLowerCase()); s.name = n;
  });
  const files = [
    { name: '[Content_Types].xml', text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
    { name: '_rels/.rels', text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${x(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr fullCalcOnLoad="1"/></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', text: stylesXml() },
    ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, text: s.xml() })),
  ];
  // pictures: one drawing per sheet that has them
  let img = 0;
  const exts = new Set();
  sheets.forEach((s, i) => {
    if (!s.picData?.length) return;
    const n = i + 1;
    files[0].text = files[0].text.replace('</Types>', `<Override PartName="/xl/drawings/drawing${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>`);
    files.push({ name: `xl/worksheets/_rels/sheet${n}.xml.rels`, text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${n}.xml"/></Relationships>` });
    const rels = [], anchors = [];
    s.picData.forEach((p, k) => {
      img++; exts.add(p.ext);
      files.push({ name: `xl/media/image${img}.${p.ext}`, data: p.bytes });
      rels.push(`<Relationship Id="rId${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${img}.${p.ext}"/>`);
      const E = 9525, cx = Math.round(p.w * E), cy = Math.round(p.h * E);
      anchors.push(`<xdr:oneCellAnchor><xdr:from><xdr:col>${p.col}</xdr:col><xdr:colOff>${Math.round(p.colOff * E)}</xdr:colOff><xdr:row>${p.row}</xdr:row><xdr:rowOff>${Math.round(p.rowOff * E)}</xdr:rowOff></xdr:from><xdr:ext cx="${cx}" cy="${cy}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${k + 2}" name="Picture ${k + 1}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId${k + 1}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`);
    });
    files.push({ name: `xl/drawings/_rels/drawing${n}.xml.rels`, text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join('')}</Relationships>` });
    files.push({ name: `xl/drawings/drawing${n}.xml`, text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${anchors.join('')}</xdr:wsDr>` });
  });
  if (exts.size) files[0].text = files[0].text.replace('<Default Extension="xml"', `${[...exts].map((e) => `<Default Extension="${e}" ContentType="image/${e}"/>`).join('')}<Default Extension="xml"`);
  return zip(files);
}

// ---------- content helpers ----------
// HTML from the lecture files to plain text lines
function htmlToLines(html) {
  const d = document.createElement('div');
  d.innerHTML = html;
  d.querySelectorAll('sup').forEach((e) => e.replaceWith('^' + (e.textContent.length > 1 ? `(${e.textContent})` : e.textContent)));
  d.querySelectorAll('sub').forEach((e) => e.replaceWith('_' + e.textContent));
  d.querySelectorAll('td, th').forEach((e) => e.append('   '));
  d.querySelectorAll('p, div, tr, li, h3, h2, br').forEach((e) => e.append('\n'));
  return d.textContent.split('\n').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
const plain = (html) => htmlToLines(html).join(' ');

// Excel needs a prefix for newer functions, and commas as separators
// (formulas here have no text in quotes, so upper case is safe: Excel wants PV, not pv)
const toExcelFormula = (raw) => raw.slice(1).toUpperCase().replace(/(\d),(\d)/g, (m, a, b) => (raw.includes(';') ? `${a}.${b}` : m)).replace(/;/g, ',').replace(/\bNORM\.S\.DIST\(/gi, '_xlfn.NORM.S.DIST(').replace(/\b(VAR|STDEV)\.(S|P)\(/gi, '_xlfn.$1.$2(');

function resolveAnswer(txt, model) {
  const t = String(txt ?? '').trim();
  if (!t) return null;
  const m = t.match(/^=?\$?([A-Za-z])\$?(\d{1,3})$/);
  if (m) { let v; try { v = model.value((m[1] + m[2]).toUpperCase()); } catch (_) { v = null; } return typeof v === 'number' ? { v, pct: false } : null; }
  return parseAnswer(t);
}

// One sheet for one generated exercise. The student's cells keep their positions (A–H) so their formulas still work;
// the question, answers and solution go to the right, from column J.
function exerciseSheet(name, title, ex, st, extra, notes) {
  const ws = new WS(name);
  const raw = st?.sheet || {};
  const model = new SheetModel(raw);
  // the student's own formats from the ribbon (saved data, so cleaned first)
  const fmt = {}, merges = [];
  Object.entries(st?.fmt || {}).forEach(([k, v]) => { if (/^[A-Z]\d{1,3}$/.test(k)) { const c = cleanFmt(v); if (Object.keys(c).length) fmt[k] = c; } });
  (Array.isArray(st?.fmt?._m) ? st.fmt._m : []).forEach((g) => { if (g && [g.c1, g.r1, g.c2, g.r2].every((n) => Number.isInteger(n) && n >= 0 && n < 200) && g.c2 < 26 && (g.c2 > g.c1 || g.r2 > g.r1)) merges.push(g); });
  for (const ref in raw) {
    const m = ref.match(/^([A-Z])(\d+)$/); if (!m) continue;
    const col = m[1].charCodeAt(0) - 65, row = +m[2] - 1, r = closeBrackets(raw[ref]);
    let v; try { v = model.value(ref); } catch (_) { v = ''; }
    // a formula our sheet cannot read (like "=PV(") would make Excel refuse the file, so it goes in as text
    let ok = r[0] === '='; if (ok) { try { parse(r.slice(1)); } catch (_) { ok = false; } }
    const f = fmt[ref];
    if (ok) ws.set(col, row, typeof v === 'number' ? v : '', f ? cellStyle(f) : 0, toExcelFormula(r));
    else if (r[0] === '=') ws.set(col, row, r, f ? cellStyle(f) : 0);
    else {
      const lit = parseLiteral(r), pct = typeof lit === 'number' && /%\s*$/.test(r);
      if (f && f.nf === 'txt') ws.set(col, row, r, cellStyle(f));
      else ws.set(col, row, lit, f ? cellStyle(f, pct) : pct ? S.pct : 0);
    }
  }
  // formats on empty cells (fill, borders), merged cells and row heights
  for (const ref in fmt) { const m = ref.match(/^([A-Z])(\d+)$/); if (m && !(ref in raw)) ws.style(m[1].charCodeAt(0) - 65, +m[2] - 1, cellStyle(fmt[ref])); }
  merges.forEach((g) => ws.merges.push(`${colName(g.c1)}${g.r1 + 1}:${colName(g.c2)}${g.r2 + 1}`));
  // pictures: anchored to the cell under their top-left corner (sizes as on screen: column A 170 px, others 96, rows 28)
  const colW = (c) => +st?.sizes?.cols?.[c] || (c === 0 ? 170 : 96), rowH = (r) => +st?.sizes?.rows?.[r] || 28;
  cleanPics(st?.fmt?._img).forEach((p) => {
    let col = 0, x0 = Math.max(0, p.x); while (col < 25 && x0 >= colW(col)) { x0 -= colW(col); col++; }
    let row = 0, y0 = Math.max(0, p.y); while (row < 199 && y0 >= rowH(row)) { y0 -= rowH(row); row++; }
    ws.pics.push({ id: p.id, w: p.w, h: p.h, col, colOff: x0, row, rowOff: y0 });
  });
  Object.entries(st?.sizes?.rows || {}).forEach(([i, px]) => { if (+px > 0) ws.heights[+i] = Math.round(+px * 0.75 * 10) / 10; });
  // the student's own column widths (px / 7 ≈ Excel width units); the question etc. go right of the last used column
  let lastCol = 7;
  for (const ref of [...Object.keys(raw), ...Object.keys(fmt)]) { const m = ref.match(/^([A-Z])\d+$/); if (m) lastCol = Math.max(lastCol, m[1].charCodeAt(0) - 65); }
  merges.forEach((g) => { lastCol = Math.max(lastCol, g.c2); });
  for (let c = 0; c <= lastCol; c++) { const px = st?.sizes?.cols?.[c]; ws.width(c, px ? Math.max(4, Math.round(px / 7)) : c === 0 ? 26 : 14); }
  const J = lastCol + 2; let r = 0;
  ws.width(J - 1, 3); ws.width(J, 34); ws.width(J + 1, 18); ws.width(J + 2, 18); ws.width(J + 3, 12);
  ws.set(J, r++, title, S.title);
  if (extra) ws.set(J, r++, extra, S.muted);
  ws.set(J, r++, `Your own spreadsheet is on the left (columns A to ${String.fromCharCode(65 + lastCol)}), with your formulas.`, S.muted);
  r++;
  if (notes && notes.trim()) {
    ws.set(J, r++, 'My notes', S.section);
    notes.split('\n').forEach((line) => ws.set(J, r++, line.trimEnd() || ' '));
    r++;
  }
  ws.set(J, r++, 'Question', S.section);
  htmlToLines(ex.text).forEach((line) => ws.set(J, r++, line));
  r++;
  ws.set(J, r++, 'Answers', S.section);
  ws.set(J, r, 'What', S.head).set(J + 1, r, 'Your answer', S.head).set(J + 2, r, 'Correct answer', S.head).set(J + 3, r, 'Result', S.head); r++;
  let right = 0;
  ex.answers.forEach((a, i) => {
    const typed = st?.inputs?.[i] ?? '';
    const parsed = resolveAnswer(typed, model);
    const cands = candidates(parsed, a.kind);
    const hit = cands.find((c) => close(c, a.value, a.kind));
    const ok = hit !== undefined;
    if (ok) right++;
    const fmt = a.kind === 'pct' ? S.pct : a.kind === 'money' ? S.num2 : 0;
    ws.set(J, r, a.label);
    if (parsed) ws.set(J + 1, r, ok ? hit : cands[cands.length - 1], fmt); else ws.set(J + 1, r, typed ? String(typed) : 'no answer', S.muted);
    ws.set(J + 2, r, a.value, fmt);
    ws.set(J + 3, r, ok ? 'Correct' : parsed ? 'Wrong' : 'Not answered', ok ? S.ok : parsed ? S.bad : S.muted);
    r++;
  });
  r++;
  ws.set(J, r++, 'Step-by-step solution', S.section);
  ex.steps.forEach((s, i) => {
    ws.set(J, r++, `${i + 1}. ${plain(s.t)}`);
    if (s.x) ws.set(J, r++, `   Excel: ${s.x}`, S.muted);
    if (s.v) ws.set(J, r++, `   = ${plain(s.v)}`, S.bold);
  });
  if (Array.isArray(ex.hints) && ex.hints.length) {
    r++; ws.set(J, r++, 'Hints', S.section);
    ex.hints.forEach((h, i) => ws.set(J, r++, `${i + 1}. ${plain(h)}`));
  }
  return { ws, right, total: ex.answers.length, J, r };
}

// ---------- public: build and download the workbook for one lecture ----------
export async function downloadLectureWorkbook(l, { progress, state, tests }) {
  newBook();
  const sheets = [];
  const summary = new WS('Summary');
  sheets.push(summary);
  const today = new Date();
  let r = 0;
  summary.set(0, r++, `${SITE.name} · Lecture ${l.n}`, S.title);
  summary.set(0, r++, l.title, S.bold);
  summary.set(0, r++, `${l.chapters} · downloaded ${today.toISOString().slice(0, 10)}`, S.muted);
  r++;
  summary.set(0, r++, 'Exercise types', S.section);
  ['Exercise', 'Chapter', 'Status', 'Times checked', 'Times solved', 'Latest attempt', 'Sheet'].forEach((hd, c) => summary.set(c, r, hd, S.head)); r++;
  const exSheets = [];
  l.exercises.forEach((e, i) => {
    const k = `${l.id}/${e.id}`;
    const pr = progress[k] || {}, st = state[k];
    const worked = st && (pr.tries > 0 || Object.values(st.inputs || {}).some((v) => String(v).trim()));
    let latest = '', sheetName = '';
    if (worked) {
      const ex = e.gen(rng(st.seed));
      const out = exerciseSheet(`${i + 1} ${e.title}`, e.title, ex, st, `${e.ch} · practice`);
      exSheets.push(out.ws); latest = `${out.right} of ${out.total} correct`;
      out.ws._row = r;
    }
    summary.set(0, r, e.title).set(1, r, e.ch).set(2, r, pr.solved ? 'Solved' : pr.tries ? 'Tried, not solved yet' : 'Not started', pr.solved ? S.ok : pr.tries ? S.bad : S.muted);
    summary.set(3, r, pr.tries || 0).set(4, r, pr.correct || 0).set(5, r, latest);
    r++;
  });
  const solved = l.exercises.filter((e) => progress[`${l.id}/${e.id}`]?.solved).length;
  r++; summary.set(0, r, 'Solved exercise types', S.bold).set(1, r, `${solved} of ${l.exercises.length}`); r += 2;

  // tests
  const t = tests[l.id] || {};
  summary.set(0, r++, 'Tests', S.section);
  if (t.history?.length) {
    ['Date', 'Questions', 'Score'].forEach((hd, c) => summary.set(c, r, hd, S.head)); r++;
    t.history.forEach((hh) => { summary.set(0, r, new Date(hh.at).toISOString().slice(0, 16).replace('T', ' ')).set(1, r, hh.size).set(2, r, hh.pct / 100, S.pct); r++; });
    if (t.best) { r++; Object.keys(t.best).forEach((n) => { summary.set(0, r, `Best score, ${n} questions`, S.bold).set(2, r, t.best[n] / 100, S.pct); r++; }); }
  } else summary.set(0, r++, 'No finished tests yet.', S.muted);

  // latest test, question by question
  const testSheets = [];
  if (t.current?.items?.some((it) => it.result)) {
    t.current.items.forEach((it, j) => {
      const e = l.exercises.find((q) => q.id === it.id); if (!e || !it.result) return;
      const ex = e.gen(rng(it.seed));
      testSheets.push(exerciseSheet(`Test Q${j + 1} ${e.title}`, e.title, ex, it, `${e.ch} · latest test, question ${j + 1}${it.result.hints ? ` · ${it.result.hints} hint(s) used` : ''}`).ws);
    });
  }

  // formula recap
  const recap = new WS('Formulas');
  recap.width(0, 120);
  let rr = 0;
  recap.set(0, rr++, `Lecture ${l.n} formula recap`, S.title); rr++;
  const d = document.createElement('div'); d.innerHTML = l.recap || '';
  [...d.children].forEach((el) => {
    if (/^H\d$/.test(el.tagName)) { rr++; recap.set(0, rr++, el.textContent.trim(), S.section); }
    else htmlToLines(el.outerHTML).forEach((line) => recap.set(0, rr++, line));
  });

  summary.width(0, 46).width(1, 12).width(2, 22).width(3, 14).width(4, 13).width(5, 18).width(6, 30);
  sheets.push(recap, ...exSheets, ...testSheets);
  await loadPics(sheets);
  const blob = workbook(sheets);
  // sheet names are final after workbook(): fill the Sheet column
  exSheets.forEach((ws) => summary.set(6, ws._row, ws.name, S.muted));
  const final = workbook(sheets);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(final);
  a.download = `RUC-Finance-Lab_Lecture-${l.n}_${today.toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  void blob;
  return { exercises: exSheets.length, testQuestions: testSheets.length };
}

// ---------- public: one exercise, straight from the exercise page ----------
// The student's spreadsheet (formulas kept), the question, their answers, their notes, the solution, and the lecture formulas.
export async function downloadExerciseWorkbook(l, e, ex, st, notes) {
  newBook();
  const today = new Date().toISOString().slice(0, 10);
  const { ws } = exerciseSheet(e.title, e.title, ex, st, `${SITE.name} · Lecture ${l.n} · ${e.ch} · downloaded ${today}`, notes);
  const recap = new WS('Formulas');
  recap.width(0, 120);
  let rr = 0;
  recap.set(0, rr++, `Lecture ${l.n} formula recap`, S.title); rr++;
  const d = document.createElement('div'); d.innerHTML = l.recap || '';
  [...d.children].forEach((el) => {
    if (/^H\d$/.test(el.tagName)) { rr++; recap.set(0, rr++, el.textContent.trim(), S.section); }
    else htmlToLines(el.outerHTML).forEach((line) => recap.set(0, rr++, line));
  });
  await loadPics([ws]);
  const blob = workbook([ws, recap]);
  const slug = e.title.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Study-Greenhouse_L${l.n}_${slug}_${today}.xlsx`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- public: every solved exercise in one file (from the Finance home page) ----------
// One Overview sheet, one tab per solved exercise type (the student's own sheet with formulas, question, answers,
// solution, notes, the formulas and tips for next time), and one formula sheet per lecture used.
function recapSheet(l, name) {
  const recap = new WS(name);
  recap.width(0, 120);
  let rr = 0;
  recap.set(0, rr++, `Lecture ${l.n} formula recap · ${l.title}`, S.title); rr++;
  const d = document.createElement('div'); d.innerHTML = l.recap || '';
  [...d.children].forEach((el) => {
    if (/^H\d$/.test(el.tagName)) { rr++; recap.set(0, rr++, el.textContent.trim(), S.section); }
    else htmlToLines(el.outerHTML).forEach((line) => recap.set(0, rr++, line));
  });
  return recap;
}
// the Excel functions a solution uses, with how to write them and what they do
function funcsUsed(ex) {
  const seen = new Set();
  ex.steps.forEach((s) => { String(s.x || '').toUpperCase().replace(/\b([A-Z][A-Z0-9.]*)\(/g, (_, f) => { if (FUNC_HELP[f]) seen.add(f); return _; }); });
  return [...seen];
}
// adds "Formulas and tips for next time" under the last used row of the question column
function addTips(ws, J, r, ex, l, recapName) {
  r++;
  ws.set(J, r++, 'Formulas and tips for next time', S.section);
  const fs = funcsUsed(ex);
  if (fs.length) {
    ws.set(J, r, 'Excel function', S.head).set(J + 1, r, 'How to write it', S.head).set(J + 2, r, 'What it does', S.head); r++;
    fs.forEach((f) => { ws.set(J, r, f, S.bold).set(J + 1, r, `=${f}(${FUNC_HELP[f][0]})`).set(J + 2, r, FUNC_HELP[f][1]); r++; });
    r++;
  }
  ws.set(J, r++, 'Remember', S.bold);
  [
    'Read the question twice and write each given number into its own cell, with a label next to it.',
    'Find what is asked first, then pick the formula that gives exactly that.',
    'Check the time unit: a yearly rate with monthly payments means rate/12 and years*12.',
    'Excel’s PV, PMT and FV show money you pay as a negative number. Put a minus in front if you want it positive.',
    'Round only at the very end, to 2 decimals.',
  ].forEach((t) => ws.set(J, r++, '• ' + t));
  r++;
  ws.set(J, r++, `All formulas from Lecture ${l.n} are on the sheet "${recapName}".`, S.muted);
}

export async function downloadAllWorkbook(lectures, { progress, state, done, notes }) {
  newBook();
  const today = new Date().toISOString().slice(0, 10);
  const overview = new WS('Overview');
  let r = 0;
  overview.set(0, r++, `${SITE.name} · Finance · my solved exercises`, S.title);
  overview.set(0, r++, `Downloaded ${today}. One tab for each exercise you have solved, with your own spreadsheet (formulas kept), the question, your answers, the solution, your notes and formulas for next time.`, S.muted);
  r++;
  ['Lecture', 'Exercise', 'Chapter', 'Times solved', 'Solved on', 'Tab'].forEach((hd, c) => overview.set(c, r, hd, S.head)); r++;
  const exSheets = [], recaps = new Map();
  lectures.forEach((l) => {
    if (!l.exercises) return;
    l.exercises.forEach((e) => {
      const k = `${l.id}/${e.id}`;
      const pr = progress[k];
      if (!pr?.solved) return;
      const cur = state[k], snap = done?.[k];
      // the work that solved it: the current sheet if it is still the solved one, else the saved copy from the moment it was solved
      let st = null, from = '';
      if (cur && cur.counted) { st = cur; from = 'your solved attempt'; }
      else if (snap && Number.isFinite(+snap.seed)) { st = snap; from = snap.from === 'test' ? 'solved in a test' : 'your solved attempt'; }
      else if (cur && Number.isFinite(+cur.seed)) { st = cur; from = 'your latest attempt (the solved one was from before this download existed)'; }
      if (!st) return;
      if (!recaps.has(l.id)) recaps.set(l.id, recapSheet(l, `Formulas L${l.n}`));
      const ex = e.gen(rng(+st.seed));
      const nt = notes?.[k]?.t;
      const out = exerciseSheet(`L${l.n} ${e.title}`, e.title, ex, st, `Lecture ${l.n} · ${e.ch} · ${from}`, typeof nt === 'string' ? nt : '');
      addTips(out.ws, out.J, out.r, ex, l, `Formulas L${l.n}`);
      exSheets.push(out.ws);
      const when = +pr.last ? new Date(+pr.last).toISOString().slice(0, 10) : '';
      overview.set(0, r, l.n).set(1, r, e.title).set(2, r, e.ch).set(3, r, +pr.correct || 1).set(4, r, when);
      out.ws._row = r; r++;
    });
  });
  if (!exSheets.length) return { exercises: 0 };
  r++; overview.set(0, r++, 'Tip: the formula recap for each lecture is on the sheets called "Formulas L…" at the end.', S.muted);
  overview.width(0, 9).width(1, 46).width(2, 14).width(3, 13).width(4, 13).width(5, 34);
  const sheets = [overview, ...exSheets, ...recaps.values()];
  await loadPics(sheets);
  workbook(sheets); // sheet names are final after this: fill the Tab column, then build again
  exSheets.forEach((ws) => overview.set(5, ws._row, ws.name, S.muted));
  const blob = workbook(sheets);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Study-Greenhouse_Finance_solved-exercises_${today}.xlsx`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return { exercises: exSheets.length };
}

export const _test = { workbook, WS, exerciseSheet, zip, newBook, stylesXml };
