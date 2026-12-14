// Small helpers for JSON APIs: responses, safe body parsing, client IP and a
// basic per-IP rate limiter.

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...headers } });
}

/** An error the builder can show as-is: `message` is written for people. */
export function fail(status: number, code: string, message: string): Response {
  return json({ error: code, message }, status);
}

const MAX_BODY = 16 * 1024;

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const type = request.headers.get('content-type') ?? '';
  if (!type.includes('application/json')) return null;
  const text = await request.text();
  if (text.length > MAX_BODY) return null;
  try {
    const v = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function clientIp(request: Request): string {
  return request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
}

// ---------------------------------------------------------------------------
// Rate limiting: a per-isolate counter plus, where available, the data
// centre's cache. It is approximate on purpose (no extra KV writes) and only
// meant to stop floods, not to count precisely.

const counters = new Map<string, { n: number; reset: number }>();

type CacheLike = { match(url: string): Promise<Response | undefined>; put(url: string, res: Response): Promise<void> };

export async function rateLimited(request: Request, bucket: string, max: number, windowSec: number): Promise<boolean> {
  const key = `${bucket}:${clientIp(request)}`;
  const now = Date.now();
  let entry = counters.get(key);
  if (!entry || entry.reset < now) {
    entry = { n: 0, reset: now + windowSec * 1000 };
    counters.set(key, entry);
  }
  entry.n++;
  if (counters.size > 5000) {
    for (const [k, v] of counters) if (v.reset < now) counters.delete(k);
  }
  let shared = 0;
  const cache = (globalThis as unknown as { caches?: { default?: CacheLike } }).caches?.default;
  if (cache) {
    try {
      const url = `https://ratelimit.invalid/${encodeURIComponent(key)}`;
      const hit = await cache.match(url);
      shared = (hit ? Number(await hit.text()) || 0 : 0) + 1;
      await cache.put(url, new Response(String(shared), { headers: { 'cache-control': `max-age=${windowSec}` } }));
    } catch {
      /* the cache is optional */
    }
  }
  return Math.max(entry.n, shared) > max;
}

export function tooMany(): Response {
  return fail(429, 'rate_limited', 'Too many tries in a short time. Wait a few minutes and try again.');
}

export function methodNotAllowed(): Response {
  return fail(405, 'method', 'Method not allowed.');
}
