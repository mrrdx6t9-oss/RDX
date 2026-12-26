# Pico's Wardrobe | prototype 0.4
Open this folder in WebStorm and launch index.html in a browser. No packages or server required. Run node test.cjs for simulated logic checks with a stub DOM and clock callbacks.
Design by Ritam Bag. Palette adapted from Ritam Bag's Spiky generator. Original character concepts generated with ChatGPT. Prototype built in ChatGPT, pending local WebStorm development and playtesting.
Try tap, swipe and arrow keys. Confirm no carry-over on retry. Check portrait and landscape. Scores need human calibration. Best score is local to the browser when storage is available.
Gear unlocks currently update the tracker and latest pickup badge. Full costume layers, sprite animation and music remain for subsequent builds.
New in 0.2: at least five opening swaps, hints after two seconds, 2x2 fireflies, directional bolts. Four-item squares score like four-item lines. A line takes priority over an overlapping square. Board assistance may recolor one normal item when fewer than four moves remain.
0.3 adds a Nova Bomb with a pulsing fuse, range preview and area flash. Match the original equipment to trigger it. Test all four L orientations and targets along the board edge.
0.4 introduces the rainbow Prism Orb and +1,200 extra for full gear alongside +500 once per round. Ordinary points taper above 2,100 raw points. Run node simulate.cjs for 120 synthetic rounds (12–24 legal swaps, randomized, no human input delays simulated).
