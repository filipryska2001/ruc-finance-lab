// Right-click menu for the spreadsheet (like Excel), and the list of keyboard shortcuts.
// It only calls methods on the SheetView.

export const SHORTCUTS = [
  ['Moving around', [
    ['Arrow keys, Enter, Tab', 'Go to the next cell'],
    ['Ctrl + arrow', 'Jump to the end of the filled cells'],
    ['Ctrl + Home / Ctrl + End', 'Go to A1 / to the last filled cell'],
    ['Home', 'Go to column A'],
    ['Page Up / Page Down', 'Go 20 rows up or down'],
  ]],
  ['Selecting', [
    ['Shift + arrow', 'Make the selection bigger'],
    ['Ctrl + Shift + arrow', 'Select to the end of the filled cells'],
    ['Ctrl + Space', 'Select the whole column'],
    ['Shift + Space', 'Select the whole row'],
    ['Ctrl + A', 'Select all cells'],
  ]],
  ['Editing', [
    ['F2 or double-click', 'Edit the formula inside the cell (one click shows the result; the formula is in the bar on top)'],
    ['Esc', 'Stop editing and keep the old content'],
    ['F4 (in a formula)', 'Lock a reference: A1 → $A$1 → A$1 → $A1'],
    ['Ctrl + Enter', 'Save the cell and stay in it'],
    ['Ctrl + Z / Ctrl + Y', 'Undo / redo'],
    ['Ctrl + C / X / V', 'Copy / cut / paste'],
    ['Ctrl + D / Ctrl + R', 'Fill down / fill right'],
    ['Delete', 'Clear the selected cells'],
    ['Alt + =', 'AutoSum'],
    ['Ctrl + F / Ctrl + H', 'Find / find and replace'],
    ['Ctrl + G or F5', 'Go to a cell'],
    ['Ctrl + V (a picture)', 'Put a copied picture on the sheet'],
  ]],
  ['Rows and columns', [
    ['Ctrl + +', 'Insert rows or columns'],
    ['Ctrl + -', 'Delete rows or columns'],
    ['Right-click', 'Menu with insert, delete, clear and more'],
  ]],
  ['Formatting', [
    ['Ctrl + B / I / U', 'Bold / italic / underline'],
    ['Ctrl + 5', 'Strikethrough'],
    ['Ctrl + 1', 'Open the formatting tools (Home tab)'],
    ['Ctrl + Shift + $', 'Currency (kr)'],
    ['Ctrl + Shift + %', 'Percent'],
    ['Ctrl + Shift + !', 'Number with 2 decimals'],
    ['Ctrl + Shift + ~', 'General (no number format)'],
    ['Ctrl + Shift + &', 'Border around the selection'],
    ['Ctrl + Shift + _', 'Remove borders'],
    ['Ctrl + `', 'Show formulas instead of results'],
  ]],
];

export function showShortcuts(view) {
  const d = document.createElement('dialog');
  d.className = 'smalldlg kbdlg';
  d.innerHTML = `<div class="dlghead"><b>Keyboard shortcuts</b><button class="btn small ghost" type="button" data-x>Close</button></div>
    <p class="muted small">The same keys as in Excel. On a Mac, use Cmd instead of Ctrl.</p>
    ${SHORTCUTS.map(([h, rows]) => `<h4>${h}</h4><table class="kbtable">${rows.map(([k, t]) => `<tr><td><kbd>${k}</kbd></td><td>${t}</td></tr>`).join('')}</table>`).join('')}`;
  document.body.appendChild(d);
  d.querySelector('[data-x]').addEventListener('click', () => d.close());
  d.addEventListener('close', () => { d.remove(); view?.refocus(); });
  d.showModal();
}

const item = (act, label, keys = '', dis = false) => `<button type="button" class="ci" data-act="${act}"${dis ? ' disabled' : ''}><span>${label}</span>${keys ? `<kbd>${keys}</kbd>` : ''}</button>`;
const sep = '<hr>';

export function wireContextMenu(view) {
  let menu = null;
  const close = () => { if (menu) { menu.remove(); menu = null; } };
  const onDocDown = (e) => { if (menu && !menu.contains(e.target)) close(); };
  document.addEventListener('mousedown', onDocDown, true);
  document.addEventListener('wheel', (e) => { if (menu && !menu.contains(e.target)) close(); }, { capture: true, passive: true });
  window.addEventListener('resize', close);
  window.addEventListener('blur', close);

  // which cells the menu works on; what = 'cell' | 'row' | 'col'
  const build = (what, only) => {
    const merged = !!view.mergeAt(view.sel) || (view.range && view.merges.some((m) => !(m.c2 < view.range.c1 || m.c1 > view.range.c2 || m.r2 < view.range.r1 || m.r1 > view.range.r2)));
    const g = view.targetBox();
    const nR = g.r2 - g.r1 + 1, nC = g.c2 - g.c1 + 1;
    const rows = nR > 1 ? `${nR} rows` : 'row', cols = nC > 1 ? `${nC} columns` : 'column';
    if (only === 'insert') return item('insRow', `Insert entire ${rows} above`) + item('insCol', `Insert entire ${cols} to the left`);
    if (only === 'delete') return item('delRow', `Delete entire ${rows}`) + item('delCol', `Delete entire ${cols}`);
    let h = item('cut', 'Cut', 'Ctrl+X') + item('copy', 'Copy', 'Ctrl+C') + item('paste', 'Paste', 'Ctrl+V') + sep;
    if (what === 'row') h += item('insRow', `Insert ${rows}`, 'Ctrl++') + item('delRow', `Delete ${rows}`, 'Ctrl+-');
    else if (what === 'col') h += item('insCol', `Insert ${cols}`, 'Ctrl++') + item('delCol', `Delete ${cols}`, 'Ctrl+-');
    else h += item('insRow', `Insert ${rows} above`) + item('insCol', `Insert ${cols} to the left`) + item('delRow', `Delete ${rows}`) + item('delCol', `Delete ${cols}`);
    h += sep + item('clearContent', 'Clear contents', 'Delete') + item('clearFmt', 'Clear formats');
    if (what === 'cell') h += item('fillDown', 'Fill down', 'Ctrl+D', nR < 2 && g.r1 === 0) + item('fillRight', 'Fill right', 'Ctrl+R', nC < 2 && g.c1 === 0);
    h += sep + item('bold', 'Bold', 'Ctrl+B') + item('merge', merged ? 'Unmerge cells' : 'Merge & Center', '', !merged && nR * nC < 2)
      + item('format', 'Format cells…', 'Ctrl+1') + sep + item('picture', 'Insert picture…') + item('import', 'Import Excel file…') + sep + item('undo', 'Undo', 'Ctrl+Z', view.histAt <= 0) + item('keys', 'Keyboard shortcuts');
    return h;
  };

  const open = (x, y, what = 'cell', only) => {
    close();
    menu = document.createElement('div');
    menu.className = 'ctxmenu';
    menu.setAttribute('role', 'menu');
    menu.innerHTML = build(what, only);
    document.body.appendChild(menu);
    const w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = `${Math.max(4, Math.min(x, innerWidth - w - 6))}px`;
    menu.style.top = `${Math.max(4, y + h > innerHeight - 6 ? y - h : y)}px`;
    menu.addEventListener('mousedown', (e) => e.preventDefault()); // keep the focus in the cell
    menu.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
      close();
      run(b.dataset.act);
    });
    menu.addEventListener('keydown', (e) => {
      const its = [...menu.querySelectorAll('.ci:not([disabled])')], i = its.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); close(); view.refocus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); its[(i + (e.key === 'ArrowDown' ? 1 : its.length - 1)) % its.length]?.focus(); }
    });
    menu.querySelector('.ci:not([disabled])')?.focus({ preventScroll: true });
  };

  const run = (a) => {
    if (a === 'cut' || a === 'copy') return view.clipCopy(a === 'cut');
    if (a === 'paste') return view.clipPaste();
    if (a === 'insRow') return view.insertAt('row');
    if (a === 'insCol') return view.insertAt('col');
    if (a === 'delRow') return view.deleteAt('row');
    if (a === 'delCol') return view.deleteAt('col');
    if (a === 'clearContent') return view.clearSel('content');
    if (a === 'clearFmt') return view.clearSel('fmt');
    if (a === 'fillDown') return view.fillDir('down');
    if (a === 'fillRight') return view.fillDir('right');
    if (a === 'bold') return view.toggleFmt('b');
    if (a === 'merge') return view.mergeCells(view.mergeAt(view.sel) || (view.range && view.merges.some((m) => m.c1 >= view.range.c1 && m.c2 <= view.range.c2 && m.r1 >= view.range.r1 && m.r2 <= view.range.r2)) ? 'un' : 'center');
    if (a === 'format') return view.showRibbon?.();
    if (a === 'undo') return view.undo();
    if (a === 'keys') return showShortcuts(view);
    if (a === 'picture') return view.pickPicture();
    if (a === 'import') return view.pickImport();
  };

  // from the keyboard (Ctrl++ / Ctrl+- / the menu key): open next to the active cell
  view.openMenu = (e, only) => {
    const td = view.inputs[view.sel].parentElement.getBoundingClientRect();
    open(td.left + 12, td.bottom, 'cell', only);
  };

  view.wrap.addEventListener('contextmenu', (e) => {
    const th = e.target.closest('th'), inp = e.target.closest('td')?.querySelector('input');
    if (th && th.classList.contains('colhead')) {
      const i = +th.dataset.c;
      const g = view.range;
      if (!(g && g.r1 === 0 && g.r2 === view.nr - 1 && i >= g.c1 && i <= g.c2)) view.headerSelect('col', i);
      e.preventDefault(); open(e.clientX, e.clientY, 'col'); return;
    }
    if (th && th.classList.contains('rowhead')) {
      const i = +th.dataset.r;
      const g = view.range;
      if (!(g && g.c1 === 0 && g.c2 === view.nc - 1 && i >= g.r1 && i <= g.r2)) view.headerSelect('row', i);
      e.preventDefault(); open(e.clientX, e.clientY, 'row'); return;
    }
    if (!inp) return;
    // while typing inside a cell, keep the browser's own menu (spelling, paste as text ...)
    if (view.dirty && document.activeElement === inp) return;
    e.preventDefault();
    const ref = inp.dataset.ref;
    const [c, r] = ref.match(/^([A-Z])(\d+)$/).slice(1);
    const ci = c.charCodeAt(0) - 65, ri = +r - 1, g = view.range;
    const inside = g && ci >= g.c1 && ci <= g.c2 && ri >= g.r1 && ri <= g.r2;
    if (!inside) { view.clearRange(); if (document.activeElement !== inp) inp.focus(); }
    open(e.clientX, e.clientY, 'cell');
  });
}
