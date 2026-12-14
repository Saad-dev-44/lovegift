// Privacy, terms and refund pages in English and Arabic. Written to match what
// the code actually does (see functions/_lib/store.ts). Have them reviewed for
// your country before you launch, and keep them in step with any change.

import type { Lang } from '../shared/config';
import { CONTACT_EMAIL, PRICE, REFUND_DAYS, UNPAID_DAYS } from './brand';

export type LegalPage = 'privacy' | 'terms' | 'refund';

interface Doc {
  title: string;
  intro: string;
  sections: Array<[heading: string, paragraphs: string[]]>;
}

const UPDATED = { en: 'Last updated: 14 December 2026', ar: 'آخر تحديث: 14 ديسمبر 2026' };

const fill = (s: string) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => ({ email: CONTACT_EMAIL, price: PRICE, days: String(REFUND_DAYS), unpaid: String(UNPAID_DAYS) })[k] ?? m);

const DOCS: Record<Lang, Record<LegalPage, Doc>> = {
  en: {
    privacy: {
      title: 'Privacy',
      intro: 'PixelCrush lets you write a playful loyalty test and send it to someone as a link. This page explains what we keep, why, and how to have it deleted.',
      sections: [
        [
          'What we store',
          [
            'The test you write: both first names, the pixel characters, your questions, answers and messages, the date you met if you add it, and the language.',
            'What happens when your person plays: the answers they pick, how long some answers took, whether they reached the end and said YES, how many times they tried NO, and when the test was opened and last played.',
            'For paid tests: the Gumroad sale ID and a one-way fingerprint (hash) of the license key, so one purchase unlocks one test. We never see or store card details: Gumroad handles payment.',
          ],
        ],
        [
          'What we don’t collect',
          [
            'No accounts, no photos, no contacts and no access to anyone’s real phone or messages. The “phone”, “ex” and “lie detector” in the game are part of the game.',
            'No advertising trackers and no analytics cookies.',
          ],
        ],
        [
          'On your device',
          [
            'Your browser keeps your draft, your language choice and the private links to the tests you made (in local storage), so you can come back to them. Clearing your browser data removes them.',
          ],
        ],
        [
          'Who can see what',
          [
            'Anyone with the test link can play it. Only people with the private results link can see the answers, and only people with the private edit link can change the test. Keep those two links to yourself.',
            'The person taking the test is told on the first screen that every answer goes to you.',
          ],
        ],
        [
          'How long we keep it',
          [
            'Tests that are never unlocked are deleted automatically after {unpaid} days.',
            'Unlocked tests are kept so the link keeps working. Write to {email} with the test link and we will delete the test and its answers.',
          ],
        ],
        [
          'Who helps us run PixelCrush',
          [
            'Cloudflare hosts the site and stores the tests. Gumroad processes payments and sends your receipt. Your IP address passes through Cloudflare and is used for a few minutes to stop abuse (rate limiting); we don’t store it with your test.',
          ],
        ],
        ['Age', ['PixelCrush is meant for people aged 16 and over.']],
        ['Contact', ['Questions or deletion requests: {email}.']],
      ],
    },
    terms: {
      title: 'Terms',
      intro: 'By making or playing a PixelCrush test you agree to these terms. They’re short, please read them.',
      sections: [
        [
          'It’s a game',
          [
            'PixelCrush is for fun. Loyalty scores, verdicts and the lie detector are part of the game: the lie detector flags some answers at random. Nothing in a test is a real measure of anyone’s loyalty, honesty or feelings.',
          ],
        ],
        [
          'Play nice',
          [
            'Only send a test to someone you know who would enjoy it. Don’t use PixelCrush to harass, threaten, shame or pressure anyone, to monitor someone, or to share sexual content or anything about minors. We may delete tests that break these rules, without a refund.',
          ],
        ],
        [
          'Your content',
          [
            'You keep the rights to what you write. You let us store it and show it to people who open your link, only to run the service. You are responsible for what you write.',
          ],
        ],
        [
          'Payment',
          [
            'Making and previewing a test is free. Unlocking a test costs {price}, paid once through Gumroad. One purchase unlocks one test. Refunds are explained on the refund page.',
          ],
        ],
        [
          'The service',
          [
            'We work to keep every link online, but we can’t promise it will never be unavailable. As far as the law allows, our responsibility is limited to the amount you paid.',
          ],
        ],
        ['Changes', ['We may update these terms. The date above shows the latest version.']],
        ['Contact', ['{email}']],
      ],
    },
    refund: {
      title: 'Refunds',
      intro: 'If PixelCrush isn’t what you hoped, you get your money back.',
      sections: [
        [
          'How it works',
          [
            'Write to {email} within {days} days of buying. Include your Gumroad receipt or license key. We refund the full {price}, no questions asked.',
            'Refunds go back to the card or account you paid with, through Gumroad. Your bank may take a few days to show it.',
            'After a refund, the test can go back to preview mode.',
          ],
        ],
        ['Something not working?', ['Tell us first. Most problems are fixed in minutes, and the refund is still yours if you want it.']],
      ],
    },
  },
  ar: {
    privacy: {
      title: 'الخصوصية',
      intro: 'يتيح لك PixelCrush كتابة اختبار ولاء لطيف وإرساله لشخص عبر رابط. توضّح هذه الصفحة ما نحتفظ به ولماذا وكيف تطلب حذفه.',
      sections: [
        [
          'ما نحفظه',
          [
            'الاختبار الذي تكتبه: الاسمان الأولان، والشخصيات البكسلية، وأسئلتك وأجوبتك ورسائلك، وتاريخ لقائكما إن أضفته، واللغة.',
            'ما يحدث أثناء اللعب: الإجابات المختارة، والمدة التي استغرقتها بعض الإجابات، وهل وصل اللعب إلى النهاية وكان الجواب «نعم»، وعدد محاولات الضغط على «لا»، ووقت فتح الاختبار وآخر نشاط فيه.',
            'للاختبارات المدفوعة: رقم عملية البيع في Gumroad وبصمة أحادية الاتجاه لمفتاح الترخيص، حتى يفتح كل شراء اختبارًا واحدًا. لا نرى بيانات البطاقة ولا نحفظها: Gumroad يتولى الدفع.',
          ],
        ],
        [
          'ما لا نجمعه',
          [
            'لا حسابات ولا صور ولا جهات اتصال، ولا وصول إلى أي هاتف أو رسائل حقيقية. «الهاتف» و«الحبيب السابق» و«كاشف الكذب» جزء من اللعبة.',
            'لا أدوات تتبّع إعلانية ولا ملفات تعريف ارتباط للتحليلات.',
          ],
        ],
        ['على جهازك', ['يحفظ متصفحك مسودتك واختيار اللغة والروابط الخاصة بالاختبارات التي صنعتها، لتعود إليها لاحقًا. مسح بيانات المتصفح يحذفها.']],
        [
          'من يرى ماذا',
          [
            'كل من يملك رابط الاختبار يمكنه لعبه. وحده من يملك رابط النتائج الخاص يرى الإجابات، ووحده من يملك رابط التعديل الخاص يمكنه تغيير الاختبار. احتفظ بهذين الرابطين لنفسك.',
            'تخبر الشاشة الأولى من يخضع للاختبار أن كل إجابة تصل إليك.',
          ],
        ],
        [
          'مدة الحفظ',
          [
            'الاختبارات التي لا تُفتح بالدفع تُحذف تلقائيًا بعد {unpaid} يومًا.',
            'الاختبارات المدفوعة تبقى ليظل الرابط يعمل. راسلنا على {email} مع رابط الاختبار وسنحذفه مع إجاباته.',
          ],
        ],
        [
          'من يساعدنا في تشغيل PixelCrush',
          [
            'Cloudflare يستضيف الموقع ويخزّن الاختبارات. Gumroad يعالج المدفوعات ويرسل الإيصال. يمرّ عنوان IP الخاص بك عبر Cloudflare ويُستخدم لدقائق لمنع إساءة الاستخدام، ولا نحفظه مع اختبارك.',
          ],
        ],
        ['العمر', ['PixelCrush مخصّص لمن هم في السادسة عشرة فما فوق.']],
        ['التواصل', ['للأسئلة أو طلبات الحذف: {email}.']],
      ],
    },
    terms: {
      title: 'الشروط',
      intro: 'بصنعك اختبار PixelCrush أو لعبه فإنك توافق على هذه الشروط. إنها قصيرة، فاقرأها من فضلك.',
      sections: [
        [
          'إنها لعبة',
          [
            'PixelCrush للمرح. نسبة الولاء والنتيجة وكاشف الكذب جزء من اللعبة، وكاشف الكذب يكشف بعض الإجابات عشوائيًا. لا شيء في الاختبار مقياس حقيقي لولاء أحد أو صدقه أو مشاعره.',
          ],
        ],
        [
          'العب بلطف',
          [
            'لا ترسل الاختبار إلا لشخص تعرفه وسيستمتع به. لا تستخدم PixelCrush للمضايقة أو التهديد أو الإحراج أو الضغط على أحد، أو لمراقبة أحد، أو لمشاركة محتوى جنسي أو أي شيء يخص القاصرين. قد نحذف الاختبارات المخالفة دون استرجاع المبلغ.',
          ],
        ],
        ['محتواك', ['تبقى حقوق ما تكتبه لك. وتسمح لنا بحفظه وعرضه على من يفتح رابطك، لتشغيل الخدمة فقط. وأنت مسؤول عمّا تكتبه.']],
        ['الدفع', ['إنشاء الاختبار ومعاينته مجانًا. فتح الاختبار يكلّف {price} تُدفع مرة واحدة عبر Gumroad. كل شراء يفتح اختبارًا واحدًا. الاسترجاع موضّح في صفحة الاسترجاع.']],
        ['الخدمة', ['نعمل لإبقاء كل رابط متاحًا، لكن لا نضمن ألا يتوقف أبدًا. وفي حدود ما يسمح به القانون، تقتصر مسؤوليتنا على المبلغ الذي دفعته.']],
        ['التغييرات', ['قد نحدّث هذه الشروط. يُظهر التاريخ أعلاه أحدث نسخة.']],
        ['التواصل', ['{email}']],
      ],
    },
    refund: {
      title: 'الاسترجاع',
      intro: 'إن لم يكن PixelCrush كما تمنّيت، تستعيد مالك.',
      sections: [
        [
          'كيف يتم ذلك',
          [
            'راسلنا على {email} خلال {days} يومًا من الشراء، مع إيصال Gumroad أو مفتاح الترخيص. نعيد لك {price} كاملة دون أسئلة.',
            'يعود المبلغ إلى البطاقة أو الحساب الذي دفعت به عبر Gumroad. قد يستغرق ظهوره بضعة أيام لدى مصرفك.',
            'بعد الاسترجاع قد يعود الاختبار إلى وضع المعاينة.',
          ],
        ],
        ['هناك مشكلة؟', ['أخبرنا أولًا. معظم المشكلات تُحلّ في دقائق، ويبقى حقك في الاسترجاع إن أردته.']],
      ],
    },
  },
};

export function legalDoc(lang: Lang, page: LegalPage): Doc & { updated: string } {
  const d = DOCS[lang][page];
  return {
    title: d.title,
    intro: fill(d.intro),
    sections: d.sections.map(([hd, ps]) => [hd, ps.map(fill)]),
    updated: UPDATED[lang],
  };
}
