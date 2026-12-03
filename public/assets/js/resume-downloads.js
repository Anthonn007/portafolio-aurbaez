/* global portfolioCatalog */
(() => {
  'use strict';
  const options = document.querySelectorAll('#resume-options [data-resume]');
  function update() {
    for (const option of options) {
      const available = Boolean(portfolioCatalog.resumes?.[option.dataset.resume]);
      option.querySelector('a').hidden = !available;
      option.querySelector('span').hidden = available;
    }
  }
  document.addEventListener('portfolio-resumes-change', update);
  update();
})();
