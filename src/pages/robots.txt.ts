import type { APIRoute } from 'astro';

// Indexing on the dev site is blocked by a "noindex" tag, which crawlers must be able to read.
export const GET: APIRoute = ({ site }) =>
  new Response(
    `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${new URL('/sitemap.xml', site)}\n`,
  );
