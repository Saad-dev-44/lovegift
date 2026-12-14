// Turns a paid license key into an unlocked game. Used by /api/unlock (the
// buyer pastes the key) and /api/gumroad-ping (automatic, right after paying).

import { normaliseKey, verifyLicense } from './gumroad';
import { saveGame, sha256, type GameRecord } from './store';
import type { Env } from './types';

export type UnlockResult = { ok: true } | { ok: false; status: number; code: string; message: string };

const STATUS: Record<string, number> = { invalid: 400, refunded: 402, used: 409, unavailable: 502, not_configured: 503 };

export async function unlockGame(env: Env, rec: GameRecord, rawKey: unknown): Promise<UnlockResult> {
  if (rec.paid) return { ok: true };
  const key = normaliseKey(rawKey);
  if (!key) return { ok: false, status: 400, code: 'missing', message: 'Paste the license key from your Gumroad receipt.' };
  const keyHash = await sha256(key);
  const owner = await env.GAMES.get(`lic:${keyHash}`);
  if (owner && owner !== rec.id) {
    return { ok: false, status: 409, code: 'used', message: 'This key has already unlocked a game. Each purchase unlocks one game.' };
  }
  let test = false;
  if (!owner) {
    const result = await verifyLicense(env, key);
    if (!result.ok) return { ok: false, status: STATUS[result.code] ?? 400, code: result.code, message: result.message };
    rec.saleId = result.saleId;
    test = result.test === true;
  }
  rec.paid = true;
  rec.paidAt = Date.now();
  rec.updatedAt = rec.paidAt;
  if (!test) await env.GAMES.put(`lic:${keyHash}`, rec.id);
  await saveGame(env, rec, true);
  return { ok: true };
}
