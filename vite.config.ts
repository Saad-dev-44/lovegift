import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { pagesFunctions } from './dev/functions-plugin';

const root = fileURLToPath(new URL('.', import.meta.url));

// Every HTML page of the site. Cloudflare Pages serves them without ".html"
// (/create, /privacy...), and /g/:id, /s/:id and /demo go through /functions.
const PAGES = ['index', 'game', 'create', 'status', 'privacy', 'terms', 'refund'];

export default defineConfig({
  // `npm run dev` also runs the /functions API with a local KV store.
  plugins: [pagesFunctions(root)],
  build: {
    target: ['es2020', 'safari14'],
    rollupOptions: {
      input: Object.fromEntries(PAGES.map((p) => [p, `${root}${p}.html`])),
    },
  },
});
