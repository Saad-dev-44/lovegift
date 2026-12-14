// The shareable certificate: a 1080 x 1920 picture (story format) with the
// couple, the score and the verdict, made for Instagram/TikTok/WhatsApp stories.

import { tierOf } from '../shared/answers';
import { daysTogether, type GameConfig } from '../shared/config';
import { formatNumber, makeT } from '../shared/i18n';
import { getTheme } from '../shared/themes';
import { drawPortrait } from './art/characters';
import { heartBig } from './art/world';

export const CERT_W = 1080;
export const CERT_H = 1920;

async function fontsReady(ar: boolean): Promise<void> {
  try {
    const loads = [document.fonts.load('48px "Press Start 2P"')];
    if (ar) loads.push(document.fonts.load('700 48px "Cairo"'));
    await Promise.all(loads);
  } catch {
    /* draw with fallback fonts */
  }
}

/** Draws text with a thick pixel-style outline, shrinking it to fit `maxW`. */
function outlined(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, font: string, fill: string, maxW: number, ink = '#2e1a33'): void {
  let s = size;
  g.font = `${s}px ${font}`;
  while (g.measureText(text).width > maxW && s > 18) {
    s -= 2;
    g.font = `${s}px ${font}`;
  }
  g.lineJoin = 'miter';
  g.lineWidth = Math.max(6, Math.round(s / 5));
  g.strokeStyle = ink;
  g.strokeText(text, x, y);
  g.fillStyle = fill;
  g.fillText(text, x, y);
}

export async function renderCertificate(config: GameConfig, score: number, origin = location.host): Promise<HTMLCanvasElement> {
  const ar = config.lang === 'ar';
  await fontsReady(ar);
  const theme = getTheme(config.theme);
  const t = makeT(config.lang, config.to.gender);
  const c = document.createElement('canvas');
  c.width = CERT_W;
  c.height = CERT_H;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;

  // Sky in chunky bands.
  const sky = theme.title.sky;
  const band = 24;
  for (let y = 0; y < CERT_H; y += band) {
    // Stepped gradient with a one-band dither between stops.
    const f = (y / CERT_H) * sky.length;
    const i = Math.min(sky.length - 1, Math.floor(f));
    const edge = f - i > 0.85 && (y / band) % 2 === 0 && i < sky.length - 1;
    g.fillStyle = edge ? sky[i + 1] : sky[i];
    g.fillRect(0, y, CERT_W, band);
  }
  // Scattered hearts.
  const heart = heartBig(theme);
  g.globalAlpha = 0.25;
  for (let i = 0; i < 16; i++) {
    const s = 4 + (i % 3) * 2;
    g.drawImage(heart, ((i * 397) % 1000) + 20, ((i * 631) % 1800) + 40, heart.width * s, heart.height * s);
  }
  g.globalAlpha = 1;

  // Frame.
  g.fillStyle = '#2e1a33';
  g.fillRect(40, 40, CERT_W - 80, 12);
  g.fillRect(40, CERT_H - 52, CERT_W - 80, 12);
  g.fillRect(40, 40, 12, CERT_H - 80);
  g.fillRect(CERT_W - 52, 40, 12, CERT_H - 80);

  const display = ar ? '"Cairo"' : '"Press Start 2P"';
  const weight = ar ? '700 ' : '';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  outlined(g, t('certTitle'), CERT_W / 2, 170, ar ? 76 : 44, weight + display, '#ffffff', CERT_W - 160);

  // The couple.
  const from = drawPortrait(config.from.look, 1, 'cheer', false);
  const to = drawPortrait(config.to.look, 1, 'cheer', true);
  const S = 11;
  g.drawImage(from, CERT_W / 2 - 32 * S - 30, 290, 32 * S, 32 * S);
  g.drawImage(to, CERT_W / 2 + 30, 290, 32 * S, 32 * S);
  g.drawImage(heart, CERT_W / 2 - (heart.width * 7) / 2, 360, heart.width * 7, heart.height * 7);

  outlined(g, config.to.name, CERT_W / 2, 760, ar ? 110 : 72, weight + display, theme.colors.heartLight, CERT_W - 160);

  // Score.
  outlined(g, `${score}%`, CERT_W / 2, 990, 190, '"Press Start 2P"', theme.colors.gold, CERT_W - 120);
  outlined(g, t('yourScore'), CERT_W / 2, 1140, ar ? 60 : 32, weight + display, '#ffffff', CERT_W - 160);

  // The verdict stamp.
  const tier = t(`tier_${tierOf(score)}` as 'tier_loyal');
  g.save();
  g.translate(CERT_W / 2, 1330);
  g.rotate(-0.06);
  g.font = `${ar ? '700 72px' : '40px'} ${display}`;
  const tw = Math.min(CERT_W - 180, g.measureText(tier).width + 90);
  const good = score >= 85;
  g.fillStyle = good ? '#fff6d8' : '#fff0f0';
  g.fillRect(-tw / 2, -78, tw, 156);
  g.strokeStyle = good ? '#c98a00' : '#d62839';
  g.lineWidth = 12;
  g.strokeRect(-tw / 2, -78, tw, 156);
  g.fillStyle = good ? '#a86f00' : '#c41e3a';
  let fs = ar ? 72 : 40;
  while (g.measureText(tier).width > tw - 60 && fs > 18) {
    fs -= 2;
    g.font = `${ar ? '700 ' : ''}${fs}px ${display}`;
  }
  g.fillText(tier, 0, 4);
  g.restore();

  outlined(g, t('certTested', { from: config.from.name }), CERT_W / 2, 1530, ar ? 64 : 34, weight + display, '#ffffff', CERT_W - 160);
  const days = daysTogether(config.metDate);
  if (config.metDate && days !== null)
    outlined(g, t('daysTogether', { n: formatNumber(days, config.lang) }), CERT_W / 2, 1620, ar ? 52 : 28, weight + display, '#ffffff', CERT_W - 160);

  // Footer: where to make one.
  g.font = '26px "Press Start 2P"';
  g.fillStyle = '#2e1a33';
  g.globalAlpha = 0.85;
  g.fillText(`PixelCrush · ${origin}`, CERT_W / 2, CERT_H - 120);
  g.globalAlpha = 1;
  return c;
}

/** Shares the picture (phones) or downloads it (computers). */
export async function shareCanvas(c: HTMLCanvasElement, fileName: string, text: string): Promise<void> {
  const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, 'image/png'));
  if (!blob) return;
  const file = new File([blob], fileName, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text });
      return;
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
