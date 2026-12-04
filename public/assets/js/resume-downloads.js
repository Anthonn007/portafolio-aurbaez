/* global portfolioCatalog */
(() => {
  'use strict';
  const dialog = document.getElementById('resume-dialog');
  const open = document.getElementById('resume-open');
  if (typeof dialog.showModal !== 'function') return;

  const options = document.querySelectorAll('#resume-options [data-resume]');
  function update() {
    for (const option of options) {
      const available = Boolean(portfolioCatalog.resumes?.[option.dataset.resume]);
      option.querySelector('a').hidden = !available;
      option.querySelector('span').hidden = available;
    }
  }
  open.addEventListener('click', () => {
    update();
    dialog.showModal();
  });
  dialog.addEventListener('close', () => { if (!dialog.open) open.focus(); });
  open.hidden = false;
  document.addEventListener('portfolio-resumes-change', update);
  update();
})();
