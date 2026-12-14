import { CHAR_FRAMES, drawCharacterSheet } from '../src/game/art/characters';
import { DEFAULT_LOOK, type Look } from '../src/shared/config';
import { HAIR_STYLES, OUTFIT_STYLES } from '../src/shared/palette';
import { SAMPLE_CONFIG, SAMPLE_CONFIG_AR } from '../src/shared/sample';

const out = document.getElementById('out')!;
const SCALE = 3;

function section(title: string): HTMLElement {
  const h = document.createElement('h2');
  h.textContent = title;
  const row = document.createElement('div');
  row.className = 'row';
  out.append(h, row);
  return row;
}

function show(row: HTMLElement, canvas: HTMLCanvasElement, scale = SCALE): void {
  canvas.style.width = `${canvas.width * scale}px`;
  canvas.style.height = `${canvas.height * scale}px`;
  row.append(canvas);
}

function frame(look: Look, i = 0): HTMLCanvasElement {
  const sheet = drawCharacterSheet(look);
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  c.getContext('2d')!.drawImage(sheet, i * 32, 0, 32, 32, 0, 0, 32, 32);
  return c;
}

const sheets = section(`Sample couple, all frames: ${CHAR_FRAMES.join(', ')}`);
for (const p of [SAMPLE_CONFIG.from, SAMPLE_CONFIG.to, SAMPLE_CONFIG_AR.to]) show(sheets, drawCharacterSheet(p.look));

const hair = section('Hair styles x colours');
HAIR_STYLES.forEach((h, i) => show(hair, frame({ ...DEFAULT_LOOK, hair: h, hairColor: i % 10, skin: i % 8 })));

const outfits = section('Outfits x colours');
OUTFIT_STYLES.forEach((o, i) => {
  for (let c = 0; c < 2; c++) show(outfits, frame({ ...DEFAULT_LOOK, outfit: o, outfitColor: (i * 2 + c) % 10, skin: (i + c * 3) % 8 }));
});

const acc = section('Accessories: glasses, hijab, beard, cap, all');
show(acc, frame({ ...DEFAULT_LOOK, glasses: true }));
show(acc, frame({ ...DEFAULT_LOOK, hijab: true, accColor: 5, outfit: 'dress', outfitColor: 6 }));
show(acc, frame({ ...DEFAULT_LOOK, hijab: true, accColor: 7, glasses: true, outfit: 'sweater', skin: 6 }));
show(acc, frame({ ...DEFAULT_LOOK, beard: true, hair: 'short', skin: 4 }));
show(acc, frame({ ...DEFAULT_LOOK, cap: true, accColor: 0 }));
show(acc, frame({ ...DEFAULT_LOOK, cap: true, beard: true, glasses: true, hair: 'curly', outfit: 'suit', outfitColor: 7 }));
show(acc, frame({ ...DEFAULT_LOOK, cap: true, hair: 'long', hairColor: 4, accColor: 3 }));

(window as unknown as { artReady: boolean }).artReady = true;
