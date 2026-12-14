// Procedural 32x32 chibi characters. A character is drawn from layered parts
// (back hair, arms, legs, outfit, head, face, beard, front hair or hijab, cap,
// glasses) in a fixed order, then outlined. Each frame of animation is the same
// recipe with a different pose. All original art.

import type { Look } from '../../shared/config';
import { CLOTH_COLORS, HAIR_COLORS, SKIN_TONES } from '../../shared/palette';
import { darken, lighten, makeCanvas, mix, outline, Pen } from './pixels';

export const CHAR_SIZE = 32;

export const CHAR_FRAMES = ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3', 'jump', 'cheer', 'blink', 'fall'] as const;
export type CharFrame = (typeof CHAR_FRAMES)[number];

type Legs = 'stand' | 'walkA' | 'pass1' | 'walkB' | 'pass2' | 'tuck';
type Arms = 'down' | 'swingA' | 'swingB' | 'up' | 'jump' | 'flail';
type Eyes = 'open' | 'closed' | 'happy' | 'wide';
type Mouth = 'smile' | 'open' | 'o';

interface Pose {
  /** 1 = upper body one pixel lower (breathing / walk bounce). */
  b: number;
  legs: Legs;
  arms: Arms;
  eyes: Eyes;
  mouth: Mouth;
  /** Ponytail swing, -1..1. */
  swing: number;
}

const POSES: Record<CharFrame, Pose> = {
  idle0: { b: 0, legs: 'stand', arms: 'down', eyes: 'open', mouth: 'smile', swing: 0 },
  idle1: { b: 1, legs: 'stand', arms: 'down', eyes: 'open', mouth: 'smile', swing: 0 },
  walk0: { b: 1, legs: 'walkA', arms: 'swingA', eyes: 'open', mouth: 'smile', swing: 1 },
  walk1: { b: 0, legs: 'pass1', arms: 'down', eyes: 'open', mouth: 'smile', swing: 0 },
  walk2: { b: 1, legs: 'walkB', arms: 'swingB', eyes: 'open', mouth: 'smile', swing: -1 },
  walk3: { b: 0, legs: 'pass2', arms: 'down', eyes: 'open', mouth: 'smile', swing: 0 },
  jump: { b: 0, legs: 'tuck', arms: 'jump', eyes: 'open', mouth: 'open', swing: -1 },
  cheer: { b: 0, legs: 'stand', arms: 'up', eyes: 'happy', mouth: 'open', swing: 0 },
  blink: { b: 0, legs: 'stand', arms: 'down', eyes: 'closed', mouth: 'smile', swing: 0 },
  fall: { b: 0, legs: 'stand', arms: 'flail', eyes: 'wide', mouth: 'o', swing: 1 },
};

export const OUTLINE = '#2e1a33';

interface Colors {
  skin: string;
  skinShade: string;
  skinLight: string;
  blush: string;
  hair: string;
  hairShade: string;
  hairLight: string;
  cloth: string;
  clothShade: string;
  clothLight: string;
  acc: string;
  accShade: string;
  accLight: string;
  pants: string;
  pantsShade: string;
  shoe: string;
  eye: string;
  mouth: string;
  white: string;
  print: string;
}

function colorsFor(look: Look): Colors {
  const skin = SKIN_TONES[look.skin] ?? SKIN_TONES[2];
  const hair = HAIR_COLORS[look.hairColor] ?? HAIR_COLORS[1];
  const cloth = CLOTH_COLORS[look.outfitColor] ?? CLOTH_COLORS[0];
  const acc = CLOTH_COLORS[look.accColor] ?? CLOTH_COLORS[1];
  const blueOutfit = look.outfitColor === 4;
  let pants = blueOutfit ? '#3d3449' : '#4a5fa6';
  if (look.outfit === 'suit') pants = darken(cloth, 0.12);
  const darkSkin = look.skin >= 5;
  return {
    skin,
    skinShade: darken(skin, 0.16),
    skinLight: lighten(skin, 0.35),
    blush: mix(skin, '#ff5d84', darkSkin ? 0.32 : 0.42),
    hair,
    hairShade: darken(hair, look.hairColor === 0 ? 0.25 : 0.28),
    hairLight: lighten(hair, look.hairColor === 0 ? 0.18 : 0.3),
    cloth,
    clothShade: darken(cloth, 0.2),
    clothLight: lighten(cloth, 0.3),
    acc,
    accShade: darken(acc, 0.2),
    accLight: lighten(acc, 0.35),
    pants,
    pantsShade: darken(pants, 0.22),
    shoe: '#3a2535',
    eye: '#2a1730',
    mouth: '#a83c55',
    white: '#ffffff',
    print: look.outfitColor === 6 ? '#ff4f8b' : '#ffffff',
  };
}

type Span = [number, number] | null;

/** Draw rows of spans with a per-pixel colour function. */
function paint(pen: Pen, y0: number, rows: Span[][], color: (x: number, y: number) => string | null): void {
  rows.forEach((spans, j) => {
    for (const s of spans) {
      if (!s) continue;
      for (let x = s[0]; x <= s[1]; x++) {
        const c = color(x, y0 + j);
        if (c) pen.px(x, y0 + j, c);
      }
    }
  });
}

// ---------------------------------------------------------------------------
// Hair

function hairTexture(col: Colors, light: Array<[number, number]>, shadeBelow: number) {
  const lightSet = new Set(light.map(([x, y]) => `${x},${y}`));
  return (x: number, y: number) => {
    if (lightSet.has(`${x},${y}`)) return col.hairLight;
    if (y >= shadeBelow) return col.hairShade;
    return col.hair;
  };
}

function drawHairBack(pen: Pen, look: Look, col: Colors, b: number, swing: number): void {
  const y = (n: number) => n + b;
  switch (look.hair) {
    case 'long': {
      paint(pen, y(7), [[[8, 11]], ...Array.from({ length: 17 }, () => [[7, 11] as Span]), [[7, 10]]], (x) =>
        x === 7 ? col.hairShade : col.hair,
      );
      break;
    }
    case 'bob': {
      const rows: Span[][] = [[[9, 22]], ...Array.from({ length: 11 }, () => [[7, 24] as Span]), [[7, 11], [21, 24]], [[8, 10], [22, 23]]];
      paint(pen, y(6), rows, (x, yy) => (x <= 7 || yy >= y(17) ? col.hairShade : col.hair));
      break;
    }
    case 'ponytail': {
      const s = Math.round(swing);
      const rows: Span[][] = [
        [[5, 8]],
        [[4, 8]],
        [[4, 8]],
        [[3, 7]],
        [[3, 7]],
        [[3 + s, 6 + s]],
        [[3 + s, 6 + s]],
        [[3 + s, 6 + s]],
        [[4 + s, 6 + s]],
        [[4 + s, 5 + s]],
      ];
      paint(pen, y(7), rows, (x, yy) => (x <= 4 + (yy > y(11) ? s : 0) ? col.hairShade : col.hair));
      pen.rect(7, y(7), 2, 2, '#ff4f8b'); // hair tie
      break;
    }
    case 'curly': {
      const pts: Array<[number, number]> = [
        [10, 5],
        [14, 3.5],
        [18, 3.5],
        [22, 5.5],
        [8, 9],
        [7.5, 13],
        [8.5, 16.5],
        [23.5, 9.5],
        [23, 13],
      ];
      for (const [cx, cy] of pts) pen.disc(cx, cy + b, 3.3, col.hair);
      for (const [cx, cy] of pts) pen.px(Math.round(cx) - 1, Math.round(cy + b) - 1, col.hairLight);
      pen.px(7, y(15), col.hairShade);
      pen.px(8, y(18), col.hairShade);
      pen.px(24, y(12), col.hairShade);
      break;
    }
    case 'afro': {
      pen.disc(15.5, 9.5 + b, 10.6, col.hair);
      // curl texture
      const dots: Array<[number, number, string]> = [
        [9, 2, col.hairLight],
        [13, 1, col.hairLight],
        [19, 2, col.hairLight],
        [7, 6, col.hairLight],
        [24, 6, col.hairShade],
        [6, 11, col.hairShade],
        [25, 11, col.hairShade],
        [7, 15, col.hairShade],
        [24, 15, col.hairShade],
        [11, 3, col.hairShade],
        [17, 1, col.hairShade],
        [22, 3, col.hairLight],
      ];
      for (const [dx, dy, c] of dots) pen.px(dx, dy + b, c);
      break;
    }
    default:
      break;
  }
}

function drawHairFront(pen: Pen, look: Look, col: Colors, b: number): void {
  const y = (n: number) => n + b;
  const style = look.hair;
  if (style === 'bald') {
    pen.h(13, 15, y(7), col.skinLight);
    return;
  }
  if (style === 'afro') {
    paint(pen, y(5), [[[9, 22]], [[9, 22]], [[9, 22]], [[9, 22]], [[9, 12], [20, 22]]], (x, yy) =>
      yy === y(5) && x > 11 && x < 16 ? col.hairLight : yy >= y(8) ? col.hairShade : col.hair,
    );
    return;
  }
  if (style === 'bob') {
    const rows: Span[][] = [[[12, 19]], [[10, 21]], [[8, 23]], [[8, 23]], [[8, 23]], [[8, 22]], [[8, 10], [21, 23]]];
    paint(pen, y(4), rows, hairTexture(col, [[13, y(5)], [14, y(5)], [15, y(5)], [12, y(6)], [13, y(6)]], y(9)));
    return;
  }
  if (style === 'curly') {
    const rows: Span[][] = [
      [[11, 13], [16, 18], [20, 21]],
      [[10, 22]],
      [[8, 23]],
      [[8, 23]],
      [[8, 23]],
      [[8, 23]],
      [[8, 11], [13, 14], [17, 18], [21, 23]],
      [[8, 10]],
      [[8, 9]],
    ];
    paint(pen, y(3), rows, (x, yy) => {
      if ((x * 3 + yy * 5) % 7 === 0) return col.hairLight;
      if ((x + yy * 2) % 5 === 0 || yy >= y(9)) return col.hairShade;
      return col.hair;
    });
    return;
  }

  // short / long / bun / ponytail / spiky share a base cut
  const rows: Span[][] = [
    [[12, 19]],
    [[10, 21]],
    [[9, 22]],
    [[8, 22]],
    [[8, 22]],
    [[8, 13], [16, 17], [21, 22]],
    [[8, 10]],
    [[8, 10]],
    [[8, 10]],
    [[8, 9]],
  ];
  paint(pen, y(4), rows, hairTexture(col, [[13, y(5)], [14, y(5)], [15, y(5)], [12, y(6)], [13, y(6)]], y(9)));

  if (style === 'long') {
    paint(pen, y(9), Array.from({ length: 10 }, (_, i) => [[22, i > 6 ? 22 : 23] as Span]), (x) =>
      x === 23 ? col.hairShade : col.hair,
    );
  }
  if (style === 'bun' && !look.cap) {
    pen.disc(15.5, 2.2 + b, 3.4, col.hair);
    pen.px(14, y(0), col.hairLight);
    pen.px(13, y(1), col.hairLight);
    pen.px(18, y(3), col.hairShade);
    pen.h(14, 17, y(4), '#ff4f8b'); // scrunchie
  }
  if (style === 'spiky' && !look.cap) {
    const spikes: Span[][] = [
      [[11, 11], [16, 16]],
      [[10, 12], [15, 17], [21, 21]],
      [[10, 13], [14, 18], [20, 22]],
    ];
    paint(pen, y(1), spikes, (_x, yy) => (yy === y(1) ? col.hairLight : col.hair));
  }
}

// ---------------------------------------------------------------------------
// Hijab, cap, glasses, beard

function drawHijabBack(pen: Pen, col: Colors, b: number): void {
  const rows: Span[][] = [[[12, 19]], [[10, 21]], [[9, 22]], ...Array.from({ length: 16 }, () => [[7, 23] as Span])];
  paint(pen, 3 + b, rows, (x) => (x <= 8 ? col.accShade : col.acc));
}

function drawHijabFront(pen: Pen, col: Colors, b: number): void {
  const rows: Span[][] = [
    [[12, 19]], // 3
    [[10, 21]], // 4
    [[9, 22]], // 5
    [[8, 23]], // 6
    [[8, 23]], // 7
    [[8, 23]], // 8
    [[8, 12], [22, 23]], // 9
    [[8, 11], [22, 23]], // 10
    [[8, 11], [22, 23]],
    [[8, 11], [22, 23]],
    [[8, 11], [22, 23]],
    [[8, 11], [22, 23]],
    [[8, 11], [22, 23]],
    [[8, 11], [22, 23]], // 16
    [[8, 12], [21, 23]], // 17
    [[8, 23]], // 18
    [[8, 23]], // 19
    [[8, 23]], // 20
    [[9, 22]], // 21
    [[10, 21]], // 22
  ];
  paint(pen, 3 + b, rows, (x, yy) => {
    const r = yy - b;
    if (x <= 8 || (r >= 19 && (x === 12 || x === 18))) return col.accShade;
    if ((r === 8 && x >= 12 && x <= 21) || (x === 11 && r >= 10 && r <= 16) || (r === 5 && x >= 12 && x <= 15)) return col.accLight;
    return col.acc;
  });
}

function drawCap(pen: Pen, col: Colors, b: number): void {
  const rows: Span[][] = [[[12, 19]], [[10, 21]], [[9, 22]], [[8, 22]], [[8, 26]], [[22, 26]]];
  paint(pen, 3 + b, rows, (x, yy) => {
    const r = yy - b;
    if (r === 8) return darken(col.acc, 0.35);
    if (r === 7) return x >= 22 ? col.accShade : darken(col.acc, 0.1);
    if (r === 4 && x >= 12 && x <= 14) return col.accLight;
    return col.acc;
  });
  pen.px(17, 5 + b, col.white);
}

function drawGlasses(pen: Pen, b: number): void {
  const f = '#2a1a2e';
  const lens = 'rgba(214, 238, 255, 0.85)';
  const y = 11 + b;
  // Two 4x4 frames with a tinted lens next to each eye, a bridge and a temple arm.
  for (const x0 of [13, 18]) {
    pen.h(x0, x0 + 3, y, f);
    pen.h(x0, x0 + 3, y + 3, f);
    pen.v(x0, y, y + 3, f);
    pen.v(x0 + 3, y, y + 3, f);
  }
  pen.v(14, y + 1, y + 2, lens);
  pen.v(20, y + 1, y + 2, lens);
  pen.px(17, y + 1, f);
  pen.h(10, 12, y + 1, f);
}

function drawBeard(pen: Pen, col: Colors, b: number): void {
  const rows: Span[][] = [
    [[9, 10]], // 13
    [[9, 11]], // 14
    [[9, 12]], // 15
    [[10, 16], [19, 22]], // 16
    [[10, 21]], // 17
    [[11, 20]], // 18
    [[13, 19]], // 19
  ];
  paint(pen, 13 + b, rows, (x, yy) => (yy - b >= 18 || x <= 10 ? col.hairShade : col.hair));
}

// ---------------------------------------------------------------------------
// Body

function drawHead(pen: Pen, col: Colors, b: number): void {
  const rows: Span[][] = [
    [[11, 20]],
    [[10, 21]],
    ...Array.from({ length: 9 }, () => [[9, 22] as Span]),
    [[10, 21]],
    [[11, 20]],
  ];
  paint(pen, 6 + b, rows, (x, yy) => {
    const r = yy - b;
    if (x === 9 && r >= 9) return col.skinShade;
    if (r === 17 && x <= 12) return col.skinShade;
    if (r === 18 && x <= 13) return col.skinShade;
    return col.skin;
  });
}

function drawFace(pen: Pen, pose: Pose, col: Colors, b: number): void {
  const y = (n: number) => n + b;
  pen.h(13, 14, y(15), col.blush);
  pen.h(20, 21, y(15), col.blush);
  switch (pose.eyes) {
    case 'open':
      pen.v(15, y(12), y(13), col.eye);
      pen.v(19, y(12), y(13), col.eye);
      break;
    case 'closed':
      pen.h(14, 15, y(13), col.eye);
      pen.h(19, 20, y(13), col.eye);
      break;
    case 'happy':
      for (const x of [15, 19]) {
        pen.px(x - 1, y(13), col.eye);
        pen.px(x, y(12), col.eye);
        pen.px(x + 1, y(13), col.eye);
      }
      break;
    case 'wide':
      for (const x of [14, 19]) {
        pen.rect(x, y(12), 2, 2, col.eye);
        pen.px(x, y(12), col.white);
      }
      break;
  }
  switch (pose.mouth) {
    case 'smile':
      pen.h(17, 18, y(16), col.mouth);
      break;
    case 'open':
      pen.rect(17, y(16), 2, 2, col.mouth);
      pen.px(18, y(17), col.blush);
      break;
    case 'o':
      pen.rect(17, y(16), 2, 2, col.mouth);
      break;
  }
}

const LEGS: Record<Legs, { back: [number, number]; front: [number, number] }> = {
  // [x, lift]
  stand: { back: [12, 0], front: [17, 0] },
  walkA: { back: [11, 0], front: [18, 0] },
  pass1: { back: [14, 1], front: [16, 0] },
  walkB: { back: [18, 0], front: [11, 0] },
  pass2: { back: [16, 0], front: [13, 1] },
  tuck: { back: [12, 2], front: [17, 3] },
};

function drawLegs(pen: Pen, look: Look, pose: Pose, col: Colors): void {
  const top = 27 + pose.b;
  const legs = LEGS[pose.legs];
  const dress = look.outfit === 'dress';
  const draw = ([x, lift]: [number, number], back: boolean) => {
    const legColor = dress ? (back ? col.skinShade : col.skin) : back ? col.pantsShade : col.pants;
    pen.rect(x, top, 3, 30 - lift - top, legColor);
    pen.h(x, x + 2, 30 - lift, col.shoe);
    pen.h(x, x + 3, 31 - lift, col.shoe);
    if (!back) pen.px(x + 2, 30 - lift, '#5a3d52');
  };
  draw(legs.back, true);
  draw(legs.front, false);
}

function drawTorso(pen: Pen, look: Look, col: Colors, b: number): void {
  const y = (n: number) => n + b;
  const { cloth, clothShade, clothLight } = col;
  switch (look.outfit) {
    case 'tee':
      pen.rect(11, y(19), 10, 7, cloth);
      pen.v(11, y(19), y(25), clothShade);
      pen.h(11, 20, y(25), clothShade);
      pen.h(15, 16, y(19), col.skin);
      pen.h(11, 20, y(26), col.pantsShade);
      break;
    case 'hoodie':
      pen.rect(11, y(19), 10, 8, cloth);
      pen.v(11, y(19), y(26), clothShade);
      pen.h(11, 20, y(26), clothShade);
      pen.h(10, 12, y(19), clothShade); // hood
      pen.h(13, 18, y(23), clothShade); // pocket
      pen.h(14, 17, y(24), clothShade);
      pen.v(14, y(20), y(21), col.white);
      pen.v(17, y(20), y(21), col.white);
      break;
    case 'sweater':
      pen.rect(11, y(19), 10, 8, cloth);
      pen.v(11, y(19), y(26), clothShade);
      pen.h(13, 18, y(19), clothShade);
      pen.h(11, 20, y(26), clothShade);
      pen.px(14, y(21), col.print);
      pen.px(16, y(21), col.print);
      pen.h(14, 16, y(22), col.print);
      pen.px(15, y(23), col.print);
      break;
    case 'dress': {
      pen.rect(11, y(19), 10, 3, cloth);
      pen.v(11, y(19), y(21), clothShade);
      pen.h(15, 16, y(19), col.skin);
      pen.h(11, 20, y(22), clothLight);
      const skirt: Span[][] = [[[11, 20]], [[10, 21]], [[9, 22]], [[9, 22]], [[9, 22]], [[9, 22]]];
      paint(pen, y(23), skirt, (x, yy) => (yy === y(28) || x <= 10 ? clothShade : (x + yy) % 6 === 0 ? clothLight : cloth));
      break;
    }
    case 'suit':
      pen.rect(11, y(19), 10, 8, cloth);
      pen.v(11, y(19), y(26), clothShade);
      pen.h(14, 17, y(19), col.white);
      pen.h(14, 17, y(20), col.white);
      pen.h(15, 16, y(21), col.white);
      pen.rect(15, y(20), 2, 3, '#d62839');
      pen.h(15, 16, y(23), '#a81d2d');
      pen.v(13, y(20), y(21), clothShade);
      pen.v(18, y(20), y(21), clothShade);
      pen.px(17, y(24), darken(cloth, 0.4));
      break;
  }
}

function drawArm(pen: Pen, look: Look, pose: Pose, col: Colors, side: 'back' | 'front'): void {
  const b = pose.b;
  const back = side === 'back';
  const sleeve = back ? col.clothShade : col.cloth;
  const skin = back ? col.skinShade : col.skin;
  const longSleeve = look.outfit === 'hoodie' || look.outfit === 'sweater' || look.outfit === 'suit';
  let x = back ? 9 : 21;
  let top = 19 + b;
  let raised = false;
  switch (pose.arms) {
    case 'swingA':
      if (!back) x += 1;
      break;
    case 'swingB':
      if (back) x -= 1;
      break;
    case 'up':
      raised = true;
      x = back ? 7 : 23;
      top = 13 + b;
      break;
    case 'jump':
      if (!back) {
        raised = true;
        x = 23;
        top = 13 + b;
      } else {
        x = 8;
      }
      break;
    case 'flail':
      raised = true;
      x = back ? 7 : 23;
      top = back ? 14 : 15;
      break;
    default:
      break;
  }
  if (raised) {
    // hand at the top, sleeve near the shoulder
    pen.rect(x, top, 2, 2, skin);
    if (longSleeve) pen.rect(x, top + 2, 2, 5, sleeve);
    else {
      pen.rect(x, top + 2, 2, 3, skin);
      pen.rect(x, top + 5, 2, 2, sleeve);
    }
    return;
  }
  if (longSleeve) {
    pen.rect(x, top, 2, 5, sleeve);
    pen.rect(x, top + 5, 2, 1, skin);
  } else {
    pen.rect(x, top, 2, 2, sleeve);
    pen.rect(x, top + 2, 2, 4, skin);
  }
}

function drawFrame(pen: Pen, look: Look, pose: Pose, col: Colors): void {
  const b = pose.b;
  if (look.hijab) drawHijabBack(pen, col, b);
  else drawHairBack(pen, look, col, b, pose.swing);
  drawArm(pen, look, pose, col, 'back');
  drawLegs(pen, look, pose, col);
  drawTorso(pen, look, col, b);
  drawHead(pen, col, b);
  drawFace(pen, pose, col, b);
  if (look.beard) {
    drawBeard(pen, col, b);
    if (pose.mouth === 'smile') pen.h(17, 18, 16 + b, col.mouth);
    else pen.rect(17, 16 + b, 2, 2, col.mouth);
  }
  if (look.hijab) drawHijabFront(pen, col, b);
  else drawHairFront(pen, look, col, b);
  if (look.cap && !look.hijab) drawCap(pen, col, b);
  if (look.glasses) drawGlasses(pen, b);
  drawArm(pen, look, pose, col, 'front');
}

/** A horizontal strip of every animation frame (CHAR_FRAMES order). */
export function drawCharacterSheet(look: Look): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(CHAR_SIZE * CHAR_FRAMES.length, CHAR_SIZE);
  const col = colorsFor(look);
  CHAR_FRAMES.forEach((name, i) => {
    const pen = new Pen(ctx, i * CHAR_SIZE, 0);
    drawFrame(pen, look, POSES[name], col);
    outline(ctx, i * CHAR_SIZE, 0, CHAR_SIZE, CHAR_SIZE, OUTLINE);
  });
  return canvas;
}

/** A single frame scaled up, for the builder and UI cards. */
export function drawPortrait(look: Look, scale = 4, frame: CharFrame = 'idle0', flip = false): HTMLCanvasElement {
  const [src, sctx] = makeCanvas(CHAR_SIZE, CHAR_SIZE);
  drawFrame(new Pen(sctx), look, POSES[frame], colorsFor(look));
  outline(sctx, 0, 0, CHAR_SIZE, CHAR_SIZE, OUTLINE);
  const [out, octx] = makeCanvas(CHAR_SIZE * scale, CHAR_SIZE * scale);
  octx.imageSmoothingEnabled = false;
  if (flip) {
    octx.translate(out.width, 0);
    octx.scale(-1, 1);
  }
  octx.drawImage(src, 0, 0, out.width, out.height);
  return out;
}
