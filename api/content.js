const pageIds = new Set(['index', 'about', 'education', 'experience', 'award', 'publications', 'scholars', 'uil']);
const query = '*[_id == $id][0]{browserTitle,sections[]{fields[]{_key,kind,"value":coalesce(sharedPhoto->original,value),"alt":coalesce(sharedPhoto->alt,alt),"photo":coalesce(sharedPhoto->photo.asset->url,photo.asset->url)}},entries[]{title,subtitle,description,imageAlt,link,"image":image.asset->url,"attachment":attachment.asset->url}}';

const pagesOrigins = new Set([
  'https://prabhatsingh9893.github.io',
  'https://surabhimehotra.github.io'
]);

export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).end();
  }
  const origin = request.headers?.origin;
  const isPagesRequest = pagesOrigins.has(origin);
  response.setHeader('Vary', 'Origin');
  if (isPagesRequest) response.setHeader('Access-Control-Allow-Origin', origin);
  const slug = request.query.page;
  if (!pageIds.has(slug)) return response.status(404).json({ error: 'Unknown page' });

  const project = process.env.SANITY_STUDIO_PROJECT_ID || process.env.SANITY_PROJECT_ID;
  const dataset = process.env.SANITY_STUDIO_DATASET || process.env.SANITY_DATASET || 'production';
  if (!/^[a-z0-9]+$/.test(project || '') || !/^[a-z0-9_-]+$/.test(dataset)) {
    return response.status(503).json({ error: 'Sanity is not configured' });
  }

  const endpoint = new URL('https://' + project + '.api.sanity.io/v2025-02-19/data/query/' + dataset);
  endpoint.searchParams.set('perspective', 'published');
  endpoint.searchParams.set('query', query);
  endpoint.searchParams.set('$id', JSON.stringify('page-' + slug));

  try {
    const upstream = await fetch(endpoint, { signal: AbortSignal.timeout(6000) });
    if (!upstream.ok) return response.status(502).json({ error: 'Sanity is unavailable' });
    const { result } = await upstream.json();
    if (!result) return response.status(404).json({ error: 'Page has not been imported' });
    response.setHeader('Cache-Control', isPagesRequest
      ? 'no-store'
      : 'public, max-age=0, s-maxage=30, stale-while-revalidate=60');
    return response.status(200).json(result);
  } catch {
    return response.status(502).json({ error: 'Sanity is unavailable' });
  }
}
