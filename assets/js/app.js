/* H. Hassob Photography */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  /* ================= i18n + theme ================= */
  var I18N = {};
  try { I18N = JSON.parse(document.getElementById('i18n').textContent); } catch (e) {}

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function applyLang(lang) {
    if (!I18N[lang]) lang = 'ar';
    root.setAttribute('lang', lang);
    root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    var dict = I18N[lang] || {};
    [].forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      var k = el.getAttribute('data-i18n');
      if (dict[k] != null) el.innerHTML = dict[k];
    });
    [].forEach.call(document.querySelectorAll('[data-i18n-aria]'), function (el) {
      var k = el.getAttribute('data-i18n-aria');
      if (dict[k] != null) el.setAttribute('aria-label', dict[k]);
    });
    var langBtn = document.getElementById('lang-btn');
    if (langBtn) langBtn.textContent = lang === 'ar' ? 'EN' : 'ع';
    [].forEach.call(document.querySelectorAll('[data-date-en]'), function (el) {
      if (!el.getAttribute('data-date-ar')) el.setAttribute('data-date-ar', el.textContent);
      el.textContent = lang === 'en' ? el.getAttribute('data-date-en') : el.getAttribute('data-date-ar');
    });
    document.title = dict['meta.title'] || document.title;
    try { document.dispatchEvent(new CustomEvent('instinct:lang')); } catch (e) {}
    var md = document.querySelector('meta[name="description"]');
    if (md && dict['meta.desc']) md.setAttribute('content', dict['meta.desc']);
    store('hh-lang', lang);
    if (window.__reSplit) window.__reSplit();
  }
  function syncHeroImages(t) {
    var imgs = document.querySelectorAll('[data-light-src]');
    Array.prototype.forEach.call(imgs, function (im) {
      if (!im.getAttribute('data-dark-src')) im.setAttribute('data-dark-src', im.getAttribute('src'));
      var next = (t === 'light') ? im.getAttribute('data-light-src') : im.getAttribute('data-dark-src');
      if (next && im.getAttribute('src') !== next) im.setAttribute('src', next);
    });
  }
  function applyTheme(t) {
    var mode = (t === 'light' || t === 'gold') ? t : 'dark';
    root.setAttribute('data-theme', mode);
    syncHeroImages(mode);
    store('hh-theme', t);
  }
  syncHeroImages(root.getAttribute('data-theme') || 'dark');

  var savedLang = read('hh-lang');
  var savedTheme = read('hh-theme');
  if (savedLang) applyLang(savedLang);
  if (savedTheme) applyTheme(savedTheme);

  var langBtn = document.getElementById('lang-btn');
  if (langBtn) langBtn.addEventListener('click', function () {
    applyLang(root.getAttribute('lang') === 'ar' ? 'en' : 'ar');
  });
  var themeBtn = document.getElementById('theme-btn');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    applyTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  });

  /* ================= nav + progress ================= */
  var nav = document.getElementById('nav');
  var bar = document.getElementById('progress');
  function onScroll() {
    var y = window.scrollY || 0;
    if (nav) nav.classList.toggle('is-stuck', y > 40);
    if (bar) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    }
    parallax();
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ================= reveal ================= */
  var revealEls = [].slice.call(document.querySelectorAll('[data-reveal]'));
  if (window.__motion) { /* reveals owned by motion.js */ } else if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          var d = parseFloat(e.target.getAttribute('data-delay') || 0);
          setTimeout(function () { e.target.classList.add('in'); }, d * 1000);
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ================= parallax ================= */
  var px = [].slice.call(document.querySelectorAll('[data-parallax]'));
  function parallax() {
    if (reduce) return;
    px.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
      var speed = parseFloat(el.getAttribute('data-parallax')) || 0.08;
      var mid = r.top + r.height / 2 - window.innerHeight / 2;
      el.style.transform = 'translate3d(0,' + (-mid * speed).toFixed(1) + 'px,0)';
    });
  }

  /* ================= cursor ================= */
  var cursor = document.getElementById('cursor');
  if (cursor && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    var cx = 0, cy = 0, tx = 0, ty = 0, raf = null;
    document.addEventListener('mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!raf) raf = requestAnimationFrame(tick);
    });
    function tick() {
      cx += (tx - cx) * 0.18; cy += (ty - cy) * 0.18;
      cursor.style.transform = 'translate(' + cx + 'px,' + cy + 'px) translate(-50%,-50%)';
      raf = (Math.abs(tx - cx) > 0.5 || Math.abs(ty - cy) > 0.5) ? requestAnimationFrame(tick) : null;
    }
    document.addEventListener('mouseover', function (e) {
      if (e.target.closest && e.target.closest('.tile')) cursor.classList.add('is-on');
    });
    document.addEventListener('mouseout', function (e) {
      if (e.target.closest && e.target.closest('.tile')) cursor.classList.remove('is-on');
    });
  }

  /* ================= filters ================= */
  var chips = [].slice.call(document.querySelectorAll('.chip'));
  var tiles = [].slice.call(document.querySelectorAll('.tile, .al'));
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.getAttribute('data-filter');
      chips.forEach(function (c) { c.classList.toggle('is-on', c === chip); });
      tiles.forEach(function (t) {
        var cats = (t.getAttribute('data-cat') || '').split(' ');
        t.classList.toggle('is-hidden', !(f === 'all' || cats.indexOf(f) > -1));
      });
    });
  });

  /* category line inside each card's meta (labels follow the active language) */
  var CAT_LABEL = {
    couple: { ar: 'عروسين', en: 'Couples' },
    kosha: { ar: 'كوشة', en: 'The arch' },
    hall: { ar: 'قاعة', en: 'Halls' },
    night: { ar: 'ليلي', en: 'After dark' },
    studio: { ar: 'استوديو', en: 'Studio' },
    prep: { ar: 'تجهيز', en: 'Getting ready' },
    albums: { ar: 'ألبومات', en: 'Albums' }
  };
  function paintCats() {
    if (!tiles || !tiles.length) return;
    var lang = document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'ar';
    tiles.forEach(function (t) {
      var meta = t.querySelector('.tile__meta');
      if (!meta) return;
      var cat = (t.getAttribute('data-cat') || '').split(' ')[0];
      var lab = CAT_LABEL[cat];
      if (!lab) return;
      var el = meta.querySelector('.tile__cat');
      if (!el) { el = document.createElement('span'); el.className = 'tile__cat'; meta.insertBefore(el, meta.firstChild); }
      el.textContent = lab[lang];
    });
  }
  paintCats();
  document.addEventListener('instinct:lang', paintCats);

  /* ================= lightbox ================= */
  var DATA = {};
  try { DATA = JSON.parse(document.getElementById('lb-data').textContent); } catch (e) {}
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lb-img');
  var lbCap = document.getElementById('lb-cap');
  var lbCount = document.getElementById('lb-count');
  var group = [], gi = 0;

  function show(i) {
    if (!group.length) return;
    gi = (i + group.length) % group.length;
    var item = group[gi];
    lbImg.classList.remove('is-in');
    var pre = new Image();
    pre.onload = function () {
      lbImg.src = item.full;
      lbImg.alt = item.alt || '';
      requestAnimationFrame(function () { lbImg.classList.add('is-in'); });
    };
    pre.src = item.full;
    lbCount.textContent = (gi + 1) + ' / ' + group.length;
    var lg = root.getAttribute('lang') === 'en' ? 'cap_en' : 'cap_ar';
    lbCap.textContent = item[lg] || item.cap_ar || '';
  }
  function openLb(g, idx) {
    group = DATA[g] || [];
    if (!group.length) return;
    lb.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    show(idx || 0);
    requestAnimationFrame(function () { lb.classList.add('is-shown'); });
  }
  function closeLb() {
    lb.classList.remove('is-shown');
    setTimeout(function () {
      lb.classList.remove('is-open');
      document.body.style.overflow = '';
      lbImg.removeAttribute('src');
    }, 320);
  }
  /* hooks for the album view module */
  window.__lb = { open: openLb, close: closeLb, show: show, isOpen: function () { return lb.classList.contains('is-open'); } };

  document.addEventListener('click', function (e) {
    var tile = e.target.closest ? e.target.closest('.tile') : null;
    if (tile) { openLb(tile.getAttribute('data-group'), parseInt(tile.getAttribute('data-index'), 10) || 0); return; }
    if (e.target.closest && e.target.closest('#lb-next')) show(gi + 1);
    if (e.target.closest && e.target.closest('#lb-prev')) show(gi - 1);
    if (e.target.closest && (e.target.closest('#lb-close') || e.target === lb || e.target.classList.contains('lb__stage'))) closeLb();
  });
  document.addEventListener('keydown', function (e) {
    if (lb.classList.contains('is-open')) {
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') show(gi + 1);
      if (e.key === 'ArrowRight') show(gi - 1);
    }
    if (e.key === 'Escape') closeFilm();
  });
  var sx = 0, sy = 0;
  lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(gi + (dx > 0 ? -1 : 1));
  }, { passive: true });

  /* ================= films ================= */
  var fmodal = document.getElementById('film-modal');
  var fvideo = document.getElementById('film-video');
  [].slice.call(document.querySelectorAll('.film')).forEach(function (card) {
    var vid = card.querySelector('video');
    if (vid) {
      card.addEventListener('mouseenter', function () {
        card.classList.add('is-playing');
        var p = vid.play(); if (p && p.catch) p.catch(function () {});
      });
      card.addEventListener('mouseleave', function () {
        card.classList.remove('is-playing');
        vid.pause(); vid.currentTime = 0;
      });
    }
    card.addEventListener('click', function () {
      var src = card.getAttribute('data-src');
      if (!src || !fmodal) return;
      fvideo.src = src;
      fmodal.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      var p = fvideo.play(); if (p && p.catch) p.catch(function () {});
    });
  });
  function closeFilm() {
    if (!fmodal || !fmodal.classList.contains('is-open')) return;
    fmodal.classList.remove('is-open');
    fvideo.pause(); fvideo.removeAttribute('src');
    document.body.style.overflow = '';
  }
  if (fmodal) fmodal.addEventListener('click', function (e) {
    if (e.target === fmodal || e.target.closest('#fm-close')) closeFilm();
  });


  /* prices live in one config file so they can be swapped in seconds */
  (function () {
    var nodes = [].slice.call(document.querySelectorAll('[data-price]'));
    if (!nodes.length || !window.fetch) return;
    fetch('assets/data/prices.json', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        nodes.forEach(function (el) {
          var v = d[el.getAttribute('data-price')];
          if (typeof v === 'number') el.textContent = v.toLocaleString('en-US');
        });
      })
      .catch(function () {});
  })();

  /* ================= dev helpers ================= */
  var qs = location.search || '';
  if (qs.indexOf('still') > -1) {
    var st = document.createElement('style');
    st.textContent = '*{animation:none!important;transition:none!important}[data-reveal]{opacity:1!important;transform:none!important}.hero h1 span{opacity:1!important;transform:none!important}';
    document.head.appendChild(st);
  }
  if (qs.indexOf('at=') > -1) {
    var sid = qs.split('at=')[1].split('&')[0];
    [].forEach.call(document.querySelectorAll('img[loading="lazy"]'), function(i){ i.loading = 'eager'; });
    var jump = function(){ document.body.style.marginTop = '0px'; var el = document.getElementById(sid); if (!el) return; var y = el.getBoundingClientRect().top + window.scrollY - 64; document.body.style.marginTop = (-y) + 'px'; var nv = document.getElementById('nav'); if (nv) nv.classList.add('is-stuck'); };
    setTimeout(jump, 300); setTimeout(jump, 1600);
  }
  if (qs.indexOf('only=') > -1) {
    var oid = qs.split('only=')[1].split('&')[0];
    var oel = document.getElementById(oid);
    if (oel && oel.parentNode) {
      [].forEach.call(oel.parentNode.children, function (c) {
        if (c !== oel && (c.compareDocumentPosition(oel) & Node.DOCUMENT_POSITION_FOLLOWING)) c.style.display = 'none';
      });
    }
    [].forEach.call(document.querySelectorAll('img'), function (i) {
      i.loading = 'eager'; i.removeAttribute('loading');
      var src = i.getAttribute('src'); if (src) { i.src = src; }
    });
  }
  if (qs.indexOf('nosc') > -1) document.documentElement.classList.add('nosc');
  var pk=(qs.match(/packs=([abg])/)||[])[1];
  if (pk) { var pe=document.querySelector('.packs'); if (pe) pe.classList.add('packs--'+pk); }
  if (qs.indexOf('eager=1') > -1) {
    [].forEach.call(document.images, function (i) {
      i.loading = 'eager'; i.removeAttribute('loading');
      var s0 = i.getAttribute('src'); if (s0) { i.src = s0; }
    });
    setTimeout(function () {
      [].forEach.call(document.images, function (i) { if (i.decode) i.decode().catch(function(){}); });
      document.documentElement.classList.add('imgs-ready');
    }, 400);
  }
  if (qs.indexOf('dbg') > -1) {
    setTimeout(function(){
      var f=document.querySelector('.hero__figure'), i=f&&f.querySelector('img'), h=document.querySelector('.hero');
      var r=function(el){ if(!el) return null; var b=el.getBoundingClientRect(); return [Math.round(b.top),Math.round(b.bottom),Math.round(b.height),Math.round(b.width)]; };
      document.title = 'DBG '+JSON.stringify({fig:r(f),img:r(i),hero:r(h),vh:window.innerHeight,figCss:f?getComputedStyle(f).height:null,imgCss:i?getComputedStyle(i).height:null});
    }, 1200);
  }
  if (qs.indexOf('cut=1') > -1) {
    var st2 = document.createElement('style');
    st2.textContent = '.hero{min-height:0!important;height:52vh!important}';
    document.head.appendChild(st2);
  }
  if (qs.indexOf('top=') > -1) {
    var off = qs.split('top=')[1].split('&')[0];
    document.documentElement.style.marginTop = (-parseInt(off,10)) + 'px';
  }
  var mt = qs.match(/[?&]theme=(light|dark|gold)/);
  if (mt) applyTheme(mt[1]);
  var ml = qs.match(/[?&]lang=(ar|en)/);
  if (ml) applyLang(ml[1]);
  var mm = qs.match(/[?&]y=(\d+)/);
  if (mm) { var yy = parseInt(mm[1], 10); setTimeout(function () { window.scrollTo(0, yy); }, 900); setTimeout(function () { window.scrollTo(0, yy); }, 2200); }
  if (qs.indexOf('offsets') > -1) {
    setTimeout(function () {
      var o = {};
      ['work', 'films', 'about', 'packages', 'booking'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) o[id] = Math.round(el.getBoundingClientRect().top + window.scrollY);
      });
      var d = document.createElement('div'); d.id = 'offsets';
      d.textContent = JSON.stringify(o); document.body.appendChild(d);
    }, 300);
  }

  /* fail open: whatever an animation did, the first screen's words stay visible */
  function heroGuard() {
    if ((window.scrollY || 0) > 40) return;
    ['.hero__text', '.hero__bar'].forEach(function (sel) {
      var el = document.querySelector(sel);
      if (!el) return;
      if (parseFloat(getComputedStyle(el).opacity) < 0.9) el.style.opacity = '1';
    });
  }
  heroGuard();
  window.addEventListener('scroll', heroGuard, { passive: true });
  window.addEventListener('load', heroGuard);
  setTimeout(heroGuard, 800);
  setTimeout(heroGuard, 2200);

  onScroll();
  window.addEventListener('load', onScroll);
})();

/* ===================== marquee: faster + drag/scroll driven =====================
   The strip used to be a pure CSS animation, which cannot take a drag without
   jumping back to the keyframe position. It now runs on a single rAF loop with
   an offset we own: the same auto motion (faster), plus finger drag, horizontal
   wheel / trackpad, and a clean resume from wherever the hand left it.        */
(function () {
  var mq = document.querySelector('.marquee');
  if (!mq) return;
  var track = mq.querySelector('.marquee__track');
  if (!track) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  track.style.animation = 'none';
  track.style.willChange = 'transform';

  /* the same direction the CSS had: Arabic travels left→right, English right→left */
  function dirSign() { return document.documentElement.getAttribute('dir') === 'ltr' ? -1 : 1; }
  var SPEED = 95;            /* px per second — clearly faster than the old 38s pass */
  var x = 0, half = 0, last = 0, dragging = false, lastX = 0, lastY = 0, moved = 0, axis = 0;
  var visible = true, started = false;

  function measure() {
    var w = track.scrollWidth || track.getBoundingClientRect().width;
    half = w / 2 || 0;
  }
  function wrap() {
    if (!half) return;
    while (x <= -half) x += half;
    while (x > 0) x -= half;
  }
  function apply() { track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)'; }

  function tick(t) {
    if (!last) last = t;
    var dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    if (visible && !dragging && !reduce) { x += dirSign() * SPEED * dt; wrap(); apply(); }
    requestAnimationFrame(tick);
  }

  measure();
  requestAnimationFrame(function (t) { started = true; tick(t); });

  window.addEventListener('resize', function () { measure(); wrap(); apply(); }, { passive: true });
  if (window.ResizeObserver) { try { new ResizeObserver(function () { measure(); wrap(); }).observe(track); } catch (e) {} }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { rootMargin: '120px' }).observe(mq);
  }

  /* --- drag / swipe. touch-action:pan-y keeps vertical page scroll native --- */
  mq.style.touchAction = 'pan-y';
  mq.style.cursor = 'grab';

  mq.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true; axis = 0; moved = 0;
    lastX = e.clientX; lastY = e.clientY;
    mq.style.cursor = 'grabbing';
    try { mq.setPointerCapture(e.pointerId); } catch (err) {}
  });

  mq.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    if (!axis) {
      if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;      /* wait for intent */
      axis = Math.abs(dx) > Math.abs(dy) ? 1 : 2;            /* 1 = sideways, 2 = vertical */
      if (axis === 2) { dragging = false; mq.style.cursor = 'grab'; return; }
    }
    if (axis !== 1) return;
    moved += Math.abs(dx);
    x += dx; wrap(); apply();
    if (e.cancelable) e.preventDefault();
  }, { passive: false });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    mq.style.cursor = 'grab';
  }
  mq.addEventListener('pointerup', endDrag);
  mq.addEventListener('pointercancel', endDrag);
  mq.addEventListener('pointerleave', function () { if (dragging) endDrag(); });

  /* a drag is not a click: swallow the click that follows any real movement.
     Listening on window in the capture phase catches it wherever it lands. */
  window.addEventListener('click', function (e) {
    if (moved > 2 && mq.contains(e.target)) {
      e.preventDefault(); e.stopPropagation(); moved = 0;
    }
  }, true);

  /* horizontal wheel / trackpad — vertical wheel is left to the page */
  mq.addEventListener('wheel', function (e) {
    var dx = e.deltaX, dy = e.deltaY;
    if (e.shiftKey && Math.abs(dx) < Math.abs(dy)) { dx = dy; dy = 0; }   /* shift+wheel = horizontal */
    if (Math.abs(dx) <= Math.abs(dy)) return;
    if (e.cancelable) e.preventDefault();
    x += dx; wrap(); apply();
  }, { passive: false });
})();

/* ================= album view (masonry) ================= */
(function () {
  var DATA = {};
  try { DATA = JSON.parse(document.getElementById('lb-data').textContent); } catch (e) {}
  var av = document.getElementById('album-view');
  if (!av) return;
  var grid = document.getElementById('albv-grid');
  var ttl = document.getElementById('albv-title');
  var cnt = document.getElementById('albv-count');
  var closeBtn = document.getElementById('albv-close');
  var cur = null, lastFocus = null;

  function lang() { return document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'ar'; }
  function num(n) {
    return lang() === 'ar' ? String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }) : String(n);
  }
  function words(n) {
    if (lang() === 'en') return n === 1 ? '1 photo' : n + ' photos';
    if (n === 1) return 'صورة واحدة';
    if (n === 2) return 'صورتين';
    return num(n) + ' صورة';
  }
  function nameOf(g) {
    var items = DATA[g] || [];
    if (!items.length) return '';
    var card = document.querySelector('.al[data-album="' + g + '"] .al__name');
    return card ? card.textContent.trim() : items[0].alt;
  }
  function paintCounts() {
    [].forEach.call(document.querySelectorAll('.al__n'), function (el) {
      var n = parseInt(el.getAttribute('data-n'), 10) || 0;
      el.textContent = words(n);
    });
    if (cur) {
      var items = DATA[cur] || [];
      ttl.textContent = nameOf(cur);
      cnt.textContent = (lang() === 'en' ? items.length + ' PHOTOS' : num(items.length) + ' صورة');
    }
  }

  function build(g) {
    var items = DATA[g] || [];
    var frag = document.createDocumentFragment();
    items.forEach(function (it, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-idx', i);
      b.setAttribute('aria-label', (it.alt || '') + ' ' + (i + 1));
      var img = document.createElement('img');
      img.src = it.thumb;
      img.alt = it.alt || '';
      img.loading = i < 6 ? 'eager' : 'lazy';
      img.decoding = 'async';
      b.appendChild(img);
      frag.appendChild(b);
    });
    grid.innerHTML = '';
    grid.appendChild(frag);
  }

  function open(g) {
    if (!DATA[g] || !DATA[g].length) return;
    cur = g; lastFocus = document.activeElement;
    build(g);
    paintCounts();
    av.classList.add('is-open');
    document.body.classList.add('is-albv');
    document.body.style.paddingInlineEnd = (window.innerWidth - document.documentElement.clientWidth) + 'px';
    av.querySelector('.albv__scroll').scrollTop = 0;
    requestAnimationFrame(function () { av.classList.add('is-shown'); });
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }
  function close() {
    if (!av.classList.contains('is-open')) return;
    av.classList.remove('is-shown');
    document.body.classList.remove('is-albv');
    document.body.style.paddingInlineEnd = '';
    setTimeout(function () { av.classList.remove('is-open'); grid.innerHTML = ''; }, 340);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    cur = null;
  }

  document.addEventListener('click', function (e) {
    var card = e.target.closest ? e.target.closest('.al') : null;
    if (card) { open(card.getAttribute('data-album')); return; }
    if (e.target.closest && e.target.closest('#albv-close')) { close(); return; }
    var ph = e.target.closest ? e.target.closest('.albv__grid button') : null;
    if (ph && window.__lb) {
      window.__lb.open(cur, parseInt(ph.getAttribute('data-idx'), 10) || 0);
      return;
    }
    if (e.target === av) close();
  });

  document.addEventListener('keydown', function (e) {
    if (!av.classList.contains('is-open')) return;
    if (window.__lb && window.__lb.isOpen()) return;   /* lightbox keys win */
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      var items = DATA[cur] || [];
      if (!items.length || !window.__lb) return;
      var start = e.key === 'ArrowLeft' ? items.length - 1 : 0;
      window.__lb.open(cur, start);
    }
  });

  document.addEventListener('instinct:lang', paintCounts);
  paintCounts();
})();

/* ================= language for photos + film runtimes ================= */
(function () {
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function lang() { return document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'ar'; }
  function digits(s, toArabic) {
    return String(s).replace(/[0-9٠-٩]/g, function (d) {
      var i = '٠١٢٣٤٥٦٧٨٩'.indexOf(d);
      if (i < 0) i = '0123456789'.indexOf(d);
      return toArabic ? AR.charAt(i) : String(i);
    });
  }
  function paint() {
    var en = lang() === 'en';
    [].forEach.call(document.querySelectorAll('img[data-alt-en]'), function (im) {
      if (!im.getAttribute('data-alt-ar')) im.setAttribute('data-alt-ar', im.getAttribute('alt') || '');
      im.setAttribute('alt', en ? im.getAttribute('data-alt-en') : im.getAttribute('data-alt-ar'));
    });
    [].forEach.call(document.querySelectorAll('.film__time[data-time]'), function (el) {
      el.textContent = digits(el.getAttribute('data-time'), !en);
    });
    [].forEach.call(document.querySelectorAll('[data-num]'), function (el) {
      el.textContent = digits(el.getAttribute('data-num'), !en);
    });
  }
  document.addEventListener('instinct:lang', paint);
  paint();
})();

/* ================= content that waits for Osama =====================
   FAQ answers, testimonials and booked dates all live in one file:
   assets/data/site-content.json. Anything with published:false is not
   rendered, and its whole section stays hidden — nothing invented ever
   reaches the page. WhatsApp links take their prefilled message from the
   same file, so the message follows the active language.
   ==================================================================== */
(function () {
  var WA = 'https://wa.me/201090039004';
  var CFG = null;
  function lang() { return document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'ar'; }

  function paintWA() {
    var msg = (CFG && CFG.whatsapp && CFG.whatsapp[lang()]) || '';
    [].forEach.call(document.querySelectorAll('a[data-wa]'), function (a) {
      a.setAttribute('href', WA + (msg ? '?text=' + encodeURIComponent(msg) : ''));
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    });
  }

  function fmtDate(iso) {
    try {
      var d = new Date(iso + 'T12:00:00');
      if (isNaN(d)) return iso;
      return new Intl.DateTimeFormat(lang() === 'ar' ? 'ar-EG' : 'en-GB',
        { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch (e) { return iso; }
  }

  function render() {
    var L = lang();

    var fsec = document.getElementById('faq'), flist = document.getElementById('faq-list');
    if (fsec && flist) {
      var items = ((CFG.faq && CFG.faq.items) || []).filter(function (it) {
        return it.published && it.a && it.a[L];
      });
      flist.textContent = '';
      items.forEach(function (it) {
        var d = document.createElement('details');
        d.className = 'faq__item';
        var s = document.createElement('summary');
        s.textContent = (it.q && it.q[L]) || '';
        var a = document.createElement('div');
        a.className = 'faq__a';
        a.textContent = it.a[L];
        d.appendChild(s); d.appendChild(a); flist.appendChild(d);
      });
      fsec.hidden = !(CFG.faq && CFG.faq.published && items.length);
    }

    var vsec = document.getElementById('voices'), vgrid = document.getElementById('voices-grid');
    if (vsec && vgrid) {
      var tcfg = CFG.testimonials || {};
      var DICT = {};
      try { DICT = JSON.parse(document.getElementById('i18n').textContent); } catch (e) {}
      var dict = (DICT[L] || {});
      var vs = (tcfg.published ? (tcfg.items || []) : []).filter(function (t) {
        return t && (t.img || (t.quote && t.quote[L]));
      });
      vgrid.textContent = '';
      vs.forEach(function (t) {
        var f = document.createElement('figure');
        f.className = 'voice' + (t.img ? ' voice--shot' : '');
        if (t.img) {
          var im = document.createElement('img');
          im.src = t.img;
          im.alt = (t.alt && t.alt[L]) || t.name || '';
          im.loading = 'lazy';
          im.decoding = 'async';
          f.appendChild(im);
        }
        if (t.quote && t.quote[L]) {
          var q = document.createElement('blockquote');
          q.textContent = '«' + t.quote[L] + '»';
          f.appendChild(q);
        }
        var c = document.createElement('figcaption');
        var when = t.date ? fmtDate(t.date) : '';
        var where = (t.context && t.context[L]) || '';
        c.textContent = (t.name || '') + (when || where ? ' — ' + [where, when].filter(Boolean).join(' · ') : '');
        f.appendChild(c);
        vgrid.appendChild(f);
      });
      if (!vs.length) {
        /* nothing real yet: three cards that show the shape, and read as a design
           choice rather than a missing image. They are replaced the moment a real
           screenshot lands in assets/reviews/. */
        for (var k = 0; k < 3; k++) {
          var ph = document.createElement('figure');
          ph.className = 'voice voice--shot is-empty';
          ph.setAttribute('aria-hidden', 'true');
          var frame = document.createElement('div');
          frame.className = 'voice__ph';
          frame.innerHTML = '<span class="voice__phh"></span>' +
                            '<span class="voice__phc">' +
                              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                                '<path d="M4 5.4h16v10.2H9.6L4 19.4z"/><path d="M8.4 9.6h7.2M8.4 12.6h4.6"/></svg>' +
                              '<span class="voice__phl">' + (dict['voi.ph'] || 'WhatsApp screenshot') + '</span>' +
                            '</span>' +
                            '<span class="voice__bub voice__bub--in"></span>' +
                            '<span class="voice__bub voice__bub--out"></span>' +
                            '<span class="voice__bub voice__bub--in voice__bub--short"></span>';
          var cap = document.createElement('figcaption');
          cap.className = 'voice__cap';
          cap.innerHTML = '<span class="voice__name">' + (dict['voi.name'] || '') + '</span>' +
                          '<span class="voice__date">' + (dict['voi.date'] || '') + '</span>';
          ph.appendChild(frame); ph.appendChild(cap);
          vgrid.appendChild(ph);
        }
      }
      vsec.hidden = false;
      var vnote = document.getElementById('voices-note');
      if (vnote) vnote.hidden = vs.length > 0;
    }

    var bsec = document.getElementById('busy'), blist = document.getElementById('busy-list');
    if (bsec && blist) {
      var bs = ((CFG.busy_dates && CFG.busy_dates.items) || []).filter(function (b) { return b && b.date; });
      blist.textContent = '';
      bs.forEach(function (b) {
        var li = document.createElement('li');
        li.textContent = fmtDate(b.date) + (b.note && b.note[L] ? ' · ' + b.note[L] : '');
        blist.appendChild(li);
      });
      bsec.hidden = !(CFG.busy_dates && CFG.busy_dates.published && bs.length);
    }
  }

  function apply() { if (!CFG) return; paintWA(); render(); }

  if (window.fetch) {
    fetch('assets/data/site-content.json', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) { CFG = d; apply(); })
      .catch(function () { /* sections stay hidden; whatsapp links keep their plain href */ });
  }
  document.addEventListener('instinct:lang', apply);
})();

/* ================= booking form -> WhatsApp =================
   The visitor writes the booking here and the message that opens in
   WhatsApp carries exactly what they typed. Arabic-Indic digits are turned
   into Latin digits for the number, and the date arrives as a written date.
   Nothing is sent anywhere else: the site stays static. */
(function () {
  var form = document.getElementById('bkform');
  var bio = document.getElementById('about-bio');
  if (!form && !bio) return;

  var WA = 'https://wa.me/201090039004';
  var err = document.getElementById('bf-err');
  var CFG = null;

  function lang() { return document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'ar'; }
  function selText(sel) {
    var el = form && form.querySelector(sel);
    if (!el || !el.value) return '';
    var o = el.options[el.selectedIndex];
    return o ? o.textContent.trim() : '';
  }
  function lat(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); });
  }
  function clean(s) { return lat(s).replace(/\s+/g, ' ').trim(); }
  function phone(s) { return lat(s).replace(/[^\d+]/g, ''); }
  function longDate(v) {
    var d = new Date(v + 'T12:00:00');
    if (isNaN(d.getTime())) return lat(v);
    var wd = '';
    try { wd = new Intl.DateTimeFormat(lang() === 'en' ? 'en-GB' : 'ar-EG', { weekday: 'long' }).format(d); } catch (e) {}
    var dd = ('0' + d.getDate()).slice(-2), mm = ('0' + (d.getMonth() + 1)).slice(-2);
    return (wd ? wd + ' ' : '') + dd + '/' + mm + '/' + d.getFullYear();
  }

  var F = {
    ar: { name: 'اكتب اسمك', phone: 'اكتب رقم موبايل صح', date: 'اختار تاريخ الفرح', venue: 'اكتب المكان أو القاعة',
          head: 'السلام عليكم، شفت البورتفوليو وعايز أحجز فرحي معاك.',
          nameL: 'الاسم', phoneL: 'الموبايل', dateL: 'التاريخ', venueL: 'المكان', typeL: 'نوع التصوير', packL: 'الباقة' },
    en: { name: 'Add your name', phone: 'Add a valid mobile number', date: 'Pick the wedding date', venue: 'Add the venue or hall',
          head: 'Hi, I saw your portfolio and I would like to book you for my wedding.',
          nameL: 'Name', phoneL: 'Mobile', dateL: 'Date', venueL: 'Venue', typeL: 'Shooting type', packL: 'Package' }
  };

  function paintBio() {
    if (!bio) return;
    var a = (CFG && CFG.about) || {};
    var t = a.body && a.body[lang()];
    if (a.published && t) { bio.textContent = t; bio.hidden = false; } else { bio.hidden = true; }
  }

  if (form) {
    var dateEl = form.querySelector('#bf-date');
    if (dateEl) { try { dateEl.min = new Date().toISOString().slice(0, 10); } catch (e) {} }

    /* on a phone the keyboard shrinks the page: keep the field the visitor is
       typing in the middle of what is left, clear of the fixed header */
    [].forEach.call(form.querySelectorAll('input,select'), function (el) {
      el.addEventListener('focus', function () {
        setTimeout(function () {
          try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
        }, 280);
      });
    });

    function mark(el, bad) {
      var f = el && el.closest ? el.closest('.fld') : null;
      if (f) f.classList.toggle('is-bad', !!bad);
      if (el) el.setAttribute('aria-invalid', bad ? 'true' : 'false');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var T = F[lang()];
      var nameEl = form.querySelector('#bf-name'), phEl = form.querySelector('#bf-phone'),
          dtEl = form.querySelector('#bf-date'), vnEl = form.querySelector('#bf-venue');
      var name = clean(nameEl.value), ph = phone(phEl.value), dt = dtEl.value, vn = clean(vnEl.value);

      mark(nameEl, false); mark(phEl, false); mark(dtEl, false); mark(vnEl, false);
      var bad = null;
      if (name.length < 2) { bad = [nameEl, T.name]; }
      else if (ph.replace(/\D/g, '').length < 10) { bad = [phEl, T.phone]; }
      else if (!dt) { bad = [dtEl, T.date]; }
      else if (vn.length < 2) { bad = [vnEl, T.venue]; }

      if (bad) {
        mark(bad[0], true);
        if (err) { err.textContent = bad[1]; err.hidden = false; }
        try { bad[0].focus(); } catch (e2) {}
        return;
      }
      if (err) { err.hidden = true; err.textContent = ''; }

      var head = (CFG && CFG.booking_message && CFG.booking_message[lang()]) || T.head;
      var lines = [head,
        T.nameL + ': ' + name,
        T.phoneL + ': ' + ph,
        T.dateL + ': ' + longDate(dt),
        T.venueL + ': ' + vn];
      var ty = selText('#bf-type'), pk = selText('#bf-pack');
      if (ty) lines.push(T.typeL + ': ' + ty);
      if (pk) lines.push(T.packL + ': ' + pk);

      var text = lines.join('\n');
      var url = WA + '?text=' + encodeURIComponent(text);
      form.setAttribute('data-last-message', text);
      form.setAttribute('data-last-url', url);
      /* an anchor click opens the WhatsApp app on a phone without taking the
         page away from the visitor (window.open with noopener returns null
         even when it worked, which would have sent this tab to WhatsApp) */
      var a = document.createElement('a');
      a.href = url; a.target = '_blank'; a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 1200);
    });
  }

  fetch('assets/data/site-content.json', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) { CFG = d; paintBio(); })
    .catch(function () { paintBio(); });
  document.addEventListener('instinct:lang', paintBio);
})();
