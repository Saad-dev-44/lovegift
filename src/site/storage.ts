// What this browser remembers: the draft being built and the games it made
// (with their private edit tokens). Storage can be blocked, so every access is
// wrapped and the site still works without it.

import { cleanText, LIMITS, sanitizeConfig, type GameConfig } from '../shared/config';

export interface SavedGame {
  id: string;
  editToken: string;
  statusId: string;
  paid: boolean;
  from: string;
  to: string;
  createdAt: number;
}

const GAMES_KEY = 'pc-games';
const DRAFT_KEY = 'pc-draft';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function myGames(): SavedGame[] {
  const list = read<SavedGame[]>(GAMES_KEY, []);
  return Array.isArray(list) ? list.filter((g) => g && typeof g.id === 'string' && typeof g.editToken === 'string') : [];
}

export function myGame(id: string): SavedGame | undefined {
  return myGames().find((g) => g.id === id);
}

export function rememberGame(game: SavedGame): void {
  const list = myGames().filter((g) => g.id !== game.id);
  list.unshift(game);
  write(GAMES_KEY, list.slice(0, 30));
}

export function loadDraft(): { config: GameConfig; gameId?: string } | null {
  const d = read<{ config?: unknown; gameId?: string } | null>(DRAFT_KEY, null);
  if (!d || !d.config) return null;
  const raw = d.config as { v?: unknown; from?: { name?: unknown }; to?: { name?: unknown }; quiz?: unknown };
  // Drafts from the old memory game don't fit the Loyalty Test: start fresh.
  if (raw.v !== 2) return null;
  const config = sanitizeConfig(raw);
  // Keep empty names empty (sanitizeConfig would fill in "Me" / "You").
  config.from.name = cleanText(raw.from?.name, LIMITS.name);
  config.to.name = cleanText(raw.to?.name, LIMITS.name);
  // Keep half-written quiz questions (sanitizeConfig drops them).
  config.quiz = (Array.isArray(raw.quiz) ? raw.quiz : []).slice(0, LIMITS.quiz).map((x: unknown) => {
    const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
    const wrong = Array.isArray(o.wrong) ? o.wrong : [];
    return {
      q: cleanText(o.q, LIMITS.quizQ),
      right: cleanText(o.right, LIMITS.quizA),
      wrong: [cleanText(wrong[0], LIMITS.quizA), cleanText(wrong[1], LIMITS.quizA)],
    };
  });
  return { config, gameId: typeof d.gameId === 'string' ? d.gameId : undefined };
}

export function saveDraft(config: GameConfig, gameId?: string): boolean {
  return write(DRAFT_KEY, { config, gameId, savedAt: Date.now() });
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* ignore */
  }
}
