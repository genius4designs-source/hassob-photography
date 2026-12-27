/* hero card carousel: native horizontal scroller (scroll-snap) + auto-advance + drag/swipe */
(function () {
  var stage = document.getElementById('hero-stage');
  var track = document.getElementById('hero-track');
  if (!stage || !track) return;
  var cards = [].slice.call(track.querySelectorAll('.hero-card'));
  if (!cards.length) return;
  var dots = [].slice.call(document.querySelectorAll('.hero__dot'));
  var counter = document.querySelector('.hero__count i');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var still = location.search.indexOf('still') > -1;
  var DUR = 4600;
  var i = 0, timer = null, paused = false, drag = null, resumeT = null, ticking = false;

  function behavior(animate) { return (animate && !reduce) ? 'smooth' : 'auto'; }

  function setActive(k) {
    if (k === i) return;
    i = k;
    cards.forEach(function (c, n) {
      c.classList.toggle('is-active', n === k);
      c.setAttribute('aria-current', n === k ? 'true' : 'false');
    });
    dots.forEach(function (d, n) {
      d.classList.toggle('is-on', n === k);
      d.setAttribute('aria-selected', n === k ? 'true' : 'false');
    });
    if (counter) counter.textContent = ('0' + (k + 1)).slice(-2);
  }

  function go(k, animate) {
    k = ((k % cards.length) + cards.length) % cards.length;
    setActive(k);
    var c = cards[k];
    /* offsetLeft is RTL-aware (negative in RTL); this target is correct in both directions */
    var target = c.offsetLeft - (stage.clientWidth - c.offsetWidth) / 2;
    stage.scrollTo({ left: target, behavior: behavior(animate) });
  }

  function nearest() {
    var sr = stage.getBoundingClientRect(), sc = sr.left + sr.width / 2, best = i, bd = 1e9;
    cards.forEach(function (c, k) {
      var r = c.getBoundingClientRect(), d = Math.abs((r.left + r.width / 2) - sc);
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; setActive(nearest()); });
  }

  function play() { stop(); if (!paused && !reduce && !still) timer = setInterval(function () { go(i + 1, true); }, DUR); }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function pauseFor(ms) {
    paused = true; stop(); clearTimeout(resumeT);
    resumeT = setTimeout(function () { paused = false; play(); }, ms);
  }

  dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k, true); pauseFor(6000); }); });
  cards.forEach(function (c, k) {
    c.addEventListener('click', function () {
      if (drag && drag.moved) return;
      if (k !== i) { go(k, true); pauseFor(6000); }
    });
  });

  stage.addEventListener('scroll', onScroll, { passive: true });

  stage.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag = { x: e.clientX, start: stage.scrollLeft, moved: false };
    stop();
    stage.style.scrollSnapType = 'none';
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) drag.moved = true;
    stage.scrollLeft = drag.start - dx;
    if (drag.moved) e.preventDefault();
  }, { passive: false });
  function endDrag() {
    if (!drag) return;
    var moved = drag.moved;
    drag = null;
    stage.style.scrollSnapType = '';
    if (moved) { go(nearest(), true); pauseFor(6000); }
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  stage.addEventListener('mouseenter', function () { paused = true; stop(); });
  stage.addEventListener('mouseleave', function () { if (!drag) { paused = false; play(); } });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else play(); });

  var resizeT = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(function () { go(i, false); }, 180);
  });

  var startIdx = 0;
  i = startIdx;
  cards.forEach(function (c, n) { c.classList.toggle('is-active', n === startIdx); c.setAttribute('aria-current', n === startIdx ? 'true' : 'false'); });
  dots.forEach(function (d, n) { d.classList.toggle('is-on', n === startIdx); d.setAttribute('aria-selected', n === startIdx ? 'true' : 'false'); });
  if (counter) counter.textContent = ('0' + (startIdx + 1)).slice(-2);
  function jump() { go(startIdx, false); }
  jump();
  window.addEventListener('load', function () { jump(); play(); });
  setTimeout(jump, 300);
  setTimeout(jump, 1200);
})();
