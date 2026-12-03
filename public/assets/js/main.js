(() => {
  'use strict';
  const root = document.documentElement;
  document.querySelector('#copyright-year').textContent = String(new Date().getFullYear());
  const themeButton = document.querySelector('#theme-toggle');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = null;
  try {
    const saved = localStorage.getItem('portfolio-theme');
    if (saved === 'light' || saved === 'dark') preference = saved;
  } catch {}
  function applyTheme(theme) {
    root.dataset.theme = theme;
    const dark = theme === 'dark';
    themeButton.textContent = dark ? '☀ ' + themeButton.dataset.lightLabel : '☾ ' + themeButton.dataset.darkLabel;
    themeButton.setAttribute('aria-label', dark ? themeButton.dataset.lightAction : themeButton.dataset.darkAction);
  }
  applyTheme(preference || (systemTheme.matches ? 'dark' : 'light'));
  document.addEventListener('portfolio-language-change', () => applyTheme(root.dataset.theme));
  themeButton.hidden = false;
  themeButton.addEventListener('click', () => {
    preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(preference);
    try { localStorage.setItem('portfolio-theme', preference); } catch {}
  });
  systemTheme.addEventListener('change', event => {
    if (!preference) applyTheme(event.matches ? 'dark' : 'light');
  });
  window.addEventListener('storage', event => {
    if (event.key !== 'portfolio-theme' && event.key !== null) return;
    preference = ['light', 'dark'].includes(event.newValue) ? event.newValue : null;
    applyTheme(preference || (systemTheme.matches ? 'dark' : 'light'));
  });

  const sidebar = document.querySelector('#sidebar');
  const opener = document.querySelector('#menu-open');
  const closer = document.querySelector('#menu-close');
  const backdrop = document.querySelector('.menu-backdrop');
  const main = document.querySelector('main');
  const header = document.querySelector('.mobile-header');
  const skipLink = document.querySelector('.skip-link');
  const mobile = window.matchMedia('(max-width: 900px)');
  let opened = false;
  function setMenu(next, restoreFocus = true) {
    opened = mobile.matches && next;
    sidebar.classList.toggle('open', opened);
    document.body.classList.toggle('menu-is-open', opened);
    opener.setAttribute('aria-expanded', String(opened));
    backdrop.hidden = !opened;
    sidebar.inert = mobile.matches && !opened;
    main.inert = opened;
    header.inert = opened;
    skipLink.inert = opened;
    if (opened) {
      sidebar.setAttribute('role', 'dialog');
      sidebar.setAttribute('aria-modal', 'true');
      closer.focus();
    } else {
      sidebar.removeAttribute('role');
      sidebar.removeAttribute('aria-modal');
      if (restoreFocus && mobile.matches) opener.focus();
    }
  }
  opener.addEventListener('click', () => setMenu(true));
  closer.addEventListener('click', () => setMenu(false));
  backdrop.addEventListener('click', () => setMenu(false));
  document.addEventListener('keydown', event => {
    if (!opened) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setMenu(false);
    }
    if (event.key === 'Tab') {
      const focusable = [...sidebar.querySelectorAll('a[href], button:not([hidden]), select')];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    }
  });
  mobile.addEventListener('change', () => {
    const focused = document.activeElement;
    setMenu(false, false);
    if (mobile.matches && sidebar.contains(focused)) opener.focus();
    else if (!mobile.matches && (focused === closer || focused === opener)) sidebar.querySelector('nav a').focus();
  });
  setMenu(false, false);

  const links = [...sidebar.querySelectorAll('nav a')];
  const sections = [...document.querySelectorAll('main section[id]')];
  function highlight(id) {
    links.forEach(link => {
      const active = link.hash === '#' + id;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  links.forEach(link => link.addEventListener('click', () => {
    const target = document.getElementById(link.hash.slice(1));
    if (mobile.matches) setMenu(false, false);
    if (target) { target.focus({ preventScroll: true }); highlight(target.id); }
  }));
  let scheduled = false;
  function updateActive() {
    scheduled = false;
    const threshold = mobile.matches ? 110 : 80;
    let active = sections[0];
    sections.forEach(section => {
      if (section.getBoundingClientRect().top <= threshold) active = section;
    });
    if (Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 2) active = sections[sections.length - 1];
    highlight(active.id);
  }
  function scheduleActive() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(updateActive); }
  }
  window.addEventListener('scroll', scheduleActive, { passive: true });
  window.addEventListener('resize', scheduleActive);
  window.addEventListener('hashchange', scheduleActive);
  updateActive();
})();
