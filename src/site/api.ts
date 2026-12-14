// Calls to the /api functions. Errors carry a message written for people.

import type { Answers } from '../shared/answers';
import type { GameConfig } from '../shared/config';

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('offline', 'You seem to be offline. Check your connection and try again.', 0);
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string; message?: string }) | null;
  if (!res.ok || !data) {
    throw new ApiError(data?.error ?? 'server', data?.message ?? 'Something went wrong on our side. Try again in a minute.', res.status);
  }
  return data;
}

export interface CreatedGame {
  id: string;
  editToken: string;
  statusId: string;
  paid: boolean;
  config: GameConfig;
}

export const createGame = (config: GameConfig) => call<CreatedGame>('POST', '/api/games', { config });

export const updateGame = (id: string, editToken: string, config: GameConfig) =>
  call<{ ok: true; paid: boolean; config: GameConfig }>('PUT', `/api/games/${encodeURIComponent(id)}`, { editToken, config });

export const fetchGame = (id: string) =>
  call<{ id: string; config: GameConfig; paid: boolean }>('GET', `/api/games/${encodeURIComponent(id)}`);

export const unlockGame = (id: string, editToken: string, licenseKey: string) =>
  call<{ ok: true; paid: true }>('POST', '/api/unlock', { id, editToken, licenseKey });

export interface StatusView {
  id: string;
  statusId: string;
  config: GameConfig;
  paid: boolean;
  createdAt: number;
  openedAt: number | null;
  answeredAt: number | null;
  noAttempts: number;
  answers: Answers;
  lastSeen: number | null;
  missing?: boolean;
}

export const fetchStatus = (sid: string) => call<StatusView>('GET', `/api/status/${encodeURIComponent(sid)}`);

/** Fire-and-forget event that survives the page closing. */
export function sendEvent(id: string, type: 'open' | 'progress' | 'yes', extra: { noAttempts?: number; answers?: Answers } = {}): void {
  const body = JSON.stringify({ id, type, ...extra });
  void fetch('/api/answer', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => undefined);
}

/** Reads the data the server inlined into the page, if any. */
export function inlineData<T>(): T | null {
  const el = document.getElementById('pc-data');
  if (!el?.textContent) return null;
  try {
    return JSON.parse(el.textContent) as T;
  } catch {
    return null;
  }
}
