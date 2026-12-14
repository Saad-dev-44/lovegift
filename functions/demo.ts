// GET /demo — the sample couple's full loyalty test (also used for record mode).

import { renderPage } from './_lib/page';
import type { Handler } from './_lib/types';

export const onRequestGet: Handler = async ({ request, env }) => {
  const url = new URL(request.url);
  const ar = url.searchParams.get('lang') === 'ar';
  return renderPage(env, request, '/game', {
    meta: {
      title: ar ? 'PixelCrush: جرّب اختبار الولاء 👀' : 'PixelCrush demo: take the loyalty test 👀',
      description: ar
        ? 'نموذج من اختبار الولاء: تفتيش الهاتف وكاشف الكذب وسؤال كبير في النهاية.'
        : 'Play a sample loyalty test: the phone check, the lie detector and one big question at the end.',
      image: `${url.origin}/og/demo.png${ar ? '?lang=ar' : ''}`,
      url: `${url.origin}/demo`,
    },
    lang: ar ? 'ar' : 'en',
  });
};
