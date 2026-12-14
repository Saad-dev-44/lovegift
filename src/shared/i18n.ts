// Text for the Loyalty Test itself, in English and Arabic. Arabic lines spoken
// to the player come in feminine/masculine forms (chosen from the player's
// gender). Lines with "|" are alternatives: one is picked at random, so a
// replay never feels canned.

import type { Gender, Lang } from './config';
import type { Gendered } from './themes';

const en = {
  loading: 'Loading...',
  madeBy: '{from} made you a',
  loyaltyTest: 'LOYALTY TEST',
  warning: 'Every answer goes straight to {from}.',
  startBtn: 'I have nothing to hide',
  thinkBtn: 'Let me think…',
  noBacking: 'Too late. No backing out now 😏',
  oathTitle: 'Raise your right hand ✋',
  oathText: 'I swear to answer honestly, whatever {from} finds out.',
  oathHold: 'Hold the heart to swear',
  oathKeep: 'Keep holding…',
  sworn: 'SWORN IN',
  loyalty: 'LOYALTY',
  roundOf: 'ROUND {n}',
  roundShort: '{n}/{total}',
  rPhone: 'The phone check',
  rTot: 'Choose. Fast.',
  rQuiz: 'Do you even know me?',
  rLie: 'Lie detector',
  rStill: 'Would you still love me if…',

  phoneAsk: 'Your phone is buzzing. Who do you open first?',
  msgFrom: 'what are you up to? 🥺',
  nEx: 'Your ex',
  msgEx: 'hey stranger 👀',
  nCrush: 'Gym crush 💪',
  msgCrush: 'you coming tomorrow? 😏',
  now: 'now',
  exAgain: 'Your ex sent another message…',
  exMsg2: 'hey… I’ve been thinking about you lately 👀',
  exBlock: 'Block 🚫',
  exRead: 'Leave on read 👀',
  exReply: 'Reply 😏',
  hFirstFrom: 'Correct answer. 🥹|Me first. As it should be. 💅|Good. Very good. 😌',
  hFirstEx: 'THE EX?? First?? 😤|Interesting choice. Very interesting. 📝',
  hFirstCrush: 'The gym crush… noted. 📝|Oh, we’re talking about this later. 😐',
  hBlock: 'Blocked in {s}s. Ruthless. 💅',
  hRead: 'Left on read… but you DID read it. 🤨',
  hReply: 'You REPLIED?! Screenshotting this. 📸',

  totAsk: 'Pick one. Fast. Hesitation is being recorded. ⏱',
  or: 'OR',
  hesitation: 'HESITATION DETECTED 🤨',
  tooSlow: 'TOO SLOW. SUSPICIOUS. 🤨',
  instant: 'INSTANT 💘',
  hTotA: 'Obviously. 😌|Good answer. 🥹|Never doubted you. (I did a little.)|As you should. 💅',
  hTotB: 'Excuse me?? 😤|Wow. Just wow. 💔|I’m telling everyone. 📢',
  hTotCrush: '{crush}?! Over ME?! 😭|I can’t believe you picked {crush}. 💔',
  hTotSlow: 'Why did that take so long? 🤨|You had to THINK about it?! 😐',

  quizN: 'QUESTION {n}/{total}',
  correct: 'CORRECT ✅',
  wrong: 'WRONG ❌',
  rightWas: 'It was: {right}',
  hQuizRight: 'You actually listen to me. 🥹|Okay, you pass. This time.|Smart AND loyal? 😌',
  hQuizWrong: 'I will remember this. 📝|After everything we’ve been through?! 😩|Wow. Okay. Noted.',

  lieInstr: 'Answer honestly. The machine knows.',
  yes: 'YES',
  no: 'NO',
  analyzing: 'ANALYZING…',
  truth: 'TRUTH ✅',
  lie: 'LIE DETECTED 🚨',
  hLieYes: 'Bold. I respect it. 😳|I KNEW it. 😏|Honesty looks good on you. 😌',
  hLieTruth: 'Okay… I believe you. For now.|Fine. The machine trusts you. I’m still thinking.',
  hLieFlag: 'The machine never lies. 😏|Mm-hmm. Sure. 🤨',

  stillQ: 'Would you still love me if I {x}?',
  hStillYes: 'Aww. 🥹|Correct answer. 💘|That’s love. 💗',
  hStillNo: 'Wow. Okay. 💔|I see how it is. 😐',

  calculating: 'Calculating your loyalty…',
  yourScore: 'YOUR LOYALTY',
  tier_certified: 'CERTIFIED LOYAL 💯',
  tier_loyal: 'LOYAL (MOSTLY) 😇',
  tier_sus: 'LOYAL… BUT SUSPICIOUS 🤨',
  tier_probe: 'UNDER INVESTIGATION 🕵️',
  tier_word: 'WE NEED TO TALK 😤',
  hTier_certified: 'I knew it. You’re the one. 🥹',
  hTier_loyal: 'Mostly loyal. I’ll take it. 😌',
  hTier_sus: 'Loyal… I think. I’m watching you. 👀',
  hTier_probe: 'This investigation is NOT over. 🕵️',
  hTier_word: 'We will discuss this in person. 😤',
  lastQuestion: 'One last question… 👀',

  tapToContinue: 'tap to continue',
  mute: 'Mute sound',
  unmute: 'Turn sound on',
  daysTogether: '{n} days together',
  sinceLong: 'Together since {date}',
  certTitle: 'CERTIFICATE OF LOYALTY',
  certTested: 'Tested by {from}',
  saveCert: 'Save my certificate',
  shareCertText: 'I scored {score}% on {from}’s loyalty test 😏',
  playAgain: 'Play again',
  makeYours: 'Make one for someone',
  madeWith: 'Made with PixelCrush',
  preview: 'PREVIEW',
  previewEndTitle: 'That was round 1',
  previewEndText: 'The full test has more rounds, the verdict and one big question at the end.',
  sendBack: 'Test {from} back 😏',
  answerSent: 'Every answer was sent to {from} 💌',
} satisfies Record<string, Gendered>;

export type StringKey = keyof typeof en;

const ar: Record<StringKey, Gendered> = {
  loading: 'جارٍ التحميل...',
  madeBy: { f: 'من {from} إليكِ', m: 'من {from} إليك' },
  loyaltyTest: 'اختبار الولاء',
  warning: 'تنبيه: كل إجابة تصل مباشرة إلى {from}.',
  startBtn: 'ليس عندي ما أخفيه',
  thinkBtn: 'دعني أفكر…',
  noBacking: 'فات الأوان. لا مجال للتراجع 😏',
  oathTitle: { f: 'ارفعي يدكِ اليمنى ✋', m: 'ارفع يدك اليمنى ✋' },
  oathText: 'أُقسم أن أجيب بصدق، مهما كانت النتيجة.',
  oathHold: { f: 'اضغطي مطوّلًا على القلب لتُقسمي', m: 'اضغط مطوّلًا على القلب لتُقسم' },
  oathKeep: { f: 'استمري بالضغط…', m: 'استمر بالضغط…' },
  sworn: 'تمّ القسم',
  loyalty: 'الولاء',
  roundOf: 'الجولة {n}',
  roundShort: '{n}/{total}',
  rPhone: 'تفتيش الهاتف',
  rTot: { f: 'اختاري. بسرعة.', m: 'اختر. بسرعة.' },
  rQuiz: { f: 'هل تعرفينني فعلًا؟', m: 'هل تعرفني فعلًا؟' },
  rLie: 'كاشف الكذب',
  rStill: { f: 'هل ستظلين تحبينني لو…', m: 'هل ستظل تحبني لو…' },

  phoneAsk: { f: 'هاتفكِ يرنّ. أي رسالة ستفتحين أولًا؟', m: 'هاتفك يرنّ. أي رسالة ستفتح أولًا؟' },
  msgFrom: { f: 'ماذا تفعلين الآن؟ 🥺', m: 'ماذا تفعل الآن؟ 🥺' },
  nEx: { f: 'حبيبكِ السابق', m: 'حبيبتك السابقة' },
  msgEx: { f: 'مرحبًا يا غريبة 👀', m: 'مرحبًا يا غريب 👀' },
  nCrush: 'كراش الجيم 💪',
  msgCrush: { f: 'ستأتين غدًا؟ 😏', m: 'ستأتي غدًا؟ 😏' },
  now: 'الآن',
  exAgain: { f: 'حبيبكِ السابق أرسل رسالة أخرى…', m: 'حبيبتك السابقة أرسلت رسالة أخرى…' },
  exMsg2: { f: 'أفكّر فيكِ كثيرًا هذه الأيام 👀', m: 'أفكّر فيك كثيرًا هذه الأيام 👀' },
  exBlock: 'حظر 🚫',
  exRead: 'تجاهل 👀',
  exReply: 'رد 😏',
  hFirstFrom: 'الإجابة الصحيحة 🥹|أنا أولًا، كما يجب 💅|جيد. جيد جدًّا 😌',
  hFirstEx: { f: 'السابق؟؟ أولًا؟؟ 😤|اختيار مثير للاهتمام… جدًّا 📝', m: 'السابقة؟؟ أولًا؟؟ 😤|اختيار مثير للاهتمام… جدًّا 📝' },
  hFirstCrush: 'كراش الجيم… سجّلتُ ذلك 📝|سنتحدث عن هذا لاحقًا 😐',
  hBlock: 'حظر في {s} ثانية. بلا رحمة 💅',
  hRead: { f: 'تجاهلتِها… لكنكِ قرأتِها 🤨', m: 'تجاهلتَها… لكنك قرأتَها 🤨' },
  hReply: { f: 'رددتِ؟! سأحتفظ بلقطة شاشة 📸', m: 'رددتَ؟! سأحتفظ بلقطة شاشة 📸' },

  totAsk: { f: 'اختاري واحدًا. بسرعة. التردد يُسجَّل ⏱', m: 'اختر واحدًا. بسرعة. التردد يُسجَّل ⏱' },
  or: 'أم',
  hesitation: 'تمّ رصد تردد 🤨',
  tooSlow: 'بطء مريب 🤨',
  instant: 'فورًا 💘',
  hTotA: { f: 'طبعًا 😌|إجابة موفّقة 🥹|لم أشكّ فيكِ لحظة. (شككتُ قليلًا)|هكذا تكون الإجابة 💅', m: 'طبعًا 😌|إجابة موفّقة 🥹|لم أشكّ فيك لحظة. (شككتُ قليلًا)|هكذا تكون الإجابة 💅' },
  hTotB: 'عفوًا؟؟ 😤|يا سلام… 💔|سأخبر الجميع 📢',
  hTotCrush: { f: '{crush}؟! بدلًا مني؟! 😭|لا أصدّق أنكِ اخترتِ {crush} 💔', m: '{crush}؟! بدلًا مني؟! 😭|لا أصدّق أنك اخترتَ {crush} 💔' },
  hTotSlow: { f: 'لماذا استغرقتِ كل هذا الوقت؟ 🤨|احتجتِ أن تفكري؟! 😐', m: 'لماذا استغرقتَ كل هذا الوقت؟ 🤨|احتجتَ أن تفكر؟! 😐' },

  quizN: 'السؤال {n}/{total}',
  correct: 'صحيح ✅',
  wrong: 'خطأ ❌',
  rightWas: 'الإجابة: {right}',
  hQuizRight: { f: 'أنتِ تستمعين لي فعلًا 🥹|حسنًا، نجحتِ. هذه المرة', m: 'أنت تستمع لي فعلًا 🥹|حسنًا، نجحتَ. هذه المرة' },
  hQuizWrong: 'سأتذكر هذا 📝|بعد كل ما عشناه؟! 😩|حسنًا… سُجّل ذلك',

  lieInstr: { f: 'أجيبي بصدق. الآلة تعرف.', m: 'أجب بصدق. الآلة تعرف.' },
  yes: 'نعم',
  no: 'لا',
  analyzing: 'جارٍ التحليل…',
  truth: 'صدق ✅',
  lie: 'كذبة مكشوفة 🚨',
  hLieYes: 'جرأة… أحترم ذلك 😳|كنتُ أعرف! 😏|الصراحة تليق بك 😌',
  hLieTruth: { f: 'حسنًا… أصدّقكِ. حاليًا|الآلة تثق بكِ. أنا ما زلتُ أفكّر', m: 'حسنًا… أصدّقك. حاليًا|الآلة تثق بك. أنا ما زلتُ أفكّر' },
  hLieFlag: 'الآلة لا تكذب 😏|آه طبعًا… 🤨',

  stillQ: { f: 'هل ستظلين تحبينني لو {x}؟', m: 'هل ستظل تحبني لو {x}؟' },
  hStillYes: 'أوووه 🥹|الإجابة الصحيحة 💘|هذا هو الحب 💗',
  hStillNo: 'واو… حسنًا 💔|فهمتُ الآن 😐',

  calculating: 'جارٍ حساب نسبة الولاء…',
  yourScore: { f: 'نسبة ولائكِ', m: 'نسبة ولائك' },
  tier_certified: { f: 'مخلصة رسميًا 💯', m: 'مخلص رسميًا 💯' },
  tier_loyal: { f: 'مخلصة (غالبًا) 😇', m: 'مخلص (غالبًا) 😇' },
  tier_sus: { f: 'مخلصة… لكن مشبوهة 🤨', m: 'مخلص… لكن مشبوه 🤨' },
  tier_probe: 'قيد التحقيق 🕵️',
  tier_word: 'نحتاج إلى حديث جاد 😤',
  hTier_certified: { f: 'كنتُ أعرف. أنتِ الشخص المناسب 🥹', m: 'كنتُ أعرف. أنت الشخص المناسب 🥹' },
  hTier_loyal: { f: 'مخلصة في الغالب… أقبل بذلك 😌', m: 'مخلص في الغالب… أقبل بذلك 😌' },
  hTier_sus: { f: 'مخلصة… على ما أظن. عيني عليكِ 👀', m: 'مخلص… على ما أظن. عيني عليك 👀' },
  hTier_probe: 'هذا التحقيق لم ينتهِ بعد 🕵️',
  hTier_word: 'سنناقش هذا وجهًا لوجه 😤',
  lastQuestion: 'سؤال أخير… 👀',

  tapToContinue: { f: 'المسي للمتابعة', m: 'المس للمتابعة' },
  mute: 'كتم الصوت',
  unmute: 'تشغيل الصوت',
  daysTogether: 'معًا منذ {n} يوم',
  sinceLong: 'معًا منذ {date}',
  certTitle: 'شهادة الولاء',
  certTested: 'اختبار من {from}',
  saveCert: { f: 'احفظي شهادتي', m: 'احفظ شهادتي' },
  shareCertText: 'حصلتُ على {score}٪ في اختبار الولاء من {from} 😏',
  playAgain: { f: 'العبي مجددًا', m: 'العب مجددًا' },
  makeYours: { f: 'اصنعي اختبارًا لمن تحبين', m: 'اصنع اختبارًا لمن تحب' },
  madeWith: 'صُنع باستخدام PixelCrush',
  preview: 'معاينة',
  previewEndTitle: 'كانت هذه الجولة الأولى',
  previewEndText: 'في الاختبار الكامل جولات أخرى، والنتيجة، وسؤال كبير في النهاية.',
  sendBack: { f: 'اختبري {from} أيضًا 😏', m: 'اختبر {from} أيضًا 😏' },
  answerSent: { f: 'وصلت كل إجاباتكِ إلى {from} 💌', m: 'وصلت كل إجاباتك إلى {from} 💌' },
};

const STRINGS: Record<Lang, Record<StringKey, Gendered>> = { en, ar };

export function pick(value: Gendered, gender: Gender): string {
  return typeof value === 'string' ? value : value[gender];
}

export function fill(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Translator for text addressed to a player of the given gender. */
export function makeT(lang: Lang, gender: Gender) {
  const table = STRINGS[lang] ?? STRINGS.en;
  const t = (key: StringKey, vars?: Record<string, string | number>) => fill(pick(table[key], gender).split('|')[0], vars);
  /** One of the "|" alternatives, at random. */
  t.line = (key: StringKey, vars?: Record<string, string | number>) => {
    const options = pick(table[key], gender).split('|');
    return fill(options[Math.floor(Math.random() * options.length)], vars);
  };
  return t;
}

export type Translator = ReturnType<typeof makeT>;

export function locale(lang: Lang): string {
  // Standard Arabic month names with Western digits, which most readers expect.
  return lang === 'ar' ? 'ar-u-nu-latn' : 'en-US';
}

export function formatDate(iso: string, lang: Lang): string {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00Z`);
  return new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(d);
}

export function formatNumber(n: number, lang: Lang): string {
  return new Intl.NumberFormat(locale(lang)).format(n);
}
