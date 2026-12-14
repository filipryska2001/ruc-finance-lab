// "Download my work": builds a real .xlsx file in the browser (no libraries).
// One Summary sheet, one Formulas sheet, and one sheet per exercise the student worked on,
// with their own spreadsheet cells (formulas kept live), their answers, the correct answers and the solution.
import { SITE } from './site.js';
import { rng, parseAnswer, candidates, close, fmtAnswer } from './core.js';
import { SheetModel, parseLiteral, parse, closeBrackets } from './sheet.js';

// ---------- tiny zip writer (stored, no compression) ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function zip(files) {
  const enc = new TextEncoder();
  const parts = [], central = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name), data = enc.encode(f.text), crc = crc32(data);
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
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="7"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="16"/><color rgb="FF2F5D50"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF2F7A55"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFB2513A"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF6E7571"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FFC47B5C"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3EBE4"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="11">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="6" fillId="0" borderId="0" xfId="0" applyFont="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

// A sheet is a sparse map { 'A1': cell }, cell = { v: number|string, f?: formula without '=', s?: style index }
class WS {
  constructor(name) { this.name = name; this.cells = {}; this.widths = {}; }
  set(col, row, v, s, f) { if (v === '' || v == null) { if (!f) return this; } this.cells[colName(col) + (row + 1)] = { v, s, f, col, row }; return this; }
  width(col, w) { this.widths[col] = w; return this; }
  xml() {
    const rows = {};
    Object.values(this.cells).forEach((c) => { (rows[c.row] = rows[c.row] || []).push(c); });
    const cols = Object.keys(this.widths).map(Number).sort((a, b) => a - b).map((c) => `<col min="${c + 1}" max="${c + 1}" width="${this.widths[c]}" customWidth="1"/>`).join('');
    const body = Object.keys(rows).map(Number).sort((a, b) => a - b).map((r) => {
      const cs = rows[r].sort((a, b) => a.col - b.col).map((c) => {
        const ref = colName(c.col) + (r + 1), st = c.s ? ` s="${c.s}"` : '';
        if (c.f) {
          const cached = typeof c.v === 'number' && isFinite(c.v) ? `<v>${c.v}</v>` : '';
          return `<c r="${ref}"${st}><f>${x(c.f)}</f>${cached}</c>`;
        }
        if (typeof c.v === 'number' && isFinite(c.v)) return `<c r="${ref}"${st}><v>${c.v}</v></c>`;
        return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${x(c.v)}</t></is></c>`;
      }).join('');
      return `<row r="${r + 1}">${cs}</row>`;
    }).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${cols ? `<cols>${cols}</cols>` : ''}<sheetData>${body}</sheetData></worksheet>`;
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
    { name: 'xl/styles.xml', text: STYLES },
    ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, text: s.xml() })),
  ];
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
  for (const ref in raw) {
    const m = ref.match(/^([A-Z])(\d+)$/); if (!m) continue;
    const col = m[1].charCodeAt(0) - 65, row = +m[2] - 1, r = closeBrackets(raw[ref]);
    let v; try { v = model.value(ref); } catch (_) { v = ''; }
    // a formula our sheet cannot read (like "=PV(") would make Excel refuse the file, so it goes in as text
    let ok = r[0] === '='; if (ok) { try { parse(r.slice(1)); } catch (_) { ok = false; } }
    if (ok) ws.set(col, row, typeof v === 'number' ? v : '', 0, toExcelFormula(r));
    else if (r[0] === '=') ws.set(col, row, r, 0);
    else {
      const lit = parseLiteral(r);
      if (typeof lit === 'number') ws.set(col, row, lit, /%\s*$/.test(r) ? S.pct : 0);
      else ws.set(col, row, lit, col === 0 ? 0 : 0);
    }
  }
  // the student's own column widths (px / 7 ≈ Excel width units); the question etc. go right of the last used column
  let lastCol = 7;
  for (const ref in raw) { const m = ref.match(/^([A-Z])\d+$/); if (m) lastCol = Math.max(lastCol, m[1].charCodeAt(0) - 65); }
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
  return { ws, right, total: ex.answers.length };
}

// ---------- public: build and download the workbook for one lecture ----------
export function downloadLectureWorkbook(l, { progress, state, tests }) {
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
export function downloadExerciseWorkbook(l, e, ex, st, notes) {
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
  const blob = workbook([ws, recap]);
  const slug = e.title.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Study-Greenhouse_L${l.n}_${slug}_${today}.xlsx`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export const _test = { workbook, WS, exerciseSheet, zip };
