// Gumroad license check.
// Docs: https://gumroad.com/api#licenses (POST /v2/licenses/verify)

import type { Env } from './types';

export type LicenseResult =
  | { ok: true; saleId?: string; test?: boolean }
  | { ok: false; code: 'invalid' | 'refunded' | 'used' | 'unavailable' | 'not_configured'; message: string };

interface VerifyResponse {
  success?: boolean;
  uses?: number;
  message?: string;
  purchase?: {
    sale_id?: string;
    product_id?: string;
    refunded?: boolean;
    chargebacked?: boolean;
    disputed?: boolean;
    dispute_won?: boolean;
  };
}

export function normaliseKey(key: unknown): string {
  return typeof key === 'string' ? key.trim().toUpperCase().slice(0, 64) : '';
}

/**
 * Checks a license key with Gumroad and counts one use of it. A key is accepted
 * only for a real, not refunded / charged back / disputed purchase that has not
 * been used before.
 */
export async function verifyLicense(env: Env, licenseKey: string): Promise<LicenseResult> {
  if (env.TEST_LICENSE_KEY && licenseKey === normaliseKey(env.TEST_LICENSE_KEY)) return { ok: true, test: true };
  if (!env.GUMROAD_PRODUCT_ID) {
    return { ok: false, code: 'not_configured', message: 'Payments are not set up yet. Please try again later.' };
  }
  if (!/^[A-Z0-9-]{8,64}$/.test(licenseKey)) {
    return { ok: false, code: 'invalid', message: 'That doesn’t look like a license key. Copy it from your Gumroad receipt email.' };
  }
  let data: VerifyResponse | null = null;
  try {
    const res = await fetch('https://api.gumroad.com/v2/licenses/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        product_id: env.GUMROAD_PRODUCT_ID,
        license_key: licenseKey,
        increment_uses_count: 'true',
      }),
    });
    data = (await res.json().catch(() => null)) as VerifyResponse | null;
    if (!data && res.status >= 500) throw new Error(`gumroad ${res.status}`);
  } catch {
    return { ok: false, code: 'unavailable', message: 'We couldn’t reach Gumroad to check your key. Try again in a minute.' };
  }
  if (!data?.success) {
    return { ok: false, code: 'invalid', message: 'This license key wasn’t found. Copy it again from your Gumroad receipt email.' };
  }
  const p = data.purchase ?? {};
  if (p.refunded || p.chargebacked || (p.disputed && !p.dispute_won)) {
    return { ok: false, code: 'refunded', message: 'This purchase was refunded or disputed, so it can’t unlock a game.' };
  }
  if ((data.uses ?? 1) > 1) {
    return { ok: false, code: 'used', message: 'This key has already unlocked a game. Each purchase unlocks one game.' };
  }
  return { ok: true, saleId: p.sale_id };
}
