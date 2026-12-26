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
