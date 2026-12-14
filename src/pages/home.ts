import '../styles/site-fonts';
import '../styles/base.css';
import '../styles/site.css';
import '../styles/home.css';
import { drawPortrait } from '../game/art/characters';
import type { Lang } from '../shared/config';
import { SAMPLE_CONFIG, SAMPLE_CONFIG_AR } from '../shared/sample';
import { footer, header, heartIcon } from '../site/chrome';
import { $, h } from '../site/dom';
import { fill, homeCopy } from '../site/home-strings';
import { applyLang, pageLang, rememberLang } from '../site/strings';

// The landing page. The hero plays the real demo (an iframe on autoplay); the
// rest explains the rounds, shows the live results page and lets people try
// to press NO.

let lang: Lang = pageLang();
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const q = () => (lang === 'ar' ? '?lang=ar' : '');

function createUrl(ref: string): string {
  return `/create?ref=${ref}${lang === 'ar' ? '&lang=ar' : ''}`;
}

// ---------------------------------------------------------------------------
// Hero

function hero(): HTMLElement {
  const c = homeCopy(lang);
  const frame = h('div', { class: 'hero-phone', role: 'img', 'aria-label': c.demoLabel }, h('img', { class: 'px-img hero-phone-heart', src: heartIcon(), alt: '' }));
  // Load the playing demo once the page itself is ready, so it never slows the first paint.
  const load = () => {
    const src = `/demo?auto=1&embed=1&loop=1${lang === 'ar' ? '&lang=ar' : ''}`;
    const iframe = h('iframe', { src, title: c.demoLabel, tabindex: '-1', loading: 'lazy', 'aria-hidden': 'true' });
    iframe.addEventListener('load', () => frame.classList.add('ready'));
    frame.append(iframe);
  };
  if (document.readyState === 'complete') window.setTimeout(load, 300);
  else window.addEventListener('load', () => window.setTimeout(load, 300), { once: true });

  const tapeText = c.tape.repeat(6);
  return h(
    'section',
    { class: 'hero' },
    h('div', { class: 'tape', 'aria-hidden': 'true' }, h('span', null, tapeText), h('span', null, tapeText)),
    h(
      'div',
      { class: 'hero-inner' },
      h(
        'div',
        { class: 'hero-copy' },
        h('p', { class: 'hero-kicker' }, c.heroKicker),
        h('h1', { class: 'hero-title' }, c.heroTitle),
        h('p', { class: 'hero-sub' }, c.heroSub),
        h(
          'div',
          { class: 'hero-actions' },
          h('a', { class: 'px-btn big', href: createUrl('hero') }, c.heroCta),
          h('a', { class: 'px-btn secondary', href: `/demo${q()}` }, c.heroDemo),
        ),
        h('p', { class: 'hero-note' }, fill(c.heroNote)),
      ),
      frame,
    ),
  );
}

// ---------------------------------------------------------------------------
// Rounds and the ending

function rounds(): HTMLElement {
  const c = homeCopy(lang);
  return h(
    'section',
    { class: 'band rounds', 'aria-labelledby': 'rounds-title' },
    h('div', { class: 'band-head' }, h('h2', { id: 'rounds-title' }, c.roundsTitle), h('p', null, c.roundsSub)),
    h(
      'ol',
      { class: 'round-cards' },
      ...c.rounds.map(([emoji, title, text], i) =>
        h(
          'li',
          { class: 'round-card' },
          h('span', { class: 'round-n' }, fill(c.roundWord, { n: i + 1 })),
          h('span', { class: 'round-emoji', 'aria-hidden': 'true' }, emoji),
          h('h3', null, title),
          h('p', null, text),
        ),
      ),
    ),
    h(
      'div',
      { class: 'ending' },
      h('div', null, h('h3', null, c.endingTitle), h('p', null, c.endingText)),
      h('ul', { class: 'ending-list' }, ...c.ending.map(([emoji, text]) => h('li', null, h('span', { 'aria-hidden': 'true' }, emoji), text))),
    ),
  );
}

// ---------------------------------------------------------------------------
// The live results page, as a picture

function results(): HTMLElement {
  const c = homeCopy(lang);
  const sample = lang === 'ar' ? SAMPLE_CONFIG_AR : SAMPLE_CONFIG;
  const pic = (who: 'from' | 'to') => {
    const img = h('img', { class: 'px-img', alt: '' });
    img.src = drawPortrait(sample[who].look, 1, 'idle0', who === 'to').toDataURL();
    return img;
  };
  const rows = h(
    'ol',
    { class: 'mock-rows' },
    ...c.mock.rows.map(([qq, a, note, lost, tone]) =>
      h(
        'li',
        { class: `mock-row tone-${tone}` },
        h('span', { class: 'mock-q' }, qq),
        h('span', { class: 'mock-a' }, h('b', null, a), note ? h('small', null, note) : null, lost ? h('span', { class: 'lost', dir: 'ltr' }, lost) : null),
      ),
    ),
  );
  const phone = h(
    'div',
    { class: 'mock-phone', role: 'img', 'aria-label': `${c.mock.title}. ${c.mock.live}` },
    h(
      'div',
      { class: 'mock-screen', 'aria-hidden': 'true' },
      h('p', { class: 'mock-title' }, c.mock.title),
      h('div', { class: 'mock-couple' }, pic('from'), h('img', { class: 'px-img mock-heart', src: heartIcon(), alt: '' }), pic('to')),
      h('p', { class: 'mock-live' }, h('i', null), 'LIVE'),
      h('p', { class: 'mock-head' }, c.mock.live),
      h('div', { class: 'mock-score' }, h('span', null, c.mock.soFar), h('b', null, '86%'), h('div', { class: 'mock-track' }, h('i', null))),
      rows,
    ),
  );
  // One reveal: the answers drop in one by one when the phone scrolls into view.
  if (!reduced && 'IntersectionObserver' in window) {
    phone.classList.add('waiting');
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          phone.classList.remove('waiting');
          phone.classList.add('play');
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(phone);
  }
  return h(
    'section',
    { class: 'band results', 'aria-labelledby': 'results-title' },
    h('div', { class: 'results-copy' }, h('h2', { id: 'results-title' }, c.resultsTitle), h('p', null, c.resultsText)),
    phone,
  );
}

// ---------------------------------------------------------------------------
// Try to press NO

function noToy(): HTMLElement {
  const c = homeCopy(lang);
  const arena = h('div', { class: 'no-arena' });
  const yes = h('button', { type: 'button', class: 'px-btn no-yes' }, c.noYes);
  const no = h('button', { type: 'button', class: 'px-btn secondary no-no' }, c.noNo);
  const line = h('p', { class: 'no-line', 'aria-live': 'polite' });
  arena.append(h('div', { class: 'no-buttons' }, yes, no));
  let dodges = 0;
  let scale = 1;

  const dodge = () => {
    dodges++;
    scale = Math.min(1.9, scale + 0.15);
    yes.style.setProperty('--s', String(scale));
    line.textContent = c.noLines[(dodges - 1) % c.noLines.length];
    if (dodges >= 9) {
      // NO gives up and becomes another YES.
      no.textContent = c.noYes;
      no.className = 'px-btn no-yes';
      no.style.cssText = '';
      no.onclick = said;
      return;
    }
    const a = arena.getBoundingClientRect();
    const b = no.getBoundingClientRect();
    const maxX = Math.max(0, a.width - b.width - 8);
    const maxY = Math.max(0, a.height - b.height - 8);
    no.classList.add('running');
    no.style.left = `${Math.round(4 + Math.random() * maxX)}px`;
    no.style.top = `${Math.round(4 + Math.random() * maxY)}px`;
  };
  const said = () => {
    line.textContent = c.noDone;
    arena.classList.add('said');
    burst(arena);
  };
  no.addEventListener('pointerenter', (e) => {
    if ((e as PointerEvent).pointerType === 'mouse' && dodges < 9) dodge();
  });
  no.addEventListener('pointerdown', (e) => {
    if (dodges < 9) {
      e.preventDefault();
      dodge();
    }
  });
  no.addEventListener('click', (e) => {
    if (dodges < 9) {
      e.preventDefault();
      dodge();
    }
  });
  yes.addEventListener('click', said);

  return h(
    'section',
    { class: 'band no-band', 'aria-labelledby': 'no-title' },
    h('div', { class: 'band-head' }, h('h2', { id: 'no-title' }, c.noTitle), h('p', null, c.noText)),
    arena,
    line,
  );
}

function burst(host: HTMLElement): void {
  if (reduced) return;
  const layer = h('div', { class: 'burst', 'aria-hidden': 'true' });
  for (let i = 0; i < 16; i++) {
    const img = h('img', { class: 'px-img', src: heartIcon(), alt: '' });
    img.style.setProperty('--x', `${Math.round((Math.random() - 0.5) * 320)}px`);
    img.style.setProperty('--y', `${Math.round(-60 - Math.random() * 180)}px`);
    img.style.setProperty('--d', `${(0.8 + Math.random() * 0.7).toFixed(2)}s`);
    layer.append(img);
  }
  host.append(layer);
  window.setTimeout(() => layer.remove(), 1800);
}

// ---------------------------------------------------------------------------
// How it works, price, FAQ, final call

function steps(): HTMLElement {
  const c = homeCopy(lang);
  return h(
    'section',
    { class: 'band steps', 'aria-labelledby': 'steps-title' },
    h('div', { class: 'band-head' }, h('h2', { id: 'steps-title' }, c.stepsTitle), h('p', { class: 'instant' }, c.instant)),
    h('ol', { class: 'step-list' }, ...c.steps.map(([title, text], i) => h('li', null, h('span', { class: 'step-n' }, i + 1), h('h3', null, title), h('p', null, fill(text))))),
    h('div', { class: 'reply-note' }, h('h3', null, c.replyTitle), h('p', null, c.replyText)),
  );
}

function price(): HTMLElement {
  const c = homeCopy(lang);
  return h(
    'section',
    { class: 'band price-band', 'aria-labelledby': 'price-title' },
    h(
      'div',
      { class: 'panel price-card' },
      h('h2', { id: 'price-title' }, c.priceTitle),
      h('p', { class: 'price-big' }, fill('{price}')),
      h('p', null, c.priceSub),
      h('ul', { class: 'includes' }, ...c.includes.map((x) => h('li', null, x))),
      h('a', { class: 'px-btn big', href: createUrl('price') }, c.heroCta),
      h('p', { class: 'help' }, fill(c.guarantee)),
    ),
  );
}

function faq(): HTMLElement {
  const c = homeCopy(lang);
  return h(
    'section',
    { class: 'band faq', 'aria-labelledby': 'faq-title' },
    h('h2', { id: 'faq-title' }, c.faqTitle),
    h('div', { class: 'faq-list' }, ...c.faq.map(([qq, a]) => h('details', null, h('summary', null, qq), h('p', null, fill(a))))),
    h('p', null, h('a', { href: `/privacy${q()}` }, c.privacyLink)),
  );
}

/** Days until Feb 14 in the visitor's time zone, shown from Jan 1 to Feb 14. */
function valentineLine(): string {
  const c = homeCopy(lang);
  const now = new Date();
  const m = now.getMonth();
  const d = now.getDate();
  if (!(m === 0 || (m === 1 && d <= 14))) return '';
  const today = new Date(now.getFullYear(), m, d);
  const vday = new Date(now.getFullYear(), 1, 14);
  const n = Math.round((vday.getTime() - today.getTime()) / 86_400_000);
  return n === 0 ? c.vdayToday : n === 1 ? c.vdayTomorrow : fill(c.vdayIn, { n });
}

function finalCall(): HTMLElement {
  const c = homeCopy(lang);
  const vday = valentineLine();
  return h(
    'section',
    { class: 'final' },
    h('h2', null, c.finalTitle),
    vday ? h('p', { class: 'vday' }, vday) : null,
    h('p', null, c.instant),
    h('a', { class: 'px-btn big', href: createUrl('final') }, c.heroCta),
  );
}

// ---------------------------------------------------------------------------

function render(): void {
  applyLang(lang);
  document.title = homeCopy(lang).metaTitle;
  $('#head').replaceChildren(
    header(lang, {
      cta: true,
      onLang: (l) => {
        lang = l;
        rememberLang(l);
        const url = new URL(location.href);
        url.searchParams.set('lang', l);
        history.replaceState(null, '', url);
        render();
      },
    }),
  );
  $('#app').replaceChildren(hero(), rounds(), results(), noToy(), steps(), price(), faq(), finalCall());
  $('#foot').replaceChildren(footer(lang));
}

render();
