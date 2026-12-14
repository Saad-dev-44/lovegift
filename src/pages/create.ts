import '../styles/site-fonts';
import '../styles/base.css';
import '../styles/game.css';
import '../styles/site.css';
import '../styles/create.css';
import { drawPortrait } from '../game/art/characters';
import { groundCanvas } from '../game/art/world';
import type { GameHandle } from '../game';
import { characterEditor, randomLook } from '../builder/character';
import {
  cleanDate,
  daysTogether,
  DEFAULT_LOOK,
  graphemes,
  LIMITS,
  sanitizeConfig,
  textLength,
  type GameConfig,
  type Gender,
  type Lang,
  type Person,
  type QuizItem,
} from '../shared/config';
import { formatNumber, pick } from '../shared/i18n';
import { DEFAULT_COUNT, presets } from '../shared/presets';
import { shareMessage, shareTitle } from '../shared/share';
import { DEFAULT_THEME, getTheme, THEME_IDS, type ThemeId } from '../shared/themes';
import { PRICE } from '../site/brand';
import { ApiError, createGame, fetchGame, unlockGame, updateGame } from '../site/api';
import { footer, header, heartIcon } from '../site/chrome';
import { $, copyText, debounce, h, toast } from '../site/dom';
import { clearDraft, loadDraft, myGame, rememberGame, saveDraft, type SavedGame } from '../site/storage';
import { applyLang, errorMessage, list, pageLang, QUESTION_IDEAS, rememberLang, s, THEME_LABELS, type SiteKey } from '../site/strings';

type Step = 1 | 2 | 3 | 4;
type Who = 'from' | 'to';

// ---------------------------------------------------------------------------
// State

const params = new URLSearchParams(location.search);
let lang: Lang = pageLang();
let config: GameConfig = freshConfig(lang);
let step: Step = 1;
let editing: Who = 'from';
let game: SavedGame | null = null;
let replyFrom = '';
let saveState: 'draft' | 'saving' | 'saved' = 'draft';
let waitingForPayment = false;

const app = $('#app');
const t = (key: SiteKey, vars: Record<string, string | number> = {}) => s(lang, key, vars);
const isDesktop = window.matchMedia('(min-width: 980px)');

function freshConfig(l: Lang): GameConfig {
  const theme = params.get('theme');
  const c: GameConfig = {
    v: 2,
    theme: THEME_IDS.includes(theme as ThemeId) ? (theme as ThemeId) : DEFAULT_THEME,
    lang: l,
    from: { name: '', gender: 'm', look: { ...DEFAULT_LOOK, hair: 'short', hairColor: 0, outfit: 'hoodie', outfitColor: 4 } },
    to: { name: '', gender: 'f', look: { ...DEFAULT_LOOK, skin: 1, hair: 'long', hairColor: 2, outfit: 'dress', outfitColor: 0 } },
    metDate: '',
    crush: '',
    tot: [],
    quiz: [],
    confess: [],
    still: [],
    joke: '',
    question: '',
  };
  return { ...c, ...defaultContent(c, l) };
}

const persistDraft = debounce(() => saveDraft(config, game?.id), 300);
const syncServer = debounce(() => void saveToServer().catch(showError), 1500);

/** Call after every change to `config`. */
function changed(): void {
  persistDraft();
  if (game) {
    setSave('saving');
    syncServer();
  }
  schedulePreview();
}

function showError(err: unknown): void {
  toast(err instanceof ApiError ? errorMessage(lang, err.code, err.message) : errorMessage(lang, undefined, undefined), 'error');
  setSave('draft');
}

function setSave(state: typeof saveState): void {
  saveState = state;
  const el = document.querySelector('.save-state');
  if (el) el.textContent = state === 'saving' ? t('saving') : state === 'saved' ? t('saved') : t('draftSaved');
}

async function saveToServer(): Promise<void> {
  const clean = sanitizeConfig(config);
  setSave('saving');
  if (!game) {
    const r = await createGame(clean);
    game = { id: r.id, editToken: r.editToken, statusId: r.statusId, paid: r.paid, from: clean.from.name, to: clean.to.name, createdAt: Date.now() };
    rememberGame(game);
    saveDraft(config, game.id);
    history.replaceState(null, '', `/create#game=${game.id}`);
  } else {
    const r = await updateGame(game.id, game.editToken, clean);
    game = { ...game, paid: r.paid, from: clean.from.name, to: clean.to.name };
    rememberGame(game);
  }
  setSave('saved');
}

// ---------------------------------------------------------------------------
// Text fields

function limitTo(input: HTMLInputElement | HTMLTextAreaElement, max: number): string {
  const g = graphemes(input.value);
  if (g.length > max) input.value = g.slice(0, max).join('');
  return input.value;
}

function textField(o: {
  id: string;
  label: string;
  value: string;
  max: number;
  placeholder?: string;
  hint?: string;
  multiline?: boolean;
  onInput: (v: string) => void;
}): HTMLElement {
  const count = h('span', { class: 'count', 'aria-hidden': 'true' });
  const input = o.multiline
    ? h('textarea', { id: o.id, class: 'input', rows: 2, placeholder: o.placeholder ?? '', enterkeyhint: 'next' })
    : h('input', { id: o.id, class: 'input', type: 'text', placeholder: o.placeholder ?? '', autocomplete: 'off', enterkeyhint: 'next' });
  input.value = o.value;
  const sync = () => {
    const n = textLength(input.value);
    count.textContent = `${n}/${o.max}`;
    count.classList.toggle('full', n >= o.max);
  };
  input.addEventListener('input', () => {
    o.onInput(limitTo(input, o.max));
    sync();
  });
  if (o.multiline) input.addEventListener('keydown', (e) => (e as KeyboardEvent).key === 'Enter' && e.preventDefault());
  sync();
  const hintId = `${o.id}-hint`;
  if (o.hint) input.setAttribute('aria-describedby', hintId);
  return h(
    'div',
    { class: 'field' },
    h('label', { class: 'field-label', for: o.id }, h('span', null, o.label), count),
    input,
    o.hint ? h('p', { class: 'help', id: hintId }, o.hint) : null,
  );
}

function radioRow<T extends string>(label: string, options: Array<[T, string]>, value: T, onPick: (v: T) => void): HTMLElement {
  const row = h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': label });
  for (const [v, text] of options) {
    const b = h('button', { type: 'button', role: 'radio', 'aria-checked': v === value ? 'true' : 'false' }, text);
    b.addEventListener('click', () => {
      row.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', x === b ? 'true' : 'false'));
      onPick(v);
    });
    row.append(b);
  }
  return row;
}

// ---------------------------------------------------------------------------
// Step 1: the two characters

let groundUrl = '';

function coupleStage(onPick: (who: Who) => void): HTMLElement {
  const theme = getTheme(config.theme);
  const look = theme.title;
  if (!groundUrl) groundUrl = groundCanvas(look, [{ x: 0, w: 128, h: 0 }], 128, 10, 5).toDataURL();
  const stage = h('div', {
    class: 'couple-stage',
    style: `--sky: linear-gradient(${look.sky.join(', ')}); --ground: url(${groundUrl})`,
  });
  const fig = (who: Who) => {
    const p = config[who];
    const img = h('img', { class: 'px-img', alt: '' });
    img.src = drawPortrait(p.look, 1, who === 'to' ? 'cheer' : 'idle0', who === 'to').toDataURL();
    const name = p.name || t(who === 'from' ? 'you' : 'them');
    const b = h(
      'button',
      { type: 'button', class: `figure ${editing === who ? 'is-editing' : ''}`, 'aria-pressed': editing === who ? 'true' : 'false' },
      img,
      h('span', { class: 'figure-name' }, name),
    );
    b.setAttribute('aria-label', `${t('editing')}: ${name}`);
    b.addEventListener('click', () => onPick(who));
    return b;
  };
  const heart = h('img', { class: 'px-img stage-heart', src: heartIcon(), alt: '' });
  stage.append(fig('from'), heart, fig('to'));
  return stage;
}

function step1(): HTMLElement {
  const wrap = h('div', { class: 'step-body' });
  let editor = characterEditor(lang, () => config[editing].look, setLook);
  let stage = coupleStage(pickWho);

  function setLook(look: Person['look']): void {
    config[editing].look = look;
    editor.refresh();
    const next = coupleStage(pickWho);
    stage.replaceWith(next);
    stage = next;
    changed();
  }

  function pickWho(who: Who): void {
    editing = who;
    const next = coupleStage(pickWho);
    stage.replaceWith(next);
    stage = next;
    const ed = characterEditor(lang, () => config[editing].look, setLook);
    editor.el.replaceWith(ed.el);
    editor = ed;
    tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', b.dataset.who === who ? 'true' : 'false'));
  }

  const person = (who: Who) => {
    const p = config[who];
    const name = textField({
      id: `name-${who}`,
      label: t(who === 'from' ? 'yourName' : 'theirName'),
      value: p.name,
      max: LIMITS.name,
      placeholder: t(who === 'from' ? 'yourNamePh' : 'theirNamePh'),
      onInput: (v) => {
        p.name = v;
        const label = stage.querySelectorAll('.figure-name')[who === 'from' ? 0 : 1];
        if (label) label.textContent = v.trim() || t(who === 'from' ? 'you' : 'them');
        changed();
      },
    });
    const gender =
      lang === 'ar'
        ? h(
            'div',
            { class: 'field' },
            h('p', { class: 'field-label' }, t(who === 'from' ? 'addressYou' : 'addressAs')),
            radioRow<Gender>(t(who === 'from' ? 'addressYou' : 'addressAs'), [['f', t('female')], ['m', t('male')]], p.gender, (g) => {
              const prev = presetCtx();
              p.gender = g;
              remapPresets(prev);
              changed();
            }),
          )
        : null;
    return h('div', { class: 'person' }, name, gender);
  };

  const tabs = h('div', { class: 'segmented who-tabs', role: 'radiogroup', 'aria-label': t('editing') });
  for (const who of ['from', 'to'] as Who[]) {
    const b = h('button', { type: 'button', role: 'radio', 'data-who': who, 'aria-checked': who === editing ? 'true' : 'false' }, t(who === 'from' ? 'you' : 'them'));
    b.addEventListener('click', () => pickWho(who));
    tabs.append(b);
  }
  const surprise = h('button', { type: 'button', class: 'chip surprise' }, '🎲 ', t('surprise'));
  surprise.addEventListener('click', () => setLook(randomLook(config[editing].look)));

  if (replyFrom) wrap.append(h('p', { class: 'reply-banner' }, t('replyBanner', { from: replyFrom })));
  wrap.append(
    h('div', { class: 'people' }, person('from'), person('to')),
    stage,
    h('div', { class: 'editor-bar' }, h('span', { class: 'group-label' }, t('editing')), tabs, surprise),
    editor.el,
  );
  return wrap;
}

// ---------------------------------------------------------------------------
// Ready-made content. Arabic presets depend on both genders, so when a
// gender or the language changes, preset lines in the test change with it.

type PresetKey = 'tot' | 'confess' | 'still';
interface PresetCtx {
  lang: Lang;
  fromG: Gender;
  toG: Gender;
}

function presetCtx(): PresetCtx {
  return { lang, fromG: config.from.gender, toG: config.to.gender };
}

function presetLines(key: PresetKey, p: PresetCtx = presetCtx()): string[] {
  const set = presets(p.lang, p.fromG);
  return key === 'still' ? [...set.still] : set[key].map((g) => pick(g, p.toG));
}

/** Rewrites preset lines that came from `prev` for the current language and genders. */
function remapPresets(prev: PresetCtx): void {
  for (const key of ['tot', 'confess', 'still'] as PresetKey[]) {
    const from = presetLines(key, prev);
    const to = presetLines(key);
    config[key] = config[key].map((x) => {
      const i = from.indexOf(x);
      return i >= 0 ? to[i] : x;
    });
  }
  const qFrom = presets(prev.lang, prev.fromG).quiz;
  const qTo = presets(lang, config.from.gender).quiz;
  for (const item of config.quiz) {
    const i = qFrom.indexOf(item.q);
    if (i >= 0) item.q = qTo[i];
  }
}

function defaultContent(c: GameConfig, l: Lang): Pick<GameConfig, 'tot' | 'confess' | 'still' | 'quiz'> {
  const set = presets(l, c.from.gender);
  return {
    tot: set.tot.slice(0, DEFAULT_COUNT.tot).map((g) => pick(g, c.to.gender)),
    confess: set.confess.slice(0, DEFAULT_COUNT.confess).map((g) => pick(g, c.to.gender)),
    still: set.still.slice(0, DEFAULT_COUNT.still),
    quiz: set.quiz.slice(0, 2).map((q) => ({ q, right: '', wrong: ['', ''] })),
  };
}

/** Gives every quiz item two wrong-answer slots for the editor. */
function padQuiz(c: GameConfig): GameConfig {
  for (const item of c.quiz) while (item.wrong.length < 2) item.wrong.push('');
  return c;
}

// ---------------------------------------------------------------------------
// Step 2: the test

function sectionHead(id: string, title: string, count: HTMLElement | null, hint: string): HTMLElement[] {
  return [
    h('h2', { class: 'section-title', id }, h('span', null, title), count),
    h('p', { class: 'help' }, hint),
  ];
}

/** An editable list of lines with ready-made ideas to tap in. */
function listEditor(o: {
  key: PresetKey;
  title: string;
  hint: string;
  max: number;
  maxLen: number;
  placeholder: string;
  prefix?: string;
  extra?: HTMLElement;
  multiline?: boolean;
}): HTMLElement {
  const id = `list-${o.key}`;
  const count = h('span', { class: 'count-badge' });
  const rows = h('ol', { class: 'list-rows' });
  const add = h('button', { type: 'button', class: 'chip add' }, '+ ', t('addOwn'));
  const ideas = h('div', { class: 'chips' });
  const ideasWrap = h('div', { class: 'ideas' }, h('p', { class: 'group-label' }, t('moreIdeas')), ideas);
  const empty = h('p', { class: 'help empty-note' }, t('emptyRound'));

  const render = (focus = -1) => {
    const items = config[o.key];
    rows.replaceChildren();
    items.forEach((value, i) => {
      const attrs = { id: `${id}-${i}`, class: 'input', placeholder: o.placeholder, autocomplete: 'off', enterkeyhint: 'done', 'aria-label': `${o.title} ${i + 1}` };
      const input: HTMLInputElement | HTMLTextAreaElement = o.multiline ? h('textarea', { ...attrs, rows: 2 }) : h('input', { ...attrs, type: 'text' });
      input.value = value;
      if (o.multiline) input.addEventListener('keydown', (e) => (e as KeyboardEvent).key === 'Enter' && e.preventDefault());
      input.addEventListener('input', () => {
        config[o.key][i] = limitTo(input, o.maxLen);
        changed();
      });
      const rm = h('button', { type: 'button', class: 'icon-btn', 'aria-label': `${t('remove')}: ${value || o.placeholder}` }, '×');
      rm.addEventListener('click', () => {
        config[o.key].splice(i, 1);
        render(Math.min(i, config[o.key].length - 1));
        changed();
      });
      rows.append(h('li', { class: 'list-row' }, o.prefix ? h('span', { class: 'row-prefix', 'aria-hidden': 'true' }, o.prefix) : null, input, rm));
    });
    const full = items.length >= o.max;
    count.textContent = `${items.filter((x) => x.trim()).length}/${o.max}`;
    add.hidden = full;
    ideas.replaceChildren();
    for (const line of presetLines(o.key)) {
      if (items.includes(line)) continue;
      const c = h('button', { type: 'button', class: 'chip' }, '+ ', line);
      c.addEventListener('click', () => {
        if (config[o.key].length >= o.max) return;
        const blank = config[o.key].findIndex((x) => !x.trim());
        if (blank >= 0) config[o.key][blank] = line;
        else config[o.key].push(line);
        render();
        changed();
      });
      ideas.append(c);
    }
    ideasWrap.hidden = full || !ideas.childElementCount;
    empty.hidden = items.length > 0;
    if (focus >= 0) rows.querySelector<HTMLElement>(`#${id}-${focus}`)?.focus();
  };
  add.addEventListener('click', () => {
    if (config[o.key].length >= o.max) return;
    config[o.key].push('');
    render(config[o.key].length - 1);
  });
  render();
  return h('section', { class: 'field-section round-section', 'aria-labelledby': `${id}-title` }, ...sectionHead(`${id}-title`, o.title, count, o.hint), o.extra ?? null, rows, empty, add, ideasWrap);
}

function quizEditor(): HTMLElement {
  const count = h('span', { class: 'count-badge' });
  const items = h('div', { class: 'quiz-items' });
  const add = h('button', { type: 'button', class: 'chip add' }, '+ ', t('addQuestion'));
  const ideas = h('div', { class: 'chips' });
  const ideasWrap = h('div', { class: 'ideas' }, h('p', { class: 'group-label' }, t('moreIdeas')), ideas);
  const empty = h('p', { class: 'help empty-note' }, t('emptyRound'));
  const wrongPh = list(lang, 'quizWrongPh');

  const complete = (q: QuizItem) => q.q.trim() && q.right.trim() && q.wrong.some((w) => w.trim());
  const updateCount = () => {
    count.textContent = `${config.quiz.filter(complete).length}/${LIMITS.quiz}`;
  };

  const render = (focusId = '') => {
    items.replaceChildren();
    config.quiz.forEach((item, i) => {
      const warn = h('p', { class: 'warn' }, t('quizIncomplete'));
      const check = () => {
        warn.hidden = !item.q.trim() || Boolean(complete(item));
        updateCount();
      };
      const field = (fid: string, value: string, max: number, ph: string, label: string, set: (v: string) => void, cls = '') => {
        const input = h('input', { id: fid, class: `input ${cls}`, type: 'text', placeholder: ph, autocomplete: 'off', enterkeyhint: 'next', 'aria-label': label });
        input.value = value;
        input.addEventListener('input', () => {
          set(limitTo(input, max));
          check();
          changed();
        });
        return input;
      };
      const n = t('quizN', { n: i + 1 });
      const rm = h('button', { type: 'button', class: 'link-btn' }, t('remove'));
      rm.setAttribute('aria-label', `${t('remove')} ${n}`);
      rm.addEventListener('click', () => {
        config.quiz.splice(i, 1);
        render();
        changed();
      });
      const card = h(
        'div',
        { class: 'quiz-item' },
        h('div', { class: 'quiz-item-head' }, h('span', { class: 'group-label' }, n), rm),
        field(`quiz-${i}-q`, item.q, LIMITS.quizQ, t('quizQ'), `${n}: ${t('quizQ')}`, (v) => (item.q = v), 'quiz-q-input'),
        h(
          'div',
          { class: 'answer right' },
          h('span', { class: 'answer-label' }, '✓ ', t('quizRight')),
          field(`quiz-${i}-r`, item.right, LIMITS.quizA, t('quizRightPh'), `${n}: ${t('quizRight')}`, (v) => (item.right = v)),
        ),
        h(
          'div',
          { class: 'answer wrong' },
          h('span', { class: 'answer-label' }, '✗ ', t('quizWrong')),
          ...[0, 1].map((w) =>
            field(`quiz-${i}-w${w}`, item.wrong[w] ?? '', LIMITS.quizA, wrongPh[w], `${n}: ${t('quizWrong')} ${w + 1}`, (v) => (item.wrong[w] = v)),
          ),
        ),
        warn,
      );
      items.append(card);
      check();
    });
    const full = config.quiz.length >= LIMITS.quiz;
    add.hidden = full;
    ideas.replaceChildren();
    for (const q of presets(lang, config.from.gender).quiz) {
      if (config.quiz.some((x) => x.q === q)) continue;
      const c = h('button', { type: 'button', class: 'chip' }, '+ ', q);
      c.addEventListener('click', () => {
        if (config.quiz.length >= LIMITS.quiz) return;
        config.quiz.push({ q, right: '', wrong: ['', ''] });
        render(`quiz-${config.quiz.length - 1}-r`);
        changed();
      });
      ideas.append(c);
    }
    ideasWrap.hidden = full || !ideas.childElementCount;
    empty.hidden = config.quiz.length > 0;
    updateCount();
    if (focusId) document.getElementById(focusId)?.focus();
  };
  add.addEventListener('click', () => {
    if (config.quiz.length >= LIMITS.quiz) return;
    config.quiz.push({ q: '', right: '', wrong: ['', ''] });
    render(`quiz-${config.quiz.length - 1}-q`);
  });
  render();
  return h('section', { class: 'field-section round-section', 'aria-labelledby': 'quiz-title' }, ...sectionHead('quiz-title', t('quizTitle'), count, t('quizHint')), items, empty, add, ideasWrap);
}

function step2(): HTMLElement {
  const wrap = h('div', { class: 'step-body' });
  const from = config.from.name.trim() || t('yourNamePh');
  const crushHint = () => t('crushHint', { from, crush: config.crush.trim() || t('crushPh') });
  const crush = textField({
    id: 'crush',
    label: t('crush'),
    value: config.crush,
    max: LIMITS.crush,
    placeholder: t('crushPh'),
    hint: crushHint(),
    onInput: (v) => {
      config.crush = v;
      crush.querySelector('.help')!.textContent = crushHint();
      changed();
    },
  });

  wrap.append(
    h('section', { class: 'field-section round-section fixed' }, ...sectionHead('phone-title', t('phoneTitle'), null, t('phoneHint'))),
    listEditor({ key: 'tot', title: t('totTitle'), hint: t('totHint', { from }), max: LIMITS.tot, maxLen: LIMITS.totText, placeholder: t('totPh'), extra: crush }),
    quizEditor(),
    listEditor({ key: 'confess', title: t('lieTitle'), hint: t('lieHint'), max: LIMITS.confess, maxLen: LIMITS.confessText, placeholder: t('liePh'), multiline: true }),
    listEditor({
      key: 'still',
      title: t('stillTitle'),
      hint: t('stillHint'),
      max: LIMITS.still,
      maxLen: LIMITS.stillText,
      placeholder: t('stillPh'),
      prefix: t('stillPrefix'),
    }),
    textField({
      id: 'joke',
      label: t('joke'),
      value: config.joke,
      max: LIMITS.joke,
      placeholder: t('jokePh'),
      hint: t('jokeHint'),
      multiline: true,
      onInput: (v) => {
        config.joke = v;
        changed();
      },
    }),
  );
  return wrap;
}

// ---------------------------------------------------------------------------
// Step 3: the ending

function step3(): HTMLElement {
  const wrap = h('div', { class: 'step-body' });
  const theme = () => getTheme(config.theme);
  const defaultQ = () => pick(theme().text[lang].defaultQuestion, config.to.gender);

  const themes = h('div', { class: 'themes', role: 'radiogroup', 'aria-label': t('occasion') });
  for (const id of THEME_IDS) {
    const sky = getTheme(id).title.sky;
    const b = h(
      'button',
      {
        type: 'button',
        class: 'theme-tile',
        role: 'radio',
        'aria-checked': config.theme === id ? 'true' : 'false',
        style: `--a:${sky[0]};--b:${sky[Math.floor(sky.length / 2)]};--c:${sky[sky.length - 1]}`,
      },
      h('span', { class: 'theme-sky', 'aria-hidden': 'true' }),
      h('span', { class: 'theme-name' }, THEME_LABELS[id][lang]),
    );
    b.addEventListener('click', () => {
      config.theme = id;
      groundUrl = '';
      themes.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', x === b ? 'true' : 'false'));
      hint.textContent = t('questionHint', { q: defaultQ() });
      renderIdeas();
      changed();
    });
    themes.append(b);
  }

  const qField = textField({
    id: 'question',
    label: t('question'),
    value: config.question,
    max: LIMITS.question,
    placeholder: defaultQ(),
    onInput: (v) => {
      config.question = v;
      changed();
    },
  });
  const qInput = qField.querySelector<HTMLInputElement>('input')!;
  const hint = h('p', { class: 'help' }, t('questionHint', { q: defaultQ() }));
  const ideas = h('div', { class: 'chips' });
  const renderIdeas = () => {
    ideas.replaceChildren();
    qInput.placeholder = defaultQ();
    for (const q of QUESTION_IDEAS[config.theme][lang]) {
      const text = pick(q, config.to.gender);
      const c = h('button', { type: 'button', class: 'chip' }, text);
      c.addEventListener('click', () => {
        qInput.value = text;
        qInput.dispatchEvent(new Event('input'));
      });
      ideas.append(c);
    }
  };
  renderIdeas();
  qField.append(hint, ideas);

  const today = new Date();
  const max = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const date = h('input', { id: 'met', class: 'input date', type: 'date', min: '1940-01-01', max, value: config.metDate });
  const days = h('p', { class: 'days', 'aria-live': 'polite' });
  const showDays = () => {
    const d = daysTogether(config.metDate);
    days.textContent = d !== null && config.metDate ? t('days', { n: formatNumber(d, lang) }) : '';
  };
  date.addEventListener('change', () => {
    config.metDate = cleanDate(date.value);
    showDays();
    changed();
  });
  showDays();

  wrap.append(
    h('div', { class: 'field' }, h('p', { class: 'field-label' }, t('occasion')), themes),
    qField,
    h('div', { class: 'field' }, h('label', { class: 'field-label', for: 'met' }, t('metDate')), date, h('p', { class: 'help' }, t('metHint')), days),
    h(
      'div',
      { class: 'field' },
      h('p', { class: 'field-label' }, t('gameLang')),
      radioRow<Lang>(t('gameLang'), [['en', 'English'], ['ar', 'العربية']], lang, (l) => switchLang(l)),
      h('p', { class: 'help' }, t('gameLangHint')),
    ),
  );
  return wrap;
}

// ---------------------------------------------------------------------------
// Step 4: preview, unlock, send

function step4(): HTMLElement {
  const wrap = h('div', { class: 'step-body step4' });
  const slot = h('div', { class: 'phone-slot' });
  wrap.append(slot);
  if (!game) {
    wrap.append(h('p', { class: 'help' }, t('saveFirst')));
    return wrap;
  }
  wrap.append(game.paid ? sharePanel(game) : paywall(game));
  return wrap;
}

function paywall(g: SavedGame): HTMLElement {
  const buy = h('a', { class: 'px-btn buy', href: `/api/checkout?id=${g.id}`, target: '_blank', rel: 'noopener' }, t('buy'));
  const waiting = h('p', { class: 'waiting', hidden: true }, t('waiting'));
  buy.addEventListener('click', () => {
    waiting.hidden = false;
    pollPayment(g.id);
  });
  const key = h('input', {
    id: 'license',
    class: 'input key',
    type: 'text',
    autocomplete: 'off',
    autocapitalize: 'characters',
    spellcheck: 'false',
    placeholder: t('keyPh'),
    'aria-describedby': 'license-hint',
  });
  const unlockBtn = h('button', { type: 'submit', class: 'px-btn secondary' }, t('unlock'));
  const form = h(
    'form',
    { class: 'key-form' },
    h('label', { class: 'field-label', for: 'license' }, t('haveKey')),
    h('div', { class: 'key-row' }, key, unlockBtn),
    h('p', { class: 'help', id: 'license-hint' }, t('haveKeyHint')),
    import.meta.env.DEV ? h('p', { class: 'help dev' }, t('testKey', { key: 'PIXEL-TEST-KEY' })) : null,
  );
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!key.value.trim()) return key.focus();
    unlockBtn.disabled = true;
    unlockBtn.textContent = t('checking');
    try {
      syncServer.flush();
      await unlockGame(g.id, g.editToken, key.value.trim());
      unlocked();
    } catch (err) {
      showError(err);
      unlockBtn.disabled = false;
      unlockBtn.textContent = t('unlock');
    }
  });

  const includes = h('ul', { class: 'includes' });
  for (const line of list(lang, 'includes')) includes.append(h('li', null, line));
  return h(
    'section',
    { class: 'panel paywall', id: 'paywall', 'aria-labelledby': 'pay-title' },
    h('h2', { id: 'pay-title' }, t('unlockTitle')),
    h('p', { class: 'price' }, h('span', { class: 'price-num' }, PRICE), h('span', { class: 'price-note' }, t('priceNote'))),
    includes,
    buy,
    h('p', { class: 'help secure' }, t('secure')),
    h('p', { class: 'help guarantee' }, t('guarantee')),
    waiting,
    form,
  );
}

function pollPayment(id: string): void {
  if (waitingForPayment) return;
  waitingForPayment = true;
  const started = Date.now();
  const tick = async () => {
    if (!game || game.id !== id || game.paid || Date.now() - started > 20 * 60_000) {
      waitingForPayment = false;
      return;
    }
    if (!document.hidden) {
      try {
        const r = await fetchGame(id);
        if (r.paid) {
          waitingForPayment = false;
          unlocked();
          return;
        }
      } catch {
        /* keep waiting */
      }
    }
    window.setTimeout(tick, 4000);
  };
  window.setTimeout(tick, 4000);
}

function unlocked(): void {
  if (!game) return;
  game = { ...game, paid: true };
  rememberGame(game);
  document.querySelector('.toast-site')?.classList.remove('show');
  burst();
  renderApp();
  void ensurePreview(true);
  document.querySelector<HTMLElement>('#ready-title')?.focus();
}

function sharePanel(g: SavedGame): HTMLElement {
  const clean = sanitizeConfig(config);
  const url = `${location.origin}/g/${g.id}`;
  const statusUrl = `${location.origin}/s/${g.statusId}`;
  const editUrl = `${location.origin}/create#game=${g.id}&token=${g.editToken}&status=${g.statusId}`;
  const linkRow = (value: string, label: string, btnLabel: string) => {
    const input = h('input', { class: 'input link', type: 'text', readonly: true, value, 'aria-label': label });
    const btn = h('button', { type: 'button', class: 'px-btn secondary' }, btnLabel);
    btn.addEventListener('click', async () => toast((await copyText(value, input)) ? t('copied') : t('copyFailed'), 'ok'));
    input.addEventListener('focus', () => input.select());
    return h('div', { class: 'link-row' }, input, btn);
  };
  const message = shareMessage(clean, url);
  const actions = h(
    'div',
    { class: 'share-actions' },
    h('a', { class: 'px-btn wa', href: `https://wa.me/?text=${encodeURIComponent(message)}`, target: '_blank', rel: 'noopener' }, t('whatsapp')),
  );
  if (typeof navigator.share === 'function') {
    const more = h('button', { type: 'button', class: 'px-btn secondary' }, t('shareMore'));
    more.addEventListener('click', () => void navigator.share({ title: shareTitle(clean), text: message }).catch(() => undefined));
    actions.append(more);
  }
  actions.append(h('a', { class: 'px-btn secondary', href: `/g/${g.id}`, target: '_blank', rel: 'noopener' }, t('playIt')));

  const again = h('button', { type: 'button', class: 'link-btn' }, t('newGame'));
  again.addEventListener('click', () => {
    clearDraft();
    game = null;
    config = freshConfig(lang);
    step = 1;
    history.replaceState(null, '', '/create');
    renderApp();
  });

  return h(
    'div',
    { class: 'share' },
    h(
      'section',
      { class: 'panel ready' },
      h('h2', { id: 'ready-title', tabindex: '-1' }, t('readyTitle')),
      h('p', null, t('readySub', { to: clean.to.name })),
      linkRow(url, t('copy'), t('copy')),
      actions,
      h('p', { class: 'help' }, t('playNote', { to: clean.to.name })),
      h('p', { class: 'tip' }, t('tip')),
    ),
    h(
      'section',
      { class: 'panel' },
      h('h2', null, t('statusTitle')),
      h('p', null, t('statusText', { to: clean.to.name })),
      h('a', { class: 'px-btn', href: statusUrl, target: '_blank', rel: 'noopener' }, t('openStatus')),
    ),
    h('section', { class: 'panel' }, h('h2', null, t('editTitle')), h('p', null, t('editText')), linkRow(editUrl, t('copyEdit'), t('copyEdit'))),
    again,
  );
}

function burst(): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = h('div', { class: 'burst', 'aria-hidden': 'true' });
  for (let i = 0; i < 18; i++) {
    const img = h('img', { class: 'px-img', src: heartIcon(), alt: '' });
    img.style.setProperty('--x', `${Math.round((Math.random() - 0.5) * 90)}vw`);
    img.style.setProperty('--y', `${Math.round(-30 - Math.random() * 60)}vh`);
    img.style.setProperty('--d', `${(0.9 + Math.random() * 0.8).toFixed(2)}s`);
    layer.append(img);
  }
  document.body.append(layer);
  window.setTimeout(() => layer.remove(), 2000);
}

// ---------------------------------------------------------------------------
// The live preview (a real, playable copy of the game)

const phoneCol = h('aside', { class: 'phone-col', 'aria-label': 'Preview' });
const stageEl = h('div', { id: 'stage', class: 'mini-stage' }, h('div', { id: 'game' }), h('div', { id: 'ui' }));
const refreshBtn = h('button', { type: 'button', class: 'chip refresh', hidden: true });
const phoneHint = h('p', { class: 'phone-hint' });
phoneCol.append(h('div', { class: 'device' }, stageEl), phoneHint, refreshBtn);
refreshBtn.addEventListener('click', () => void ensurePreview(true));

let handle: GameHandle | null = null;
let previewSig = '';
let gameModule: typeof import('../game') | null = null;

function phoneVisible(): boolean {
  return isDesktop.matches || step === 4;
}

function previewConfig(): GameConfig {
  const c = sanitizeConfig(config);
  if (!config.from.name.trim()) c.from.name = t('yourNamePh');
  if (!config.to.name.trim()) c.to.name = t('theirNamePh');
  return c;
}

let previewQueue: Promise<void> = Promise.resolve();

/** Starts or restarts the preview game; calls run one at a time. */
function ensurePreview(force = false): Promise<void> {
  previewQueue = previewQueue.then(() => startPreview(force)).catch(() => undefined);
  return previewQueue;
}

async function startPreview(force: boolean): Promise<void> {
  if (!phoneVisible()) return;
  const cfg = previewConfig();
  const paid = game?.paid === true;
  const sig = JSON.stringify(cfg) + paid;
  if (handle && sig === previewSig && !force) return;
  if (handle && handle.ctx.started && !force) {
    refreshBtn.hidden = false;
    return;
  }
  gameModule ??= await import('../game');
  handle?.destroy();
  handle = gameModule.startGame(stageEl, cfg, {
    preview: !paid,
    embedded: true,
    makeYoursUrl: '/create',
    previewEnd: {
      title: t('unlockTitle'),
      text: t('s4Sub'),
      actions: [
        {
          label: t('buy'),
          primary: true,
          onClick: () => {
            if (step !== 4) goTo(4);
            else document.getElementById('paywall')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          },
        },
      ],
    },
  });
  previewSig = sig;
  refreshBtn.hidden = true;
}

const schedulePreview = debounce(() => void ensurePreview(), 700);

function placePhone(): void {
  const slot = app.querySelector('.phone-slot');
  if (!isDesktop.matches && slot) slot.append(phoneCol);
  else if (phoneCol.parentElement !== app) app.append(phoneCol);
  phoneHint.textContent = t('previewTap');
  refreshBtn.textContent = t('refresh');
}

isDesktop.addEventListener('change', () => {
  placePhone();
  void ensurePreview();
});

// ---------------------------------------------------------------------------
// Layout and navigation

const STEP_KEYS: SiteKey[] = ['step1', 'step2', 'step3', 'step4'];
const TITLES: Array<[SiteKey, SiteKey]> = [
  ['s1Title', 's1Sub'],
  ['s2Title', 's2Sub'],
  ['s3Title', 's3Sub'],
  ['s4Title', 's4Sub'],
];

function namesOk(): boolean {
  return config.from.name.trim().length > 0 && config.to.name.trim().length > 0;
}

async function goTo(next: Step): Promise<void> {
  if (next > 1 && !namesOk()) {
    if (step !== 1) {
      step = 1;
      renderApp();
    }
    toast(t('namesNeeded'), 'error');
    document.getElementById(config.from.name.trim() ? 'name-to' : 'name-from')?.focus();
    return;
  }
  step = next;
  renderApp();
  window.scrollTo({ top: 0 });
  document.querySelector<HTMLElement>('.step-title')?.focus({ preventScroll: true });
  if (step === 4 && !game) {
    try {
      await saveToServer();
      renderApp();
    } catch (err) {
      showError(err);
    }
  }
}

function progress(): HTMLElement {
  const ol = h('ol', { class: 'progress' });
  STEP_KEYS.forEach((key, i) => {
    const n = (i + 1) as Step;
    const b = h(
      'button',
      { type: 'button', class: 'progress-step', 'aria-current': n === step ? 'step' : null, 'data-state': n < step ? 'done' : n === step ? 'now' : 'todo' },
      h('span', { class: 'progress-n' }, n),
      h('span', { class: 'progress-label' }, t(key)),
    );
    b.addEventListener('click', () => void goTo(n));
    ol.append(h('li', null, b));
  });
  return h('nav', { 'aria-label': t('stepOf', { n: step }) }, ol);
}

function stepNav(): HTMLElement {
  const back = h('button', { type: 'button', class: 'px-btn secondary' }, t('back'));
  back.addEventListener('click', () => void goTo((step - 1) as Step));
  const nextLabel = step === 3 ? t('toPreview') : t('next');
  const next = h('button', { type: 'button', class: 'px-btn' }, nextLabel);
  next.addEventListener('click', () => void goTo((step + 1) as Step));
  return h(
    'div',
    { class: 'step-nav' },
    step > 1 ? back : h('span'),
    h('span', { class: 'save-state', 'aria-live': 'polite' }),
    step < 4 ? next : h('span'),
  );
}

function renderApp(): void {
  applyLang(lang);
  document.body.dataset.step = String(step);
  document.title = `${t(STEP_KEYS[step - 1])} · PixelCrush`;
  $('#head').replaceChildren(header(lang, { onLang: switchLang }));
  $('#foot').replaceChildren(footer(lang));
  const [title, sub]: [SiteKey, SiteKey] = step === 4 && game?.paid ? ['s4PaidTitle', 's4PaidSub'] : TITLES[step - 1];
  const body = step === 1 ? step1() : step === 2 ? step2() : step === 3 ? step3() : step4();
  const main = h(
    'div',
    { class: 'builder-main' },
    progress(),
    h(
      'section',
      { class: 'step-panel' },
      h('p', { class: 'step-of' }, t('stepOf', { n: step })),
      h('h1', { class: 'step-title', tabindex: '-1' }, t(title)),
      h('p', { class: 'step-sub' }, t(sub)),
      body,
    ),
    stepNav(),
  );
  app.replaceChildren(main);
  placePhone();
  setSave(saveState);
  void ensurePreview();
}

function switchLang(next: Lang): void {
  const prev = presetCtx();
  lang = next;
  config.lang = next;
  remapPresets(prev);
  rememberLang(next);
  changed();
  renderApp();
}

// ---------------------------------------------------------------------------
// Start: an edit link, a reply to someone's game, a saved draft, or fresh.

async function boot(): Promise<void> {
  const hash = new URLSearchParams(location.hash.slice(1));
  const id = hash.get('game');
  const reply = params.get('reply');
  try {
    if (id) {
      const token = hash.get('token');
      if (token) {
        rememberGame({ id, editToken: token, statusId: hash.get('status') ?? '', paid: false, from: '', to: '', createdAt: Date.now() });
        history.replaceState(null, '', `/create#game=${id}`);
      }
      const saved = myGame(id);
      if (!saved) throw new Error('not mine');
      const data = await fetchGame(id);
      config = padQuiz(data.config);
      lang = config.lang;
      game = { ...saved, paid: data.paid };
      rememberGame(game);
      step = 4;
    } else if (reply) {
      const data = await fetchGame(reply);
      const o = data.config;
      replyFrom = o.from.name;
      const fresh: GameConfig = { ...freshConfig(o.lang), theme: o.theme, from: o.to, to: o.from };
      config = { ...fresh, ...defaultContent(fresh, o.lang) };
      lang = o.lang;
    } else {
      const draft = loadDraft();
      if (draft) {
        config = padQuiz(draft.config);
        lang = config.lang;
        const saved = draft.gameId ? myGame(draft.gameId) : undefined;
        if (saved) game = saved;
      }
    }
  } catch {
    toast(t('loadError'), 'error');
    config = freshConfig(lang);
  }
  config.lang = lang;
  renderApp();
}

void boot();
