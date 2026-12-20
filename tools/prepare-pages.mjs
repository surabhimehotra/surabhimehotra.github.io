import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';

const output = new URL('../dist/', import.meta.url);
const contentApi = 'https://surabhimehrotra.vercel.app/api/content';
const dataDirectory = new URL('content/', output);
const pages = (await readdir(output)).filter(file => file.endsWith('.html') && !/^google[0-9a-f]+\.html$/i.test(file));
await mkdir(dataDirectory, { recursive: true });

async function readPublishedContent(slug) {
  const endpoint = new URL(contentApi);
  endpoint.searchParams.set('page', slug);

  let failure;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const page = await response.json();
      if (!Array.isArray(page.sections)) throw new Error('Expected published sections');
      return page;
    } catch (error) {
      failure = error;
    }
  }
  throw new Error('Could not load published content for ' + slug, { cause: failure });
}

for (const file of pages) {
  const slug = file.slice(0, -5);
  const path = new URL(file, output);
  const html = await readFile(path, 'utf8');
  const usesSanity = /<script\b[^>]*\bsrc="\/?assets\/js\/sanity-content\.js"/i.test(html);
  const liveContentUrl = new URL(contentApi);
  liveContentUrl.searchParams.set('page', slug);
  const portable = html
    .replace(/\b(src|href)="\/assets\//g, '$1="assets/')
    .replace(/\bhref="(?:\/|\.\/)?index\.html(?=[#"])/g, 'href="/');
  const standalone = usesSanity ? portable
    .replace(/<head>/i, head => head + '\n  <link rel="preload" as="fetch" crossorigin="anonymous" href="' + liveContentUrl.href + '">')
    .replace(/(data-cms-page="[^"]+")/, '$1 data-cms-api="' + contentApi + '" data-cms-fallback="content/' + slug + '.json"')
    : portable;
  await writeFile(path, standalone);
  if (usesSanity) {
    await writeFile(new URL(slug + '.json', dataDirectory), JSON.stringify(await readPublishedContent(slug)));
  }
}

await writeFile(new URL('.nojekyll', output), '');
