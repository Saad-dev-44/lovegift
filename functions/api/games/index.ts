// POST /api/games  { config }  ->  { id, editToken, statusId }
// Creates a game (unpaid until unlocked). The edit token is returned once and
// only its hash is stored.

import { sanitizeConfig } from '../../../src/shared/config';
import { fail, json, rateLimited, readJson, tooMany } from '../../_lib/http';
import { ID_LEN, randomId, saveGame, sha256, STATUS_LEN, TOKEN_LEN, type GameRecord } from '../../_lib/store';
import type { Handler } from '../../_lib/types';

export const onRequestPost: Handler = async ({ request, env }) => {
  if (await rateLimited(request, 'create', 20, 3600)) return tooMany();
  const body = await readJson(request);
  if (!body) return fail(400, 'bad_request', 'Your game couldn’t be saved. Refresh the page and try again.');
  const now = Date.now();
  const editToken = randomId(TOKEN_LEN);
  const rec: GameRecord = {
    id: randomId(ID_LEN),
    statusId: randomId(STATUS_LEN),
    editHash: await sha256(editToken),
    config: sanitizeConfig(body.config),
    paid: false,
    createdAt: now,
    updatedAt: now,
  };
  await saveGame(env, rec, true);
  return json({ id: rec.id, editToken, statusId: rec.statusId, paid: false, config: rec.config }, 201);
};
