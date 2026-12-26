# Devpost submission draft — Pico Arcade

**Category:** 3 — Event Mini Game
**Creator:** Ritam Bag · RDX Game Studios
**Deadline:** 12 January 2027, 11 AM PST / 13 January 2027, 12:30 AM IST
**Repository:** [Insert published GitHub URL]
**Playable demo:** [Insert verified production URL]
**Video:** [Insert public YouTube URL, under 3 minutes]
**Optional AI workflow:** [Insert public repository link to AI_SHOWCASE.md]

## Elevator pitch

Three fast arcade challenges, one original Himalayan red panda, and a local
leaderboard for friendly esports-booth competition.

## Inspiration and approach

I wanted a booth game that gives both experienced gamers and first-time visitors
something they can play immediately. Pico Arcade combines short equipment
matching, reflex challenges and a scrolling shooter around Pico, an original
Himalayan red panda. The lobby lets players pick their challenge without an
account or installation. Wardrobe, Skills and Blitz are 45-second activities;
Adventure and Endless offer longer optional sessions.

## What it does

- Wardrobe: a 7×7 match-three challenge featuring special combinations,
  equipment collection and Overdrive.
- Skills: three-lane reaction play emphasizing target identification, accuracy
  and restraint around safe hosts.
- Adventure: auto-fire shooter with movement, dash and grenade controls,
  ten themed highways, bosses, hazards, and three modes.
- Local leaderboard: five separate score categories with top-five rankings,
  player display names and a second-screen live tournament display. Completed
  scores stay on the browser; there is no internet-dependent backend.

## Methodology and booth readiness

The arcade uses plain HTML, CSS and JavaScript. Each game is kept modular and
loaded into its own iframe only when selected. Returning to the lobby removes
the active game. Completed rounds send scores to the launcher, which records
them separately by challenge/mode. The display reads the browser's local storage
and updates on changes. Asset files are bundled locally, allowing the game to
run from a local web server without Wi-Fi. The short modes are intended to
keep queues moving; longer modes remain optional.

## How I used JetBrains

WebStorm was used as the project IDE. The original development log documents
the work with JetBrains Air and OpenAI Codex: import preservation, deterministic
simulation correction, input and timing fixes, responsive layout measurements,
and integration of the three games into a shared arcade. See DEVELOPMENT_LOG.md,
TEST_REPORT.md and AI_SHOWCASE.md for the actual recorded evidence and limits.
The subsequent release-preparation changes were made separately in ChatGPT;
do not represent those changes as verified WebStorm work.

## What I learned and challenges

Keeping gameplay engines independent made it possible to build a shared lobby
without rewriting their mechanics. The earlier WebStorm audit found a faulty
simulation clock and asynchronous input issues, which were corrected and
documented. Different scoring scales required separate rankings. Making a
second display update locally helps support event-booth competition without a
backend.

## Before submitting

- [ ] Confirm original creation dates and any significant updates in the contest
  window that started 17 November 2026; the repository import dates alone do not
  establish original creation.
- [ ] Verify all assets and code can be published under the authorized license.
- [ ] Review repository history for private material.
- [ ] Publish open-source repo; confirm license detection and complete assets.
- [ ] Publish and verify unrestricted demo.
- [ ] Test using a physical phone and booth display; try repeated real rounds.
- [ ] Record and upload a public YouTube video under 3 minutes; avoid unlicensed music.
- [ ] Replace all placeholder links, review claims, and submit via Devpost.

## Suggested 2:45 video recording plan

- 0:00–0:15: Lobby, choose game, explain quick booth rounds.
- 0:15–0:45: Wardrobe matching, special combo, actual score finish.
- 0:45–1:15: Skills targets, avoid hosts, power-ups and final score.
- 1:15–1:55: Adventure Blitz, dodge, dash, grenades and a boss; show other modes.
- 1:55–2:20: Name change, completed-round score update, separate monitor display.
- 2:20–2:45: WebStorm/Air evidence, tests and local offline setup; show demo/repo URL.

Use real captures and honest edits of gameplay; don't claim physical-device
or sustained performance metrics that you have not measured.

## Official links

- https://cloud9.devpost.com/
- https://cloud9.devpost.com/details/submission-specifics
- https://cloud9.devpost.com/rules
