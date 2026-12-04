(() => {
  'use strict';
  const form = document.querySelector('#project-filters');
  if (!form) return;
  const buttons = [...form.querySelectorAll('button[name="category"]')];
  const grid = document.querySelector('#project-grid');
  const cards = [...grid.querySelectorAll('.project-item')];
  const catalog = document.querySelector('#project-catalog-dialog');
  const openCatalog = document.querySelector('#project-catalog-open');
  const catalogContent = catalog.querySelector('.project-preview-content');
  const limit = 3;
  const hasCatalog = typeof catalog.showModal === 'function';
  const status = document.querySelector('#project-results');
  const empty = document.querySelector('#project-empty');
  const catalogForm = document.querySelector('#project-catalog-filters');
  const catalogButtons = buttons.map(button => button.cloneNode(true));
  catalogForm.append(...catalogButtons);
  const catalogElements = [status, empty, grid];
  let catalogCategory = 'all';

  function applyFilter(category) {
    const selected = buttons.some(button => button.value === category) ? category : 'all';
    let count = 0;
    cards.forEach(card => {
      const matches = selected === 'all' || card.dataset.category === selected;
      if (matches) count++;
      card.hidden = !matches || (hasCatalog && !catalog.open && count > limit);
    });
    const activeButtons = catalog.open ? catalogButtons : buttons;
    activeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.value === selected)));
    status.textContent = status.dataset.template.replace('{count}', String(count));
    empty.hidden = count > 0;
    if (!catalog.open) openCatalog.hidden = !hasCatalog || count <= limit;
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
  catalogForm.addEventListener('submit', event => {
    if (event.submitter?.name !== 'category') return;
    event.preventDefault();
    catalogCategory = applyFilter(event.submitter.value);
  });
  function restoreFilter() {
    catalogButtons.forEach((button, index) => { button.textContent = buttons[index].textContent; });
    const category = catalog.open ? catalogCategory : new URL(window.location.href).searchParams.get('category');
    applyFilter(category || 'all');
  }
  openCatalog.addEventListener('click', () => {
    catalogContent.append(...catalogElements);
    catalogCategory = 'all';
    catalog.showModal();
    restoreFilter();
  });
  catalog.addEventListener('close', () => {
    openCatalog.parentElement.before(...catalogElements);
    restoreFilter();
    openCatalog.focus();
  });
  window.addEventListener('popstate', restoreFilter);
  document.addEventListener('portfolio-language-change', restoreFilter);
  restoreFilter();
  form.hidden = false;
})();
