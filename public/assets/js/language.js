(() => {
  'use strict';
  const root = document.documentElement;
  const toggle = document.querySelector('#language-toggle');
  if (!toggle) return;
  const preference = 'portfolio-lang';
  const supported = value => value === 'es' || value === 'en';
  const translations = [];

  for (const element of document.querySelectorAll('*')) {
    const textNodes = [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE && node.data.trim());
    for (const { name, value } of element.attributes) {
      if (!name.startsWith('data-en-')) continue;
      const target = name.slice('data-en-'.length);
      if (target.startsWith('text-')) {
        const text = textNodes[Number(target.slice('text-'.length))];
        if (text) translations.push({ es: text.data, en: value, update: translated => { text.data = translated; } });
      } else {
        translations.push({ es: element.getAttribute(target), en: value,
          update: translated => element.setAttribute(target, translated) });
      }
    }
  }

  function apply(language) {
    if (language !== root.lang) {
      for (const entry of translations) entry.update(entry[language]);
      root.lang = language;
      document.dispatchEvent(new Event('portfolio-language-change'));
    }
    const spanish = language === 'es';
    toggle.textContent = spanish ? 'English' : 'Español';
    toggle.lang = spanish ? 'en' : 'es';
    toggle.setAttribute('aria-label', spanish ? 'Switch to English' : 'Cambiar a español');
  }

  function save(language) {
    try { localStorage.setItem(preference, language); } catch {}
  }

  function restore() {
    const requested = new URL(location.href).searchParams.get('lang');
    if (supported(requested)) {
      save(requested);
      apply(requested);
      return;
    }
    let saved;
    try { saved = localStorage.getItem(preference); } catch {}
    apply(supported(saved) ? saved : 'es');
  }

  toggle.addEventListener('click', () => {
    const next = root.lang === 'es' ? 'en' : 'es';
    save(next);
    const url = new URL(location.href);
    url.searchParams.set('lang', next);
    try { history.replaceState(history.state, '', url); } catch {}
    apply(next);
  });
  window.addEventListener('popstate', restore);
  restore();
  toggle.hidden = false;
})();
