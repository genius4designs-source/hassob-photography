/* H. Hassob — chrome shared by story.html and the album pages */
(function () {
  'use strict';
  var root = document.documentElement;
  var D = {};
  try { D = JSON.parse(document.getElementById('pg-i18n').textContent); } catch (e) {}

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function applyLang(l) {
    if (!D[l]) l = 'ar';
    root.setAttribute('lang', l);
    root.setAttribute('dir', l === 'ar' ? 'rtl' : 'ltr');
    var d = D[l] || {};
    [].forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      var k = el.getAttribute('data-i18n');
      if (d[k] != null) el.innerHTML = d[k];
    });
    [].forEach.call(document.querySelectorAll('[data-alt-en]'), function (im) {
      if (!im.getAttribute('data-alt-ar')) im.setAttribute('data-alt-ar', im.getAttribute('alt') || '');
      im.setAttribute('alt', l === 'en' ? im.getAttribute('data-alt-en') : im.getAttribute('data-alt-ar'));
    });
    if (d.title) document.title = d.title;
    var md = document.querySelector('meta[name="description"]');
    if (md && d.desc) md.setAttribute('content', d.desc);
    var ogt = document.querySelector('meta[property="og:title"]');
    if (ogt && d.title) ogt.setAttribute('content', d.title);
    var ogd = document.querySelector('meta[property="og:description"]');
    if (ogd && d.desc) ogd.setAttribute('content', d.desc);
    var ogu = document.querySelector('meta[property="og:locale"]');
    if (ogu) ogu.setAttribute('content', l === 'ar' ? 'ar_EG' : 'en_US');
    var lb = document.getElementById('lang-btn');
    if (lb) lb.textContent = l === 'ar' ? 'EN' : 'ع';
    store('hh-lang', l);
    try { document.dispatchEvent(new CustomEvent('instinct:lang')); } catch (e) {}
  }

  function applyTheme(t) {
    var m = t === 'light' ? 'light' : 'dark';
    root.setAttribute('data-theme', m);
    var tb = document.getElementById('theme-btn');
    if (tb) tb.setAttribute('aria-pressed', m === 'light' ? 'true' : 'false');
    store('hh-theme', m);
  }

  var qs = location.search || '';
  var qLang = (qs.match(/[?&]lang=(ar|en)/) || [])[1];
  var qTheme = (qs.match(/[?&]theme=(dark|light)/) || [])[1];
  applyTheme(qTheme || read('hh-theme') || root.getAttribute('data-theme') || 'dark');
  applyLang(qLang || read('hh-lang') || root.getAttribute('lang') || 'ar');

  var lb = document.getElementById('lang-btn');
  if (lb) lb.addEventListener('click', function () {
    applyLang(root.getAttribute('lang') === 'ar' ? 'en' : 'ar');
  });
  var tb = document.getElementById('theme-btn');
  if (tb) tb.addEventListener('click', function () {
    applyTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  });

  /* reveals — fail open */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var els = [].slice.call(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    els.forEach(function (el) { io.observe(el); });
  } else {
    els.forEach(function (el) { el.classList.add('in'); });
  }

  /* whatsapp: one number, message follows the language */
  var WA = 'https://wa.me/201090039004';
  var MSG = {
    ar: 'السلام عليكم، شفت البورتفوليو وعايز أحجز فرحي معاك.\nالتاريخ: \nالمكان: ',
    en: "Hi, I saw your portfolio and I'd like to book you for my wedding.\nDate: \nVenue: "
  };
  function wa() {
    var m = MSG[root.getAttribute('lang') === 'en' ? 'en' : 'ar'];
    [].forEach.call(document.querySelectorAll('a[data-wa]'), function (a) {
      a.setAttribute('href', WA + '?text=' + encodeURIComponent(m));
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    });
  }
  wa();
  document.addEventListener('instinct:lang', wa);

  var bar = document.getElementById('pg-progress');
  if (bar) window.addEventListener('scroll', function () {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
  }, { passive: true });
})();
