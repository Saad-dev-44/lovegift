// Curated palettes for the character creator. Characters store indices into
// these lists, which keeps saved games tiny and every combination good-looking.

export const SKIN_TONES = [
  '#ffe3cf',
  '#f8cfae',
  '#ecb68c',
  '#d69d6e',
  '#bd7f52',
  '#9c6240',
  '#7c472c',
  '#5b331f',
] as const;

export const HAIR_COLORS = [
  '#2a1f26', // black
  '#4b2e23', // dark brown
  '#7b4a2b', // brown
  '#a24a2a', // auburn
  '#e8bc5e', // blonde
  '#de7a35', // ginger
  '#d9d4cf', // silver
  '#f48fb8', // pink
  '#6f8ff2', // blue
  '#9a6ae0', // purple
] as const;

/** Used for outfits and for accessories (hijab, cap). */
export const CLOTH_COLORS = [
  '#ef476f', // red
  '#ff8fab', // pink
  '#ffd166', // yellow
  '#06d6a0', // mint
  '#118ab2', // blue
  '#7b5cd6', // purple
  '#f4f1ee', // white
  '#2f2b3a', // black
  '#f4a261', // orange
  '#8ac926', // green
] as const;

export const HAIR_STYLES = ['short', 'long', 'bob', 'bun', 'ponytail', 'curly', 'spiky', 'afro', 'bald'] as const;
export const OUTFIT_STYLES = ['tee', 'hoodie', 'sweater', 'dress', 'suit'] as const;

export type HairStyle = (typeof HAIR_STYLES)[number];
export type OutfitStyle = (typeof OUTFIT_STYLES)[number];
