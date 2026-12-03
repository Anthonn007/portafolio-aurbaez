/* global portfolioCatalog */
const portfolioProjects = (() => {
  'use strict';
  const categories = ['frontend', 'backend', 'fullstack', 'mobile', 'other'];

  function webUrl(value, repository = false) {
    if (typeof value !== 'string' || !value.trim()) return null;
    try {
      const url = new URL(value.trim());
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
      if (repository) {
        if (url.origin !== 'https://github.com' || !/^\/[\w-]+\/[\w.-]+\/?$/.test(url.pathname)) return null;
        url.pathname = url.pathname.replace(/\/$/, '').replace(/\.git$/, '');
        if (url.pathname.endsWith('/')) return null;
        url.search = '';
        url.hash = '';
      }
      return url.href;
    } catch { return null; }
  }

  function imageUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return null;
    const image = value.trim();
    return /^public\/assets\/img\/(?:[\w-]+\/)*[\w.-]+\.(?:png|jpe?g|webp|avif|gif|svg)$/i.test(image)
      ? image : webUrl(image);
  }

  function normalize(entry, language) {
    const text = value => {
      const translated = typeof value === 'object' && value ? value[language] ?? value.es ?? value.en : value;
      return typeof translated === 'string' ? translated.trim() : '';
    };
    if (!entry || entry.visible === false || typeof entry.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.id)) return null;
    const repository = webUrl(entry.repositoryUrl, true);
    const website = webUrl(entry.websiteUrl);
    const image = imageUrl(entry.image);
    const name = text(entry.name) || (repository && decodeURIComponent(new URL(repository).pathname.split('/').pop())) || (website && new URL(website).hostname);
    if (!name) return null;
    const description = text(entry.description);
    const preview = ['screenshot', 'link'].includes(entry.preview) ? entry.preview : 'auto';
    const status = entry.status === 'unavailable' ? 'unavailable'
      : image && preview !== 'link' ? 'screenshot' : website ? 'website'
        : repository ? 'repository' : 'unavailable';
    return {
      id: entry.id, name, description, repository, website, image, status, previewMode: preview, embed: entry.embed !== false, embedScripts: entry.embed === true,
      githubSync: entry.githubSync !== false, manualName: Boolean(text(entry.name)),
      manualWebsite: Object.hasOwn(entry, 'websiteUrl'), manualStatus: entry.status === 'unavailable',
      replaceTechnologies: entry.technologyMode === 'manual',
      imageAlt: text(entry.imageAlt) || name,
      category: categories.includes(entry.projectType) ? entry.projectType : 'other',
      reason: text(entry.reason), role: text(entry.role),
      documentation: webUrl(entry.documentationUrl),
      features: Array.isArray(entry.features) ? entry.features.map(text).filter(Boolean) : [],
      technologies: Array.isArray(entry.technologies) ? [...new Set(entry.technologies.map(text).filter(Boolean))] : [],
      featured: entry.featured === true, order: Number.isFinite(entry.order) ? entry.order : 0,
    };
  }

  function list(entries, language) {
    const used = new Set();
    return entries.map(entry => normalize(entry, language)).filter(project => {
      if (!project || used.has(project.id)) return false;
      used.add(project.id);
      return true;
    }).sort((a, b) => Number(b.featured) - Number(a.featured) || a.order - b.order);
  }

  function enrich(project, data) {
    const candidate = webUrl(data.website);
    const website = project.manualWebsite ? project.website : candidate && !['github.com', 'www.github.com', 'api.github.com'].includes(new URL(candidate).hostname) ? candidate : null;
    const name = project.manualName ? project.name : data.name || project.name;
    const manual = new Set(project.technologies.map(value => value.toLowerCase()));
    const detected = project.replaceTechnologies ? [] : data.technologies.filter(item => !manual.has(item.name.toLowerCase()));
    return {
      ...project, name, website, description: project.description || data.description || '',
      status: website && !project.manualStatus && project.status === 'repository' ? 'website' : project.status,
      technologies: [...project.technologies, ...detected.map(item => item.name)],
      technologySources: Object.fromEntries(detected.map(item => [item.name, item.source])),
      github: data,
    };
  }

  return { list, enrich };
})();
