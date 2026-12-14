// Ready-made test content for the builder: the buyer starts from a full,
// flirty test and edits it. Arabic text addressed to the player depends on the
// player's gender; first-person adjectives depend on the buyer's gender.

import type { Gender, Lang } from './config';
import type { Gendered } from './themes';

export interface PresetSet {
  /** "{from} or ...?" rivals. The first `TOT_DEFAULT` are switched on. */
  tot: Gendered[];
  confess: Gendered[];
  /** "Would you still love me if I ..." endings (first person). */
  still: string[];
  quiz: string[];
}

export const DEFAULT_COUNT = { tot: 3, confess: 3, still: 3 } as const;

const EN: PresetSet = {
  tot: [
    'a free trip to Paris',
    'your phone for a week',
    'your ex 👀',
    'a lifetime of free pizza',
    '8 hours of sleep',
    'a million dollars',
    'your mom’s cooking',
    'your best friend',
  ],
  confess: [
    'Did you check me out before we ever talked?',
    'Have you ever stalked my old photos on Instagram?',
    'Have you ever pretended to like my cooking?',
    'Have you ever sent screenshots of our chats to your friends?',
    'Have you ever been jealous and not told me?',
    'Have you ever reread our old messages at 2am?',
    'Did you plan our first “accidental” meeting?',
  ],
  still: ['was a worm', 'went bald', 'was broke', 'snored like a truck', 'turned into a cat', 'lost all my teeth', 'became a famous TikToker'],
  quiz: [
    'What’s my coffee order?',
    'Where was our first date?',
    'What’s my biggest fear?',
    'What’s my comfort food?',
    'Which song do I play on repeat?',
    'What’s my most annoying habit?',
    'What did I wear on our first date?',
  ],
};

const AR_TOT: Gendered[] = [
  'رحلة مجانية إلى باريس',
  { f: 'هاتفكِ لمدة أسبوع', m: 'هاتفك لمدة أسبوع' },
  { f: 'حبيبكِ السابق 👀', m: 'حبيبتك السابقة 👀' },
  'بيتزا مجانية مدى الحياة',
  'ثماني ساعات نوم',
  'مليون دولار',
  { f: 'طبخ أمكِ', m: 'طبخ أمك' },
  { f: 'صديقتكِ المقرّبة', m: 'صديقك المقرّب' },
];

const AR_CONFESS: Gendered[] = [
  { f: 'هل لفتُّ نظركِ قبل أن نتكلم أول مرة؟', m: 'هل لفتُّ نظرك قبل أن نتكلم أول مرة؟' },
  { f: 'هل تصفّحتِ صوري القديمة على إنستغرام سرًّا؟', m: 'هل تصفّحتَ صوري القديمة على إنستغرام سرًّا؟' },
  { f: 'هل تظاهرتِ يومًا بأن طبخي لذيذ؟', m: 'هل تظاهرتَ يومًا بأن طبخي لذيذ؟' },
  { f: 'هل أرسلتِ لقطات من محادثاتنا لصديقاتكِ؟', m: 'هل أرسلتَ لقطات من محادثاتنا لأصدقائك؟' },
  { f: 'هل غِرتِ عليّ يومًا دون أن تقولي؟', m: 'هل غِرتَ عليّ يومًا دون أن تقول؟' },
  { f: 'هل قرأتِ رسائلنا القديمة في الثانية فجرًا؟', m: 'هل قرأتَ رسائلنا القديمة في الثانية فجرًا؟' },
  { f: 'هل خطّطتِ للقائنا الأول «بالصدفة»؟', m: 'هل خطّطتَ للقائنا الأول «بالصدفة»؟' },
];

const AR_STILL: Record<Gender, string[]> = {
  m: ['صرتُ دودة', 'صرتُ أصلع', 'صرتُ مفلسًا', 'صرتُ أشخر كالشاحنة', 'تحوّلتُ إلى قطة', 'فقدتُ كل أسناني', 'صرتُ مشهورًا على تيك توك'],
  f: ['صرتُ دودة', 'صرتُ صلعاء', 'صرتُ مفلسة', 'صرتُ أشخر كالشاحنة', 'تحوّلتُ إلى قطة', 'فقدتُ كل أسناني', 'صرتُ مشهورة على تيك توك'],
};

const AR_QUIZ = [
  'ما هي قهوتي المفضلة؟',
  'أين كان أول موعد لنا؟',
  'ما أكبر مخاوفي؟',
  'ما أكلتي المفضلة حين أحزن؟',
  'ما الأغنية التي أكرّرها دائمًا؟',
  'ما أكثر عادة مزعجة عندي؟',
  'ماذا ارتديتُ في أول موعد لنا؟',
];

export function presets(lang: Lang, fromGender: Gender): PresetSet {
  if (lang === 'en') return EN;
  return { tot: AR_TOT, confess: AR_CONFESS, still: AR_STILL[fromGender], quiz: AR_QUIZ };
}
