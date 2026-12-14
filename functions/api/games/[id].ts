// GET /api/games/:id                         -> { id, config, paid }   (public)
// PUT /api/games/:id { editToken, config }   -> { ok, paid, config }  (owner only)

import { sanitizeConfig } from '../../../src/shared/config';
import { fail, json, rateLimited, readJson, tooMany } from '../../_lib/http';
import { checkEditToken, getGame, publicGame, saveGame } from '../../_lib/store';
import type { Handler } from '../../_lib/types';

const notFound = () => fail(404, 'not_found', 'This game doesn’t exist or has expired.');

export const onRequestGet: Handler<'id'> = async ({ env, params }) => {
  const rec = await getGame(env, String(params.id));
  return rec ? json(publicGame(rec)) : notFound();
};

export const onRequestPut: Handler<'id'> = async ({ request, env, params }) => {
  if (await rateLimited(request, 'edit', 240, 3600)) return tooMany();
  const body = await readJson(request);
  if (!body) return fail(400, 'bad_request', 'Your changes couldn’t be saved. Refresh the page and try again.');
  const rec = await getGame(env, String(params.id));
  if (!rec) return notFound();
  if (!(await checkEditToken(rec, body.editToken))) {
    return fail(403, 'forbidden', 'This browser can’t edit that game. Open your private edit link instead.');
  }
  rec.config = sanitizeConfig(body.config);
  rec.updatedAt = Date.now();
  await saveGame(env, rec);
  return json({ ok: true, paid: rec.paid, config: rec.config });
};
