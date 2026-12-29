import { expect, type Page } from '@playwright/test';
import type { AreaId, DiagnosticSnapshot } from '../../src/shared/types.ts';

export const TILE_SIZE = 16;

export interface ErrorGuard {
  consoleErrors: string[];
  pageErrors: string[];
  assertNoErrors: () => void;
}

export function attachZeroErrorGuard(page: Page): ErrorGuard {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', (err) => {
    pageErrors.push(err?.stack || err?.message || String(err));
  });

  return {
    consoleErrors,
    pageErrors,
    assertNoErrors: () => {
      expect(consoleErrors, `Unexpected console.error: ${consoleErrors.join(' | ')}`).toEqual([]);
      expect(pageErrors, `Unexpected pageerror: ${pageErrors.join(' | ')}`).toEqual([]);
    },
  };
}

export function tileCenter(col: number, row: number): { x: number; y: number } {
  return {
    x: col * TILE_SIZE + TILE_SIZE / 2,
    y: row * TILE_SIZE + TILE_SIZE / 2,
  };
}

export async function getState(page: Page): Promise<DiagnosticSnapshot> {
  const state = await page.evaluate(() => window.__ALWCY_STATE__);
  if (!state) {
    throw new Error('window.__ALWCY_STATE__ is not available');
  }
  return state;
}

export async function waitForGameReady(page: Page, timeoutMs = 15_000): Promise<DiagnosticSnapshot> {
  await page.waitForFunction(() => Boolean(window.__ALWCY_STATE__), undefined, {
    timeout: timeoutMs,
  });
  return getState(page);
}

export async function waitForState(
  page: Page,
  predicate: (state: DiagnosticSnapshot) => boolean,
  description: string,
  timeoutMs = 10_000
): Promise<DiagnosticSnapshot> {
  const deadline = Date.now() + timeoutMs;
  let lastState: DiagnosticSnapshot | null = null;
  while (Date.now() < deadline) {
    lastState = await getState(page);
    if (predicate(lastState)) {
      return lastState;
    }
    await page.waitForTimeout(30);
  }
  throw new Error(
    `Timed out waiting for state (${description}). Last state: ${JSON.stringify(lastState)}`
  );
}

export async function holdKey(page: Page, key: string, durationMs: number): Promise<void> {
  await page.keyboard.down(key);
  try {
    await page.waitForTimeout(durationMs);
  } finally {
    await page.keyboard.up(key);
  }
}

export async function startAdventure(page: Page): Promise<DiagnosticSnapshot> {
  await waitForGameReady(page);
  await page.getByTestId('btn-start-adventure').click();
  return waitForState(
    page,
    (s) => s.screen === 'playing' && !s.player.movementPaused,
    'playing after Start Adventure'
  );
}

export async function continueJourney(page: Page): Promise<DiagnosticSnapshot> {
  await waitForGameReady(page);
  await page.getByTestId('btn-continue-journey').click();
  return waitForState(
    page,
    (s) => s.screen === 'playing' && !s.player.movementPaused,
    'playing after Continue Journey'
  );
}

interface MoveAxisResult {
  reached: boolean;
  areaChanged: boolean;
  stalled: boolean;
  state: DiagnosticSnapshot;
}

export async function moveAxis(
  page: Page,
  axis: 'x' | 'y',
  target: number,
  options?: {
    tolerance?: number;
    maxMs?: number;
    stopOnAreaChange?: AreaId;
    allowStall?: boolean;
  }
): Promise<MoveAxisResult> {
  const tolerance = options?.tolerance ?? 2.5;
  const maxMs = options?.maxMs ?? 12_000;
  const stopOnAreaChange = options?.stopOnAreaChange;
  const allowStall = options?.allowStall ?? false;

  const startState = await getState(page);
  const initialArea = startState.area;
  const deadline = Date.now() + maxMs;

  let activeKey: string | null = null;
  let lastCoord = axis === 'x' ? startState.player.x : startState.player.y;
  let lastProgressAt = Date.now();

  try {
    while (Date.now() < deadline) {
      const state = await getState(page);
      if (stopOnAreaChange && state.area === stopOnAreaChange) {
        return { reached: true, areaChanged: true, stalled: false, state };
      }
      if (state.area !== initialArea) {
        return { reached: false, areaChanged: true, stalled: false, state };
      }
      if (state.player.movementPaused) {
        if (activeKey) {
          await page.keyboard.up(activeKey);
          activeKey = null;
        }
        await page.waitForTimeout(40);
        continue;
      }

      const current = axis === 'x' ? state.player.x : state.player.y;
      const diff = target - current;
      if (Math.abs(diff) <= tolerance) {
        return { reached: true, areaChanged: false, stalled: false, state };
      }

      if (Math.abs(current - lastCoord) > 0.4) {
        lastCoord = current;
        lastProgressAt = Date.now();
      } else if (Date.now() - lastProgressAt > 550) {
        if (allowStall) {
          return { reached: false, areaChanged: false, stalled: true, state };
        }
        throw new Error(
          `Player stalled moving along ${axis} toward ${target} at (${state.player.x}, ${state.player.y}) in ${state.area}`
        );
      }

      const desiredKey =
        axis === 'x' ? (diff > 0 ? 'KeyD' : 'KeyA') : diff > 0 ? 'KeyS' : 'KeyW';

      if (activeKey !== desiredKey) {
        if (activeKey) {
          await page.keyboard.up(activeKey);
        }
        activeKey = desiredKey;
        await page.keyboard.down(activeKey);
      }

      // 72 px/s -> ~1.44 px per 20 ms
      const estimatedMs = (Math.abs(diff) / 72) * 1000;
      const stepMs = Math.max(16, Math.min(90, Math.floor(estimatedMs * 0.75)));
      await page.waitForTimeout(stepMs);
    }

    const finalState = await getState(page);
    if (allowStall) {
      return { reached: false, areaChanged: false, stalled: true, state: finalState };
    }
    throw new Error(
      `Timed out moving along ${axis} toward ${target}; ended at (${finalState.player.x}, ${finalState.player.y}) in ${finalState.area}`
    );
  } finally {
    if (activeKey) {
      await page.keyboard.up(activeKey);
    }
  }
}

export interface Waypoint {
  x: number;
  y: number;
  order?: 'xy' | 'yx';
  tolerance?: number;
}

export async function moveToPoint(
  page: Page,
  targetX: number,
  targetY: number,
  options?: { order?: 'xy' | 'yx'; tolerance?: number }
): Promise<DiagnosticSnapshot> {
  const order = options?.order ?? 'xy';
  const tolerance = options?.tolerance ?? 2.5;

  if (order === 'xy') {
    const first = await moveAxis(page, 'x', targetX, { tolerance });
    if (first.areaChanged) return first.state;
    const second = await moveAxis(page, 'y', targetY, { tolerance });
    return second.state;
  }

  const first = await moveAxis(page, 'y', targetY, { tolerance });
  if (first.areaChanged) return first.state;
  const second = await moveAxis(page, 'x', targetX, { tolerance });
  return second.state;
}

export async function navigatePath(
  page: Page,
  waypoints: readonly Waypoint[]
): Promise<DiagnosticSnapshot> {
  let state = await getState(page);
  for (const wp of waypoints) {
    state = await moveToPoint(page, wp.x, wp.y, {
      order: wp.order ?? 'xy',
      tolerance: wp.tolerance ?? 2.5,
    });
  }
  return state;
}

export async function interactWithLetter(
  page: Page,
  letterId: number,
  options?: {
    closeVia?: 'button' | 'escape' | 'enter';
    openKey?: 'KeyE' | 'Enter';
    verifyPauseAndResume?: boolean;
  }
): Promise<DiagnosticSnapshot> {
  const closeVia = options?.closeVia ?? 'button';
  const openKey = options?.openKey ?? 'KeyE';

  // Ensure we are within interaction radius (<= 24px) of the target letter
  let state = await getState(page);
  const letterEntry = state.areaLetters.find((l) => l.id === letterId);
  if (!letterEntry) {
    throw new Error(`Letter #${letterId} not found in current area '${state.area}'`);
  }

  if (
    state.nearbyTarget?.kind !== 'letter' ||
    state.nearbyTarget.id !== letterId
  ) {
    await moveToPoint(page, letterEntry.x, letterEntry.y, { tolerance: 10 });
    state = await waitForState(
      page,
      (s) => s.nearbyTarget?.kind === 'letter' && s.nearbyTarget.id === letterId,
      `nearbyTarget letter #${letterId}`
    );
  }

  await page.keyboard.press(openKey, { delay: 65 });
  await expect(page.getByTestId('letter-popup')).toBeVisible();
  await expect(page.getByTestId('letter-number')).toContainText(`Letter #${letterId} of 26`);
  await expect(page.getByTestId('letter-message')).not.toHaveText('');

  const pausedState = await waitForState(
    page,
    (s) => s.player.movementPaused === true,
    'movement paused while letter open'
  );

  if (options?.verifyPauseAndResume) {
    const beforeX = pausedState.player.x;
    const beforeY = pausedState.player.y;
    await holdKey(page, 'KeyD', 220);
    await holdKey(page, 'KeyS', 220);
    const afterAttempt = await getState(page);
    expect(afterAttempt.player.x).toBe(beforeX);
    expect(afterAttempt.player.y).toBe(beforeY);
  }

  // Respect LetterPopup 150ms input guard before closing via Continue/Enter
  await page.waitForTimeout(185);

  if (closeVia === 'escape') {
    await page.keyboard.press('Escape');
  } else if (closeVia === 'enter') {
    await page.keyboard.press('Enter');
  } else {
    await page.getByTestId('btn-letter-continue').click();
  }

  await expect(page.getByTestId('letter-popup')).toBeHidden();
  await waitForState(
    page,
    (s) => !s.player.movementPaused,
    'movement resumed after letter close'
  );
  // Wait out InputController's 150ms post-resume interact cooldown
  await page.waitForTimeout(175);

  return getState(page);
}

export async function assertCameraInBounds(page: Page): Promise<DiagnosticSnapshot> {
  const state = await getState(page);
  const maxScrollX = Math.max(0, state.areaBounds.width - state.camera.width);
  const maxScrollY = Math.max(0, state.areaBounds.height - state.camera.height);

  expect(state.camera.width).toBe(320);
  expect(state.camera.height).toBe(180);
  expect(state.camera.scrollX).toBeGreaterThanOrEqual(-0.5);
  expect(state.camera.scrollX).toBeLessThanOrEqual(maxScrollX + 0.5);
  expect(state.camera.scrollY).toBeGreaterThanOrEqual(-0.5);
  expect(state.camera.scrollY).toBeLessThanOrEqual(maxScrollY + 0.5);

  return state;
}

export async function dragMobileJoystick(
  page: Page,
  offsetX: number,
  offsetY: number,
  holdMs: number
): Promise<void> {
  const joystick = page.getByTestId('mobile-joystick');
  await expect(joystick).toBeVisible();
  const box = await joystick.boundingBox();
  if (!box) {
    throw new Error('mobile-joystick boundingBox is null');
  }

  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;

  await page.mouse.move(centerX, centerY);
  await page.mouse.down();
  try {
    await page.mouse.move(centerX + offsetX, centerY + offsetY, { steps: 4 });
    await page.waitForTimeout(holdMs);
  } finally {
    await page.mouse.up();
  }
}

export async function walkThroughGate(
  page: Page,
  targetArea: AreaId,
  directionKey: 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD',
  timeoutMs = 6_000
): Promise<DiagnosticSnapshot> {
  await page.keyboard.down(directionKey);
  try {
    await waitForState(
      page,
      (s) => s.area === targetArea && !s.player.movementPaused,
      `transition to ${targetArea}`,
      timeoutMs
    );
  } finally {
    await page.keyboard.up(directionKey);
  }
  // Allow gate transition cooldown (350ms) to settle cleanly after releasing key
  await page.waitForTimeout(380);
  return getState(page);
}

/**
 * Obstacle-aware navigation waypoints for collecting every letter in each area.
 * Verified against src/game/world/areas/*.ts solid tile layouts.
 */
export const AREA_LETTER_ROUTES: Record<
  AreaId,
  Array<{ id: number; waypoints: Waypoint[] }>
> = {
  bedroom: [
    { id: 1, waypoints: [tileCenter(6, 5)] },
    { id: 2, waypoints: [tileCenter(16, 5)] },
    { id: 5, waypoints: [{ ...tileCenter(19, 9), order: 'yx' }] },
    { id: 6, waypoints: [tileCenter(18, 13)] },
    { id: 4, waypoints: [tileCenter(12, 10)] },
    { id: 3, waypoints: [tileCenter(5, 10), tileCenter(5, 11)] },
  ],
  meadow: [
    // Entry from bedroom is (56, 208) ~ tile (3.5, 13)
    { id: 7, waypoints: [tileCenter(8, 12), tileCenter(8, 7)] },
    { id: 8, waypoints: [tileCenter(8, 12), tileCenter(15, 12), tileCenter(15, 5)] },
    { id: 9, waypoints: [tileCenter(15, 12), tileCenter(21, 12), tileCenter(21, 11)] },
    // Bypass bench at (10..11, 17) via col 13
    { id: 10, waypoints: [tileCenter(13, 13), tileCenter(13, 19), tileCenter(11, 19)] },
    // Bypass bench at (26..27, 16) via col 29
    {
      id: 11,
      waypoints: [
        tileCenter(13, 19),
        tileCenter(13, 13),
        tileCenter(29, 13),
        tileCenter(29, 18),
        tileCenter(27, 18),
      ],
    },
    { id: 12, waypoints: [tileCenter(29, 18), tileCenter(29, 12), tileCenter(32, 12), tileCenter(32, 7)] },
    { id: 13, waypoints: [tileCenter(32, 12), tileCenter(35, 12), tileCenter(35, 15)] },
  ],
  lake: [
    // Entry from meadow is (56, 224) ~ tile (3.5, 14)
    { id: 14, waypoints: [tileCenter(6, 14), tileCenter(6, 8)] },
    { id: 15, waypoints: [tileCenter(6, 6), tileCenter(14, 6)] },
    {
      id: 17,
      waypoints: [
        tileCenter(6, 6),
        tileCenter(6, 14),
        tileCenter(11, 14),
        tileCenter(11, 22),
      ],
    },
    // Cross the wooden bridge (rows 13..15)
    { id: 16, waypoints: [tileCenter(11, 14), tileCenter(21, 14)] },
    { id: 18, waypoints: [tileCenter(29, 14), tileCenter(29, 22)] },
    { id: 19, waypoints: [tileCenter(29, 19), tileCenter(34, 19)] },
    {
      id: 20,
      waypoints: [
        tileCenter(29, 19),
        tileCenter(29, 14),
        tileCenter(36, 14),
        tileCenter(36, 7),
      ],
    },
  ],
  garden: [
    // Entry from lake is (288, 328) ~ tile (18, 20.5)
    { id: 21, waypoints: [tileCenter(18, 17), tileCenter(8, 17)] },
    { id: 23, waypoints: [tileCenter(7, 17), tileCenter(7, 9)] },
    {
      id: 25,
      waypoints: [
        tileCenter(7, 13),
        tileCenter(13, 13),
      ],
    },
    { id: 26, waypoints: [tileCenter(23, 13)] },
    { id: 22, waypoints: [tileCenter(18, 13), tileCenter(18, 17), tileCenter(27, 17)] },
    { id: 24, waypoints: [tileCenter(28, 17), tileCenter(28, 9)] },
  ],
};
