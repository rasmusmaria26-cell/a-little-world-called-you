import Phaser from 'phaser';
import { audioManager } from '../../audio/AudioManager.ts';
import { ASSET_MANIFEST } from '../assets/assetManifest.ts';
import {
  GIRLFRIEND_ANIMATIONS,
  PLAYER_ANIMATIONS,
  SPRITESHEET_FRAMES,
  SPRITE_KEYS,
} from '../assets/assetConfig.ts';
import { ensureAllFallbackTextures } from '../assets/proceduralFallbacks.ts';
import type { FacingDirection } from '../../shared/types.ts';

export function preloadAudioBuffers(): void {
  if (!audioManager.getStatus().unlocked) {
    return;
  }
  for (const entry of ASSET_MANIFEST) {
    if (entry.kind === 'audio' && !entry.isPlaceholder) {
      void audioManager.loadAudioBuffer(entry.key, entry.path);
    }
  }
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public preload(): void {
    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      console.warn(`[BootScene] Asset failed to load (${file.key}), using procedural fallback.`);
    });

    for (const entry of ASSET_MANIFEST) {
      if (entry.isPlaceholder) continue;

      if (entry.kind === 'image') {
        this.load.image(entry.key, entry.path);
      } else if (entry.kind === 'spritesheet') {
        const frameCfg = this.getSpritesheetConfig(entry.key);
        this.load.spritesheet(entry.key, entry.path, frameCfg);
      }
    }
  }

  public create(): void {
    ensureAllFallbackTextures(this);
    this.applyNearestFiltering();
    this.registerAnimations();

    if (audioManager.getStatus().unlocked) {
      preloadAudioBuffers();
    }

    this.scene.start('WorldScene');
  }

  private getSpritesheetConfig(key: string): Phaser.Types.Loader.FileTypes.ImageFrameConfig {
    switch (key) {
      case SPRITE_KEYS.player:
        return {
          frameWidth: SPRITESHEET_FRAMES.player.frameWidth,
          frameHeight: SPRITESHEET_FRAMES.player.frameHeight,
        };
      case SPRITE_KEYS.girlfriend:
        return {
          frameWidth: SPRITESHEET_FRAMES.girlfriend.frameWidth,
          frameHeight: SPRITESHEET_FRAMES.girlfriend.frameHeight,
        };
      case SPRITE_KEYS.letter:
        return {
          frameWidth: SPRITESHEET_FRAMES.letter.frameWidth,
          frameHeight: SPRITESHEET_FRAMES.letter.frameHeight,
        };
      case SPRITE_KEYS.gift:
        return {
          frameWidth: SPRITESHEET_FRAMES.gift.frameWidth,
          frameHeight: SPRITESHEET_FRAMES.gift.frameHeight,
        };
      case SPRITE_KEYS.particles:
        return {
          frameWidth: SPRITESHEET_FRAMES.particles.frameWidth,
          frameHeight: SPRITESHEET_FRAMES.particles.frameHeight,
        };
      case SPRITE_KEYS.bird:
        return {
          frameWidth: SPRITESHEET_FRAMES.bird.frameWidth,
          frameHeight: SPRITESHEET_FRAMES.bird.frameHeight,
        };
      case SPRITE_KEYS.fish:
        return {
          frameWidth: SPRITESHEET_FRAMES.fish.frameWidth,
          frameHeight: SPRITESHEET_FRAMES.fish.frameHeight,
        };
      default:
        return { frameWidth: 16, frameHeight: 16 };
    }
  }

  private applyNearestFiltering(): void {
    for (const entry of ASSET_MANIFEST) {
      if (entry.kind === 'audio') continue;
      if (this.textures.exists(entry.key)) {
        this.textures.get(entry.key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
    }
  }

  private registerAnimations(): void {
    const directions: FacingDirection[] = ['down', 'left', 'right', 'up'];
    const registerSet = (
      textureKey: string,
      animSet: typeof PLAYER_ANIMATIONS
    ) => {
      for (const dir of directions) {
        const cfg = animSet[dir];

        if (!this.anims.exists(cfg.idle.key)) {
          this.anims.create({
            key: cfg.idle.key,
            frames: this.anims.generateFrameNumbers(textureKey, {
              frames: [...cfg.idle.frames],
            }),
            frameRate: cfg.idle.frameRate,
            repeat: cfg.idle.repeat,
          });
        }

        if (!this.anims.exists(cfg.walk.key)) {
          this.anims.create({
            key: cfg.walk.key,
            frames: this.anims.generateFrameNumbers(textureKey, {
              frames: [...cfg.walk.frames],
            }),
            frameRate: cfg.walk.frameRate,
            repeat: cfg.walk.repeat,
          });
        }
      }
    };

    registerSet(SPRITE_KEYS.player, PLAYER_ANIMATIONS);
    registerSet(SPRITE_KEYS.girlfriend, GIRLFRIEND_ANIMATIONS);
  }
}
