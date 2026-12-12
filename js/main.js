/* ══════════════════════════════════════════════════════════════
   IArbLC — Storytelling engine v3
   GSAP · ScrollTrigger · SplitText · Lenis
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  gsap.registerPlugin(ScrollTrigger, SplitText);

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(hover: none)').matches;
  // phones & tablets: no scroll-driven fades / parallax / pinning
  const isMobile = window.matchMedia('(max-width: 991px)').matches;
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad2 = n => String(n).padStart(2, '0');

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ────────────────────────────────────────────────────────────
     1 · LENIS — smooth scroll, single source of truth
     ──────────────────────────────────────────────────────────── */
  let lenis = null;

  function initLenis() {
    if (prefersReduced || typeof Lenis === 'undefined') return;

    lenis = new Lenis({
      duration: 1.15,
      easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
      touchMultiplier: 1.6
    });

    // drive GSAP off Lenis' RAF + keep ScrollTrigger in sync
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    document.documentElement.classList.add('lenis-on');

    // anchor interception — one handler for the entire site
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-anchor]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      e.preventDefault();
      const target = document.querySelector(href);
      if (!target) return;
      const wasOpen = document.body.classList.contains('menu-open');
      closeMenu();
      const go = () => {
        lenis.resize && lenis.resize();
        lenis.scrollTo(target, {
          offset: 0,
          duration: wasOpen ? 1.1 : 1.6,
          immediate: false,
          force: true,
          easing: t => 1 - Math.pow(1 - t, 4),
          onComplete: () => history.replaceState(null, '', href)
        });
      };
      if (wasOpen) setTimeout(go, 80); else go();
    });
  }

  // non-smooth fallback anchors
  function fallbackAnchors() {
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-anchor]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      e.preventDefault();
      const target = document.querySelector(href);
      if (!target) return;
      const wasOpen = document.body.classList.contains('menu-open');
      closeMenu();
      const go = () => {
        const y = target.getBoundingClientRect().top + window.pageYOffset;
        window.scrollTo({ top: y, behavior: 'smooth' });
      };
      if (wasOpen) setTimeout(go, 80); else go();
    });
  }

  /* ────────────────────────────────────────────────────────────
     2 · SPLIT TEXT — masked headline lines
     ──────────────────────────────────────────────────────────── */
  const splits = [];
  function buildSplits() {
    $$('[data-split]').forEach(el => {
      const split = new SplitText(el, { type: 'lines', linesClass: 'split-line' });
      split.lines.forEach(line => {
        const mask = document.createElement('span');
        mask.className = 'split-mask';
        line.parentNode.insertBefore(mask, line);
        mask.appendChild(line);
      });
      splits.push({ split, host: el });
    });
  }

  /* ────────────────────────────────────────────────────────────
     3 · PRELOADER → HERO INTRO
     ──────────────────────────────────────────────────────────── */
  const preloader = $('#preloader');
  const preBar = $('#preBar');
  const preCount = $('#preCount');
  const intro = { played: false };

  function playIntro() {
    if (intro.played) return;
    intro.played = true;

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    // counter + bar
    const counter = { v: 0 };
    tl.to(counter, {
      v: 100, duration: 1.4, ease: 'power1.inOut',
      onUpdate() {
        const n = Math.round(counter.v);
        preBar.style.width = n + '%';
        preCount.textContent = pad2(n);
      }
    }, 0);

    // curtain: content fades, bands split apart
    tl.to('#preInner', { opacity: 0, y: -18, duration: .5, ease: 'power2.in' }, 1.35)
      .to('#preTop',    { yPercent: -100, duration: 1.05, ease: 'power4.inOut' }, 1.55)
      .to('#preBot',    { yPercent: 100,  duration: 1.05, ease: 'power4.inOut' }, 1.55)
      .set(preloader, { display: 'none' })
      .set('html', { className: 'gsap-on' })
      // hero choreography
      .from('.hero-eyebrow', { y: 26, opacity: 0, duration: .8 }, '-=.7')
      .from('.hero-title .w', { yPercent: 118, rotate: 2, duration: 1.15, stagger: .075, ease: 'power4.out' }, '-=.5')
      .from('[data-hero-fade]', { y: 32, opacity: 0, duration: .9, stagger: .12 }, '-=.72')
      .from('.hero-scroll, .hero-side', { opacity: 0, duration: 1 }, '-=.7')
      .from('.hero-ticker', { opacity: 0, y: 20, duration: .8 }, '-=.85')
      .from('.hero-media img', { scale: 1.14, duration: 2.6, ease: 'power2.out' }, 0);

    // if user can't see the preloader yet because fonts are slow, cap it
    tl.eventCallback('onComplete', () => ScrollTrigger.refresh());
  }

  window.addEventListener('load', () => {
    const fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    Promise.race([fontsReady, new Promise(r => setTimeout(r, 1600))]).then(() => playIntro());
    if (prefersReduced) {
      preloader.style.display = 'none';
      document.documentElement.classList.add('gsap-on');
      intro.played = true;
    }
  });

  setTimeout(() => {
    if (!intro.played && preloader) {
      preloader.style.display = 'none';
      document.documentElement.classList.add('gsap-on');
      intro.played = true;
      ScrollTrigger.refresh();
    }
  }, 5200);

  /* ────────────────────────────────────────────────────────────
     4 · CUSTOM CURSOR
     ──────────────────────────────────────────────────────────── */
  const cursor = $('#cursor');
  (function cursorSystem() {
    if (isTouch || !cursor) return;
    const ring = cursor.querySelector('.cursor-ring i');
    const xTo = gsap.quickTo(cursor, 'x', { duration: .5, ease: 'power3' });
    const yTo = gsap.quickTo(cursor, 'y', { duration: .5, ease: 'power3' });
    let visible = false;
    window.addEventListener('mousemove', e => {
      if (!visible) { gsap.set(cursor, { x: e.clientX, y: e.clientY }); visible = true; document.body.classList.add('cursor-on'); }
      xTo(e.clientX); yTo(e.clientY);
    }, { passive: true });

    document.addEventListener('mouseleave', () => document.body.classList.remove('cursor-on'));
    document.addEventListener('mouseenter', () => document.body.classList.add('cursor-on'));

    const hoverables = 'a, button, .btn, .person, .ins-row, .menu-links a, .hp-card';
    const viewables = '.hero-media, .frame-img, .hp-media, .jv-item';

    document.addEventListener('mouseover', e => {
      if (e.target.closest(viewables)) {
        if (ring) ring.textContent = 'View';
        document.body.classList.add('cursor-view');
      } else if (e.target.closest(hoverables)) {
        document.body.classList.add('cursor-hover');
      }
    });
    document.addEventListener('mouseout', e => {
      if (e.target.closest(viewables)) {
        document.body.classList.remove('cursor-view');
      } else if (e.target.closest(hoverables)) {
        document.body.classList.remove('cursor-hover');
      }
    });
  })();

  /* ────────────────────────────────────────────────────────────
     5 · HEADER — solid, hidable, progress
     ──────────────────────────────────────────────────────────── */
  const head = $('#siteHead');
  const progressBar = $('#progressBar');
  let lastScroll = 0;

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate(self) {
      if (progressBar) progressBar.style.width = (self.progress * 100).toFixed(2) + '%';
      const y = self.scroll();
      head.classList.toggle('is-solid', y > 120);
      const goingDown = y > lastScroll;
      head.classList.toggle('is-hidden', goingDown && y > 500 && !document.body.classList.contains('menu-open'));
      lastScroll = y;
    }
  });

  /* ────────────────────────────────────────────────────────────
     6 · FULLSCREEN MENU (with image previews)
     ──────────────────────────────────────────────────────────── */
  const menuBtn = $('#menuBtn');
  const overlay = $('#menuOverlay');
  const menuLinks = $$('.menu-links a');
  const previewFigs = $$('.menu-preview figure');
  const menuCap = $('#menuCap');
  const previewCaptions = ['Home', 'The Chambers', 'Core Practice Areas', 'Pre-Arbitral & Post-Award Strategy', 'Sectoral Reach', 'Members of Chambers', 'Connect With Us'];
  let menuTl = null;

  gsap.set(overlay, { opacity: 0, visibility: 'hidden' });
  gsap.set(menuLinks, { y: 46, opacity: 0 });

  menuLinks.forEach(link => {
    link.addEventListener('mouseenter', () => {
      const idx = parseInt(link.dataset.preview, 10) || 0;
      previewFigs.forEach((fig, i) => {
        fig.classList.toggle('is-on', i === idx);
        if (i === idx) {
          gsap.fromTo(fig, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .7, ease: 'power4.out' });
          gsap.fromTo(fig.querySelector('img'), { scale: 1.12 }, { scale: 1.02, duration: 1.1, ease: 'power3.out' });
        }
      });
      if (menuCap) menuCap.textContent = previewCaptions[idx] || '';
    });
  });

  function openMenu() {
    document.body.classList.add('menu-open');
    if (lenis) lenis.stop();
    gsap.set(overlay, { visibility: 'visible' });
    menuTl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      .to(overlay, { opacity: 1, duration: .55 })
      .to(menuLinks, { y: 0, opacity: 1, duration: .7, stagger: .055 }, '-=.25')
      .from('.menu-foot', { opacity: 0, y: 20, duration: .6 }, '-=.4')
      .from('.menu-preview', { opacity: 0, x: 40, duration: .8 }, '-=.6');
    menuBtn.setAttribute('aria-expanded', 'true');
    overlay.setAttribute('aria-hidden', 'false');
    // default preview — set immediately, not on hover
    previewFigs.forEach((fig, i) => fig.classList.toggle('is-on', i === 0));
    if (previewFigs[0]) {
      gsap.fromTo(previewFigs[0], { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .8, ease: 'power4.out', delay: .45 });
      gsap.fromTo(previewFigs[0].querySelector('img'), { scale: 1.12 }, { scale: 1.02, duration: 1.2, ease: 'power3.out', delay: .45 });
    }
    if (menuCap) menuCap.textContent = previewCaptions[0];
  }
  function closeMenu() {
    if (!document.body.classList.contains('menu-open')) { if (lenis) lenis.start(); return; }
    document.body.classList.remove('menu-open');
    if (lenis) lenis.start();
    if (menuTl) menuTl.kill();
    gsap.to(overlay, {
      opacity: 0,
      duration: .45,
      ease: 'power2.inOut',
      onComplete: () => {
        gsap.set(overlay, { visibility: 'hidden' });
        gsap.set(menuLinks, { y: 46, opacity: 0 });
        if (lenis) lenis.start();
      }
    });
    menuBtn.setAttribute('aria-expanded', 'false');
    overlay.setAttribute('aria-hidden', 'true');
  }
  menuBtn.addEventListener('click', () => {
    if (document.body.classList.contains('menu-open')) closeMenu();
    else openMenu();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  /* ────────────────────────────────────────────────────────────
     7 · CHAPTER RAIL + NAV STATE
     ──────────────────────────────────────────────────────────── */
  const rail = $('.rail');
  const railEls = {};
  $$('[data-rail]').forEach(a => { railEls[a.dataset.rail] = a; });

  ['chambers', 'practice', 'journey', 'world', 'people', 'contact'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    ScrollTrigger.create({
      trigger: el,
      start: 'top center',
      end: 'bottom center',
      onToggle(self) {
        if (self.isActive && railEls[id]) {
          $$('.rail a').forEach(a => a.classList.remove('is-active'));
          railEls[id].classList.add('is-active');
        }
      }
    });
  });

  if (rail) {
    ScrollTrigger.create({
      trigger: '.hero',
      start: 'bottom 65%',
      end: 'max',
      onToggle(self) { rail.classList.toggle('is-hidden', !self.isActive); }
    });
    rail.classList.add('is-hidden');

    $$('section.sec-light, .journey, .people').forEach(sec => {
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle(self) { rail.classList.toggle('on-light', self.isActive); }
      });
    });
  }

  $$('.nav-links a').forEach(a => {
    const id = a.getAttribute('href').replace('#', '');
    const el = document.getElementById(id);
    if (!el) return;
    ScrollTrigger.create({
      trigger: el,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle(self) { a.classList.toggle('is-current', self.isActive); }
    });
  });

  /* ────────────────────────────────────────────────────────────
     8 · HERO — sticky card & interior parallax
     ──────────────────────────────────────────────────────────── */
  (function heroSequence() {
    const hero = $('#hero');
    const sticky = $('#heroSticky');
    const img = $('#heroImg');
    if (!hero || !sticky) return;

    if (isMobile) return; // static hero on mobile — no shrink, dim or parallax

    if (!isTouch && !prefersReduced) {
      // interior slow push while hero is pinned
      gsap.to(img, {
        yPercent: 14, scale: 1.05, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: true }
      });
      // content drifts + fades, card shrinks & rounds into the light section
      gsap.timeline({
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: true }
      })
        .to('.hero-inner', { yPercent: -6, opacity: 0.25, ease: 'none' }, 0)
        .to('.hero-ticker, .hero-scroll', { opacity: 0, ease: 'none' }, 0)
        .to(sticky, {
          scale: .9,
          borderRadius: 26,
          ease: 'power1.in',
          transformOrigin: '50% 12%'
        }, .25);
    } else {
      gsap.to(img, {
        yPercent: 10, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
      });
    }
  })();

  /* ────────────────────────────────────────────────────────────
     9 · GENERIC REVEALS
     ──────────────────────────────────────────────────────────── */
  $$('[data-reveal]').forEach(el => {
    if (isMobile) return;
    gsap.fromTo(el,
      { y: 34, opacity: 0 },
      {
        y: 0, opacity: 1, duration: 1.1, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      }
    );
  });

  /* ────────────────────────────────────────────────────────────
     10 · SPLIT HEADLINES
     ──────────────────────────────────────────────────────────── */
  function initSplitReveals() {
    if (isMobile) return;
    buildSplits();
    splits.forEach(({ split, host }) => {
      gsap.set(host, { opacity: 1 });
      gsap.fromTo(split.lines,
        { yPercent: 112, opacity: 0 },
        {
          yPercent: 0, opacity: 1, duration: 1.3, ease: 'power4.out', stagger: .09,
          scrollTrigger: { trigger: host, start: 'top 86%', once: true }
        }
      );
    });
  }

  /* ────────────────────────────────────────────────────────────
     11 · CLIP IMAGE REVEALS + data-parallax layers
     ──────────────────────────────────────────────────────────── */
  $$('.img-reveal').forEach(wrap => {
    if (isMobile) return;
    gsap.fromTo(wrap,
      { clipPath: 'inset(0% 0% 100% 0%)' },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 1.5,
        ease: 'power4.inOut',
        scrollTrigger: { trigger: wrap, start: 'top 86%', once: true }
      }
    );
  });

  $$('[data-parallax]').forEach(img => {
    if (isTouch || prefersReduced) return;
    const amt = parseFloat(img.dataset.parallax) || .1;
    gsap.fromTo(img,
      { yPercent: -6 },
      {
        yPercent: 6 * (amt / .12) * .5,
        ease: 'none',
        scrollTrigger: { trigger: img.closest('figure') || img, start: 'top bottom', end: 'bottom top', scrub: true }
      }
    );
  });

  /* ────────────────────────────────────────────────────────────
     12 · MANIFESTO — pinned word-by-word illumination
     ──────────────────────────────────────────────────────────── */
  (function manifesto() {
    const mf = $('#manifesto');
    const textEl = $('#mfText');
    if (!mf || !textEl || prefersReduced || isMobile) return;

    // wrap words (keeping <em> italic accents)
    const frag = document.createDocumentFragment();
    function wrapNode(node, italic) {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach(part => {
          if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
          const s = document.createElement('span');
          s.className = 'mf-word';
          if (italic) s.style.fontStyle = 'italic';
          s.textContent = part;
          frag.appendChild(s);
        });
      } else if (node.nodeType === 1) {
        const em = node.nodeName === 'EM';
        node.childNodes.forEach(c => wrapNode(c, italic || em));
      }
    }
    Array.from(textEl.childNodes).forEach(n => wrapNode(n, false));
    textEl.textContent = '';
    textEl.appendChild(frag);

    const words = $$('.mf-word', textEl);

    gsap.to(words, {
      opacity: 1,
      stagger: .06,
      ease: 'none',
      scrollTrigger: {
        trigger: mf,
        start: 'top 72%',
        end: 'center 52%',
        scrub: .5
      }
    });
    // kicker, pillars reveal
    gsap.from('.mf-kicker, .mf-qmark, .mf-pillars li', {
      opacity: 0, y: 22, duration: .9, stagger: .12, ease: 'power3.out',
      scrollTrigger: { trigger: mf, start: 'top 70%', once: true }
    });
  })();

  /* ────────────────────────────────────────────────────────────
     13 · COLLAGE — layered parallax cards
     ──────────────────────────────────────────────────────────── */
  $$('[data-collage]').forEach(collage => {
    if (isTouch || prefersReduced) return;
    const a = collage.querySelector('.collage-a');
    const b = collage.querySelector('.collage-b');
    const stamp = collage.querySelector('.collage-stamp');
    gsap.fromTo(a, { y: 60 }, {
      y: -40, ease: 'none',
      scrollTrigger: { trigger: collage, start: 'top bottom', end: 'bottom top', scrub: .8 }
    });
    gsap.fromTo(b, { y: 120 }, {
      y: -70, ease: 'none',
      scrollTrigger: { trigger: collage, start: 'top bottom', end: 'bottom top', scrub: .8 }
    });
    if (stamp) {
      gsap.to(stamp, {
        rotate: 10, ease: 'none',
        scrollTrigger: { trigger: collage, start: 'top bottom', end: 'bottom top', scrub: 1 }
      });
    }
  });

  /* ────────────────────────────────────────────────────────────
     14 · STATS
     ──────────────────────────────────────────────────────────── */
  $$('.stats .stat').forEach((stat, i) => {
    const numEl = stat.querySelector('[data-count]');
    const target = parseInt(numEl.dataset.count, 10) || 0;
    gsap.fromTo(stat, { y: 30, opacity: 0 }, {
      y: 0, opacity: 1, duration: 1, ease: 'power3.out', delay: i * .1,
      scrollTrigger: { trigger: '.stats', start: 'top 88%', once: true }
    });
    const obj = { v: 0 };
    ScrollTrigger.create({
      trigger: '.stats', start: 'top 85%', once: true,
      onEnter() {
        gsap.to(obj, {
          v: target, duration: 1.8, ease: 'power2.out',
          onUpdate() { numEl.textContent = pad2(Math.round(obj.v)); }
        });
      }
    });
  });

  /* ────────────────────────────────────────────────────────────
     15 · CHAPTER II — pinned horizontal track
     ──────────────────────────────────────────────────────────── */
  const mm = gsap.matchMedia();

  mm.add('(min-width: 992px) and (prefers-reduced-motion: no-preference)', () => {
    const track = $('#hpTrack');
    const practice = $('#practice');
    if (!track) return;

    const getScrollAmount = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const bgg = $('#hpBgg');

    // ── stage geometry ──
    // The section is pinned starting at its top. Inside, the head sits absolutely at the
    // top of the section, so we give the track the remaining height and let it fill the
    // viewport edge-to-edge. No dead bands, no clipped CTAs.
    const HP_HEAD_SPACE = 118; // head band: chapter label + progress + numeral
    const fitTrack = () => {
      const avail = window.innerHeight - HP_HEAD_SPACE;
      track.style.height = avail + 'px';
      track.style.paddingTop = '0px';
      track.style.paddingBottom = '0px';
    };
    fitTrack();
    window.addEventListener('resize', () => { fitTrack(); ScrollTrigger.refresh(); });

    practice.style.height = (window.innerHeight) + 'px';

    const hpTween = gsap.to(track, {
      x: () => -getScrollAmount(),
      ease: 'none',
      scrollTrigger: {
        trigger: practice,
        start: 'top top',
        end: () => '+=' + getScrollAmount(),
        pin: true,
        pinSpacing: true,
        scrub: 1,
        invalidateOnRefresh: true,
        anticipatePin: 1,
        onUpdate(self) {
          const bar = $('#hpBar');
          if (bar) bar.style.width = (self.progress * 100).toFixed(2) + '%';
          const num = $('#hpNum');
          if (num) num.textContent = pad2(Math.min(5, 1 + Math.floor(self.progress * 6)));
        }
      }
    });

    // giant ghost numeral drifts
    if (bgg) {
      gsap.fromTo(bgg, { xPercent: 6 }, {
        xPercent: -26, ease: 'none',
        scrollTrigger: { trigger: practice, start: 'top top', end: () => '+=' + getScrollAmount(), scrub: 1 }
      });
    }

    // cards: cinematic scale-in, image counter-parallax, info rise
    $$('.hp-card').forEach(card => {
      const media = card.querySelector('.hp-media');
      const img = card.querySelector('.hp-media img');
      const info = card.querySelector('.hp-info');

      gsap.fromTo(media,
        { scale: .9, opacity: .45 },
        {
          scale: 1, opacity: 1, ease: 'power2.out',
          scrollTrigger: {
            trigger: card, containerAnimation: hpTween,
            start: 'left 98%', end: 'left 40%', scrub: true
          }
        }
      );
      gsap.fromTo(img, { scale: 1.18, xPercent: 4 }, {
        scale: 1.02, xPercent: -4, ease: 'none',
        scrollTrigger: {
          trigger: card, containerAnimation: hpTween,
          start: 'left 100%', end: 'right 0%', scrub: true
        }
      });
      gsap.fromTo(info,
        { y: 48, opacity: 0 },
        {
          y: 0, opacity: 1, ease: 'power2.out',
          scrollTrigger: {
            trigger: card, containerAnimation: hpTween,
            start: 'left 82%', end: 'left 42%', scrub: true
          }
        }
      );
    });

    // intro exits — copy drifts away as the first card arrives
    // geometry: intro sits at x≈44→720px. It must stay fully visible until the pin engages,
    // then fade as card 01 slides in over it.
    gsap.to('.hp-lede, .hp-hint', {
      yPercent: -24, opacity: 0, ease: 'none',
      scrollTrigger: {
        trigger: '.hp-intro', containerAnimation: hpTween,
        start: 'left 0px', end: 'left -420px', scrub: true
      }
    });
  });

  // ── mobile: practice areas as a one-at-a-time swipe carousel ──
  (function practiceCarousel() {
    if (!isMobile) return;
    const track = $('#hpTrack');
    const dots = $$('#hpDots button');
    if (!track || !dots.length) return;
    track.setAttribute('data-lenis-prevent', '');
    const slides = Array.from(track.children);
    const update = () => {
      const w = track.clientWidth || 1;
      const idx = clamp(Math.round(track.scrollLeft / w), 0, slides.length - 1);
      dots.forEach((d, i) => d.classList.toggle('is-on', i === idx));
    };
    track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    dots.forEach((d, i) => d.addEventListener('click', () => {
      track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
    }));
    update();
  })();

  /* ────────────────────────────────────────────────────────────
     16 · INTERLUDE BELT — scroll-velocity marquee
     ──────────────────────────────────────────────────────────── */
  (function belts() {
    const a = $('#beltA');
    const b = $('#beltB');
    if (!a || !b || prefersReduced) return;

    // duplicate content for seamless loop
    a.innerHTML = a.innerHTML + a.innerHTML;
    b.innerHTML = b.innerHTML + b.innerHTML;

    const toA = gsap.quickTo(a, 'xPercent', { duration: .8, ease: 'power3' });
    const toB = gsap.quickTo(b, 'xPercent', { duration: .8, ease: 'power3' });
    let baseA = 0, baseB = -50;
    gsap.set(a, { xPercent: baseA });
    gsap.set(b, { xPercent: baseB });

    ScrollTrigger.create({
      trigger: '.belt',
      start: 'top bottom',
      end: 'bottom top',
      onUpdate(self) {
        const v = clamp(self.getVelocity() / 320, -14, 14);
        baseA -= (v * .22);
        baseB += (v * .22);
        toA(((baseA % 50) + 50) % 50 - 50);
        toB(-50 + (((baseB % 50) + 50) % 50));
      }
    });

    // gentle idle drift when nothing is happening
    gsap.to(a, { xPercent: -50, duration: 60, ease: 'none', repeat: -1 });
    gsap.to(b, { xPercent: 0, duration: 70, ease: 'none', repeat: -1 });
  })();

  /* ────────────────────────────────────────────────────────────
     17 · CHAPTER III — timeline + crossfading act visual
     ──────────────────────────────────────────────────────────── */
  (function journey() {
    const timelineEl = $('#timeline');
    if (!timelineEl || isMobile) return;

    gsap.to('#tlFill', {
      scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: timelineEl, start: 'top 68%', end: 'bottom 55%', scrub: .6 }
    });

    const jvItems = $$('.jv-item');
    const jvAct = $('#jvAct');
    const actNames = ['Pre-Arbitral Advisory', 'Post-Award Counsel'];
    let currentAct = 0;

    function showAct(idx) {
      if (idx === currentAct) return;
      const prev = jvItems[currentAct];
      const next = jvItems[idx];
      currentAct = idx;
      if (jvAct) jvAct.textContent = actNames[idx];
      if (!next) return;
      gsap.set(next, { zIndex: 2 });
      gsap.set(prev, { zIndex: 1 });
      gsap.fromTo(next,
        { clipPath: 'inset(100% 0 0 0)' },
        { clipPath: 'inset(0% 0 0 0)', duration: 1, ease: 'power4.inOut' }
      );
      gsap.fromTo(next.querySelector('img'), { scale: 1.12 }, { scale: 1, duration: 1.2, ease: 'power3.out' });
    }

    $$('.tl-item').forEach(item => {
      gsap.fromTo(item,
        { x: 44, opacity: 0 },
        {
          x: 0, opacity: 1, duration: 1.1, ease: 'power3.out',
          scrollTrigger: { trigger: item, start: 'top 84%', once: true }
        }
      );
      ScrollTrigger.create({
        trigger: item, start: 'top 62%', end: 'bottom 46%',
        onToggle(self) {
          item.classList.toggle('is-active', self.isActive);
          if (self.isActive) showAct(parseInt(item.dataset.act, 10) || 0);
        }
      });
    });
  })();

  /* ────────────────────────────────────────────────────────────
     18 · PEOPLE CARDS
     ──────────────────────────────────────────────────────────── */
  $$('.people-row > div').forEach((card, i) => {
    if (isMobile) return;
    gsap.fromTo(card,
      { y: 50, opacity: 0 },
      {
        y: 0, opacity: 1, duration: 1.1, ease: 'power3.out', delay: i * .12,
        scrollTrigger: { trigger: '.people-row', start: 'top 86%', once: true }
      }
    );
  });

  // subtle 3D tilt on counsel cards
  if (!isTouch && !prefersReduced) {
    $$('[data-tilt]').forEach(card => {
      const rx = gsap.quickTo(card, 'rotationX', { duration: .6, ease: 'power3' });
      const ry = gsap.quickTo(card, 'rotationY', { duration: .6, ease: 'power3' });
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - .5;
        const py = (e.clientY - r.top) / r.height - .5;
        ry(px * 6); rx(-py * 6);
      });
      card.addEventListener('mouseleave', () => { rx(0); ry(0); });
      gsap.set(card, { transformPerspective: 900 });
    });
  }

  /* ────────────────────────────────────────────────────────────
     19 · INSTRUMENTS — rows + floating image preview
     ──────────────────────────────────────────────────────────── */
  $$('.ins-row').forEach((row, i) => {
    if (isMobile) return;
    gsap.fromTo(row,
      { opacity: 0, y: 30 },
      {
        opacity: 1, y: 0, duration: .9, ease: 'power3.out', delay: (i % 5) * .06,
        scrollTrigger: { trigger: row, start: 'top 90%', once: true }
      }
    );
  });

  (function instrumentsPreview() {
    const preview = $('#insPreview');
    if (!preview || isTouch) return;
    const hidePreview = () => gsap.to(preview, { opacity: 0, scale: .86, duration: .35, ease: 'power2.in' });
    // global safety net: leaving the list, scrolling, or clicking always clears it
    window.addEventListener('scroll', hidePreview, { passive: true });
    document.addEventListener('click', hidePreview);
    window.addEventListener('blur', hidePreview);
    const img = preview.querySelector('img');
    // give it a valid src up-front so the browser never fetches the page itself
    img.src = img.getAttribute('src') || $$('.ins-row')[0]?.dataset.previewImg || 'assets/img/chambers-library.jpg';
    const xTo = gsap.quickTo(preview, 'x', { duration: .65, ease: 'power3' });
    const yTo = gsap.quickTo(preview, 'y', { duration: .65, ease: 'power3' });
    let shown = false;
    // keep the card inside the viewport and off the cursor
    const place = (cx, cy) => {
      const w = preview.offsetWidth, h = preview.offsetHeight;
      const x = clamp(cx + w / 2 + 40, w / 2 + 16, window.innerWidth - w / 2 - 16);
      const y = clamp(cy, h / 2 + 16, window.innerHeight - h / 2 - 16);
      return { x, y };
    };

    $$('.ins-row').forEach(row => {
      row.addEventListener('mouseenter', () => {
        img.src = row.dataset.previewImg || '';
        if (!shown) {
          gsap.to(preview, { opacity: 1, scale: 1, duration: .5, ease: 'power3.out' });
          shown = true;
        }
        gsap.fromTo(img, { scale: 1.14 }, { scale: 1, duration: .9, ease: 'power3.out' });
      });
      row.addEventListener('mousemove', e => {
        const pos = place(e.clientX, e.clientY);
        xTo(pos.x); yTo(pos.y);
      });
      row.addEventListener('mouseleave', () => {
        hidePreview();
        shown = false;
      });
    });
  })();

  /* ────────────────────────────────────────────────────────────
     20 · CHAPTER IV — pinned world stage
     ──────────────────────────────────────────────────────────── */
  (function worldStage() {
    const pin = $('#worldPin');
    const groups = $$('.w-group');
    const ticks = $$('#wTicks span');
    if (!pin || !groups.length) return;

    const isDesktop = window.matchMedia('(min-width: 992px)').matches;
    const arcs = $$('.arc');
    const seats = $$('.seat-row');

    if (isMobile) {
      // static map on mobile — everything visible, nothing animates on scroll
      arcs.forEach(a => { a.style.strokeDasharray = 'none'; a.style.strokeDashoffset = '0'; });
      gsap.set(seats, { opacity: 1 });
      gsap.set('.map-dots', { opacity: 1 });
      return;
    }

    // ── dot map: dots fade up, arcs draw, seats pop ──
    gsap.fromTo('.map-dots',
      { opacity: 0 },
      {
        opacity: 1, duration: 1.6, ease: 'power2.out',
        scrollTrigger: { trigger: '.map-block', start: 'top 82%', once: true }
      }
    );

    gsap.fromTo('.dotmap',
      { yPercent: 4 },
      {
        yPercent: -4, ease: 'none',
        scrollTrigger: { trigger: '#world', start: 'top bottom', end: 'bottom top', scrub: 1.2 }
      }
    );

    if (arcs.length) {
      arcs.forEach(arc => {
        const len = arc.getTotalLength ? arc.getTotalLength() : 100;
        arc.style.strokeDasharray = len;
        arc.style.strokeDashoffset = len;
      });
      gsap.to(arcs, {
        strokeDashoffset: 0,
        duration: 1.6,
        stagger: .1,
        ease: 'power2.inOut',
        scrollTrigger: { trigger: '.map-block', start: 'top 74%', once: true }
      });
    }

    if (seats.length) {
      gsap.to(seats, {
        opacity: 1,
        duration: .6,
        stagger: .07,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.map-block', start: 'top 72%', once: true }
      });
    }

    // ── pinned sector narrative ──
    if (!isDesktop) return;

    const steps = groups.length;
    ScrollTrigger.create({
      trigger: '#world',
      start: 'top top',
      end: '+=' + (steps * 100) + '%',
      pin: pin,
      anticipatePin: 1,
      onUpdate(self) {
        const idx = clamp(Math.floor(self.progress * steps), 0, steps - 1);
        groups.forEach((g, i) => g.classList.toggle('is-active', i === idx));
        ticks.forEach((t, i) => t.classList.toggle('is-on', i === idx));
      }
    });

    gsap.fromTo('.w-body', { y: 50, opacity: 0 }, {
      y: 0, opacity: 1, ease: 'power2.out',
      scrollTrigger: { trigger: '#world', start: 'top 70%', end: 'top 25%', scrub: true }
    });
  })();

  /* ────────────────────────────────────────────────────────────
     21 · FINALE — masked lines, breathing rings, magnetic mail
     ──────────────────────────────────────────────────────────── */
  (function finale() {
    if (isMobile) return;
    const lines = $$('.finale-title .line > span');
    if (lines.length) {
      gsap.fromTo(lines,
        { yPercent: 115 },
        {
          yPercent: 0, duration: 1.3, ease: 'power4.out', stagger: .1,
          scrollTrigger: { trigger: '.finale', start: 'top 74%', once: true }
        }
      );
    } else {
      gsap.fromTo('.finale-title .line',
        { yPercent: 110 },
        {
          yPercent: 0, duration: 1.3, ease: 'power4.out', stagger: .1,
          scrollTrigger: { trigger: '.finale', start: 'top 74%', once: true }
        }
      );
    }
    gsap.fromTo('.f-ring.r1', { scale: .8, opacity: 0 }, {
      scale: 1, opacity: 1, duration: 1.8, ease: 'power2.out',
      scrollTrigger: { trigger: '.finale', start: 'top 80%', once: true }
    });
    // slow rotation of outer rings
    if (!prefersReduced) {
      gsap.to('.f-ring.r2', {
        rotate: 40, ease: 'none',
        scrollTrigger: { trigger: '.finale', start: 'top bottom', end: 'bottom top', scrub: 1.4 }
      });
      gsap.to('.f-ring.r3', {
        rotate: -30, ease: 'none',
        scrollTrigger: { trigger: '.finale', start: 'top bottom', end: 'bottom top', scrub: 1.4 }
      });
    }
  })();

  // magnetic elements
  if (!isTouch && !prefersReduced) {
    $$('[data-magnetic]').forEach(el => {
      const xTo = gsap.quickTo(el, 'x', { duration: .5, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: .5, ease: 'power3' });
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * .18);
        yTo((e.clientY - r.top - r.height / 2) * .3);
      });
      el.addEventListener('mouseleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ────────────────────────────────────────────────────────────
     22 · FOOTER WORDMARK — rises into view
     ──────────────────────────────────────────────────────────── */
  (function footerMark() {
    const mark = $('#footerMark');
    if (!mark || prefersReduced || isMobile) return;
    gsap.fromTo(mark,
      { yPercent: 40, opacity: 0 },
      {
        yPercent: 18, opacity: 1, ease: 'none',
        scrollTrigger: { trigger: '.footer', start: 'top 90%', end: 'bottom bottom', scrub: true }
      }
    );
  })();

  /* ────────────────────────────────────────────────────────────
     23 · BOOT
     ──────────────────────────────────────────────────────────── */
  initLenis();
  if (!lenis) fallbackAnchors();

  const boot = () => {
    initSplitReveals();
    ScrollTrigger.refresh();
  };

  const fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise(r => setTimeout(r, 1200))]).then(() => {
    requestAnimationFrame(boot);
  });

  window.addEventListener('load', () => {
    setTimeout(() => ScrollTrigger.refresh(), 400);
  });

  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => ScrollTrigger.refresh(), 300);
  });

  // refresh after images settle (prevents pin math drift)
  if ('ResizeObserver' in window) {
    let roCount = 0;
    const ro = new ResizeObserver(() => {
      if (roCount++ > 8) return;
      ScrollTrigger.refresh();
    });
    ro.observe(document.body);
  }

  // pause ticker CSS animation under reduced motion
  if (prefersReduced) {
    const ticker = $('.ticker-track');
    if (ticker) ticker.style.animation = 'none';
  }

})();
