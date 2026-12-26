# Deploy Pico Arcade

## Keep your WebStorm development history

The release ZIP contains source, art, tests, documentation and three portable
WebStorm module files. It deliberately omits the original .git database, private
IDE workspace settings, generated dist directory and account credentials.

1. Back up your existing Pico-Arcade project. Extract the ZIP somewhere temporary.
2. Copy the contents of the extracted Pico-Arcade folder into your existing project
   root (the folder with index.html), replacing matching files. Keep your original
   .git folder and existing tags/history. Do not initialize a second repository
   if the original is already under Git.
3. In the WebStorm terminal, run:

   ```sh
   npm test
   npm run build
   python -m http.server 8766 --bind 127.0.0.1 --directory dist
   ```

   Visit http://127.0.0.1:8766/ and try every challenge. The browser ranking is
   address-specific; use the same port throughout the booth.

## Publish source on GitHub

Review the repository before pushing. Confirm that old Git history contains no
credentials, private material or unlicensed assets. The supplied MIT license
was authorized by the project owner for this release. Keep the original history
where safe; never force-push an unrelated repository.

Create a new **public** GitHub repository named `Pico-Arcade` without initializing
it with new files. In WebStorm's terminal, run:

```sh
git status
git add .
git diff --cached --stat
git commit -m "Prepare Pico Arcade for hackathon deployment"
git branch -M main
git remote -v
```

If there is no origin, add your actual repository URL:

```sh
git remote add origin https://github.com/YOUR_USERNAME/Pico-Arcade.git
git push -u origin main
```

If origin is already configured, verify it points at your intended repository
and push there rather than overwriting it blindly. GitHub's About area should
recognize the root MIT license after publication.

## Deploy on Vercel

1. Visit https://vercel.com/new and import the public GitHub repository.
2. Select **Other** framework; root directory = repository root.
3. The included vercel.json specifies build command `npm run build`, output
   `dist`, and no dependency installation. No environment variables are needed.
   If the UI requires overrides, use the same settings.
4. Deploy and verify the actual production URL in a signed-out/private browser.
5. Verify all three games load, all five scoreboards receive completed rounds,
   and returning to the menu disposes the previous game.
6. Keep the production site publicly accessible and free through judging.
   Do not enable authentication, ads, paywalls or deployment protection.

The build copies only runtime HTML, JavaScript, CSS, SVG and game art into dist.
Tests, docs, private IDE settings and source-control metadata are not served.

Hosting guide: https://vercel.com/docs/builds/configure-a-build

## Booth setup

- For reliable offline operation, run the local Python server above on the
  booth PC. Internet is not required for gameplay or the local leaderboard.
- Open the arcade, click **Leaderboard**, then **Open booth display**.
- Move the new window/tab to a second monitor and enable full screen.
- Both windows must use the same browser profile, origin and port. The display
  updates after completed rounds via browser storage; this is not a global
  multiplayer leaderboard and does not synchronize separate computers.
- Set a new player name in the lobby before each session. Returning to Main menu
  discards an unfinished round, but retains completed scores.
- Use 45-second Wardrobe, Skills and Blitz for queues. Longer Adventure and Endless
  are optional for visitors who have more time.
- Physical touch and full-length live play on the actual booth hardware still
  require testing. A hosted reload without Wi-Fi is not guaranteed.

## Optional integration test

Run locally with Python and Playwright installed:

```sh
python -m pip install playwright
python -m playwright install chromium
python scripts/browser_smoke.py
```

The script launches the generated static build, checks the real iframe messaging
paths using forced finish fixtures, and verifies the second display and handoff.
It is not a substitute for physical device testing or natural gameplay timing.

## GitHub checkout asset restoration

For a fresh published checkout, run `npm run restore-assets` before serving the unbuilt project root. The static build and test scripts restore the lossless sprite pack automatically. This is only a Git transfer packaging change; the source archive supplied to Ritam retains the original unpacked files.
