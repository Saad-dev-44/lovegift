// The three levels as plain data. x is in world pixels from the level start;
// heights (h) are measured upwards from the base ground line.

export interface LevelDef {
  length: number;
  /** Solid ground: anything not covered is a gap you can fall into. */
  ground: Array<{ x: number; w: number; h: number }>;
  /** One-way platforms you can jump up through and land on. */
  platforms: Array<{ x: number; w: number; h: number }>;
  /** Exactly 5 hearts, in walking order. h is the heart's centre height. */
  hearts: Array<{ x: number; h: number }>;
  /** x where the level ends (gate for levels 1-2, partner for level 3). */
  goal: number;
}

export const LEVELS: LevelDef[] = [
  {
    // Level 1: gentle introduction. Two small gaps, one step, one platform.
    length: 2000,
    ground: [
      { x: 0, w: 480, h: 0 },
      { x: 512, w: 288, h: 0 },
      { x: 800, w: 176, h: 16 },
      { x: 976, w: 240, h: 0 },
      { x: 1248, w: 256, h: 0 },
      { x: 1536, w: 464, h: 0 },
    ],
    platforms: [{ x: 1072, w: 48, h: 40 }],
    hearts: [
      { x: 300, h: 14 },
      { x: 497, h: 56 },
      { x: 890, h: 30 },
      { x: 1096, h: 54 },
      { x: 1521, h: 56 },
    ],
    goal: 1880,
  },
  {
    // Level 2: stairs, a wider gap and two stacked platforms.
    length: 2240,
    ground: [
      { x: 0, w: 400, h: 0 },
      { x: 432, w: 224, h: 0 },
      { x: 656, w: 128, h: 16 },
      { x: 784, w: 128, h: 32 },
      { x: 912, w: 192, h: 0 },
      { x: 1144, w: 336, h: 0 },
      { x: 1512, w: 208, h: 16 },
      { x: 1720, w: 520, h: 0 },
    ],
    platforms: [
      { x: 1240, w: 48, h: 36 },
      { x: 1320, w: 48, h: 56 },
    ],
    hearts: [
      { x: 250, h: 14 },
      { x: 417, h: 56 },
      { x: 850, h: 46 },
      { x: 1344, h: 70 },
      { x: 1497, h: 64 },
    ],
    goal: 2120,
  },
  {
    // Level 3: night walk to your person. Ends on a long flat stretch.
    length: 2320,
    ground: [
      { x: 0, w: 448, h: 0 },
      { x: 480, w: 224, h: 0 },
      { x: 704, w: 160, h: 24 },
      { x: 864, w: 256, h: 0 },
      { x: 1160, w: 224, h: 0 },
      { x: 1384, w: 144, h: 16 },
      { x: 1560, w: 760, h: 0 },
    ],
    platforms: [{ x: 960, w: 64, h: 44 }],
    hearts: [
      { x: 465, h: 56 },
      { x: 786, h: 38 },
      { x: 992, h: 58 },
      { x: 1141, h: 56 },
      { x: 1545, h: 72 },
    ],
    goal: 2200,
  },
];
