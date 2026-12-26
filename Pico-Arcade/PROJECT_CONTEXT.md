# Project context

Ritam Bag, RDX Game Studios. Category 3 — Event Mini Game. The shared launcher connects Wardrobe, Skills and Adventure. Pico is the original Himalayan red panda. Preserve his locked design, artwork and palette inspired by Ritam’s Spiky Python algorithm.

## Launcher

The root menu loads only the selected game in an iframe. Returning removes it. Each game reports completed scores to the launcher, which stores five local rankings under `picoArcade.ranks.v1`. Wardrobe, Skills, Blitz, Adventure and Endless use separate score scales. The original games retain their own best-score storage.

## Wardrobe architecture and scoring

HTML defines panels and one native dialog. CSS sizes a grid of 49 persistent cells. Plain JavaScript manages a flat array, inline SVG, asynchronous swaps and cascades, Web Animations, Web Audio and a requestAnimationFrame clock. A round identifier invalidates stale work. The tracker and latest pickup badge show gear progress. Full costume layers remain future work.

Each clear earns 20 per unique cell plus shape and gear rewards. Chains scale by 0.25 per step up to 3×. Overdrive doubles raw points for 5,000 ms after the completing clear. Ordinary points taper logarithmically above 2,100 raw with no hard cap. Displayed gains can therefore be less than double. The separate 500 + 1,200 bypasses the taper. The nonzero Overdrive deadline records completion until reset. Normal target 2,000–5,000. Discuss any balance change first.

## Submission planning

The [brief](https://cloud9.devpost.com/) lists January 12, 2027 at 11 am PST, equivalent to January 13 at 00:30 IST. GRID is optional. Review [submission specifics](https://cloud9.devpost.com/details/submission-specifics) and [official rules](https://cloud9.devpost.com/rules) before submitting.

- Document creation dates. If the project predates November 17, 2026 at 11 am Pacific, significant user-facing updates are required during the submission period. Bug fixes and documentation alone do not qualify. The import date cannot establish original creation.
- Confirm rights and choose a detectable open-source license at the root before making the repository public.
- Prepare a working web demo accessible free through judging, English methodology and JetBrains tooling notes, testing instructions and a public YouTube gameplay video under three minutes.
- For the optional workflow story, supply a direct public link to AI_SHOWCASE.md or another eligible story.

No deployment, publishing, ads, payments or GRID integration in this phase.

## 26 December release preparation

The owner approved MIT licensing. The launcher now links to a dedicated
live booth display. Deployment uses an allowlisted, static dist build.
See DEPLOYMENT.md and SUBMISSION.md. Publishing and hackathon submission
are not performed by this preparation pass.
