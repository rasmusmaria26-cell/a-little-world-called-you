import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../shared/areas.ts';
import { BootScene } from './scenes/BootScene.ts';
import { WorldScene } from './scenes/WorldScene.ts';

function pickScaleMode(): Phaser.Scale.ScaleModeType {
  if (typeof window === 'undefined') return Phaser.Scale.ENVELOP;
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  // Fill edge-to-edge on landscape/wide phones (zero blue letterbox bars!),
  // fall back to FIT only on very tall portrait screens so nothing over-zooms.
  return aspect >= 1.2 ? Phaser.Scale.ENVELOP : Phaser.Scale.FIT;
}

export function createGame(parent: HTMLElement): Phaser.Game {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#26334D',
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    antialiasGL: false,
    scale: {
      mode: pickScaleMode(),
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [BootScene, WorldScene],
  });

  const handleResize = () => {
    const nextMode = pickScaleMode();
    if (game.scale.scaleMode !== nextMode) {
      game.scale.setGameSize(GAME_WIDTH, GAME_HEIGHT);
      (game.scale as { scaleMode: Phaser.Scale.ScaleModeType }).scaleMode = nextMode;
      game.scale.refresh();
    }
  };

  window.addEventListener('resize', handleResize);
  game.events.once(Phaser.Core.Events.DESTROY, () => {
    window.removeEventListener('resize', handleResize);
  });

  return game;
}
