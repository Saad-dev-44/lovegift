// Runs the Cloudflare Pages Functions (the /functions folder) inside `npm run dev`,
// with a local KV store saved to .dev-data/kv.json. In production Cloudflare runs
// the same files; this only mirrors their routing for local testing.

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import type { IncomingMessage } from 'node:http';
import path from 'node:path';
import type { Plugin, ViteDevServer } from 'vite';

interface Route {
  re: RegExp;
  keys: string[];
  file: string;
  dynamic: number;
}

function scanRoutes(dir: string, prefix = ''): Route[] {
  const out: Route[] = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name.startsWith('_')) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) {
      out.push(...scanRoutes(full, `${prefix}/${name}`));
      continue;
    }
    if (!name.endsWith('.ts')) continue;
    const base = name.slice(0, -3);
    const segs = [...prefix.split('/').filter(Boolean), ...(base === 'index' ? [] : [base])];
    const keys: string[] = [];
    const pattern = segs
      .map((s) => {
        const m = s.match(/^\[(\w+)\]$/);
        if (m) {
          keys.push(m[1]);
          return '([^/]+)';
        }
        return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      })
      .join('/');
    out.push({ re: new RegExp(`^/${pattern}/?$`), keys, file: full, dynamic: keys.length });
  }
  return out.sort((a, b) => a.dynamic - b.dynamic);
}

/** A KV namespace stored in a JSON file. */
class FileKV {
  private data: Record<string, { value: string; expiration?: number }> = {};

  constructor(private file: string) {
    try {
      this.data = JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      this.data = {};
    }
  }

  private save(): void {
    mkdirSync(path.dirname(this.file), { recursive: true });
    writeFileSync(this.file, JSON.stringify(this.data, null, 1));
  }

  async get(key: string): Promise<string | null> {
    const e = this.data[key];
    if (!e) return null;
    if (e.expiration && e.expiration * 1000 < Date.now()) {
      delete this.data[key];
      return null;
    }
    return e.value;
  }

  async put(key: string, value: string, opts: { expiration?: number; expirationTtl?: number } = {}): Promise<void> {
    const expiration = opts.expiration ?? (opts.expirationTtl ? Math.floor(Date.now() / 1000) + opts.expirationTtl : undefined);
    this.data[key] = { value, expiration };
    this.save();
  }

  async delete(key: string): Promise<void> {
    delete this.data[key];
    this.save();
  }
}

function loadDevVars(root: string): Record<string, string> {
  const vars: Record<string, string> = { TEST_LICENSE_KEY: 'PIXEL-TEST-KEY' };
  const file = path.join(root, '.dev.vars');
  if (!existsSync(file)) return vars;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) vars[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return vars;
}

function readBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

export function pagesFunctions(root: string): Plugin {
  return {
    name: 'pixelcrush-pages-functions',
    configureServer(server: ViteDevServer) {
      const routes = scanRoutes(path.join(root, 'functions'));
      const kv = new FileKV(path.join(root, '.dev-data', 'kv.json'));
      const vars = loadDevVars(root);

      const assets = {
        async fetch(input: Request | string | URL): Promise<Response> {
          const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, 'http://localhost');
          const file = path.join(root, `${url.pathname.replace(/\/$/, '') || '/index'}.html`);
          if (!existsSync(file)) return new Response('Not found', { status: 404 });
          const html = await server.transformIndexHtml(url.pathname, readFileSync(file, 'utf8'));
          return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
        },
      };

      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
        let route: Route | undefined;
        let match: RegExpMatchArray | null = null;
        for (const r of routes) {
          match = url.pathname.match(r.re);
          if (match) {
            route = r;
            break;
          }
        }
        if (!route || !match) {
          // Pretty URLs for static pages, like Cloudflare Pages: /create -> create.html
          if (!path.extname(url.pathname) && url.pathname !== '/' && existsSync(path.join(root, `${url.pathname}.html`))) {
            req.url = `${url.pathname}.html${url.search}`;
          }
          return next();
        }
        try {
          const mod = (await server.ssrLoadModule(route.file)) as Record<string, unknown>;
          const method = (req.method ?? 'GET').toUpperCase();
          const handler = (mod[`onRequest${method[0]}${method.slice(1).toLowerCase()}`] ?? mod.onRequest) as
            | ((ctx: unknown) => Promise<Response>)
            | undefined;
          if (!handler) {
            res.statusCode = 405;
            res.end('Method not allowed');
            return;
          }
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string') headers.set(k, v);
            else if (Array.isArray(v)) headers.set(k, v.join(', '));
          }
          const body = method === 'GET' || method === 'HEAD' ? undefined : new Uint8Array(await readBody(req)).buffer;
          const request = new Request(url, { method, headers, body });
          const params = Object.fromEntries(route.keys.map((k, i) => [k, decodeURIComponent(match![i + 1])]));
          const response = await handler({
            request,
            env: { ...vars, GAMES: kv, ASSETS: assets },
            params,
            waitUntil: () => undefined,
            data: {},
          });
          res.statusCode = response.status;
          response.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          server.config.logger.error(`[functions] ${route.file}: ${(err as Error).stack ?? err}`);
          res.statusCode = 500;
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ error: 'server', message: 'Server error (see the terminal).' }));
        }
      });
    },
  };
}
