import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // #imports only exists inside a Nuxt app; the tests stand in for one.
    alias: { '#imports': fileURLToPath(new URL('./test/nuxt-imports.ts', import.meta.url)) },
  },
  // Nuxt compiles this flag per bundle. Here the tests flip it.
  define: { 'import.meta.server': 'globalThis.__NUXT_SERVER__' },
});
