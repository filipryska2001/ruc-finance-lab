import { showShortcuts } from './sheetmenu.js';
import { PENS } from './sheetink.js';
// An Excel-style ribbon above the spreadsheet: Home (clipboard, font, alignment, number, cells, editing)
// and Formulas (insert function, AutoSum, financial / maths / statistics functions, show formulas).
// It only calls methods on the SheetView, so the sheet works the same with or without it.

const FONTS = ['DM Sans', 'Calibri', 'Arial', 'Times New Roman', 'Courier New', 'Georgia'];
const SIZES = [9, 10, 11, 12, 14, 16, 18, 20, 24, 28];
const COLORS = ['#000000', '#ffffff', '#c00000', '#ff0000', '#ffc000', '#ffff00', '#92d050', '#00b050', '#00b0f0', '#0070c0', '#002060', '#7030a0',
  '#f2f2f2', '#d9d9d9', '#fce4d6', '#fff2cc', '#e2efda', '#ddebf7', '#ede7f6', '#2f5d50'];
const GROUPS = {
  Financial: ['PV', 'FV', 'PMT', 'NPER', 'RATE', 'NPV', 'IRR', 'EFFECT', 'NOMINAL'],
  'Math': ['SUM', 'PRODUCT', 'ROUND', 'ABS', 'SQRT', 'POWER', 'EXP', 'LN', 'LOG', 'LOG10'],
  Statistics: ['AVERAGE', 'MIN', 'MAX', 'COUNT', 'VAR', 'STDEV', 'NORMSDIST'],
  Logical: ['IF'],
};

const ico = {
  cut: '<svg viewBox="0 0 20 20"><circle cx="6" cy="15" r="2.5"/><circle cx="14" cy="15" r="2.5"/><path d="M7.5 13 15 3M12.5 13 5 3"/></svg>',
  copy: '<svg viewBox="0 0 20 20"><rect x="7" y="7" width="9" height="10" rx="1.5"/><path d="M4 13V4.5A1.5 1.5 0 0 1 5.5 3H12"/></svg>',
  paste: '<svg viewBox="0 0 20 20"><rect x="4" y="4" width="12" height="14" rx="1.5"/><rect x="7" y="2" width="6" height="4" rx="1"/></svg>',
  left: '<svg viewBox="0 0 20 20"><path d="M3 5h14M3 9h9M3 13h14M3 17h9"/></svg>',
  center: '<svg viewBox="0 0 20 20"><path d="M3 5h14M5.5 9h9M3 13h14M5.5 17h9"/></svg>',
  right: '<svg viewBox="0 0 20 20"><path d="M3 5h14M8 9h9M3 13h14M8 17h9"/></svg>',
  top: '<svg viewBox="0 0 20 20"><path d="M3 3h14M10 6v11M7 9l3-3 3 3"/></svg>',
  middle: '<svg viewBox="0 0 20 20"><path d="M3 10h14M10 3v4M10 13v4M8 5l2 2 2-2M8 15l2-2 2 2"/></svg>',
  bottom: '<svg viewBox="0 0 20 20"><path d="M3 17h14M10 3v11M7 11l3 3 3-3"/></svg>',
  wrap: '<svg viewBox="0 0 20 20"><path d="M3 5h14M3 10h11a3 3 0 0 1 0 6h-4M12 14l-2 2 2 2M3 15h4"/></svg>',
  merge: '<svg viewBox="0 0 20 20"><rect x="2" y="4" width="16" height="12" rx="1"/><path d="M5 10h10M7 8l-2 2 2 2M13 8l2 2-2 2"/></svg>',
  border: '<svg viewBox="0 0 20 20"><rect x="3" y="3" width="14" height="14" stroke-dasharray="2 2"/><path d="M3 17h14" stroke-width="2.4"/></svg>',
  fill: '<svg viewBox="0 0 20 20"><path d="M4 9 9.5 3.5l6 6-5.5 5.5a1.5 1.5 0 0 1-2 0L4 11a1.5 1.5 0 0 1 0-2zM15.5 12.5s1.5 2 1.5 3a1.5 1.5 0 0 1-3 0c0-1 1.5-3 1.5-3z"/></svg>',
  color: '<svg viewBox="0 0 20 20"><path d="M6 15 10 4l4 11M7.4 11.5h5.2"/></svg>',
  insRow: '<svg viewBox="0 0 20 20"><rect x="3" y="3" width="14" height="5"/><rect x="3" y="12" width="14" height="5"/><path d="M10 8.5v3M8.5 10h3"/></svg>',
  delRow: '<svg viewBox="0 0 20 20"><rect x="3" y="3" width="14" height="5"/><rect x="3" y="12" width="14" height="5"/><path d="M8 9l4 2M12 9l-4 2"/></svg>',
  sum: '<svg viewBox="0 0 20 20"><path d="M15 4H5l6 6-6 6h10"/></svg>',
  clear: '<svg viewBox="0 0 20 20"><path d="M8 16h9M4.5 12.5 11 6l4 4-6.5 6.5H6z"/></svg>',
  filldown: '<svg viewBox="0 0 20 20"><rect x="4" y="3" width="12" height="14" rx="1.5"/><path d="M10 6v7M7 10.5 10 13.5 13 10.5"/></svg>',
  sort: '<svg viewBox="0 0 20 20"><path d="M3 5h8M3 10h6M3 15h4M15 4v12M12.5 13.5 15 16l2.5-2.5"/></svg>',
  find: '<svg viewBox="0 0 20 20"><circle cx="8.5" cy="8.5" r="5"/><path d="m12.3 12.3 4.7 4.7"/></svg>',
  fx: '<svg viewBox="0 0 20 20"><path d="M9 4c-2 0-2.5 1.5-2.8 3.5L5 17M4 9h5M11 9l5 7M16 9l-5 7"/></svg>',
  picture: '<svg viewBox="0 0 20 20"><rect x="2.5" y="3.5" width="15" height="13" rx="1.5"/><circle cx="7" cy="8" r="1.6"/><path d="M3 15l4.5-4.5 3 3 2.5-2.5 4.5 4.5"/></svg>',
  importF: '<svg viewBox="0 0 20 20"><path d="M5 2.5h7l3.5 3.5v11.5H5z"/><path d="M12 2.5V6h3.5M10 8.5v6M7.5 12l2.5 2.5 2.5-2.5"/></svg>',
  formulas: '<svg viewBox="0 0 20 20"><rect x="3" y="3" width="14" height="14" rx="1.5"/><path d="M6 8h3M7.5 6.5v3M11 7.5h3M6 13.5l3-2M6 11.5l3 2M11 12h3M11 14h3"/></svg>',
};

// Draw tab icons, after Excel's own Draw tab: a pen with a coloured tip, a wide highlighter, a pencil, an eraser
const penIco = (pen) => {
  if (pen.h) return `<svg class="pen" viewBox="0 0 20 30"><path d="M5 2h10v14H5z" fill="var(--field)"/><path d="M5 12h10v4l-2 3v4H7v-4l-2-3z" fill="${pen.c}"/><path d="M7 23h6l-1 5H7z" fill="${pen.c}"/></svg>`;
  if (pen.id === 'pencil') return `<svg class="pen" viewBox="0 0 20 30"><path d="M6 2h8v15H6z" fill="var(--field)"/><path d="M6 17h8l-4 9z" fill="#e8c9a0"/><path d="M8.7 23h2.6L10 26z" fill="${pen.c}" stroke="${pen.c}"/></svg>`;
  return `<svg class="pen" viewBox="0 0 20 30"><path d="M6 2h8v13H6z" fill="var(--field)"/><path d="M6 13h8v3l-3 7h-2l-3-7z" fill="${pen.c}"/><path d="M9 23h2l-1 4z" fill="${pen.c}" stroke="${pen.c}"/></svg>`;
};
const eraserIco = '<svg class="pen" viewBox="0 0 20 30"><path d="M5 4h10v14H5z" fill="var(--field)"/><path d="M5 18h10v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill="#9b59b6"/></svg>';
const pointerIco = '<svg viewBox="0 0 20 20"><path d="M5 2.5v13l3.4-3.1 2.4 5.1 2.2-1-2.4-5H15z"/></svg>';

const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

export function buildRibbon(view, FUNC_HELP) {
  const rb = h(`<div class="ribbon" role="toolbar" aria-label="Spreadsheet tools">
    <div class="rbtabs" role="group" aria-label="Ribbon tabs"><button type="button" class="on" data-tab="home" aria-pressed="true">Home</button><button type="button" data-tab="insert" aria-pressed="false">Insert</button><button type="button" data-tab="draw" aria-pressed="false">Draw</button><button type="button" data-tab="formulas" aria-pressed="false">Formulas</button><button type="button" class="rbundo" data-act="undo" title="Undo (Ctrl+Z)" aria-label="Undo">↶</button><button type="button" class="rbundo" data-act="redo" title="Redo (Ctrl+Y)" aria-label="Redo">↷</button><button type="button" class="rbkeys" data-act="keys" title="Keyboard shortcuts">⌨<span> Shortcuts</span></button><button type="button" class="rbfold" data-act="fold" title="Show or hide the ribbon" aria-label="Show or hide the ribbon">⌃</button></div>
    <div class="rbpane" data-pane="home">
      <div class="rbg"><div class="rbrow">
        <button type="button" class="big" data-act="paste" title="Paste (Ctrl+V)">${ico.paste}<span>Paste</span></button>
        <div class="rbcol"><button type="button" data-act="cut" title="Cut (Ctrl+X)">${ico.cut}<span>Cut</span></button><button type="button" data-act="copy" title="Copy (Ctrl+C)">${ico.copy}<span>Copy</span></button></div>
      </div><div class="rbl">Clipboard</div></div>
      <div class="rbg"><div class="rbstack">
        <div class="rbrow"><select data-set="font" title="Font" aria-label="Font">${FONTS.map((f) => `<option>${f}</option>`).join('')}</select><select data-set="fs" title="Font size" aria-label="Font size">${SIZES.map((n) => `<option value="${n}">${n}</option>`).join('')}</select>
          <button type="button" data-act="fsUp" title="Bigger text" class="txt">A<sup>+</sup></button><button type="button" data-act="fsDown" title="Smaller text" class="txt">A<sup>−</sup></button></div>
        <div class="rbrow"><button type="button" data-tog="b" title="Bold (Ctrl+B)" class="txt"><b>B</b></button><button type="button" data-tog="i" title="Italic (Ctrl+I)" class="txt"><i>I</i></button><button type="button" data-tog="u" title="Underline (Ctrl+U)" class="txt"><u>U</u></button><button type="button" data-tog="s" title="Strikethrough" class="txt"><s>ab</s></button>
          <span class="rbsep"></span>
          <button type="button" data-menu="border" title="Borders">${ico.border}<em>▾</em></button>
          <button type="button" data-menu="fill" title="Fill colour" class="swbtn">${ico.fill}<i class="sw" data-sw="fill"></i><em>▾</em></button>
          <button type="button" data-menu="color" title="Font colour" class="swbtn">${ico.color}<i class="sw" data-sw="color"></i><em>▾</em></button></div>
      </div><div class="rbl">Font</div></div>
      <div class="rbg"><div class="rbstack">
        <div class="rbrow"><button type="button" data-al="va:t" title="Top align">${ico.top}</button><button type="button" data-al="va:m" title="Middle align">${ico.middle}</button><button type="button" data-al="va:b" title="Bottom align">${ico.bottom}</button><span class="rbsep"></span><button type="button" data-tog="wrap" title="Wrap text: long text goes onto more lines">${ico.wrap}<span>Wrap</span></button></div>
        <div class="rbrow"><button type="button" data-al="al:l" title="Align left">${ico.left}</button><button type="button" data-al="al:c" title="Center">${ico.center}</button><button type="button" data-al="al:r" title="Align right">${ico.right}</button><span class="rbsep"></span><button type="button" data-menu="merge" title="Merge & Center">${ico.merge}<span>Merge</span><em>▾</em></button></div>
      </div><div class="rbl">Alignment</div></div>
      <div class="rbg"><div class="rbstack">
        <div class="rbrow"><select data-set="nf" title="Number format" aria-label="Number format" class="wide"><option value="gen">General</option><option value="num">Number</option><option value="cur:kr">Currency (kr)</option><option value="cur:€">Currency (€)</option><option value="cur:$">Currency ($)</option><option value="pct">Percentage</option><option value="sci">Scientific</option><option value="txt">Text</option></select></div>
        <div class="rbrow"><button type="button" data-act="cur" title="Currency format (kr)" class="txt">kr</button><button type="button" data-act="pct" title="Percent style" class="txt">%</button><button type="button" data-act="comma" title="Comma style: thousands separator and 2 decimals" class="txt">000</button><button type="button" data-act="decUp" title="More decimals" class="txt">.0<sub>+</sub></button><button type="button" data-act="decDown" title="Fewer decimals" class="txt">.0<sub>−</sub></button></div>
      </div><div class="rbl">Number</div></div>
      <div class="rbg"><div class="rbrow">
        <button type="button" class="big" data-menu="insert" title="Insert rows or columns">${ico.insRow}<span>Insert ▾</span></button>
        <button type="button" class="big" data-menu="delete" title="Delete rows or columns">${ico.delRow}<span>Delete ▾</span></button>
      </div><div class="rbl">Cells</div></div>
      <div class="rbg"><div class="rbrow">
        <button type="button" class="big" data-act="autosum" title="AutoSum: adds up the numbers above or to the left (Alt+=)">${ico.sum}<span>AutoSum</span></button>
        <div class="rbcol"><button type="button" data-menu="sumfn" title="Other quick functions">Σ<span>More ▾</span></button><button type="button" data-menu="fillm" title="Fill: copy the top cell down, or the left cell to the right">${ico.filldown}<span>Fill ▾</span></button><button type="button" data-menu="clear" title="Clear">${ico.clear}<span>Clear ▾</span></button></div>
        <button type="button" class="big" data-menu="sort" title="Sort a list by the column of the selected cell">${ico.sort}<span>Sort ▾</span></button>
        <button type="button" class="big" data-menu="find" title="Find, replace or go to a cell (Ctrl+F, Ctrl+H, Ctrl+G)">${ico.find}<span>Find &amp;<br>Select ▾</span></button>
      </div><div class="rbl">Editing</div></div>
    </div>
    <div class="rbpane hidden" data-pane="insert">
      <div class="rbg"><div class="rbrow">
        <button type="button" class="big" data-act="picture" title="Put a picture on the sheet. You can also paste a picture (Ctrl+V) or drag one onto the sheet.">${ico.picture}<span>Picture</span></button>
      </div><div class="rbl">Illustrations</div></div>
      <div class="rbg"><div class="rbrow">
        <button type="button" class="big" data-act="import" title="Open an Excel (.xlsx) or CSV file in this sheet. You can also drag the file onto the sheet.">${ico.importF}<span>Import<br>Excel file</span></button>
      </div><div class="rbl">Get data</div></div>
      <div class="rbg"><div class="rbrow">
        <button type="button" class="big" data-menu="insert" title="Insert rows or columns">${ico.insRow}<span>Rows or<br>columns ▾</span></button>
      </div><div class="rbl">Cells</div></div>
    </div>
    <div class="rbpane hidden" data-pane="draw">
      <div class="rbg"><div class="rbrow">
        <button type="button" class="big tool" data-tool="" title="Select cells (Esc)" aria-label="Select cells">${pointerIco}</button>
        <button type="button" class="big tool" data-tool="eraser" title="Eraser: touch a line to remove it" aria-label="Eraser">${eraserIco}</button>
        ${PENS.map((p) => `<button type="button" class="big tool" data-tool="${p.id}" title="${p.name}" aria-label="${p.name}">${penIco(p)}</button>`).join('')}
      </div><div class="rbl">Drawing tools</div></div>
      <div class="rbg"><div class="rbstack">
        <div class="rbrow"><select data-set="penw" title="How thick the pen draws" aria-label="Pen thickness"><option value="0.6">Thin</option><option value="1" selected>Medium</option><option value="2">Thick</option></select></div>
        <div class="rbrow"><button type="button" data-act="inkclear" title="Remove every drawing on this sheet">${ico.clear}<span>Erase all</span></button></div>
      </div><div class="rbl">Pen</div></div>
    </div>
    <div class="rbpane hidden" data-pane="formulas">
      <div class="rbg"><div class="rbrow">
        <button type="button" class="big" data-act="fx" title="Insert function: find a function and add it to the cell">${ico.fx}<span>Insert<br>function</span></button>
        <button type="button" class="big" data-menu="sumfn" title="AutoSum">${ico.sum}<span>AutoSum ▾</span></button>
        ${Object.keys(GROUPS).map((g) => `<button type="button" class="big" data-fngroup="${g}" title="${g} functions"><b class="fnico">${g === 'Financial' ? 'kr' : g === 'Math' ? 'θ' : g === 'Statistics' ? 'x̄' : '?'}</b><span>${g} ▾</span></button>`).join('')}
      </div><div class="rbl">Function library</div></div>
      <div class="rbg"><div class="rbrow">
        <button type="button" class="big" data-tog-view="showF" title="Show formulas in the cells instead of results (Ctrl+\`)">${ico.formulas}<span>Show<br>formulas</span></button>
      </div><div class="rbl">Formula auditing</div></div>
    </div>
    <div class="rbmenu hidden" role="menu"></div>
  </div>`);

  try { if (localStorage.getItem('rfl-ribbon-v1') === 'folded') rb.classList.add('folded'); } catch (_) {}
  const menu = rb.querySelector('.rbmenu');
  const keep = (e) => { if (!e.target.closest('select')) e.preventDefault(); }; // keep the focus in the cell, like Excel
  rb.addEventListener('mousedown', keep);
  const closeMenu = () => { menu.classList.add('hidden'); menu.innerHTML = ''; rb.querySelectorAll('.open').forEach((b) => b.classList.remove('open')); };
  const openMenu = (btn, html, onPick) => {
    if (btn.classList.contains('open')) return closeMenu();
    closeMenu();
    btn.classList.add('open');
    menu.innerHTML = html;
    menu.classList.remove('hidden');
    const rr = rb.getBoundingClientRect(), br = btn.getBoundingClientRect();
    menu.style.left = `${Math.max(0, Math.min(br.left - rr.left, rr.width - menu.offsetWidth - 4))}px`;
    menu.style.top = `${br.bottom - rr.top + 4}px`;
    menu.onclick = (e) => { const it = e.target.closest('[data-v]'); if (!it) return; closeMenu(); onPick(it.dataset.v); };
  };
  document.addEventListener('mousedown', (e) => { if (!rb.isConnected) return; if (!rb.contains(e.target)) closeMenu(); });

  const palette = (key) => `<div class="pal">${COLORS.map((c) => `<button type="button" data-v="${c}" style="background:${c}" title="${c}"></button>`).join('')}</div><button type="button" class="mi" data-v="">${key === 'fill' ? 'No fill' : 'Automatic'}</button>`;
  const fnList = (names) => names.filter((n) => FUNC_HELP[n]).map((n) => `<button type="button" class="mi fn" data-v="${n}"><b>${n}</b><span>${FUNC_HELP[n][1]}</span></button>`).join('');

  rb.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !rb.contains(b)) return;
    if (b.dataset.tab) {
      rb.querySelectorAll('.rbtabs [data-tab]').forEach((t) => { t.classList.toggle('on', t === b); t.setAttribute('aria-pressed', String(t === b)); });
      rb.querySelectorAll('.rbpane').forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== b.dataset.tab));
      if (b.dataset.tab !== 'draw' && view.tool) view.setTool(null);
      rb.classList.remove('folded'); closeMenu(); return;
    }
    if (b.dataset.tool !== undefined) { const t = b.dataset.tool; view.setTool(!t ? null : t === 'eraser' ? 'eraser' : PENS.find((p) => p.id === t)); if (!t) view.refocus(); return; }
    if (b.dataset.tog) { view.toggleFmt(b.dataset.tog); return sync(); }
    if (b.dataset.al) { const [k, v] = b.dataset.al.split(':'); view.toggleFmt(k, v); return sync(); }
    if (b.dataset.togView) { view.toggleShowFormulas(); return sync(); }
    if (b.dataset.fngroup) return openMenu(b, fnList(GROUPS[b.dataset.fngroup]), (fn) => view.insertFunction(fn));
    const m = b.dataset.menu;
    if (m === 'fill' || m === 'color') return openMenu(b, palette(m), (c) => { view.setFmt({ [m]: c || null }); sync(); });
    if (m === 'border') return openMenu(b, [['all', 'All borders'], ['out', 'Outside borders'], ['thick', 'Thick outside borders'], ['bottom', 'Bottom border'], ['top', 'Top border'], ['left', 'Left border'], ['right', 'Right border'], ['dbl', 'Bottom double-line look (thick bottom)'], ['none', 'No border']].map(([v, t]) => `<button type="button" class="mi" data-v="${v}">${t}</button>`).join(''), (v) => view.setBorders(v));
    if (m === 'merge') return openMenu(b, [['center', 'Merge & Center'], ['across', 'Merge Across (each row)'], ['cells', 'Merge Cells'], ['un', 'Unmerge Cells']].map(([v, t]) => `<button type="button" class="mi" data-v="${v}">${t}</button>`).join(''), (v) => view.mergeCells(v));
    if (m === 'insert') return openMenu(b, '<button type="button" class="mi" data-v="row">Insert sheet rows (above)</button><button type="button" class="mi" data-v="col">Insert sheet columns (left)</button>', (v) => view.insertAt(v));
    if (m === 'delete') return openMenu(b, '<button type="button" class="mi" data-v="row">Delete sheet rows</button><button type="button" class="mi" data-v="col">Delete sheet columns</button>', (v) => view.deleteAt(v));
    if (m === 'fillm') return openMenu(b, '<button type="button" class="mi" data-v="down">Down (Ctrl+D)</button><button type="button" class="mi" data-v="right">Right (Ctrl+R)</button>', (v) => view.fillDir(v));
    if (m === 'sort') return openMenu(b, '<button type="button" class="mi" data-v="az">Sort smallest to largest (A to Z)</button><button type="button" class="mi" data-v="za">Sort largest to smallest (Z to A)</button>', (v) => view.sort(v === 'za'));
    if (m === 'find') return openMenu(b, '<button type="button" class="mi" data-v="find">Find… (Ctrl+F)</button><button type="button" class="mi" data-v="replace">Replace… (Ctrl+H)</button><button type="button" class="mi" data-v="goto">Go To… (Ctrl+G)</button>', (v) => view.showFind(v));
    if (m === 'clear') return openMenu(b, '<button type="button" class="mi" data-v="all">Clear all</button><button type="button" class="mi" data-v="fmt">Clear formats</button><button type="button" class="mi" data-v="content">Clear contents</button>', (v) => { view.clearSel(v); sync(); });
    if (m === 'sumfn') return openMenu(b, ['SUM', 'AVERAGE', 'COUNT', 'MAX', 'MIN'].map((f) => `<button type="button" class="mi" data-v="${f}">${f === 'SUM' ? 'Sum' : f === 'AVERAGE' ? 'Average' : f === 'COUNT' ? 'Count numbers' : f === 'MAX' ? 'Max' : 'Min'}</button>`).join('') + '<button type="button" class="mi" data-v="fx">More functions…</button>', (f) => (f === 'fx' ? fxDialog() : view.autoSum(f)));
    const a = b.dataset.act;
    if (a === 'fold') { const f = rb.classList.toggle('folded'); try { localStorage.setItem('rfl-ribbon-v1', f ? 'folded' : 'open'); } catch (_) {} return closeMenu(); }
    if (a === 'copy' || a === 'cut') return view.clipCopy(a === 'cut');
    if (a === 'paste') return view.clipPaste();
    if (a === 'undo') return view.undo();
    if (a === 'redo') return view.redo();
    if (a === 'keys') return showShortcuts(view);
    if (a === 'picture') return view.pickPicture();
    if (a === 'import') return view.pickImport();
    if (a === 'fsUp' || a === 'fsDown') { const cur = view.curFmt().fs || 11; const i = SIZES.findIndex((n) => n > cur); const next = a === 'fsUp' ? (SIZES[i < 0 ? SIZES.length - 1 : i]) : ([...SIZES].reverse().find((n) => n < cur) || SIZES[0]); view.setFmt({ fs: next }); return sync(); }
    if (a === 'cur') { view.setFmt({ nf: 'cur', sym: 'kr', dp: 2 }); return sync(); }
    if (a === 'pct') { view.setFmt({ nf: 'pct', dp: 0 }); return sync(); }
    if (a === 'comma') { view.setFmt({ nf: 'num', dp: 2 }); return sync(); }
    if (a === 'decUp' || a === 'decDown') { view.stepDecimals(a === 'decUp' ? 1 : -1); return sync(); }
    if (a === 'autosum') return view.autoSum('SUM');
    if (a === 'fx') return fxDialog();
    if (a === 'inkclear') return view.clearInk();
  });

  rb.addEventListener('change', (e) => {
    const sel = e.target.closest('select'); if (!sel) return;
    const k = sel.dataset.set;
    if (k === 'penw') { view.penW = +sel.value; return; }
    if (k === 'font') view.setFmt({ font: sel.value === 'DM Sans' ? null : sel.value });
    if (k === 'fs') view.setFmt({ fs: +sel.value });
    if (k === 'nf') { const [nf, sym] = sel.value.split(':'); view.setFmt(nf === 'gen' ? { nf: null, dp: null, sym: null } : { nf, sym: sym || null, dp: nf === 'pct' ? 2 : nf === 'sci' ? 2 : nf === 'txt' ? null : 2 }); }
    view.refocus();
    sync();
  });

  // Insert function: search all functions, see what each one does, pick one
  function fxDialog() {
    closeMenu();
    const all = Object.keys(FUNC_HELP).sort();
    const d = document.createElement('dialog');
    d.className = 'smalldlg fxdlg';
    d.innerHTML = `<div class="dlghead"><b>Insert function</b><button class="btn small ghost" type="button" data-x>Close</button></div>
      <input type="search" class="fxsearch" placeholder="Search, e.g. present value, loan, average" aria-label="Search functions">
      <div class="fxlist"></div>
      <p class="muted small">Pick a function. It goes into the selected cell, and the tip under the cell shows what to type next.</p>`;
    document.body.appendChild(d);
    const list = d.querySelector('.fxlist'), q = d.querySelector('.fxsearch');
    const draw = () => {
      const t = q.value.trim().toLowerCase();
      list.innerHTML = all.filter((n) => !t || n.toLowerCase().includes(t) || FUNC_HELP[n][1].toLowerCase().includes(t))
        .map((n) => `<button type="button" class="mi fn" data-v="${n}"><b>${n}(${FUNC_HELP[n][0]})</b><span>${FUNC_HELP[n][1]}</span></button>`).join('') || '<p class="muted small">No function found.</p>';
    };
    q.addEventListener('input', draw);
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const f = list.querySelector('[data-v]'); if (f) f.click(); } });
    list.addEventListener('click', (e) => { const it = e.target.closest('[data-v]'); if (!it) return; d.close(); view.insertFunction(it.dataset.v); });
    d.querySelector('[data-x]').onclick = () => d.close();
    d.addEventListener('close', () => { d.remove(); });
    draw();
    d.showModal(); q.focus();
  }

  // the buttons show the format of the active cell, like Excel
  function sync() {
    const f = view.curFmt();
    rb.querySelectorAll('[data-tog]').forEach((b) => b.classList.toggle('on', !!f[b.dataset.tog]));
    rb.querySelectorAll('[data-al]').forEach((b) => { const [k, v] = b.dataset.al.split(':'); b.classList.toggle('on', f[k] === v); });
    rb.querySelector('[data-tog-view]').classList.toggle('on', !!view.showF);
    rb.querySelector('[data-set="font"]').value = f.font || 'DM Sans';
    const fs = rb.querySelector('[data-set="fs"]');
    if (f.fs && !SIZES.includes(f.fs)) { const o = document.createElement('option'); o.value = f.fs; o.textContent = f.fs; fs.appendChild(o); }
    fs.value = f.fs ? String(f.fs) : '11';
    rb.querySelector('[data-set="nf"]').value = f.nf ? (f.nf === 'cur' ? `cur:${f.sym || 'kr'}` : f.nf) : 'gen';
    rb.querySelector('[data-sw="fill"]').style.background = f.fill || 'transparent';
    rb.querySelector('[data-sw="color"]').style.background = f.color || 'currentColor';
    rb.querySelector('[data-menu="merge"]').classList.toggle('on', !!view.mergeAt(view.sel));
  }
  view.onSelect = sync;
  view.onTool = () => {
    const id = !view.tool ? '' : view.tool === 'eraser' ? 'eraser' : view.tool.id;
    rb.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === id));
  };
  view.onTool();
  // Ctrl+1 and "Format cells…": open the Home tab
  view.showRibbon = () => {
    rb.classList.remove('folded');
    rb.querySelector('[data-tab="home"]').click();
    rb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const nf = rb.querySelector('[data-set="nf"]');
    nf.classList.add('flash'); setTimeout(() => nf.classList.remove('flash'), 900);
    view.refocus();
  };
  setTimeout(sync);
  return rb;
}
