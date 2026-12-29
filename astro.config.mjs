// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://ertembiyik.com',
  output: 'static',
  devToolbar: {
    enabled: false,
  },
  integrations: [sitemap({ filter: (url) => !url.endsWith("/garland/") })],
  build: {
    inlineStylesheets: 'auto',
  },
  prefetch: false,
});
