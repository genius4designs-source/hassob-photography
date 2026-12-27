/* H. Hassob — motion layer: Lenis smooth scroll + GSAP ScrollTrigger + SplitType
   Honours prefers-reduced-motion and ?still=1 (used for static renders). */
(function () {
  var qs = location.search;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* A phone with "remove animations" switched on used to return from this file
     on the first line, so every section arrived still and the whole site read
     as broken. Reduced motion now only shortens the travel - the page still
     moves - and ?still=1 / ?nomotion=1 stay the real off switches for static
     renders. */
  var soft = reduce ? 0.5 : 1;
  function d(v) { return v * soft; }

  /* ?debug=1: one fixed line that says why the page is moving or not - the
     media query the phone reports, whether GSAP and ScrollTrigger arrived, how
     many scroll triggers are live, where the page is, and the transform on the
     first film picture. It sits above the nav, so nothing important hides
     behind it. */
  if (qs.indexOf('debug') > -1) {
    (function () {
      var st = document.createElement('style');
      st.textContent = '#dbgbar{position:fixed;top:0;left:0;right:0;z-index:99999;display:block;padding:3px 8px;' +
        'font:11px/1.45 ui-monospace,Menlo,monospace;background:#000;color:#7CFFB2;direction:ltr;text-align:left;' +
        'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}' +
        'html.dbg-on .nav{top:22px}html.dbg-on body{padding-top:22px}';
      document.head.appendChild(st);
      var el = document.createElement('div');
      el.id = 'dbgbar';
      function upd() {
        var img = document.querySelector('.film img');
        var tr = img ? getComputedStyle(img).transform : 'no .film img';
        var stc = window.ScrollTrigger && window.ScrollTrigger.getAll ? window.ScrollTrigger.getAll().length : 'none';
        el.textContent = 'reduce=' + reduce + ' · gsap=' + (window.gsap ? 'ok' : 'missing') +
          ' · ST=' + stc + ' · y=' + Math.round(window.scrollY) +
          ' · film=' + (tr === 'none' ? 'none' : tr.slice(0, 40));
      }
      function mount() {
        document.documentElement.classList.add('dbg-on');
        document.body.appendChild(el);
        upd();
        window.addEventListener('scroll', function () { requestAnimationFrame(upd); }, { passive: true });
        setInterval(upd, 400);
      }
      if (document.body) mount();
      else document.addEventListener('DOMContentLoaded', mount);
    })();
  }
  if (qs.indexOf('still') > -1 || qs.indexOf('nomotion') > -1) return;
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
      /* the copy drifts, it never fades: a scrubbed opacity tween left the whole
         first screen black as soon as ScrollTrigger's start position went stale
         on a phone (address bar collapsing, a restored scroll position), and the
         text stayed invisible even back at the top. Content stays visible. */
      gsap.to('.hero__text', {
        y: small ? -18 : -40, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 30%', scrub: true }
      });
      /* the hero keeps its picture while the page scrolls: no opacity tween on
         the cards (inline opacity from a scrub outranks .is-active and blanked
         every slide after the first) and none on the stage either — fading it
         turned the whole first screen black as soon as you scrolled. */
      /* same reason: the slide counter keeps its opacity and simply scrolls away */
      gsap.to('.hero__bar', {
        y: small ? -8 : -14, ease: 'none',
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
      if (sec.id === 'about') return;   /* has its own replaying entrance below */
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
    /* .pack and .hall are NOT in this batch: staggerIn() below already owns them,
       and two entrances on one element left the VIP card frozen at ~0.28 opacity. */
    ScrollTrigger.batch('.principle, .step, .stat, .plate', {
      start: 'top 94%', once: true,
      onEnter: function (b) {
        b = b.filter(function (el) { return !el.closest('#about'); });
        if (!b.length) return;
        gsap.from(b, { opacity: 0, y: small ? 14 : 22, duration: small ? .6 : .85, ease: EASE, stagger: .05, overwrite: true, immediateRender: false });
      }
    });

    /* ---------------- counters: the numbers roll up as they come in ---------------- */
    gsap.utils.toArray('.stat b').forEach(function (b) {
      if (b.closest('#about')) return;   /* the about block runs its own, so it can replay */
      var target = parseInt((b.textContent || '').replace(/[^\d]/g, ''), 10);
      if (!target || isNaN(target)) return;
      var o = { v: 0 }, started = false;
      b.textContent = '0';
      ScrollTrigger.create({
        trigger: b, start: 'top 92%', once: true,
        onEnter: function () {
          if (started) return;
          started = true;
          gsap.to(o, { v: target, duration: small ? 1 : 1.7, ease: 'power2.out',
            onUpdate: function () { b.textContent = Math.round(o.v); },
            onComplete: function () { b.textContent = target; } });
        }
      });
    });

    /* ---------------- films open like the work section ----------------
       The cards do what the album tiles do: they come up out of the page, open
       from a squeeze, and the picture inside keeps drifting, so the films
       section reads exactly like the work section as it arrives. Replays in
       both directions. */
    var filmsGrid = document.querySelector('.films-grid');
    if (filmsGrid) {
      var films = gsap.utils.toArray('.films-grid .film');
      var ftl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
      ftl.from(films, {
        y: d(small ? 64 : 92), scale: 1 - d(small ? .1 : .12), opacity: 0,
        duration: small ? .7 : .9, stagger: small ? .07 : .09, immediateRender: false
      }, 0);
      ScrollTrigger.create({
        trigger: filmsGrid, start: 'top 88%', end: 'bottom 12%',
        onEnter: function () { ftl.restart(); },
        onEnterBack: function () { ftl.restart(); }
      });
      guards.push(ftl);
    }

    /* ---------------- camera move on the pictures, in every section ----------------
       Each frame drifts and zooms a little as its section crosses the screen, the
       same way the story card does: it moves down the page and back up again,
       because it is tied to scroll position rather than played once. */
    ['.al img', '.storyband__media img', '.about__grid img', '.hall img', '.interlude img'].forEach(function (sel) {
      if (reduce) return;
      gsap.utils.toArray(sel).forEach(function (img) {
        var host = img.closest('.al, .film, .storyband__media, .plate, .hall, .interlude') || img.parentNode;
        gsap.fromTo(img, { scale: 1.03, yPercent: -1.6 }, {
          scale: 1.11, yPercent: 1.6, ease: 'none',
          scrollTrigger: { trigger: host, start: 'top bottom', end: 'bottom top', scrub: .6 }
        });
      });
    });

    /* ---------------- the five sections without the aperture -------------
       Hero, the big picture band, packages, the testimonials and the booking
       block open straight now, so each one carries its own quieter move: a
       camera drift on the big picture, cards landing one behind the other,
       the steps and the form rising once, and a soft entrance in the hero.
       All of it is tied to scroll and all of it is felt at 390. */
    function staggerIn(sel, opts) {
      var els = gsap.utils.toArray(sel);
      if (!els.length) return null;
      var tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } });
      tl.from(els, {
        y: opts.y || 34, opacity: 0, duration: opts.dur || .62,
        stagger: opts.stagger || .08, immediateRender: false
      }, 0);
      /* hard settle: whatever happens to the tween (an overwrite, a refresh, a
         pause), the block is back on its CSS value ~1.6s after the entrance
         starts. This is what stops a card freezing at opacity .28 for good. */
      function settle() { gsap.set(els, { clearProps: 'opacity,transform' }); }
      tl.eventCallback('onComplete', settle);
      var settleT = null;
      var host = opts.host ? document.querySelector(opts.host) : els[0];
      ScrollTrigger.create({
        trigger: host, start: opts.start || 'top 86%', end: 'bottom 20%',
        onEnter: function () { tl.restart(); clearTimeout(settleT); settleT = setTimeout(settle, 1600); },
        onEnterBack: function () { tl.restart(); clearTimeout(settleT); settleT = setTimeout(settle, 1600); }
      });
      guards.push(tl);
      return tl;
    }
    staggerIn('#packages .pack', { host: '#packages .packs', y: d(38), stagger: d(.09), dur: .6 });
    staggerIn('#voices .voice', { host: '#voices', y: d(28), stagger: d(.08), dur: .55, start: 'top 88%' });
    staggerIn('#booking .steps, #booking .booking__cta', { host: '#booking', y: d(34), stagger: d(.12), dur: .66, start: 'top 84%' });
    staggerIn('#packages .hall, #packages .pack__note', { host: '#packages', y: d(22), stagger: d(.06), dur: .5, start: 'top 84%' });

    /* every number in the packages section counts up the way the stat numbers
       do, and always lands on the real price: the tween writes the digits only
       while it runs, and the real text is put back the moment it finishes, is
       interrupted, or the card leaves the screen. */
    gsap.utils.toArray('#packages [data-price]').forEach(function (el) {
      var finalText = (el.textContent || '').trim();
      var value = parseInt(finalText.replace(/[^0-9]/g, ''), 10);
      if (!value) return;
      var grouped = finalText.indexOf(',') > -1;
      function fmt(n) {
        var s = String(Math.round(n));
        return grouped ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : s;
      }
      var o = { v: 0 };
      var tw = gsap.to(o, {
        v: value, duration: 1.15, ease: 'power2.out', paused: true,
        onUpdate: function () { el.textContent = fmt(o.v); },
        onComplete: function () { el.textContent = finalText; },
        onInterrupt: function () { el.textContent = finalText; }
      });
      function reset() { tw.pause(); o.v = value; el.textContent = finalText; }
      ScrollTrigger.create({
        trigger: el.closest('.pack, .hall') || el,
        start: 'top 88%', end: 'bottom 12%',
        onEnter: function () { o.v = 0; tw.restart(); },
        onEnterBack: function () { o.v = 0; tw.restart(); },
        onLeave: reset,
        onLeaveBack: reset
      });
    });
    /* the big picture band: a slow camera drift on the picture itself */
    gsap.utils.toArray('.interlude img').forEach(function (img) {
      gsap.fromTo(img, { scale: 1 + d(0.04), yPercent: d(-3) }, {
        scale: 1 + d(0.16), yPercent: d(3), ease: 'none',
        scrollTrigger: { trigger: img.closest('.interlude') || img, start: 'top bottom', end: 'bottom top', scrub: .5 }
      });
    });
    /* hero: the line and the two buttons settle in. Movement only - no opacity
       anywhere in the hero, so nothing here can ever end up invisible if a
       tween is interrupted, the ticker stalls or the trigger never fires.
       The slider keeps running exactly as before. */
    var heroBits = [document.querySelector('.hero .eyebrow'), document.querySelector('.hero__actions')].filter(Boolean);
    if (heroBits.length) {
      gsap.from(heroBits, {
        y: d(16), duration: .8, stagger: .1, ease: 'power2.out', delay: .1,
        clearProps: 'transform'
      });
      /* belt and braces: whatever happens, clear the inline transform */
      setTimeout(function () { gsap.set(heroBits, { clearProps: 'transform,opacity' }); }, 1600);
    }

    /* ---------------- films: the camera move, sized for a phone ----------------
       The film cards are small on a phone (about 170px wide), so the same 8%
       push the work tiles use was only a dozen pixels of movement - invisible.
       Here the picture inside each card travels much further: a real push-in
       plus a vertical pan, still tied to scroll position so it runs down and
       back up. No blur, and it stays inside the card. */
    gsap.utils.toArray('.films-grid .film').forEach(function (card) {
      var img = card.querySelector('img');
      if (!img) return;
      gsap.fromTo(img, { scale: 1 + d(0.10), yPercent: d(-12) }, {
        scale: 1 + d(0.44), yPercent: d(12), ease: 'none',
        scrollTrigger: { trigger: card, start: 'top 92%', end: 'bottom 8%', scrub: .45 }
      });
    });

    /* ---------------- the page hands you from one section to the next ----------------
       No icon and nothing drawn between sections: the section's own content makes
       the move. As a section comes up the screen its whole body of content travels
       up into place from below, opening from a slight squeeze, and its blocks land
       one behind the other; as it leaves the top the same content keeps drifting
       and settles back. Everything is tied to scroll position, so on the way back
       up the identical move plays in reverse. Runs on phones too - the old version
       was desktop only, which is why nothing was felt at 390. Transform and clip
       only: no blur, no horizontal growth, and no gap because the section's own
       background never moves. */
    secs.forEach(function (sec) {
      var wrap = sec.querySelector(':scope > .wrap') || sec;
      if (wrap === sec && !sec.firstElementChild) return;
      var blocks = Array.prototype.slice.call(wrap.children);

      gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: .55 } })
        .fromTo(wrap,
          { y: d(small ? 78 : 120), scale: 1 - d(small ? .035 : .045), clipPath: 'inset(' + d(4) + '% 0 ' + d(4) + '% 0)' },
          { y: 0, scale: 1, clipPath: 'inset(0% 0 0% 0)', ease: 'power1.out', duration: 1.15 })
        .to(wrap, { y: d(small ? -58 : -96), scale: 1 - d(small ? .028 : .038), ease: 'power1.in', duration: 1 });

      if (blocks.length > 1 && sec.id !== 'about') {
        var enter = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
        enter.from(blocks, {
          y: d(small ? 46 : 64), opacity: 0, duration: small ? .62 : .78,
          stagger: small ? .075 : .1, immediateRender: false
        }, 0);
        ScrollTrigger.create({
          trigger: sec, start: 'top 82%', end: 'bottom 18%',
          onEnter: function () { enter.restart(); },
          onEnterBack: function () { enter.restart(); }
        });
        guards.push(enter);
      }
    });

    /* ---------------- #about: the entrance plays again every time it returns ----------------
       Driven by visibility, not by a scroll trigger: the moment the section is
       fully out of view it goes back to its starting state, so the next visit
       replays the whole entrance instead of finding a section already still. */
    var aboutSec = document.getElementById('about');
    if (aboutSec) {
      var aNum = aboutSec.querySelector('.sec-head__num');
      var aLabel = aboutSec.querySelector('.sec-head__label');
      var aWords = splitHead(aboutSec.querySelector('.sec-head h2'));
      var aReveals = gsap.utils.toArray('#about [data-reveal]');
      var aStatNums = gsap.utils.toArray('#about .stat b');
      var aStatTargets = aStatNums.map(function (b) {
        return parseInt((b.textContent || '').replace(/[^\d]/g, ''), 10) || 0;
      });

      var aTl = gsap.timeline({
        paused: true, defaults: { ease: EASE },
        onStart: function () { aReveals.forEach(function (el) { el.classList.add('in'); }); }
      });
      if (aNum) aTl.from(aNum, { y: 10, opacity: 0, duration: .5 }, 0);
      if (aLabel) aTl.from(aLabel, { y: 12, opacity: 0, duration: .55 }, .07);
      if (aWords && aWords.length) aTl.from(aWords, { yPercent: 55, opacity: 0, duration: small ? .55 : .8, stagger: small ? .02 : .04 }, .14);

      /* the numbers roll up one after another, the way they used to */
      var statTweens = [];
      function statRun() {
        aStatNums.forEach(function (b, i) {
          var t = aStatTargets[i];
          if (!t) return;
          var o = { v: 0 };
          statTweens.push(gsap.to(o, { v: t, duration: small ? 1.1 : 1.5, ease: 'power2.out', delay: i * .22,
            onUpdate: function () { b.textContent = Math.round(o.v); },
            onComplete: function () { b.textContent = t; } }));
        });
      }
      function statReset() {
        /* kill anything still counting, or it writes the final number back over the zero */
        statTweens.forEach(function (tw) { tw.kill(); });
        statTweens = [];
        aStatNums.forEach(function (b) { b.textContent = '0'; });
      }
      statReset();   /* start from zero, so the first pass counts up instead of blinking */

      var aboutPlays = 0;
      function aboutReset() {
        aTl.pause(0);
        aReveals.forEach(function (el) { el.classList.remove('in'); });
        statReset();
      }
      function aboutRun() {
        aboutPlays++;
        aTl.restart(true);
        statRun();
      }
      /* Plain visibility check on every scroll instead of a trigger position:
         the trigger was computed before the photos finished loading, so on a phone
         the section was already "past its start" by the time it was measured and
         the first pass never fired. This asks the only question that matters —
         is the section on screen right now — so it works the first time, on the
         way down and on the way back up, and on a reload with the section already
         in view. */
      var aboutOn = false;
      function aboutCheck() {
        var r = aboutSec.getBoundingClientRect();
        var vh = window.innerHeight || 800;
        var on = r.top < vh * .92 && r.bottom > vh * .06;
        if (on && !aboutOn) { aboutOn = true; aboutRun(); }
        else if (!on && aboutOn) { aboutOn = false; aboutReset(); }
      }
      var aboutTick = false;
      function aboutSoon() {
        if (aboutTick) return;
        aboutTick = true;
        requestAnimationFrame(function () { aboutTick = false; aboutCheck(); });
      }
      window.addEventListener('scroll', aboutSoon, { passive: true });
      window.addEventListener('resize', aboutSoon);
      window.addEventListener('load', aboutCheck);
      aboutCheck();
      window.__aboutPlays = function () { return aboutPlays; };
    }

    /* ---------------- safety net ---------------- */
    function safety() {
      gsap.utils.toArray('[data-reveal],.tile,.film,.pack,.principle,.step,.stat,.hall,.plate,.sec-head__num,.sec-head__label,.sec-head h2,.sec-note,.statement__lead').forEach(function (el) {
        if (parseFloat(getComputedStyle(el).opacity) > .9) return;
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

  function makeIrisIn(sec) {
    if (!sec) return null;
    var have = sec.querySelector(':scope > .iris');
    if (have) return have;
    var d = document.createElement('div');
    d.className = 'iris';
    d.innerHTML = '<span class="iris__ring"></span>';
    sec.appendChild(d);
    return d;
  }

  /* dev/static frame: ?iris=0..1 */
  var ip = (qs.match(/iris=([\d.]+)/) || [])[1];
  if (ip !== undefined) {
    var el = makeIrisIn(work);
    if (el) el.style.setProperty('--r', (parseFloat(ip) * maxR()) + 'px');
    return;
  }
  if (qs.indexOf('still') > -1 || qs.indexOf('nomotion') > -1) return;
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

    /* 2. every section opens the way #work does: a camera aperture that opens
          with the scroll as the section rises, never closes while the section
          is on screen, and rewinds once it is fully below the fold again.
          Only #work had one, which is exactly why the work section opened and
          the films section just sat there. */
    /* the aperture is only on the sections Mohammed asked for: statement, work,
       films, about. Hero, the big picture band, packages, the testimonials, the
       FAQ and the booking block open straight, with no overlay at all. */
    function wantsIris(sec) {
      if (!sec || sec.classList.contains('hero')) return false;
      if (sec.id === 'work' || sec.id === 'films' || sec.id === 'about') return true;
      return sec.classList.contains('statement');
    }
    var rings = [];
    Array.prototype.forEach.call(document.querySelectorAll('main > section'), function (sec) {
      if (!wantsIris(sec)) return;
      var ir = makeIrisIn(sec);
      if (ir) rings.push({ el: ir, sec: sec, latched: 0, shown: false });
    });
    var R = maxR();
    var spanK = reduce ? 1.2 : 1.9;
    function easeAperture(p) { return p * p * (3 - 2 * p); }   /* slow in, slow out */
    function paintRings() {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var span = vh * spanK;
      for (var i = 0; i < rings.length; i++) {
        var o = rings[i];
        var t = o.sec.getBoundingClientRect().top;
        if (t >= vh) {
          o.latched = 0;
          o.el.style.setProperty('--r', '0px');
          if (o.shown) { o.el.style.visibility = 'hidden'; o.shown = false; }
          continue;
        }
        if (!o.shown) { o.el.style.visibility = 'visible'; o.shown = true; }
        var p = (vh - t) / Math.max(1, span);
        if (p < 0) p = 0; else if (p > 1) p = 1;
        if (p > o.latched) o.latched = p;
        o.el.style.setProperty('--r', (easeAperture(o.latched) * R).toFixed(1) + 'px');
      }
    }
    var ticking = false;
    function onIrisScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; paintRings(); }); }
    }
    window.addEventListener('scroll', onIrisScroll, { passive: true });
    window.addEventListener('resize', function () { R = maxR(); onIrisScroll(); });
    paintRings();
  }

  /* the bar logo shows up once the page has been scrolled, as it did live */
  (function () {
    var root = document.documentElement;
    function sync() { root.classList.toggle('nav-top', window.scrollY < 40); }
    root.classList.add('nav-top');
    window.addEventListener('scroll', sync, { passive: true });
    sync();
  })();

  if (document.readyState === 'complete') setTimeout(init, 60);
  else window.addEventListener('load', function () { setTimeout(init, 60); });
})();
