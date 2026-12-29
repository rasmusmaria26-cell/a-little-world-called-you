import Phaser from 'phaser';
import { gameEventBus } from '../../shared/events.ts';

interface DirectionKeys {
  w: Phaser.Input.Keyboard.Key;
  a: Phaser.Input.Keyboard.Key;
  s: Phaser.Input.Keyboard.Key;
  d: Phaser.Input.Keyboard.Key;
  up: Phaser.Input.Keyboard.Key;
  left: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  e: Phaser.Input.Keyboard.Key;
  enter: Phaser.Input.Keyboard.Key;
}

export class InputController {
  private scene: Phaser.Scene;
  private keys: DirectionKeys | null = null;
  private paused = false;

  private virtualVector = { x: 0, y: 0, active: false };
  private pendingVirtualInteract = false;
  private interactCooldownUntil = 0;
  private requireKeyReleaseAfterResume = false;
  private unsubscribers: Array<() => void> = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.bindKeyboard();
    this.bindEvents();
  }

  private bindKeyboard(): void {
    const kb = this.scene.input.keyboard;
    if (!kb) return;

    const KeyCodes = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      w: kb.addKey(KeyCodes.W, false),
      a: kb.addKey(KeyCodes.A, false),
      s: kb.addKey(KeyCodes.S, false),
      d: kb.addKey(KeyCodes.D, false),
      up: kb.addKey(KeyCodes.UP, false),
      left: kb.addKey(KeyCodes.LEFT, false),
      down: kb.addKey(KeyCodes.DOWN, false),
      right: kb.addKey(KeyCodes.RIGHT, false),
      e: kb.addKey(KeyCodes.E, false),
      enter: kb.addKey(KeyCodes.ENTER, false),
    };
  }

  private bindEvents(): void {
    this.unsubscribers.push(
      gameEventBus.on('input:virtual-joystick', (payload) => {
        if (this.paused || !payload.active) {
          this.virtualVector = { x: 0, y: 0, active: false };
          return;
        }
        const cx = Number.isFinite(payload.x) ? Math.max(-1, Math.min(1, payload.x)) : 0;
        const cy = Number.isFinite(payload.y) ? Math.max(-1, Math.min(1, payload.y)) : 0;
        this.virtualVector = { x: cx, y: cy, active: true };
      })
    );

    this.unsubscribers.push(
      gameEventBus.on('input:interact', () => {
        if (this.paused) return;
        const now = performance.now();
        if (now < this.interactCooldownUntil) return;
        this.pendingVirtualInteract = true;
      })
    );
  }

  public setPaused(paused: boolean): void {
    const wasPaused = this.paused;
    this.paused = paused;

    if (paused) {
      this.virtualVector = { x: 0, y: 0, active: false };
      this.pendingVirtualInteract = false;
      this.resetKeyStates();
    } else if (wasPaused) {
      this.suppressInteract(150);
    }
  }

  public suppressInteract(ms = 150): void {
    this.interactCooldownUntil = Math.max(this.interactCooldownUntil, performance.now() + ms);
    this.pendingVirtualInteract = false;
    if (this.keys && (this.keys.e.isDown || this.keys.enter.isDown)) {
      this.requireKeyReleaseAfterResume = true;
    }
  }

  private resetKeyStates(): void {
    if (!this.keys) return;
    for (const key of Object.values(this.keys) as Phaser.Input.Keyboard.Key[]) {
      key.reset();
    }
  }

  public getMovementVector(): { x: number; y: number } {
    if (this.paused) {
      return { x: 0, y: 0 };
    }

    let kx = 0;
    let ky = 0;

    if (this.keys) {
      if (this.keys.a.isDown || this.keys.left.isDown) kx -= 1;
      if (this.keys.d.isDown || this.keys.right.isDown) kx += 1;
      if (this.keys.w.isDown || this.keys.up.isDown) ky -= 1;
      if (this.keys.s.isDown || this.keys.down.isDown) ky += 1;
    }

    if (kx !== 0 || ky !== 0) {
      return { x: kx, y: ky };
    }

    if (this.virtualVector.active) {
      return { x: this.virtualVector.x, y: this.virtualVector.y };
    }

    return { x: 0, y: 0 };
  }

  public consumeInteract(): boolean {
    if (this.paused) {
      this.pendingVirtualInteract = false;
      return false;
    }

    if (this.requireKeyReleaseAfterResume) {
      const stillDown = Boolean(this.keys && (this.keys.e.isDown || this.keys.enter.isDown));
      if (!stillDown) {
        this.requireKeyReleaseAfterResume = false;
      } else {
        this.pendingVirtualInteract = false;
        return false;
      }
    }

    const now = performance.now();
    if (now < this.interactCooldownUntil) {
      // Drain JustDown edges during cooldown so stale presses do not fire afterward.
      if (this.keys) {
        Phaser.Input.Keyboard.JustDown(this.keys.e);
        Phaser.Input.Keyboard.JustDown(this.keys.enter);
      }
      this.pendingVirtualInteract = false;
      return false;
    }

    const keyPressed =
      this.keys !== null &&
      (Phaser.Input.Keyboard.JustDown(this.keys.e) ||
        Phaser.Input.Keyboard.JustDown(this.keys.enter));

    if (keyPressed || this.pendingVirtualInteract) {
      this.pendingVirtualInteract = false;
      this.interactCooldownUntil = now + 150;
      return true;
    }

    return false;
  }

  public destroy(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];

    const kb = this.scene.input.keyboard;
    if (kb && this.keys) {
      for (const key of Object.values(this.keys) as Phaser.Input.Keyboard.Key[]) {
        kb.removeKey(key, true);
      }
    }
    this.keys = null;
  }
}
