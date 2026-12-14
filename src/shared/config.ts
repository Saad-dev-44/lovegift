// The game configuration: everything the buyer types into the builder.
// This file has no browser-only APIs so the Cloudflare Functions can import it
// and run exactly the same validation on the server.

import {
  CLOTH_COLORS,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFIT_STYLES,
  SKIN_TONES,
  type HairStyle,
  type OutfitStyle,
} from './palette';
import { DEFAULT_THEME, THEME_IDS, type ThemeId } from './themes';

export type Lang = 'en' | 'ar';
/** Grammatical gender, needed for Arabic sentences addressed to a person. */
export type Gender = 'f' | 'm';

export interface Look {
  skin: number;
  hair: HairStyle;
  hairColor: number;
  outfit: OutfitStyle;
  outfitColor: number;
  /** Color of the hijab and the cap. */
  accColor: number;
  glasses: boolean;
  hijab: boolean;
  beard: boolean;
  cap: boolean;
}

export interface Person {
  name: string;
  gender: Gender;
  look: Look;
}

/** One "How well do you know me?" question: the right answer and 1-2 wrong ones. */
export interface QuizItem {
  q: string;
  right: string;
  wrong: string[];
}

/**
 * A Loyalty Test. `from` (the buyer) writes it, `to` takes it. Every list may
 * be empty: a round with nothing in it is skipped. The phone check, the
 * verdict and the big question are always there.
 */
export interface GameConfig {
  v: 2;
  theme: ThemeId;
  lang: Lang;
  /** The buyer, who made the test and gets every answer. */
  from: Person;
  /** The person taking the test. */
  to: Person;
  /** YYYY-MM-DD, or '' when unknown. */
  metDate: string;
  /** Their celebrity crush: "{from} or {crush}?" ('' skips that card). */
  crush: string;
  /** "{from} or ...?" rivals, e.g. "a free trip to Paris". */
  tot: string[];
  /** "How well do you know me?" questions. */
  quiz: QuizItem[];
  /** Lie detector: flirty yes/no confessions. */
  confess: string[];
  /** "Would you still love me if I ..." endings, e.g. "was a worm". */
  still: string[];
  /** Shown after they say YES. */
  joke: string;
  /** '' means "use the theme's default question". */
  question: string;
}

/** Lengths are counted in visible characters (an emoji counts as one). */
export const LIMITS = {
  name: 20,
  crush: 24,
  tot: 5,
  totText: 40,
  quiz: 5,
  quizQ: 70,
  quizA: 32,
  confess: 3,
  confessText: 90,
  still: 4,
  stillText: 50,
  joke: 120,
  question: 70,
} as const;

export const DEFAULT_LOOK: Look = {
  skin: 2,
  hair: 'short',
  hairColor: 1,
  outfit: 'tee',
  outfitColor: 0,
  accColor: 1,
  glasses: false,
  hijab: false,
  beard: false,
  cap: false,
};

// Bidi overrides/isolates, zero-width space, BOM, line/paragraph separators and
// C0/C1 controls. ZWJ/ZWNJ (U+200C/D) are kept: emoji and Arabic need them.
const STRIP_RE = /[\u0000-\u001F\u007F-\u009F\u200B\u200E\u200F\u2028\u2029\u202A-\u202E\u2066-\u2069\uFEFF]/g;

type SegmenterLike = { segment(input: string): Iterable<{ segment: string }> };
let segmenter: SegmenterLike | null | undefined;

/** Splits text into user-perceived characters (graphemes). */
export function graphemes(text: string): string[] {
  if (segmenter === undefined) {
    const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: object) => SegmenterLike }).Segmenter;
    segmenter = Seg ? new Seg(undefined, { granularity: 'grapheme' }) : null;
  }
  if (segmenter) return Array.from(segmenter.segment(text), (s) => s.segment);
  return Array.from(text);
}

export function textLength(text: string): number {
  return graphemes(text).length;
}

/** Normalises whitespace, strips invisible/control characters and enforces a max length. */
export function cleanText(input: unknown, max: number): string {
  if (typeof input !== 'string') return '';
  const s = input
    .normalize('NFC')
    .replace(/[\t\n\r]+/g, ' ')
    .replace(STRIP_RE, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  const g = graphemes(s);
  return g.length > max ? g.slice(0, max).join('').trim() : s;
}

function cleanIndex(v: unknown, length: number, fallback: number): number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < length ? v : fallback;
}

function cleanEnum<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}

export function cleanLook(input: unknown): Look {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const d = DEFAULT_LOOK;
  return {
    skin: cleanIndex(o.skin, SKIN_TONES.length, d.skin),
    hair: cleanEnum(o.hair, HAIR_STYLES, d.hair),
    hairColor: cleanIndex(o.hairColor, HAIR_COLORS.length, d.hairColor),
    outfit: cleanEnum(o.outfit, OUTFIT_STYLES, d.outfit),
    outfitColor: cleanIndex(o.outfitColor, CLOTH_COLORS.length, d.outfitColor),
    accColor: cleanIndex(o.accColor, CLOTH_COLORS.length, d.accColor),
    glasses: o.glasses === true,
    hijab: o.hijab === true,
    beard: o.beard === true,
    cap: o.cap === true,
  };
}

function cleanPerson(input: unknown, fallbackName: string, fallbackGender: Gender): Person {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  return {
    name: cleanText(o.name, LIMITS.name) || fallbackName,
    gender: cleanEnum(o.gender, ['f', 'm'] as const, fallbackGender),
    look: cleanLook(o.look),
  };
}

export function cleanDate(v: unknown): string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return '';
  const d = new Date(`${v}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getUTCFullYear();
  // Reject impossible dates such as 2023-02-31, which Date silently rolls over.
  if (d.toISOString().slice(0, 10) !== v || year < 1940 || year > 2100) return '';
  return v;
}

function cleanList(v: unknown, max: number, len: number): string[] {
  return (Array.isArray(v) ? v : [])
    .map((x) => cleanText(x, len))
    .filter((x) => x.length > 0)
    .slice(0, max);
}

function cleanQuiz(v: unknown): QuizItem[] {
  const out: QuizItem[] = [];
  for (const raw of Array.isArray(v) ? v : []) {
    const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const q = cleanText(o.q, LIMITS.quizQ);
    const right = cleanText(o.right, LIMITS.quizA);
    const wrong = cleanList(o.wrong, 2, LIMITS.quizA).filter((w) => w.toLowerCase() !== right.toLowerCase());
    if (q && right && wrong.length) out.push({ q, right, wrong });
    if (out.length >= LIMITS.quiz) break;
  }
  return out;
}

/**
 * Turns any untrusted JSON into a valid GameConfig. Never throws: anything
 * missing or invalid falls back to a safe default.
 */
export function sanitizeConfig(input: unknown): GameConfig {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  return {
    v: 2,
    theme: cleanEnum(o.theme, THEME_IDS, DEFAULT_THEME),
    lang: cleanEnum(o.lang, ['en', 'ar'] as const, 'en'),
    from: cleanPerson(o.from, 'Me', 'm'),
    to: cleanPerson(o.to, 'You', 'f'),
    metDate: cleanDate(o.metDate),
    crush: cleanText(o.crush, LIMITS.crush),
    tot: cleanList(o.tot, LIMITS.tot, LIMITS.totText),
    quiz: cleanQuiz(o.quiz),
    confess: cleanList(o.confess, LIMITS.confess, LIMITS.confessText),
    still: cleanList(o.still, LIMITS.still, LIMITS.stillText),
    joke: cleanText(o.joke, LIMITS.joke),
    question: cleanText(o.question, LIMITS.question),
  };
}

/** Whole days between the date they met and `now` (null when unknown or in the future). */
export function daysTogether(metDate: string, now = new Date()): number | null {
  if (!metDate) return null;
  const start = Date.parse(`${metDate}T00:00:00Z`);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.floor((today - start) / 86_400_000);
  return days >= 0 ? days : null;
}
