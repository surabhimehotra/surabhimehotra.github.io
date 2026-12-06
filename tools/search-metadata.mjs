import { readFile, readdir, writeFile } from 'node:fs/promises';

const currentProductionUrl = 'https://surabhimehrotra.vercel.app';

export async function writeSearchMetadata(output) {
  const configuredUrl = new URL(process.env.PORTFOLIO_SITE_URL || currentProductionUrl);
  if (configuredUrl.protocol !== 'https:' || !/^https:\/\/[a-z0-9.-]+\/?$/i.test(configuredUrl.href)) {
    throw new Error('PORTFOLIO_SITE_URL must be an HTTPS origin without a path, port or credentials.');
  }

  const files = (await readdir(output)).filter(file => file.endsWith('.html')).sort();
  const locations = [];
  for (const file of files) {
    const page = new URL(file, output);
    const canonical = new URL(file === 'index.html' ? '/' : '/' + file, configuredUrl).href;
    const html = await readFile(page, 'utf8');
    if (!html.includes('</head>')) throw new Error('Cannot add metadata to ' + file);
    await writeFile(page, html.replace('</head>', '  <link rel="canonical" href="' + canonical + '">\n</head>'));
    locations.push('  <url><loc>' + canonical + '</loc></url>');
  }

  const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    locations.join('\n') + '\n</urlset>\n';
  await writeFile(new URL('sitemap.xml', output), sitemap);
  await writeFile(new URL('robots.txt', output),
    'User-agent: *\nAllow: /\nSitemap: ' + new URL('/sitemap.xml', configuredUrl).href + '\n');
}
