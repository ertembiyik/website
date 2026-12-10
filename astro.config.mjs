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
  // SOURCE: the whole stylesheet is ~4 KB; inlining it removes the only render-blocking request.
  build: {
    inlineStylesheets: 'always',
  },
  // INVARIANT: src/scripts/navigation.ts prefetches pages itself, with the request the client router sends.
  prefetch: false,
});
