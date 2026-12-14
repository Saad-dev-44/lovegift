import '../styles/fonts';
import '../styles/base.css';
import '../styles/game.css';
import { startGame } from '../game';
import type { StartAt } from '../game/context';
import { SAMPLE_CONFIG, SAMPLE_CONFIG_AR } from '../shared/sample';

// Milestone 1: every game page plays the hardcoded sample couple.
// (Loading a saved game from the API arrives with the backend in milestone 3.)
const params = new URLSearchParams(location.search);
const config = params.get('lang') === 'ar' ? SAMPLE_CONFIG_AR : SAMPLE_CONFIG;
if (config.lang === 'ar') {
  document.documentElement.lang = 'ar';
}

const START: Record<string, StartAt> = { '1': 'level1', '2': 'level2', '3': 'level3', end: 'ending' };
const stage = document.getElementById('stage')!;

const handle = startGame(stage, config, {
  autoplay: params.has('auto'),
  preview: params.has('preview'),
  startAt: START[params.get('level') ?? ''] ?? 'title',
  renderer: params.get('renderer') === 'canvas' ? 'canvas' : 'auto',
});

// Handy for debugging from the browser console.
(window as unknown as { pixelcrush: unknown }).pixelcrush = handle;
