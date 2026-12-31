// The colours of the desk. You pick a background and an accent; every other shade follows from those two.
// Each shade is written down as it is on the forest green desk. For another background it keeps its lightness and only changes its hue and how colourful it is, so what was easy to read stays easy to read.
import { ui, $ } from './dom.js';
import { me } from './me.js';
import { STYLES, art, repaint } from './art.js';

// name: the shade in forest green. The first ones are css variables with the whole colour, the ones in SEE hold only the three numbers, for see-through layers
const SHADE = { bg: '#08150e', glow: '#112c1d', txt: '#eef3ee', head: '#dbe5dd', mut: '#a6b8ac', dim: '#849a8d', menu: '#13241b', panetop: '#12221a', low: '#0c1a12', far: '#0f1e16', well: '#0b1711', bright: '#f9fbf8', name: '#f5f8f4', tip: '#15271d', edge: '#1f3528', row: '#e3ebe4', marks: '#b4c4b9', term: '#cfe8d6', black: '#030805', level: '#9cb0a3' };
const SEE = { veil: '#b0c8ba', shade: '#07120c', shade2: '#06100b', cardlow: '#0a1710', cardtop: '#14261c', deep: '#010503', deep2: '#020704', under: '#040c08', grid: '#e2eee5' };
export const BACK = [['forest', 'Forest'], ['midnight', 'Midnight', 262, 1.15], ['ocean', 'Ocean', 222, 1.1], ['plum', 'Plum', 318, 1.05], ['wine', 'Wine', 14, 1.1], ['coffee', 'Coffee', 62, .75], ['graphite', 'Graphite', 0, 0], ['black', 'Black', 0, 0, -.075]];
export const ACCENT = [['#eef3ec', 'White'], ['#6ee7a0', 'Green'], ['#38bdf8', 'Blue'], ['#b9a5fd', 'Violet'], ['#f79fd0', 'Pink'], ['#fb923c', 'Orange'], ['#fcd34d', 'Gold'], ['#fb8b8b', 'Red']];

const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, gam = v => 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export function lch(h) { const [r, g, b] = rgb(h).map(lin), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b), A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s; return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360]; }
export function hexOf(L, C, H) { for (;; C *= .92) { const A = C * Math.cos(H * Math.PI / 180), B = C * Math.sin(H * Math.PI / 180), l = (L + .3963377774 * A + .2158037573 * B) ** 3, m = (L - .1055613458 * A - .0638541728 * B) ** 3, s = (L - .0894841775 * A - 1.291485548 * B) ** 3, v = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]; if (C < .001 || v.every(x => x > -.0005 && x < 1.0005)) return '#' + v.map(x => Math.round(Math.max(0, Math.min(255, gam(Math.max(0, x))))).toString(16).padStart(2, '0')).join(''); } }
const isHex = v => /^#[0-9a-f]{6}$/i.test(v || '');
// a colour of your own: its hue, how colourful it is, and a little of how light it is. It always stays dark
const mood = b => { const q = BACK.find(x => x[0] === b); if (q) return q.slice(2); if (!isHex(b)) return []; const [L, C, H] = lch(b); return [H, Math.min(1.7, C / .09), Math.max(-.075, Math.min(.05, (L - .4) * .14))]; };
const tint = (hex, [H, k = 1, d = 0]) => { if (H == null && k === 1 && !d) return hex; const [L, C, own] = lch(hex); H ??= own; const dark = L < .5; return hexOf(Math.max(0, dark ? L + d * Math.min(1, L / .16) : L), C * (dark ? k : Math.min(k, 1)), H); };
// light enough to see on a dark desk, and to carry dark letters
const lift = a => { if (!isHex(a)) return ACCENT[0][0]; const [L, C, H] = lch(a); return L < .72 ? hexOf(.72, C, H) : a; };
// some styles are a bit lighter and more colourful than the original
const LIFT = { toon: [1.6, .05], brick: [1.3, .035], pixel: [1.12, 0] };
export const shades = (b, a, s) => { const m = [...mood(b)], q = LIFT[s]; if (q) { m[1] = (m[1] ?? 1) * q[0]; m[2] = Math.min(.052, (m[2] || 0) + q[1]); } const T = {}; for (const k in SHADE) T[k] = tint(SHADE[k], m); for (const k in SEE) T[k] = tint(SEE[k], m); T.acc = lift(a); return T; };

// the dot you press: the background itself would be too dark to tell one from another
export const dot = b => { const [H = 155, k = 1, d = 0] = mood(b); return { glow: hexOf(.47 + d * 3.4, .085 * k, H), bg: hexOf(.27 + d * 2.6, .055 * k, H) }; };

export const tone = shades(), onArt = []; let is = '';                         // onArt: who has to draw everything again in another style
export const see = (k, a) => `rgba(${rgb(tone[k]).join()},${a})`;
const KEY = 'patchbay-look', local = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
export const look = () => { const l = ui.g?.s.set.look || local() || me.look || {}; return { b: isHex(l.b) || BACK.some(x => x[0] === l.b) ? l.b : 'forest', a: isHex(l.a) ? l.a : ACCENT[0][0], s: STYLES.some(x => x[0] === l.s) ? l.s : 'flat' }; };
export function dress(l = look()) {
  const id = l.b + l.a + l.s; if (id === is) return false; if (!ui.g && !local() && !me.look) return false;      // nobody knows yet: first.js keeps it dark until the game is there
  is = id; Object.assign(tone, shades(l.b, l.a, l.s)); const r = document.documentElement.style, was = art.s; art.s = l.s; document.documentElement.dataset.art = l.s; for (const k in SHADE) r.setProperty('--' + k, tone[k]); for (const k in SEE) r.setProperty('--' + k, rgb(tone[k]).join(' ')); r.setProperty('--acc', tone.acc); r.setProperty('--glim', rgb(tone.acc).join(' ')); $('meta[name=theme-color]')?.setAttribute('content', tone.bg);
  try { const c = { art: l.s }; for (const k of r) if (k.startsWith('--')) c[k] = r.getPropertyValue(k).trim(); localStorage.setItem('patchbay-dress', JSON.stringify(c)); if (ui.g?.s.set.look) localStorage.setItem(KEY, JSON.stringify(l)); } catch { } if (was !== l.s) { repaint(); for (const f of onArt) f(); } return true;
}
// it's in your saved game, so your other devices get it too, and on this device, so a new game starts with it
export function wear(l) { l = { ...look(), ...l }; if (ui.g) ui.g.s.set.look = l; try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { } return dress(l); }
dress();
