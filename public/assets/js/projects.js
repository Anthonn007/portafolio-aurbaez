(() => {
  'use strict';
  const form = document.querySelector('#project-filters');
  if (!form) return;
  const buttons = [...form.querySelectorAll('button[name="category"]')];
  const cards = [...document.querySelectorAll('.project-item')];
  const status = document.querySelector('#project-results');
  const empty = document.querySelector('#project-empty');
  function applyFilter(category) {
    const selected = buttons.some(button => button.value === category) ? category : 'all';
    let count = 0;
    cards.forEach(card => {
      card.hidden = selected !== 'all' && card.dataset.category !== selected;
      if (!card.hidden) count++;
    });
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.value === selected)));
    status.textContent = status.dataset.template.replace('{count}', String(count));
    empty.hidden = count > 0;
    return selected;
  }
  form.addEventListener('submit', event => {
    if (!event.submitter || event.submitter.name !== 'category') return;
    event.preventDefault();
    const category = applyFilter(event.submitter.value);
    const url = new URL(window.location.href);
    if (category === 'all') url.searchParams.delete('category');
    else url.searchParams.set('category', category);
    url.hash = 'proyectos';
    try { window.history.replaceState(null, '', url); } catch {}
  });
  function restoreFilter() {
    applyFilter(new URL(window.location.href).searchParams.get('category') || 'all');
  }
  window.addEventListener('popstate', restoreFilter);
  document.addEventListener('portfolio-language-change', restoreFilter);
  restoreFilter();
  form.hidden = false;
})();
