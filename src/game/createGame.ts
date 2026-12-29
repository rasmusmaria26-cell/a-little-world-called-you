import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../shared/areas.ts';
import { BootScene } from './scenes/BootScene.ts';
import { WorldScene } from './scenes/WorldScene.ts';

function pickScaleMode(): Phaser.Scale.ScaleModeType {
  return Phaser.Scale.NONE;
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
      mode: Phaser.Scale.NONE,
      autoCenter: Phaser.Scale.NO_CENTER,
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
    void pickScaleMode;
  };

  window.addEventListener('resize', handleResize);
  game.events.once(Phaser.Core.Events.DESTROY, () => {
    window.removeEventListener('resize', handleResize);
  });

  return game;
}
