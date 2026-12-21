# EMBERWING — the last phoenix carries the last fire

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/mist260314/flight-game-2/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/mist260314/flight-game-2/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

Entry for the make.fun bounty **Make the best flight game**:
https://make.fun/bounty/best-flight-game-20261220-1200

## The game

You are the last phoenix of the Ashen Isles, and in your breast burns
the last living flame in the world. It is your light — the world
literally darkens as it gutters — your score multiplier (up to ×5),
and your cargo. Cold shrines wait along three volcanic isles; cross a
shrine's smoke column carrying a bright flame and you spend part of
that fire to wake the stone, which answers with a pillar of returned
flame visible across the isle.

Three original mechanics, each readable in a still frame:

1. **The living flame** — decays with time, faster in ash-rain and
   thin high air, fed by ember motes and vent air, spent at shrines,
   rekindled at braziers. Every route is a chain of decisions about
   how much fire you can afford to carry, and where.
2. **Thermal gliding** — volcanic vents throw up columns of rising
   air. Flapping is powerful but burns wing stamina; a thermal gives
   free lift, restores stamina and feeds your flame. Dive to buy
   speed, ride the vent to buy height.
3. **Ash and rebirth** — cinder shards tear body and flame, terrain
   kills, and a cold flame kills slowly. But a phoenix does not end:
   you burst into ash and are reborn at the last brazier, poorer in
   time, flame and score. Brake and back-flap (← / Shift) to return
   to a shrine you swept past cold.

Around them: three isles (Emberfall Reach, Cinder Strait, Throne of
Ash), three difficulties (Ember / Blaze / Inferno), chime motes that
build a pentatonic Dawn Chorus when sung in sequence, eight
achievements, grade seals S–D, persistent best scores, and fully
synthesised WebAudio sound (wind by airspeed, wingbeats, chimes,
shrine chords, rebirth). Flight is fast — cruise near 120, dives
past 150 with speed lines tearing past — and an objective guide
always points at the next shrine, the brazier your guttering flame
needs, or the final roost, with distance. Floating isles drip lava
over volcano cones under a starfield. No assets, no network:
`game/index.html` plus four ES modules.

## Controls

- ↑ ↓ or mouse — steer
- SPACE / W (hold) or mouse hold — flap
- S — dive
- ← / Shift — brake & back-flap
- P — pause · M — mute · 1 2 3 — choose isle on title

## Run it

```sh
node serve.ts        # http://localhost:8080
node --test tests/engine.test.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes dossier
```

`main.ts` verifies the entry before handing it in: every isle
generates complete, an autopilot flies the routes with the real
physics, screenshots are present and in cap, and the dossier is
byte-identical across two runs.
