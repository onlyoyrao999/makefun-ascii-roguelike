# makefun-ascii-roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/onlyoyrao999/makefun-ascii-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/onlyoyrao999/makefun-ascii-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

**When the Mountain Calls** — an original ASCII roguelike in the browser. One seed builds a
mountain pass of nine connected regions and exactly one quest (recover a relic, break a curse,
or drive out a beast), with a true clue on a cairn in region 3. Gear found on the climb gates
the danger ahead: a storm lantern for the dark hollow, a climbing rope for scree and meltwater,
iron crampons for blue ice, a storm cloak for the howling ridge. Ordinary encounters are
tactical: a goat telegraphs its charge, wolves flank, crows steal rations — brace, sidestep for
an opening, throw a ration, flare the lantern, snare with the rope, or throw a stone. Finish
the quest and the pass changes for the way home: an avalanche seals the old corridor, ice melts,
the ridge wind reverses, a crack opens a shortcut, and wolves drift down to hunt you. Death
ends the run; win or die, the run reports its outcome.

Art is original ASCII glyphs drawn in code — no external assets. Keyboard turns
(arrows/WASD/HJKL + diagonals, B brace, F throw ration, G gear, T stone, E eat, . wait),
or click a neighbouring tile. Add `?seed=1234` to share a pass.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand-in check (copies `game/` + `screenshots/` to `out/` and writes the dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
