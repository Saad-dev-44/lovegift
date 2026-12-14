// POST /api/unlock { id, editToken, licenseKey } -> { ok: true }
// Checks the Gumroad license key and unlocks the full game forever.

import { fail, json, rateLimited, readJson, tooMany } from '../_lib/http';
import { checkEditToken, getGame } from '../_lib/store';
import type { Handler } from '../_lib/types';
import { unlockGame } from '../_lib/unlock';

export const onRequestPost: Handler = async ({ request, env }) => {
  if (await rateLimited(request, 'unlock', 12, 600)) return tooMany();
  const body = await readJson(request);
  if (!body) return fail(400, 'bad_request', 'Something went wrong. Refresh the page and try again.');
  const rec = await getGame(env, String(body.id ?? ''));
  if (!rec) return fail(404, 'not_found', 'This game doesn’t exist or has expired.');
  if (!(await checkEditToken(rec, body.editToken))) {
    return fail(403, 'forbidden', 'This browser can’t unlock that game. Open your private edit link instead.');
  }
  const result = await unlockGame(env, rec, body.licenseKey);
  return result.ok ? json({ ok: true, paid: true }) : fail(result.status, result.code, result.message);
};
