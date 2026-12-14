// POST /api/answer { id, type: 'open' | 'progress' | 'yes', answers?, noAttempts? }
// The player's side of the Loyalty Test reports in: when the test was opened,
// the answers round by round (so the buyer can watch live), and the moment
// they said YES. Only the first play-through counts.

import { sanitizeAnswers, type Answers } from '../../src/shared/answers';
import { fail, json, rateLimited, readJson, tooMany } from '../_lib/http';
import { getGame, saveGame } from '../_lib/store';
import type { Handler } from '../_lib/types';

/** How many answers a set holds, to ignore a replay that knows less. */
function size(a: Answers | undefined): number {
  if (!a) return 0;
  return (a.first ? 1 : 0) + (a.ex ? 1 : 0) + (a.tot?.length ?? 0) + (a.quiz?.length ?? 0) + (a.lie?.length ?? 0) + (a.still?.length ?? 0) + (a.done ? 1 : 0);
}

export const onRequestPost: Handler = async ({ request, env }) => {
  if (await rateLimited(request, 'answer', 80, 600)) return tooMany();
  const body = await readJson(request);
  const type = body?.type;
  if (!body || (type !== 'open' && type !== 'yes' && type !== 'progress')) return fail(400, 'bad_request', 'Bad request.');
  const rec = await getGame(env, String(body.id ?? ''));
  if (!rec) return fail(404, 'not_found', 'This test doesn’t exist or has expired.');
  const now = Date.now();
  let changed = false;
  if (!rec.openedAt) {
    rec.openedAt = now;
    changed = true;
  }
  // Answers only reach the buyer for a paid test, until the big YES.
  if (rec.paid && !rec.answeredAt && (type === 'progress' || type === 'yes') && body.answers !== undefined) {
    const next = sanitizeAnswers(body.answers, rec.config);
    if (size(next) >= size(rec.answers)) {
      rec.answers = next;
      changed = true;
    }
  }
  if (rec.paid && !rec.answeredAt) {
    rec.lastSeen = now;
    changed = true;
  }
  if (type === 'yes' && rec.paid && !rec.answeredAt) {
    rec.answeredAt = now;
    const n = Number(body.noAttempts);
    rec.noAttempts = Number.isFinite(n) ? Math.max(0, Math.min(99, Math.round(n))) : 0;
    changed = true;
  }
  if (changed) await saveGame(env, rec);
  return json({ ok: true });
};
