import type { GameConfig } from './config';

/** The demo couple used by /demo, the landing page and record mode. */
export const SAMPLE_CONFIG: GameConfig = {
  v: 1,
  theme: 'valentine',
  lang: 'en',
  from: {
    name: 'Adam',
    gender: 'm',
    look: {
      skin: 3,
      hair: 'short',
      hairColor: 0,
      outfit: 'hoodie',
      outfitColor: 4,
      accColor: 2,
      glasses: false,
      hijab: false,
      beard: true,
      cap: false,
    },
  },
  to: {
    name: 'Sara',
    gender: 'f',
    look: {
      skin: 1,
      hair: 'long',
      hairColor: 2,
      outfit: 'dress',
      outfitColor: 1,
      accColor: 1,
      glasses: false,
      hijab: false,
      beard: false,
      cap: false,
    },
  },
  metDate: '2022-02-14',
  memories: [
    'Our first date: you laughed so hard at my joke that you snorted',
    'Getting lost in the rain and finding the best tacos of our lives',
    'You fell asleep on my shoulder at the movies. I did not move for 2 hours',
    'Our first trip together: sunburns, the sea and way too many photos',
    'Every good-morning text you ever sent me. I kept all of them',
  ],
  joke: 'You still owe me one (1) last slice of pizza 🍕',
  question: '',
};

export const SAMPLE_CONFIG_AR: GameConfig = {
  ...SAMPLE_CONFIG,
  lang: 'ar',
  from: { ...SAMPLE_CONFIG.from, name: 'يوسف' },
  to: { ...SAMPLE_CONFIG.to, name: 'سلمى', look: { ...SAMPLE_CONFIG.to.look, hijab: true, accColor: 5 } },
  memories: [
    'أول موعد بيننا: ضحكتِ على نكتتي حتى بكيتِ',
    'يوم تهنا تحت المطر ووجدنا أطيب طاجين في حياتنا',
    'نمتِ على كتفي في السينما ولم أتحرك ساعتين',
    'أول سفر معًا: شمس وبحر وصور كثيرة جدًا',
    'كل رسائل صباح الخير التي أرسلتِها لي. احتفظت بها كلها',
  ],
  joke: 'ما زلتِ مدينة لي بآخر قطعة بيتزا 🍕',
};
