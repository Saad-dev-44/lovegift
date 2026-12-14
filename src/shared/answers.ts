// What the player answered, how it is scored, and the safe server-side
// validation of answers sent from the browser. No browser-only APIs here.

import type { GameConfig } from './config';

export type FirstPick = 'from' | 'ex' | 'crush';
export type ExPick = 'block' | 'read' | 'reply';
export type TotPick = 'a' | 'b' | 'none';

export interface Answers {
  /** Phone check: which notification they opened first, and how fast. */
  first?: { pick: FirstPick; ms: number };
  /** Phone check: what they did with the ex's message, and how fast. */
  ex?: { pick: ExPick; ms: number };
  /** One per this-or-that card ("a" is always the buyer). */
  tot?: Array<{ pick: TotPick; ms: number }>;
  /** One per quiz question: 0 = the right answer, 1-2 = a wrong one. */
  quiz?: Array<{ pick: number }>;
  /** One per confession. `flag` = the (pixel) lie detector said "lie". */
  lie?: Array<{ yes: boolean; flag: boolean }>;
  /** One per "would you still love me if...". */
  still?: Array<{ yes: boolean }>;
  /** The verdict was shown. */
  done?: boolean;
}

/** Hesitating longer than this on a this-or-that card is "detected". */
export const HESITATION_MS = 2500;
/** Time allowed per this-or-that card. */
export const TOT_LIMIT_MS = 5000;

export interface TotCard {
  rival: string;
  crush: boolean;
}

/** The this-or-that cards in play order: the celebrity crush first, if any. */
export function totCards(c: GameConfig): TotCard[] {
  const cards: TotCard[] = c.tot.map((rival) => ({ rival, crush: false }));
  if (c.crush) cards.unshift({ rival: c.crush, crush: true });
  return cards.slice(0, 6);
}

/** Points lost per answer. Everyone starts at 100. */
export const PENALTY = {
  firstEx: 12,
  firstCrush: 8,
  exRead: 4,
  exReply: 15,
  totRival: 7,
  totCrush: 9,
  totNone: 5,
  totSlow: 3,
  quizWrong: 5,
  lieFlag: 4,
  stillNo: 6,
} as const;

/** Points lost by each single answer, in the order they were given. */
export function penalties(c: GameConfig, a: Answers): number[] {
  const out: number[] = [];
  if (a.first) out.push(a.first.pick === 'ex' ? PENALTY.firstEx : a.first.pick === 'crush' ? PENALTY.firstCrush : 0);
  if (a.ex) out.push(a.ex.pick === 'reply' ? PENALTY.exReply : a.ex.pick === 'read' ? PENALTY.exRead : 0);
  const cards = totCards(c);
  (a.tot ?? []).forEach((t, i) => out.push(totPenalty(cards[i], t.pick, t.ms)));
  for (const q of a.quiz ?? []) out.push(q.pick === 0 ? 0 : PENALTY.quizWrong);
  for (const l of a.lie ?? []) out.push(l.flag ? PENALTY.lieFlag : 0);
  for (const s of a.still ?? []) out.push(s.yes ? 0 : PENALTY.stillNo);
  return out;
}

export function totPenalty(card: TotCard | undefined, pick: TotPick, ms: number): number {
  if (pick === 'none') return PENALTY.totNone;
  if (pick === 'b') return card?.crush ? PENALTY.totCrush : PENALTY.totRival;
  return ms > HESITATION_MS ? PENALTY.totSlow : 0;
}

export const MIN_SCORE = 35;

export function scoreOf(c: GameConfig, a: Answers): number {
  const lost = penalties(c, a).reduce((s, n) => s + n, 0);
  return Math.max(MIN_SCORE, Math.min(100, 100 - lost));
}

export type Tier = 'certified' | 'loyal' | 'sus' | 'probe' | 'word';

export function tierOf(score: number): Tier {
  if (score >= 95) return 'certified';
  if (score >= 85) return 'loyal';
  if (score >= 70) return 'sus';
  if (score >= 55) return 'probe';
  return 'word';
}

// ---------------------------------------------------------------------------
// Validation (server side)

const ms = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(60_000, Math.round(v))) : 0);
const pickOf = <T extends string>(v: unknown, allowed: readonly T[]): T | null =>
  typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : null;
const arr = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);
const obj = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

/** Turns untrusted answers into valid ones that match the game's config. */
export function sanitizeAnswers(input: unknown, c: GameConfig): Answers {
  const o = obj(input);
  const out: Answers = {};
  const first = obj(o.first);
  const fp = pickOf(first.pick, ['from', 'ex', 'crush'] as const);
  if (fp) out.first = { pick: fp, ms: ms(first.ms) };
  const ex = obj(o.ex);
  const ep = pickOf(ex.pick, ['block', 'read', 'reply'] as const);
  if (ep) out.ex = { pick: ep, ms: ms(ex.ms) };

  const tot = arr(o.tot, totCards(c).length)
    .map((x) => ({ pick: pickOf(obj(x).pick, ['a', 'b', 'none'] as const), ms: ms(obj(x).ms) }))
    .filter((x): x is { pick: TotPick; ms: number } => x.pick !== null);
  if (tot.length) out.tot = tot;

  const quiz = arr(o.quiz, c.quiz.length).map((x, i) => {
    const p = obj(x).pick;
    const max = c.quiz[i].wrong.length;
    return { pick: typeof p === 'number' && Number.isInteger(p) && p >= 0 && p <= max ? p : 0 };
  });
  if (quiz.length) out.quiz = quiz;

  const lie = arr(o.lie, c.confess.length).map((x) => ({ yes: obj(x).yes === true, flag: obj(x).flag === true && obj(x).yes !== true }));
  if (lie.length) out.lie = lie;

  const still = arr(o.still, c.still.length).map((x) => ({ yes: obj(x).yes === true }));
  if (still.length) out.still = still;

  if (o.done === true) out.done = true;
  return out;
}
