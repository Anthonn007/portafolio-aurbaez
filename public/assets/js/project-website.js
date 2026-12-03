const portfolioWebsite = (() => {
  'use strict';
  const cache = new Map();
  const ttl = 15 * 60000;

  function publicUrl(value, base) {
    if (typeof value !== 'string' || !value.trim()) return null;
    try {
      const url = new URL(value, base);
      if (url.protocol !== 'https:' || url.port || url.username || url.password ||
          !/^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*$/i.test(url.hostname) ||
          /(?:^|\.)(localhost|local|internal|lan|home|corp|test|invalid|onion)$/i.test(url.hostname)) return null;
      return url;
    } catch { return null; }
  }

  function blocksFrame(headers, target, parentOrigin) {
    const options = headers.get('x-frame-options') || '';
    if (/\bdeny\b/i.test(options) || (/\bsameorigin\b/i.test(options) && target.origin !== parentOrigin)) return true;
    const policy = headers.get('content-security-policy') || '';
    for (const match of policy.matchAll(/(?:^|[;,])\s*frame-ancestors(?:\s+([^;,]+))?(?=[;,]|$)/gi)) {
      const sources = (match[1] || '').trim().split(/\s+/);
      if (sources.every(source => ["'none'", "'self'", ''].includes(source.toLowerCase())) &&
          (!sources.some(source => source.toLowerCase() === "'self'") || target.origin !== parentOrigin)) return true;
    }
    return false;
  }

  function decode(value) {
    return value.replace(/&(?:#(x[\da-f]+|\d+)|([a-z]+));/gi, (entity, numeric, name) => {
      if (numeric) {
        const point = numeric[0].toLowerCase() === 'x' ? parseInt(numeric.slice(1), 16) : Number(numeric);
        return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity;
      }
      const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
      return Object.hasOwn(entities, name.toLowerCase()) ? entities[name.toLowerCase()] : entity;
    }).trim();
  }

  function metadata(html, target) {
    const head = html.split(/<\/head\s*>|<body[\s>]/i, 1)[0]
      .replace(/<!--[\s\S]*?(?:-->|$)|<(script|style|template|noscript)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi, '');
    const values = new Map();
    const attrs = tag => {
      const result = new Map();
      const pattern = /([^\s"'<>/=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+))/g;
      for (const [, key, double, single, bare] of tag.matchAll(pattern)) {
        const field = key.toLowerCase();
        if (!result.has(field)) result.set(field, decode(double ?? single ?? bare));
      }
      return result;
    };
    let icon;
    for (const [tag, type] of head.matchAll(/<(meta|link)\b(?:[^>'"]|"[^"]*"|'[^']*')*>/gi)) {
      const fields = attrs(tag);
      if (type.toLowerCase() === 'meta') {
        const key = (fields.get('property') || fields.get('name') || '').toLowerCase();
        if (key && fields.has('content') && !values.has(key)) values.set(key, fields.get('content'));
      } else if (!icon && /\bicon\b/i.test(fields.get('rel') || '')) {
        icon = publicUrl(fields.get('href'), target)?.href;
      }
    }
    const title = decode(head.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1] || '');
    return {
      title: (values.get('og:title') || title).slice(0, 160),
      description: (values.get('og:description') || values.get('description') || '').slice(0, 450),
      image: publicUrl(values.get('og:image:secure_url') || values.get('og:image'), target)?.href,
      icon,
    };
  }

  async function inspect(target, origin, signal) {
    try {
      const response = await fetch(target, {
        mode: 'cors', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', signal,
      });
      const blocked = blocksFrame(response.headers, target, origin);
      if (!response.ok || !/\btext\/html\b/i.test(response.headers.get('content-type') || '')) {
        if (response.body) response.body.cancel().catch(() => {});
        return { state: blocked ? 'blocked' : 'unavailable' };
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let html = '';
      let bytes = 0;
      try {
        while (bytes < 65536 && !/<\/head\s*>|<body[\s>]/i.test(html)) {
          const { value, done } = await reader.read();
          if (done) break;
          const segment = value.subarray(0, 65536 - bytes);
          bytes += segment.byteLength;
          html += decoder.decode(segment, { stream: true });
        }
        html += decoder.decode();
      } finally { reader.cancel().catch(() => {}); }
      return { ...metadata(html, target), state: blocked ? 'blocked' : 'readable' };
    } catch { return { state: 'unknown' }; }
  }

  async function load(target, origin, abort) {
    const key = origin + ' ' + target.href;
    const now = Date.now();
    const saved = cache.get(key);
    if (saved?.until > now) return saved.result;
    const signal = AbortSignal.any([abort, AbortSignal.timeout(3500)]);
    const result = await inspect(target, origin, signal);
    if (!abort.aborted) {
      if (cache.size >= 30) cache.delete(cache.keys().next().value);
      cache.set(key, { result: { ...result, checkedAt: new Date().toISOString() },
        until: now + (result.state === 'unknown' ? 60000 : ttl) });
      return cache.get(key).result;
    }
    return result;
  }

  return { publicUrl, blocksFrame, metadata, load };
})();
