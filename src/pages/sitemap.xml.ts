import type { APIRoute } from 'astro';
import { articlePaths, projectPaths } from '../lib/content';
import { LANGS, url, type Lang, type Route } from '../lib/i18n';

interface Entry {
  route: Route;
  lang: Lang;
  langs: readonly Lang[];
  child?: string;
  lastmod?: Date;
}

export const GET: APIRoute = async ({ site }) => {
  const address = (route: Route, lang: Lang, child?: string) =>
    new URL(url(route, lang, child), site).href;

  const entries: Entry[] = [];
  for (const lang of LANGS) {
    const projects = await projectPaths(lang);
    const articles = await articlePaths(lang);
    const pages: Route[] = ['home', 'projects', 'contact', 'notice', 'privacy', 'cookies'];
    if (articles.length > 0) pages.push('articles');
    entries.push(
      ...pages.map((route) => ({ route, lang, langs: LANGS })),
      ...projects.map(({ params, props }) => ({
        route: 'projects' as const,
        lang,
        langs: props.langs,
        child: params.slug,
      })),
      ...articles.map(({ params, props }) => ({
        route: 'articles' as const,
        lang,
        langs: props.langs,
        child: params.slug,
        lastmod: props.article.data.updated ?? props.article.data.date,
      })),
    );
  }

  const urls = entries.map(({ route, lang, langs, child, lastmod }) => {
    const alternates = langs
      .map(
        (code) =>
          `<xhtml:link rel="alternate" hreflang="${code}" href="${address(route, code, child)}"/>`,
      )
      .join('');
    const date = lastmod ? `<lastmod>${lastmod.toISOString().slice(0, 10)}</lastmod>` : '';
    return `  <url><loc>${address(route, lang, child)}</loc>${date}${alternates}</url>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
