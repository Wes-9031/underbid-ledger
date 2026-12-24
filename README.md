# UNDERBID LEDGER — flip any sealed bid, re-run the duel · 12 bots · 8 arenas · 198-duel league · 24 named routes · seed+hash replay

A complete, deterministic BotArena: two autonomous bot strategies duel over sealed-bid
delivery orders. The twist: **ghost flip** — change any single sealed bid in a finished
duel and the whole 60-bid duel re-simulates instantly, so a loss can be replayed,
interrogated and reversed move by move.

## The discipline (exactly as briefed)

- A duel has exactly **30 delivery orders**; each needs **1–5 capacity units** and pays a
  ceiling of **8–28 points**. Each bot starts with **24 capacity**.
- Both bots submit one hidden integer bid or pass. A bid is valid only above cost
  (**3 points per capacity unit**), at or under the ceiling, with capacity to spare.
- Lowest valid bid wins; equal bids go to fixed seat priority. The winner spends the
  capacity and earns its bid minus cost.
- The same 30 orders are played **twice with seats swapped**; higher total wins, equal is a draw.

## What's inside

- **12 deterministic reference bots** in 6 strategy families (SPRINT, MARGE, TAKTIK,
  ZUFALL-FIX, LEDGER, SNIPER, HOARDER, GAMBLER, MIRROR, ANCHOR, TEMPO, VAULT).
- **8 arenas** (Harbor Dawn, Salt Rush, Night Depot, Fog Signal, Spice Dock, Paper Bridge,
  Iron Crane, Final Stamp) and **24 named delivery routes**.
- **Arena screen**: pick bot A, bot B, arena and seed; play / pause / step / scrub all
  60 sealed bids with bids, winner, capacity and running score visible.
- **Replay screen**: reopen any duel from its seed, step order by order, see why each
  order was won or lost, with the seed and duel-log hash in large type — plus ghost flip.
- **Leaderboard**: round-robin league, 66 pairs × 3 seeds = **198 duels / 11,880 sealed
  bids**, wins/draws/losses, league points (3/1/0) and average score, medal wall.
- **Version comparison**: version X vs version Y against the same 3 opponents on identical
  seeds, totals, delta, and every order where the result changed.
- **Developer page**: bot interface, add-your-own-bot sliders (no code needed), and JSON
  export/import of a full duel log with hash verification.

Determinism: same seed + same bots = byte-identical duel log and hash, every time.
Static files only, no network requests, no build step.

## Open it

Serve the `game/` folder with any static server and open `index.html`, e.g.
`python3 -m http.server -d game 8080` then http://localhost:8080.
Screenshot hooks: `?shot=1..4` (arena / replay / leaderboard / compare), `?auto=1` autoplays.

## Bot interface

A bot is a JavaScript function receiving only the visible state and returning an integer
bid or `null` to pass:

```js
function bid(visibleState) {
  // { orderIndex, ordersLeft, size, ceiling, cost,
  //   capacityLeft, score, seat, leg, seed, arena }
  if (visibleState.size > visibleState.capacityLeft) return null;
  return Math.min(visibleState.ceiling, visibleState.cost + 2);
}
```

## Add a bot

Use the Developer page sliders (margin per unit, greed, capacity reserve), or add a
definition to `BOT_DEFS` in `game/src/engine.js` — name, family, color, motto and the
six strategy parameters. It joins the Arena, League and Compare screens automatically.

## Entry program

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` (or
`$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the vendored make.fun library.

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/Wes-9031/underbid-ledger/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/Wes-9031/underbid-ledger/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

Built for the [make.fun BotArena bounty](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b).
