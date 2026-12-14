// GET /g/:id — the game page for the person it was made for, with link-preview
// tags ("Sara, Adam made you something") and the game data inlined.

import { gameMeta, renderPage } from '../_lib/page';
import { getGame, publicGame } from '../_lib/store';
import type { Handler } from '../_lib/types';

export const onRequestGet: Handler<'id'> = async ({ request, env, params }) => {
  const id = String(params.id);
  const rec = await getGame(env, id);
  if (!rec) {
    return renderPage(env, request, '/game', { data: { id, missing: true }, status: 404 });
  }
  const origin = new URL(request.url).origin;
  return renderPage(env, request, '/game', {
    meta: gameMeta(origin, id, rec.config),
    data: publicGame(rec),
    lang: rec.config.lang,
  });
};
