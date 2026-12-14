// The character creator: swatches and picture tiles for one Look. Every tile is
// a real portrait drawn by the game's own pixel-art code, so what you pick is
// exactly what you'll see in the game.

import { drawPortrait } from '../game/art/characters';
import type { Lang, Look } from '../shared/config';
import { CLOTH_COLORS, HAIR_COLORS, HAIR_STYLES, OUTFIT_STYLES, SKIN_TONES, type HairStyle, type OutfitStyle } from '../shared/palette';
import { h } from '../site/dom';
import { s } from '../site/strings';

const HAIR_NAMES: Record<HairStyle, [string, string]> = {
  short: ['Short', 'قصير'],
  long: ['Long', 'طويل'],
  bob: ['Bob', 'بوب'],
  bun: ['Bun', 'كعكة'],
  ponytail: ['Ponytail', 'ذيل حصان'],
  curly: ['Curly', 'مجعّد'],
  spiky: ['Spiky', 'مدبّب'],
  afro: ['Afro', 'أفرو'],
  bald: ['Bald', 'أصلع'],
};

const OUTFIT_NAMES: Record<OutfitStyle, [string, string]> = {
  tee: ['T-shirt', 'تيشيرت'],
  hoodie: ['Hoodie', 'هودي'],
  sweater: ['Sweater', 'كنزة'],
  dress: ['Dress', 'فستان'],
  suit: ['Suit', 'بدلة'],
};

const EXTRAS = ['glasses', 'hijab', 'beard', 'cap'] as const;

export interface CharacterEditor {
  el: HTMLElement;
  refresh(): void;
}

export function randomLook(base: Look): Look {
  const r = (n: number) => Math.floor(Math.random() * n);
  return {
    ...base,
    skin: r(SKIN_TONES.length),
    hair: HAIR_STYLES[r(HAIR_STYLES.length - 1)], // never surprise someone with "bald"
    hairColor: r(HAIR_COLORS.length),
    outfit: OUTFIT_STYLES[r(OUTFIT_STYLES.length)],
    outfitColor: r(CLOTH_COLORS.length),
    accColor: r(CLOTH_COLORS.length),
    glasses: Math.random() < 0.25,
    cap: !base.hijab && Math.random() < 0.15,
  };
}

/** A pixel portrait as an <img>, so it scales crisply with CSS. */
function portraitImg(look: Look, alt = ''): HTMLImageElement {
  const img = h('img', { class: 'px-img', alt, draggable: 'false' });
  img.src = drawPortrait(look, 1).toDataURL();
  return img;
}

export function characterEditor(lang: Lang, getLook: () => Look, setLook: (look: Look) => void): CharacterEditor {
  const name = (pair: [string, string]) => (lang === 'ar' ? pair[1] : pair[0]);
  const update = (patch: Partial<Look>) => setLook({ ...getLook(), ...patch });

  const swatches = (label: string, colors: readonly string[], key: 'skin' | 'hairColor' | 'outfitColor' | 'accColor') => {
    const row = h('div', { class: 'swatches', role: 'radiogroup', 'aria-label': label });
    colors.forEach((c, i) => {
      const b = h('button', { type: 'button', class: 'swatch', role: 'radio', 'aria-label': `${label} ${i + 1}`, style: `--sw:${c}` });
      b.addEventListener('click', () => update({ [key]: i }));
      row.append(b);
    });
    return row;
  };

  const tiles = <T extends string>(label: string, options: readonly T[], key: 'hair' | 'outfit', names: Record<T, [string, string]>) => {
    const row = h('div', { class: 'tiles', role: 'radiogroup', 'aria-label': label });
    for (const o of options) {
      const b = h('button', { type: 'button', class: 'tile', role: 'radio', 'aria-label': name(names[o]), title: name(names[o]), 'data-v': o });
      b.addEventListener('click', () => update({ [key]: o } as Partial<Look>));
      row.append(b);
    }
    return row;
  };

  const group = (label: string, ...children: Node[]) => h('div', { class: 'field-group' }, h('p', { class: 'group-label' }, label), ...children);

  const skin = swatches(s(lang, 'skin'), SKIN_TONES, 'skin');
  const hair = tiles(s(lang, 'hair'), HAIR_STYLES, 'hair', HAIR_NAMES);
  const hairColor = swatches(s(lang, 'hairColor'), HAIR_COLORS, 'hairColor');
  const outfit = tiles(s(lang, 'outfit'), OUTFIT_STYLES, 'outfit', OUTFIT_NAMES);
  const outfitColor = swatches(s(lang, 'outfitColor'), CLOTH_COLORS, 'outfitColor');
  const accColor = swatches(s(lang, 'accColor'), CLOTH_COLORS, 'accColor');
  const accGroup = group(s(lang, 'accColor'), accColor);

  const extras = h('div', { class: 'extras' });
  for (const x of EXTRAS) {
    const b = h('button', { type: 'button', class: 'extra', 'aria-pressed': 'false', 'data-x': x }, h('span', { class: 'extra-pic' }), h('span', null, s(lang, x)));
    b.addEventListener('click', () => {
      const look = getLook();
      const on = !look[x];
      const patch: Partial<Look> = { [x]: on };
      if (x === 'hijab' && on) patch.cap = false;
      if (x === 'cap' && on) patch.hijab = false;
      update(patch);
    });
    extras.append(b);
  }

  const el = h(
    'div',
    { class: 'char-editor' },
    group(s(lang, 'skin'), skin),
    group(s(lang, 'hair'), hair, hairColor),
    group(s(lang, 'outfit'), outfit, outfitColor),
    group(s(lang, 'extras'), extras),
    accGroup,
  );

  const mark = (row: HTMLElement, selected: number | string) => {
    Array.from(row.children).forEach((b, i) => {
      const on = (b as HTMLElement).dataset.v !== undefined ? (b as HTMLElement).dataset.v === selected : i === selected;
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      (b as HTMLElement).tabIndex = on ? 0 : -1;
    });
  };

  // Arrow keys move between options of a radio group.
  el.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    const row = t.parentElement;
    if (!row || row.getAttribute('role') !== 'radiogroup') return;
    const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let d = keys[e.key];
    if (!d) return;
    if (lang === 'ar' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) d = -d;
    e.preventDefault();
    const items = Array.from(row.children) as HTMLElement[];
    const next = items[(items.indexOf(t) + d + items.length) % items.length];
    next.click();
    next.focus();
  });

  const refresh = () => {
    const look = getLook();
    mark(skin, look.skin);
    mark(hairColor, look.hairColor);
    mark(outfitColor, look.outfitColor);
    mark(accColor, look.accColor);
    mark(hair, look.hair);
    mark(outfit, look.outfit);
    // Redraw the picture tiles with the current colours.
    for (const b of Array.from(hair.children) as HTMLElement[]) {
      b.replaceChildren(portraitImg({ ...look, hair: b.dataset.v as HairStyle, hijab: false, cap: false }));
    }
    for (const b of Array.from(outfit.children) as HTMLElement[]) {
      b.replaceChildren(portraitImg({ ...look, outfit: b.dataset.v as OutfitStyle }));
    }
    for (const b of Array.from(extras.children) as HTMLElement[]) {
      const x = b.dataset.x as (typeof EXTRAS)[number];
      b.setAttribute('aria-pressed', look[x] ? 'true' : 'false');
      const pic = b.querySelector('.extra-pic')!;
      pic.replaceChildren(portraitImg({ ...look, glasses: x === 'glasses', hijab: x === 'hijab', beard: x === 'beard', cap: x === 'cap' }));
    }
    hair.classList.toggle('dimmed', look.hijab);
    accGroup.hidden = !look.hijab && !look.cap;
  };
  refresh();
  return { el, refresh };
}
