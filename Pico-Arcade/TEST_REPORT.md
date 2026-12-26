# Wardrobe audit · 2026-12-23

## Reproduction and results

Windows, Node v24.22.1, Python 3.11.9. Run the commands in [README.md](README.md) from the repository root.

Both imported commands failed with ENOENT from the root. Inside P1-Wardrobe the original logic checks passed and the unseeded simulation reported 105/120 in range. Its inner clock did not control the game, and its middle sample was the upper middle value. Do not use that result for balance comparisons.

After fixing paths and clock scope, **node P1-Wardrobe/test.cjs passed**. Coverage includes 100 playable openings, 49 cells, exact shape membership, four Nova orientations, edge blasts, both Bolts, square Fireflies, both five-in-line directions, all five Firefly pairings, double Prism, Bolt and Bomb pairs, and 250 legal swaps with no pending matches. The dead-board fixture returns to playable state via assistance. It does not force the fallback reseed branch.

The stub clock verifies a hint after 2,001 ms, ten pause cycles with one scheduled frame on resume, active at 44,999 ms and finished at 45,000 ms, keyboard swapping, high-score write and restart during an unresolved move. A double Prism with near-complete gear and 20 competing inputs awarded the completion bonus once. A direct 60-point award produced 1,760 then 60, including no repeat after expiry. A 49-cell clear contributed 1,960 raw at 4,999 ms and 980 at 5,000 ms. The taper remains in effect.

| Simulation seed | Rounds | Min | Median | Max | 2,000–5,000 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2026 (default) | 120 | 1,180 | 4,280 | 4,887 | 109 |
| 2027 | 120 | 1,215 | 4,228.5 | 4,886 | 107 |

These are synthetic scores. The simulator takes 12–24 moves over 44 simulated seconds, samples from the first six legal moves and collapses animation delays. Both runners evaluate the game with stub DOM APIs. The logic suite still uses random openings. First-clear checks depend on microtask ordering. Human balance, all possible cascades and every special pairing remain unproven.

## Browser observations

- Air IDE Browser measured an initial 844×390 landscape board bottom near 507 px and Play bottom near 567 px. After CSS changes, Chrome measured 378 and 330 px. Chrome document dimensions matched 844×390, 390×844 and 1366×768. The active portrait board ended near 705 px. Desktop and mobile had 49 cells.
- Chrome DevTools clicked Play and sent P, Space, ArrowRight and Enter. Pause showed Resume. Space selected cell 24. Automated PointerEvents for mouse clicks, mouse drags, touch taps and touch drags on legal moves all scored. These were synthetic events in Chrome, with mobile emulation and desktop runs. Physical fingers and native pointer capture outside the board need device testing.
- Observed idle hints, increasing gear counts, a running AudioContext, timeout at 0:00, 375 stored in localStorage, Play again with zero points and 375 retained after reload. Sound quality and audible playback were not verified. Final localhost reload produced no console messages.
- A loaded localhost session scored while offline. Changing device emulation while offline lost the page in an earlier attempt. No hosted offline reload guarantee. Reloading the local file offline worked and a move scored 60. After settling plus 700 ms, no transient effect elements remained. No heap soak or proof of leak freedom. Event handlers are installed at script load.

## Frame samples

Four legal swaps per sample. Each interval is between requestAnimationFrame timestamps. The rate describes callback cadence, not guaranteed GPU presentations.

| Run | Intervals | Elapsed | Rate/s | p95 gap | Worst gap |
| --- | ---: | ---: | ---: | ---: | ---: |
| 390×844 emulation with trace before final rendering edits | 166 | 3,266.9 ms | 50.8 | 33.4 ms | 133.3 ms |
| 1366×768 offline desktop after edits | 117 | 1,949.7 ms | 60.0 | 16.8 ms | 16.8 ms |

Different boards, trace overhead and viewports prevent an optimization comparison. Repeat on physical phones and booth hardware, including effect-heavy cascades, before claiming sustained 60 FPS.
