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

export interface GameConfig {
  v: 1;
  theme: ThemeId;
  lang: Lang;
  /** The buyer: the character you play, walking towards `to`. */
  from: Person;
  /** The person the game is for: waits at the end of level 3. */
  to: Person;
  /** YYYY-MM-DD, or '' when unknown. */
  metDate: string;
  memories: string[];
  joke: string;
  /** '' means "use the theme's default question". */
  question: string;
}

/** Lengths are counted in visible characters (an emoji counts as one). */
export const LIMITS = {
  name: 20,
  memory: 90,
  memories: 5,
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

/**
 * Turns any untrusted JSON into a valid GameConfig. Never throws: anything
 * missing or invalid falls back to a safe default.
 */
export function sanitizeConfig(input: unknown): GameConfig {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const memories = (Array.isArray(o.memories) ? o.memories : [])
    .map((m) => cleanText(m, LIMITS.memory))
    .filter((m) => m.length > 0)
    .slice(0, LIMITS.memories);
  return {
    v: 1,
    theme: cleanEnum(o.theme, THEME_IDS, DEFAULT_THEME),
    lang: cleanEnum(o.lang, ['en', 'ar'] as const, 'en'),
    from: cleanPerson(o.from, 'Me', 'm'),
    to: cleanPerson(o.to, 'You', 'f'),
    metDate: cleanDate(o.metDate),
    memories,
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

/**
 * Which of the 15 hearts (3 levels x 5) carry a memory card, for 0-5 memories.
 * Level 1 always gets one or two so the free preview shows the idea, and the
 * last memory lands late in level 3, just before the couple meets.
 */
export function memorySlots(count: number): number[] {
  const table: Record<number, number[]> = {
    0: [],
    1: [4],
    2: [3, 13],
    3: [3, 8, 13],
    4: [1, 4, 8, 13],
    5: [1, 4, 6, 9, 13],
  };
  return table[Math.max(0, Math.min(5, count))];
}
