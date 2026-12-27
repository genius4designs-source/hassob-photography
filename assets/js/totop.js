/* H. Hassob Photography — back to top */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var btn = document.querySelector('.totop');
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'totop';
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5"/><path d="M5.5 11.5 12 5l6.5 6.5"/></svg>';
    document.body.appendChild(btn);
  }
  function label() {
    var en = document.documentElement.getAttribute('lang') === 'en';
    var t = en ? 'Back to top' : 'الرجوع لأول الصفحة';
    btn.setAttribute('aria-label', t);
    btn.setAttribute('title', t);
  }
  label();
  document.addEventListener('instinct:lang', label);

  var SHOW = 700, on = false, tick = false;
  function upd() {
    tick = false;
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    var want = y > SHOW;
    if (want === on) return;
    on = want;
    btn.classList.toggle('is-on', on);
  }
  function soon() { if (!tick) { tick = true; requestAnimationFrame(upd); } }
  window.addEventListener('scroll', soon, { passive: true });
  window.addEventListener('resize', soon);
  /* يختفي وانت بتكتب في أي خانة (الاسم/الموبايل/التاريخ) */
  var F='input,textarea,select';
  function isField(el){ return !!(el && el.matches && el.matches(F)); }
  document.addEventListener('focusin', function(e){ if(isField(e.target)) btn.classList.add('is-typing'); });
  document.addEventListener('focusout', function(e){ if(isField(e.target)) btn.classList.remove('is-typing'); });
  upd();

  btn.addEventListener('click', function () {
    if (reduce) { window.scrollTo(0, 0); return; }
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); }
    catch (e) { window.scrollTo(0, 0); }
  });
})();
