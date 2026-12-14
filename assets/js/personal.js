(() => {
  const name = document.querySelector('.name-heading');
  // Letter markup is rendered in HTML so its first animation never waits for JS.
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  // Pair the plain-language ambition with its research areas in both directions.
  const focusLinks = [...document.querySelectorAll('.slogan-focus, .interest-link')];
  const focusSurfaces = [...document.querySelectorAll('.slogan-focus, .interests li[data-focus-group]')];
  let hoveredGroup = null;
  function updateResearchFocus() {
    const focusedGroup = document.activeElement?.closest('a[data-focus-group]')?.dataset.focusGroup;
    const group = hoveredGroup || focusedGroup;
    focusSurfaces.forEach(element => element.classList.toggle('is-linked', Boolean(group) && element.dataset.focusGroup === group));
  }
  focusLinks.forEach(link => {
    link.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      hoveredGroup = link.dataset.focusGroup;
      updateResearchFocus();
    });
    link.addEventListener('pointerleave', () => { hoveredGroup = null; updateResearchFocus(); });
    link.addEventListener('focus', updateResearchFocus);
    link.addEventListener('blur', () => requestAnimationFrame(updateResearchFocus));
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const destination = document.getElementById(link.hash.slice(1));
      const focusTarget = destination?.matches('a') ? destination : destination?.querySelector('a');
      if (!focusTarget) return;
      event.preventDefault();
      hoveredGroup = null;
      focusTarget.focus({ preventScroll: true });
      const bounds = destination.getBoundingClientRect();
      const headerBottom = document.querySelector('.masthead').getBoundingClientRect().bottom;
      if (bounds.top < headerBottom + 20 || bounds.bottom > innerHeight - 24) {
        destination.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
      }
      updateResearchFocus();
    });
  });
  const portrait = document.querySelector('.portrait-frame');
  const inkLetters = [...document.querySelectorAll('.glyph-ink')];
  let nameFrame = 0;
  let portraitFrame = 0;
  let namePointer;
  let portraitPointer;
  function resetName() {
    cancelAnimationFrame(nameFrame);
    nameFrame = 0;
    inkLetters.forEach(letter => {
      letter.style.removeProperty('--letter-ink');
      letter.style.removeProperty('--letter-lift');
    });
  }
  function resetPortrait() {
    cancelAnimationFrame(portraitFrame);
    portraitFrame = 0;
    portrait?.style.removeProperty('--tilt-x');
    portrait?.style.removeProperty('--tilt-y');
  }
  name?.addEventListener('pointermove', event => {
    if (reducedMotion.matches || !finePointer.matches) return;
    namePointer = { x: event.clientX, y: event.clientY };
    if (nameFrame) return;
    nameFrame = requestAnimationFrame(() => {
      nameFrame = 0;
      // Read every box before changing styles: no read/write layout loop per letter.
      const boxes = inkLetters.map(letter => letter.getBoundingClientRect());
      inkLetters.forEach((letter, index) => {
        const bounds = boxes[index];
        const distance = Math.hypot(namePointer.x - bounds.left - bounds.width / 2,
          (namePointer.y - bounds.top - bounds.height / 2) * .65);
        const proximity = Math.max(0, 1 - distance / 115);
        const blend = (from, to) => Math.round(from + (to - from) * proximity);
        letter.style.setProperty('--letter-ink', `rgb(${blend(48,196)} ${blend(41,18)} ${blend(44,48)})`);
        letter.style.setProperty('--letter-lift', `${(-3 * proximity).toFixed(2)}px`);
      });
    });
  });
  name?.addEventListener('pointerleave', resetName);
  portrait?.addEventListener('pointermove', event => {
    if (reducedMotion.matches || !finePointer.matches) return;
    portraitPointer = { x: event.clientX, y: event.clientY };
    if (portraitFrame) return;
    portraitFrame = requestAnimationFrame(() => {
      portraitFrame = 0;
      const bounds = portrait.parentElement.getBoundingClientRect();
      const x = Math.max(-.5, Math.min(.5, (portraitPointer.x - bounds.left) / bounds.width - .5));
      const y = Math.max(-.5, Math.min(.5, (portraitPointer.y - bounds.top) / bounds.height - .5));
      portrait.style.setProperty('--tilt-x', `${(-y * 4).toFixed(2)}deg`);
      portrait.style.setProperty('--tilt-y', `${(x * 4).toFixed(2)}deg`);
    });
  });
  portrait?.addEventListener('pointerleave', resetPortrait);
  reducedMotion.addEventListener('change', () => { resetName(); resetPortrait(); });
  finePointer.addEventListener('change', () => { resetName(); resetPortrait(); });
  const replay = document.querySelector('.replay-intro');
  replay?.addEventListener('click', () => {
    if (reducedMotion.matches) return;
    resetName();
    resetPortrait();
    prepareSections();
    advance();
    // Replay the existing CSS timelines, including pseudo-elements, without a forced reflow.
    document.querySelectorAll('.sidebar, .intro').forEach(root => {
      root.getAnimations({ subtree: true }).forEach(animation => {
        if (!(animation instanceof CSSAnimation)) return;
        animation.currentTime = 0;
        animation.play();
      });
    });
  });
  let startStats;
  const stats = document.querySelector('.ac-stats');
  if (stats) {
    const status = document.querySelector('.ac-status');
    const counters = [...stats.querySelectorAll('[data-stat]')];
    const format = new Intl.NumberFormat('en-US');
    const values = counters.map(el => Number(el.textContent.replaceAll(',', '')));
    let started = false;
    let frame = 0;
    function render(progress = 1) {
      counters.forEach((el, i) => {
        const next = format.format(Math.round(values[i] * progress));
        if (next !== el.textContent) el.textContent = next;
      });
    }
    function countUp() {
      const begin = performance.now();
      function tick(now) {
        const t = Math.min(1, Math.max(0, (now - begin) / 950));
        render(1 - (1 - t) ** 3);
        frame = t < 1 ? requestAnimationFrame(tick) : 0;
      }
      frame = requestAnimationFrame(tick);
    }
    // Read the daily public snapshot without a server on GitHub Pages.
    const feeds = [
      ['https://api.github.com/repos/zhuoqinz/zhuoqinz.github.io/contents/ac-stats.json?ref=ac-stats', 'application/vnd.github.raw+json'],
      ['https://raw.githubusercontent.com/zhuoqinz/zhuoqinz.github.io/ac-stats/ac-stats.json', 'application/json']
    ];
    const storageKey = 'ac-daily-v1';
    const dateFormat = new Intl.DateTimeFormat('en-US', {
      year:'numeric', month:'short', day:'numeric', timeZone:'Asia/Shanghai'
    });
    function applySnapshot(data) {
      const next = counters.map(el => data[el.dataset.stat]);
      const checked = Date.parse(data.checked);
      if (!Number.isFinite(checked) || checked > Date.now() + 300000 ||
          !next.every(n => Number.isSafeInteger(n) && n > 0)) return false;
      if (checked < Date.parse(status.dateTime)) return false;
      values.splice(0, values.length, ...next);
      if (!frame) render();
      status.dateTime = data.checked;
      status.textContent = 'Updated ' + dateFormat.format(checked);
      status.title = new Date(checked).toLocaleString();
      return true;
    }
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) applySnapshot(JSON.parse(saved));
    } catch { /* Storage is optional. */ }
    let inFlight = false;
    let retryAfter = 0;
    async function refresh() {
      if (document.hidden || inFlight || Date.now() < retryAfter) return;
      inFlight = true;
      retryAfter = Date.now() + 300000;
      try {
        for (const [url, accept] of feeds) {
          try {
            const response = await fetch(url, {headers:{Accept:accept}, credentials:'omit',
              referrerPolicy:'no-referrer', signal:AbortSignal.timeout(6500)});
            if (!response.ok) continue;
            const data = await response.json();
            if (!applySnapshot(data)) continue;
            retryAfter = Date.now() + 3600000;
            try { localStorage.setItem(storageKey, JSON.stringify(data)); } catch {}
            break;
          } catch { /* Try the other GitHub host or keep the dated snapshot. */ }
        }
      } finally {
        inFlight = false;
      }
    }
    startStats = animate => {
      if (animate) { cancelAnimationFrame(frame); render(0); countUp(); }
      if (started) return;
      started = true;
      refresh();
      setInterval(refresh, 3600000);
      document.addEventListener('visibilitychange', refresh);
    };
  }

  // A single queue keeps headings, content and counters in reading order.
  // Navigation past a section skips its remaining delays.
  const steps = [...document.querySelectorAll(
    '.section-heading, #autoconference, .ac-totals, .news-list li, .publication-list > li, .content > .footer'
  )];
  let pending;
  let introEnd;
  let nextStep = 0;
  let wake;
  function advance() {
    clearTimeout(wake);
    const now = performance.now();
    while (pending.length) {
      const item = pending[0];
      const bounds = item.getBoundingClientRect();
      const skip = reducedMotion.matches || bounds.bottom <= 80 || item.matches(':focus-within');
      if (!skip) {
        if (bounds.top >= innerHeight) return;
        const opening = now < introEnd && name.getBoundingClientRect().bottom > 80;
        const wait = Math.max(nextStep, opening ? introEnd : 0) - now;
        if (wait > 0) {
          wake = setTimeout(advance, wait);
          return;
        }
      }
      pending.shift();
      item.classList.remove('reveal-pending');
      if (item.classList.contains('ac-totals')) startStats?.(!skip);
      if (skip) {
        nextStep = 0;
        continue;
      }
      item.classList.add('in-view');
      nextStep = now + (item.matches('.section-heading, #autoconference') ? 180 : 115);
    }
    revealObserver?.disconnect();
  }
  const revealObserver = 'IntersectionObserver' in window ?
    new IntersectionObserver(advance) : null;
  function prepareSections() {
    pending = steps.slice();
    introEnd = performance.now() + 1550;
    nextStep = 0;
    pending.forEach(item => {
      item.classList.remove('in-view');
      item.classList.add('reveal-pending');
      revealObserver?.observe(item);
    });
  }
  prepareSections();
  document.documentElement.classList.remove('preparing-sections');
  reducedMotion.addEventListener('change', advance);
  document.addEventListener('focusin', () => { if (pending.length) advance(); });
  const navLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  const sections = navLinks.map(link => document.querySelector(link.hash));
  const progress = document.querySelector('.reading-progress');
  let scheduled = false;
  let activeId;
  function update() {
    const viewportHeight = window.innerHeight;
    const scrollTop = window.scrollY;
    const documentHeight = document.documentElement.scrollHeight;
    const threshold = viewportHeight * .35;
    let active = sections[0];
    sections.forEach(section => { if (section.getBoundingClientRect().top <= threshold) active = section; });
    if (scrollTop + viewportHeight >= documentHeight - 3) active = sections[sections.length - 1];
    // Complete all geometry reads before writing navigation/progress styles.
    if (active.id !== activeId) {
      activeId = active.id;
      navLinks.forEach(link => {
        if (link.hash === '#' + activeId) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    const distance = documentHeight - viewportHeight;
    progress.style.transform = `scaleX(${distance > 0 ? Math.min(1, Math.max(0, scrollTop / distance)) : 0})`;
    if (pending.length) advance();
    scheduled = false;
  }
  function schedule() { if (!scheduled) { scheduled = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  update();
})();
