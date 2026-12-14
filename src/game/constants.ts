// World units are "art pixels": one pixel of the 32x32 character sprites.

/** The visible world is always 180 px wide; height follows the screen shape. */
export const VIEW_W = 180;
export const MIN_VIEW_H = 300;
export const MAX_VIEW_H = 440;

/** World y of the base ground line (raised ground and platforms sit above it). */
export const BASE_Y = 400;
/** Ground drawn below the base line: enough to reach the bottom of any screen. */
export const GROUND_DEPTH = 136;

export const GRAVITY = 640;
export const WALK_SPEED = 60;
export const JUMP_VELOCITY = 275;
export const AIR_JUMP_VELOCITY = 235;
/** A tap shortly after walking off a ledge still jumps. */
export const COYOTE_MS = 120;
/** A tap shortly before landing jumps as soon as you land. */
export const JUMP_BUFFER_MS = 160;
/** Hearts within this distance of the player's body centre are collected. */
export const HEART_MAGNET = 21;

export const PLAYER_BODY = { w: 12, h: 24 };

/** How much ground is visible below the base line, as part of the screen height. */
export function groundPad(viewH: number): number {
  return Math.max(60, Math.min(120, Math.round(viewH * 0.26)));
}

export function viewHeightFor(cssW: number, cssH: number): number {
  if (cssW <= 0 || cssH <= 0) return 320;
  return Math.max(MIN_VIEW_H, Math.min(MAX_VIEW_H, Math.round((VIEW_W * cssH) / cssW)));
}
