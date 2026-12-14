// UI strings for the game, in English and Arabic. Arabic sentences addressed to
// the player come in feminine/masculine forms, chosen from the recipient's gender.

import type { Gender, Lang } from './config';
import type { Gendered } from './themes';

const en = {
  loading: 'Loading...',
  madeFor: 'A game made for',
  withLove: 'with love from {from}',
  tapToStart: 'TAP TO START',
  level: 'LEVEL {n}',
  since: 'since {date}',
  memory: 'MEMORY {n}/{total}',
  tapToContinue: 'tap to continue',
  tapToJump: 'Tap anywhere to jump!',
  doubleJump: 'Tap again in the air to jump higher!',
  stuck: 'Tap to jump up!',
  heartBridge: 'A bridge of hearts appeared!',
  levelComplete: 'LEVEL COMPLETE!',
  hearts: 'Hearts',
  mute: 'Mute sound',
  unmute: 'Turn sound on',
  daysTogether: '{n} days together',
  sinceLong: 'Together since {date}',
  madeWithLoveBy: 'Made with love by {from}',
  playAgain: 'Play again',
  makeYours: 'Make one for someone',
  madeWith: 'Made with PixelCrush',
} satisfies Record<string, Gendered>;

export type StringKey = keyof typeof en;

const ar: Record<StringKey, Gendered> = {
  loading: 'جارٍ التحميل...',
  madeFor: 'لعبة صُنعت خصيصًا من أجل',
  withLove: 'بكل حب من {from}',
  tapToStart: { f: 'المسي الشاشة للبدء', m: 'المس الشاشة للبدء' },
  level: 'المرحلة {n}',
  since: 'منذ {date}',
  memory: 'ذكرى {n} من {total}',
  tapToContinue: { f: 'المسي للمتابعة', m: 'المس للمتابعة' },
  tapToJump: { f: 'المسي الشاشة للقفز!', m: 'المس الشاشة للقفز!' },
  doubleJump: { f: 'المسي مرة أخرى في الهواء لتقفزي أعلى!', m: 'المس مرة أخرى في الهواء لتقفز أعلى!' },
  stuck: { f: 'المسي للقفز!', m: 'المس للقفز!' },
  heartBridge: 'ظهر جسر من القلوب!',
  levelComplete: 'اكتملت المرحلة!',
  hearts: 'القلوب',
  mute: 'كتم الصوت',
  unmute: 'تشغيل الصوت',
  daysTogether: 'معًا منذ {n} يوم',
  sinceLong: 'معًا منذ {date}',
  madeWithLoveBy: 'صُنعت بكل حب من {from}',
  playAgain: { f: 'العبي مجددًا', m: 'العب مجددًا' },
  makeYours: { f: 'اصنعي واحدة لمن تحبين', m: 'اصنع واحدة لمن تحب' },
  madeWith: 'صُنعت باستخدام PixelCrush',
};

const STRINGS: Record<Lang, Record<StringKey, Gendered>> = { en, ar };

export function pick(value: Gendered, gender: Gender): string {
  return typeof value === 'string' ? value : value[gender];
}

export function fill(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export function makeT(lang: Lang, gender: Gender) {
  const table = STRINGS[lang] ?? STRINGS.en;
  return (key: StringKey, vars?: Record<string, string | number>) => fill(pick(table[key], gender), vars);
}

export type Translator = ReturnType<typeof makeT>;

export function locale(lang: Lang): string {
  // ar-MA keeps Western digits, which Moroccan readers expect.
  return lang === 'ar' ? 'ar-MA' : 'en-US';
}

export function formatDate(iso: string, lang: Lang): string {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00Z`);
  return new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(d);
}

export function formatNumber(n: number, lang: Lang): string {
  return new Intl.NumberFormat(locale(lang)).format(n);
}
