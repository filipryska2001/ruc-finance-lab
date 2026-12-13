// Excel-compatible finance and maths functions used by the spreadsheet and the exercise generators.

export function fv(rate, nper, pmt = 0, pv = 0, type = 0) {
  if (rate === 0) return -(pv + pmt * nper);
  const f = Math.pow(1 + rate, nper);
  return -(pv * f + pmt * (1 + rate * type) * (f - 1) / rate);
}

export function pv(rate, nper, pmt = 0, fvv = 0, type = 0) {
  if (rate === 0) return -(fvv + pmt * nper);
  const f = Math.pow(1 + rate, nper);
  return -(fvv + pmt * (1 + rate * type) * (f - 1) / rate) / f;
}

export function pmt(rate, nper, pvv, fvv = 0, type = 0) {
  if (rate === 0) return -(pvv + fvv) / nper;
  const f = Math.pow(1 + rate, nper);
  return -(rate * (pvv * f + fvv)) / ((1 + rate * type) * (f - 1));
}

export function nper(rate, pmtv, pvv, fvv = 0, type = 0) {
  if (rate === 0) return -(pvv + fvv) / pmtv;
  const a = pmtv * (1 + rate * type) / rate;
  const num = a - fvv;
  const den = pvv + a;
  if (num / den <= 0) return NaN;
  return Math.log(num / den) / Math.log(1 + rate);
}

export function rate(nperv, pmtv, pvv, fvv = 0, type = 0, guess = 0.1) {
  const f = (r) => {
    if (Math.abs(r) < 1e-12) return pvv + pmtv * nperv + fvv;
    const g = Math.pow(1 + r, nperv);
    return pvv * g + pmtv * (1 + r * type) * (g - 1) / r + fvv;
  };
  return solve(f, guess);
}

export function npv(r, values) {
  let s = 0;
  values.forEach((v, i) => { s += v / Math.pow(1 + r, i + 1); });
  return s;
}

export function irr(values, guess = 0.1) {
  const f = (r) => values.reduce((s, v, i) => s + v / Math.pow(1 + r, i), 0);
  return solve(f, guess);
}

// Newton with numeric derivative, falling back to bisection on a bracket.
export function solve(f, guess = 0.1) {
  let x = guess;
  for (let i = 0; i < 100; i++) {
    const y = f(x);
    if (!isFinite(y)) break;
    if (Math.abs(y) < 1e-10) return x;
    const h = 1e-7 * Math.max(1, Math.abs(x));
    const d = (f(x + h) - y) / h;
    if (!isFinite(d) || d === 0) break;
    let nx = x - y / d;
    if (nx <= -0.999999) nx = (x - 0.999999) / 2;
    if (Math.abs(nx - x) < 1e-12) return nx;
    x = nx;
  }
  // bisection over a wide bracket
  let lo = -0.99, hi = 10, flo = f(lo), fhi = f(hi);
  if (!isFinite(flo) || !isFinite(fhi) || flo * fhi > 0) return NaN;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2, fm = f(mid);
    if (Math.abs(fm) < 1e-10) return mid;
    if (flo * fm < 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
  }
  return (lo + hi) / 2;
}

export function normsdist(z) {
  // Abramowitz–Stegun 7.1.26 based erf, accurate to ~1e-7
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z / 2);
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}
