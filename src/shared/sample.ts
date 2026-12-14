import type { GameConfig } from './config';

/** The demo couple used by /demo, the landing page and record mode. */
export const SAMPLE_CONFIG: GameConfig = {
  v: 2,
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
  crush: 'Zayn',
  tot: ['a free trip to Paris', 'your phone for a week', 'your ex 👀'],
  quiz: [
    { q: 'What’s my coffee order?', right: 'Iced latte, extra shot', wrong: ['Black, no sugar', 'Caramel frappé'] },
    { q: 'Where was our first date?', right: 'The taco place', wrong: ['The cinema', 'The beach'] },
    { q: 'What’s my biggest fear?', right: 'Pigeons', wrong: ['Spiders', 'The dark'] },
  ],
  confess: [
    'Did you check me out before we ever talked?',
    'Have you ever stalked my old photos on Instagram?',
    'Have you ever pretended to like my cooking?',
  ],
  still: ['was a worm', 'went bald', 'was broke'],
  joke: 'You still owe me one (1) last slice of pizza 🍕',
  question: '',
};

export const SAMPLE_CONFIG_AR: GameConfig = {
  ...SAMPLE_CONFIG,
  lang: 'ar',
  from: { ...SAMPLE_CONFIG.from, name: 'يوسف' },
  to: { ...SAMPLE_CONFIG.to, name: 'سلمى', look: { ...SAMPLE_CONFIG.to.look, hijab: true, accColor: 5 } },
  crush: 'زين',
  tot: ['رحلة مجانية إلى باريس', 'هاتفكِ لمدة أسبوع', 'حبيبكِ السابق 👀'],
  quiz: [
    { q: 'ما هي قهوتي المفضلة؟', right: 'لاتيه مثلّج', wrong: ['قهوة سوداء', 'كابتشينو بالكراميل'] },
    { q: 'أين كان أول موعد لنا؟', right: 'مطعم التاكو', wrong: ['السينما', 'الشاطئ'] },
    { q: 'ما أكبر مخاوفي؟', right: 'الحمام (الطيور!)', wrong: ['العناكب', 'الظلام'] },
  ],
  confess: [
    'هل لفتُّ نظركِ قبل أن نتكلم أول مرة؟',
    'هل تصفّحتِ صوري القديمة على إنستغرام سرًّا؟',
    'هل تظاهرتِ يومًا بأن طبخي لذيذ؟',
  ],
  still: ['صرتُ دودة', 'صرتُ أصلع', 'صرتُ مفلسًا'],
  joke: 'ما زلتِ مدينة لي بآخر قطعة بيتزا 🍕',
};
