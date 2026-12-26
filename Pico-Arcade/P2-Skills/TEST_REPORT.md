# Pico’s Skills v0.2 checkpoint

The supplied v0.1 files were untracked. This checkpoint adds P2 locally. WebStorm with JetBrains Air and OpenAI Codex ran Node v24.22.1 and Chrome DevTools on the local HTML file. Artwork, scoring constants and difficulty settings are unchanged.

## Corrections

- Chrome reproduced a lost combo after a three-second pause. The pause advanced the animation clock by 3.008 seconds. Gameplay time now freezes.
- A simulated 500 ms frame delay plus about 50 ms of playback deducted only 133 ms. The loop now accounts for elapsed play time in steps of at most 100 ms and checks time before accepting input.
- Frost now slows the portion of the last step before expiration. All powers clear at six seconds within floating-point tolerance.
- Pointer release now checks the final swipe segment. Cancellation, lost capture and round end clear the gesture. Secondary buttons cannot attack.

## Automated checks

Run `node P2-Skills/test.cjs` from the repository root. The Node VM uses a simulated clock, stub DOM and seeded random stream. Passed arena order uniqueness and 15-second transitions, decreasing spawn intervals and target lifetimes, 45-second timeout, two-hit kills, harmless Scruff, armed misses, host penalty and score floor, both healing amounts and HP cap, four powers and expiry, combo growth and timeout, early death, restart, stored best, lane keys and swipe reversal. Forced streak scoring exceeded 5,000.

| Target success probability | Rounds | Min | Median | Max | In 2,000–5,000 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 80% | 100 | 2,010 | 2,970 | 3,950 | 100 |
| 95% | 100 | 3,385 | 4,245 | 4,770 | 100 |
| 100% | 100 | 4,700 | 4,700 | 4,800 | 100 |

Seed 2026. The player skips hosts and attacks at y ≤ 525 in 50 ms steps, immediately repeating successful hits when needed. All 300 survived. This optimistic model cannot establish beginner scores or human difficulty.

## Browser results

- Chrome decoded 56 images. No console errors observed. Web Audio reached running state. Sound quality was not assessed.
- Desktop 1366×768 and emulated 390×844 and 844×390 layouts fit the document. Synthetic mouse and touch taps plus release strokes scored 125 across two enemies. Clock tap paused. Effects, targets and trail cleared after 800 ms with spawning disabled.
- Desktop and portrait samples each recorded 210 animation callback intervals over 3,499.6 ms, approximately 60/s. The 95th percentile gaps were 16.8 and 16.9 ms respectively.
- A scripted landscape round using keyboard events traversed three arenas and all four powers. Observed end at 45.046 s, 2,703 callbacks, 4,900 points, 100 HP and peak combo 42. Enter restarted at zero. Best survived reload.
- After 100 forced finish, restart and pause cycles, DOM count went from 21 to 19 with no retained trail or effects. This checks visible accumulation only. Heap profiling, physical touch, subjective hitbox fairness and sustained frame presentation on booth hardware remain unverified.
