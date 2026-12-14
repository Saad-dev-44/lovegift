// Serves the built HTML pages with per-game link-preview tags and the game's
// data inlined, so the game starts without waiting for a second request.

import type { GameConfig } from '../../src/shared/config';
import { lookVersion, shareDescription, shareTitle } from '../../src/shared/share';
import type { Env } from './types';

/** Same policy as public/_headers: only our own scripts, inline JSON data is not executed. */
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'";

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** JSON that is safe inside a <script type="application/json"> element. */
export function safeJson(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\' + 'u003c');
}

export interface PageMeta {
  title: string;
  description: string;
  image?: string;
  url?: string;
}

export function metaTags(m: PageMeta): string {
  const tags = [
    `<title>${escapeHtml(m.title)}</title>`,
    `<meta name="description" content="${escapeHtml(m.description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="PixelCrush" />`,
    `<meta property="og:title" content="${escapeHtml(m.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(m.description)}" />`,
    `<meta name="twitter:card" content="${m.image ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${escapeHtml(m.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(m.description)}" />`,
  ];
  if (m.url) tags.push(`<meta property="og:url" content="${escapeHtml(m.url)}" />`);
  if (m.image) {
    tags.push(
      `<meta property="og:image" content="${escapeHtml(m.image)}" />`,
      `<meta property="og:image:width" content="1200" />`,
      `<meta property="og:image:height" content="632" />`,
      `<meta property="og:image:alt" content="Two pixel-art characters under a big heart" />`,
      `<meta name="twitter:image" content="${escapeHtml(m.image)}" />`,
    );
  }
  return tags.join('\n    ');
}

export function gameMeta(origin: string, id: string, config: GameConfig): PageMeta {
  return {
    title: shareTitle(config),
    description: shareDescription(config),
    image: `${origin}/og/${id}.png?v=${lookVersion(config)}`,
    url: `${origin}/g/${id}`,
  };
}

/** Fetches a built page (e.g. "/game") and injects tags + data. */
export async function renderPage(
  env: Env,
  request: Request,
  path: string,
  opts: { meta?: PageMeta; data?: unknown; lang?: string; status?: number },
): Promise<Response> {
  const res = await env.ASSETS.fetch(new URL(path, request.url));
  let html = await res.text();
  if (opts.meta) html = html.replace(/<title>[\s\S]*?<\/title>/, metaTags(opts.meta));
  if (opts.data !== undefined) {
    html = html.replace('</head>', `  <script id="pc-data" type="application/json">${safeJson(opts.data)}</script>\n  </head>`);
  }
  if (opts.lang === 'ar') html = html.replace(/<html lang="[a-z-]+"/, '<html lang="ar"');
  return new Response(html, {
    status: opts.status ?? 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'x-frame-options': 'SAMEORIGIN',
      'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
      'content-security-policy': CSP,
    },
  });
}
