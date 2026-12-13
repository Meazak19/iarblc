/* IArbLC — simple behaviour: menu toggle + footer year. No scroll animations. */
(function () {
  'use strict';
  var body = document.body;
  var menuBtn = document.getElementById('menuBtn');
  var overlay = document.getElementById('menuOverlay');
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  function setMenu(open) {
    body.classList.toggle('menu-open', open);
    if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (overlay) overlay.setAttribute('aria-hidden', open ? 'false' : 'true');
  }
  if (menuBtn) menuBtn.addEventListener('click', function () {
    setMenu(!body.classList.contains('menu-open'));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });
  // close the menu after choosing a link (browser handles the smooth scroll)
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (a && body.classList.contains('menu-open')) setMenu(false);
  });
})();
