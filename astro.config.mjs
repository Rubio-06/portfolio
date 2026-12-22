import node from '@astrojs/node';
import { defineConfig, envField } from 'astro/config';

// Pages are prerendered; only src/pages/api/* runs on the server.
export default defineConfig({
  site: 'https://www.rubio-abela.fr',
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  trailingSlash: 'never',
  server: { port: 4321 },
  security: {
    // Needed behind the Coolify proxy: TLS ends there, so the real host comes from X-Forwarded-*.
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
