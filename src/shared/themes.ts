// Every piece of theme content lives here as plain data, so new occasions
// (Birthday, Anniversary, Proposal, Best Friend...) are added by appending an
// object to THEMES: no game code changes needed.

import type { Lang } from './config';

/** A string, or a feminine/masculine pair for languages like Arabic. */
export type Gendered = string | { f: string; m: string };

export type DecorKind = 'tulip' | 'bush' | 'heartTree' | 'fence' | 'balloon' | 'lamp' | 'bench' | 'rose';

export interface SceneLook {
  /** Sky gradient stops, top to bottom. */
  sky: string[];
  far: { kind: 'hills' | 'city' | 'mountains'; color: string; light: string; windows?: string };
  near: { color: string; light: string };
  ground: { top: string; topLight: string; topDark: string; fill: string; fillDark: string; speck: string };
  sun?: { color: string; glow: string };
  moon?: boolean;
  stars?: boolean;
  clouds: { kind: 'puffy' | 'hearts' | 'mixed' | 'none'; color: string; shade: string };
  /** Tint of the hearts/fireflies drifting in the background. */
  floaters: { color: string; kind: 'hearts' | 'fireflies' };
  /** Under-world cloud bank you see through the gaps. */
  pit: { color: string; shade: string };
  decor: DecorKind[];
}

export interface ThemeText {
  levelNames: [string, string, string];
  defaultQuestion: Gendered;
  /** Shown above the question. `{from}` is replaced by the buyer's name. */
  askIntro: Gendered;
  yesLabel: string;
  /** The NO button's label after each escape (the first one is the initial label). */
  noLabels: Gendered[];
  yay: Gendered;
  ps: string;
}

export interface Theme {
  id: ThemeId;
  colors: {
    primary: string;
    primaryDark: string;
    accent: string;
    card: string;
    ink: string;
    bg1: string;
    bg2: string;
    heart: string;
    heartLight: string;
    heartDark: string;
    gold: string;
    confetti: string[];
  };
  title: SceneLook;
  levels: [SceneLook, SceneLook, SceneLook];
  ending: SceneLook;
  text: Record<Lang, ThemeText>;
}

export const THEME_IDS = ['valentine'] as const;
export type ThemeId = (typeof THEME_IDS)[number];
export const DEFAULT_THEME: ThemeId = 'valentine';

const valentineDay: SceneLook = {
  sky: ['#ffc4da', '#ffd8e6', '#ffe9ee', '#fff3ea'],
  far: { kind: 'hills', color: '#f6a9c6', light: '#ffc6da' },
  near: { color: '#ec8fb0', light: '#f7abc6' },
  ground: {
    top: '#8fe0ae',
    topLight: '#c6f6d6',
    topDark: '#5cb88a',
    fill: '#b06c62',
    fillDark: '#8c5150',
    speck: '#cf8f82',
  },
  clouds: { kind: 'mixed', color: '#ffffff', shade: '#ffe0ec' },
  floaters: { color: '#ff7aa2', kind: 'hearts' },
  pit: { color: '#ffffff', shade: '#ffe0ec' },
  decor: ['tulip', 'bush', 'heartTree', 'fence', 'tulip', 'balloon', 'rose'],
};

const valentineSunset: SceneLook = {
  sky: ['#ff8fa3', '#ffa594', '#ffc196', '#ffe1a8'],
  far: { kind: 'city', color: '#c4577c', light: '#d96d90', windows: '#ffd98a' },
  near: { color: '#a8466e', light: '#bf5a82' },
  ground: {
    top: '#ff9cc0',
    topLight: '#ffd0e1',
    topDark: '#e56a96',
    fill: '#8a4f6b',
    fillDark: '#6e3d56',
    speck: '#a8668a',
  },
  sun: { color: '#fff3c4', glow: '#ffd6a0' },
  clouds: { kind: 'puffy', color: '#ffe3d6', shade: '#ffc3b8' },
  floaters: { color: '#ffffff', kind: 'hearts' },
  pit: { color: '#ffe3d6', shade: '#ffc3b8' },
  decor: ['lamp', 'tulip', 'bench', 'bush', 'balloon', 'tulip', 'rose'],
};

const valentineNight: SceneLook = {
  sky: ['#17143f', '#2a2160', '#4a2e78', '#7a3f86'],
  far: { kind: 'mountains', color: '#2c2457', light: '#3f3474' },
  near: { color: '#33295f', light: '#43377a' },
  ground: {
    top: '#5fbf8f',
    topLight: '#8fe0b2',
    topDark: '#3c8a68',
    fill: '#4a3858',
    fillDark: '#3a2b47',
    speck: '#5f4a72',
  },
  moon: true,
  stars: true,
  clouds: { kind: 'hearts', color: '#6d5a9e', shade: '#584886' },
  floaters: { color: '#ffe58a', kind: 'fireflies' },
  pit: { color: '#5d4c92', shade: '#4a3b7a' },
  decor: ['lamp', 'heartTree', 'tulip', 'bush', 'lamp', 'rose'],
};

const valentineEnding: SceneLook = {
  ...valentineNight,
  sky: ['#120e36', '#261c5c', '#55307f', '#a2468a'],
  clouds: { kind: 'none', color: '#6d5a9e', shade: '#584886' },
};

const VALENTINE: Theme = {
  id: 'valentine',
  colors: {
    primary: '#ff4f8b',
    primaryDark: '#c2185b',
    accent: '#ffd166',
    card: '#fff6f8',
    ink: '#3b2238',
    bg1: '#ffd6e5',
    bg2: '#ff9fc0',
    heart: '#ff3e6c',
    heartLight: '#ff9ab3',
    heartDark: '#c71f4a',
    gold: '#ffd166',
    confetti: ['#ff4f8b', '#ffd166', '#06d6a0', '#7bdff2', '#ffffff', '#b28dff'],
  },
  title: valentineDay,
  levels: [valentineDay, valentineSunset, valentineNight],
  ending: valentineEnding,
  text: {
    en: {
      levelNames: ['How it started', 'Our adventures', 'All roads lead to you'],
      defaultQuestion: 'Will you be my Valentine?',
      askIntro: '{from} has one question for you...',
      yesLabel: 'YES',
      noLabels: [
        'No',
        'Are you sure?',
        'Really sure?',
        'Think again!',
        'Pretty please?',
        'Last chance!',
        'Nope',
        "Can't catch me",
        'Just press YES',
        'Okay, stop it',
        'Seriously?',
        '...',
      ],
      yay: 'YAAAY!',
      ps: 'P.S.',
    },
    ar: {
      levelNames: ['كيف بدأت حكايتنا', 'مغامراتنا معًا', 'كل الطرق تؤدي إليك'],
      defaultQuestion: {
        f: 'هل تقبلين أن تكوني حبيبتي في عيد الحب؟',
        m: 'هل تقبل أن تكون حبيبي في عيد الحب؟',
      },
      askIntro: 'سؤال واحد من {from}...',
      yesLabel: 'نعم',
      noLabels: [
        'لا',
        { f: 'متأكدة؟', m: 'متأكد؟' },
        { f: 'متأكدة تمامًا؟', m: 'متأكد تمامًا؟' },
        { f: 'فكّري مرة أخرى!', m: 'فكّر مرة أخرى!' },
        'من فضلك؟',
        'آخر فرصة!',
        'لا لا',
        { f: 'لن تمسكيني', m: 'لن تمسكني' },
        { f: 'اضغطي نعم فقط', m: 'اضغط نعم فقط' },
        { f: 'حسنًا، توقّفي', m: 'حسنًا، توقّف' },
        'بجد؟',
        '...',
      ],
      yay: 'يااااي!',
      ps: 'ملاحظة صغيرة:',
    },
  },
};

export const THEMES: Record<ThemeId, Theme> = {
  valentine: VALENTINE,
};

export function getTheme(id: string | null | undefined): Theme {
  return (id && (THEMES as Record<string, Theme>)[id]) || THEMES[DEFAULT_THEME];
}
