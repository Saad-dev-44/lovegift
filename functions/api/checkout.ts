// GET /api/checkout?id=<game id> -> redirects to the Gumroad product page.
// The game id travels along as a URL parameter so the optional Gumroad Ping
// can unlock the right game automatically.

import { isId } from '../_lib/store';
import type { Handler } from '../_lib/types';

export const onRequestGet: Handler = async ({ request, env }) => {
  if (!env.GUMROAD_URL) {
    return new Response(
      '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Payments not set up</title>' +
        '<body style="font:18px/1.5 system-ui;padding:32px;max-width:560px;margin:auto"><h1>Payments are not set up yet</h1>' +
        '<p>The site owner still needs to add GUMROAD_URL in Cloudflare. Please try again later.</p></body>',
      { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } },
    );
  }
  const id = new URL(request.url).searchParams.get('id');
  const target = new URL(env.GUMROAD_URL);
  target.searchParams.set('wanted', 'true');
  if (isId(id)) target.searchParams.set('game', id);
  return Response.redirect(target.toString(), 302);
};
