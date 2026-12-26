# Pico’s Adventure v0.6.2 checkpoint

The imported README identifies v0.6.1. QA-REPORT.md came with that folder. This report covers the subsequent WebStorm, JetBrains Air and Codex checks. Gameplay constants, scoring rules and supplied artwork remain unchanged.

## Fixes and regressions

- A grenade-killed enemy could still deal contact damage before removal. The Chrome fixture left 84 HP before the fix and 100 after it.
- A lethal storm tick could be undone by an apple in the same update. Chrome previously continued at 20 HP. It now ends at zero.
- The loop discarded frame time beyond 150 ms. With a simulated 500 ms delay plus roughly 100 ms of playback, Chrome advanced 0.267 s before the fix and 0.612 s after. Elapsed active time now runs in steps of at most 1/60 s. Pauses exclude elapsed time.
- Checkpoint retries now reset leftover weapon cooldown, grenade feedback and movement direction. Pointer capture loss releases steering. Secondary clicks no longer trigger controls.

## Automated verification

Run `node P3-Adventure/test.cjs` from the repository root. Node v24.22.1 passed with a stub DOM and clock. The suite covers all 179 asset paths, Blitz boss arrival at 29 s, timeout at 45 s, pause, controls, combo expiry, armour, healing, dash protection, buffs, nine weapons, incoming hits at 35.99 versus 36 pixels, checkpoint restoration and mode-specific bests.

All ten Adventure approaches passed the 7/7/7/10/10/10/12/12/12/15-second schedule. Forced boss defeats and capped combat awards produced exactly 11,000 points. Endless advanced from highway ten to wave eleven. Tests isolate timed events from unrelated spawns. These results do not measure human difficulty.

## Chrome verification

- Desktop 1366×768 loaded all 179 WebP images. Enter started Blitz. Auto-fire cleared the boss, scoring 3,485 with 39 HP. The best persisted across reload. Web Audio reported running.
- The desktop frame sample counted 2,311 callbacks over 39.18 seconds, about 59/s. The 95th percentile gap was 16.8 ms and the longest was 400 ms. Sustained 60 FPS is unproven.
- Rendered 30 scripted Canvas scenes across ten highways with no hazard, warning and active fixtures. Highway one intentionally ignores hazards.
- Emulated 844×390 landscape. Synthetic touch and mouse drags moved Pico in opposite directions. Dash started cooldown, grenade count dropped from three to two, and the pause icon froze time for a 300 ms check. Enter resumed Adventure. No console errors observed.

Physical touch, audible playback, long-session memory use and a full human Adventure run remain unverified.
