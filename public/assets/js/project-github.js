/* global portfolioTechnology */
const portfolioGitHub = (() => {
  'use strict';
  const inFlight = new Map();
  const memory = new Map();
  const prefix = 'portfolio-github-v1:';
  const hour = 3600000;
  let queue = Promise.resolve();
  let retryAt = 0;
  try { retryAt = Number(localStorage.getItem(prefix + 'retry')) || 0; } catch {}

  function cached(key) {
    try { return memory.get(key) || JSON.parse(localStorage.getItem(prefix + key)); } catch { return memory.get(key); }
  }

  function save(key, value, duration) {
    const record = { value, expires: Date.now() + duration };
    memory.set(key, record);
    try { localStorage.setItem(prefix + key, JSON.stringify(record)); } catch {}
    return value;
  }

  async function request(path, maxSize = 256000) {
    if (Date.now() < retryAt) throw Error('rate');
    const response = await fetch('https://api.github.com' + path, {
      headers: { Accept: 'application/vnd.github+json' }, credentials: 'omit',
      referrerPolicy: 'no-referrer', redirect: 'error', signal: AbortSignal.timeout(8000),
    });
    const remaining = response.headers.get('x-ratelimit-remaining');
    if (response.status === 429 || remaining === '0' || response.status === 403) {
      const delay = Number(response.headers.get('retry-after'));
      const reset = Number(response.headers.get('x-ratelimit-reset')) * 1000;
      retryAt = delay > 0 ? Date.now() + delay * 1000 : remaining === '0' && reset > Date.now() ? reset : Date.now() + 60000;
      try { localStorage.setItem(prefix + 'retry', String(retryAt)); } catch {}
    }
    if (!response.ok) throw Error(response.status === 404 ? 'missing' : 'unavailable');
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let length = 0;
    let json = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(json + decoder.decode());
      length += value.byteLength;
      if (length > maxSize) {
        await reader.cancel();
        throw Error('size');
      }
      json += decoder.decode(value, { stream: true });
    }
  }

  function text(file) {
    if (file?.encoding !== 'base64' || typeof file.content !== 'string' || file.content.length > 90000) return '';
    try { return new TextDecoder().decode(Uint8Array.from(atob(file.content), char => char.charCodeAt(0))); } catch { return ''; }
  }

  async function collect(key) {
    const base = '/repos/' + key;
    const repo = await request(base);
    if (repo.private !== false || (repo.visibility && repo.visibility !== 'public')) throw Error('missing');
    const optional = (path, size) => request(base + path, size).catch(() => null);
    const counts = await optional('/languages') || {};
    const valid = Object.entries(counts).filter(([, bytes]) => Number.isFinite(bytes) && bytes > 0);
    const total = valid.reduce((sum, [, bytes]) => sum + bytes, 0);
    const languages = valid.sort((a, b) => b[1] - a[1]).map(([name, bytes]) => ({ name, percentage: bytes * 100 / total }));
    const readme = text(await optional('/readme'));
    const branch = encodeURIComponent(repo.default_branch || 'main');
    const tree = await optional('/git/trees/' + branch + '?recursive=1', 1500000)
      || await optional('/git/trees/' + branch);
    const files = Array.isArray(tree?.tree) ? tree.tree.filter(item =>
      item.type === 'blob' && typeof item.path === 'string' && !/(^|\/)(node_modules|vendor|dist|build|\.git)(\/|$)/.test(item.path)
    ) : [];
    const candidates = files.filter(file => portfolioTechnology.priority(file.path) && file.size <= 64000)
      .sort((a, b) => a.path.split('/').length - b.path.split('/').length).slice(0, 4);
    const manifests = [];
    for (const file of candidates) {
      if (!/^[a-f0-9]{40}$/i.test(file.sha)) continue;
      const decoded = text(await optional('/git/blobs/' + file.sha));
      if (decoded) manifests.push({ path: file.path, text: decoded });
    }
    const pages = !repo.homepage && repo.has_pages ? await optional('/pages') : null;
    const canonicalPages = new URL('https://' + key.split('/')[0] + '.github.io/' + key.split('/')[1] + '/').href;
    const readmePages = repo.has_pages && [...readme.matchAll(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/gi)].some(([, label, url]) =>
      /\b(demo|live|preview|app|site)\b/i.test(label) && url.toLowerCase().replace(/\/$/, '') === canonicalPages.toLowerCase().replace(/\/$/, ''));
    return {
      name: repo.name, description: repo.description, website: repo.homepage || pages?.html_url || (readmePages ? canonicalPages : null),
      created: repo.created_at, updated: repo.pushed_at || repo.updated_at, branch: repo.default_branch,
      topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 20) : [],
      license: repo.license?.spdx_id === 'NOASSERTION' ? null : repo.license?.spdx_id,
      readme: readme.slice(0, 1600), files: files.slice(0, 12).map(file => file.path),
      languages, technologies: portfolioTechnology.detect(languages, files.map(file => file.path), manifests),
    };
  }

  function load(repository) {
    const key = new URL(repository).pathname.slice(1).toLowerCase();
    const existing = cached(key);
    if (existing?.expires > Date.now()) return Promise.resolve(existing.value);
    if (inFlight.has(key)) return inFlight.get(key);
    const pending = queue.then(async () => {
      try {
        const data = await collect(key);
        return save(key, { data }, Date.now() < retryAt ? 60000 : 6 * hour);
      } catch (error) {
        if (error.message === 'missing') return save(key, { state: 'missing' }, 15 * 60000);
        return existing?.value?.data ? { ...existing.value, state: 'stale' }
          : save(key, { state: 'unavailable' }, 60000);
      }
    }).finally(() => inFlight.delete(key));
    queue = pending.catch(() => {});
    inFlight.set(key, pending);
    return pending;
  }

  return { load };
})();
