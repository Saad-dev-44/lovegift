// The words used when a game link is shared: link-preview title/description and
// the message the buyer sends. Shared by the server (Open Graph tags) and the
// builder (WhatsApp / share sheet text).

import type { GameConfig } from './config';

export function shareTitle(c: GameConfig): string {
  const to = c.to.name;
  const from = c.from.name;
  if (c.lang === 'ar') {
    const made = c.from.gender === 'f' ? 'صنعت' : 'صنع';
    const you = c.to.gender === 'f' ? 'لكِ' : 'لكَ';
    return `${to}، ${from} ${made} ${you} اختبار ولاء 👀`;
  }
  return `${to}, ${from} made you a loyalty test 👀`;
}

export function shareDescription(c: GameConfig): string {
  const from = c.from.name;
  if (c.lang === 'ar') {
    return c.to.gender === 'f' ? `كل إجابة تصل مباشرة إلى ${from}. هل ستنجحين؟` : `كل إجابة تصل مباشرة إلى ${from}. هل ستنجح؟`;
  }
  return `Every answer goes straight to ${from}. Think you’ll pass?`;
}

/** The message the buyer sends with the link: a playful dare, no spoilers. */
export function shareMessage(c: GameConfig, url: string): string {
  if (c.lang === 'ar') {
    return c.to.gender === 'f'
      ? `صنعتُ لكِ اختبار ولاء 👀 لنرَ إن كنتِ ستنجحين: ${url}`
      : `صنعتُ لك اختبار ولاء 👀 لنرَ إن كنت ستنجح: ${url}`;
  }
  return `I made you a loyalty test 👀 Let’s see if you pass: ${url}`;
}

/** A hash of what the preview image shows, so its URL changes when the look changes. */
export function lookVersion(c: GameConfig): string {
  const s = JSON.stringify([c.theme, c.from.look, c.to.look]);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
