import type { APIRoute } from 'astro';
import { getArticles, getProjects } from '../lib/content';

export const GET: APIRoute = async ({ site }) => {
  const articles = await getArticles();
  const entries: { path: string; lastmod?: Date }[] = [
    { path: '/' },
    { path: '/projets' },
    ...(await getProjects()).map(({ id }) => ({ path: `/projets/${id}` })),
    ...(articles.length > 0 ? [{ path: '/articles' }] : []),
    ...articles.map(({ id, data }) => ({
      path: `/articles/${id}`,
      lastmod: data.updated ?? data.date,
    })),
    { path: '/contact' },
  ];
  const urls = entries.map(({ path, lastmod }) => {
    const date = lastmod ? `<lastmod>${lastmod.toISOString().slice(0, 10)}</lastmod>` : '';
    return `  <url><loc>${new URL(path, site)}</loc>${date}</url>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
