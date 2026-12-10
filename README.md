# When the Mountain Calls — The ASCII Roguelike

[![make.fun](https://img.shields.io/badge/make.fun-bounty-blue)](https://make.fun)
<!-- make.fun entry: When the Mountain Calls: The ASCII Roguelike -->

An original desktop-browser ASCII roguelike. A seeded mountain pass of nine
connected, named regions; one adventurer `@`; exactly one quest per seed
(recover a relic, break a curse, or drive out a beast) with a true clue;
gear that gates danger inside a 4-slot pack; ordinary beasts that telegraph
their intent so every encounter is a tactical choice (strike / brace / shove /
throw / sidestep); and a return journey through a pass changed by avalanche,
meltwater, migrating beasts and storm. Death ends the run; both endings
report their outcome.

## Play

Serve `game/` with any static HTTP server and open `index.html`.
Keyboard turns: arrows / WASD / vi-keys, `1`-`5` tactics, `E` take gear,
`U` use salve, `R` restart. Seed is shown and editable in the header
(`?seed=...` in the URL too).

## Source layout

- `game/src/rng.js` — seeded randomness
- `game/src/regions.js` — the nine named regions
- `game/src/gear.js` — pack gear, gates and tradeoffs
- `game/src/enemies.js` — beasts and telegraphed intents
- `game/src/world.js` — seeded generation, quest, clue, changed pass
- `game/src/combat.js` — turns, terrain effects, tactical choices
- `game/src/render.js` — ASCII map and panels
- `game/src/input.js` — keyboard turns
- `game/src/shots.js` — screenshot scenes (`?shot=`)
- `game/src/main.js` — boot

ASCII art & code: original, no external assets. MIT licensed.
