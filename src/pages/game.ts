import '../styles/fonts';
import '../styles/base.css';
import '../styles/game.css';
import { startGame, type GameOptions, type Stage } from '../game';
import { sanitizeConfig, type GameConfig } from '../shared/config';
import { SAMPLE_CONFIG, SAMPLE_CONFIG_AR } from '../shared/sample';
import { THEME_IDS, type ThemeId } from '../shared/themes';
import { fetchGame, inlineData, sendEvent } from '../site/api';
import { myGame } from '../site/storage';

// One page plays every test:
//   /g/:id   a real Loyalty Test (data inlined by functions/g/[id].ts)
//   /demo    the sample couple. Extras: ?lang=ar ?theme=... ?record=1 (9:16,
//            plays itself for screen recordings) and, for testing, ?auto=1
//            ?at=phone|tot|quiz|lie|still|verdict|question ?preview=1

interface PageData {
  id: string;
  config?: GameConfig;
  paid?: boolean;
  missing?: boolean;
}

const params = new URLSearchParams(location.search);
const stage = document.getElementById('stage')!;
const STAGES: Stage[] = ['title', 'phone', 'tot', 'quiz', 'lie', 'still', 'verdict', 'question'];
const startAt = (v: string | null): Stage => (STAGES.includes(v as Stage) ? (v as Stage) : 'title');

function notFound(): void {
  document.title = 'Game not found · PixelCrush';
  const ui = document.getElementById('ui')!;
  ui.replaceChildren();
  const card = document.createElement('div');
  card.className = 'screen card-layer';
  card.innerHTML =
    '<div class="card enter"><p class="card-kicker">TEST NOT FOUND</p>' +
    '<p class="card-text">This link doesn’t work any more. Unpaid previews are deleted after 60 days.</p>' +
    '<div class="finale-actions"><a class="px-btn" href="/" target="_top">Make your own</a></div></div>';
  ui.append(card);
}

async function realGame(id: string): Promise<void> {
  let data = inlineData<PageData>();
  if (!data || data.id !== id) {
    try {
      data = await fetchGame(id);
    } catch {
      data = { id, missing: true };
    }
  }
  if (data.missing || !data.config) return notFound();
  const config = sanitizeConfig(data.config);
  const paid = data.paid === true;
  // The buyer opening their own link must not tick "opened" on their status page.
  const owner = myGame(id) !== undefined || params.has('me');
  if (config.lang === 'ar') document.documentElement.lang = 'ar';

  const opts: GameOptions = {
    preview: !paid,
    makeYoursUrl: '/?ref=game',
    replyUrl: paid && !owner ? `/create?reply=${encodeURIComponent(id)}` : undefined,
    answerShared: paid && !owner,
    onStart: () => {
      if (!owner) sendEvent(id, 'open');
    },
    onProgress: (answers) => {
      if (!owner && paid) sendEvent(id, 'progress', { answers });
    },
    onAnswer: ({ noAttempts }) => {
      if (!owner && paid) sendEvent(id, 'yes', { noAttempts, answers: handle?.ctx.answers });
    },
  };
  if (!paid) {
    opts.previewEnd = owner
      ? {
          title: config.lang === 'ar' ? 'هذه معاينة' : 'This is the free preview',
          text:
            config.lang === 'ar'
              ? 'افتح الاختبار الكامل لتصبح كل الجولات والنتيجة والسؤال الكبير جاهزة للإرسال.'
              : 'Unlock the full test to get every round, the verdict and the big question, ready to send.',
          actions: [{ label: config.lang === 'ar' ? 'افتح الاختبار الكامل' : 'Unlock the full test', href: `/create#game=${id}`, primary: true }],
        }
      : {
          title: config.lang === 'ar' ? 'يتبع قريبًا…' : 'To be continued…',
          text:
            config.lang === 'ar'
              ? `${config.from.name} ${config.from.gender === 'f' ? 'ما زالت تجهّز' : 'ما زال يجهّز'} هذا الاختبار. ${config.to.gender === 'f' ? 'عودي' : 'عُد'} قريبًا 👀`
              : `${config.from.name} is still finishing this test. Check back soon 👀`,
          actions: [{ label: config.lang === 'ar' ? 'اصنع اختبارك' : 'Make your test', href: '/?ref=preview' }],
        };
  }
  const handle = startGame(stage, config, opts);
  expose(handle);
}

function demo(): void {
  const base = params.get('lang') === 'ar' ? SAMPLE_CONFIG_AR : SAMPLE_CONFIG;
  const theme = params.get('theme');
  const config: GameConfig = { ...base, theme: THEME_IDS.includes(theme as ThemeId) ? (theme as ThemeId) : base.theme };
  if (config.lang === 'ar') document.documentElement.lang = 'ar';
  const record = params.has('record');
  const embed = params.has('embed');
  if (embed) {
    // Inside the landing page: links open in the page itself, not the frame.
    document.addEventListener(
      'click',
      (e) => {
        const a = (e.target as Element | null)?.closest?.('a');
        if (a) a.target = '_top';
      },
      true,
    );
  }
  if (record) {
    document.body.classList.add('record-mode');
    stage.classList.add('force-portrait');
  }
  expose(
    startGame(stage, config, {
      autoplay: record || params.has('auto'),
      record,
      hideMute: record || embed,
      // ?loop=1: start over a while after the YES (the landing page hero).
      onAnswer: params.has('loop') ? () => window.setTimeout(() => location.reload(), 9000) : undefined,
      preview: params.has('preview'),
      startAt: startAt(params.get('at')),
      makeYoursUrl: params.has('embed') ? '/create?ref=landing' : '/create?ref=demo',
    }),
  );
}

function expose(handle: unknown): void {
  // Handy for debugging from the browser console.
  (window as unknown as { pixelcrush: unknown }).pixelcrush = handle;
}

const m = location.pathname.match(/^\/g\/([A-Za-z0-9]+)\/?$/);
if (m) void realGame(m[1]);
else demo();
