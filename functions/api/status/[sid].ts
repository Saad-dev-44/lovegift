// GET /api/status/:statusId -> opened / answered times for the buyer.

import { fail, json } from '../../_lib/http';
import { getGameByStatus, statusView } from '../../_lib/store';
import type { Handler } from '../../_lib/types';

export const onRequestGet: Handler<'sid'> = async ({ env, params }) => {
  const rec = await getGameByStatus(env, String(params.sid));
  return rec ? json(statusView(rec)) : fail(404, 'not_found', 'This status page doesn’t exist or has expired.');
};
