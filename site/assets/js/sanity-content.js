(() => {
  'use strict';

  function safeUrl(value, protocols) {
    if (typeof value !== 'string' || !value.trim()) return null;
    try {
      const url = new URL(value, location.href);
      if (document.body.dataset.cmsFallback && protocols.includes(url.protocol) &&
          url.origin === location.origin && url.pathname === '/index.html') {
        return '/' + url.search + url.hash;
      }
      return protocols.includes(url.protocol) ? value : null;
    } catch {
      return null;
    }
  }

  function item(parent, tag, value) {
    const element = document.createElement(tag);
    if (value) element.textContent = value;
    parent.append(element);
    return element;
  }

  function renderEntries(entries) {
    if (!entries?.length) return;
    const location = document.querySelector('[data-cms-entries]');
    if (!location) return;
    const section = item(location, 'section');
    const container = item(section, 'div');
    container.className = 'container';
    for (const entry of entries) {
      const card = item(container, 'article');
      card.className = 'mb-4 p-4 border rounded';
      item(card, 'h3', entry.title);
      if (entry.subtitle) item(card, 'p', entry.subtitle).className = 'text-muted';
      const image = safeUrl(entry.image, ['https:']);
      if (image) {
        const photo = item(card, 'img');
        photo.src = image;
        photo.alt = entry.imageAlt || '';
        photo.loading = 'lazy';
        photo.width = 280;
        photo.className = 'img-fluid d-block mb-3';
      }
      if (entry.description) item(card, 'p', entry.description).style.whiteSpace = 'pre-line';
      for (const [label, url] of [['View details', entry.link], ['Open PDF', entry.attachment]]) {
        const href = safeUrl(url, ['https:', 'http:']);
        if (!href) continue;
        const link = item(card, 'a', label);
        link.href = href;
        link.className = 'me-3';
      }
    }
  }

  function applyContent(page) {
    const fields = new Map((page.sections || []).flatMap(section =>
      (section.fields || []).map(field => [field._key, field])));
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_COMMENT);
    while (walker.nextNode()) {
      const marker = walker.currentNode;
      if (!marker.data.startsWith('cms:')) continue;
      const field = fields.get(marker.data.slice(4));
      const original = marker.nextSibling;
      if (typeof field?.value === 'string' && original?.nodeType === Node.TEXT_NODE) {
        const leading = original.data.match(/^\s*/)[0];
        const trailing = original.data.match(/\s*$/)[0];
        const nextValue = leading + field.value + trailing;
        if (original.data !== nextValue) original.data = nextValue;
      }
    }

    document.querySelectorAll('[data-cms-image]').forEach(element => {
      const field = fields.get(element.dataset.cmsImage);
      const value = safeUrl(field?.photo || field?.value, ['https:', 'http:']);
      if (value && element.getAttribute('src') !== value) element.setAttribute('src', value);
      const alt = field?.alt;
      if (typeof alt === 'string' && alt.trim() && element.alt !== alt) element.alt = alt;
    });

    document.querySelectorAll('[data-cms-url]').forEach(element => {
      const field = fields.get(element.dataset.cmsUrl);
      const isLink = element.tagName === 'A';
      const value = safeUrl(field?.value, isLink ? ['https:', 'http:', 'mailto:', 'tel:'] : ['https:']);
      // Keep the HTML fallback when an older Sanity value points to a missing section.
      if (isLink && value?.startsWith('#') && value.length > 1 &&
          !document.getElementById(value.slice(1))) return;
      const attribute = isLink ? 'href' : 'src';
      if (value && element.getAttribute(attribute) !== value) element.setAttribute(attribute, value);
    });

    const browserTitle = typeof page.browserTitle === 'string' ? page.browserTitle.trim() : '';
    // Imported pages share one legacy title. Prefer the page-specific title until it is edited.
    if (browserTitle && browserTitle.toUpperCase() !== 'DR. SURABHI MEHROTRA') {
      document.title = browserTitle;
    }
    renderEntries(page.entries);
  }

  async function readContent(url, options) {
    const response = await fetch(url, options);
    if (!response.ok) throw new Error('Content request failed');
    const page = await response.json();
    if (!Array.isArray(page.sections)) throw new Error('Content response is incomplete');
    return page;
  }

  const { cmsPage: slug, cmsApi, cmsFallback } = document.body.dataset;
  if (slug) {
    const endpoint = new URL(cmsApi || '/api/content', location.href);
    endpoint.searchParams.set('page', slug);
    readContent(endpoint, { signal: AbortSignal.timeout(8000) })
      .catch(error => {
        if (!cmsFallback) throw error;
        return readContent(cmsFallback);
      })
      .then(applyContent)
      .catch(() => { /* Keep the original portfolio visible during a content service outage. */ });
  }
})();
