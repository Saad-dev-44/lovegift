import Phaser from 'phaser';

/** Calls `fn(viewHeight)` whenever the game is resized, until the scene shuts down. */
export function onResize(scene: Phaser.Scene, fn: (h: number) => void): void {
  const handler = (gameSize: Phaser.Structs.Size) => fn(gameSize.height);
  scene.scale.on(Phaser.Scale.Events.RESIZE, handler);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.scale.off(Phaser.Scale.Events.RESIZE, handler));
}

export function delay(scene: Phaser.Scene, ms: number): Promise<void> {
  return new Promise((resolve) => scene.time.delayedCall(ms, () => resolve()));
}

export function hexColor(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

/** Runs `fn` every frame until the scene shuts down (scene events outlive restarts). */
export function everyFrame(scene: Phaser.Scene, fn: (time: number, delta: number) => void): void {
  scene.events.on(Phaser.Scenes.Events.UPDATE, fn);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, fn));
}
