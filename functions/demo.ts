// GET /demo — the sample couple's full game (also used for record mode).

import { renderPage } from './_lib/page';
import type { Handler } from './_lib/types';

export const onRequestGet: Handler = async ({ request, env }) => {
  const url = new URL(request.url);
  const ar = url.searchParams.get('lang') === 'ar';
  return renderPage(env, request, '/game', {
    meta: {
      title: ar ? 'PixelCrush: العب العرض التجريبي' : 'PixelCrush demo: a tiny game made for someone you love',
      description: ar
        ? 'لعبة فيديو صغيرة عنكما أنتما الاثنين، مع ذكرياتكما وسؤال في النهاية.'
        : 'Play the sample: a 2-minute pixel game about a couple, their memories and one big question.',
      image: `${url.origin}/og/demo.png${ar ? '?lang=ar' : ''}`,
      url: `${url.origin}/demo`,
    },
    lang: ar ? 'ar' : 'en',
  });
};
