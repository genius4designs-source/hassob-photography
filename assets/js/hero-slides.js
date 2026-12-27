/* hero card: endless slideshow through every project photo.
   Two stacked layers crossfade, so the loop never ends, never jumps and never
   blanks: the layer that is about to leave is repainted with a photo further
   down the queue while it is invisible. */
(function () {
  var stage = document.getElementById('hero-stage');
  var track = document.getElementById('hero-track');
  if (!stage || !track) return;

  var DATA = {};
  try { DATA = JSON.parse(document.getElementById('lb-data').textContent); } catch (e) {}
  /* Only photographs that work in the hero's tall card make it into the slider:
     each one carries its own focal point, because a single centre crop cut heads
     off the portraits and turned the detail frames into legs and hands. Every
     photo not listed here stays in its album. */
  var FOCUS = {"n03-01":50,"n03-04":50,"n03-05":50,"n03-06":50,"n04-01":50,"n04-02":50,"n04-03":50,"n04-04":50,"n04-05":50,"n07-01":50,"n07-03":50,"n08-01":50,"n08-02":50,"n08-03":50,"n08-04":50,"n08-05":50,"n08-06":50,"n09-01":50,"s02-09":50,"s02-11":50,"s02-13":50,"s02-14":50,"s02-15":50,"s02-18":50,"s01-07":22,"s01-08":20,"s03-03":18,"s03-06":14,"s04-03":14};
  var ORDER = ['s01', 's02', 's03', 's04', 's05', 's07', 's08', 'n03', 'n04', 'n07', 'n08', 'n09'];
  var pool = [];
  /* the hero card is a few hundred pixels wide: a 900px copy looks the
     same and is about a quarter of the bytes of the print-size file */
  function mid(u) { return String(u).replace("/photos/", "/photos/m/"); }
  ORDER.forEach(function (g) {
    (DATA[g] || []).forEach(function (it) {
      if (!it || !it.full) return;
      var id = it.full.split('/').pop().replace('.webp', '');
      if (!(id in FOCUS)) return;
      pool.push({ src: mid(it.full), alt: it.alt || '', y: FOCUS[id] });
    });
  });
  if (!pool.length) return;

  var N = pool.length;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var still = location.search.indexOf('still') > -1;
  var fast = location.search.indexOf('fast') > -1;
  var DUR = fast ? 1200 : 4600;

  var cards = [].slice.call(track.querySelectorAll('.hero-card'));
  if (cards.length < 2) return;
  var counter = document.querySelector('.hero__count i');
  var total = document.querySelector('.hero__count-total');

  /* a random project photo on every visit, never the same one twice in a row */
  var last = -1;
  try { last = parseInt(localStorage.getItem('hh-hero-last'), 10); } catch (e) {}
  var pos = Math.floor(Math.random() * N);
  if (N > 1 && pos === last) pos = (pos + 1 + Math.floor(Math.random() * (N - 1))) % N;
  try { localStorage.setItem('hh-hero-last', String(pos)); } catch (e) {}

  var front = 0;                 /* which layer is on screen */
  var timer = null, busy = false, paused = false, dragging = null;

  function photo(k) { return pool[((k % N) + N) % N]; }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function paint() {
    if (counter) counter.textContent = pad(((pos % N) + N) % N + 1);
    if (total) total.textContent = pad(N);
  }

  function load(card, k) {
    var p = photo(k), img = card.querySelector('.hero-card__img');
    if (!img) return;
    img.alt = p.alt;
    img.style.objectPosition = '50% ' + p.y + '%';   /* its own crop point */
    img.src = p.src;
    var pre = new Image();
    pre.src = p.src;
  }

  function show(i) {
    cards.forEach(function (c, n) {
      c.classList.toggle('is-active', n === i);
      c.setAttribute('aria-current', n === i ? 'true' : 'false');
    });
  }

  var FX = ['a', 'b', 'c'], fxAt = 0;
  function step(dir) {
    if (busy) return;
    busy = true;
    pos += dir;
    /* every slide enters with a different move: zoom-in, wipe, push */
    track.setAttribute('data-fx', FX[fxAt++ % FX.length]);
    var back = cards[1 - front];
    load(back, pos);                 /* the incoming photo is fetched before the fade */
    show(1 - front);
    paint();
    var from = front;
    front = 1 - front;
    setTimeout(function () {
      load(cards[from], pos + dir);  /* the hidden layer queues the following photo */
      busy = false;
    }, reduce ? 0 : 950);
  }

  function play() {
    stop();
    if (paused || reduce || still || dragging) return;
    timer = setInterval(function () { step(1); }, DUR);
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }

  /* first paint: keep the preloaded photo until the random one is ready */
  var boot = track.querySelector('.hero-card__boot');
  function dropBoot() {
    if (!boot) return;
    var b = boot; boot = null;
    b.classList.add('is-out');
    setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 600);
  }

  load(cards[0], pos);
  load(cards[1], pos + 1);
  show(0);
  paint();
  var first = cards[0].querySelector('.hero-card__img');
  if (first && first.complete && first.naturalWidth) dropBoot();
  else if (first) {
    first.addEventListener('load', dropBoot, { once: true });
    first.addEventListener('error', dropBoot, { once: true });
  }

  /* swipe or drag one photo */
  stage.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = { x: e.clientX, moved: false };
    stop();
  });
  window.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    if (Math.abs(e.clientX - dragging.x) > 8) dragging.moved = true;
  });
  function endDrag(e) {
    if (!dragging) return;
    var dx = (e && typeof e.clientX === 'number') ? e.clientX - dragging.x : 0;
    var moved = dragging.moved;
    dragging = null;
    if (moved && Math.abs(dx) > 45) {
      var rtl = getComputedStyle(track).direction === 'rtl';
      step((dx < 0) ? (rtl ? -1 : 1) : (rtl ? 1 : -1));
    }
    play();
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  stage.addEventListener('mouseenter', function () { paused = true; stop(); });
  stage.addEventListener('mouseleave', function () { paused = false; play(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else play(); });

  window.addEventListener('load', play);
  play();
})();
