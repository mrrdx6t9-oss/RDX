# Pico’s Adventure v0.6.1

Extract P3-Adventure beside P1-Wardrobe and P2-Skills. Open index.html directly or use WebStorm’s Open in Browser. No install or network connection required. Keep assets.js and assets/ alongside game.js. Use landscape on phones.

## Play

Move with WASD, arrows or drag. Pico aims and shoots automatically. Press Space or tap Grenade to clear bullets and deal area damage. Shift or Dash gives brief invulnerability. Move before dashing to set direction. Press P, Escape or the pause icon. Enter resumes or retries. Sound can be muted.

- Blitz starts on Sunshine Highway. Chomper arrives after 29 seconds. Beat him or score as much as possible before the 45-second cutoff.
- Adventure has ten highways. Defeat each boss to progress. A checkpoint retry after defeat restarts the current level with the score saved at level entry.
- Endless Survival cycles all ten levels with faster waves until health runs out.

Health pickups restore 20 or 35 HP. Armour absorbs hits first. Temporary weapons replace one another. Boosts can overlap. Kills within three seconds build a combo. Damage resets it. Best scores are local to the browser and mode when storage is available.

## Development

game.js handles simulation, rendering and controls. assets.js maps identifiers to optimized WebP versions of the source artwork. The animated layers and individual pose frames replace duplicate flattened previews and sheets. Sound effects use Web Audio. No external libraries.

Prototype limitations include simplified boss attack patterns and static enemy poses animated by movement. Difficulty and frame rate need testing on the target hardware. AI-assisted artwork and code.

## Version 0.2
Adventure awards up to 450 combat and pickup points per highway, 500 per boss and an extra 1500 for Null Pico. Maximum 11000. Checkpoints restore the score on entry. Blitz and Endless retain their own scoring.
Move away from dashed aim markers before enemies fire. Side attackers enter alternately. Starting on highway 2, marked strips warn of periodic environmental damage. Get clear or use shield or dash. The blizzard slows movement. Null Pico restores 30 HP and refreshes dash on arrival, then increases volley frequency at two health thresholds.
Version 0.3 changes Adventure approach times to 7, 10, 12 and 15 seconds in groups of 3, 3, 3 and 1. Bosses remain untimed. Points for regular enemies and pickups scale with the shorter approach. The HUD counts down to each boss.

## Version 0.4 — Visual polish
- Desert Outlaws: fully illustrated original cactus bandit sidekick. The new transparent WebP uses the existing cartoon art direction and is mirrored to face inward.
- Frostbite Pass: moving multi-depth flurries, swirling ice-white gusts, frozen lane veins, readable boundaries and a countdown plate. Other weather effects use the highway's existing palette and distinct visual motifs.
- Boss attacks: wide winged energy bolts with trails and a solid four-prong reticle. Sidekicks: compact gold darts and diamond reticles. Regular enemies: round pellets and light dashed warnings. Distinct boss/sidekick firing tones.
- No changes to movement, weapon damage, projectile trajectories, collision radius, hazard timing/damage, scoring or the 7/10/12/15-second approach schedule. The darker arcade HUD and original scenery remain unchanged.
- See QA-REPORT.md for verified checks and remaining manual playtests.

## Version 0.5
Each highway now has dedicated flank artwork. The cactus returns alongside nine new illustrated sidekicks. Their gold darts retain the existing damage and timing. The nine environmental hazards on highways 2–10 have individual artwork and animation. The HUD shows time until activation and then remaining duration. The two illuminated boundaries define the damaging lane throughout its active phase. The first highway remains hazard-free. New artwork was generated using the cactus as a style reference and packaged locally.

## Version 0.6
Pico, his held weapon, enemies and bosses are 8% smaller. Boss and sidekick projectiles are 16% shorter and 5% narrower. Round pellets are 8% smaller. Incoming hits use a 36 px center distance instead of 39 px. Enemy contact distance scales with the sprites. Auto-fire retains its previous target tolerance. Enemy speed, fire rate, damage, stage timing and scoring rules stay unchanged.
Version 0.6.1 reduces boss projectile artwork and trails by another 10% on both axes. Collision distances and game balance remain unchanged.
