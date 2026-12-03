(() => {
  'use strict';
  const root = document.documentElement;
  let theme;
  try { theme = localStorage.getItem('portfolio-theme'); } catch {}
  root.dataset.theme = ['light', 'dark'].includes(theme)
    ? theme
    : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  root.classList.add('js');
})();
