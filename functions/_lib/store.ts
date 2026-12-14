// How games are stored in the KV namespace.
//
//   g:<id>        the game record (JSON)
//   s:<statusId>  -> <id>, for the buyer's private status page
//   lic:<sha256 of license key> -> <id>, so one purchase unlocks one game
//
// Unpaid games expire after 60 days; unlocking makes them permanent.

import { sanitizeAnswers, type Answers } from '../../src/shared/answers';
import { sanitizeConfig, type GameConfig } from '../../src/shared/config';
import type { Env } from './types';

export interface GameRecord {
  id: string;
  statusId: string;
  /** SHA-256 of the edit token: the token itself is never stored. */
  editHash: string;
  config: GameConfig;
  paid: boolean;
  createdAt: number;
  updatedAt: number;
  paidAt?: number;
  saleId?: string;
  openedAt?: number;
  answeredAt?: number;
  noAttempts?: number;
  /** What the player answered so far (streamed in round by round). */
  answers?: Answers;
  /** Last time the player sent progress: "playing now" on the status page. */
  lastSeen?: number;
}

const UNPAID_DAYS = 60;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

export const ID_LEN = 12;
export const STATUS_LEN = 16;
export const TOKEN_LEN = 32;
export const isId = (v: unknown): v is string => typeof v === 'string' && new RegExp(`^[A-Za-z0-9]{${ID_LEN}}$`).test(v);
export const isStatusId = (v: unknown): v is string => typeof v === 'string' && new RegExp(`^[A-Za-z0-9]{${STATUS_LEN}}$`).test(v);

/** Unguessable random string (crypto random, no modulo bias). */
export function randomId(length: number): string {
  const out: string[] = [];
  const buf = new Uint8Array(length * 2);
  while (out.length < length) {
    crypto.getRandomValues(buf);
    for (const b of buf) {
      // 57 symbols: accept bytes below 228 (4 * 57) to avoid bias.
      if (b < 228 && out.length < length) out.push(ALPHABET[b % ALPHABET.length]);
    }
  }
  return out.join('');
}

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Constant-time comparison of two hex strings of equal length. */
export function sameHash(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function getGame(env: Env, id: string): Promise<GameRecord | null> {
  if (!isId(id)) return null;
  const raw = await env.GAMES.get(`g:${id}`);
  if (!raw) return null;
  try {
    const rec = JSON.parse(raw) as GameRecord;
    rec.config = sanitizeConfig(rec.config);
    if (rec.answers) rec.answers = sanitizeAnswers(rec.answers, rec.config);
    return rec;
  } catch {
    return null;
  }
}

function expiryFor(rec: GameRecord): { expiration?: number } {
  if (rec.paid) return {};
  const at = Math.floor(rec.createdAt / 1000) + UNPAID_DAYS * 86400;
  // KV needs the expiry at least 60 seconds in the future.
  return { expiration: Math.max(at, Math.floor(Date.now() / 1000) + 120) };
}

export async function saveGame(env: Env, rec: GameRecord, withStatusIndex = false): Promise<void> {
  const opts = expiryFor(rec);
  await env.GAMES.put(`g:${rec.id}`, JSON.stringify(rec), opts);
  if (withStatusIndex) await env.GAMES.put(`s:${rec.statusId}`, rec.id, opts);
}

export async function checkEditToken(rec: GameRecord, token: unknown): Promise<boolean> {
  if (typeof token !== 'string' || token.length !== TOKEN_LEN) return false;
  return sameHash(await sha256(token), rec.editHash);
}

/** What anyone with the game link may see. Never includes tokens or the status id. */
export function publicGame(rec: GameRecord) {
  return { id: rec.id, config: rec.config, paid: rec.paid };
}

/** What the buyer's private status page shows. */
export function statusView(rec: GameRecord) {
  return {
    id: rec.id,
    config: rec.config,
    paid: rec.paid,
    createdAt: rec.createdAt,
    openedAt: rec.openedAt ?? null,
    answeredAt: rec.answeredAt ?? null,
    noAttempts: rec.noAttempts ?? 0,
    answers: rec.answers ?? {},
    lastSeen: rec.lastSeen ?? null,
  };
}

export async function getGameByStatus(env: Env, statusId: string): Promise<GameRecord | null> {
  if (!isStatusId(statusId)) return null;
  const id = await env.GAMES.get(`s:${statusId}`);
  if (!id) return null;
  const rec = await getGame(env, id);
  return rec && rec.statusId === statusId ? rec : null;
}
