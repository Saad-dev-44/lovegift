// Landing page copy in English and Arabic. {price}, {days} and {unpaid} are
// filled in from src/site/brand.ts.

import type { Lang } from '../shared/config';
import { PRICE, REFUND_DAYS, UNPAID_DAYS } from './brand';

interface HomeCopy {
  metaTitle: string;
  heroKicker: string;
  heroTitle: string;
  heroSub: string;
  heroCta: string;
  heroDemo: string;
  heroNote: string;
  tape: string;
  demoLabel: string;
  roundsTitle: string;
  roundsSub: string;
  roundWord: string;
  rounds: Array<[emoji: string, title: string, text: string]>;
  endingTitle: string;
  endingText: string;
  ending: Array<[emoji: string, text: string]>;
  resultsTitle: string;
  resultsText: string;
  mock: {
    title: string;
    live: string;
    soFar: string;
    rows: Array<[q: string, a: string, note: string, lost: string, tone: 'good' | 'bad']>;
  };
  noTitle: string;
  noText: string;
  noYes: string;
  noNo: string;
  noLines: string[];
  noDone: string;
  stepsTitle: string;
  steps: Array<[title: string, text: string]>;
  instant: string;
  replyTitle: string;
  replyText: string;
  priceTitle: string;
  priceSub: string;
  includes: string[];
  guarantee: string;
  faqTitle: string;
  faq: Array<[q: string, a: string]>;
  privacyLink: string;
  vdayIn: string;
  vdayTomorrow: string;
  vdayToday: string;
  finalTitle: string;
}

const en: HomeCopy = {
  metaTitle: 'PixelCrush: make them take a loyalty test 👀',
  heroKicker: 'A pixel game for couples',
  heroTitle: 'Make them take a loyalty test.',
  heroSub: 'You write it. They play it. Every answer, every hesitation and every “wait, who’s Zayn?” comes straight back to you, live.',
  heroCta: 'Write my test',
  heroDemo: 'Take the demo test',
  heroNote: 'Free to make and preview · {price} to send · No app',
  tape: 'LOYALTY TEST · EVERY ANSWER IS RECORDED · ',
  demoLabel: 'The demo test, playing by itself',
  roundsTitle: 'Five rounds. No hiding.',
  roundsSub: 'Ready-made traps included. Keep them or write your own.',
  roundWord: 'Round {n}',
  rounds: [
    ['📱', 'The phone check', 'Their phone buzzes: you, their ex and the gym crush. Who do they open first? It’s timed.'],
    ['⚡', 'Choose. Fast.', 'You or a free trip to Paris? You or their celebrity crush? Five seconds each. Hesitation gets caught.'],
    ['🧠', 'Do you even know me?', 'Your coffee order. Your first date. Your biggest fear. You write the questions.'],
    ['🚨', 'Lie detector', 'Flirty confessions on a pixel polygraph. It’s never wrong. (It’s guessing.)'],
    ['🪱', 'Would you still love me if I was a worm?', 'The only right answer is yes.'],
  ],
  endingTitle: 'Then the verdict.',
  endingText: 'A loyalty score, a stamp they’ll argue with, and your question at the very end.',
  ending: [
    ['💯', 'A loyalty score from 35 to 100%'],
    ['💍', 'Your big question: YES grows, NO runs away'],
    ['🏆', 'A certificate sized for their story'],
  ],
  resultsTitle: 'You see everything. Live.',
  resultsText:
    'Your private results page fills up while they play: who they opened first, how long they hesitated, what they told the lie detector. To the tenth of a second.',
  mock: {
    title: 'Results: Sara',
    live: 'Sara is taking the test right now 👀',
    soFar: 'Loyalty so far',
    rows: [
      ['Opened first', 'Your message 💘', '1.3s', '', 'good'],
      ['When the ex texted again', 'Left them on read 👀', '2.1s', '−4', 'bad'],
      ['Adam or Zayn?', 'You 💘', '3.1s · hesitated', '−3', 'bad'],
      ['Adam or a free trip to Paris?', 'You 💘', '0.9s', '', 'good'],
      ['What’s my coffee order?', 'Right ✓', '', '', 'good'],
    ],
  },
  noTitle: 'Go on, try to press NO.',
  noText: 'Every test ends with your question. The NO button has other plans.',
  noYes: 'YES 💘',
  noNo: 'NO',
  noLines: ['Are you sure?', 'Think again!', 'Nope.', 'Wrong button 😌', 'Last chance!'],
  noDone: 'That’s the spirit 💘 Now picture their face.',
  stepsTitle: 'Ready in 5 minutes',
  steps: [
    ['Draw you two', 'Pick faces, hair and outfits. Add both names.'],
    ['Write the test', 'Start from our traps or write your own. Play round 1 for free.'],
    ['Send the link', 'Unlock for {price}, send it on WhatsApp and watch the answers arrive.'],
  ],
  instant: 'Instant delivery · no shipping · perfect last-minute gift',
  replyTitle: 'Then they test you back 😏',
  replyText: 'At the end they get a certificate to post and a button to make a test for you. Fair is fair.',
  priceTitle: 'One price. No subscription.',
  priceSub: 'Make and preview it for free. Pay only when you’re ready to send.',
  includes: [
    'All 5 rounds with your own questions',
    'The verdict, your big question and a certificate they can post',
    'A private results page with every answer, live',
    'One link that works on any phone, no app needed',
  ],
  guarantee: 'Not happy? Full refund within {days} days.',
  faqTitle: 'Questions',
  faq: [
    ['Does it read their real phone?', 'No. The “phone”, the ex and the gym crush are all part of the game. Nothing touches their real phone, messages or contacts.'],
    ['Do they know you’ll see their answers?', 'Yes. The first screen says it plainly: every answer goes straight to you. It’s a game you play together, not spying.'],
    ['Does the lie detector really work?', 'No 😄 It’s a pixel machine that flags some NO answers at random, for laughs. Please don’t break up over it.'],
    ['Do they need an app or an account?', 'No. It’s a link that opens in any phone browser, including inside WhatsApp and Instagram.'],
    ['How much is it?', 'Making and previewing are free. Sending the full test costs {price}, once, paid securely through Gumroad.'],
    ['Can I write it in Arabic?', 'Yes. Every word of the test, ready-made questions included, comes in English and Arabic, with the right male and female forms.'],
    ['Can I change it after sending?', 'Yes. Your edits update the same link.'],
    ['What happens to our data?', 'We keep the test and the answers so the link and your results page work. No photos, no accounts. Unpaid tests are deleted after {unpaid} days.'],
    ['What if I don’t like it?', 'Write to us within {days} days of buying for a full refund.'],
  ],
  privacyLink: 'Read the privacy page',
  vdayIn: 'Valentine’s Day is in {n} days.',
  vdayTomorrow: 'Valentine’s Day is tomorrow.',
  vdayToday: 'It’s Valentine’s Day. There’s still time 💘',
  finalTitle: 'Who’s taking your test?',
};

const ar: HomeCopy = {
  metaTitle: 'PixelCrush: اختبر ولاء من تحب 👀',
  heroKicker: 'لعبة بكسلية للأحبّة',
  heroTitle: 'اختبر ولاء من تحب.',
  heroSub: 'أنت تكتب الاختبار، والطرف الآخر يلعبه. كل إجابة وكل تردد وكل «لحظة… من هو زين؟» تصلك مباشرة.',
  heroCta: 'اكتب اختباري',
  heroDemo: 'جرّب الاختبار التجريبي',
  heroNote: 'الإنشاء والمعاينة مجانًا · {price} للإرسال · دون تطبيق',
  tape: 'اختبار الولاء · كل إجابة مسجّلة · ',
  demoLabel: 'الاختبار التجريبي يلعب نفسه',
  roundsTitle: 'خمس جولات. لا مهرب.',
  roundsSub: 'فخاخ جاهزة مرفقة. أبقِها أو اكتب فخاخك.',
  roundWord: 'الجولة {n}',
  rounds: [
    ['📱', 'تفتيش الهاتف', 'يرنّ الهاتف: أنت، والحبيب السابق، وكراش الجيم. لمن ستُفتح الرسالة أولًا؟ والوقت محسوب.'],
    ['⚡', 'اختر بسرعة', 'أنت أم رحلة مجانية إلى باريس؟ أنت أم الكراش المشهور؟ خمس ثوانٍ لكل سؤال، والتردد يُكشف.'],
    ['🧠', 'هل تعرفني فعلًا؟', 'قهوتي المفضلة. أول موعد. أكبر مخاوفي. أنت من يكتب الأسئلة.'],
    ['🚨', 'كاشف الكذب', 'اعترافات لطيفة أمام جهاز كشف كذب بكسلي. لا يخطئ أبدًا. (إنه يخمّن.)'],
    ['🪱', 'هل ستظل تحبني لو صرتُ دودة؟', 'الجواب الصحيح الوحيد هو «نعم».'],
  ],
  endingTitle: 'ثم تأتي النتيجة.',
  endingText: 'نسبة ولاء، وختم سيثير الجدال، وسؤالك في النهاية.',
  ending: [
    ['💯', 'نسبة ولاء من 35 إلى 100%'],
    ['💍', 'سؤالك الكبير: «نعم» يكبر و«لا» يهرب'],
    ['🏆', 'شهادة بمقاس القصص، جاهزة للنشر'],
  ],
  resultsTitle: 'ترى كل شيء. مباشرة.',
  resultsText: 'تمتلئ صفحة نتائجك الخاصة أثناء اللعب: لمن فُتحت الرسالة أولًا، وكم طال التردد، وماذا قيل لجهاز كشف الكذب. بدقة عُشر الثانية.',
  mock: {
    title: 'نتائج سلمى',
    live: 'سلمى تجيب على الاختبار الآن 👀',
    soFar: 'نسبة الولاء حتى الآن',
    rows: [
      ['فتحت أولًا', 'رسالتك 💘', '1.3 ث', '', 'good'],
      ['حين راسلها السابق مجددًا', 'تجاهلته 👀', '2.1 ث', '-4', 'bad'],
      ['يوسف أم زين؟', 'أنت 💘', '3.1 ث · تردّدت', '-3', 'bad'],
      ['يوسف أم رحلة مجانية إلى باريس؟', 'أنت 💘', '0.9 ث', '', 'good'],
      ['ما هي قهوتي المفضلة؟', 'صحيح ✓', '', '', 'good'],
    ],
  },
  noTitle: 'هيا، حاول الضغط على «لا».',
  noText: 'كل اختبار ينتهي بسؤالك. وزر «لا» له رأي آخر.',
  noYes: 'نعم 💘',
  noNo: 'لا',
  noLines: ['متأكد؟', 'فكّر مجددًا!', 'لا لا.', 'الزر الخطأ 😌', 'آخر فرصة!'],
  noDone: 'هذه هي الروح 💘 تخيّل ردّة الفعل الآن.',
  stepsTitle: 'جاهز خلال 5 دقائق',
  steps: [
    ['ارسم شخصيتيكما', 'اختر الوجوه والشعر والملابس، وأضف الاسمين.'],
    ['اكتب الاختبار', 'ابدأ من فخاخنا أو اكتب فخاخك. الجولة الأولى مجانية للتجربة.'],
    ['أرسل الرابط', 'افتحه مقابل {price}، أرسله عبر واتساب، وشاهد الإجابات تصل.'],
  ],
  instant: 'تسليم فوري · دون شحن · هدية مثالية في آخر لحظة',
  replyTitle: 'ثم يأتي دورك في الاختبار 😏',
  replyText: 'في النهاية تظهر شهادة للنشر وزر لصنع اختبار لك. العدل عدل.',
  priceTitle: 'سعر واحد. دون اشتراك.',
  priceSub: 'اصنعه وعاينه مجانًا. لا تدفع إلا حين تكون جاهزًا للإرسال.',
  includes: [
    'الجولات الخمس بأسئلتك أنت',
    'النتيجة وسؤالك الكبير وشهادة يمكن نشرها',
    'صفحة نتائج خاصة بكل إجابة، مباشرة',
    'رابط واحد يعمل على أي هاتف، دون تطبيق',
  ],
  guarantee: 'لم يعجبك؟ استرجاع كامل المبلغ خلال {days} يومًا.',
  faqTitle: 'أسئلة',
  faq: [
    ['هل يقرأ الهاتف الحقيقي؟', 'لا. «الهاتف» والحبيب السابق وكراش الجيم كلها جزء من اللعبة. لا شيء يلمس الهاتف أو الرسائل أو جهات الاتصال الحقيقية.'],
    ['هل يعرف الطرف الآخر أنك سترى الإجابات؟', 'نعم. الشاشة الأولى تقولها بوضوح: كل إجابة تصل إليك مباشرة. إنها لعبة تلعبانها معًا، لا تجسّس.'],
    ['هل كاشف الكذب حقيقي؟', 'لا 😄 إنه جهاز بكسلي يكشف بعض إجابات «لا» عشوائيًا للضحك. أرجوكما لا تنفصلا بسببه.'],
    ['هل يحتاج إلى تطبيق أو حساب؟', 'لا. إنه رابط يعمل في متصفح أي هاتف، حتى داخل واتساب وإنستغرام.'],
    ['كم السعر؟', 'الإنشاء والمعاينة مجانًا. إرسال الاختبار الكامل يكلّف {price} مرة واحدة، بدفع آمن عبر Gumroad.'],
    ['هل يمكنني كتابته بالعربية؟', 'نعم. كل كلمة في الاختبار، بما فيها الأسئلة الجاهزة، متوفرة بالعربية والإنجليزية، بصيغتي المذكر والمؤنث.'],
    ['هل يمكنني تعديله بعد الإرسال؟', 'نعم. التعديلات تحدّث الرابط نفسه.'],
    ['ماذا يحدث لبياناتنا؟', 'نحفظ الاختبار والإجابات ليعمل الرابط وصفحة نتائجك. لا صور ولا حسابات. الاختبارات غير المدفوعة تُحذف بعد {unpaid} يومًا.'],
    ['وإن لم يعجبني؟', 'راسلنا خلال {days} يومًا من الشراء لاسترجاع كامل المبلغ.'],
  ],
  privacyLink: 'اقرأ صفحة الخصوصية',
  vdayIn: 'عيد الحب بعد {n} يومًا.',
  vdayTomorrow: 'عيد الحب غدًا.',
  vdayToday: 'اليوم عيد الحب. ما زال هناك وقت 💘',
  finalTitle: 'من سيخضع لاختبارك؟',
};

const COPY: Record<Lang, HomeCopy> = { en, ar };

export function fill(text: string, vars: Record<string, string | number> = {}): string {
  const all: Record<string, string | number> = { price: PRICE, days: REFUND_DAYS, unpaid: UNPAID_DAYS, ...vars };
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in all ? String(all[k]) : m));
}

export function homeCopy(lang: Lang): HomeCopy {
  return COPY[lang];
}
