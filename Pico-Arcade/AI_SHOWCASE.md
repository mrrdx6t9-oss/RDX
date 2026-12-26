# AI workflow story — local draft

Ritam Bag supplied the locked mascot, Spiky palette direction, scoring targets and development boundaries. The v0.4 notes credit ChatGPT with prototype assistance and character concepts. The original conversation and exact effort are outside this record.

## What changed inside WebStorm

Ritam asked OpenAI Codex through JetBrains Air to preserve the import, audit P1 and produce reproducible evidence. Codex inspected the files and recorded the import as 179425e before editing gameplay. Air’s IDE Browser exposed landscape clipping. Chrome DevTools supplied separate viewport measurements, input checks and frame samples.

One misleading result came from a passing simulation. Its clock was declared inside the calling function, while game functions read the outer clock. The intended 44-second schedule never controlled scoring. Moving the clock and adding a seed made runs comparable. A boundary test now checks the first clear at 4,999 and 5,000 ms.

A second decision concerned double scoring. The existing taper operates after the multiplier. Codex kept this ordering because changing displayed gains would affect balance. Ritam retains that decision.

[The report](TEST_REPORT.md) distinguishes simulated play, browser observations and untested hardware. This draft documents the audit only. No time savings or public demonstration are claimed.

## Release preparation (26 December)

A separate ChatGPT workspace pass added the local second-screen leaderboard,
static deployment configuration and submission documentation. This pass is
distinct from the earlier authenticated WebStorm/Air work. The release tests
and remaining manual testing are described in RELEASE_QA.md.
