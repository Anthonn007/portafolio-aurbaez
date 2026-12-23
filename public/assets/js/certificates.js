/* global portfolioCatalog */
(() => {
  'use strict';
  const dialog = document.getElementById('certificates-dialog');
  const open = document.getElementById('certificates-open');
  const list = document.getElementById('certificate-list');
  const empty = document.getElementById('certificates-empty');

  if (!dialog || typeof dialog.showModal !== 'function') return;

  function render() {
    const language = document.documentElement.lang;
    const certificates = [
      ...(portfolioCatalog.sections?.['sobre-mi']?.certificates || []),
      ...(portfolioCatalog.localCertificates || []),
    ];
    const entries = certificates.map(certificate => {
      const item = document.createElement('li');
      const title = document.createElement('h3');
      title.textContent = certificate.title[language] || certificate.title.es || certificate.title.en;
      item.append(title);
      
      if (certificate.issuer) {
        const issuer = document.createElement('p');
        issuer.textContent = certificate.issuer;
        item.append(issuer);
      }

      if (certificate.url) {
        const link = document.createElement('a');
        link.href = certificate.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = language === 'en' ? 'View certificate ↗' : 'Ver certificado ↗';
        item.append(link);
      }
      return item;
    });
    list.replaceChildren(...entries);
    list.hidden = !entries.length;
    empty.hidden = Boolean(entries.length);
  }

  open.addEventListener('click', () => {
    render();
    dialog.showModal();
  });
  dialog.addEventListener('close', () => { if (!dialog.open) open.focus(); });
  document.addEventListener('portfolio-language-change', render);
  document.addEventListener('portfolio-certificates-change', render);
  open.hidden = false;
  render();
})();
