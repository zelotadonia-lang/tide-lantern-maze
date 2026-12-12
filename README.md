# tide-lantern-maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/zelotadonia-lang/tide-lantern-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/zelotadonia-lang/tide-lantern-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Tide Lantern is a maze game set in a night market as the tide comes in. You carry the last lit lantern across three flooded districts. Each district hides brass keys in its dead ends, and the gold tide gate stays chained until every key is in your pocket. The water rises the whole time, so a wrong turn costs seconds. Chalk marks the lanes that fooled you, lamp oil buys a dotted glimpse of the route, and your chalk map fills in as you walk.

Walk with the arrow keys or WASD, click a lane to head there, or swipe on touch. C drops chalk, H burns oil for a hint, R restarts the district. Three water speeds, from a slow tide to a flood. The game is plain static files with no build step and no network requests, and its sounds are synthesised in the browser.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

To hand the entry in the way make.fun grades it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=yk7ez00m&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
