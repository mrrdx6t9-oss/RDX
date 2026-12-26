# Pico Arcade

Ritam Bag · RDX Game Studios · HTML5 · Cloud9 × JetBrains Sky’s the Limit Hackathon 2026

Choose a game from the shared menu. Play a 45-second round of Wardrobe or Skills, or pick Blitz, Adventure or Endless Survival in Pico’s Adventure.

## Play

Run the launcher from the project root with Python 3. Use the same address and port each time to keep local records.

```sh
python -m http.server 8766 --bind 127.0.0.1
```

Open [Pico Arcade](http://127.0.0.1:8766/). No build or internet connection required. Click a card or use the arrow keys and Enter. **Main menu** exits the game immediately and discards any unfinished round.

Select **Player 1** to set a display name before playing. **Leaderboard** shows the best five completed rounds per game or Adventure mode, including repeat players. Scores stay in this browser. Refreshing resets the active name. The launcher imports existing bests from this origin on first use. Direct game launches still work independently.

- **[Pico’s Skills](P2-Skills/README.md)** — Slash enemies twice, spare hosts and collect power-ups.
- **[Pico’s Adventure](P3-Adventure/README.md)** — Move to dodge, auto-fire at enemies and use dash and grenades. Landscape works best on phones.

## Pico’s Wardrobe

Swap adjacent equipment on a 7×7 board. Collect six of each type for 1,700 points once and five seconds of Overdrive.

Click or tap neighbours, drag towards an adjacent tile, or use arrows and Space or Enter followed by a direction. P pauses and resumes. Play again starts a new round after timeout.

| Pattern | Result |
| --- | --- |
| Three in line | Clear matched items |
| Four in line | Thunder Bolt along the line |
| 2×2 square | Mechanical Firefly seeks missing gear |
| L or T | Nova Bomb with a clipped 3×3 blast |
| Five in line | Multicolour Prism Orb clears the swapped colour |

Match the base equipment to trigger a special or swap specials together. Two orbs clear the board. Lines take priority over overlapping squares.

## Test

```sh
node P1-Wardrobe/test.cjs
node P1-Wardrobe/simulate.cjs
node P1-Wardrobe/simulate.cjs 2027
node P2-Skills/test.cjs
node P3-Adventure/test.cjs
```

See [test evidence](TEST_REPORT.md), [scope and submission checklist](PROJECT_CONTEXT.md), [development log](DEVELOPMENT_LOG.md) and [AI workflow](AI_SHOWCASE.md). The [v0.4 notes](P1-Wardrobe/README.md) describe the import. License selection is complete; publication is pending.

## Booth display and deployment

Open **Leaderboard → Open booth display** to show five live top-score panels
on a second monitor. Use the same browser profile and server address. For
local operation, your computer does not need an internet connection.

Use `npm test` to run the original engine suites plus launcher logic fixtures.
Use `npm run build` to create a hosting-ready `dist/` directory. No npm
dependencies or API keys are required.

- [Deployment and booth setup](DEPLOYMENT.md)
- [Devpost draft and video plan](SUBMISSION.md)
- [Credits and MIT license](CREDITS.md)
- [Release verification](RELEASE_QA.md)

The MIT license is now included. The public repository, production URL and
public demonstration video are still to be created.

## GitHub checkout

The Git repository includes a lossless pack for smaller sprites to accelerate publication. Run `npm run restore-assets` once after cloning before serving the source directly. `npm test` and `npm run build` also restore and SHA-256-check each packed asset automatically. All sprite bytes and runtime paths remain the same as the WebStorm release. The original release ZIP still contains every asset as a separate file.
