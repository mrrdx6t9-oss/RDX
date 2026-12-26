# Release verification — 26 December 2026

## Independently executed in the ChatGPT workspace

| Check | Result |
|---|---|
| `npm test` — all three existing Node game suites | Pass |
| Wardrobe simulation seed 2026 | 109/120 in 2,000–5,000; median 4,280 |
| Wardrobe simulation seed 2027 | 107/120 in 2,000–5,000; median 4,228.5 |
| Skills simulated accuracy fixtures | 100/100 survived at each tested accuracy |
| Adventure tests | Pass; 179 manifest assets, Blitz timing, input, damage, buffs, weapons, checkpoint, 10 bosses, scoring and Endless rollover |
| New launcher/display logic fixtures | Pass — five message score routes, source and score validation, top-five sorting, abort, storage event, malformed data, safe nickname text rendering |
| `npm run build` | Pass |
| Local HTTP delivery of built site | 253/253 runtime files returned HTTP 200 with matching byte lengths |
| Asset manifests | All referenced files in both canvas-game manifests present |
| Preservation | 253 non-index original game files byte-identical to input ZIP; game engines and art unchanged |

The new launcher test uses mock DOM and storage APIs, not a real browser.
The browser smoke test was attempted but could not start because the workspace
Chromium wrapper referred to a missing browser binary. The supplied Playwright
test can be run on a machine with Chromium. Do not treat it as passed yet.

## Remaining verification before actual submission

- Run the optional browser integration test and test the actual booth hardware:
  desktop, physical phone, navigation, full-screen second monitor, repeated
  natural rounds, score updates and audio.
- Test the production Vercel URL after deployment, in a signed-out browser.
- The second display reads same-browser local scores. There is no cross-device
  sync, backend, anti-cheat or hosted offline reload guarantee.
- Review Git history before public push; original Git history was not audited.
- Confirm original creation dates and complete all Devpost submission links.
- The project owner approved MIT licensing; original source and asset rights
  were not independently adjudicated.
- Earlier WebStorm observations remain in TEST_REPORT.md and the game folders;
  they have not been represented as tests performed in this release-preparation
  workspace.
