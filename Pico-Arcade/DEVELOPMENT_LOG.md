# Development log

## 2026-12-23 · Import

Ritam supplied the ChatGPT-assisted v0.4 prototype. Inspected HTML, CSS, JS, both PNGs, both Node scripts, notes and WebStorm files. Initialized local Git and captured the unchanged prototype, portable module files and ignore rules in 179425e. The drive does not report ownership to Git. Commands used a per-invocation safe.directory setting for this root only.

## 2026-12-23 · WebStorm, JetBrains Air and OpenAI Codex

- Reproduced root-level test failures. Resolved game.js relative to each runner, moved the simulated clock into the game’s scope and seeded the simulation.
- Retained v0.4 scoring. Added timing, concurrent input, special blast and restart assertions.
- The previous one-move buffer could apply old coordinates after gravity. Ignore board input during resolution, track pointer identity and reject invalid edges. P remains available during resolution.
- Cancel pending frames on pause, finish and reset. Clear gestures and transient effects between rounds. Avoid redundant gear reconstruction and text writes. Scale the timer bar without changing its layout width.
- Measured landscape clipping and added short-screen CSS. Suppressed a missing favicon request with an empty data icon.
- Recorded evidence and limits in [TEST_REPORT.md](TEST_REPORT.md). Both original PNGs and the imported notes remain intact.

## 2026-12-23 · P1 v0.4 stable checkpoint

JetBrains Air and Codex reran the Node suite against e3469d0. All checks passed, including 100 openings, 250 legal swaps, special shapes and combinations, the once-only 1,700 bonus, five-second raw Overdrive and restart during a pending swap.

Seed 2026 produced 109/120 scores in range with a median of 4,280. Seed 2027 produced 107/120 with a median of 4,228.5. No critical issues surfaced. This checkpoint added AGENTS.md and updated this log only. Browser and device checks were not repeated.

## 2026-12-24 · Unified launcher

WebStorm, JetBrains Air and Codex connected the three games through a shared local menu. CSS crops the three poses from the supplied Wardrobe sheet. Each game reports its existing final score to the parent page. The launcher keeps the five highest completed rounds per game or Adventure mode.

All three Node suites and the default Wardrobe simulation passed. Chrome DevTools exercised the launcher at 1366×768 and 390×844 with scripted short rounds and forced finishes. All five boards received the expected scores and names. At 844×390, injected leaderboard fixtures verified sorting, the five-entry limit and persistence after reload. Test storage was restored. Keyboard launch, reload and menu return passed. Exiting an active 60-point Wardrobe round removed its frame and left scores unchanged. Physical mobile testing remains open.

## 2026-12-26 · Release preparation (ChatGPT workspace)

Received a ZIP of the full WebStorm project. The owner confirmed MIT licensing.
Added a separate, read-only live booth leaderboard using same-origin browser
storage, a dependency-free static deployment build, deployment instructions,
credits and submission draft. The three gameplay engines and their assets were
preserved; the only individual game HTML edits added blank favicons to P2/P3.
See RELEASE_QA.md for independently run tests, limitations and remaining work.
The original Git database and private IDE workspace files are not included in
the release ZIP; apply it on top of the original WebStorm repository to keep
its authentic history.
