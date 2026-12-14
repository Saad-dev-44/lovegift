// POST /api/gumroad-ping?secret=...   (optional, set up in Gumroad > Settings > Advanced > Ping)
// Gumroad calls this right after a sale. If the checkout link carried ?game=<id>,
// the game is unlocked automatically and the buyer doesn't need to paste the key.
// The sale is double-checked with Gumroad's license API before anything changes.

import { json } from '../_lib/http';
import { getGame, sameHash, sha256 } from '../_lib/store';
import type { Handler } from '../_lib/types';
import { unlockGame } from '../_lib/unlock';

export const onRequestPost: Handler = async ({ request, env }) => {
  const secret = new URL(request.url).searchParams.get('secret') ?? '';
  if (!env.GUMROAD_PING_SECRET || !sameHash(await sha256(secret), await sha256(env.GUMROAD_PING_SECRET))) {
    return json({ ok: false }, 403);
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false }, 400);
  }
  const productId = String(form.get('product_id') ?? '');
  const licenseKey = form.get('license_key');
  const gameId = String(form.get('url_params[game]') ?? '');
  // Always answer 200 so Gumroad doesn't retry forever; the buyer can still paste the key.
  if (!licenseKey || !gameId || (env.GUMROAD_PRODUCT_ID && productId && productId !== env.GUMROAD_PRODUCT_ID)) {
    return json({ ok: false, reason: 'ignored' });
  }
  const rec = await getGame(env, gameId);
  if (!rec) return json({ ok: false, reason: 'no_game' });
  const result = await unlockGame(env, rec, licenseKey);
  return json({ ok: result.ok });
};
