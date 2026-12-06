import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parse } from 'parse5';

const documents = fs.readFileSync('studio/seed.ndjson', 'utf8').trim().split(/\r?\n/)
  .map(line => JSON.parse(line.replace(/^\uFEFF/, '')));
const records = documents.filter(document => document._type === 'portfolioPage');
const photos = documents.filter(document => document._type === 'scholarPhoto');
assert.ok(photos.length > 0);
for (const photo of photos) {
  const references = records.filter(record => record.sections.some(section =>
    section.fields.some(field => field.sharedPhoto?._ref === photo._id)));
  assert.deepEqual(references.map(record => record._id), ['page-about', 'page-scholars']);
}
const pages = ['index', 'about', 'education', 'experience', 'award', 'publications', 'scholars', 'uil'];
assert.deepEqual(records.map(record => record._id.slice(5)), pages);

function walk(node, visit) {
  visit(node);
  node.childNodes?.forEach(child => walk(child, visit));
}

for (const record of records) {
  const slug = record._id.slice(5);
  const html = fs.readFileSync('site/' + slug + '.html', 'utf8');
  const fields = record.sections.flatMap(section => section.fields);
  const bound = [];
  walk(parse(html), node => {
    if (node.nodeName === '#comment' && node.data.startsWith('cms:')) {
      const next = node.parentNode.childNodes[node.parentNode.childNodes.indexOf(node) + 1];
      assert.equal(next.nodeName, '#text');
      bound.push(node.data.slice(4));
    }
    for (const attr of node.attrs || []) {
      if (['data-cms-image', 'data-cms-url'].includes(attr.name)) bound.push(attr.value);
    }
  });
  assert.deepEqual(bound.sort(), fields.map(field => field._key).sort(), slug);
  assert.match(html, /data-cms-entries/);
  assert.match(html, /sanity-content\.js/);
  console.log(slug + ': ' + fields.length + ' imported content fields');
}

const { default: handler } = await import('../api/content.js');
const response = { statusCode: 0, setHeader() {}, status(code) { this.statusCode = code; return this; },
  json(data) { this.body = data; }, end() {} };
await handler({ method: 'POST', query: { page: 'index' } }, response);
assert.equal(response.statusCode, 405);
await handler({ method: 'GET', query: { page: 'unknown' } }, response);
assert.equal(response.statusCode, 404);
process.env.SANITY_PROJECT_ID = 'testproject';
const originalFetch = globalThis.fetch;
try {
  globalThis.fetch = async endpoint => {
    assert.equal(endpoint.searchParams.get('perspective'), 'published');
    assert.equal(endpoint.searchParams.get('$id'), '"page-index"');
    return { ok: true, json: async () => ({ result: { browserTitle: 'Published test' } }) };
  };
  await handler({ method: 'GET', query: { page: 'index' } }, response);
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.browserTitle, 'Published test');
} finally {
  globalThis.fetch = originalFetch;
}
