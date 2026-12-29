import Phaser from 'phaser';
import { AREAS, TILE_SIZE } from '../../shared/areas.ts';
import type { AreaId } from '../../shared/types.ts';
import { SPRITE_KEYS } from '../assets/assetConfig.ts';

interface TreeInstance {
  sprite: Phaser.GameObjects.Image;
  trunkX: number;
  trunkY: number;
  halfWidth: number;
  canopyTop: number;
  fadeable: boolean;
  currentAlpha: number;
}

/**
 * Places Stardew Valley-style multi-tile layered tree sprites over interior
 * tree tiles AND staggered overlapping forest borders around outdoor areas.
 * - Origin anchored near the trunk base (0.5, 0.90) so player/companion walk
 *   naturally in front of trunks and behind upper canopies.
 * - Smoothly fades occluded canopies to alpha 0.62 when the player steps behind.
 * - Subtle independent wind-sway around the trunk pivot.
 */
export class TreeOverlay {
  private trees: TreeInstance[] = [];
  private tweens: Phaser.Tweens.Tween[] = [];

  public buildForArea(scene: Phaser.Scene, areaId: AreaId): void {
    this.destroy();
    if (areaId === 'bedroom') return;

    const area = AREAS[areaId];
    const width = area.widthPx;
    const height = area.heightPx;

    if (areaId === 'meadow') {
      // Interior oak hero trees matching meadow.ts treeCoords
      const interiorOaks: Array<[number, number]> = [
        [5, 5],
        [11, 5],
        [20, 4],
        [26, 5],
        [35, 4],
        [5, 17],
        [16, 17],
        [22, 19],
        [33, 19],
        [36, 9],
      ];
      for (const [tc, tr] of interiorOaks) {
        this.addTree(scene, SPRITE_KEYS.treeOak, tc * TILE_SIZE + 8, (tr + 1) * TILE_SIZE + 13, 22, 50, true, 1.0);
      }

      // Lush overlapping forest border framing top, bottom, left, right (leaving gates clear!)
      for (let x = 8; x <= width - 8; x += 34) {
        const j = (x % 3) * 4;
        this.addTree(scene, SPRITE_KEYS.treeOak, x, 20 + (x % 2 === 0 ? 0 : 4), 22, 50, false, 0.96 + (j === 0 ? 0.06 : 0));
        this.addTree(scene, SPRITE_KEYS.treeOak, x + 12, height + 10, 22, 50, false, 1.02);
      }
      for (let y = 36; y <= height - 20; y += 36) {
        // Skip west cottage door (y: 160..240) and cottage facade (144..185)
        if (y < 140 || y > 246) {
          this.addTree(scene, SPRITE_KEYS.treeOak, 8, y, 22, 50, false, 0.98);
        }
        // Skip east gate (y: 170..244)
        if (y < 166 || y > 248) {
          this.addTree(scene, SPRITE_KEYS.treeOak, width - 8, y, 22, 50, false, 0.98);
        }
      }
    } else if (areaId === 'lake') {
      // Interior pines & weeping willows matching lake.ts treeCoords
      const interiorTrees: Array<[number, number, string]> = [
        [3, 3, SPRITE_KEYS.treePine],
        [10, 3, SPRITE_KEYS.treeWillow],
        [3, 19, SPRITE_KEYS.treeWillow],
        [7, 23, SPRITE_KEYS.treePine],
        [31, 3, SPRITE_KEYS.treeWillow],
        [38, 3, SPRITE_KEYS.treePine],
        [30, 16, SPRITE_KEYS.treeWillow],
        [38, 22, SPRITE_KEYS.treePine],
      ];
      for (const [tc, tr, key] of interiorTrees) {
        this.addTree(scene, key, tc * TILE_SIZE + 8, (tr + 1) * TILE_SIZE + 13, 20, 50, true, 1.0);
      }

      // Staggered moonlit pine & willow forest borders (keeping central lake & gates clear!)
      for (let x = 8; x <= width - 8; x += 32) {
        // Avoid covering central lake water (x: 248..440)
        if (x < 248 || x > 440) {
          const key = (Math.floor(x / 32) % 3 === 0) ? SPRITE_KEYS.treeWillow : SPRITE_KEYS.treePine;
          this.addTree(scene, key, x, 20, 20, 50, false, 0.96);
          this.addTree(scene, SPRITE_KEYS.treePine, x + 8, height + 10, 20, 50, false, 1.0);
        }
      }
      for (let y = 36; y <= height - 20; y += 36) {
        if (y < 188 || y > 258) {
          this.addTree(scene, SPRITE_KEYS.treePine, 8, y, 20, 50, false, 0.98);
        }
        if (y < 126 || y > 196) {
          this.addTree(scene, SPRITE_KEYS.treePine, width - 8, y, 20, 50, false, 0.98);
        }
      }
    } else if (areaId === 'garden') {
      // Corner small sakura trees matching garden.ts cornerTrees
      const cornerTrees: Array<[number, number]> = [
        [3, 5],
        [32, 5],
        [3, 17],
        [32, 17],
      ];
      for (const [tc, tr] of cornerTrees) {
        this.addTree(scene, SPRITE_KEYS.treeSakuraSmall, tc * TILE_SIZE + 8, (tr + 1) * TILE_SIZE + 13, 20, 46, true, 1.0);
      }

      // Romantic blossom tree border framing the entire garden (leaving south exit clear!)
      for (let x = 14; x <= width - 14; x += 36) {
        this.addTree(scene, SPRITE_KEYS.treeSakuraSmall, x, 22, 20, 46, false, 0.98);
        if (x < 252 || x > 324) {
          this.addTree(scene, SPRITE_KEYS.treeSakuraSmall, x, height + 10, 20, 46, false, 1.0);
        }
      }
      for (let y = 40; y <= height - 20; y += 38) {
        this.addTree(scene, SPRITE_KEYS.treeSakuraSmall, 10, y, 20, 46, false, 0.96);
        this.addTree(scene, SPRITE_KEYS.treeSakuraSmall, width - 10, y, 20, 46, false, 0.96);
      }
    }
  }

  public update(playerX: number, playerY: number, deltaMs: number): void {
    const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
    const lerpRate = Math.min(1, dt * 8);

    for (const tree of this.trees) {
      if (!tree.fadeable || !tree.sprite.active) continue;

      const behind =
        Math.abs(playerX - tree.trunkX) < tree.halfWidth &&
        playerY < tree.trunkY - 6 &&
        playerY > tree.trunkY - tree.canopyTop;

      const targetAlpha = behind ? 0.58 : 1.0;
      if (Math.abs(tree.currentAlpha - targetAlpha) > 0.01) {
        tree.currentAlpha += (targetAlpha - tree.currentAlpha) * lerpRate;
        tree.sprite.setAlpha(tree.currentAlpha);
      }
    }
  }

  private addTree(
    scene: Phaser.Scene,
    textureKey: string,
    trunkX: number,
    trunkY: number,
    halfWidth: number,
    canopyTop: number,
    fadeable: boolean,
    scale: number
  ): void {
    const sprite = scene.add.image(trunkX, trunkY, textureKey);
    sprite.setOrigin(0.5, 0.9);
    sprite.setScale(scale);
    sprite.setDepth(Math.round(trunkY));

    // Gentle wind-sway around the grounded trunk pivot
    const swayAmt = 0.011 + Math.random() * 0.008;
    const sway = scene.tweens.add({
      targets: sprite,
      rotation: { from: -swayAmt, to: swayAmt },
      duration: 2800 + Math.floor(Math.random() * 1400),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.tweens.push(sway);
    this.trees.push({
      sprite,
      trunkX,
      trunkY,
      halfWidth,
      canopyTop,
      fadeable,
      currentAlpha: 1,
    });
  }

  public destroy(): void {
    for (const tween of this.tweens) {
      try {
        tween.stop();
        tween.remove();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.tweens = [];

    for (const tree of this.trees) {
      try {
        tree.sprite.destroy();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.trees = [];
  }
}
