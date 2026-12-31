// The very first thing that runs, before anything is painted: your own colours, as they were last time on this device. theme.js writes them down.
// A device that doesn't know them yet starts dark and without a colour, until your game is there.
(function () {
  var r = document.documentElement.style, c = null; try { c = JSON.parse(localStorage.getItem('patchbay-dress')); } catch (e) { }
  if (!c || !c['--bg']) c = { '--bg': '#070908', '--glow': '#0c0f0e' };
  if (/^\w+$/.test(c.art || '')) document.documentElement.dataset.art = c.art;
  for (var k in c) if (/^--\w+$/.test(k)) r.setProperty(k, c[k]);
  var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', c['--bg']);
})();
