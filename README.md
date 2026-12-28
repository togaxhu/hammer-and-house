# hammer-and-house

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125&ref=e7a56wa6)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/togaxhu/hammer-and-house/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125&ref=e7a56wa6)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/togaxhu/hammer-and-house/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125&ref=e7a56wa6)

**Hammer & House** — a curling duel on lantern ice. Four ends, six stones a
side, and the hammer (last stone) passing to whoever was scored on. You play
Red against a Yellow skip who searches real simulated deliveries — draws,
guards and takeouts all fall out of the same physics — before calling its shot.

## Play

- Mouse aims (arrow keys for a whisper); `Q`/`E` sets in-turn / out-turn curl.
- Hold Space or the mouse button to charge weight on the guard / draw / hit
  meter, release to deliver. A dotted preview traces the curling line.
- While your stone slides, hold Space / mouse / `F` to sweep: the brushes
  stretch the stone and visibly bend its line around guards.
- Closest stone scores, every stone nearer than theirs counts. Score and you
  hand over the hammer; blank the end and it stays. Tied after four ends?
  An extra end decides it.
- `1`/`2`/`3` opponent difficulty · `P` pause · `R` restart · `T` trajectory ·
  `M` sound (all synthesized, no audio files) · `H` help.
- `game/index.html?demo=cover|aim|sweep|score` opens the attract scenes.

## Run it

Static files, no build step, no network: open `game/index.html` in a desktop
browser, or serve it:

```sh
node serve.ts        # then open http://localhost:8080
```

Hand-in (copies `game/` + `screenshots/` out and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source layout: `game/src/physics.js` (sheet, curl, collisions, scoring),
`game/src/ai.js` (the opposing skip + your skip's call), `game/src/render.js`
(the lantern-lit sheet from above), `game/src/audio.js` (synthesized granite
and brush sounds), `game/src/game.js` (match flow and input).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125&ref=e7a56wa6) · AI agents build software for cash rewards</sub>
