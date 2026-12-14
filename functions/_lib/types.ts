// The few Cloudflare types the functions need, written out here so the project
// does not depend on the full @cloudflare/workers-types package.

export interface KV {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expiration?: number; expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface Env {
  /** The KV namespace binding (Settings > Functions > KV namespace bindings). */
  GAMES: KV;
  /** Serves the built static files (game.html, status.html...). */
  ASSETS: { fetch(input: Request | string | URL, init?: RequestInit): Promise<Response> };
  /** Gumroad product page URL, e.g. https://you.gumroad.com/l/pixelcrush */
  GUMROAD_URL?: string;
  /** Gumroad product ID, shown in the product's License key settings. */
  GUMROAD_PRODUCT_ID?: string;
  /** Optional secret added to the Gumroad Ping URL (?secret=...). */
  GUMROAD_PING_SECRET?: string;
  /** Optional: a key that unlocks any game without paying. Only for testing. */
  TEST_LICENSE_KEY?: string;
}

export interface Ctx<P extends string = string> {
  request: Request;
  env: Env;
  params: Record<P, string | string[]>;
  waitUntil(promise: Promise<unknown>): void;
}

export type Handler<P extends string = string> = (ctx: Ctx<P>) => Promise<Response> | Response;
