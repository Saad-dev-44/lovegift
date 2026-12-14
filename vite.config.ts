import { defineConfig, type Connect, type Plugin } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

/**
 * Pretty URLs used by the product. In production Cloudflare Pages does the same
 * rewrites (public/_redirects + Pages Functions); this plugin mirrors them for
 * `npm run dev` and `npm run preview`.
 */
const REWRITES: Array<[RegExp, string]> = [
  [/^\/demo\/?$/, '/game.html'],
  [/^\/g\/[A-Za-z0-9_-]+\/?$/, '/game.html'],
];

function rewrite(): Connect.NextHandleFunction {
  return (req, _res, next) => {
    const url = req.url ?? '/';
    const q = url.indexOf('?');
    const path = q >= 0 ? url.slice(0, q) : url;
    for (const [re, target] of REWRITES) {
      if (re.test(path)) {
        req.url = target + (q >= 0 ? url.slice(q) : '');
        break;
      }
    }
    next();
  };
}

function prettyUrls(): Plugin {
  return {
    name: 'pixelcrush-pretty-urls',
    configureServer(server) {
      server.middlewares.use(rewrite());
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite());
    },
  };
}

export default defineConfig({
  plugins: [prettyUrls()],
  resolve: {
    // The arcade-only Phaser build: same API, ~100 KB lighter (no Matter.js).
    alias: [{ find: /^phaser$/, replacement: `${root}node_modules/phaser/dist/phaser-arcade-physics.min.js` }],
  },
  optimizeDeps: { include: ['phaser'] },
  build: {
    target: ['es2020', 'safari14'],
    // Phaser is a single ~1.1 MB library (~285 KB gzipped); that is expected.
    chunkSizeWarningLimit: 1400,
    rollupOptions: {
      input: {
        main: `${root}index.html`,
        game: `${root}game.html`,
      },
    },
  },
});
