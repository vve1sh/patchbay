// The sound of the desk: a slow chord that breathes, a bit of machine room in the distance, and now and then a note. All of it is made here, there are no
// sound files. A browser only lets a page make sound after you pressed something, so that's when it starts. How loud is kept on this device.
import { ui, on, touch } from './dom.js';
const KEY = 'patchbay-sound', want = { on: touch.matches ? 0 : 1, amb: .5, fx: .5, bits: .5 }; try { Object.assign(want, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { }
let A = null, out, room, far, bed, hush, stir, next = 0, turn = 0, timer = 0, voices = [], pressed = false;
export const sound = want;
const hz = m => 440 * 2 ** ((m - 69) / 12), CH = [[38, 57, 60, 64, 65], [34, 53, 57, 60, 65], [41, 55, 57, 60, 64], [36, 55, 59, 62, 64], [31, 53, 58, 62, 65], [33, 55, 60, 64, 67]], HIGH = [[74, 77, 81, 84, 88], [74, 77, 81, 82, 86], [72, 76, 79, 81, 88], [74, 76, 79, 83, 86], [74, 77, 82, 86, 89], [76, 79, 81, 84, 88]];

function build() {
  A = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); out = A.createGain(); out.gain.value = 0; const lim = A.createDynamicsCompressor(); lim.threshold.value = -16; lim.ratio.value = 5; out.connect(lim); lim.connect(A.destination);
  const rev = A.createConvolver(), n = A.sampleRate * 3.6 | 0, b = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += ((Math.random() * 2 - 1) - l) * (.5 - .38 * i / n); d[i] = l * (1 - i / n) ** 2.6; } } rev.buffer = b; far = A.createGain(); far.gain.value = .9; far.connect(rev); rev.connect(out);
  bed = A.createGain(); bed.gain.value = want.amb; bed.connect(out); const wet = A.createGain(); wet.gain.value = .5; bed.connect(wet); wet.connect(far); hush = A.createGain(); hush.gain.value = want.fx; hush.connect(out); const w2 = A.createGain(); w2.gain.value = .35; hush.connect(w2); w2.connect(far);
  stir = A.createGain(); stir.gain.value = want.bits; stir.connect(out); const w3 = A.createGain(); w3.gain.value = .7; stir.connect(w3); w3.connect(far);
  // the machine room: soft noise that swells and sinks, and a hum you hardly hear
  const N = A.createBuffer(1, A.sampleRate * 6, A.sampleRate), d = N.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .985 + (Math.random() * 2 - 1) * .06; d[i] = l; } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[d.length - 4000 + i] * (1 - i / 4000);
  const s = A.createBufferSource(); s.buffer = N; s.loop = true; s.loopEnd = (d.length - 4000) / A.sampleRate; const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; const g = A.createGain(); g.gain.value = .1; const lfo = A.createOscillator(), lg = A.createGain(); lfo.frequency.value = .045; lg.gain.value = .035; lfo.connect(lg); lg.connect(g.gain); lfo.start(); s.connect(lp); lp.connect(g); g.connect(bed); s.start();
  room = A.createBiquadFilter(); room.type = 'lowpass'; room.frequency.value = 900; room.Q.value = .4; const sweep = A.createOscillator(), sg = A.createGain(); sweep.frequency.value = .031; sg.gain.value = 320; sweep.connect(sg); sg.connect(room.frequency); sweep.start(); room.connect(bed);
}
function chord(k, t, len) {                                                    // every note twice, a hair apart, and it takes its time to come and go
  CH[k].forEach((m, i) => { for (const det of [-4, 5]) { const o = A.createOscillator(), g = A.createGain(), p = A.createStereoPanner?.(); o.type = i ? 'triangle' : 'sine'; o.frequency.value = hz(m); o.detune.value = det + (Math.random() - .5) * 3; const v = i ? .034 : .075, a = 4.5 + i * .7; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + len - 2); g.gain.linearRampToValueAtTime(0, t + len + 6); o.connect(g); if (p) { p.pan.value = (i % 2 ? 1 : -1) * det / 9; g.connect(p); p.connect(room); } else g.connect(room); o.start(t); o.stop(t + len + 6.1); voices.push(o); o.onended = () => { voices = voices.filter(x => x !== o); }; } });
}
function pluck(m, t, v = .09, to = bed, len = 2.4, type = 'sine') { const o = A.createOscillator(), g = A.createGain(), h = A.createOscillator(), hg = A.createGain(); o.type = type; o.frequency.value = hz(m); h.frequency.value = hz(m) * 2.003; hg.gain.value = .22; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0004, t + len); o.connect(g); h.connect(hg); hg.connect(g); g.connect(to); o.start(t); h.start(t); o.stop(t + len); h.stop(t + len); }
const LEN = 15; let at = 0; function ahead() {                                    // plans a little further than the ear is
  if (!A || A.state !== 'running') return; const t = A.currentTime; if (next < t + 2) { next = Math.max(next, t + .1); turn = (turn + 1 + (Math.random() < .25 ? 1 : 0)) % CH.length; chord(turn, next, LEN); next += LEN; }
  if (at < t + 1.2) { at = Math.max(at, t + .2); const H = HIGH[turn], n = Math.random() < .3 ? 2 : 1; for (let i = 0; i < n; i++) pluck(H[Math.random() * H.length | 0] - (Math.random() < .35 ? 12 : 0), at + i * (.38 + Math.random() * .3), .028 + Math.random() * .03, bed, 3.2); at += 2.6 + Math.random() * 5.5; }
}
const live = () => want.on && pressed && !document.hidden;
export function tune() {                                                       // after a change in the settings, a pause, or when the page goes out of sight
  try { localStorage.setItem(KEY, JSON.stringify(want)); } catch { } if (!A) { if (!live()) return; try { build(); } catch { return; } } const t = A.currentTime, f = (p, v, s) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, s); };
  if (live()) { A.resume?.(); clearTimeout(timer); f(out.gain, ui.paused ? .25 : .9, .8); f(bed.gain, want.amb ** 1.5 * 1.5, .2); f(hush.gain, want.fx ** 1.5 * 1.5, .1); f(stir.gain, want.bits ** 1.5 * 1.5, .1); if (!ticking) ticking = setInterval(ahead, 500); setTimeout(ahead, 60); } else { f(out.gain, 0, .15); clearTimeout(timer); timer = setTimeout(() => { if (!live()) { A.suspend?.(); clearInterval(ticking); ticking = 0; } }, 900); }
}
let ticking = 0; for (const e of ['pointerup', 'keydown']) addEventListener(e, () => { if (pressed) return; pressed = true; tune(); }, true); document.addEventListener('visibilitychange', () => A && tune());
export const state = () => A?.state;
export const toggle = () => { want.on = want.on ? 0 : 1; pressed = true; tune(); return want.on; };

// ---- little sounds for what you do. Never more than a few at a time ----
let last = 0; const fx = (notes, gap = .07, v = .11, len = .5, type = 'sine') => { if (!A || !live() || !want.fx || ui.paused) return; const t = A.currentTime + .01; if (t - last < .045) return; last = t; notes.forEach((m, i) => pluck(m, t + i * gap, v, hush, len, type)); };
on('plugged', () => fx([62, 74], .05, .12, .3, 'triangle')); on('placed', () => fx([57], 0, .13, .35, 'triangle')); let r = 0, rt = 0; on('raised', () => { const n = performance.now(); r = n - rt < 500 ? Math.min(r + 1, 14) : 0; rt = n; fx([69 + [0, 3, 5, 7, 10][r % 5] + 12 * (r / 5 | 0)], 0, .09, .4); });
on('collected', () => fx([76, 81, 88], .06, .1, .7)); on('caught', () => fx([81, 85, 88, 93], .055, .1, .9)); on('award', () => fx([69, 76, 81, 85], .11, .1, 1.4)); on('bought', () => fx([72, 79], .08, .1, .8)); on('refused', () => fx([50, 48], .08, .1, .25, 'triangle')); on('tidied', () => fx([64, 67, 71, 74, 79], .045, .07, .5)); on('boxed', () => fx([67, 60], .08, .12, .4, 'triangle'));

// ---- the desk itself, so soft that you only notice when it stops: a glassy tick for something that travels along a cable, two far-off notes for a sale ----
let bitAt = 0, saleAt = 0, owed = 0; function bit(t, v) { const o = A.createOscillator(), g = A.createGain(), p = A.createStereoPanner?.(), H = HIGH[turn], f = hz(H[Math.random() * H.length | 0] + 12); o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + .02); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .003); g.gain.exponentialRampToValueAtTime(.00005, t + .09); o.connect(g); if (p) { p.pan.value = (Math.random() * 2 - 1) * .8; g.connect(p); p.connect(stir); } else g.connect(stir); o.start(t); o.stop(t + .1); }
export function desk(sales, moving, near) {                                    // sales since the last time, things a second in the cables you can see, how close you are (0 to 1)
  if (!A || A.state !== 'running' || !live() || !want.bits || ui.paused) return; const t = A.currentTime; owed = Math.min(1, owed + sales);
  if (owed >= 1 && t > saleAt) { const H = HIGH[turn], k = Math.random() * 3 | 0; pluck(H[k], t + .01, .013, stir, .9); pluck(H[k + 2], t + .1, .011, stir, 1.3); owed = 0; saleAt = t + 1.1 + Math.random() * 1.6; }
  if (moving > 0 && t > bitAt) { bit(t + .01, (.004 + Math.random() * .005) * (.35 + .65 * near)); bitAt = t + (.05 - Math.log(1 - Math.random() * .95) / Math.min(6, .7 + Math.log2(1 + moving) * .8)); }
}
