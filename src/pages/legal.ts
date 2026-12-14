import '../styles/site-fonts';
import '../styles/base.css';
import '../styles/site.css';
import type { Lang } from '../shared/config';
import { footer, header } from '../site/chrome';
import { $, h } from '../site/dom';
import { legalDoc, type LegalPage } from '../site/legal';
import { applyLang, pageLang, rememberLang } from '../site/strings';

// /privacy, /terms and /refund: one script, the page comes from <body data-page>.

const page = (document.body.dataset.page ?? 'privacy') as LegalPage;
let lang: Lang = pageLang();

function render(): void {
  applyLang(lang);
  const d = legalDoc(lang, page);
  document.title = `${d.title} · PixelCrush`;
  $('#head').replaceChildren(
    header(lang, {
      cta: true,
      onLang: (l) => {
        lang = l;
        rememberLang(l);
        render();
      },
    }),
  );
  $('#app').replaceChildren(
    h(
      'article',
      { class: 'panel legal' },
      h('h1', null, d.title),
      h('p', { class: 'legal-updated' }, d.updated),
      h('p', { class: 'legal-intro' }, d.intro),
      ...d.sections.map(([heading, paragraphs]) => h('section', null, h('h2', null, heading), ...paragraphs.map((p) => h('p', null, p)))),
    ),
  );
  $('#foot').replaceChildren(footer(lang));
}

render();
