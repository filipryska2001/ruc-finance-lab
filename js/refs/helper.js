// Finds the data cells of an exercise by their label, for the model solution sheets in refs/l<n>.js.
// helper object given to every reference sheet: find data cells by their label
export function helper(ex) {
  const d = {}; const raw = {};
  ex.data.forEach((row, i) => row.forEach((v, c) => { if (v !== '' && v !== null && v !== undefined) raw['ABCDEFGH'[c] + (i + 1)] = String(v); }));
  d.raw = raw; d.rows = ex.data.length;
  // address of the first number to the right of the label in column A that matches re (a RegExp or text)
  d.at = (re, col) => { const rx = re instanceof RegExp ? re : new RegExp(String(re).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    for (let i = 0; i < ex.data.length; i++) { const lab = String(ex.data[i][0] ?? ''); if (rx.test(lab)) { if (col) return col + (i + 1); for (let c = 1; c < ex.data[i].length; c++) if (ex.data[i][c] !== '' && ex.data[i][c] != null) return 'ABCDEFGH'[c] + (i + 1); } }
    throw new Error('label not found: ' + re); };
  d.has = (re) => { try { d.at(re); return true; } catch (_) { return false; } };
  d.label = (ref) => String(ex.data[+ref.slice(1) - 1]?.[0] ?? '');
  return d;
}
