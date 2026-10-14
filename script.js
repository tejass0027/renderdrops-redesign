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

  /* --- Active nav link: exactly one at a time ------------------------------
     The active section is the last one whose top has passed a line 40% down the viewport. Hero (nothing past the line yet)
     = no active link; bottom of the page = the last section (Contact). The same state is applied to the mobile menu. */
  const navAnchors = $$('.nav__links a');
  const spyLinks = [...navAnchors, ...menuLinks];
  const spySections = navAnchors.map((a) => $(a.getAttribute('href'))).filter(Boolean); // same order as on the page
  let activeId = null, spyQueued = false;
  const setActive = (id) => {
    if (id === activeId) return;
    activeId = id;
    spyLinks.forEach((a) => { a.classList.remove('is-active'); a.removeAttribute('aria-current'); }); // clear all first
    if (!id) return;
    spyLinks.forEach((a) => {
      if (a.getAttribute('href') !== '#' + id) return;
      a.classList.add('is-active');
      a.setAttribute('aria-current', 'true');
    });
  };
  const runSpy = () => {
    spyQueued = false;
    if (!spySections.length) return;
    if (window.innerHeight + window.scrollY >= root.scrollHeight - 2) return setActive(spySections[spySections.length - 1].id);
    const line = window.innerHeight * 0.4;
    let current = null;
    spySections.forEach((s) => { if (s.getBoundingClientRect().top <= line) current = s.id; });
    setActive(current);
  };
  const queueSpy = () => { if (!spyQueued) { spyQueued = true; requestAnimationFrame(runSpy); } };
  window.addEventListener('scroll', queueSpy, { passive: true });
  window.addEventListener('resize', queueSpy);
  window.addEventListener('load', queueSpy);
  runSpy();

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

  /* --- Stats: count up once, when they scroll into view ----------------------
     The real values (10K+, 4, 48H, 04, 20, 48H) are already in the HTML, so search engines, link previews, no-JS visitors
     and reduced-motion users all see them. Only when a stat is on screen do we reset it to 0 and count to data-count
     (data-suffix after it, data-pad zero-pads). Screen readers keep hearing the real number during the count. */
  const counters = $$('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !reduceMotion.matches) {
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const countUp = (el, delay) => {
      const end = Number(el.dataset.count), suffix = el.dataset.suffix || '', pad = Number(el.dataset.pad) || 0;
      const real = el.textContent;
      const fmt = (n) => String(n).padStart(pad, '0') + suffix;
      const shown = document.createElement('i'); // <i>, not <span>: the stat styles target spans
      shown.setAttribute('aria-hidden', 'true');
      shown.style.fontStyle = 'normal';
      shown.textContent = fmt(0);
      const spoken = document.createElement('i');
      spoken.className = 'sr-only';
      spoken.textContent = real;
      el.textContent = '';
      el.append(shown, spoken);
      setTimeout(() => {
        const t0 = performance.now(), duration = 1500;
        const step = (now) => {
          const p = Math.min(1, (now - t0) / duration);
          shown.textContent = fmt(Math.round(end * easeOut(p)));
          if (p < 1) requestAnimationFrame(step);
          else el.textContent = real; // back to plain text
        };
        requestAnimationFrame(step);
      }, delay);
    };
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        seen.unobserve(entry.target);
        // hero stats fade in via CSS (~1.15 s + 130 ms each): start counting as they appear
        const heroIndex = $$('.hero__stats strong[data-count]').indexOf(entry.target);
        const intro = heroIndex >= 0 && performance.now() < 2500; // still in the hero's opening sequence
        countUp(entry.target, intro ? 1150 + heroIndex * 130 : 0);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => seen.observe(el));
  }

  /* --- Hero: pause the live background (CSS spotlights + sparks) while the hero is off screen ---- */
  const heroSection = $('.hero');
  if (heroSection && 'IntersectionObserver' in window && !reduceMotion.matches) {
    new IntersectionObserver(([e]) => heroSection.classList.toggle('is-away', !e.isIntersecting)).observe(heroSection);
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
    const desktop = window.matchMedia('(min-width: 1100px)');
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

    // Previous / next arrows on the photo card (desktop). Focus moves with the card so the arrows can be pressed repeatedly.
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.service__step');
      if (!btn) return;
      const dir = Number(btn.dataset.step);
      const current = services.findIndex((s) => s.classList.contains('is-open'));
      const target = services[(current + dir + services.length) % services.length];
      activate(target);
      const same = $(`.service__step[data-step="${dir}"]`, target);
      if (same) same.focus({ preventScroll: true });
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
