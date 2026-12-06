/**
 * Navigation adapted from the BootstrapMade iPortfolio template.
 * https://bootstrapmade.com/license/
 */
(() => {
  'use strict';

  const toggle = document.querySelector('.mobile-nav-toggle');
  const backToTop = document.querySelector('.back-to-top');
  const navbar = document.getElementById('navbar');
  let framePending = false;

  function updateScrollState() {
    framePending = false;
    const scrollY = window.scrollY;
    const activeLinks = [];
    for (const link of navbar?.querySelectorAll('.scrollto[href^="#"]') || []) {
      const section = document.getElementById(link.hash.slice(1));
      if (!section) continue;
      const bounds = section.getBoundingClientRect();
      activeLinks.push([link, bounds.top <= 200 && bounds.bottom >= 200]);
    }
    backToTop?.classList.toggle('active', scrollY > 100);
    for (const [link, active] of activeLinks) link.classList.toggle('active', active);
  }

  function queueScrollUpdate() {
    if (framePending) return;
    framePending = true;
    window.requestAnimationFrame(updateScrollState);
  }

  function setMenu(open) {
    document.body.classList.toggle('mobile-nav-active', open);
    toggle?.classList.toggle('bi-list', !open);
    toggle?.classList.toggle('bi-x', open);
  }

  toggle?.addEventListener('click', () => {
    setMenu(!document.body.classList.contains('mobile-nav-active'));
  });

  navbar?.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link?.hash && document.getElementById(link.hash.slice(1))) setMenu(false);
  });

  window.addEventListener('scroll', queueScrollUpdate, { passive: true });
  window.addEventListener('resize', queueScrollUpdate);
  queueScrollUpdate();
})();
