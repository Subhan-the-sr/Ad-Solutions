(function () {
  var el = document.getElementById('intro'), body = document.body;
  if (!el) return;
  var nav = performance.getEntriesByType('navigation')[0], seen = false;
  try { seen = sessionStorage.getItem('ads-intro') === '1'; } catch (e) {}
  var timers = [];
  function done() {
    timers.forEach(clearTimeout); el.remove(); body.classList.remove('loading'); body.classList.add('ready');
    try { sessionStorage.setItem('ads-intro', '1'); } catch (e) {}
  }
  if ((seen && !(nav && nav.type === 'reload')) || matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
  body.classList.add('loading'); scrollTo(0, 0);
  el.querySelector('.i-skip').onclick = done;
  var n = el.querySelector('.i-count'), t0 = performance.now();
  (function count(t) { var p = Math.max(0, Math.min(1, (t - t0) / 2600)); n.textContent = Math.round(p * 100); if (p < 1) requestAnimationFrame(count); })(t0);
  var win = el.querySelector('.i-win');
  var shots = ['gondola-knorr', 'kiosk-walls-front', 'stand-walls-2', 'catman-2', 'kiosk-cornetto-1', 'gondola-surf', 'category-post'];
  shots.forEach(function (s) { new Image().src = s + '.jpg'; });
  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
  at(2700, function () { el.classList.add('black'); });
  shots.forEach(function (s, i) { at(3300 + i * 230, function () { win.style.backgroundImage = 'url(' + s + '.jpg)'; el.classList.add('win'); }); });
  at(4950, function () { el.classList.add('open'); body.classList.add('ready'); });
  at(6100, done);
})();
