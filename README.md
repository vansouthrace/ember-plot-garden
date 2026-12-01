[![competition](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/competitions/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/vansouthrace/ember-plot-garden/rank.svg)](https://make.fun/competitions/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/vansouthrace/ember-plot-garden/reward.svg)](https://make.fun/competitions/best-gardening-game-20261201-2200)

# Ember Plot

A golden-hour gardening game, built for the [Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty on make.fun.

Plant seeds in eight beds, water them so they grow overnight, and harvest ripe crops for coins. Six crops ripen on different schedules — one-day lettuce for quick cash, six-day pumpkin for a big payoff — and the season's calendar decides the real choice: Rain Day waters every bed free, the Sunflower Fair doubles sunflower prices on day 8, and the Tomato Feast does the same for tomatoes on day 11. Soil moisture carries between days, so a bed watered well tonight still grows tomorrow. The seed merchant restocks one seed of every crop each morning, so the garden never runs dry. Earn 150 coins in 14 days to win the season.

## How to play

- Click a seed packet (or press 1–6), then click an empty bed to plant.
- Press W (or click the watering can) and click a planted bed to water it. A crop only grows overnight on a bed wet enough.
- Click a ripe, glowing bed to harvest it. Ripe crops pay their price times their yield, doubled on their festival day.
- Press Space or click End Day to sleep. Press X for the shovel to clear a growing bed.
- Keyboard: 1–6 seeds, W water, X shovel, H harvest the first ripe bed, Space end day, R restart after the season ends.

## Run it

Static files, no build step, no network requests. Serve `game/` with any static server and open `game/index.html` in a desktop browser, e.g. `python3 -m http.server` from `game/`.

Screenshots in `screenshots/` are real renders of this game's own code, staged with `?shot=start|play|festival|end` — day 1, mid-season day 6, the Sunflower Fair on day 8, and the last morning of day 14.

## Files

- `game/src/config.js` — crops, season events and tuning
- `game/src/world.js` — garden state and rules (plant, water, harvest, nights)
- `game/src/render.js` — all canvas drawing: beds, plants, panels, calendar
- `game/src/input.js` — mouse and keyboard
- `game/src/shots.js` — deterministic staging for the screenshots
- `game/src/main.js` — boot and game loop

