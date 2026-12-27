/* nav: mobile panel + active tab scrollspy */
(function () {
  var burger = document.getElementById('nav-burger');
  var links = [].slice.call(document.querySelectorAll('.nav__links a[href^="#"]'));

  if (burger) {
    burger.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  links.forEach(function (l) {
    l.addEventListener('click', function () {
      document.body.classList.remove('nav-open');
      if (burger) burger.setAttribute('aria-expanded', 'false');
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { document.body.classList.remove('nav-open'); if (burger) burger.setAttribute('aria-expanded', 'false'); }
  });

  var secs = links.map(function (l) {
    var id = (l.getAttribute('href') || '').slice(1);
    return id ? document.getElementById(id) : null;
  });

  function spy() {
    var line = window.innerHeight * 0.42, idx = 0;
    secs.forEach(function (s, i) {
      if (!s) return;
      var r = s.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) idx = i;
    });
    if (idx < 0) idx = 0;
    links.forEach(function (l, i) { l.classList.toggle('is-active', i === idx); });
  }
  window.addEventListener('scroll', spy, { passive: true });
  window.addEventListener('resize', spy);
  spy();
  setTimeout(spy, 800);

  if (location.search.indexOf('navopen') > -1) document.body.classList.add('nav-open');
})();
