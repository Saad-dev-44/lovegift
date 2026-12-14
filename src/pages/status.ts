import '../styles/site-fonts';
import '../styles/base.css';
import '../styles/site.css';
import '../styles/status.css';
import { drawPortrait } from '../game/art/characters';
import { HESITATION_MS, PENALTY, scoreOf, tierOf, totCards, totPenalty, type Answers } from '../shared/answers';
import type { Gender, Lang } from '../shared/config';
import { locale, makeT, pick } from '../shared/i18n';
import { getTheme, type Gendered } from '../shared/themes';
import { fetchStatus, inlineData, type StatusView } from '../site/api';
import { footer, header, heartIcon } from '../site/chrome';
import { $, copyText, h, toast } from '../site/dom';
import { myGame } from '../site/storage';
import { applyLang, s, type SiteKey } from '../site/strings';

// The buyer's private results page: /s/:statusId. Every answer shows up here
// while their person plays; the page polls fast while the test is live.

const sid = location.pathname.match(/^\/s\/([A-Za-z0-9]+)/)?.[1] ?? '';
let view: StatusView | null = inlineData<StatusView>();
let lang: Lang = view?.config?.lang ?? 'en';
let celebrated = false;
let lastSig = '';
const t = (k: SiteKey, v: Record<string, string | number> = {}) => s(lang, k, v);

/** A player is "live" if the game reported progress this recently. */
const LIVE_MS = 90_000;

const REPORT = {
  en: {
    notOpened: '{to} hasn’t opened the test yet',
    live: '{to} is taking the test right now 👀',
    started: '{to} started the test',
    lastSeen: 'Last seen {time}',
    finished: '{to} finished the test',
    scoreSoFar: 'Loyalty so far',
    score: 'Final loyalty score',
    answers: 'Their answers',
    answersEmpty: 'Answers show up here as soon as they’re given.',
    pending: 'Not answered yet',
    openedFirst: 'Opened first',
    firstFrom: 'Your message 💘',
    firstEx: 'Their ex 🚩',
    firstCrush: 'The gym crush 👀',
    exAgain: 'When the ex texted again',
    exBlock: 'Blocked them 🔒',
    exRead: 'Left them on read 👀',
    exReply: 'Replied 🚩',
    secs: '{s}s',
    or: '{a} or {b}?',
    you: 'You 💘',
    timeUp: 'Ran out of time ⏰',
    hesitated: 'hesitated',
    right: 'Right ✓',
    wrongSaid: 'Wrong: “{a}”',
    yes: 'Yes',
    no: 'No',
    flagged: 'No 🚨 (the machine flags at random, just for fun)',
    stillYes: 'Yes 💘',
    stillNo: 'No 💔',
    stillQ: '…if I {x}',
    question: 'Your big question',
    saidYes: 'YES 💘',
    lost: 'points lost',
    honest: 'The phone, the ex and the lie detector are part of the game: no real messages were read or sent.',
  },
  ar: {
    notOpened: { f: 'لم تفتح {to} الاختبار بعد', m: 'لم يفتح {to} الاختبار بعد' },
    live: { f: '{to} تجيب على الاختبار الآن 👀', m: '{to} يجيب على الاختبار الآن 👀' },
    started: { f: 'بدأت {to} الاختبار', m: 'بدأ {to} الاختبار' },
    lastSeen: 'آخر نشاط {time}',
    finished: { f: 'أنهت {to} الاختبار', m: 'أنهى {to} الاختبار' },
    scoreSoFar: 'نسبة الولاء حتى الآن',
    score: 'نسبة الولاء النهائية',
    answers: 'الإجابات',
    answersEmpty: 'تظهر الإجابات هنا لحظة إرسالها.',
    pending: 'لم تتم الإجابة بعد',
    openedFirst: { f: 'فتحت أولًا', m: 'فتح أولًا' },
    firstFrom: 'رسالتك 💘',
    firstEx: { f: 'حبيبها السابق 🚩', m: 'حبيبته السابقة 🚩' },
    firstCrush: 'كراش الجيم 👀',
    exAgain: { f: 'حين راسلها السابق مجددًا', m: 'حين راسلته السابقة مجددًا' },
    exBlock: { f: 'حظرته 🔒', m: 'حظرها 🔒' },
    exRead: { f: 'تجاهلته 👀', m: 'تجاهلها 👀' },
    exReply: { f: 'ردّت عليه 🚩', m: 'ردّ عليها 🚩' },
    secs: '{s} ث',
    or: '{a} أم {b}؟',
    you: 'أنت 💘',
    timeUp: 'انتهى الوقت ⏰',
    hesitated: { f: 'تردّدت', m: 'تردّد' },
    right: 'صحيح ✓',
    wrongSaid: 'خطأ: «{a}»',
    yes: 'نعم',
    no: 'لا',
    flagged: 'لا 🚨 (الجهاز يكشف «الكذب» عشوائيًا، للمرح فقط)',
    stillYes: 'نعم 💘',
    stillNo: 'لا 💔',
    stillQ: '…لو {x}',
    question: 'سؤالك الكبير',
    saidYes: 'نعم 💘',
    lost: 'نقاط مخصومة',
    honest: 'الهاتف والحبيب السابق وكاشف الكذب جزء من اللعبة: لم تُقرأ أو تُرسل أي رسائل حقيقية.',
  },
} satisfies Record<Lang, Record<string, Gendered>>;

type ReportKey = keyof (typeof REPORT)['en'];

function when(ms: number): string {
  const d = new Date(ms);
  const loc = locale(lang);
  return t('stAt', {
    date: d.toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short' }),
    time: d.toLocaleTimeString(loc, { hour: 'numeric', minute: '2-digit' }),
  });
}

function portrait(v: StatusView, who: 'from' | 'to', frame: 'idle0' | 'cheer' | 'fall' = 'idle0'): HTMLImageElement {
  const img = h('img', { class: 'px-img', alt: v.config[who].name });
  img.src = drawPortrait(v.config[who].look, 1, frame, who === 'to').toDataURL();
  return img;
}

function timelineRow(done: boolean, label: string, detail: string): HTMLElement {
  return h('li', { class: done ? 'done' : 'todo' }, h('span', { class: 'mark', 'aria-hidden': 'true' }), h('span', { class: 'row-label' }, label), h('span', { class: 'row-detail' }, detail));
}

// ---------------------------------------------------------------------------
// The answers report

function reportSection(v: StatusView, gender: Gender): HTMLElement {
  const c = v.config;
  const a: Answers = v.answers ?? {};
  const r = (k: ReportKey, vars: Record<string, string | number> = {}) =>
    pick(REPORT[lang][k] as Gendered, gender).replace(/\{(\w+)\}/g, (_, x: string) => String(vars[x] ?? ''));
  const gt = makeT(lang, gender);
  const secs = (ms: number) => r('secs', { s: (ms / 1000).toFixed(1) });

  const item = (q: string, answer: string | null, opts: { lost?: number; note?: string; tone?: 'good' | 'bad' | '' } = {}) =>
    h(
      'li',
      { class: `answer-row ${answer === null ? 'is-pending' : ''} ${opts.tone ? `tone-${opts.tone}` : ''}` },
      h('span', { class: 'answer-q' }, q),
      h(
        'span',
        { class: 'answer-a' },
        h('b', null, answer ?? r('pending')),
        opts.note ? h('small', null, opts.note) : null,
        opts.lost ? h('span', { class: 'lost', title: r('lost'), dir: 'ltr' }, `−${opts.lost}`) : null,
      ),
    );
  const round = (emoji: string, title: string, rows: HTMLElement[]) =>
    h('section', { class: 'report-round' }, h('h3', null, h('span', { 'aria-hidden': 'true' }, emoji), ' ', title), h('ol', { class: 'answer-list' }, ...rows));

  const rounds: HTMLElement[] = [];

  // Round 1: the phone check
  const first = a.first;
  const ex = a.ex;
  rounds.push(
    round('📱', gt('rPhone'), [
      item(
        r('openedFirst'),
        first ? r(first.pick === 'from' ? 'firstFrom' : first.pick === 'ex' ? 'firstEx' : 'firstCrush') : null,
        first
          ? { note: secs(first.ms), tone: first.pick === 'from' ? 'good' : 'bad', lost: first.pick === 'ex' ? PENALTY.firstEx : first.pick === 'crush' ? PENALTY.firstCrush : 0 }
          : {},
      ),
      item(
        r('exAgain'),
        ex ? r(ex.pick === 'block' ? 'exBlock' : ex.pick === 'read' ? 'exRead' : 'exReply') : null,
        ex ? { note: secs(ex.ms), tone: ex.pick === 'block' ? 'good' : 'bad', lost: ex.pick === 'reply' ? PENALTY.exReply : ex.pick === 'read' ? PENALTY.exRead : 0 } : {},
      ),
    ]),
  );

  // Round 2: this or that
  const cards = totCards(c);
  if (cards.length)
    rounds.push(
      round(
        '⚡',
        gt('rTot'),
        cards.map((card, i) => {
          const x = a.tot?.[i];
          const q = r('or', { a: c.from.name, b: card.rival });
          if (!x) return item(q, null);
          const label = x.pick === 'a' ? r('you') : x.pick === 'b' ? card.rival : r('timeUp');
          const slow = x.pick === 'a' && x.ms > HESITATION_MS;
          return item(q, label, {
            note: x.pick === 'none' ? '' : `${secs(x.ms)}${slow ? ` · ${r('hesitated')}` : ''}`,
            tone: x.pick === 'a' && !slow ? 'good' : 'bad',
            lost: totPenalty(card, x.pick, x.ms),
          });
        }),
      ),
    );

  // Round 3: the quiz
  if (c.quiz.length)
    rounds.push(
      round(
        '🧠',
        gt('rQuiz'),
        c.quiz.map((qz, i) => {
          const x = a.quiz?.[i];
          if (!x) return item(qz.q, null);
          return x.pick === 0
            ? item(qz.q, r('right'), { tone: 'good' })
            : item(qz.q, r('wrongSaid', { a: qz.wrong[x.pick - 1] ?? '?' }), { tone: 'bad', lost: PENALTY.quizWrong });
        }),
      ),
    );

  // Round 4: the lie detector
  if (c.confess.length)
    rounds.push(
      round(
        '🚨',
        gt('rLie'),
        c.confess.map((q, i) => {
          const x = a.lie?.[i];
          if (!x) return item(q, null);
          if (x.flag) return item(q, r('flagged'), { tone: 'bad', lost: PENALTY.lieFlag });
          return item(q, r(x.yes ? 'yes' : 'no'), { tone: x.yes ? 'good' : '' });
        }),
      ),
    );

  // Round 5: would you still love me
  if (c.still.length)
    rounds.push(
      round(
        '🪱',
        gt('rStill'),
        c.still.map((s, i) => {
          const x = a.still?.[i];
          const q = r('stillQ', { x: s });
          if (!x) return item(q, null);
          return x.yes ? item(q, r('stillYes'), { tone: 'good' }) : item(q, r('stillNo'), { tone: 'bad', lost: PENALTY.stillNo });
        }),
      ),
    );

  // The big question
  const qText = c.question || pick(getTheme(c.theme).text[c.lang]?.defaultQuestion ?? '', gender);
  if (v.answeredAt || a.done) {
    const f = gender === 'f';
    const no = v.noAttempts === 0 ? t(f ? 'stNoZeroF' : 'stNoZero') : v.noAttempts === 1 ? t(f ? 'stNoOnceF' : 'stNoOnce') : t(f ? 'stNoF' : 'stNo', { n: v.noAttempts });
    rounds.push(round('💍', r('question'), [item(qText || '…', v.answeredAt ? r('saidYes') : null, v.answeredAt ? { note: no, tone: 'good' } : {})]));
  }

  return h(
    'section',
    { class: 'panel report', 'aria-labelledby': 'report-title' },
    h('h2', { id: 'report-title' }, r('answers')),
    v.openedAt ? null : h('p', { class: 'help' }, r('answersEmpty')),
    ...rounds,
    h('p', { class: 'help honest' }, r('honest')),
  );
}

// ---------------------------------------------------------------------------
// Page

function render(): void {
  applyLang(lang);
  $('#head').replaceChildren(header(lang, { onLang: (l) => ((lang = l), (lastSig = ''), render()) }));
  $('#foot').replaceChildren(footer(lang));
  const app = $('#app');
  if (!view || view.missing || !view.config) {
    app.replaceChildren(h('section', { class: 'panel status-card' }, h('h1', null, t('stMissing')), h('a', { class: 'px-btn', href: '/' }, t('makeYours'))));
    return;
  }
  const v = view;
  const to = v.config.to.name;
  const gender = v.config.to.gender;
  const a = v.answers ?? {};
  const r = (k: ReportKey, vars: Record<string, string | number> = {}) =>
    pick(REPORT[lang][k] as Gendered, gender).replace(/\{(\w+)\}/g, (_, x: string) => String(vars[x] ?? ''));
  document.title = `${t('stTitle', { to })} · PixelCrush`;

  const live = !!v.lastSeen && !a.done && !v.answeredAt && Date.now() - v.lastSeen < LIVE_MS;
  const f = gender === 'f';
  const headline = v.answeredAt
    ? t(f ? 'stYesF' : 'stYes', { to })
    : a.done
      ? r('finished', { to })
      : live
        ? r('live', { to })
        : v.openedAt
          ? r('started', { to })
          : r('notOpened', { to });

  const score = scoreOf(v.config, a);
  const gt = makeT(lang, gender);
  const tier = tierOf(score);
  const hasAnswers = Object.keys(a).length > 0;
  const scoreBlock = hasAnswers
    ? h(
        'div',
        { class: `score-block ${a.done ? 'is-final' : ''}`, 'data-level': score >= 85 ? 'high' : score >= 65 ? 'mid' : 'low' },
        h('p', { class: 'score-label' }, r(a.done ? 'score' : 'scoreSoFar')),
        h('p', { class: 'score-num' }, `${score}%`),
        h('div', { class: 'score-track', role: 'img', 'aria-label': `${score}%` }, h('span', { style: `--v:${score / 100}` })),
        a.done ? h('p', { class: `score-tier ${score >= 85 ? 'good' : 'bad'}` }, gt(`tier_${tier}`)) : null,
      )
    : null;

  const gameUrl = `${location.origin}/g/${v.id}`;
  const input = h('input', { class: 'input', type: 'text', readonly: true, value: gameUrl, 'aria-label': t('stGame') });
  const copy = h('button', { type: 'button', class: 'px-btn secondary' }, t('copy'));
  copy.addEventListener('click', async () => toast((await copyText(gameUrl, input)) ? t('copied') : t('copyFailed')));
  const mine = myGame(v.id);

  const parts: Array<HTMLElement | null> = [
    h(
      'section',
      { class: `panel status-card ${v.answeredAt ? 'is-yes' : ''}` },
      h('p', { class: 'status-kicker' }, t('stTitle', { to })),
      h('div', { class: 'status-couple' }, portrait(v, 'from'), h('img', { class: 'px-img heart', src: heartIcon(), alt: '' }), portrait(v, 'to', v.answeredAt ? 'cheer' : 'idle0')),
      live ? h('p', { class: 'live-badge' }, h('span', { class: 'live-dot', 'aria-hidden': 'true' }), 'LIVE') : null,
      h('h1', { class: 'status-headline', 'aria-live': 'polite' }, headline),
      !live && v.lastSeen && !a.done && !v.answeredAt ? h('p', { class: 'help' }, r('lastSeen', { time: when(v.lastSeen) })) : null,
      scoreBlock,
    ),
    v.paid ? reportSection(v, gender) : null,
    h(
      'section',
      { class: 'panel status-card status-meta' },
      h(
        'ol',
        { class: 'timeline' },
        timelineRow(true, t('stCreated'), when(v.createdAt)),
        timelineRow(v.paid, v.paid ? t('stUnlocked') : t('stNotUnlocked'), ''),
        timelineRow(!!v.openedAt, v.openedAt ? t('stOpened') : t('stNotOpened'), v.openedAt ? when(v.openedAt) : ''),
        timelineRow(!!v.answeredAt, v.answeredAt ? t('stAnswered') : t('stWaiting'), v.answeredAt ? when(v.answeredAt) : ''),
      ),
      !v.paid && mine ? h('a', { class: 'px-btn', href: `/create#game=${v.id}` }, t('stFinish')) : null,
      h('div', { class: 'field' }, h('p', { class: 'field-label' }, t('stGame')), h('div', { class: 'link-row' }, input, copy)),
      v.answeredAt ? null : h('p', { class: 'help' }, t('stAuto')),
    ),
  ];
  app.replaceChildren(...parts.filter((x): x is HTMLElement => x !== null));
  if (v.answeredAt && !celebrated) {
    celebrated = true;
    confetti();
  }
}

function confetti(): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = h('div', { class: 'rain', 'aria-hidden': 'true' });
  for (let i = 0; i < 26; i++) {
    const img = h('img', { class: 'px-img', src: heartIcon(), alt: '' });
    img.style.left = `${Math.random() * 100}%`;
    img.style.animationDelay = `${(Math.random() * 1.6).toFixed(2)}s`;
    img.style.animationDuration = `${(2.2 + Math.random() * 1.8).toFixed(2)}s`;
    layer.append(img);
  }
  document.body.append(layer);
  window.setTimeout(() => layer.remove(), 6000);
}

/** Re-renders only when something visible changed (keeps text selection otherwise). */
function renderIfChanged(): void {
  const live = !!view?.lastSeen && Date.now() - view.lastSeen < LIVE_MS;
  const sig = JSON.stringify(view) + live + lang;
  if (sig === lastSig) return;
  lastSig = sig;
  render();
}

/** Every 4 s while they play, every 20 s otherwise, and stop after the YES. */
function nextDelay(): number {
  if (!view || view.missing) return 20_000;
  return view.openedAt && !view.answers?.done ? 4_000 : 20_000;
}

let timer = 0;
async function refresh(): Promise<void> {
  window.clearTimeout(timer);
  if (view?.answeredAt) return;
  if (!document.hidden && sid) {
    try {
      view = await fetchStatus(sid);
    } catch {
      /* try again on the next tick */
    }
    renderIfChanged();
  }
  timer = window.setTimeout(() => void refresh(), nextDelay());
}

async function boot(): Promise<void> {
  if (!view && sid) {
    try {
      view = await fetchStatus(sid);
      lang = view.config.lang;
    } catch {
      view = null;
    }
  }
  renderIfChanged();
  timer = window.setTimeout(() => void refresh(), nextDelay());
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void refresh();
  });
}

void boot();
