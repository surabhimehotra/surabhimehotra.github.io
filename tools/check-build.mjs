import assert from 'node:assert/strict';
import { access, cp, readFile, writeFile } from 'node:fs/promises';
import { parse } from 'parse5';

const site = new URL('../dist/', import.meta.url);
await access(new URL('index.html', site));
await access(new URL('publications.html', site));
await cp(new URL('../studio/dist/', import.meta.url), new URL('studio/', site), { recursive: true });
const studioPage = new URL('studio/index.html', site);
const studioHtml = await readFile(studioPage, 'utf8');
const html = studioHtml.replace('</head>', '<meta name="robots" content="noindex"></head>');
assert.notEqual(html, studioHtml, 'Studio needs a head element for the noindex directive.');
await writeFile(studioPage, html);
const scripts = [];
function walk(node) {
  if (node.tagName === 'script') {
    const src = node.attrs.find(attribute => attribute.name === 'src')?.value;
    if (src?.startsWith('/studio/')) scripts.push(src.slice(1));
  }
  node.childNodes?.forEach(walk);
}
walk(parse(html));
assert.ok(scripts.length, 'Studio must load its JavaScript from /studio.');
for (const script of scripts) await access(new URL(script, site));
const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
assert.equal(config.outputDirectory, 'dist');
assert.equal(config.routes[0].handle, 'filesystem');
assert.equal(config.routes[1].dest, '/studio/index.html');
console.log('Combined output includes the portfolio, Studio shell and Studio JavaScript.');
