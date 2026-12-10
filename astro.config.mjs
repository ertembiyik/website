// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://ertembiyik.com',
  output: 'static',
  devToolbar: {
    enabled: false,
  },
  integrations: [sitemap()],
  build: {
    inlineStylesheets: 'always',
  },
  prefetch: false,
});
