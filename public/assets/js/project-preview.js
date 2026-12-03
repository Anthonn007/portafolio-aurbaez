const portfolioPreview = (() => {
  'use strict';

  function create(getLabels, node) {
    const dialog = node('dialog', 'project-preview');
    if (typeof dialog.showModal !== 'function') return null;
    const heading = node('h3');
    heading.id = 'project-preview-title';
    dialog.setAttribute('aria-labelledby', heading.id);
    const close = node('button', 'menu-button', getLabels().close);
    close.type = 'button';
    close.autofocus = true;
    const header = node('div', 'project-preview-header');
    header.append(heading, close);
    const content = node('div', 'project-preview-content');
    dialog.append(header, content);
    document.body.append(dialog);

    let trigger, session;
    function finish() {
      if (dialog.open || !session) return;
      session.abort();
      session = null;
      if (document.fullscreenElement === dialog) document.exitFullscreen().catch(() => {});
      content.replaceChildren();
      if (trigger?.isConnected) trigger.focus();
    }

    function closePreview() {
      dialog.close();
      finish();
    }

    close.addEventListener('click', closePreview);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      closePreview();
    });
    dialog.addEventListener('close', finish);

    return (project, opener, actions) => {
      const labels = getLabels();
      close.textContent = labels.close;
      trigger = opener;
      session?.abort();
      session = new AbortController();
      heading.textContent = project.name;
      const hasWebPreview = portfolioLivePreview.supports(project);
      const status = node('p', 'project-state', labels[hasWebPreview ? 'website' : project.status]);
      const description = node('p', '', project.description);
      const notice = node('p', 'small', project.reason || labels[project.status + 'Notice']);
      const links = node('div', 'project-links');
      for (const action of actions) links.append(action.cloneNode(true));
      if (hasWebPreview) {
        const host = node('div', 'project-web');
        const tech = node('p', 'small', project.technologies.join(' · '));
        content.replaceChildren(status, description, notice, tech, links, host);
        description.hidden = !project.description;
        notice.hidden = !project.reason;
        tech.hidden = !project.technologies.length;
        dialog.showModal();
        portfolioLivePreview.open({ project, labels, node, dialog, host, signal: session.signal });
        return;
      }
      const loading = node('p', 'small', labels.loading);
      loading.setAttribute('role', 'status');
      const image = node('img', 'project-preview-image');
      image.alt = project.imageAlt;
      image.referrerPolicy = 'no-referrer';
      image.hidden = true;
      image.addEventListener('load', () => {
        image.hidden = false;
        loading.hidden = true;
      }, { once: true });
      image.addEventListener('error', () => {
        loading.textContent = labels.imageError;
      }, { once: true });
      content.replaceChildren(status, description, notice, loading, image, links);
      if (!project.description) description.hidden = true;
      if (project.technologies.length) description.after(node('p', 'small', project.technologies.join(' · ')));
      dialog.showModal();
      image.src = project.image;
    };
  }
  return { create };
})();
