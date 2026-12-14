// GET /s/:statusId — the buyer's private page: has it been opened? Did they say YES?

import { renderPage } from '../_lib/page';
import { getGameByStatus, statusView } from '../_lib/store';
import type { Handler } from '../_lib/types';

export const onRequestGet: Handler<'sid'> = async ({ request, env, params }) => {
  const sid = String(params.sid);
  const rec = await getGameByStatus(env, sid);
  return renderPage(env, request, '/status', {
    data: rec ? { statusId: sid, ...statusView(rec) } : { statusId: sid, missing: true },
    lang: rec?.config.lang,
    status: rec ? 200 : 404,
  });
};
