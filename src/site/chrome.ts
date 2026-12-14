// Header and footer shared by every website page.

import { heartBig } from '../game/art/world';
import type { Lang } from '../shared/config';
import { getTheme } from '../shared/themes';
import { CONTACT_EMAIL } from './brand';
import { h } from './dom';
import { s } from './strings';

let heartUrl = '';

export function heartIcon(): string {
  if (!heartUrl) heartUrl = heartBig(getTheme('valentine')).toDataURL();
  return heartUrl;
}

export function header(lang: Lang, opts: { onLang?: (next: Lang) => void; cta?: boolean } = {}): HTMLElement {
  const next: Lang = lang === 'ar' ? 'en' : 'ar';
  const langBtn = h('button', { type: 'button', class: 'lang-link', lang: next, 'aria-label': s(lang, 'langSwitchLabel') }, s(lang, 'langSwitch'));
  langBtn.addEventListener('click', () => {
    if (opts.onLang) opts.onLang(next);
    else {
      const url = new URL(location.href);
      url.searchParams.set('lang', next);
      location.replace(url.toString());
    }
  });
  const logo = h('a', { class: 'logo', href: lang === 'ar' ? '/?lang=ar' : '/' }, h('img', { class: 'px-img', src: heartIcon(), alt: '' }), 'PixelCrush');
  return h(
    'header',
    { class: 'site-head' },
    logo,
    h('div', { class: 'head-actions' }, langBtn, opts.cta ? h('a', { class: 'px-btn small-cta', href: '/create' }, s(lang, 'makeYours')) : null),
  );
}

export function footer(lang: Lang): HTMLElement {
  const q = lang === 'ar' ? '?lang=ar' : '';
  return h(
    'footer',
    { class: 'site-foot' },
    h(
      'div',
      { class: 'foot-inner' },
      h('p', null, s(lang, 'footerLine')),
      h(
        'nav',
        { 'aria-label': 'Legal' },
        h('a', { href: `/privacy${q}` }, s(lang, 'privacy')),
        h('a', { href: `/terms${q}` }, s(lang, 'terms')),
        h('a', { href: `/refund${q}` }, s(lang, 'refund')),
        h('a', { href: `mailto:${CONTACT_EMAIL}` }, `${s(lang, 'contact')}: ${CONTACT_EMAIL}`),
      ),
    ),
  );
}
