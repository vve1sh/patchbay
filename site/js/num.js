// Numbers people can read: 1.23k, 45.6m, 7.89ab. Four ways of writing them, picked in the settings.
const FIRST = ['', 'k', 'm', 'b', 't'];
const LATIN = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc', 'SxDc', 'SpDc', 'OcDc', 'NoDc', 'Vg'];
export const style = { now: 'letters' };
export const BIG = 1e300;                                             // as good as endless
function word(p) {                                                    // the name of 1000 to the power p
  if (style.now === 'latin') return p < LATIN.length ? LATIN[p] : 'e' + p * 3;
  if (style.now === 'engineering') return p ? 'e' + p * 3 : '';
  if (p < 5) return FIRST[p];
  p -= 5; return p < 676 ? String.fromCharCode(97 + (p / 26 | 0), 97 + p % 26) : 'e' + (p + 5) * 3;
}
const three = x => x >= 99.95 ? x.toFixed(0) : x >= 9.995 ? x.toFixed(1) : x.toFixed(2);
export function fmt(x, whole) {
  if (!(x === x)) return '0';
  if (x < 0) return '-' + fmt(-x, whole);
  if (x >= BIG) return '∞';
  if (x < 1000) {
    if (whole || Number.isInteger(x) || x >= 999.5) return x >= 999.5 ? '1.00' + word(1) : Math.floor(x + 1e-9).toFixed(0);
    return x < 0.01 ? (x < 1e-4 ? '0' : x.toFixed(4)) : three(x);
  }
  let e = Math.floor(Math.log10(x) + 1e-13), p = e / 3 | 0;
  if (style.now === 'scientific') { let m = x / 10 ** e; if (m >= 9.995) { m /= 10; e++; } return m.toFixed(2) + 'e' + e; }
  let m = x / 1000 ** p; if (m >= 999.5) { m /= 1000; p++; }
  return three(m) + word(p);
}
const METRIC = ['', 'k', 'M', 'G', 'T', 'P', 'E', 'Z', 'Y', 'R', 'Q'];
export function unit(x, u) {                                          // 379 MB/s, 4.29 GHz
  if (x >= BIG) return 'endless';
  if (!(x > 0)) return '0 ' + u;
  let p = x < 1000 ? 0 : Math.floor((Math.log10(x) + 1e-13) / 3), m = x / 1000 ** p; if (m >= 999.5) { m /= 1000; p++; }
  if (p < METRIC.length && style.now !== 'scientific') return (p === 0 && Number.isInteger(m) ? m : three(m)) + ' ' + METRIC[p] + u;
  return fmt(x) + ' ' + u;
}
export const times = x => '×' + (x >= 1000 ? fmt(x) : x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2));
export const pct = x => (x * 100 >= 1000 ? fmt(x * 100) : (x * 100 >= 10 || Number.isInteger(Math.round(x * 1000) / 10) ? Math.round(x * 100) : (x * 100).toFixed(1))) + '%';
export function span(s) {                                             // 45 s, 12 min, 3 h 20 min, 5 d 4 h
  s = Math.max(0, Math.round(s)); if (s < 90) return s + ' s';
  const m = Math.round(s / 60); if (m < 90) return m + ' min';
  const h = m / 60 | 0; if (h < 48) return h + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '');
  return (h / 24 | 0) + ' d' + (h % 24 ? ' ' + h % 24 + ' h' : '');
}
