// A tiny chiptune synthesizer on the Web Audio API: pulse waves (12.5/25/50%
// duty), triangle bass and noise drums, a lookahead sequencer for songs, and
// sound effects. No audio files.

export type Wave = 'pulse50' | 'pulse25' | 'pulse12' | 'triangle' | 'sine' | 'drums';

export interface Track {
  wave: Wave;
  vol: number;
  /** Space separated tokens, one per step: note (C5, F#4, Bb3), '-' hold, '.' rest. Drums: k s h o. '|' is ignored. */
  notes: string;
  attack?: number;
  decay?: number;
  sustain?: number;
  release?: number;
  vibrato?: number;
}

export interface Song {
  bpm: number;
  /** Steps per beat: 2 = eighth notes, 4 = sixteenth notes. */
  div: number;
  loop: boolean;
  transpose?: number;
  tracks: Track[];
}

interface NoteEvent {
  midi: number;
  steps: number;
}

const NOTE_OFFSETS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteToMidi(note: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(note);
  if (!m) throw new Error(`Bad note ${note}`);
  return 12 * (Number(m[3]) + 1) + NOTE_OFFSETS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function tokens(notes: string): string[] {
  return notes.split(/\s+/).filter((t) => t && t !== '|');
}

function parseMelody(notes: string, transpose: number): Array<NoteEvent | null> {
  const toks = tokens(notes);
  const out: Array<NoteEvent | null> = new Array(toks.length).fill(null);
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t === '-' || t === '.') continue;
    let steps = 1;
    while (toks[i + steps] === '-') steps++;
    out[i] = { midi: noteToMidi(t) + transpose, steps };
  }
  return out;
}

const MUTE_KEY = 'pc-muted';

export class Chiptune {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private waves = new Map<string, PeriodicWave>();
  private noise!: AudioBuffer;
  private timer: number | null = null;
  private song: Song | null = null;
  private songName = '';
  private parsed: Array<Array<NoteEvent | string | null>> = [];
  private step = 0;
  private nextTime = 0;
  private stepCount = 0;
  private onSongEnd: (() => void) | null = null;
  muted: boolean;

  constructor() {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(MUTE_KEY);
    } catch {
      /* storage can be blocked */
    }
    this.muted = saved === '1';
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend();
      else void this.ctx.resume();
    });
  }

  get ready(): boolean {
    return !!this.ctx && this.ctx.state === 'running';
  }

  /** Must be called from a user gesture (tap/click/key) to allow sound on phones. */
  unlock(): void {
    try {
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      // iOS 17+: play even when the ringer switch is on silent, like a video would.
      if (nav.audioSession) nav.audioSession.type = 'playback';
    } catch {
      /* ignore */
    }
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.setup(this.ctx);
    }
    const ctx = this.ctx;
    void ctx.resume();
    // A silent blip makes older iOS versions actually start the audio graph.
    const b = ctx.createBuffer(1, 1, 22050);
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(ctx.destination);
    s.start(0);
  }

  private setup(ctx: AudioContext): void {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.85;
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 1;
    this.musicBus.connect(this.master);
    this.sfxBus.connect(this.master);
    this.master.connect(comp);
    comp.connect(ctx.destination);

    for (const [name, duty] of [
      ['pulse50', 0.5],
      ['pulse25', 0.25],
      ['pulse12', 0.125],
    ] as Array<[string, number]>) {
      const n = 32;
      const real = new Float32Array(n);
      const imag = new Float32Array(n);
      for (let k = 1; k < n; k++) real[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
      this.waves.set(name, ctx.createPeriodicWave(real, imag));
    }
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      /* ignore */
    }
    if (this.ctx) this.master.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.03);
  }

  /** Lowers the music while a memory card is open. */
  duck(on: boolean): void {
    if (this.ctx) this.musicBus.gain.setTargetAtTime(on ? 0.35 : 0.85, this.ctx.currentTime, 0.08);
  }

  // -------------------------------------------------------------------------
  // Voices

  private osc(wave: Wave, freq: number, t: number): OscillatorNode {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    if (wave === 'triangle' || wave === 'sine') o.type = wave;
    else o.setPeriodicWave(this.waves.get(wave)!);
    o.frequency.setValueAtTime(freq, t);
    return o;
  }

  private tone(
    bus: AudioNode,
    wave: Wave,
    freq: number,
    t: number,
    dur: number,
    vol: number,
    env: { attack?: number; decay?: number; sustain?: number; release?: number; vibrato?: number; slideTo?: number } = {},
  ): void {
    const ctx = this.ctx!;
    const { attack = 0.004, decay = 0.08, sustain = 0.6, release = 0.05, vibrato = 0, slideTo } = env;
    const o = this.osc(wave, freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    if (vibrato > 0 && dur > 0.25) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 5.5;
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(freq * vibrato, t + 0.25);
      lfo.connect(lg);
      lg.connect(o.frequency);
      lfo.start(t);
      lfo.stop(t + dur + release);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.linearRampToValueAtTime(vol * sustain, t + attack + decay);
    g.gain.setValueAtTime(vol * sustain, t + Math.max(attack + decay, dur));
    g.gain.linearRampToValueAtTime(0.0001, t + Math.max(attack + decay, dur) + release);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + Math.max(attack + decay, dur) + release + 0.02);
  }

  /** A short band-passed noise swell (burner roar, wind). */
  private noiseBurst(bus: AudioNode, t: number, len: number, freq: number, vol: number): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(freq * 1.8, t + len);
    f.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + len * 0.3);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    src.connect(f);
    f.connect(g);
    g.connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + len + 0.02);
  }

  private drum(bus: AudioNode, kind: string, t: number, vol: number): void {
    const ctx = this.ctx!;
    if (kind === 'k') {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol * 1.4, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g);
      g.connect(bus);
      o.start(t);
      o.stop(t + 0.18);
      return;
    }
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    let len = 0.04;
    if (kind === 's') {
      f.type = 'bandpass';
      f.frequency.value = 1900;
      f.Q.value = 0.8;
      len = 0.13;
      g.gain.setValueAtTime(vol * 0.9, t);
      this.tone(bus, 'triangle', 190, t, 0.05, vol * 0.5, { decay: 0.05, sustain: 0, release: 0.02 });
    } else {
      f.type = 'highpass';
      f.frequency.value = 7000;
      len = kind === 'o' ? 0.14 : 0.035;
      g.gain.setValueAtTime(vol * 0.45, t);
    }
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    src.connect(f);
    f.connect(g);
    g.connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + len + 0.02);
  }

  // -------------------------------------------------------------------------
  // Songs

  play(name: string, song: Song, onEnd?: () => void): void {
    if (!this.ctx) return;
    if (this.songName === name && this.timer !== null) return;
    this.stop();
    this.song = song;
    this.songName = name;
    this.onSongEnd = onEnd ?? null;
    const tr = song.transpose ?? 0;
    this.parsed = song.tracks.map((t) => (t.wave === 'drums' ? tokens(t.notes).map((x) => (x === '.' || x === '-' ? null : x)) : parseMelody(t.notes, tr)));
    this.stepCount = Math.max(...this.parsed.map((p) => p.length));
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.06;
    this.timer = window.setInterval(() => this.tick(), 25);
    this.tick();
  }

  get current(): string {
    return this.timer !== null ? this.songName : '';
  }

  stop(): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.songName = '';
  }

  private tick(): void {
    const ctx = this.ctx;
    const song = this.song;
    if (!ctx || !song) return;
    const stepDur = 60 / song.bpm / song.div;
    while (this.nextTime < ctx.currentTime + 0.14) {
      if (this.nextTime < ctx.currentTime - 0.2) {
        // We fell behind (tab was throttled): skip ahead instead of bursting notes.
        this.nextTime = ctx.currentTime + 0.02;
      }
      song.tracks.forEach((track, i) => {
        const ev = this.parsed[i][this.step];
        if (!ev) return;
        if (typeof ev === 'string') this.drum(this.musicBus, ev, this.nextTime, track.vol);
        else
          this.tone(this.musicBus, track.wave, midiToFreq(ev.midi), this.nextTime, ev.steps * stepDur * 0.92, track.vol, {
            attack: track.attack,
            decay: track.decay,
            sustain: track.sustain,
            release: track.release,
            vibrato: track.vibrato,
          });
      });
      this.nextTime += stepDur;
      this.step++;
      if (this.step >= this.stepCount) {
        if (song.loop) this.step = 0;
        else {
          const end = this.onSongEnd;
          const delay = Math.max(0, (this.nextTime - ctx.currentTime) * 1000);
          this.stop();
          if (end) window.setTimeout(end, delay);
          return;
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // Sound effects

  sfx(name: SfxName): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + 0.005;
    const bus = this.sfxBus;
    const n = (note: string) => midiToFreq(noteToMidi(note));
    const seq = (wave: Wave, notes: string[], gap: number, vol: number, len = gap) =>
      notes.forEach((note, i) => this.tone(bus, wave, n(note), t + i * gap, len, vol, { decay: 0.04, sustain: 0.5, release: 0.04 }));
    switch (name) {
      case 'jump':
        this.tone(bus, 'pulse25', 330, t, 0.13, 0.16, { slideTo: 720, decay: 0.05, sustain: 0.5 });
        break;
      case 'jump2':
        this.tone(bus, 'pulse12', 520, t, 0.12, 0.15, { slideTo: 1150, decay: 0.05, sustain: 0.5 });
        break;
      case 'land':
        this.drum(bus, 'h', t, 0.25);
        break;
      case 'heart':
        seq('pulse25', ['E6', 'B6'], 0.06, 0.14, 0.1);
        break;
      case 'memory':
        seq('pulse12', ['C6', 'E6', 'G6', 'C7'], 0.055, 0.13, 0.12);
        seq('triangle', ['C5', 'E5', 'G5', 'C6'], 0.055, 0.2, 0.12);
        break;
      case 'card':
        this.tone(bus, 'triangle', n('A5'), t, 0.06, 0.25, { decay: 0.04, sustain: 0.4 });
        break;
      case 'fall':
        this.tone(bus, 'pulse50', 620, t, 0.38, 0.12, { slideTo: 140, decay: 0.1, sustain: 0.7 });
        break;
      case 'respawn':
        seq('pulse25', ['C5', 'G5', 'C6'], 0.05, 0.11, 0.08);
        break;
      case 'bridge':
        seq('pulse12', ['G5', 'B5', 'D6', 'G6', 'B6'], 0.06, 0.12, 0.1);
        break;
      case 'level':
        seq('pulse25', ['G5', 'C6', 'E6', 'G6'], 0.09, 0.15, 0.14);
        seq('triangle', ['C4', 'E4', 'G4', 'C5'], 0.09, 0.25, 0.14);
        break;
      case 'meet':
        seq('pulse12', ['E6', 'G6', 'C7'], 0.11, 0.13, 0.3);
        seq('triangle', ['C5', 'E5', 'G5'], 0.11, 0.22, 0.3);
        break;
      case 'dodge':
        this.tone(bus, 'pulse25', 950, t, 0.1, 0.12, { slideTo: 260, decay: 0.03, sustain: 0.6 });
        break;
      case 'grow':
        this.tone(bus, 'triangle', 260, t, 0.12, 0.2, { slideTo: 520, decay: 0.03, sustain: 0.7 });
        break;
      case 'firework': {
        this.tone(bus, 'pulse12', 300 + Math.random() * 200, t, 0.25, 0.04, { slideTo: 1400, decay: 0.05, sustain: 0.6 });
        const src = ctx.createBufferSource();
        src.buffer = this.noise;
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.setValueAtTime(3200, t + 0.25);
        f.frequency.exponentialRampToValueAtTime(300, t + 0.9);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.setValueAtTime(0.5, t + 0.25);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
        src.connect(f);
        f.connect(g);
        g.connect(bus);
        src.start(t, Math.random() * 0.3);
        src.stop(t + 1);
        break;
      }
      case 'tap':
        this.tone(bus, 'pulse50', n('C6'), t, 0.04, 0.08, { decay: 0.02, sustain: 0.3 });
        break;
      case 'burner':
        this.noiseBurst(bus, t, 0.22, 900, 0.16);
        this.tone(bus, 'triangle', 110, t, 0.18, 0.12, { slideTo: 170, decay: 0.05, sustain: 0.6 });
        break;
      case 'bounce':
        this.tone(bus, 'triangle', 300, t, 0.14, 0.22, { slideTo: 520, decay: 0.04, sustain: 0.5 });
        break;
      case 'whoosh':
        this.noiseBurst(bus, t, 0.35, 2400, 0.08);
        this.tone(bus, 'pulse12', 420, t, 0.3, 0.06, { slideTo: 880, decay: 0.08, sustain: 0.5 });
        break;
      case 'twinkle':
        seq('pulse12', ['E7', 'B6', 'G#7'], 0.05, 0.08, 0.12);
        break;
      case 'buzz':
        this.tone(bus, 'pulse50', 92, t, 0.09, 0.18, { decay: 0.02, sustain: 0.9 });
        this.tone(bus, 'pulse50', 92, t + 0.14, 0.09, 0.18, { decay: 0.02, sustain: 0.9 });
        break;
      case 'drum':
        this.drum(bus, 's', t, 0.35);
        break;
      case 'thump':
        this.drum(bus, 'k', t, 0.6);
        this.noiseBurst(bus, t, 0.18, 500, 0.2);
        break;
      case 'chime':
        seq('triangle', ['G5', 'B5', 'D6', 'G6', 'B6', 'D7'], 0.07, 0.2, 0.3);
        seq('pulse12', ['G6', 'B6', 'D7', 'G7'], 0.1, 0.06, 0.3);
        break;
    }
  }
}

export type SfxName =
  | 'jump'
  | 'jump2'
  | 'land'
  | 'heart'
  | 'memory'
  | 'card'
  | 'fall'
  | 'respawn'
  | 'bridge'
  | 'level'
  | 'meet'
  | 'dodge'
  | 'grow'
  | 'firework'
  | 'tap'
  | 'burner'
  | 'bounce'
  | 'whoosh'
  | 'twinkle'
  | 'chime'
  | 'buzz'
  | 'drum'
  | 'thump';

let shared: Chiptune | null = null;

/** One audio engine per page, reused when the builder restarts the preview. */
export function sharedAudio(): Chiptune {
  if (!shared) shared = new Chiptune();
  return shared;
}
