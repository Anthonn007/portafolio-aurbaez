/* global portfolioWebsite */
const portfolioLivePreview = (() => {
  'use strict';

  async function open({ project, labels, node, dialog, host, signal }) {
    const target = portfolioWebsite.publicUrl(project.website);
    const heading = node('p', 'project-web-domain', target.hostname);
    const status = node('p', 'small', labels.siteChecking);
    status.setAttribute('role', 'status');
    const metadata = node('div', 'project-web-metadata');
    const toolbar = node('div', 'project-web-toolbar');
    const screen = node('div', 'project-web-screen');
    screen.tabIndex = 0;
    screen.setAttribute('role', 'region');
    screen.setAttribute('aria-label', labels.preview + ' · ' + target.hostname);
    const capture = node('img', 'project-preview-image');
    capture.alt = project.imageAlt;
    capture.referrerPolicy = 'no-referrer';
    capture.hidden = true;
    capture.addEventListener('error', () => {
      capture.hidden = true;
      status.textContent = labels.imageError;
    });
    screen.hidden = true;
    toolbar.hidden = true;
    host.append(heading, status, metadata, toolbar, screen, capture);

    const data = await portfolioWebsite.load(target, window.location.origin, signal);
    if (signal.aborted) return;
    if (!project.manualName && !project.github?.name && data.title) {
      dialog.querySelector('#project-preview-title').textContent = data.title;
    }
    if (!project.description && data.description) metadata.append(node('p', 'small', data.description));
    if (data.icon) {
      const icon = node('img', 'project-web-icon');
      icon.alt = '';
      icon.referrerPolicy = 'no-referrer';
      icon.addEventListener('error', () => icon.remove(), { once: true });
      heading.prepend(icon);
      icon.src = data.icon;
    }
    if (data.state === 'readable' || data.state === 'blocked') {
      const checked = new Intl.DateTimeFormat(document.documentElement.lang, {
        dateStyle: 'medium', timeStyle: 'short',
      }).format(new Date(data.checkedAt));
      metadata.append(node('p', 'small', labels.siteChecked + ' ' + checked));
    }

    const image = project.image || data.image;
    function setCapture(show) {
      capture.hidden = !show || !image;
      if (show && image && !capture.hasAttribute('src')) capture.src = image;
    }

    const frame = node('iframe', 'project-web-frame');
    if (data.state === 'blocked' || data.state === 'unavailable' || !('credentialless' in frame)) {
      status.textContent = data.state === 'blocked' ? labels.siteBlocked
        : data.state === 'unavailable' ? labels.siteUnavailable : labels.siteUnsupported;
      if (image) {
        metadata.append(node('p', 'small', project.image ? labels.screenshot : labels.siteImage));
        setCapture(true);
      }
      return;
    }

    status.textContent = labels.siteFallback;
    frame.title = labels.preview + ' · ' + target.hostname;
    frame.referrerPolicy = 'no-referrer';
    frame.credentialless = true;
    frame.setAttribute('sandbox', project.embedScripts ? 'allow-scripts' : '');
    frame.setAttribute('allow', "camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'; usb 'none'; clipboard-read 'none'; clipboard-write 'none'");
    frame.src = target.href;
    screen.append(frame);
    screen.hidden = false;
    toolbar.hidden = false;

    function button(text, action) {
      const control = node('button', 'menu-button', text);
      control.type = 'button';
      control.addEventListener('click', action);
      return control;
    }
    const sizes = node('div', 'project-web-sizes');
    sizes.setAttribute('role', 'group');
    sizes.setAttribute('aria-label', labels.siteSizes);
    for (const [label, width] of [[labels.siteDesktop, 1200], [labels.siteTablet, 768], [labels.siteMobile, 390]]) {
      const control = button(label, () => {
        screen.style.setProperty('--preview-width', width + 'px');
        for (const option of sizes.children) option.setAttribute('aria-pressed', String(option === control));
      });
      control.setAttribute('aria-pressed', String(width === 1200));
      sizes.append(control);
    }
    toolbar.append(sizes);
    if (image) {
      const showImage = button(project.image ? labels.screenshot : labels.siteImage, () => {
        screen.hidden = !screen.hidden;
        sizes.hidden = screen.hidden;
        showImage.textContent = screen.hidden ? labels.siteShowFrame : project.image ? labels.screenshot : labels.siteImage;
        setCapture(screen.hidden);
      });
      toolbar.append(showImage);
    }
    if (document.fullscreenEnabled && typeof dialog.requestFullscreen === 'function') {
      toolbar.append(button(labels.siteFullscreen, async () => {
        try {
          if (document.fullscreenElement === dialog) await document.exitFullscreen();
          else await dialog.requestFullscreen();
        } catch { status.textContent = labels.siteFullscreenError; }
      }));
    }
  }

  function supports(project) {
    return project.status !== 'unavailable' && project.previewMode === 'auto' && project.embed && Boolean(portfolioWebsite.publicUrl(project.website));
  }
  return { open, supports };
})();
