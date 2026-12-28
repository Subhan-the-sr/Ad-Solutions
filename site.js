(function () {
  var burger = document.querySelector('.burger'), nav = document.querySelector('.top nav'), dd = document.querySelector('.dd'), ddb = dd.querySelector('button');
  burger.onclick = function () { burger.setAttribute('aria-expanded', nav.classList.toggle('open')); };
  ddb.onclick = function (e) { e.stopPropagation(); ddb.setAttribute('aria-expanded', dd.classList.toggle('open')); };
  function shut() { dd.classList.remove('open'); ddb.setAttribute('aria-expanded', false); }
  document.addEventListener('click', function (e) { if (!dd.contains(e.target)) shut(); });
  dd.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { shut(); nav.classList.remove('open'); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') { shut(); var z = document.querySelector('.zoom'); if (z) z.remove(); } });
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('.zoom')) return t.closest('.zoom').remove();
    if (t.matches('[data-zoom]')) {
      var z = document.createElement('div'); z.className = 'zoom';
      var i = new Image(); i.src = t.src; i.alt = t.alt; z.appendChild(i); document.body.appendChild(z);
    }
  });
  var f = document.getElementById('cform');
  if (f) f.onsubmit = function (e) {
    e.preventDefault();
    location.href = 'mailto:info@adsolution.pk?subject=' + encodeURIComponent('Website enquiry from ' + f.elements.name.value) +
      '&body=' + encodeURIComponent(f.elements.msg.value + '\n\n' + f.elements.name.value + '\n' + f.elements.reply.value);
  };
})();

(function () {
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* doors swing open, then you walk in */
  document.querySelectorAll('.door').forEach(function (d) {
    d.addEventListener('click', function (e) {
      if (calm || e.ctrlKey || e.metaKey) return;
      e.preventDefault(); if (d.classList.contains('open')) return;
      d.classList.add('open');
      setTimeout(function () { if (window.parent !== window && window.parent.go) window.parent.go(d.getAttribute('href')); else location.href = d.getAttribute('href'); }, 1050);
    });
  });
  addEventListener('pageshow', function () { document.querySelectorAll('.door.open').forEach(function (d) { d.classList.remove('open'); }); });
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('in'); }); }, { threshold: 0.4 });
  document.querySelectorAll('.drip').forEach(function (n) { io.observe(n); });
  /* scroll parallax on the big headings */
  var par = document.querySelectorAll('[data-par]');
  if (par.length && !calm) addEventListener('scroll', function () {
    par.forEach(function (n) { var r = n.parentNode.getBoundingClientRect(); n.style.transform = 'translateY(' + Math.max(-40, Math.min(40, (r.top - innerHeight * 0.35) * 0.09)) + 'px)'; });
  }, { passive: true });
})();
