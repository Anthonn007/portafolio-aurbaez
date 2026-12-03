/* global portfolioCatalog, portfolioProjects, portfolioPreview, portfolioGitHub, portfolioLivePreview, portfolioWebsite */
(() => {
  'use strict';
  const grid = document.querySelector('#project-grid');
  if (!grid) return;
  let language = document.documentElement.lang;
  const messages = { en: {
    github: 'GitHub repository', missing: 'Repository details are unavailable. It may be private or may have moved.',
    githubOffline: 'GitHub details could not be updated. Project links are still available.',
    stale: 'Showing saved repository information.', readme: 'README excerpt', files: 'Repository files (sample)',
    branch: 'Default branch', created: 'Created', updated: 'Last code update', topics: 'Topics', license: 'License',
    distribution: 'Share of code by bytes counted by GitHub',
    dependency: 'Detected in dependencies', configuration: 'Detected in repository files',
    screenshot: 'Static preview', concept: 'Concept illustration', website: 'External website',
    repository: 'Repository only', unavailable: 'Preview unavailable', close: 'Close',
    preview: 'Preview', visit: 'Visit website', source: 'View repository', details: 'View details',
    documentation: 'Documentation', tech: 'Technologies', role: 'My contribution',
    features: 'Features', featured: 'Featured', other: 'Other', manual: 'Provided manually',
    loading: 'Loading image…', imageError: 'The image could not load. Use the available links below.',
    screenshotNotice: 'This image shows the project. It is a static preview.',
    siteChecking: 'Checking the website…', siteBlocked: 'This website restricts embedding. You can open it directly.',
    siteUnavailable: 'The website did not return a page for this preview. Try opening it directly.',
    siteUnsupported: 'This browser cannot open the isolated preview. You can open the website directly.',
    siteFallback: 'If the preview stays blank or is limited, open the original website.',
    siteChecked: 'Last checked:', cover: 'Representative image', siteImage: 'Representative image', siteShowFrame: 'Show website preview',
    siteSizes: 'Preview size', siteDesktop: 'Desktop', siteTablet: 'Tablet', siteMobile: 'Phone',
    siteFullscreen: 'Full screen', siteFullscreenError: 'Full screen is unavailable.',
    conceptNotice: 'This illustration represents a proposed project.',
  }, es: {
    github: 'Repositorio en GitHub', missing: 'No hay datos públicos del repositorio. Puede ser privado o haber cambiado de dirección.',
    githubOffline: 'No se pudieron actualizar los datos de GitHub. Los enlaces del proyecto siguen disponibles.',
    stale: 'Se muestra la información guardada del repositorio.', readme: 'Extracto del README', files: 'Archivos del repositorio (muestra)',
    branch: 'Rama principal', created: 'Creación', updated: 'Última actualización del código', topics: 'Temas', license: 'Licencia',
    distribution: 'Distribución del código por bytes contabilizados por GitHub',
    dependency: 'Detectado en dependencias', configuration: 'Detectado en archivos del repositorio',
    screenshot: 'Vista estática', concept: 'Ilustración conceptual', website: 'Sitio externo',
    repository: 'Solo repositorio', unavailable: 'Vista previa no disponible', close: 'Cerrar',
    preview: 'Vista previa', visit: 'Visitar sitio web', source: 'Ver repositorio', details: 'Ver detalles',
    documentation: 'Documentación', tech: 'Tecnologías', role: 'Mi participación',
    features: 'Características', featured: 'Destacado', other: 'Otros', manual: 'Proporcionado manualmente',
    loading: 'Cargando imagen…', imageError: 'La imagen no se pudo cargar. Puedes usar los enlaces disponibles.',
    screenshotNotice: 'Esta es una vista previa estática del proyecto.',
    siteChecking: 'Comprobando el sitio web…', siteBlocked: 'Este sitio restringe las vistas integradas. Puedes abrirlo directamente.',
    siteUnavailable: 'El sitio no devolvió una página para esta vista. Puedes intentar abrirlo directamente.',
    siteUnsupported: 'Este navegador no puede abrir la vista aislada. Puedes visitar el sitio directamente.',
    siteFallback: 'Si la vista queda en blanco o tiene funciones limitadas, abre el sitio original.',
    siteChecked: 'Última verificación:', cover: 'Imagen representativa', siteImage: 'Imagen representativa', siteShowFrame: 'Mostrar vista web',
    siteSizes: 'Tamaño de la vista', siteDesktop: 'Escritorio', siteTablet: 'Tablet', siteMobile: 'Teléfono',
    siteFullscreen: 'Pantalla completa', siteFullscreenError: 'La pantalla completa no está disponible.',
    conceptNotice: 'Esta ilustración representa un proyecto conceptual.',
  } };
  let labels = messages[language];
  const icons = { HTML: '</>', CSS: '{ }', JavaScript: 'JS', TypeScript: 'TS', React: '⚛',
    Vue: 'V', Angular: 'A', 'Node.js': 'JS', Python: 'Py', 'C#': 'C#', PHP: 'PHP', SQL: 'SQL', Docker: 'D' };

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  const preview = portfolioPreview.create(() => labels, node);
  function external(label, url) {
    const link = node('a', '', label + ' ↗');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function addPreview(project, links, actions) {
    if (!preview) return;
    const button = node('button', 'menu-button project-preview-button', labels.preview);
    button.type = 'button';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', labels.preview + ' · ' + project.name);
    button.addEventListener('click', () => preview(project, button, actions));
    links.prepend(button);
  }

  const categoryLabels = new Map();
  function updateCategories() {
    for (const button of document.querySelectorAll('#project-filters button[name="category"]')) {
      categoryLabels.set(button.value, button.textContent);
    }
    categoryLabels.set('other', labels.other);
  }
  updateCategories();

  const placeholder = 'public/assets/img/projects/landing.svg';
  const targets = new WeakMap();
  const coverObserver = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
    for (const { target: image, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      coverObserver.unobserve(image);
      if (image.isConnected) loadCover(image, targets.get(image));
    }
  }, { rootMargin: '160px' }) : null;

  async function loadCover(image, website) {
    const result = await portfolioWebsite.load(website, location.origin, new AbortController().signal);
    if (image.isConnected && result.image) image.src = result.image;
  }

  function cover(project) {
    const image = node('img', 'project-image');
    image.alt = project.image ? project.imageAlt : '';
    image.width = 640;
    image.height = 400;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.referrerPolicy = 'no-referrer';
    const fallback = new URL(placeholder, document.baseURI).href;
    if (!project.image) image.addEventListener('load', () => {
      image.alt = image.src === fallback ? '' : labels.cover + ' · ' + project.name;
    });
    image.addEventListener('error', () => {
      if (image.src !== fallback) {
        image.alt = '';
        image.src = fallback;
      }
    });
    image.src = project.image || fallback;
    const website = project.previewMode === 'auto' && project.status !== 'unavailable'
      ? portfolioWebsite.publicUrl(project.website) : null;
    if (!project.image && website) {
      if (coverObserver) {
        targets.set(image, website);
        coverObserver.observe(image);
      } else {
        loadCover(image, website);
      }
    }
    return image;
  }

  function card(project) {
    const item = node('div', 'project-item');
    item.dataset.category = project.category;
    item.id = 'project-' + project.id;
    const article = node('article', 'project-card');
    article.append(cover(project));
    const body = node('div', 'project-body');
    const hasWebPreview = portfolioLivePreview.supports(project);
    const meta = node('p', 'project-meta', [categoryLabels.get(project.category), labels[hasWebPreview ? 'website' : project.status],
      project.featured ? labels.featured : ''].filter(Boolean).join(' · '));
    body.append(meta, node('h3', '', project.name));
    if (project.description) body.append(node('p', '', project.description));
    if (project.technologies.length) {
      const tags = node('ul', 'project-tags');
      tags.setAttribute('aria-label', labels.tech);
      for (const name of project.technologies) {
        const tag = node('li');
        tag.dataset.source = project.technologySources?.[name] || 'manual';
        tag.title = labels[tag.dataset.source];
        const hasIcon = Object.hasOwn(icons, name);
        const icon = node('span', 'project-tech-icon', hasIcon ? icons[name] : name.slice(0, 2).toUpperCase());
        icon.setAttribute('aria-hidden', 'true');
        tag.append(icon, document.createTextNode(name));
        tags.append(tag);
      }
      body.append(tags);
    }

    const links = node('div', 'project-links');
    const actions = [];
    if (project.website) actions.push(external(labels.visit, project.website));
    if (project.repository) actions.push(external(labels.source, project.repository));
    if (project.documentation) actions.push(external(labels.documentation, project.documentation));
    if (project.status === 'screenshot') actions.push(external(labels.screenshot, project.image));
    links.append(...actions);
    if (project.status === 'screenshot' || hasWebPreview) addPreview(project, links, actions);
    body.append(links);

    if (project.reason || project.role || project.features.length) {
      const details = node('details', 'project-details');
      details.append(node('summary', '', labels.details + ' · ' + project.name));
      const content = node('div', 'project-details-content');
      if (project.reason) content.append(node('p', '', project.reason));
      if (project.role) content.append(node('h4', '', labels.role), node('p', '', project.role));
      if (project.features.length) {
        const features = node('ul');
        for (const feature of project.features) features.append(node('li', '', feature));
        content.append(node('h4', '', labels.features), features);
      }
      details.append(content);
      body.append(details);
    }
    if (project.github) body.append(githubDetails(project.github));
    if (project.githubState) {
      body.append(node('p', 'small project-sync-note', labels[project.githubState]));
    }
    article.append(body);
    item.append(article);
    return item;
  }

  function githubDetails(data) {
    const details = node('details', 'project-details');
    details.append(node('summary', '', labels.github));
    const content = node('div', 'project-details-content');
    const formatDate = value => {
      const date = new Date(value || '');
      return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(date);
    };
    for (const [label, value] of [
      ['branch', data.branch], ['created', formatDate(data.created)], ['updated', formatDate(data.updated)],
      ['license', data.license], ['topics', data.topics.join(', ')],
    ]) {
      if (value) content.append(node('h4', '', labels[label]), node('p', '', value));
    }
    for (const [label, entries] of [
      ['distribution', data.languages.map(item => item.name + ' · ' + new Intl.NumberFormat(language, {
        style: 'percent', maximumFractionDigits: 1,
      }).format(item.percentage / 100))],
      ['files', data.files],
    ]) {
      if (!entries.length) continue;
      const list = node('ul');
      for (const value of entries) list.append(node('li', '', value));
      content.append(node('h4', '', labels[label]), list);
    }
    if (data.readme) content.append(node('h4', '', labels.readme), node('p', 'project-readme', data.readme));
    details.append(content);
    return details;
  }

  function updateCard(item) {
    const modal = document.querySelector('.project-preview[open]');
    if (modal) {
      modal.addEventListener('close', () => updateCard(item), { once: true });
      return;
    }
    if (item.contains(document.activeElement)) {
      item.addEventListener('focusout', () => queueMicrotask(() => updateCard(item)), { once: true });
      return;
    }
    const opened = [...item.querySelectorAll('details')].map(detail => detail.open);
    const project = localized.get(item.id);
    const result = githubResults.get(item.id);
    const displayed = result?.data ? portfolioProjects.enrich(project, result.data) : project;
    const githubState = result?.state === 'unavailable' ? 'githubOffline' : result?.state;
    const oldImage = item.querySelector('.project-image');
    if (oldImage) coverObserver?.unobserve(oldImage);
    item.replaceChildren(...card({ ...displayed, githubState }).children);
    item.querySelectorAll('details').forEach((detail, index) => { detail.open = Boolean(opened[index]); });
  }

  const projects = portfolioProjects.list(portfolioCatalog.projects, language);
  const githubResults = new Map();
  const localize = entries => new Map(entries.map(project => ['project-' + project.id, project]));
  let localized = localize(projects);
  const items = projects.map(card);
  grid.prepend(...items);
  const pending = new Map(items.map((item, index) => [item, projects[index]])
    .filter(([, project]) => project.repository && project.githubSync));
  const sync = async (item, project) => {
    githubResults.set(item.id, await portfolioGitHub.load(project.repository));
    updateCard(item);
  };
  if (typeof IntersectionObserver === 'function') {
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        sync(target, pending.get(target));
        pending.delete(target);
      }
    }, { rootMargin: '160px' });
    for (const item of pending.keys()) observer.observe(item);
  } else {
    for (const [item, project] of pending) sync(item, project);
  }
  const examples = grid.querySelectorAll('.project-item:not([id])');
  if (!portfolioCatalog.showExamples) {
    examples.forEach(example => example.remove());
    const notice = document.querySelector('#project-examples-note');
    if (notice) notice.hidden = true;
  }

  function updateExamples() {
    if (!portfolioCatalog.showExamples) return;
    for (const example of examples) {
      const image = example.querySelector('img');
      const links = example.querySelector('.project-links');
      links.querySelector('.project-preview-button')?.remove();
      const project = {
        name: example.querySelector('h3').textContent, image: image.src, imageAlt: image.alt,
        status: 'concept', description: example.querySelector('h3 + p').textContent,
        technologies: [...example.querySelectorAll('.project-tags li')].map(tag => tag.textContent),
      };
      addPreview(project, links, [external(labels.concept, image.src)]);
    }
  }

  updateExamples();

  let other;
  if (projects.some(project => project.category === 'other')) {
    other = node('button', 'filter-button', labels.other);
    other.type = 'submit';
    other.name = 'category';
    other.value = 'other';
    other.setAttribute('aria-pressed', 'false');
    other.setAttribute('aria-controls', 'project-grid');
    document.querySelector('#project-filters').append(other);
  }
  document.addEventListener('portfolio-language-change', () => {
    language = document.documentElement.lang;
    labels = messages[language];
    if (other) other.textContent = labels.other;
    updateCategories();
    localized = localize(portfolioProjects.list(portfolioCatalog.projects, language));
    for (const item of items) updateCard(item);
    updateExamples();
  });
})();
