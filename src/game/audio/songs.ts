// Original chiptune compositions, written as note data for the sequencer.
// Each token is one step (an eighth note unless `div` says otherwise).

import type { Song, Track, Wave } from './chiptune';

const rep = (s: string, n: number) => Array.from({ length: n }, () => s).join(' | ');

// ---------------------------------------------------------------------------
// "Pocket Full of Hearts": the bouncy level theme (C major, A + B sections)

const mainLeadA =
  'G4 C5 E5 G5 E5 - C5 - | A4 C5 E5 A5 G5 - E5 - | F5 - A5 - G5 F5 E5 D5 | D5 - G5 - - - . . | ' +
  'G4 C5 E5 G5 C6 - B5 A5 | A5 G5 E5 - C5 - E5 - | F5 A5 C6 A5 G5 B5 D6 B5 | C6 - - - G5 - . .';
const mainLeadB =
  'C6 - A5 - F5 - A5 - | B5 - G5 - D5 - G5 - | E5 G5 B5 - G5 - E5 - | A5 - - - E5 - C5 - | ' +
  'F5 A5 C6 - D6 - C6 - | B5 - D6 - G5 - B5 - | C6 - G5 - E5 - G5 - | C6 - - - - - . .';

const arp = {
  C: 'C4 E4 G4 E4 C4 E4 G4 E4',
  Am: 'A3 C4 E4 C4 A3 C4 E4 C4',
  F: 'F3 A3 C4 A3 F3 A3 C4 A3',
  G: 'G3 B3 D4 B3 G3 B3 D4 B3',
  Em: 'E3 G3 B3 G3 E3 G3 B3 G3',
  FG: 'F3 A3 C4 A3 G3 B3 D4 B3',
  Cend: 'C4 E4 G4 E4 C4 - . .',
};
const bass = {
  C: 'C3 - G2 - C3 - G2 -',
  Am: 'A2 - E2 - A2 - E2 -',
  F: 'F2 - C3 - F2 - C3 -',
  G: 'G2 - D3 - G2 - D3 -',
  Em: 'E2 - B2 - E2 - B2 -',
  FG: 'F2 - C3 - G2 - D3 -',
  Cend: 'C3 - G2 - C3 - . .',
};
const beat = 'k h s h k k s h';
const fill = 'k h s h k s s s';

const MAIN: Song = {
  bpm: 128,
  div: 2,
  loop: true,
  tracks: [
    { wave: 'pulse25', vol: 0.15, notes: `${mainLeadA} | ${mainLeadB}`, decay: 0.1, sustain: 0.55, vibrato: 0.006 },
    {
      wave: 'pulse12',
      vol: 0.06,
      notes: [arp.C, arp.Am, arp.F, arp.G, arp.C, arp.Am, arp.FG, arp.Cend, arp.F, arp.G, arp.Em, arp.Am, arp.F, arp.G, arp.C, arp.Cend].join(' | '),
      decay: 0.05,
      sustain: 0.3,
    },
    {
      wave: 'triangle',
      vol: 0.3,
      notes: [bass.C, bass.Am, bass.F, bass.G, bass.C, bass.Am, bass.FG, bass.Cend, bass.F, bass.G, bass.Em, bass.Am, bass.F, bass.G, bass.C, bass.Cend].join(' | '),
      sustain: 0.8,
    },
    { wave: 'drums', vol: 0.32, notes: `${rep(beat, 7)} | ${fill} | ${rep(beat, 7)} | ${fill}` },
  ],
};

// ---------------------------------------------------------------------------
// "Ask Me Softly": the slow, tender question theme (F major)

const TENDER: Song = {
  bpm: 84,
  div: 2,
  loop: true,
  tracks: [
    {
      wave: 'pulse25',
      vol: 0.12,
      notes:
        'A4 - C5 - F5 - - - | E5 - C5 - A4 - - - | D5 - F5 - Bb5 - A5 G5 | G5 - - - - - . . | ' +
        'A5 - G5 - F5 - C5 - | E5 - - - C5 - E5 - | D5 - F5 - E5 - G5 - | F5 - - - - - . .',
      attack: 0.02,
      decay: 0.2,
      sustain: 0.5,
      release: 0.2,
      vibrato: 0.01,
    },
    {
      wave: 'pulse12',
      vol: 0.05,
      notes: [
        'F3 A3 C4 A3 F3 A3 C4 A3',
        'A3 C4 E4 C4 A3 C4 E4 C4',
        'Bb2 D3 F3 D3 Bb2 D3 F3 D3',
        'C3 E3 G3 E3 C3 E3 G3 E3',
        'F3 A3 C4 A3 F3 A3 C4 A3',
        'A3 C4 E4 C4 A3 C4 E4 C4',
        'Bb2 D3 F3 D3 C3 E3 G3 E3',
        'F3 A3 C4 A3 F3 - . .',
      ].join(' | '),
      decay: 0.08,
      sustain: 0.3,
      release: 0.1,
    },
    {
      wave: 'triangle',
      vol: 0.26,
      notes: 'F2 - - - C3 - - - | A2 - - - E2 - - - | Bb2 - - - F2 - - - | C3 - - - G2 - - - | F2 - - - C3 - - - | A2 - - - E2 - - - | Bb2 - - - C3 - - - | F2 - - - - - . .',
      sustain: 0.8,
      release: 0.15,
    },
    { wave: 'drums', vol: 0.14, notes: rep('h . . . h . h .', 8) },
  ],
};

// ---------------------------------------------------------------------------
// The YES fanfare (sixteenth notes, plays once)

const WIN: Song = {
  bpm: 150,
  div: 4,
  loop: false,
  tracks: [
    { wave: 'pulse25', vol: 0.16, notes: 'G5 C6 E6 G6 - - E6 G6 C7 - - - - - - . | E6 - D6 - C6 - D6 - E6 - G6 - C7 - - .' },
    { wave: 'pulse12', vol: 0.09, notes: 'E5 G5 C6 E6 - - C6 E6 G6 - - - - - - . | C6 - B5 - A5 - B5 - C6 - E6 - G6 - - .' },
    { wave: 'triangle', vol: 0.3, notes: 'C3 - - - G3 - - - C4 - - - - - - . | A2 - - - F2 - - - G2 - - - C3 - - .' },
    { wave: 'drums', vol: 0.32, notes: 'k . . . s . . . k . s . k s s s | k . h . s . h . k . h . s s s s' },
  ],
};

function variant(song: Song, opts: { bpm?: number; transpose?: number; lead?: Wave; drums?: number }): Song {
  const tracks: Track[] = song.tracks.map((t, i) => ({
    ...t,
    wave: i === 0 && opts.lead ? opts.lead : t.wave,
    vol: t.wave === 'drums' && opts.drums !== undefined ? opts.drums : t.vol,
  }));
  return { ...song, bpm: opts.bpm ?? song.bpm, transpose: opts.transpose ?? song.transpose, tracks };
}

export const SONGS = {
  level1: MAIN,
  level2: variant(MAIN, { transpose: 2, bpm: 132 }),
  level3: variant(MAIN, { transpose: -3, bpm: 118, lead: 'pulse12', drums: 0.22 }),
  test: variant(MAIN, { transpose: -2, bpm: 112, lead: 'pulse12', drums: 0.32 }),
  question: TENDER,
  win: WIN,
  celebrate: variant(MAIN, { bpm: 142, transpose: 5 }),
};

export type SongName = keyof typeof SONGS;
