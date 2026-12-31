/* IArbLC — smooth scrolling for the whole page (Lenis, assets/vendor/lenis.min.js).
   - mouse wheel / trackpad scroll glides smoothly
   - every in-page link (#chambers, #contact …) glides to its section, clear of the fixed header
   - paused while the full-screen menu is open
   - off for visitors who ask their system for reduced motion (normal scrolling then) */
(function () {
  'use strict';
  if (!window.Lenis) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var lenis = new Lenis({
    duration: 1.15,
    easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },   // ease-out-expo
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.4
  });
  window.lenis = lenis;

  function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
  requestAnimationFrame(raf);

  function headerHeight() {
    var h = document.getElementById('siteHead');
    return h ? h.getBoundingClientRect().height : 0;
  }
  function goTo(hash, immediate) {
    var id = decodeURIComponent(hash.slice(1));
    var el = id && document.getElementById(id);
    if (!el) return false;
    // a menu link closes the menu first: resume now, or resuming later would cancel this scroll
    if (!document.body.classList.contains('menu-open')) lenis.start();
    var top = el.getBoundingClientRect().top + window.scrollY - headerHeight();
    if (el === document.querySelector('main > section')) top = 0;   // first section: very top
    lenis.scrollTo(Math.max(0, top), { duration: 1.4, immediate: !!immediate, force: true });
    return true;
  }

  // in-page links glide instead of jumping
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var hash = a.getAttribute('href');
    if (hash.length < 2) return;
    if (goTo(hash)) {
      e.preventDefault();
      if (history.pushState) history.pushState(null, '', hash);
    }
  });

  // the full-screen menu scrolls on its own and freezes the page behind it
  var overlay = document.getElementById('menuOverlay');
  if (overlay) overlay.setAttribute('data-lenis-prevent', '');
  new MutationObserver(function () {
    if (document.body.classList.contains('menu-open')) lenis.stop(); else lenis.start();
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  // opened with a #section in the address: land there clear of the header
  if (location.hash.length > 1) {
    window.addEventListener('load', function () { goTo(location.hash, true); });
  }
})();
