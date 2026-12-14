// GET /og/:id.png — the link-preview picture: the couple drawn in pixel art.

import { renderOgImage } from '../../src/og/card';
import type { GameConfig } from '../../src/shared/config';
import { SAMPLE_CONFIG, SAMPLE_CONFIG_AR } from '../../src/shared/sample';
import { getGame } from '../_lib/store';
import type { Handler } from '../_lib/types';

type CacheLike = { match(req: Request): Promise<Response | undefined>; put(req: Request, res: Response): Promise<void> };

export const onRequestGet: Handler<'id'> = async ({ request, env, params, waitUntil }) => {
  const m = String(params.id).match(/^([A-Za-z0-9]{1,24})\.png$/);
  if (!m) return new Response('Not found', { status: 404 });
  const cache = (globalThis as unknown as { caches?: { default?: CacheLike } }).caches?.default;
  const hit = await cache?.match(request).catch(() => undefined);
  if (hit) return hit;

  let config: GameConfig | null = null;
  if (m[1] === 'demo') config = new URL(request.url).searchParams.get('lang') === 'ar' ? SAMPLE_CONFIG_AR : SAMPLE_CONFIG;
  else config = (await getGame(env, m[1]))?.config ?? null;
  if (!config) return new Response('Not found', { status: 404 });

  const png = renderOgImage(config);
  const res = new Response(png.buffer as ArrayBuffer, {
    headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' },
  });
  if (cache) waitUntil(cache.put(request, res.clone()).catch(() => undefined));
  return res;
};
