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

export const THEME_IDS = ['valentine', 'proposal', 'anniversary'] as const;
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

// ---------------------------------------------------------------------------
// Proposal: golden morning, seaside dusk, a sky full of stars.

const proposalDay: SceneLook = {
  sky: ['#ffd2a1', '#ffe2b8', '#fff0d4', '#fff8ea'],
  far: { kind: 'hills', color: '#efb27f', light: '#f8ca9a' },
  near: { color: '#de9566', light: '#eaad7f' },
  ground: {
    top: '#a5d66e',
    topLight: '#d3f09c',
    topDark: '#72a648',
    fill: '#9a6a4f',
    fillDark: '#7a5040',
    speck: '#b8836a',
  },
  clouds: { kind: 'puffy', color: '#ffffff', shade: '#ffe6c8' },
  floaters: { color: '#ff8a7a', kind: 'hearts' },
  pit: { color: '#fff4e6', shade: '#ffe2c4' },
  decor: ['tulip', 'fence', 'bush', 'rose', 'bench', 'tulip', 'balloon'],
};

const proposalDusk: SceneLook = {
  sky: ['#6f4f9e', '#c2649a', '#f28a86', '#ffc58f'],
  far: { kind: 'mountains', color: '#7a4f8f', light: '#93619f' },
  near: { color: '#5e3b78', light: '#714a8a' },
  ground: {
    top: '#f2c27a',
    topLight: '#ffe3ad',
    topDark: '#cf9752',
    fill: '#7a4a62',
    fillDark: '#5f3a4f',
    speck: '#946079',
  },
  sun: { color: '#fff0c2', glow: '#ffc79a' },
  clouds: { kind: 'puffy', color: '#ffd9c2', shade: '#f5b3a8' },
  floaters: { color: '#ffe8b0', kind: 'hearts' },
  pit: { color: '#ffd9c2', shade: '#f5b3a8' },
  decor: ['lamp', 'rose', 'bench', 'bush', 'lamp', 'tulip'],
};

const proposalNight: SceneLook = {
  sky: ['#0b0f30', '#18205a', '#2c2c78', '#4d3b8c'],
  far: { kind: 'mountains', color: '#1f2456', light: '#2e3470' },
  near: { color: '#262a5e', light: '#343a74' },
  ground: {
    top: '#4fb58d',
    topLight: '#86dbb5',
    topDark: '#2f8466',
    fill: '#3e3558',
    fillDark: '#2f2846',
    speck: '#55497a',
  },
  moon: true,
  stars: true,
  clouds: { kind: 'hearts', color: '#4b4a8e', shade: '#3c3b7a' },
  floaters: { color: '#ffe58a', kind: 'fireflies' },
  pit: { color: '#4b4a8e', shade: '#3c3b7a' },
  decor: ['lamp', 'heartTree', 'rose', 'bush', 'lamp', 'tulip'],
};

const PROPOSAL: Theme = {
  id: 'proposal',
  colors: {
    primary: '#e0577f',
    primaryDark: '#a8325a',
    accent: '#ffd27a',
    card: '#fffaf3',
    ink: '#3a2433',
    bg1: '#ffe9d1',
    bg2: '#ffc79e',
    heart: '#ff4466',
    heartLight: '#ffa0b0',
    heartDark: '#c42a4b',
    gold: '#ffd27a',
    confetti: ['#ffd27a', '#ffffff', '#ff4466', '#f9b8c8', '#ffe8b0', '#9fd8ff'],
  },
  title: proposalDay,
  levels: [proposalDay, proposalDusk, proposalNight],
  ending: { ...proposalNight, sky: ['#070a26', '#141a4f', '#352f7c', '#73438f'], clouds: { kind: 'none', color: '#4b4a8e', shade: '#3c3b7a' } },
  text: {
    en: {
      levelNames: ['The day we met', 'Everything since', 'Forever starts here'],
      defaultQuestion: 'Will you marry me?',
      askIntro: '{from} has something to ask you...',
      yesLabel: 'YES',
      noLabels: [
        'No',
        'Wait, what?',
        'Are you sure?',
        'Think of us!',
        'I practised this!',
        'Last chance!',
        'Nope',
        "Can't catch me",
        'Just press YES',
        'The ring is waiting',
        'Seriously?',
        '...',
      ],
      yay: 'FOREVER!',
      ps: 'P.S.',
    },
    ar: {
      levelNames: ['يوم التقينا', 'كل ما عشناه بعدها', 'من هنا يبدأ الأبد'],
      defaultQuestion: { f: 'هل تقبلين الزواج بي؟', m: 'هل تقبل الزواج بي؟' },
      askIntro: 'لدى {from} سؤال مهم...',
      yesLabel: 'نعم',
      noLabels: [
        'لا',
        'لحظة، ماذا؟',
        { f: 'متأكدة؟', m: 'متأكد؟' },
        { f: 'فكّري فينا!', m: 'فكّر فينا!' },
        'تدرّبت على هذا كثيرًا!',
        'آخر فرصة!',
        'لا لا',
        { f: 'لن تمسكيني', m: 'لن تمسكني' },
        { f: 'اضغطي نعم فقط', m: 'اضغط نعم فقط' },
        'الخاتم ينتظر',
        'بجد؟',
        '...',
      ],
      yay: 'إلى الأبد!',
      ps: 'ملاحظة صغيرة:',
    },
  },
};

// ---------------------------------------------------------------------------
// Anniversary: a soft blue morning, a lilac evening, a teal night.

const anniversaryDay: SceneLook = {
  sky: ['#c9e4ff', '#dbeeff', '#ecf5ff', '#fbf5ff'],
  far: { kind: 'hills', color: '#b7c6f0', light: '#cfdaf7' },
  near: { color: '#9cb0e4', light: '#b3c3ec' },
  ground: {
    top: '#8ad6bd',
    topLight: '#c0f0de',
    topDark: '#58ae95',
    fill: '#8d6c8f',
    fillDark: '#6f5272',
    speck: '#a7849f',
  },
  clouds: { kind: 'mixed', color: '#ffffff', shade: '#e3ecff' },
  floaters: { color: '#ff9ac1', kind: 'hearts' },
  pit: { color: '#ffffff', shade: '#e3ecff' },
  decor: ['heartTree', 'tulip', 'balloon', 'bush', 'fence', 'tulip', 'rose'],
};

const anniversaryEvening: SceneLook = {
  sky: ['#9d83e0', '#c493dc', '#eba9cb', '#ffd0c0'],
  far: { kind: 'city', color: '#7d64b5', light: '#9177c4', windows: '#ffe59a' },
  near: { color: '#6a52a0', light: '#7d63b2' },
  ground: {
    top: '#f3a6c8',
    topLight: '#ffd3e6',
    topDark: '#d47aa4',
    fill: '#5f4a7c',
    fillDark: '#4b3a63',
    speck: '#7a6197',
  },
  sun: { color: '#fff1d0', glow: '#ffcfb8' },
  clouds: { kind: 'puffy', color: '#ffe3ef', shade: '#f3bfd8' },
  floaters: { color: '#ffffff', kind: 'hearts' },
  pit: { color: '#ffe3ef', shade: '#f3bfd8' },
  decor: ['lamp', 'balloon', 'bench', 'tulip', 'bush', 'rose'],
};

const anniversaryNight: SceneLook = {
  sky: ['#0d1b36', '#143156', '#1f4d74', '#3a6c90'],
  far: { kind: 'mountains', color: '#16334f', light: '#214464' },
  near: { color: '#1c3b59', light: '#284c6c' },
  ground: {
    top: '#6cc7a8',
    topLight: '#a0e6cc',
    topDark: '#3f9579',
    fill: '#35405e',
    fillDark: '#28314b',
    speck: '#4a5679',
  },
  moon: true,
  stars: true,
  clouds: { kind: 'hearts', color: '#2f5577', shade: '#254766' },
  floaters: { color: '#bff5ff', kind: 'fireflies' },
  pit: { color: '#2f5577', shade: '#254766' },
  decor: ['lamp', 'heartTree', 'tulip', 'bush', 'lamp', 'rose'],
};

const ANNIVERSARY: Theme = {
  id: 'anniversary',
  colors: {
    primary: '#7d63e6',
    primaryDark: '#5640bd',
    accent: '#ffd166',
    card: '#f8f6ff',
    ink: '#2f2547',
    bg1: '#e3e8ff',
    bg2: '#b9c3f5',
    heart: '#ff4f8b',
    heartLight: '#ff9ab8',
    heartDark: '#c8285f',
    gold: '#ffd166',
    confetti: ['#7d63e6', '#ffd166', '#ff4f8b', '#8ad6bd', '#ffffff', '#9fd8ff'],
  },
  title: anniversaryDay,
  levels: [anniversaryDay, anniversaryEvening, anniversaryNight],
  ending: { ...anniversaryNight, sky: ['#0a1530', '#112a4c', '#25507a', '#5a6fa0'], clouds: { kind: 'none', color: '#2f5577', shade: '#254766' } },
  text: {
    en: {
      levelNames: ['Where it all began', 'All our days', 'Still choosing you'],
      defaultQuestion: 'Will you keep choosing me?',
      askIntro: '{from} has one more question...',
      yesLabel: 'YES',
      noLabels: [
        'No',
        'Are you sure?',
        'After all this time?',
        'Think again!',
        'Remember our first date?',
        'Last chance!',
        'Nope',
        "Can't catch me",
        'Just press YES',
        'Okay, stop it',
        'Seriously?',
        '...',
      ],
      yay: 'HOORAY!',
      ps: 'P.S.',
    },
    ar: {
      levelNames: ['من هنا بدأ كل شيء', 'كل أيامنا', 'ما زلت أختارك'],
      defaultQuestion: { f: 'هل ستظلين تختارينني؟', m: 'هل ستظل تختارني؟' },
      askIntro: 'سؤال أخير من {from}...',
      yesLabel: 'نعم',
      noLabels: [
        'لا',
        { f: 'متأكدة؟', m: 'متأكد؟' },
        'بعد كل هذا الوقت؟',
        { f: 'فكّري مرة أخرى!', m: 'فكّر مرة أخرى!' },
        { f: 'تذكرين موعدنا الأول؟', m: 'تذكر موعدنا الأول؟' },
        'آخر فرصة!',
        'لا لا',
        { f: 'لن تمسكيني', m: 'لن تمسكني' },
        { f: 'اضغطي نعم فقط', m: 'اضغط نعم فقط' },
        { f: 'حسنًا، توقّفي', m: 'حسنًا، توقّف' },
        'بجد؟',
        '...',
      ],
      yay: 'هيييه!',
      ps: 'ملاحظة صغيرة:',
    },
  },
};

export const THEMES: Record<ThemeId, Theme> = {
  valentine: VALENTINE,
  proposal: PROPOSAL,
  anniversary: ANNIVERSARY,
};

export function getTheme(id: string | null | undefined): Theme {
  return (id && (THEMES as Record<string, Theme>)[id]) || THEMES[DEFAULT_THEME];
}
