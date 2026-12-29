import type Phaser from 'phaser';
import { ASSET_PALETTES, SPRITE_KEYS, TILESET_KEYS } from './assetConfig.ts';

function fillRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function createCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, width, height);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  tex.refresh();
}

function createSpritesheetFallback(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  frameWidth: number,
  frameHeight: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): void {
  if (scene.textures.exists(key)) return;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  scene.textures.addSpriteSheet(key, canvas as unknown as HTMLImageElement, {
    frameWidth,
    frameHeight,
  });
}

function drawButterflyFallback(scene: Phaser.Scene): void {
  createCanvasTexture(scene, SPRITE_KEYS.butterfly, 8, 8, (ctx) => {
    // Soft romantic butterfly using exact palette colors
    fillRect(ctx, 1, 1, 2, 3, ASSET_PALETTES.romantic.primary);
    fillRect(ctx, 5, 1, 2, 3, ASSET_PALETTES.romantic.primary);
    fillRect(ctx, 1, 4, 2, 2, ASSET_PALETTES.romantic.accent);
    fillRect(ctx, 5, 4, 2, 2, ASSET_PALETTES.romantic.accent);
    fillRect(ctx, 3, 2, 2, 5, ASSET_PALETTES.meadow.accent);
  });
}

function drawPlayerFallback(scene: Phaser.Scene): void {
  createSpritesheetFallback(scene, SPRITE_KEYS.player, 48, 128, 16, 32, (ctx) => {
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const ox = col * 16;
        const oy = row * 32;
        const bob = col === 0 ? 0 : -1;
        fillRect(ctx, ox + 3, oy + 3 + bob, 10, 9, '#6E4632');
        if (row !== 3) {
          fillRect(ctx, ox + 4, oy + 8 + bob, 8, 5, '#FAD9BE');
          fillRect(ctx, ox + 5, oy + 10 + bob, 2, 2, '#232635');
          fillRect(ctx, ox + 9, oy + 10 + bob, 2, 2, '#232635');
        }
        fillRect(ctx, ox + 4, oy + 16 + bob, 8, 7, '#486E91');
        if (row === 0) fillRect(ctx, ox + 6, oy + 16 + bob, 4, 6, '#F7EFE2');
        fillRect(ctx, ox + 5, oy + 23, 3, 5, '#464C63');
        fillRect(ctx, ox + 8, oy + 23, 3, 5, '#464C63');
        fillRect(ctx, ox + 4, oy + 28 + (col === 1 ? -1 : 0), 3, 3, '#5C3D2D');
        fillRect(ctx, ox + 9, oy + 28 + (col === 2 ? -1 : 0), 3, 3, '#5C3D2D');
      }
    }
  });
}

function drawGirlfriendFallback(scene: Phaser.Scene): void {
  createSpritesheetFallback(scene, SPRITE_KEYS.girlfriend, 48, 128, 16, 32, (ctx) => {
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const ox = col * 16;
        const oy = row * 32;
        const bob = col === 0 ? 0 : -1;
        fillRect(ctx, ox + 2, oy + 3 + bob, 12, 15, '#7D443C');
        fillRect(ctx, ox + 10, oy + 4 + bob, 2, 1, '#FFF0F4');
        if (row !== 3) {
          fillRect(ctx, ox + 4, oy + 8 + bob, 8, 5, '#FDE4D0');
          fillRect(ctx, ox + 5, oy + 10 + bob, 2, 2, '#281D33');
          fillRect(ctx, ox + 9, oy + 10 + bob, 2, 2, '#281D33');
        }
        fillRect(ctx, ox + 4, oy + 16 + bob, 8, 6, '#B8A9D6');
        fillRect(ctx, ox + 4, oy + 22 + bob, 8, 5, '#E8AFC0');
        fillRect(ctx, ox + 4, oy + 29 + (col === 1 ? -1 : 0), 3, 2, '#69414E');
        fillRect(ctx, ox + 9, oy + 29 + (col === 2 ? -1 : 0), 3, 2, '#69414E');
      }
    }
  });
}

function drawLetterFallback(scene: Phaser.Scene): void {
  createSpritesheetFallback(scene, SPRITE_KEYS.letter, 32, 16, 16, 16, (ctx) => {
    // Frame 0: sealed letter
    fillRect(ctx, 3, 4, 10, 8, ASSET_PALETTES.warm.accent);
    fillRect(ctx, 4, 5, 8, 6, ASSET_PALETTES.warm.secondary);
    fillRect(ctx, 7, 7, 2, 2, ASSET_PALETTES.romantic.primary);
    // Frame 1: read parchment
    fillRect(ctx, 19, 4, 10, 8, ASSET_PALETTES.warm.accent);
    fillRect(ctx, 20, 5, 8, 6, ASSET_PALETTES.warm.primary);
  });
}

function drawGiftFallback(scene: Phaser.Scene): void {
  createSpritesheetFallback(scene, SPRITE_KEYS.gift, 32, 16, 16, 16, (ctx) => {
    // Frame 0: closed gift
    fillRect(ctx, 2, 4, 12, 10, ASSET_PALETTES.warm.accent);
    fillRect(ctx, 3, 5, 10, 8, ASSET_PALETTES.romantic.primary);
    fillRect(ctx, 7, 5, 2, 8, ASSET_PALETTES.warm.secondary);
    fillRect(ctx, 3, 8, 10, 2, ASSET_PALETTES.warm.secondary);
    // Frame 1: opened gift
    fillRect(ctx, 18, 6, 12, 8, ASSET_PALETTES.warm.accent);
    fillRect(ctx, 19, 7, 10, 6, ASSET_PALETTES.romantic.accent);
    fillRect(ctx, 20, 3, 8, 3, ASSET_PALETTES.romantic.primary);
  });
}

function drawCherryTreeFallback(scene: Phaser.Scene): void {
  createCanvasTexture(scene, SPRITE_KEYS.cherryTree, 48, 48, (ctx) => {
    fillRect(ctx, 20, 30, 8, 16, ASSET_PALETTES.warm.accent);
    fillRect(ctx, 22, 30, 4, 15, ASSET_PALETTES.warm.primary);
    fillRect(ctx, 6, 8, 36, 24, ASSET_PALETTES.romantic.secondary);
    fillRect(ctx, 8, 6, 32, 22, ASSET_PALETTES.romantic.primary);
    fillRect(ctx, 12, 10, 24, 14, ASSET_PALETTES.romantic.accent);
  });
}

function drawParticlesFallback(scene: Phaser.Scene): void {
  createSpritesheetFallback(scene, SPRITE_KEYS.particles, 64, 16, 16, 16, (ctx) => {
    // 0: heart
    fillRect(ctx, 4, 5, 3, 3, ASSET_PALETTES.romantic.primary);
    fillRect(ctx, 9, 5, 3, 3, ASSET_PALETTES.romantic.primary);
    fillRect(ctx, 5, 7, 6, 4, ASSET_PALETTES.romantic.primary);
    fillRect(ctx, 7, 11, 2, 2, ASSET_PALETTES.romantic.primary);
    // 1: petal
    fillRect(ctx, 22, 6, 4, 4, ASSET_PALETTES.romantic.accent);
    // 2: sparkle
    fillRect(ctx, 39, 5, 2, 6, ASSET_PALETTES.night.secondary);
    fillRect(ctx, 37, 7, 6, 2, ASSET_PALETTES.night.secondary);
    // 3: alert !
    fillRect(ctx, 55, 3, 2, 6, ASSET_PALETTES.romantic.primary);
    fillRect(ctx, 55, 11, 2, 2, ASSET_PALETTES.romantic.primary);
  });
}

function drawTilesetFallback(
  scene: Phaser.Scene,
  key: string,
  primary: string,
  secondary: string,
  accent: string
): void {
  createCanvasTexture(scene, key, 128, 48, (ctx) => {
    for (let i = 0; i < 24; i += 1) {
      const tx = (i % 8) * 16;
      const ty = Math.floor(i / 8) * 16;
      const bg = i % 2 === 0 ? primary : secondary;
      fillRect(ctx, tx, ty, 16, 16, bg);
      if (i >= 2) {
        fillRect(ctx, tx + 2, ty + 2, 12, 12, i % 3 === 0 ? accent : secondary);
        fillRect(ctx, tx + 4, ty + 4, 8, 8, primary);
      }
    }
  });
}

export function ensureFallbackTexture(scene: Phaser.Scene, key: string): void {
  if (scene.textures.exists(key)) return;

  switch (key) {
    case SPRITE_KEYS.butterfly:
      drawButterflyFallback(scene);
      break;
    case SPRITE_KEYS.player:
      drawPlayerFallback(scene);
      break;
    case SPRITE_KEYS.girlfriend:
      drawGirlfriendFallback(scene);
      break;
    case SPRITE_KEYS.letter:
      drawLetterFallback(scene);
      break;
    case SPRITE_KEYS.gift:
      drawGiftFallback(scene);
      break;
    case SPRITE_KEYS.cherryTree:
      drawCherryTreeFallback(scene);
      break;
    case SPRITE_KEYS.particles:
      drawParticlesFallback(scene);
      break;
    case TILESET_KEYS.bedroom:
      drawTilesetFallback(
        scene,
        key,
        ASSET_PALETTES.warm.primary,
        ASSET_PALETTES.warm.secondary,
        ASSET_PALETTES.warm.accent
      );
      break;
    case TILESET_KEYS.meadow:
      drawTilesetFallback(
        scene,
        key,
        ASSET_PALETTES.meadow.primary,
        ASSET_PALETTES.meadow.secondary,
        ASSET_PALETTES.meadow.accent
      );
      break;
    case TILESET_KEYS.lake:
      drawTilesetFallback(
        scene,
        key,
        ASSET_PALETTES.night.primary,
        ASSET_PALETTES.night.secondary,
        ASSET_PALETTES.night.accent
      );
      break;
    case TILESET_KEYS.garden:
      drawTilesetFallback(
        scene,
        key,
        ASSET_PALETTES.romantic.primary,
        ASSET_PALETTES.romantic.secondary,
        ASSET_PALETTES.romantic.accent
      );
      break;
    default:
      drawTilesetFallback(
        scene,
        key,
        ASSET_PALETTES.warm.primary,
        ASSET_PALETTES.warm.secondary,
        ASSET_PALETTES.warm.accent
      );
      break;
  }
}

export function ensureAllFallbackTextures(scene: Phaser.Scene): void {
  ensureFallbackTexture(scene, SPRITE_KEYS.butterfly);
  ensureFallbackTexture(scene, SPRITE_KEYS.player);
  ensureFallbackTexture(scene, SPRITE_KEYS.girlfriend);
  ensureFallbackTexture(scene, SPRITE_KEYS.letter);
  ensureFallbackTexture(scene, SPRITE_KEYS.gift);
  ensureFallbackTexture(scene, SPRITE_KEYS.cherryTree);
  ensureFallbackTexture(scene, SPRITE_KEYS.particles);
  ensureFallbackTexture(scene, TILESET_KEYS.bedroom);
  ensureFallbackTexture(scene, TILESET_KEYS.meadow);
  ensureFallbackTexture(scene, TILESET_KEYS.lake);
  ensureFallbackTexture(scene, TILESET_KEYS.garden);
}
