const portfolioContent = (() => {
  'use strict';
  const section = id => document.getElementById(id);
  const directText = element => [...element.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.data.trim());
  function pair(element) {
    const es = directText(element)?.data.trim() || '';
    return { es, en: element.getAttribute('data-en-text-0')?.trim() || es };
  }
  function paragraphs(elements) {
    const texts = [...elements].map(pair);
    return Object.fromEntries(['es', 'en'].map(lang => [lang, texts.map(text => text[lang]).join('\n\n')]));
  }
  const hero = section('inicio');
  const about = section('sobre-mi');
  const skills = section('habilidades');
  const services = section('servicios');
  const contact = section('contacto');
  const technologies = skills.querySelector('.technology-groups');
  const technologyGroups = [
    ['languages', 'Lenguajes', 'Languages', ['HTML5', 'HTML', 'CSS3', 'CSS', 'JavaScript', 'C#', 'Dart', 'PHP']],
    ['frameworks', 'Frameworks', 'Frameworks', ['Flutter', 'Bootstrap']],
    ['databases', 'Bases de datos', 'Databases', ['SQL Server', 'MySQL']],
    ['runtimes', 'Entornos de ejecución', 'Runtimes', ['Node.js', 'NodeJS']],
    ['other', 'Otras herramientas', 'Other tools', []],
  ];

  const technologyLogos = new Map([
    ['html', 'html5'], ['html5', 'html5'], ['css', 'css3'], ['css3', 'css3'],
    ['javascript', 'javascript'], ['c#', 'csharp'], ['dart', 'dart'], ['php', 'php'],
    ['flutter', 'flutter'], ['bootstrap', 'bootstrap'], ['sql server', 'microsoftsqlserver'],
    ['mysql', 'mysql'], ['node.js', 'nodejs'], ['nodejs', 'nodejs'],
  ]);

  function technologyLogo(title) {
    const slug = Object.values(title).map(name => technologyLogos.get(name.trim().toLowerCase())).find(Boolean);
    return slug ? 'public/assets/img/technologies/' + slug + '.svg' : '';
  }

  function technologyCategory(item) {
    if (technologyGroups.some(([key]) => key === item.category)) return item.category;
    const names = Object.values(item.title).map(name => name.toLowerCase());
    return technologyGroups.find(([, , , known]) => known.some(name => names.includes(name.toLowerCase())))?.[0] || 'other';
  }
  const serviceGrid = services.querySelector('.service-grid');
  const contactLink = contact.querySelector('a[href^="mailto:"]');
  const aboutTitle = section('about-title');
  const aboutContent = [...about.querySelectorAll(':scope > p:not(.eyebrow)')];
  const defaults = {
    inicio: {
      title: pair(section('hero-title')), secondary: pair(hero.querySelector('.hero-secondary')),
      greeting: pair(hero.querySelector('.hero-content .eyebrow')), intro: pair(hero.querySelector('.lead')),
    },
    'sobre-mi': { title: pair(aboutTitle), body: paragraphs(aboutContent) },
    habilidades: {
      title: pair(section('skills-title')),
      items: [...technologies.querySelectorAll('.technology-card')].map(item => ({
        title: pair(item.querySelector('h4')), description: {},
        icon: item.querySelector('.technology-icon').textContent,
        category: item.closest('[data-technology-category]')?.dataset.technologyCategory,
      })),
    },
    servicios: { title: pair(section('services-title')), items: [...serviceGrid.children].map(item => ({
      title: pair(item.querySelector('h3')), description: pair(item.querySelector('p')),
    })) },
    contacto: {
      title: pair(section('contact-title')), body: pair(contact.querySelector('p:not(.eyebrow)')),
      email: contactLink?.getAttribute('href').slice('mailto:'.length) || '',
    },
  };
  let custom = {};

  function localized(value) {
    return value?.[document.documentElement.lang] || value?.es || value?.en || '';
  }

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function render(id) {
    const data = custom[id];
    if (!data) return;
    const text = (node, value) => { node.textContent = localized(value); };
    const setDirect = (node, value) => {
      const target = [...node.childNodes].find(child => child.nodeType === Node.TEXT_NODE);
      if (target) target.data = localized(value);
      else node.prepend(document.createTextNode(localized(value)));
    };
    if (id === 'inicio') {
      setDirect(section('hero-title'), data.title);
      setDirect(hero.querySelector('.hero-secondary'), data.secondary);
      text(hero.querySelector('.hero-content .eyebrow'), data.greeting);
      text(hero.querySelector('.lead'), data.intro);
    } else if (id === 'sobre-mi') {
      text(aboutTitle, data.title);
      aboutContent.splice(0).forEach(node => node.remove());
      for (const paragraph of localized(data.body).split(/\n\s*\n/).filter(item => item.trim())) {
        aboutContent.push(element('p', paragraph));
      }
      aboutTitle.after(...aboutContent);
    } else if (id === 'habilidades') {
      text(section('skills-title'), data.title);
      const english = document.documentElement.lang === 'en';
      const groups = [];
      for (const [id, es, en] of technologyGroups) {
        const items = data.items.filter(item => technologyCategory(item) === id);
        if (!items.length) continue;
        const group = element('div', '', 'technology-group');
        group.dataset.technologyCategory = id;
        const grid = element('div', '', 'technology-grid');
        for (const item of items) {
          const name = localized(item.title);
          const card = element('article', '', 'technology-card');
          const fallback = item.icon || name.slice(0, 2).toUpperCase();
          const icon = element('span', fallback, 'technology-icon');
          const logo = item.iconImage || technologyLogo(item.title);
          if (logo) {
            const image = element('img', '', 'technology-logo');
            image.alt = '';
            image.width = 32;
            image.height = 32;
            image.loading = 'lazy';
            image.addEventListener('error', () => { icon.textContent = fallback; }, { once: true });
            image.src = logo;
            icon.replaceChildren(image);
          }
          icon.setAttribute('aria-hidden', 'true');
          card.append(icon, element('h4', name));
          grid.append(card);
        }
        group.append(element('h3', english ? en : es), grid);
        groups.push(group);
      }
      technologies.replaceChildren(...groups);
    } else if (id === 'servicios') {
      text(section('services-title'), data.title);
      serviceGrid.replaceChildren(...data.items.map(item => {
        const name = localized(item.title);
        const wrapper = element('div');
        const card = element('article', '', 'service');
        const label = document.documentElement.lang === 'en' ? 'Discuss this service' : 'Contactar sobre este servicio';
        const link = element('a', label + ' ↗', 'service-contact');
        link.href = '#contacto';
        link.setAttribute('aria-label', label + ' · ' + name);
        card.append(element('h3', name), element('p', localized(item.description)), link);
        wrapper.append(card);
        return wrapper;
      }));
    } else if (id === 'contacto') {
      text(section('contact-title'), data.title);
      text(contact.querySelector('p:not(.eyebrow)'), data.body);
      const url = 'mailto:' + encodeURIComponent(data.email).replace('%40', '@');
      for (const link of document.querySelectorAll('a[href^="mailto:"]')) link.href = url;
    }
  }

  function initialize(data) {
    custom = data || {};
    for (const id of Object.keys(defaults)) render(id);
    document.addEventListener('portfolio-language-change', () => {
      for (const id of Object.keys(defaults)) render(id);
    });
  }
  function update(id, data) {
    custom[id] = data;
    render(id);
  }
  return { initialize, update, technologyGroups, technologyCategory, technologyLogo, read: id => structuredClone(custom[id] || defaults[id]) };
})();
