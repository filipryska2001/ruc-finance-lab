// Shared helpers: seeded random numbers, number formatting, answer checking.

export function rng(seed) {
  let s = seed >>> 0 || 1;
  const next = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const r = {
    next,
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    // random multiple of step in [a, b]
    step: (a, b, st) => { const n = Math.floor((b - a) / st); return +(a + st * Math.floor(next() * (n + 1))).toFixed(10); },
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle: (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  };
  return r;
}

export const newSeed = () => Math.floor(Math.random() * 2147483647) + 1;

// money / plain numbers with thousand separators
export function n(x, d = 2) {
  if (!isFinite(x)) return String(x);
  return x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}
// short numbers: drop trailing zeros
export function s(x, d = 4) {
  if (!isFinite(x)) return String(x);
  return (+x.toFixed(d)).toLocaleString('en-US', { maximumFractionDigits: d });
}
// percentage from a decimal
export function p(x, d = 2) { return (x * 100).toFixed(d) + '%'; }
// percentage in short form (8%, 6.5%)
export function ps(x) { return +(x * 100).toFixed(4) + '%'; }

// Parse what the student typed: "1,234.5", "7.12%", "-45", "0.0712"
export function parseAnswer(str) {
  if (str == null) return null;
  let t = String(str).trim().replace(/\s/g, '').replace(/[€£$]/g, '');
  if (!t) return null;
  let pct = false, alt;
  if (t.endsWith('%')) { pct = true; t = t.slice(0, -1); }
  // "2,325" can be two thousand (comma groups) or 2.325 (decimal comma): keep both readings
  if (/^-?\d{1,3},\d{3}$/.test(t)) alt = parseFloat(t.replace(',', '.'));
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '');
  else if (/^-?\d+,\d+$/.test(t)) t = t.replace(',', '.');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return null;
  const v = parseFloat(t);
  return alt === undefined ? { v, pct } : { v, pct, alt };
}

// Compare a typed value with the correct one.
// kind: 'money' | 'pct' | 'num' | 'years'
// dp: optional number of decimals the answer is asked for (e.g. 4 for a variance like 0.0321)
export function close(user, correct, kind, dp) {
  const relTol = kind === 'pct' ? 0.003 : 0.002;
  const absTol = dp ? 0.6 * 10 ** -dp : kind === 'pct' ? 0.00006 : kind === 'money' ? 0.015 : 0.0051;
  const d = Math.abs(user - correct);
  return d <= absTol || d <= relTol * Math.abs(correct);
}

// Turn the parsed input into a decimal value for comparison against the answer.
// For percentage answers students may type 7.12, 7.12% or 0.0712.
export function candidates(parsed, kind) {
  if (!parsed) return [];
  const vs = parsed.alt !== undefined && kind !== 'money' ? [parsed.v, parsed.alt] : [parsed.v];
  if (parsed.pct) return vs.map((v) => v / 100);
  if (kind === 'pct') return vs.flatMap((v) => [v, v / 100]);
  return vs;
}

export function fmtAnswer(v, kind) {
  if (kind === 'pct') return p(v, 2);
  if (kind === 'money') return n(v, 2);
  if (kind === 'years') return s(v, 2);
  return s(v, 4);
}

export function esc(t) {
  return String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
