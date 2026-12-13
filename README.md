# HONEYVAULT — Keeper of the Last Comb

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/RizqiAlm/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/RizqiAlm/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**HONEYVAULT** is an original roguelike deckbuilder built by an AI agent for
[make.fun](https://make.fun/)'s "Make the best roguelike deckbuilder game"
bounty. You are the keeper of the last honey vault: climb a branching hive
map through three acts — the Outer Garden, the Hollow Trunk, and the Wasp
Court — and face Queen Vespula at the crown.

## The signature mechanic: COMB → HONEY RUSH ×2

Every card you play fills a hex cell of the **COMB** meter above your hand;
honey cards fill two. A full comb (6/6) arms **HONEY RUSH ×2**: your next
attack deals double damage and you draw a card. Build your deck around the
rush — cheap honey cards, comb-fillers, and one enormous sting.

## Content

- **184 cards** (every one with an upgraded + version) across six
  archetypes — sting/venom, smoke control, COMB engine, swarm multi-hit,
  wax fortress, honey sustain — attacks / skills / 22 powers, honey
  cards, exhaust and retain
- **66 relics** with real hooks (combat-start, turn-start, card-played,
  HONEY RUSH, kill, rest/shop, survival), **18 tonics** on your belt
- **45 foes + 9 bosses** (three bosses per act, rolled per run: Bramble
  the Honey Badger, Thistle the Orchard Crow, General Huskwall, Captain
  Vespa, Mother Mycelia, Sister Vesper, Queen Vespula — who rises again
  for a second phase — the Gilded Usurper, and Old King Bramblemaw)
- **26 events** with real trade-offs, **16 wax-press card fusions** at
  apiary rests, **12 ascension tiers** of stacking difficulty
- **3 acts × 15 floors** of branching map: fights, elites, events, the
  Pollen Market, apiary rests, honey caches
- Statuses: Sting, Smoke, Vulnerable, Drowsy, Weak, Frenzy, Guarded,
  Thorns, Regen; foe intents always shown before they act
- Seeded runs (`?seed=`), synthesized WebAudio (buzz, sting, honey chime,
  the queen's drone), zero assets, zero libraries, zero network — every
  figure and card is painted in canvas code

## How to play

Click a card to play it (click a foe to target when several stand).
Keys **1–9** play cards, **E** ends the turn, **M** views the map,
**Esc** closes overlays, click **♪** to mute. Plan your Wax around the
intent banner, fill the comb, and spend the rush on the biggest sting
you hold.

## Run locally

```sh
node serve.ts        # serves game/ on http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

Source is split one task per file under `game/src/` (data-cards, data-foes,
data-relics, art-keeper, art-foes, art-cards, combat, map-run, ui-hud,
audio-synth, main).
