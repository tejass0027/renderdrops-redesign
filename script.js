/* =====================================================================
   RenderDrops — vanilla JS. Everything here is progressive enhancement:
   all content is already in the HTML and readable without this file.
   ===================================================================== */
(() => {
  'use strict';

  window.__rd = true; // tells the <head> watchdog that the script is alive

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* --- Header: transparent at top, blurred dark after scrolling ------ */
  const header = $('[data-header]');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* --- Mobile menu --------------------------------------------------- */
  const toggle = $('.nav__toggle');
  const menu = $('#menu');
  const menuLinks = $$('a', menu);

  const setMenu = (open) => {
    menu.classList.toggle('is-open', open);
    root.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) menuLinks[0].focus({ preventScroll: true });
  };
  toggle.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  menuLinks.forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (!menu.classList.contains('is-open')) return;
    if (e.key === 'Escape') { setMenu(false); toggle.focus(); return; }
    if (e.key !== 'Tab') return;
    // Keep keyboard focus inside the overlay (toggle + menu links).
    const stops = [toggle, ...menuLinks];
    const first = stops[0], last = stops[stops.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  window.matchMedia('(min-width: 900px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* --- Scroll reveal (fade-up) --------------------------------------- */
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* --- Active nav link follows the section in view ------------------- */
  const navLinks = $$('.nav__links a');
  const sections = navLinks
    .map((a) => $(a.getAttribute('href')))
    .filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => {
          if (a.getAttribute('href') === '#' + entry.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => spy.observe(s));
  }

  /* --- Hero video: respect reduced motion & data saver --------------- */
  const heroVideo = $('.hero__video');
  if (heroVideo) {
    const saveData = navigator.connection && navigator.connection.saveData;
    if (reduceMotion.matches || saveData) {
      heroVideo.removeAttribute('autoplay');
      heroVideo.preload = 'none';
      heroVideo.pause();
    }
  }

  /* --- Custom cursor (mouse only, never on touch) -------------------- */
  const dot = $('.cursor');
  if (dot && finePointer.matches && !reduceMotion.matches) {
    let x = 0, y = 0, tx = 0, ty = 0, running = false;
    const interactive = 'a, button, summary, label, select, [data-cursor]';

    const loop = () => {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      requestAnimationFrame(loop);
    };

    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY;
      if (!running) {
        running = true; x = tx; y = ty;
        root.classList.add('has-cursor');
        dot.classList.add('is-on');
        requestAnimationFrame(loop);
      }
      const t = e.target;
      dot.classList.toggle('is-link', !!t.closest(interactive));
      dot.classList.toggle('is-text', !!t.closest('input, textarea, dialog'));
    }, { passive: true });
    root.addEventListener('mouseleave', () => dot.classList.remove('is-on'));
    root.addEventListener('mouseenter', () => { if (running) dot.classList.add('is-on'); });
  }

  /* [phase-2-js-insert] */
})();
