import { globSync } from 'node:fs';
import { URL } from 'node:url';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';
import { defineConfig, envField } from 'astro/config';
import robotsTxt from 'astro-robots-txt';

const SITE = 'https://www.rubio-abela.fr';

// Pages with a "noindex" tag stay out of the sitemap: the thanks, the page not found, and the articles while there are none.
const hidden = ['/merci', '/en/thanks', '/en/404'];
if (globSync('src/content/articles/**/[!_]*.md').length === 0) {
  hidden.push('/articles', '/en/articles');
}

// Pages are prerendered; only src/pages/api/* runs on the server.
export default defineConfig({
  site: SITE,
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  trailingSlash: 'never',
  integrations: [
    sitemap({ filter: (page) => !hidden.includes(new URL(page).pathname.replace(/\/$/, '')) }),
    // The dev site is kept out of search engines by a "noindex" tag, which crawlers must be able to read.
    robotsTxt({ policy: [{ userAgent: '*', allow: '/', disallow: '/api/' }] }),
  ],
  server: { port: 4321 },
  security: {
    // Needed behind the proxy of the server: TLS ends there, so the real host comes from X-Forwarded-*.
    allowedDomains: [
      { hostname: 'rubio-abela.fr', protocol: 'https' },
      { hostname: '**.rubio-abela.fr', protocol: 'https' },
    ],
  },
  env: {
    schema: {
      // Runtime secrets, never written into the build.
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_TO: envField.string({
        context: 'server',
        access: 'secret',
        default: 'contact@rubio-abela.fr',
      }),
      CONTACT_FROM: envField.string({
        context: 'server',
        access: 'secret',
        default: 'Rubio Abela <no-reply@rubio-abela.fr>',
      }),
      // Address of the file server for icons and drawings (cdn/). Empty: the site serves them itself.
      PUBLIC_ASSETS_URL: envField.string({ context: 'client', access: 'public', default: '' }),
      // "true" on the dev environment keeps it out of search engines.
      PUBLIC_NOINDEX: envField.boolean({ context: 'client', access: 'public', default: false }),
    },
  },
});
