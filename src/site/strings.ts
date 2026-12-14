// Website text (landing page, builder, status page) in English and Arabic.
// Game text lives in src/shared/i18n.ts and src/shared/themes.ts.

import type { Lang } from '../shared/config';
import type { Gendered, ThemeId } from '../shared/themes';
import { PRICE, REFUND_DAYS } from './brand';

const en = {
  // common
  brand: 'PixelCrush',
  langSwitch: 'العربية',
  langSwitchLabel: 'اقرأ هذه الصفحة بالعربية',
  makeYours: 'Make your test',
  playDemo: 'Try the demo',
  privacy: 'Privacy',
  terms: 'Terms',
  refund: 'Refunds',
  contact: 'Contact',
  footerLine: 'The loyalty test you send to your person. Flirty, pixel-sized and very revealing.',
  copy: 'Copy',
  copied: 'Copied!',
  copyFailed: 'Select the link and copy it by hand.',

  // builder: steps
  step1: 'You two',
  step2: 'The test',
  step3: 'The ending',
  step4: 'Preview & send',
  stepOf: 'Step {n} of 4',
  back: 'Back',
  next: 'Next',
  toPreview: 'Preview my test',
  draftSaved: 'Draft saved on this device',
  saving: 'Saving…',
  saved: 'Saved',

  // step 1
  s1Title: 'Draw you two',
  s1Sub: 'You write the test. They take it. Every answer comes back to you.',
  you: 'You',
  them: 'Them',
  yourName: 'Your name',
  theirName: 'Their name',
  yourNamePh: 'Adam',
  theirNamePh: 'Sara',
  addressAs: 'In Arabic, talk to them as',
  addressYou: 'In Arabic, you are',
  female: 'Female',
  male: 'Male',
  editing: 'Now drawing',
  skin: 'Skin',
  hair: 'Hair',
  hairColor: 'Hair colour',
  outfit: 'Outfit',
  outfitColor: 'Outfit colour',
  extras: 'Extras',
  accColor: 'Hijab and cap colour',
  glasses: 'Glasses',
  hijab: 'Hijab',
  beard: 'Beard',
  cap: 'Cap',
  surprise: 'Surprise me',
  namesNeeded: 'Add both names to continue.',

  // step 2
  s2Title: 'Write the test',
  s2Sub: 'We already set our best traps. Keep them, change them or write your own.',
  phoneTitle: 'Round 1: the phone check',
  phoneHint: 'Always on. Their phone buzzes with you, “your ex” and “gym crush”. Who do they open first? Then the ex texts again…',
  totTitle: 'Round 2: Choose. Fast.',
  totHint: '“{from} or ___?” They get 5 seconds per pick, and hesitation is recorded.',
  crush: 'Their celebrity crush',
  crushPh: 'Zayn',
  crushHint: 'Optional. Becomes the first card: “{from} or {crush}?”',
  totPh: 'a free trip to Paris',
  quizTitle: 'Round 3: Do you even know me?',
  quizHint: 'Questions only they should know. Give the right answer and one or two wrong ones.',
  quizN: 'Question {n}',
  quizQ: 'Question',
  quizRight: 'Right answer',
  quizWrong: 'Wrong answers',
  quizRightPh: 'Iced latte, extra shot',
  quizWrongPh: ['Black, no sugar', 'Caramel frappé'],
  quizIncomplete: 'Add the right answer and at least one wrong one, or this question is skipped.',
  addQuestion: 'Add a question',
  lieTitle: 'Round 4: Lie detector',
  lieHint: 'Flirty yes/no confessions. Just for fun, the machine flags some NO answers as lies at random 😏',
  liePh: 'Have you ever stalked my old photos?',
  stillTitle: 'Round 5: Would you still love me if I…',
  stillHint: 'Silly what-ifs. The only right answer is YES.',
  stillPh: 'was a worm',
  stillPrefix: '…if I',
  addOwn: 'Write your own',
  moreIdeas: 'Tap to add:',
  remove: 'Remove',
  emptyRound: 'Empty rounds are skipped.',
  joke: 'A P.S. for the very end',
  jokeHint: 'Optional. Shows up right after they say YES.',
  jokePh: 'You still owe me one last slice of pizza 🍕',

  // step 3
  s3Title: 'The ending',
  s3Sub: 'After the verdict comes your question. The YES button grows and the NO button runs away.',
  occasion: 'Occasion',
  question: 'Your big question',
  questionHint: 'Leave it empty to ask: “{q}”',
  metDate: 'When did you meet?',
  metHint: 'Optional. It goes on their loyalty certificate.',
  days: 'That’s {n} days together.',
  gameLang: 'Test language',
  gameLangHint: 'The test, its buttons and the link preview use this language.',

  // step 4
  s4Title: 'Play your preview',
  s4Sub: 'Round 1 is free to play. Unlock the full test to send it.',
  s4PaidTitle: 'Send it',
  s4PaidSub: 'Your full test is unlocked. Try it once, then send the link.',
  previewTap: 'Tap the screen to play',
  refresh: 'Show my latest changes',
  unlockTitle: 'Unlock the full test',
  priceNote: 'One payment. No subscription.',
  includes: [
    'All 5 rounds with your own questions',
    'The verdict, your big question and a loyalty certificate they can post',
    'A private results page: watch every answer come in, live',
    'One link that works on any phone, no app needed',
  ],
  buy: 'Unlock for {price}',
  secure: 'Secure checkout by Gumroad. You’ll get a license key right away.',
  guarantee: 'Not happy? Full refund within {days} days.',
  haveKey: 'Paste your license key',
  haveKeyHint: 'It’s on the Gumroad page after you pay, and in your receipt email.',
  keyPh: 'XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX',
  unlock: 'Unlock',
  checking: 'Checking…',
  waiting: 'Finish paying in the Gumroad tab. This page unlocks by itself, or paste your key below.',
  testKey: 'Local test key: {key}',
  saveFirst: 'Saving your test…',

  // shared/unlocked
  readyTitle: 'Your test is ready 😏',
  readySub: 'Send this link to {to}. It opens in any phone browser.',
  whatsapp: 'Send on WhatsApp',
  shareMore: 'More ways to send',
  playIt: 'Try it yourself',
  playNote: 'Opening it on this device won’t count as {to}’s answers.',
  tip: 'Tip: send it with “don’t overthink it 😇”. Sound on.',
  statusTitle: 'Watch their answers live',
  statusText: 'Your private results page shows every answer {to} gives, while they play. Keep this link to yourself.',
  openStatus: 'Open my results page',
  editTitle: 'Change something later',
  editText: 'Edits update the same link. To edit from another device, keep this private edit link:',
  copyEdit: 'Copy edit link',
  newGame: 'Make another test',

  // reply flow
  replyBanner: '{from} tested you. Your turn to test them 😏 We already drew you both.',
  loadError: 'We couldn’t open that test, so here’s a fresh one.',

  // status page
  stTitle: 'Results: {to}',
  stCreated: 'Created',
  stUnlocked: 'Unlocked',
  stNotUnlocked: 'Not unlocked yet',
  stOpened: 'Opened',
  stNotOpened: 'Not opened yet',
  stAnswered: 'Said YES',
  stWaiting: 'Waiting for the big answer',
  stAt: '{date} at {time}',
  stNo: 'They tried to press NO {n} times first 😄',
  stNoOnce: 'They tried to press NO once first 😄',
  stNoZero: 'They pressed YES straight away 💘',
  stYes: '{to} said YES!',
  stYesF: '{to} said YES!',
  stNoF: 'They tried to press NO {n} times first 😄',
  stNoOnceF: 'They tried to press NO once first 😄',
  stNoZeroF: 'They pressed YES straight away 💘',
  stAuto: 'This page refreshes by itself.',
  stFinish: 'Finish and unlock',
  stGame: 'Game link',
  stMissing: 'This results page doesn’t exist or has expired.',
} as const;

type Strings = { [K in keyof typeof en]: (typeof en)[K] extends readonly string[] ? readonly string[] : string };

const ar: Strings = {
  brand: 'PixelCrush',
  langSwitch: 'English',
  langSwitchLabel: 'Read this page in English',
  makeYours: 'اصنع اختبارك',
  playDemo: 'جرّب العرض',
  privacy: 'الخصوصية',
  terms: 'الشروط',
  refund: 'الاسترجاع',
  contact: 'تواصل معنا',
  footerLine: 'اختبار الولاء الذي ترسله لمن تحب. لطيف وبكسلي وكاشف جدًا.',
  copy: 'نسخ',
  copied: 'تم النسخ!',
  copyFailed: 'حدّد الرابط وانسخه يدويًا.',

  step1: 'أنتما الاثنان',
  step2: 'الاختبار',
  step3: 'النهاية',
  step4: 'المعاينة والإرسال',
  stepOf: 'الخطوة {n} من 4',
  back: 'رجوع',
  next: 'التالي',
  toPreview: 'معاينة الاختبار',
  draftSaved: 'تم حفظ المسودة على هذا الجهاز',
  saving: 'جارٍ الحفظ…',
  saved: 'تم الحفظ',

  s1Title: 'ارسم شخصيتيكما',
  s1Sub: 'أنت تكتب الاختبار، والطرف الآخر يخضع له. وكل إجابة تصلك.',
  you: 'أنت',
  them: 'الطرف الآخر',
  yourName: 'اسمك',
  theirName: 'اسمه أو اسمها',
  yourNamePh: 'يوسف',
  theirNamePh: 'سلمى',
  addressAs: 'مخاطبته في الاختبار بصيغة',
  addressYou: 'صيغتك أنت',
  female: 'المؤنث',
  male: 'المذكر',
  editing: 'نرسم الآن',
  skin: 'لون البشرة',
  hair: 'الشعر',
  hairColor: 'لون الشعر',
  outfit: 'الملابس',
  outfitColor: 'لون الملابس',
  extras: 'إضافات',
  accColor: 'لون الحجاب والقبعة',
  glasses: 'نظارة',
  hijab: 'حجاب',
  beard: 'لحية',
  cap: 'قبعة',
  surprise: 'اختيار عشوائي',
  namesNeeded: 'أضف الاسمين للمتابعة.',

  s2Title: 'اكتب الاختبار',
  s2Sub: 'جهّزنا لك أفضل الفخاخ. أبقِها أو عدّلها أو اكتب فخاخك.',
  phoneTitle: 'الجولة 1: تفتيش الهاتف',
  phoneHint: 'موجودة دائمًا. يرنّ الهاتف برسائل منك ومن «الحبيب السابق» و«كراش الجيم». لمن سيفتح أولًا؟ ثم يراسله السابق مجددًا…',
  totTitle: 'الجولة 2: اختر بسرعة',
  totHint: '«{from} أم ___؟» خمس ثوانٍ لكل اختيار، والتردد يُسجَّل.',
  crush: 'الكراش المشهور',
  crushPh: 'زين',
  crushHint: 'اختياري. يصبح أول بطاقة: «{from} أم {crush}؟»',
  totPh: 'رحلة مجانية إلى باريس',
  quizTitle: 'الجولة 3: هل تعرفني فعلًا؟',
  quizHint: 'أسئلة يُفترض أن يعرف جوابها وحده. اكتب الجواب الصحيح وجوابًا أو اثنين خاطئين.',
  quizN: 'السؤال {n}',
  quizQ: 'السؤال',
  quizRight: 'الجواب الصحيح',
  quizWrong: 'أجوبة خاطئة',
  quizRightPh: 'لاتيه مثلّج',
  quizWrongPh: ['قهوة سوداء', 'كابتشينو بالكراميل'],
  quizIncomplete: 'أضف الجواب الصحيح وجوابًا خاطئًا واحدًا على الأقل، وإلا سيُتخطّى هذا السؤال.',
  addQuestion: 'إضافة سؤال',
  lieTitle: 'الجولة 4: كاشف الكذب',
  lieHint: 'اعترافات لطيفة بنعم أو لا. وللمرح فقط، يكشف الجهاز «كذبة» في بعض إجابات «لا» عشوائيًا 😏',
  liePh: 'هل تصفّحت صوري القديمة سرًّا؟',
  stillTitle: 'الجولة 5: هل ستظل تحبني لو…',
  stillHint: 'افتراضات مضحكة. الجواب الصحيح الوحيد هو «نعم».',
  stillPh: 'صرتُ دودة',
  stillPrefix: '…لو',
  addOwn: 'اكتب بنفسك',
  moreIdeas: 'اضغط للإضافة:',
  remove: 'حذف',
  emptyRound: 'الجولة الفارغة تُتخطّى.',
  joke: 'ملاحظة أخيرة في النهاية',
  jokeHint: 'اختياري. تظهر مباشرة بعد الإجابة بنعم.',
  jokePh: 'ما زلت مدينًا لي بآخر قطعة بيتزا 🍕',

  s3Title: 'النهاية',
  s3Sub: 'بعد النتيجة يأتي سؤالك. زر «نعم» يكبر وزر «لا» يهرب.',
  occasion: 'المناسبة',
  question: 'سؤالك الكبير',
  questionHint: 'اتركه فارغًا ليكون السؤال: «{q}»',
  metDate: 'متى التقيتما؟',
  metHint: 'اختياري. يظهر على شهادة الولاء.',
  days: 'أي {n} يومًا معًا.',
  gameLang: 'لغة الاختبار',
  gameLangHint: 'الاختبار وأزراره ومعاينة الرابط ستكون بهذه اللغة.',

  s4Title: 'جرّب المعاينة',
  s4Sub: 'الجولة الأولى مجانية. افتح الاختبار الكامل لإرساله.',
  s4PaidTitle: 'أرسله',
  s4PaidSub: 'اختبارك الكامل مفتوح. جرّبه مرة ثم أرسل الرابط.',
  previewTap: 'المس الشاشة للعب',
  refresh: 'عرض آخر التعديلات',
  unlockTitle: 'افتح الاختبار الكامل',
  priceNote: 'دفعة واحدة، بلا اشتراك.',
  includes: [
    'الجولات الخمس بأسئلتك أنت',
    'النتيجة وسؤالك الكبير وشهادة ولاء يمكن نشرها',
    'صفحة نتائج خاصة: شاهد كل إجابة لحظة وصولها',
    'رابط واحد يعمل على أي هاتف، دون تطبيق',
  ],
  buy: 'افتحه مقابل {price}',
  secure: 'دفع آمن عبر Gumroad. يصلك مفتاح الترخيص فورًا.',
  guarantee: 'لم يعجبك؟ استرجاع كامل المبلغ خلال {days} يومًا.',
  haveKey: 'الصق مفتاح الترخيص',
  haveKeyHint: 'تجده في صفحة Gumroad بعد الدفع وفي رسالة الإيصال.',
  keyPh: 'XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX',
  unlock: 'فتح',
  checking: 'جارٍ التحقق…',
  waiting: 'أكمل الدفع في نافذة Gumroad. ستُفتح هذه الصفحة تلقائيًا، أو الصق المفتاح هنا.',
  testKey: 'مفتاح تجربة محلي: {key}',
  saveFirst: 'جارٍ حفظ اختبارك…',

  readyTitle: 'اختبارك جاهز 😏',
  readySub: 'أرسل هذا الرابط إلى {to}. يعمل في متصفح أي هاتف.',
  whatsapp: 'إرسال عبر واتساب',
  shareMore: 'طرق أخرى للإرسال',
  playIt: 'جرّبه بنفسك',
  playNote: 'فتحه على هذا الجهاز لن يُحسب من إجابات {to}.',
  tip: 'نصيحة: أرسله مع عبارة «لا تفكّر كثيرًا 😇». والصوت مفتوح.',
  statusTitle: 'شاهد إجاباته مباشرة',
  statusText: 'صفحة نتائجك الخاصة تعرض كل إجابة من {to} أثناء اللعب. احتفظ بهذا الرابط لنفسك.',
  openStatus: 'فتح صفحة نتائجي',
  editTitle: 'لتعديل شيء لاحقًا',
  editText: 'التعديلات تحدّث الرابط نفسه. للتعديل من جهاز آخر احتفظ برابط التعديل الخاص هذا:',
  copyEdit: 'نسخ رابط التعديل',
  newGame: 'اختبار جديد',

  replyBanner: '{from} اختبرك. حان دورك لتختبره 😏 رسمنا شخصيتيكما مسبقًا.',
  loadError: 'تعذّر فتح ذلك الاختبار، فبدأنا اختبارًا جديدًا.',

  stTitle: 'نتائج {to}',
  stCreated: 'أُنشئت',
  stUnlocked: 'فُتحت كاملة',
  stNotUnlocked: 'لم تُفتح بعد',
  stOpened: 'شوهدت',
  stNotOpened: 'لم تُشاهد بعد',
  stAnswered: 'الجواب: نعم',
  stWaiting: 'بانتظار الجواب الكبير',
  stAt: '{date} الساعة {time}',
  stNo: 'حاول الضغط على «لا» {n} مرات أولًا 😄',
  stNoOnce: 'حاول الضغط على «لا» مرة واحدة أولًا 😄',
  stNoZero: 'ضغط «نعم» مباشرة 💘',
  stYes: '{to} قال نعم!',
  stYesF: '{to} قالت نعم!',
  stNoF: 'حاولت الضغط على «لا» {n} مرات أولًا 😄',
  stNoOnceF: 'حاولت الضغط على «لا» مرة واحدة أولًا 😄',
  stNoZeroF: 'ضغطت «نعم» مباشرة 💘',
  stAuto: 'تتحدّث هذه الصفحة تلقائيًا.',
  stFinish: 'إكمال وفتح اللعبة',
  stGame: 'رابط اللعبة',
  stMissing: 'هذه الصفحة غير موجودة أو انتهت صلاحيتها.',
};

export type SiteKey = keyof typeof en;
const TABLE: Record<Lang, Strings> = { en: en as unknown as Strings, ar };

export function s(lang: Lang, key: SiteKey, vars: Record<string, string | number> = {}): string {
  const v = TABLE[lang][key] as string;
  return v.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? (k === 'price' ? PRICE : k === 'days' ? REFUND_DAYS : `{${k}}`)));
}

export function list(lang: Lang, key: SiteKey): readonly string[] {
  return TABLE[lang][key] as unknown as readonly string[];
}

export const THEME_LABELS: Record<ThemeId, Record<Lang, string>> = {
  valentine: { en: 'Valentine’s Day', ar: 'عيد الحب' },
  proposal: { en: 'Proposal', ar: 'طلب الزواج' },
  anniversary: { en: 'Anniversary', ar: 'ذكرى سنوية' },
};

export const QUESTION_IDEAS: Record<ThemeId, Record<Lang, Gendered[]>> = {
  valentine: {
    en: ['Will you be my Valentine?', 'Will you go on a date with me?', 'Dinner with me on the 14th?'],
    ar: [
      { f: 'هل تكونين حبيبتي في عيد الحب؟', m: 'هل تكون حبيبي في عيد الحب؟' },
      { f: 'هل تخرجين معي في موعد؟', m: 'هل تخرج معي في موعد؟' },
      'عشاء معي يوم 14؟',
    ],
  },
  proposal: {
    en: ['Will you marry me?', 'Will you be my forever?', 'Shall we spend our lives together?'],
    ar: [
      { f: 'هل تقبلين الزواج بي؟', m: 'هل تقبل الزواج بي؟' },
      { f: 'هل تكونين شريكة عمري؟', m: 'هل تكون شريك عمري؟' },
      'هل نكمل العمر معًا؟',
    ],
  },
  anniversary: {
    en: ['Will you keep choosing me?', 'Another year of us?', 'Ready for our next adventure?'],
    ar: [
      { f: 'هل ستظلين تختارينني؟', m: 'هل ستظل تختارني؟' },
      'سنة أخرى معًا؟',
      { f: 'مستعدة لمغامرتنا القادمة؟', m: 'مستعد لمغامرتنا القادمة؟' },
    ],
  },
};

/** The site language: ?lang=, then the saved choice, then the browser. */
export function pageLang(): Lang {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'ar' || q === 'en') return q;
  try {
    const saved = localStorage.getItem('pc-lang');
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {
    /* ignore */
  }
  return navigator.language?.toLowerCase().startsWith('ar') ? 'ar' : 'en';
}

export function rememberLang(lang: Lang): void {
  try {
    localStorage.setItem('pc-lang', lang);
  } catch {
    /* ignore */
  }
}

export function applyLang(lang: Lang): void {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

/** Arabic versions of the API's error messages, by error code (the server answers in English). */
const AR_ERRORS: Record<string, string> = {
  missing: 'الصق مفتاح الترخيص من إيصال Gumroad.',
  invalid: 'لم نجد هذا المفتاح. انسخه مرة أخرى من رسالة إيصال Gumroad.',
  used: 'هذا المفتاح فتح اختبارًا من قبل. كل عملية شراء تفتح اختبارًا واحدًا.',
  refunded: 'تم استرداد هذه العملية أو الاعتراض عليها، لذلك لا يمكنها فتح اختبار.',
  unavailable: 'لم نتمكن من الوصول إلى Gumroad للتحقق من المفتاح. حاول بعد دقيقة.',
  not_configured: 'الدفع غير مفعّل بعد. حاول لاحقًا.',
  not_found: 'هذا الاختبار غير موجود أو انتهت صلاحيته.',
  forbidden: 'هذا المتصفح لا يستطيع تعديل هذا الاختبار. افتح رابط التعديل الخاص بك.',
  bad_request: 'لم نتمكن من حفظ التغييرات. حدّث الصفحة وحاول مرة أخرى.',
  rate_limited: 'محاولات كثيرة في وقت قصير. انتظر بضع دقائق ثم حاول.',
  offline: 'يبدو أنك غير متصل بالإنترنت. تحقق من الاتصال وحاول مرة أخرى.',
  server: 'حدث خطأ من جهتنا. حاول بعد دقيقة.',
};

/** The message to show for a failed API call, in the page's language. */
export function errorMessage(lang: Lang, code: string | undefined, fallback: string | undefined): string {
  if (lang === 'ar') return AR_ERRORS[code ?? ''] ?? 'حدث خطأ ما. حاول مرة أخرى.';
  return fallback || 'Something went wrong. Try again.';
}
