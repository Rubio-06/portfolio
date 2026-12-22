import type { APIRoute } from 'astro';

export const prerender = false;

/** Former address of the sitemap, which @astrojs/sitemap now writes to /sitemap-index.xml. */
export const GET: APIRoute = ({ redirect }) => redirect('/sitemap-index.xml', 301);
