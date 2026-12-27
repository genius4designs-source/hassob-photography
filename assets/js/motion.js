/* H. Hassob — motion layer: Lenis smooth scroll + GSAP ScrollTrigger + SplitType
   Honours prefers-reduced-motion and ?still=1 (used for static renders). */
(function () {
  var qs = location.search;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || qs.indexOf('still') > -1 || qs.indexOf('nomotion') > -1) return;
  if (!window.gsap || !window.ScrollTrigger) return;

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  /* tell app.js to hand reveals over to us */
  window.__motion = true;
  document.documentElement.classList.add('motion');

  /* [data-reveal] is opacity:0 until .in lands (app.js owns that class when it
     runs the reveals itself). With motion on, app.js steps aside, so the class
     was never added and every reveal block stayed invisible for good — the page
     went black below the hero. Mark them visible up front and let GSAP animate
     the entrance from its own inline styles. */
  function markRevealed() {
    var els = document.querySelectorAll('[data-reveal]:not(.in)');
    for (var n = 0; n < els.length; n++) els[n].classList.add('in');
  }
  markRevealed();

  var small = window.matchMedia('(max-width: 880px)').matches;
  var slow = parseFloat((qs.match(/slow=([\d.]+)/) || [])[1] || 0);
  if (slow) gsap.globalTimeline.timeScale(1 / slow);
  var EASE = 'power3.out';

  function init() {
    markRevealed();
    /* ---------------- scrolling ----------------
       No scroll hijacking. Lenis (smoothWheel) swallowed the wheel: the page
       moved ~2px per flick while the hero slider took the rest, and every
       ScrollTrigger below the fold stayed unfired, so the page looked black
       after the hero. Native scrolling + ScrollTrigger on window is enough,
       and it removes the main source of scroll jank. */
    ScrollTrigger.defaults({ markers: false });

    /* in-page anchors glide with the platform's own smooth scroll */
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var id = (a.getAttribute('href') || '').slice(1);
      if (!id) return;
      var el = document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      var top = el.getBoundingClientRect().top + window.pageYOffset - 64;
      window.scrollTo({ top: top, behavior: 'smooth' });
    }, false);

    /* ---------------- hero intro ---------------- */
    var hero = document.querySelector('.hero');
    if (hero) {
      var tl = gsap.timeline({ defaults: { ease: EASE } });
      tl.from('.hero .eyebrow', { y: 16, opacity: 0, duration: .8 })
        .from('.hero h1 span', { yPercent: 60, opacity: 0, duration: 1.1, stagger: .09 }, '-=.45')
        .from('.hero__sub', { y: 14, opacity: 0, duration: .9 }, '-=.7')
        .from('.hero__actions > *', { y: 14, opacity: 0, duration: .8, stagger: .09 }, '-=.65')
        .from('.hero__figure img', { y: 48, opacity: 0, duration: 1.4 }, '-=1.15')
        .from('.hero__figshadow', { opacity: 0, duration: 1 }, '-=1.1')
        .from('.hero__scroll', { opacity: 0, duration: .8 }, '-=.9');

      /* slow parallax drift while the hero leaves */
      gsap.to('.hero__stage', {
        y: small ? 14 : 34, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
      });
      gsap.to('.hero__figure', {
        yPercent: small ? -4 : -8, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
      });
      gsap.to('.hero__text', {
        y: small ? -18 : -40, opacity: .0, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 30%', scrub: true }
      });
      /* the hero keeps its picture while the page scrolls: no opacity tween on
         the cards (inline opacity from a scrub outranks .is-active and blanked
         every slide after the first) and none on the stage either — fading it
         turned the whole first screen black as soon as you scrolled. */
      gsap.to('.hero__bar', {
        opacity: 0, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'center top', scrub: true }
      });
    }

    /* marquee: owned by app.js now (one rAF loop, so a drag can take over
       without snapping back to a keyframe). Nothing here may touch its x. */

    /* ---------------- section entrances: label → heading → content ---------------- */
    var guards = [];
    var splits = [];

    function visibleInViewport(el) {
      var r = el.getBoundingClientRect();
      return r.top < window.innerHeight - 20 && r.bottom > 20;
    }

    function splitHead(h2) {
      if (!h2 || !window.SplitType) return null;
      try { var st = new window.SplitType(h2, { types: 'words' }); splits.push(st); return st.words; } catch (e) { return null; }
    }

    var secs = gsap.utils.toArray('main > section').filter(function (s) { return !s.classList.contains('hero'); });

    secs.forEach(function (sec) {
      var num = sec.querySelector('.sec-head__num');
      var label = sec.querySelector('.sec-head__label');
      var h2 = sec.querySelector('.sec-head h2');
      var sub = sec.querySelector('.sec-head__sub, .sec-note, .statement__lead');
      if (sub && sub.hasAttribute('data-reveal')) sub = null;
      var words = splitHead(h2);

      var tl = gsap.timeline({ paused: true, defaults: { ease: EASE } });
      if (num) tl.from(num, { y: 10, opacity: 0, duration: .5 }, 0);
      if (label) tl.from(label, { y: 12, opacity: 0, duration: .55 }, .07);
      if (words && words.length) {
        tl.from(words, { yPercent: 55, opacity: 0, duration: small ? .55 : .8, stagger: small ? .02 : .04 }, .14);
      }
      if (sub) tl.from(sub, { y: 14, opacity: 0, duration: .65 }, '-=.28');

      /* [data-reveal] blocks are not animated from GSAP any more: a `from()`
         tween inside a paused timeline writes inline opacity:0 at creation, and
         if the section's trigger never fires the block stays invisible for good
         (that is what left whole sections black). They fade in from the .in
         class the CSS already defines; the trigger below only times that. */

      ScrollTrigger.create({
        trigger: sec, start: 'top 84%', once: true,
        onEnter: function () { tl.play(); }
      });
      guards.push(tl);
    });

    /* gallery cards: soft stagger as they come in (tall grids need per-row firing) */
    ScrollTrigger.batch('.tile', {
      start: 'top 94%', once: true,
      onEnter: function (b) {
        gsap.from(b, { opacity: 0, y: small ? 16 : 26, duration: small ? .6 : .85, ease: EASE, stagger: .06, overwrite: true, immediateRender: false });
      }
    });
    ScrollTrigger.batch('.film, .pack, .principle, .step, .stat, .hall, .plate', {
      start: 'top 94%', once: true,
      onEnter: function (b) {
        gsap.from(b, { opacity: 0, y: small ? 14 : 22, duration: small ? .6 : .85, ease: EASE, stagger: .05, overwrite: true, immediateRender: false });
      }
    });

    /* ---------------- scrub: images drift inside their cards ---------------- */
    if (!small) {
      gsap.utils.toArray('.tile img').forEach(function (img) {
        var host = img.closest('.tile') || img.parentNode;
        gsap.fromTo(img, { yPercent: -5 }, {
          yPercent: 5, ease: 'none',
          scrollTrigger: { trigger: host, start: 'top bottom', end: 'bottom top', scrub: true }
        });
      });
      gsap.utils.toArray('.plate img').forEach(function (img) {
        gsap.fromTo(img, { scale: 1.06, yPercent: -3 }, {
          scale: 1.12, yPercent: 3, ease: 'none',
          scrollTrigger: { trigger: img.closest('.plate') || img, start: 'top bottom', end: 'bottom top', scrub: true }
        });
      });
    }

    /* ---------------- scrub: section heads drift up as they pass ---------------- */
    if (!small) {
      secs.forEach(function (sec) {
        var head = sec.querySelector('.sec-head');
        if (!head) return;
        gsap.fromTo(head, { y: 14 }, {
          y: -14, ease: 'none',
          scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 25%', scrub: true }
        });
      });
    }

    /* ---------------- counters ---------------- */
    gsap.utils.toArray('.stat b').forEach(function (b) {
      var target = parseInt((b.textContent || '').replace(/[^\d]/g, ''), 10);
      if (!target || isNaN(target)) return;
      var o = { v: 0 };
      var started = false;
      b.textContent = '0';
      ScrollTrigger.create({
        trigger: b, start: 'top 92%', once: true,
        onEnter: function () {
          if (started) return;
          started = true;
          gsap.to(o, {
            v: target, duration: small ? 1 : 1.7, ease: 'power2.out',
            onUpdate: function () { b.textContent = Math.round(o.v); },
            onComplete: function () { b.textContent = target; }
          });
        }
      });
    });

    /* ---------------- gold thread: drawn with scroll between sections ---------------- */
    var thread = document.querySelector('.thread i');
    if (thread) {
      gsap.to(thread, {
        '--p': 1, ease: 'none',
        scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: .35 }
      });
    }

    /* ---------------- safety net ---------------- */
    function safety() {
      gsap.utils.toArray('[data-reveal],.tile,.film,.pack,.principle,.step,.stat,.hall,.plate,.sec-head__num,.sec-head__label,.sec-head h2,.sec-note,.statement__lead').forEach(function (el) {
        if (parseFloat(getComputedStyle(el).opacity) > .05) return;
        var r = el.getBoundingClientRect();
        if (r.top > window.innerHeight * .55 || r.bottom < 0) return;
        gsap.set(el, { clearProps: 'opacity,transform' });
      });
    }
    var sT = null;
    function safetySoon() { clearTimeout(sT); sT = setTimeout(safety, 800); }
    window.addEventListener('load', function () { setTimeout(safety, 1000); });
    document.addEventListener('scroll', safetySoon, { passive: true });

    window.__reSplit = function () { setTimeout(function () { ScrollTrigger.refresh(); }, 120); };

    /* ---------------- interlude image drift ---------------- */
    var inter = document.querySelector('.interlude');
    if (inter && inter.querySelector('img') && !small) {
      gsap.fromTo(inter.querySelector('img'), { yPercent: -4 }, {
        yPercent: 4, ease: 'none',
        scrollTrigger: { trigger: inter, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }

    /* (the marquee used to drift on scroll too — that would fight the drag in
       app.js, so it is gone; the strip keeps its own speed and its own position) */

    /* refresh once fonts and images settle */
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    setTimeout(function () { ScrollTrigger.refresh(); }, 1200);
    setTimeout(function () { ScrollTrigger.refresh(); }, 2600);
  }

  if (document.readyState === 'complete') setTimeout(init, 0);
  else setTimeout(init, 0);
})();

/* ================= section blur-out + camera aperture into #work ================= */
(function () {
  var qs = location.search;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var work = document.getElementById('work');
  var small = window.matchMedia('(max-width: 880px)').matches;

  function maxR() { return Math.hypot(window.innerWidth, window.innerHeight) * 1.15; }

  function makeIris() {
    if (!work || work.querySelector('.iris')) return work && work.querySelector('.iris');
    var d = document.createElement('div');
    d.className = 'iris';
    d.innerHTML = '<span class="iris__ring"></span>';
    work.appendChild(d);
    return d;
  }

  /* dev/static frames: ?iris=0..1 and ?blur=0..1&blursec=<id> */
  var ip = (qs.match(/iris=([\d.]+)/) || [])[1];
  var bp = (qs.match(/blur=([\d.]+)/) || [])[1];
  if (ip !== undefined) {
    var el = makeIris();
    if (el) el.style.setProperty('--r', (parseFloat(ip) * maxR()) + 'px');
  }
  if (bp !== undefined) {
    var bs = document.getElementById((qs.match(/blursec=([a-z-]+)/) || [])[1] || 'packages');
    if (bs) {
      var p = parseFloat(bp);
      bs.style.filter = 'blur(' + (p * 11).toFixed(2) + 'px)';
      bs.style.opacity = String(1 - p * 0.55);
      bs.style.transform = 'scale(' + (1 - p * 0.012).toFixed(4) + ')';
    }
  }
  if (ip !== undefined || bp !== undefined) return;
  if (reduce || qs.indexOf('still') > -1 || qs.indexOf('nomotion') > -1) return;
  if (!window.gsap || !window.ScrollTrigger) return;

  var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;

  function init() {
    /* 1. each section blurs away as it leaves, next one rises clean behind it */
    var secs = document.querySelectorAll('.sec');
    Array.prototype.forEach.call(secs, function (s) {
      /* opacity only: blurring a whole section on scroll was the main source of
         jank, and it dimmed content for no real gain */
      gsap.fromTo(s, { opacity: 1 }, {
        opacity: small ? 0.62 : 0.55, ease: 'none',
        scrollTrigger: { trigger: s, start: 'bottom 92%', end: 'bottom 18%', scrub: small ? 0.6 : 1 }
      });
    });

    /* 2. camera aperture into #work: slow, scroll-linked, replays on every pass.
          - opens with the scroll as the section rises from the bottom
          - never closes while the section is on screen (no black band on scroll-up)
          - resets only once the section is fully below the fold again */
    var iris = makeIris();
    if (iris) {
      var R = maxR();
      var latched = 0, shown = false, ticking = false;
      /* no eager 0px: the CSS default (4000px) keeps the section visible until
         paintIris() has measured where the section actually is */
      function easeAperture(p) { return p * p * (3 - 2 * p); }   /* slow in, slow out */
      function paintIris() {
        ticking = false;
        var vh = window.innerHeight || document.documentElement.clientHeight;
        var t = work.getBoundingClientRect().top;
        if (t >= vh) {
          /* section is entirely below the fold: rewind for the next pass */
          latched = 0;
          iris.style.setProperty('--r', '0px');
          if (shown) { iris.style.visibility = 'hidden'; shown = false; }
          return;
        }
        if (!shown) { iris.style.visibility = 'visible'; shown = true; }
        /* the opening spans ~1.9 screens of scrolling: slow enough to watch it move */
        var span = vh * 1.9;
        var p = (vh - t) / Math.max(1, span);
        if (p < 0) p = 0; else if (p > 1) p = 1;
        if (p > latched) latched = p;
        iris.style.setProperty('--r', (easeAperture(latched) * R).toFixed(1) + 'px');
      }
      function onIrisScroll() { if (!ticking) { ticking = true; requestAnimationFrame(paintIris); } }
      window.addEventListener('scroll', onIrisScroll, { passive: true });
      window.addEventListener('resize', function () { R = maxR(); onIrisScroll(); });
      paintIris();
    }
  }

  if (document.readyState === 'complete') setTimeout(init, 60);
  else window.addEventListener('load', function () { setTimeout(init, 60); });
})();
