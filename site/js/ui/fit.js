// Nothing on a module is ever cut off. A line that doesn't fit takes the next step down here until it does: a touch smaller, a shorter
// name, then the least important number steps aside (the tooltip still has it), then the icons past the third. Only looked at when the
// length of what it says changes, and all together, so the page is laid out once per step and not once per line.
import { put } from './dom.js';

//           size, short name, no extras, few icons
const ROW = [[1], [.93], [.93, 1], [.86, 1], [.86, 1, 1], [.78, 1, 1], [.78, 1, 1, 1], [.7, 1, 1, 1], [.62, 1, 1, 1], [.54, 1, 1, 1]];
const LINE = [[1], [.93], [.86], [.8], [.74], [.68], [.62], [.56], [.5]];
export const short = s => s.replace(/ (speed|you earn|that flows)$/, '').replace(/^An? /, '').replace(/^(List|Index): .*/, '$1');
const NAME = [[1], [.93], [.86], [.86, 0, 0, 0, 1], [.78, 0, 0, 0, 1], [.7, 0, 0, 0, 1], [.62, 0, 0, 0, 1], [.54, 0, 0, 0, 1]];      // a module's name may take two lines
const queue = new Set(), loose = new Set(); let relax = 0;

export const line = (el, leaves, room) => ({ el, leaves, room, f: 0, steps: LINE, shape: '' });          // room: how wide it may be, when that isn't simply its own box
export const title = el => ({ ...line(el, [el]), steps: NAME });
export const row = (el, leaves, name) => ({ el, leaves, name, f: 0, steps: ROW, shape: '', full: '' });
export function say(b, name) { b.full = name; put(b.name, b.steps[b.f][1] ? short(name) : name); }
export function look(b, ...parts) {                                            // parts: what it says now. 1.28k and 12.8k are the same length
  let s = ''; for (const p of parts) s += (p || '') + '|'; if (s === b.said) return; b.said = s; s = s.replace(/[\d.]/g, '0'); if (s !== b.shape) { b.shape = s; queue.add(b); if (b.f) loose.add(b); }
}
function step(b, f) {
  if (b.f === f) return; b.f = f; const [size, name, bare, few, wrap] = b.steps[f], c = b.el.classList; if (f) b.el.style.setProperty('--f', size); else b.el.style.removeProperty('--f');
  c.toggle('bare', !!bare); c.toggle('few', !!few); c.toggle('wrap', !!wrap); if (b.name) put(b.name, name ? short(b.full) : b.full);
}
const tight = b => { if (b.room) return b.leaves.some(e => e.scrollWidth > b.room()); const w = b.el.clientWidth; if (b.steps === NAME && b.el.offsetHeight > 27) return true; return b.leaves.some(e => e.scrollWidth > e.clientWidth || e.offsetParent === b.el && (e.offsetLeft < 0 || e.offsetLeft + e.offsetWidth > w)); };
export function refit() {
  const now = performance.now(); if (now - relax > 5000) { relax = now; for (const b of loose) if (b.el.isConnected && b.el.clientWidth) { step(b, 0); queue.add(b); } loose.clear(); }        // now and then from the top again: numbers get shorter too
  if (!queue.size) return; let L = []; for (const b of queue) if (!b.el.isConnected) queue.delete(b); else if (b.el.clientWidth) { queue.delete(b); L.push(b); }
  for (let k = 0; k < ROW.length && L.length; k++) { L = L.filter(b => b.f < b.steps.length - 1 && tight(b)); for (const b of L) step(b, b.f + 1); }
}
