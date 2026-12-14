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
    return `${to}، ${from} ${made} ${you} شيئًا 💌`;
  }
  return `${to}, ${from} made you something 💌`;
}

export function shareDescription(c: GameConfig): string {
  if (c.lang === 'ar') {
    return c.to.gender === 'f'
      ? 'لعبة فيديو صغيرة صُنعت من أجلكِ أنتِ فقط. المسي للعب.'
      : 'لعبة فيديو صغيرة صُنعت من أجلك أنت فقط. المس للعب.';
  }
  return 'A tiny video game, made just for you. Tap to play.';
}

/** The message the buyer sends with the link. Short, warm, no spoilers. */
export function shareMessage(c: GameConfig, url: string): string {
  if (c.lang === 'ar') {
    return c.to.gender === 'f'
      ? `صنعتُ لكِ شيئًا صغيرًا 💌 افتحيه عندما يكون لديكِ دقيقتان: ${url}`
      : `صنعتُ لك شيئًا صغيرًا 💌 افتحه عندما يكون لديك دقيقتان: ${url}`;
  }
  return `I made you something 💌 Open it when you have 2 minutes: ${url}`;
}

/** A hash of what the preview image shows, so its URL changes when the look changes. */
export function lookVersion(c: GameConfig): string {
  const s = JSON.stringify([c.theme, c.from.look, c.to.look]);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
