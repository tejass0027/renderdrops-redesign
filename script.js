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

  /* --- Anchor jumps: land exactly on the section -----------------------
     Below-the-fold sections use content-visibility, so their height is only an estimate until they render. After a
     smooth scroll to an in-page link finishes, nudge the page if the target ended up off (usually 0-1 times). */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    const id = link && link.getAttribute('href').slice(1);
    const target = id && document.getElementById(id);
    if (!target) return;
    let done = false, userScrolled = false, tries = 0;
    const stop = () => { userScrolled = true; };
    const align = () => {
      if (userScrolled || tries++ > 2) return finish();
      const pad = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
      if (Math.abs(target.getBoundingClientRect().top - pad) > 6) {
        target.scrollIntoView({ behavior: 'instant', block: 'start' });
        setTimeout(align, 150);
      } else finish();
    };
    const finish = () => { done = true; ['wheel', 'touchstart', 'keydown'].forEach((t) => removeEventListener(t, stop)); };
    ['wheel', 'touchstart', 'keydown'].forEach((t) => addEventListener(t, stop, { passive: true, once: true }));
    setTimeout(() => { if (!done) align(); }, 1100);
  });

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

  /* --- Hero: stats count up --------------------------------------------
     The real values live in the HTML (SEO, no-JS, reduced motion). We reset them to 0 right away, before the CSS
     fade-in reveals them (~1.15 s in), then count up to the real number. */
  if (!reduceMotion.matches) {
    const easeOut = (t) => 1 - Math.pow(1 - t, 4);
    $$('.hero__stats strong[data-count]').forEach((el, i) => {
      const end = Number(el.dataset.count), suffix = el.dataset.suffix || '';
      el.textContent = '0' + suffix;
      setTimeout(() => {
        const t0 = performance.now(), duration = 1600;
        const step = (now) => {
          const p = Math.min(1, (now - t0) / duration);
          el.textContent = Math.round(end * easeOut(p)) + suffix;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, 1150 + i * 130);
    });
  }

  /* --- Hero: live background. Floating light particles on a canvas ------
     Paused whenever the hero is off screen or the tab is hidden; not created at all for reduced motion. */
  const sparks = $('.hero__sparks');
  const heroSection = $('.hero');
  if (sparks && heroSection && !reduceMotion.matches) {
    const ctx = sparks.getContext('2d');
    const COLORS = ['255,255,255', '255,238,214', '255,255,255', '227,38,47'];
    let w = 0, h = 0, parts = [], raf = 0, last = 0, onScreen = true;

    const make = (anywhere) => ({
      x: Math.random() * w, y: anywhere ? Math.random() * h : h + 8,
      r: 0.6 + Math.random() * 1.9, vy: 9 + Math.random() * 26,
      amp: 6 + Math.random() * 16, ph: Math.random() * 6.283, sp: 0.3 + Math.random() * 0.7,
      tw: Math.random() * 6.283, a: 0.28 + Math.random() * 0.55, c: COLORS[(Math.random() * COLORS.length) | 0],
    });
    const resize = () => {
      const box = heroSection.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = box.width; h = box.height;
      sparks.width = Math.round(w * dpr); sparks.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      parts = Array.from({ length: Math.round(Math.min(70, Math.max(24, (w * h) / 22000))) }, () => make(true));
    };
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.y -= p.vy * dt; p.ph += p.sp * dt; p.tw += dt * 1.6;
        if (p.y < -10) Object.assign(p, make(false));
        const x = p.x + Math.sin(p.ph) * p.amp;
        // fade in near the bottom, out near the top, and twinkle
        const edge = Math.min(1, p.y / (h * 0.22), (h - p.y) / (h * 0.1));
        const a = p.a * (0.55 + 0.45 * Math.sin(p.tw)) * Math.max(0, edge);
        ctx.fillStyle = `rgba(${p.c},${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, 6.283); ctx.fill();
        if (p.r > 1.5) { // soft halo on the bigger ones
          ctx.fillStyle = `rgba(${p.c},${(a * 0.16).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(x, p.y, p.r * 3.4, 0, 6.283); ctx.fill();
        }
      }
    };
    const start = () => { if (!raf && onScreen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    const boot = () => {
      resize();
      if ('ResizeObserver' in window) {
        let t = 0;
        new ResizeObserver(() => { clearTimeout(t); t = setTimeout(resize, 150); }).observe(heroSection);
      }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([e]) => {
          onScreen = e.isIntersecting;
          heroSection.classList.toggle('is-away', !onScreen); // also pauses the CSS spotlights
          onScreen ? start() : stop();
        }).observe(heroSection);
      }
      document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
      start();
    };
    // Start after the page has loaded so it never competes with first paint.
    if (document.readyState === 'complete') setTimeout(boot, 500);
    else window.addEventListener('load', () => setTimeout(boot, 500), { once: true });
  }

  /* --- Hero: gentle mouse parallax on the background (mouse only) ------- */
  const hero = $('.hero'), heroMedia = $('.hero__media');
  if (hero && heroMedia && finePointer.matches && !reduceMotion.matches) {
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const tick = () => {
      x += (tx - x) * 0.07; y += (ty - y) * 0.07;
      heroMedia.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(1.06)`;
      raf = (Math.abs(tx - x) > 0.05 || Math.abs(ty - y) > 0.05) ? requestAnimationFrame(tick) : 0;
    };
    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * -28;
      ty = ((e.clientY - r.top) / r.height - 0.5) * -18;
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(tick); });
  }

  /* --- Custom cursor: a red arrow, mouse only, never on touch -------- */
  const pointer = $('.cursor');
  if (pointer && finePointer.matches && !reduceMotion.matches) {
    let shown = false;
    const interactive = 'a, button, summary, label, select, [data-cursor]';

    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      // No easing: the arrow's tip must sit exactly where clicks will land.
      pointer.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      if (!shown) {
        shown = true;
        root.classList.add('has-cursor');
        pointer.classList.add('is-on');
      }
      const t = e.target;
      pointer.classList.toggle('is-link', !!t.closest(interactive));
      pointer.classList.toggle('is-text', !!t.closest('input, textarea, select, dialog'));
    }, { passive: true });
    root.addEventListener('mouseleave', () => pointer.classList.remove('is-on'));
    root.addEventListener('mouseenter', () => { if (shown) pointer.classList.add('is-on'); });
  }

  /* --- Contact pre-select (used by service "Brief us" links + modal CTA) -- */
  const preselectService = (value) => {
    const select = $('#service');
    if (!select || !value) return;
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    select.classList.remove('is-prefilled');
    void select.offsetWidth; // restart the highlight animation
    select.classList.add('is-prefilled');
  };
  $$('[data-brief-link]').forEach((a) => {
    a.addEventListener('click', () => preselectService(a.dataset.briefLink));
  });

  /* --- Work: category filter with fade transition -------------------- */
  const grid = $('[data-work-grid]');
  const cards = grid ? $$('.work-card', grid) : [];
  if (grid) {
    const buttons = $$('.filter');
    const status = $('[data-filter-status]');
    const names = { all: 'all projects', design: 'Design', vfx: 'VFX & Video', photo: 'Photography', pr: 'PR & Event' };
    let timer = 0;

    const applyFilter = (key) => {
      buttons.forEach((b) => {
        const on = b.dataset.filter === key;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      const show = cards.filter((c) => key === 'all' || c.dataset.category === key);

      // 1) fade out everything currently visible, 2) re-layout, 3) fade the matches back in
      cards.forEach((c) => { if (!c.hidden) c.classList.add('is-out'); });
      clearTimeout(timer);
      timer = setTimeout(() => {
        cards.forEach((c) => { c.hidden = !show.includes(c); });
        grid.classList.toggle('is-filtered', key !== 'all');
        grid.dataset.count = String(show.length);
        void grid.offsetWidth; // flush layout so the fade-in actually transitions
        requestAnimationFrame(() => show.forEach((c) => c.classList.remove('is-out')));
      }, reduceMotion.matches ? 0 : 300);

      status.textContent = `Showing ${show.length} ${show.length === 1 ? 'project' : 'projects'}: ${names[key]}.`;
    };
    buttons.forEach((b) => b.addEventListener('click', () => applyFilter(b.dataset.filter)));
  }

  /* --- Work: project modal (native <dialog>) ------------------------- */
  const modal = $('#project-modal');
  if (modal && typeof modal.showModal === 'function') {
    const el = (name) => $(`[data-modal-${name}]`, modal);
    const mImg = el('img'), mTag = el('tag'), mYear = el('year'), mTitle = el('title');
    const mDesc = el('desc'), mMetric = el('metric'), mVideo = el('video'), mCta = el('cta');
    const slotDefault = mVideo.innerHTML;
    const categoryToService = { design: 'Graphic Design', vfx: 'VFX & Video', photo: 'Photography', pr: 'PR & Event Media' };
    let activeService = '';

    const openProject = (card) => {
      const thumb = $('img', card);
      mImg.src = card.dataset.large || thumb.currentSrc || thumb.src;
      mImg.alt = thumb.alt;
      mTag.textContent = $('.tag', card).textContent;
      const year = $('.year', card);
      mYear.textContent = year ? year.textContent : '';
      mTitle.textContent = $('.work-card__open', card).textContent;
      mDesc.textContent = $('.work-card__desc', card).textContent;
      mMetric.textContent = $('.work-card__metric', card).textContent;
      activeService = categoryToService[card.dataset.category] || '';

      const src = (card.dataset.video || '').trim();
      mVideo.innerHTML = slotDefault;
      if (/^https:\/\//i.test(src)) {
        const frame = document.createElement('iframe');
        frame.src = src;
        frame.title = `${mTitle.textContent} — video`;
        frame.loading = 'lazy';
        frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        frame.allowFullscreen = true;
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        mVideo.replaceChildren(frame);
      }
      modal.querySelector('.modal__panel').scrollTop = 0;
      root.classList.add('modal-open');
      modal.showModal();
    };
    const closeProject = () => { root.classList.remove('modal-open'); if (modal.open) modal.close(); };

    $$('.work-card__open').forEach((btn) => {
      btn.addEventListener('click', () => openProject(btn.closest('.work-card')));
    });
    $$('[data-modal-close]', modal).forEach((b) => b.addEventListener('click', closeProject));
    mCta.addEventListener('click', () => { preselectService(activeService); closeProject(); });
    modal.addEventListener('click', (e) => { if (e.target === modal) closeProject(); }); // click on backdrop
    modal.addEventListener('close', () => { root.classList.remove('modal-open'); mVideo.innerHTML = slotDefault; });
  }

  /* --- Services: a selector on desktop, an accordion on small screens ---
     Same markup both ways. One service is open at a time; the open one is the card on the right (desktop)
     or the expanded item (mobile). Without JS every panel is simply visible. */
  const services = $$('.service');
  if (services.length) {
    const desktop = window.matchMedia('(min-width: 900px)');
    let hoverTimer = 0;

    const setOpen = (item, open) => {
      item.classList.toggle('is-open', open);
      $('.service__toggle', item).setAttribute('aria-expanded', String(open));
    };
    const activate = (item) => services.forEach((other) => setOpen(other, other === item));

    services.forEach((item) => {
      const toggle = $('.service__toggle', item);
      toggle.addEventListener('click', () => {
        if (desktop.matches) { activate(item); return; }                 // desktop: always one open
        const willOpen = !item.classList.contains('is-open');           // mobile: tap again to close
        services.forEach((other) => setOpen(other, other === item && willOpen));
      });
      // Desktop: hovering or tabbing to a title previews it (short delay so sweeping the mouse across doesn't flicker).
      toggle.addEventListener('pointerenter', (e) => {
        if (!desktop.matches || e.pointerType !== 'mouse') return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => activate(item), 90);
      });
      toggle.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
      toggle.addEventListener('focus', () => { if (desktop.matches) activate(item); });
    });

    activate(services[0]); // first service open to start with, on every screen size
    desktop.addEventListener('change', () => {
      if (desktop.matches && !services.some((s) => s.classList.contains('is-open'))) activate(services[0]);
    });
  }

  /* --- Contact form: inline validation, loading + success states ----- */
  const form = $('#contact-form');
  if (form) {
    form.noValidate = true; // we show our own inline messages (native validation still works without JS)

    const submitBtn = $('[data-submit]', form);
    const label = $('.btn__label', submitBtn);
    const statusEl = $('[data-form-status]', form);
    const success = $('[data-form-success]');
    const endpoint = form.getAttribute('action') || '';
    const isDemo = endpoint.includes('YOUR_FORM_ID'); // Formspree ID not set yet → simulate success

    const rules = {
      name: (v) => v.trim().length >= 2 || 'Please tell us your name.',
      email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Enter a valid email so we can reply.',
      idea: (v) => v.trim().length >= 10 || 'Tell us a little more. A sentence or two is plenty.',
    };
    const fieldFor = (name) => form.elements[name];
    const errorFor = (name) => $(`#${name}-error`, form);

    const validate = (name) => {
      const input = fieldFor(name);
      const result = rules[name](input.value);
      const message = result === true ? '' : result;
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      errorFor(name).textContent = message;
      return !message;
    };

    Object.keys(rules).forEach((name) => {
      const input = fieldFor(name);
      input.addEventListener('blur', () => { if (input.value || input.getAttribute('aria-invalid')) validate(name); });
      input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true') validate(name); });
    });

    const setLoading = (on) => {
      submitBtn.classList.toggle('is-loading', on);
      submitBtn.setAttribute('aria-busy', String(on));
      submitBtn.disabled = on;
      label.textContent = on ? 'Sending…' : 'Send brief';
    };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    const showSuccess = () => {
      form.hidden = true;
      success.hidden = false;
      success.focus({ preventScroll: true });
      success.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      statusEl.textContent = '';
      const results = Object.keys(rules).map(validate);
      if (results.includes(false)) {
        const firstBad = Object.keys(rules).find((n) => fieldFor(n).getAttribute('aria-invalid') === 'true');
        fieldFor(firstBad).focus();
        return;
      }
      if (form.elements._gotcha && form.elements._gotcha.value) { showSuccess(); return; } // bot: pretend it worked

      setLoading(true);
      try {
        if (isDemo) {
          console.warn('[RenderDrops] Formspree ID not set: demo mode, nothing was sent. See the comment above the form in index.html.');
          await wait(1400);
        } else {
          const res = await fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
          if (!res.ok) throw new Error('bad response');
        }
        showSuccess();
        form.reset();
      } catch (err) {
        statusEl.textContent = 'Something went wrong sending your brief. Please try again, or email hello@renderdrops.in directly.';
      } finally {
        setLoading(false);
      }
    });

    $('[data-form-reset]').addEventListener('click', () => {
      success.hidden = true;
      form.hidden = false;
      Object.keys(rules).forEach((n) => { fieldFor(n).removeAttribute('aria-invalid'); errorFor(n).textContent = ''; });
      fieldFor('name').focus();
    });
  }

})();
