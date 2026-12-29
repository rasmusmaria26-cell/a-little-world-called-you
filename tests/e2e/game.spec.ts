import { expect, test } from '@playwright/test';
import {
  AREA_LETTER_ROUTES,
  assertCameraInBounds,
  attachZeroErrorGuard,
  continueJourney,
  dragMobileJoystick,
  getState,
  holdKey,
  interactWithLetter,
  moveAxis,
  moveToPoint,
  navigatePath,
  startAdventure,
  tileCenter,
  waitForGameReady,
  waitForState,
  walkThroughGate,
} from './helpers.ts';

test.describe('A Little World Called You — Section 13 E2E Verification', () => {
  test('Check #14: Audio unlocks strictly after user interaction & Settings mute/volume persist across reload', async ({
    page,
  }) => {
    const guard = attachZeroErrorGuard(page);
    try {
      await page.goto('/');
      const initial = await waitForGameReady(page);
      expect(initial.screen).toBe('menu');
      expect(initial.audio.unlocked).toBe(false);

      // Remain idle briefly without any user gesture and confirm audio stays locked
      await page.waitForTimeout(200);
      expect((await getState(page)).audio.unlocked).toBe(false);

      // Interact with Settings button -> unlocks audio
      await page.getByTestId('btn-settings').click();
      await expect(page.getByTestId('settings-modal')).toBeVisible();
      const afterInteract = await waitForState(
        page,
        (s) => s.audio.unlocked === true,
        'audio unlocked after clicking Settings'
      );
      expect(afterInteract.audio.muted).toBe(false);

      // Toggle mute and change volume
      await page.getByTestId('audio-mute-toggle').click();
      await expect(page.getByTestId('audio-mute-toggle')).toHaveText('Muted');

      await page.getByTestId('audio-volume-slider').fill('0.35');
      await page.getByTestId('btn-close-settings').click();
      await expect(page.getByTestId('settings-modal')).toBeHidden();

      const preReloadState = await getState(page);
      expect(preReloadState.audio.muted).toBe(true);
      expect(preReloadState.audio.volume).toBeCloseTo(0.35, 2);

      // Verify localStorage audio persistence across reload
      await page.reload();
      const reloaded = await waitForGameReady(page);
      expect(reloaded.audio.unlocked).toBe(false);
      expect(reloaded.audio.muted).toBe(true);
      expect(reloaded.audio.volume).toBeCloseTo(0.35, 2);

      const storedAudio = await page.evaluate(() =>
        JSON.parse(window.localStorage.getItem('alwcy_audio_v1') || 'null')
      );
      expect(storedAudio).toEqual({ muted: true, volume: 0.35 });

      // Settings modal reflects persisted state and applies cleanly inside gameplay
      await page.getByTestId('btn-start-adventure').click();
      await waitForState(page, (s) => s.screen === 'playing', 'playing screen');
      await page.getByTestId('btn-settings').click();
      await expect(page.getByTestId('audio-mute-toggle')).toHaveText('Muted');
      await expect(page.getByTestId('audio-volume-slider')).toHaveValue('0.35');

      // Unmute and adjust volume back up
      await page.getByTestId('audio-mute-toggle').click();
      await page.getByTestId('audio-volume-slider').fill('0.8');
      await page.getByTestId('btn-close-settings').click();

      const updatedState = await getState(page);
      expect(updatedState.audio.muted).toBe(false);
      expect(updatedState.audio.volume).toBeCloseTo(0.8, 2);
      expect(updatedState.audio.currentTrack).toBe('bgm_bedroom');
    } finally {
      guard.assertNoErrors();
    }
  });

  test('Checks #1, #2, #5, #6: 4-direction movement (WASD & Arrows), Bedroom collisions, letter popup pause/resume (Continue & Escape), and no duplicate counting', async ({
    page,
  }) => {
    const guard = attachZeroErrorGuard(page);
    try {
      await page.goto('/');
      await startAdventure(page);

      await expect(page.getByTestId('hud-letter-count')).toHaveText('0/26');
      await expect(page.getByTestId('hud-area-name')).toHaveText('The Little Bedroom');

      // Check #1: WASD 4-direction movement
      const startPos = (await getState(page)).player;
      await holdKey(page, 'KeyW', 200);
      const afterW = (await getState(page)).player;
      expect(afterW.y).toBeLessThan(startPos.y - 4);
      expect(afterW.facing).toBe('up');

      await holdKey(page, 'KeyA', 200);
      const afterA = (await getState(page)).player;
      expect(afterA.x).toBeLessThan(afterW.x - 4);
      expect(afterA.facing).toBe('left');

      await holdKey(page, 'KeyS', 200);
      const afterS = (await getState(page)).player;
      expect(afterS.y).toBeGreaterThan(afterA.y + 4);
      expect(afterS.facing).toBe('down');

      await holdKey(page, 'KeyD', 200);
      const afterD = (await getState(page)).player;
      expect(afterD.x).toBeGreaterThan(afterS.x + 4);
      expect(afterD.facing).toBe('right');

      // Check #1: Arrow keys 4-direction movement
      await holdKey(page, 'ArrowUp', 180);
      const afterUp = (await getState(page)).player;
      expect(afterUp.y).toBeLessThan(afterD.y - 4);

      await holdKey(page, 'ArrowLeft', 180);
      const afterLeft = (await getState(page)).player;
      expect(afterLeft.x).toBeLessThan(afterUp.x - 4);

      await holdKey(page, 'ArrowDown', 180);
      const afterDown = (await getState(page)).player;
      expect(afterDown.y).toBeGreaterThan(afterLeft.y + 4);

      await holdKey(page, 'ArrowRight', 180);
      const afterRight = (await getState(page)).player;
      expect(afterRight.x).toBeGreaterThan(afterDown.x + 4);

      // Check #2: Bedroom wall, bed, desk, and locked door collisions
      // North wall collision (wall occupies row 0 -> y < 16)
      await moveToPoint(page, 208, 36);
      const wallBump = await moveAxis(page, 'y', 8, { allowStall: true, maxMs: 1200 });
      expect(wallBump.stalled).toBe(true);
      expect(wallBump.state.player.y).toBeGreaterThanOrEqual(16);

      // Bed collision (bed at cols 2..3, rows 2..3 -> x: 32..64, y: 32..64)
      await moveToPoint(page, 84, 52, { order: 'yx' });
      const bedBump = await moveAxis(page, 'x', 40, { allowStall: true, maxMs: 1200 });
      expect(bedBump.stalled).toBe(true);
      expect(bedBump.state.player.x).toBeGreaterThanOrEqual(62);

      // Desk collision (desk at cols 17..18, row 2 -> x: 272..304, y: 32..48)
      await moveToPoint(page, 288, 68, { order: 'yx' });
      const deskBump = await moveAxis(page, 'y', 36, { allowStall: true, maxMs: 1200 });
      expect(deskBump.stalled).toBe(true);
      expect(deskBump.state.player.y).toBeGreaterThanOrEqual(46);

      // Locked door collision at (192, 244)
      await moveToPoint(page, 192, 224, { order: 'xy' });
      const doorBump = await moveAxis(page, 'y', 252, { allowStall: true, maxMs: 1200 });
      expect(doorBump.stalled).toBe(true);
      expect(doorBump.state.area).toBe('bedroom');
      await expect(page.getByTestId('gate-banner')).toContainText(
        'Collect 6 letters in The Little Bedroom to step outside (0/6).'
      );

      // Check #6: Letter popup opens (pausing movement) and closes via Continue AND Escape
      await navigatePath(page, [tileCenter(6, 5)]);
      const afterLetter1 = await interactWithLetter(page, 1, {
        openKey: 'KeyE',
        closeVia: 'button',
        verifyPauseAndResume: true,
      });
      expect(afterLetter1.collectedCount).toBe(1);
      await expect(page.getByTestId('hud-letter-count')).toHaveText('1/26');

      // Verify movement resumed after Continue
      const xBeforeResumeMove = afterLetter1.player.x;
      await holdKey(page, 'KeyD', 180);
      expect((await getState(page)).player.x).toBeGreaterThan(xBeforeResumeMove + 4);

      // Check #5: Re-interact with Letter #1 -> opens for re-reading, does NOT increment count
      const rereadState = await interactWithLetter(page, 1, {
        openKey: 'KeyE',
        closeVia: 'escape',
      });
      expect(rereadState.collectedCount).toBe(1);
      await expect(page.getByTestId('hud-letter-count')).toHaveText('1/26');

      // Collect Letter #2 using Enter to open and Escape to close
      await navigatePath(page, [tileCenter(16, 5)]);
      const afterLetter2 = await interactWithLetter(page, 2, {
        openKey: 'Enter',
        closeVia: 'escape',
        verifyPauseAndResume: true,
      });
      expect(afterLetter2.collectedCount).toBe(2);
      await expect(page.getByTestId('hud-letter-count')).toHaveText('2/26');
    } finally {
      guard.assertNoErrors();
    }
  });

  test('Checks #9, #10, #11: LocalStorage persistence, refresh restoration, Start Over cancel/confirm, and corrupted/invalid save recovery', async ({
    browser,
    page,
  }) => {
    const guard = attachZeroErrorGuard(page);
    try {
      await page.goto('/');
      await expect(page.getByTestId('btn-continue-journey')).toBeHidden();

      await startAdventure(page);

      // Collect 2 letters (#1 and #2) and stop at a distinct position
      await navigatePath(page, [tileCenter(6, 5)]);
      await interactWithLetter(page, 1);
      await navigatePath(page, [tileCenter(16, 5)]);
      await interactWithLetter(page, 2);
      const savedSpot = await moveToPoint(page, 144, 152, { order: 'yx' });
      // Wait briefly for stop-movement save flush
      await page.waitForTimeout(150);

      // Check #9: Inspect persisted LocalStorage payload
      const rawSave = await page.evaluate(() =>
        JSON.parse(window.localStorage.getItem('alwcy_save_v1') || 'null')
      );
      expect(rawSave).not.toBeNull();
      expect(rawSave.version).toBe(1);
      expect(rawSave.journeyStarted).toBe(true);
      expect(rawSave.collectedLetterIds).toEqual([1, 2]);
      expect(rawSave.currentArea).toBe('bedroom');
      expect(rawSave.unlockedAreas).toEqual(['bedroom']);
      expect(rawSave.endingCompleted).toBe(false);
      expect(Math.abs(rawSave.playerPosition.x - savedSpot.player.x)).toBeLessThan(4);
      expect(Math.abs(rawSave.playerPosition.y - savedSpot.player.y)).toBeLessThan(4);

      // Check #10: Reload browser -> Continue Journey restores area, position, and collected letters
      await page.reload();
      await waitForGameReady(page);
      await expect(page.getByTestId('btn-continue-journey')).toBeVisible();

      const restored = await continueJourney(page);
      expect(restored.area).toBe('bedroom');
      expect(restored.collectedCount).toBe(2);
      expect(restored.collectedLetterIds).toEqual([1, 2]);
      expect(restored.unlockedAreas).toEqual(['bedroom']);
      expect(Math.abs(restored.player.x - savedSpot.player.x)).toBeLessThan(4);
      expect(Math.abs(restored.player.y - savedSpot.player.y)).toBeLessThan(4);
      await expect(page.getByTestId('hud-letter-count')).toHaveText('2/26');
      await expect(page.getByTestId('hud-area-name')).toHaveText('The Little Bedroom');

      // Check #11: Start Over -> Cancel preserves progress; Confirm resets cleanly to 0/26 in Bedroom
      await page.getByTestId('btn-start-over').click();
      await expect(page.getByTestId('confirm-dialog')).toBeVisible();
      await page.getByTestId('btn-cancel-start-over').click();
      await expect(page.getByTestId('confirm-dialog')).toBeHidden();
      expect((await getState(page)).collectedCount).toBe(2);
      await expect(page.getByTestId('hud-letter-count')).toHaveText('2/26');

      await page.getByTestId('btn-start-over').click();
      await expect(page.getByTestId('confirm-dialog')).toBeVisible();
      await page.getByTestId('btn-confirm-start-over').click();
      await expect(page.getByTestId('confirm-dialog')).toBeHidden();

      const resetState = await waitForState(
        page,
        (s) => s.area === 'bedroom' && s.collectedCount === 0 && !s.player.movementPaused,
        'reset after Start Over confirm'
      );
      expect(resetState.collectedLetterIds).toEqual([]);
      expect(resetState.unlockedAreas).toEqual(['bedroom']);
      expect(Math.abs(resetState.player.x - 192)).toBeLessThan(2);
      expect(Math.abs(resetState.player.y - 128)).toBeLessThan(2);
      await expect(page.getByTestId('hud-letter-count')).toHaveText('0/26');

      // Check #9 (Corruption): test in a fresh context (journeyStarted=false) so pagehide flush does not overwrite injected corruption
      const corruptContext = await browser.newContext();
      const corruptPage = await corruptContext.newPage();
      const corruptGuard = attachZeroErrorGuard(corruptPage);
      try {
        await corruptPage.goto('/');
        await waitForGameReady(corruptPage);

        // Malformed JSON in alwcy_save_v1 & alwcy_audio_v1 -> boots cleanly with Continue hidden
        await corruptPage.evaluate(() => {
          window.localStorage.setItem('alwcy_save_v1', '{not valid json!!!');
          window.localStorage.setItem('alwcy_audio_v1', '[broken');
        });
        await corruptPage.reload();
        await waitForGameReady(corruptPage);
        await expect(corruptPage.getByTestId('main-menu')).toBeVisible();
        await expect(corruptPage.getByTestId('btn-continue-journey')).toBeHidden();

        // Invalid schema version & garbage fields -> boots cleanly with Continue hidden
        await corruptPage.evaluate(() => {
          window.localStorage.setItem(
            'alwcy_save_v1',
            JSON.stringify({
              version: 999,
              journeyStarted: 'yes',
              collectedLetterIds: ['bad', 999],
              currentArea: 'atlantis',
            })
          );
        });
        await corruptPage.reload();
        await waitForGameReady(corruptPage);
        await expect(corruptPage.getByTestId('main-menu')).toBeVisible();
        await expect(corruptPage.getByTestId('btn-continue-journey')).toBeHidden();

        // Valid version=1 but locked currentArea ('garden') & out-of-bounds position -> sanitized safely
        await corruptPage.evaluate(() => {
          window.localStorage.setItem(
            'alwcy_save_v1',
            JSON.stringify({
              version: 1,
              journeyStarted: true,
              collectedLetterIds: [1, 1, 99, -5],
              currentArea: 'garden',
              playerPosition: { x: 99999, y: -9999 },
              unlockedAreas: ['garden'],
              audio: { muted: false, volume: 0.7 },
              endingCompleted: true,
              updatedAt: Date.now(),
            })
          );
        });
        await corruptPage.reload();
        await waitForGameReady(corruptPage);
        await expect(corruptPage.getByTestId('btn-continue-journey')).toBeVisible();
        const sanitized = await continueJourney(corruptPage);
        expect(sanitized.area).toBe('bedroom');
        expect(sanitized.collectedLetterIds).toEqual([1]);
        expect(sanitized.unlockedAreas).toEqual(['bedroom']);
        expect(sanitized.player.x).toBeGreaterThanOrEqual(16);
        expect(sanitized.player.x).toBeLessThanOrEqual(368);
      } finally {
        corruptGuard.assertNoErrors();
        await corruptContext.close();
      }
    } finally {
      guard.assertNoErrors();
    }
  });

  test('Checks #2, #3, #4, #5, #7, #8, #13: Full 26-letter playthrough, collisions across Meadow/Lake, camera bounds across all 4 areas, live gate unlocks (6/13/20), bidirectional travel, and Birthday Ending sequence', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const guard = attachZeroErrorGuard(page);

    try {
      await page.goto('/');
      await startAdventure(page);

      // --- AREA 1: THE LITTLE BEDROOM (6 letters: 1..6) ---
      await expect(page.getByTestId('hud-area-name')).toHaveText('The Little Bedroom');
      await assertCameraInBounds(page);
      expect((await getState(page)).areaGates[0].locked).toBe(true);

      let expectedCount = 0;
      for (const step of AREA_LETTER_ROUTES.bedroom) {
        await navigatePath(page, step.waypoints);
        const st = await interactWithLetter(page, step.id);
        expectedCount += 1;
        expect(st.collectedCount).toBe(expectedCount);
        await expect(page.getByTestId('hud-letter-count')).toHaveText(`${expectedCount}/26`);
        await assertCameraInBounds(page);
      }

      // Check #8: Threshold 6 unlocks bedroom_to_meadow live without reload
      const bedroomUnlocked = await waitForState(
        page,
        (s) => s.areaGates.some((g) => g.id === 'bedroom_to_meadow' && !g.locked),
        'bedroom_to_meadow live unlock at 6 letters'
      );
      expect(bedroomUnlocked.unlockedAreas).toContain('meadow');

      // Walk through South Door -> Meadow (stay above stool at (8,12))
      await navigatePath(page, [tileCenter(5, 10), { x: 192, y: 232, order: 'xy' }]);
      const enteredMeadow = await walkThroughGate(page, 'meadow', 'KeyS');
      expect(enteredMeadow.area).toBe('meadow');
      await expect(page.getByTestId('hud-area-name')).toHaveText('The Flower Meadow');

      // Check #8 (Bidirectional travel): step back into Bedroom and return to Meadow
      await moveToPoint(page, 40, 208, { order: 'yx' });
      const backInBedroom = await walkThroughGate(page, 'bedroom', 'KeyA');
      expect(backInBedroom.area).toBe('bedroom');
      await expect(page.getByTestId('hud-area-name')).toHaveText('The Little Bedroom');
      await moveToPoint(page, 192, 232, { order: 'xy' });
      const backInMeadow = await walkThroughGate(page, 'meadow', 'KeyS');
      expect(backInMeadow.area).toBe('meadow');
      await expect(page.getByTestId('hud-area-name')).toHaveText('The Flower Meadow');

      // Check #3 (Meadow camera follow & clamp)
      const meadowCamInitial = await assertCameraInBounds(page);
      expect(meadowCamInitial.camera.scrollX).toBe(0);

      // --- AREA 2: THE FLOWER MEADOW (7 letters: 7..13) ---
      // Collect first 6 Meadow letters (#7..#12) to reach 12/26 and verify Meadow tree collision + locked Lake gate
      for (const step of AREA_LETTER_ROUTES.meadow.slice(0, 6)) {
        await navigatePath(page, step.waypoints);
        const st = await interactWithLetter(page, step.id);
        expectedCount += 1;
        expect(st.collectedCount).toBe(expectedCount);
        await expect(page.getByTestId('hud-letter-count')).toHaveText(`${expectedCount}/26`);
        await assertCameraInBounds(page);

        // After #7 at (8,7), test Check #2 collision against Meadow tree trunk at (5,6)
        if (step.id === 7) {
          await moveToPoint(page, 104, 104, { order: 'yx' });
          const treeBump = await moveAxis(page, 'x', 76, { allowStall: true, maxMs: 1100 });
          expect(treeBump.stalled).toBe(true);
          expect(treeBump.state.player.x).toBeGreaterThanOrEqual(96);
          await moveToPoint(page, tileCenter(8, 7).x, tileCenter(8, 7).y);
        }
      }

      // Check #3: Near east side of Meadow (#12 at col 32), camera scrollX should have scrolled > 0 and stayed clamped
      const meadowEastCam = await assertCameraInBounds(page);
      expect(meadowEastCam.camera.scrollX).toBeGreaterThan(100);

      // Check #8: At 12/26, meadow_to_lake gate is still locked with friendly message
      await navigatePath(page, [tileCenter(32, 13), tileCenter(37, 13)]);
      const lakeGateBump = await moveAxis(page, 'x', 632, { allowStall: true, maxMs: 1100 });
      expect(lakeGateBump.stalled).toBe(true);
      expect(lakeGateBump.state.area).toBe('meadow');
      await expect(page.getByTestId('gate-banner')).toContainText(
        'Collect 13 letters to open the path to The Moonlight Lake (12/13).'
      );

      // Collect #13 -> 13/26 unlocks meadow_to_lake live
      await navigatePath(page, [tileCenter(35, 13), tileCenter(35, 15)]);
      const after13 = await interactWithLetter(page, 13);
      expectedCount += 1;
      expect(after13.collectedCount).toBe(13);
      await expect(page.getByTestId('hud-letter-count')).toHaveText('13/26');

      const meadowUnlocked = await waitForState(
        page,
        (s) => s.areaGates.some((g) => g.id === 'meadow_to_lake' && !g.locked),
        'meadow_to_lake live unlock at 13 letters'
      );
      expect(meadowUnlocked.unlockedAreas).toContain('lake');

      // Walk through East Wooden Gate -> Lake
      await navigatePath(page, [tileCenter(35, 13), tileCenter(37, 13)]);
      const enteredLake = await walkThroughGate(page, 'lake', 'KeyD');
      expect(enteredLake.area).toBe('lake');
      await expect(page.getByTestId('hud-area-name')).toHaveText('The Moonlight Lake');
      await assertCameraInBounds(page);

      // --- AREA 3: THE MOONLIGHT LAKE (7 letters: 14..20, out-of-order #17 before #16) ---
      for (const step of AREA_LETTER_ROUTES.lake.slice(0, 6)) {
        await navigatePath(page, step.waypoints);
        const st = await interactWithLetter(page, step.id);
        expectedCount += 1;
        expect(st.collectedCount).toBe(expectedCount);
        await expect(page.getByTestId('hud-letter-count')).toHaveText(`${expectedCount}/26`);
        await assertCameraInBounds(page);

        // Check #2: Water collision on west shore & bridge top rail collision
        if (step.id === 16) {
          // On bridge at (21, 14) -> bump bridge top rail at row 12
          const railBump = await moveAxis(page, 'y', 190, { allowStall: true, maxMs: 1100 });
          expect(railBump.stalled).toBe(true);
          expect(railBump.state.player.y).toBeGreaterThanOrEqual(200);
          await moveToPoint(page, tileCenter(21, 14).x, tileCenter(21, 14).y);
        }
        if (step.id === 15) {
          // Near water edge at (14, 6) -> move to (15, 6) and bump lake water at col 16
          await moveToPoint(page, tileCenter(15, 6).x, tileCenter(15, 6).y);
          const waterBump = await moveAxis(page, 'x', 270, { allowStall: true, maxMs: 1100 });
          expect(waterBump.stalled).toBe(true);
          expect(waterBump.state.player.x).toBeLessThanOrEqual(258);
          await moveToPoint(page, tileCenter(14, 6).x, tileCenter(14, 6).y);
        }
      }

      // Check #3: East side of Lake scrolled camera cleanly within bounds
      const lakeEastCam = await assertCameraInBounds(page);
      expect(lakeEastCam.camera.scrollX).toBeGreaterThan(100);

      // Check #8: At 19/26, lake_to_garden gate is locked with friendly hint
      await navigatePath(page, [
        tileCenter(29, 19),
        tileCenter(29, 14),
        tileCenter(36, 14),
        { x: tileCenter(39, 10).x, y: 160, order: 'yx' },
      ]);
      const gardenGateBump = await moveAxis(page, 'x', 662, { allowStall: true, maxMs: 1100 });
      expect(gardenGateBump.stalled).toBe(true);
      expect(gardenGateBump.state.area).toBe('lake');
      await expect(page.getByTestId('gate-banner')).toContainText(
        'Collect 20 letters to open the path to The Cherry Blossom Garden (19/20).'
      );

      // Collect #20 -> 20/26 unlocks lake_to_garden live
      await navigatePath(page, [tileCenter(36, 10), tileCenter(36, 7)]);
      const after20 = await interactWithLetter(page, 20);
      expectedCount += 1;
      expect(after20.collectedCount).toBe(20);
      await expect(page.getByTestId('hud-letter-count')).toHaveText('20/26');

      const lakeUnlocked = await waitForState(
        page,
        (s) => s.areaGates.some((g) => g.id === 'lake_to_garden' && !g.locked),
        'lake_to_garden live unlock at 20 letters'
      );
      expect(lakeUnlocked.unlockedAreas).toEqual(['bedroom', 'meadow', 'lake', 'garden']);

      // Walk through Blossom Gate -> Garden
      await navigatePath(page, [{ x: tileCenter(39, 10).x, y: 160, order: 'yx' }]);
      const enteredGarden = await walkThroughGate(page, 'garden', 'KeyD');
      expect(enteredGarden.area).toBe('garden');
      await expect(page.getByTestId('hud-area-name')).toHaveText('The Cherry Blossom Garden');
      await assertCameraInBounds(page);

      // Check #13 (Non-triggerable before 26/26): Walk up to Gift at 20/26 and attempt interact
      await moveToPoint(page, 288, 170, { order: 'yx' });
      const giftEarly = await waitForState(
        page,
        (s) => s.nearbyTarget?.kind === 'gift',
        'gift nearby at 20/26'
      );
      expect(giftEarly.giftPosition?.interactive).toBe(false);
      await page.keyboard.press('KeyE', { delay: 65 });
      await expect(page.getByTestId('ending-screen')).toBeHidden();
      await expect(page.getByTestId('gate-banner')).toContainText(
        'Collect all 26 letters to open your gift (20/26).'
      );
      await assertCameraInBounds(page);

      // --- AREA 4: THE CHERRY BLOSSOM GARDEN (6 letters: 21..26) ---
      await moveToPoint(page, tileCenter(18, 17).x, tileCenter(18, 17).y, { order: 'yx' });
      for (const step of AREA_LETTER_ROUTES.garden) {
        await navigatePath(page, step.waypoints);
        const st = await interactWithLetter(page, step.id);
        expectedCount += 1;
        expect(st.collectedCount).toBe(expectedCount);
        await expect(page.getByTestId('hud-letter-count')).toHaveText(`${expectedCount}/26`);
        await assertCameraInBounds(page);
      }

      expect(expectedCount).toBe(26);
      await expect(page.getByTestId('hud-letter-count')).toHaveText('26/26');

      // Check #5: Re-interacting with Letter #24 at 26/26 never increments beyond 26
      const rereadAt26 = await interactWithLetter(page, 24, { closeVia: 'button' });
      expect(rereadAt26.collectedCount).toBe(26);
      await expect(page.getByTestId('hud-letter-count')).toHaveText('26/26');

      // Check #13: Trigger Gift beneath Cherry Blossom Tree at 26/26
      await navigatePath(page, [
        tileCenter(28, 13),
        tileCenter(18, 13),
        { x: 288, y: 170, order: 'xy' },
      ]);
      const giftReady = await waitForState(
        page,
        (s) => s.nearbyTarget?.kind === 'gift' && s.giftPosition?.interactive === true,
        'gift interactive at 26/26'
      );
      expect(giftReady.collectedCount).toBe(26);

      await page.keyboard.press('KeyE', { delay: 65 });
      await waitForState(
        page,
        (s) => s.endingWorldPhase === 'animating' || s.endingWorldPhase === 'heart-complete',
        'ending world animation started'
      );

      await expect(page.getByTestId('ending-screen')).toBeVisible({ timeout: 5000 });
      await expect(
        page.getByTestId('ending-heart-letters').locator('button')
      ).toHaveCount(26);
      await expect(page.getByTestId('ending-final-message')).not.toHaveText('');

      // Verify clicking a heart letter node previews that letter
      await page.getByTestId('ending-heart-letters').locator('button').nth(25).click();
      await expect(page.getByTestId('ending-screen')).toContainText('Letter #26 of 26');

      // Check #9: endingCompleted persisted in LocalStorage
      const postEndingSave = await page.evaluate(() =>
        JSON.parse(window.localStorage.getItem('alwcy_save_v1') || 'null')
      );
      expect(postEndingSave.endingCompleted).toBe(true);
      expect(postEndingSave.collectedLetterIds).toHaveLength(26);

      // Check #13: Revisit Collected Letters -> returns to playing in Garden with 26/26
      await page.getByTestId('btn-ending-revisit').click();
      await expect(page.getByTestId('ending-screen')).toBeHidden();
      const revisitState = await waitForState(
        page,
        (s) => s.screen === 'playing' && !s.player.movementPaused,
        'playing after Revisit Collected Letters'
      );
      expect(revisitState.area).toBe('garden');
      expect(revisitState.collectedCount).toBe(26);

      // Reload after endingCompleted=true -> Continue Journey restores playing in Garden (no forced ending loop)
      await page.reload();
      await waitForGameReady(page);
      await expect(page.getByTestId('btn-continue-journey')).toBeVisible();
      const postEndingReload = await continueJourney(page);
      expect(postEndingReload.screen).toBe('playing');
      expect(postEndingReload.area).toBe('garden');
      expect(postEndingReload.collectedCount).toBe(26);
      await expect(page.getByTestId('ending-screen')).toBeHidden();

      // Re-open gift -> trigger ending -> click Restart -> resets cleanly to 0/26 in Bedroom
      await moveToPoint(page, 288, 170, { order: 'yx' });
      await waitForState(
        page,
        (s) => s.nearbyTarget?.kind === 'gift' && s.giftPosition?.interactive === true,
        'gift nearby on revisit'
      );
      // Allow InputController's 150ms post-resume interact cooldown to clear if no movement was needed
      await page.waitForTimeout(200);
      await page.keyboard.press('KeyE', { delay: 65 });
      await expect(page.getByTestId('ending-screen')).toBeVisible({ timeout: 5000 });
      await page.getByTestId('btn-ending-restart').click();
      await expect(page.getByTestId('ending-screen')).toBeHidden();

      const restarted = await waitForState(
        page,
        (s) =>
          s.screen === 'playing' &&
          s.area === 'bedroom' &&
          s.collectedCount === 0 &&
          !s.player.movementPaused,
        'clean restart from ending'
      );
      expect(restarted.collectedLetterIds).toEqual([]);
      await expect(page.getByTestId('hud-letter-count')).toHaveText('0/26');
      await expect(page.getByTestId('hud-area-name')).toHaveText('The Little Bedroom');
    } finally {
      guard.assertNoErrors();
    }
  });

  test('Check #12: Mobile viewport emulation (hasTouch) verifies virtual joystick movement, touch interact button, non-blocking orientation hint, and zero page scroll', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    const guard = attachZeroErrorGuard(page);

    try {
      await page.goto('/');
      await startAdventure(page);

      await expect(page.getByTestId('mobile-controls')).toBeVisible();
      await expect(page.getByTestId('mobile-joystick')).toBeVisible();
      await expect(page.getByTestId('mobile-interact-btn')).toBeVisible();
      await expect(page.getByTestId('orientation-hint')).toBeVisible();

      // Verify zero page scroll
      const scrollBefore = await page.evaluate(() => ({
        x: window.scrollX,
        y: window.scrollY,
      }));
      expect(scrollBefore).toEqual({ x: 0, y: 0 });

      // Orientation hint is non-blocking: dragging joystick works immediately even before dismissing
      const beforeDrag = (await getState(page)).player;
      // Drag joystick toward upper-left (toward Letter #1 at (104, 88) from (192, 128))
      await dragMobileJoystick(page, -32, -16, 1200);

      const afterDrag = (await getState(page)).player;
      expect(afterDrag.x).toBeLessThan(beforeDrag.x - 20);
      expect(afterDrag.y).toBeLessThan(beforeDrag.y - 10);

      // Dismiss orientation hint cleanly
      await page.getByTestId('btn-dismiss-orientation').tap();
      await expect(page.getByTestId('orientation-hint')).toBeHidden();

      // Continue nudging via joystick until Letter #1 (104, 88) is within interact range
      for (let attempt = 0; attempt < 12; attempt += 1) {
        const cur = await getState(page);
        if (cur.nearbyTarget?.kind === 'letter' && cur.nearbyTarget.id === 1) {
          break;
        }
        const target = cur.areaLetters.find((l) => l.id === 1)!;
        const dx = target.x - cur.player.x;
        const dy = target.y - cur.player.y;
        const len = Math.hypot(dx, dy) || 1;
        const joyX = Math.round((dx / len) * 32);
        const joyY = Math.round((dy / len) * 32);
        const holdMs = Math.max(90, Math.min(450, Math.round((len / 72) * 800)));
        await dragMobileJoystick(page, joyX, joyY, holdMs);
      }

      await waitForState(
        page,
        (s) => s.nearbyTarget?.kind === 'letter' && s.nearbyTarget.id === 1,
        'mobile joystick reached Letter #1'
      );

      // Tap mobile interact button to open Letter #1
      await page.getByTestId('mobile-interact-btn').tap();
      await expect(page.getByTestId('letter-popup')).toBeVisible();
      await expect(page.getByTestId('letter-number')).toContainText('Letter #1 of 26');

      // Mobile controls are hidden/disabled while modal is open
      await expect(page.getByTestId('mobile-controls')).toHaveAttribute('aria-hidden', 'true');

      await page.waitForTimeout(185);
      await page.getByTestId('btn-letter-continue').tap();
      await expect(page.getByTestId('letter-popup')).toBeHidden();
      await expect(page.getByTestId('hud-letter-count')).toHaveText('1/26');

      // Verify zero unintended page scroll throughout mobile touch gameplay
      const scrollAfter = await page.evaluate(() => ({
        x: window.scrollX,
        y: window.scrollY,
      }));
      expect(scrollAfter).toEqual({ x: 0, y: 0 });
    } finally {
      guard.assertNoErrors();
      await context.close();
    }
  });

  test('Regression #14a: Main Menu Settings changes persist across reload even when a valid save already exists', async ({
    page,
  }) => {
    const guard = attachZeroErrorGuard(page);
    try {
      await page.goto('/');
      await startAdventure(page);

      // Reload back to Main Menu while a valid journey save exists
      await page.reload();
      await waitForGameReady(page);
      await expect(page.getByTestId('main-menu')).toBeVisible();
      await expect(page.getByTestId('btn-continue-journey')).toBeVisible();

      // Update audio settings from Main Menu
      await page.getByTestId('btn-settings').click();
      await expect(page.getByTestId('settings-modal')).toBeVisible();
      await page.getByTestId('audio-mute-toggle').click();
      await expect(page.getByTestId('audio-mute-toggle')).toHaveText('Muted');
      await page.getByTestId('audio-volume-slider').fill('0.35');
      await page.getByTestId('btn-close-settings').click();
      await expect(page.getByTestId('settings-modal')).toBeHidden();

      // Reload without clicking Continue Journey and verify Main Menu settings were not clobbered
      await page.reload();
      const reloaded = await waitForGameReady(page);
      expect(reloaded.screen).toBe('menu');
      expect(reloaded.audio.muted).toBe(true);
      expect(reloaded.audio.volume).toBeCloseTo(0.35, 2);

      const stored = await page.evaluate(() => ({
        audio: JSON.parse(window.localStorage.getItem('alwcy_audio_v1') || 'null'),
        saveAudio: JSON.parse(window.localStorage.getItem('alwcy_save_v1') || 'null')?.audio,
      }));
      expect(stored.audio).toEqual({ muted: true, volume: 0.35 });
      expect(stored.saveAudio).toEqual({ muted: true, volume: 0.35 });
    } finally {
      guard.assertNoErrors();
    }
  });

  test('Regression #14b & #11: Playing Settings changes survive movement persistence, reload, and Start Over reset', async ({
    page,
  }) => {
    const guard = attachZeroErrorGuard(page);
    try {
      await page.goto('/');
      await startAdventure(page);

      // Update audio settings while actively playing
      await page.getByTestId('btn-settings').click();
      await expect(page.getByTestId('settings-modal')).toBeVisible();
      await page.getByTestId('audio-mute-toggle').click();
      await expect(page.getByTestId('audio-mute-toggle')).toHaveText('Muted');
      await page.getByTestId('audio-volume-slider').fill('0.25');
      await page.getByTestId('btn-close-settings').click();
      await expect(page.getByTestId('settings-modal')).toBeHidden();

      // Walk >= 500ms so WorldScene.syncPositionPersistence() and flushPositionSave() run
      await holdKey(page, 'KeyD', 550);
      await waitForState(page, (s) => !s.player.moving, 'player settled after walk');

      const postWalkStored = await page.evaluate(() => ({
        audio: JSON.parse(window.localStorage.getItem('alwcy_audio_v1') || 'null'),
        saveAudio: JSON.parse(window.localStorage.getItem('alwcy_save_v1') || 'null')?.audio,
      }));
      expect(postWalkStored.audio).toEqual({ muted: true, volume: 0.25 });
      expect(postWalkStored.saveAudio).toEqual({ muted: true, volume: 0.25 });

      // Reload and confirm audio preferences persisted
      await page.reload();
      const reloaded = await waitForGameReady(page);
      expect(reloaded.audio.muted).toBe(true);
      expect(reloaded.audio.volume).toBeCloseTo(0.25, 2);

      const postReloadStored = await page.evaluate(() => ({
        audio: JSON.parse(window.localStorage.getItem('alwcy_audio_v1') || 'null'),
        saveAudio: JSON.parse(window.localStorage.getItem('alwcy_save_v1') || 'null')?.audio,
      }));
      expect(postReloadStored.audio).toEqual({ muted: true, volume: 0.25 });
      expect(postReloadStored.saveAudio).toEqual({ muted: true, volume: 0.25 });

      // Continue Journey -> Start Over must preserve customized audio settings
      const resumed = await continueJourney(page);
      expect(resumed.audio.muted).toBe(true);
      expect(resumed.audio.volume).toBeCloseTo(0.25, 2);

      await page.getByTestId('btn-start-over').click();
      await expect(page.getByTestId('confirm-dialog')).toBeVisible();
      await page.getByTestId('btn-confirm-start-over').click();
      await expect(page.getByTestId('confirm-dialog')).toBeHidden();

      const resetState = await waitForState(
        page,
        (s) => s.area === 'bedroom' && s.collectedCount === 0 && !s.player.movementPaused,
        'reset after Start Over confirm'
      );
      expect(resetState.audio.muted).toBe(true);
      expect(resetState.audio.volume).toBeCloseTo(0.25, 2);

      const postResetStored = await page.evaluate(() => ({
        audio: JSON.parse(window.localStorage.getItem('alwcy_audio_v1') || 'null'),
        saveAudio: JSON.parse(window.localStorage.getItem('alwcy_save_v1') || 'null')?.audio,
      }));
      expect(postResetStored.audio).toEqual({ muted: true, volume: 0.25 });
      expect(postResetStored.saveAudio).toEqual({ muted: true, volume: 0.25 });

      await page.getByTestId('btn-settings').click();
      await expect(page.getByTestId('audio-mute-toggle')).toHaveText('Muted');
      await expect(page.getByTestId('audio-volume-slider')).toHaveValue('0.25');
      await page.getByTestId('btn-close-settings').click();
    } finally {
      guard.assertNoErrors();
    }
  });
});
