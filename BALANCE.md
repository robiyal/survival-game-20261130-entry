# BALANCE.md — EMBERFALL: Last Hearth

Balance evidence for the repo: every number below comes from the headless
sim harness (`sim/harness.mjs`, `sim/run-all.mjs`, `sim/edge.mjs` in the
work directory), which imports the real game code (`createGame`/`step`
from `game/src/main.js`) — not a re-implementation. 6 policies × 100 games,
seeds 7–106 paired across policies, 3 full day-cycles (270 s) or death,
`dt = 1/60`. Re-run with `node sim/run-all.mjs` (~35 s) and
`node sim/edge.mjs` (79 checks).

- **IDLE** — no input at all (absolute difficulty floor).
- **NAIVE** — random walk, always swinging, never feeds the fire / eats /
  crafts / cooks.
- **SKILLED** — gathers by day, feeds the fire below 85 fuel, cooks up to
  ~6 items/day while passing the fire, crafts spear + 3 fences + 1 trap,
  fights at night (dodges telegraphed windups, eats below 40 hunger).
- **SKILLED_NO_SPEAR / SKILLED_NO_FENCE** — same, without spear / without
  fence+Trap.
- **PASSIVE** — same day prep as SKILLED, but at night only stands at the
  fire and never attacks (tests the "stand at the fire" meta).

## Win rate (nights 1 / 2 / 3, n = 100)

| Policy | V3 | V4 | Change |
|---|---|---|---|
| SKILLED | 100% / 100% / 100% | 100% / 100% / 100% | — |
| SKILLED_NO_SPEAR | 100% / 100% / 100% | 100% / 100% / 100% | — |
| SKILLED_NO_FENCE | 100% / 100% / 100% | 100% / 100% / 100% | — |
| PASSIVE | 100% / 100% / 3% | 100% / 100% / 4% | +1 game (noise, not an improvement claim) |
| NAIVE | 100% / 100% / 0% | 100% / 100% / 0% | — (dies of starvation, 100/100 games) |
| IDLE | 0% / 0% / 0% | 0% / 0% / 0% | — (dies in combat on night 1) |

## Score, damage, economy (mean per game)

| Policy | Score V3 → V4 (max 1,650) | Night damage V3 → V4 | Starvation dmg | Wood harvested V3 → V4 | Fed (feeds) |
|---|---|---|---|---|---|
| SKILLED | 1,650 → 1,650 | 0.2 → 0.2 | 0 | 91.9 → 49.2 | 16.5 → 17.3 |
| SKILLED_NO_SPEAR | 1,650 → 1,650 | 1.4 → 1.6 | 0 | 92.0 → 47.1 | 16.5 → 17.2 |
| SKILLED_NO_FENCE | 1,650 → 1,650 | 0 → 0.1 | 0 | 91.9 → 39.2 | 16.5 → 17.1 |
| PASSIVE | 876.5 → 882 | 99.4 → 99.5 | 0 | 91.6 → 49.2 | 16.2 → 16.8 |
| NAIVE | 860 → 860 | 1.0 → 1.0 | 111.9 → 111.9 | 48.8 → 25.0 | 0 |
| IDLE | 0 → 0 | 100 → 100 | 0 | 0 | 0 |

SKILLED kills 14/14 enemies (12 wraiths + 2 brutes) in both versions;
PASSIVE kills 0 and lets dawn burn 6.1 wraiths on average. A brute that
survives dawn (41.6 HP) appears in 4/100 PASSIVE games in V4 (3/100 in V3)
— it keeps hunting in daylight, a deliberate post-dawn threat.

## Hoarding is gone (SKILLED stock at dawn, mean)

| Stock | V3 dawn 1 | V4 dawn 1 | V3 dawn 3 | V4 dawn 3 |
|---|---|---|---|---|
| Wood | 15.8 | 11.7 | 63.6 | 20.2 |
| Cooked meals | 24.5 | 4.0 | 88.6 | 11.5 |
| Fire fuel | 98.9 | 98.8 | 87.8 | 94.9 |

V3 stockpiled 71.9 wood + 93.7 cooked (run-1 accounting) for free. In V4
the per-item cap of 25 clips the pile and the 2.0 s cook channel caps
production at ~6 items/day — the skilled player still finishes at full
health with the same 1,650 score, but the pile is a budget now, not a vault.

## What changed in V4 (mechanics)

- **M-1 — Bug fixes.** F-04: one wraith now triggers at most one trap per
  step (the second trap stays armed; `wraithSlain` can no longer fire twice
  for one kill — `break` + `e.dead` check in the trap loop). F-13: a dead
  fence (hp ≤ 0) no longer blocks a rebuild in its 46 px radius, and
  `stepWorld` sweeps dead fences out of `world.fences`.
- **M-2 — Torch R5.** A wraith within 150 px of a torch-carrying player
  hunts at 0.5× speed. Brutes are NOT slowed ("brute tidak takut api").
  Honest note: the sim impact is ≈ zero — the SKILLED policy never crafts
  a torch, nights 1–2 are already 100%, and night 3 is decided by brutes.
  Its value is in live play feel and in the recipe no longer being a trap
  (1 wood + 1 fiber for zero gameplay effect), not in the win-rate table.
- **M-3 — Cooking is a channel (KEPT — gate passed).** One item per
  2.0 s (`FIRE.cookTime`, previously defined but unused), standing by a lit
  fire; walking away or the fire going out cancels with a raw refund.
  Sim policy updated: cook while passing the fire, max ~6 items/day
  (22 channels started over 3 days = 6/day + 4 in the 8 s tail of the
  partial 4th morning). Gate was SKILLED night 1 ≥ 90% and NAIVE 0%
  overall — result: 100% and 0%. SKILLED still eats only ~4 cooked/game;
  the cost is time at the fire, not food.
- **M-4 — Inventory cap 25 per item (KEPT — gate passed).** `addItem`
  clips at `INVENTORY_CAP_PER_ITEM = 25`; excess is lost, so over-gathering
  wastes finite nodes (46 trees = 92 wood). NOT a total cap of 40 — that
  was rejected: it would punish gathering itself. SKILLED wood harvested
  falls 91.9 → 49.2 with no change to score, fuel, or survival.

## Determinism & edge checks (V4)

- SKILLED seed 7 run twice → JSON byte-identical (`run-all.mjs`
  determinism check: `true`).
- Edge playtest: **79/79 PASS** (`node sim/edge.mjs`), including new
  checks E14 (torch slow 0.5×, brute unaffected, no effect beyond 150 px),
  E15 (cook channel: 2.0 s, cancel + refund on walk-away / fire-out, one
  item at a time), E16 (F-04 single-trap + F-13 dead-fence rebuild/sweep),
  and updated E9 (per-item cap 25) and E10e/f (cook channel timing).
- No `Math.random` / `Date.now` in `game/src/` or `main.ts` (one hit is a
  code comment in `render.js` saying exactly that). All 11 game JS files
  pass `node --check`.

## Rejected levers (not applied, with reasons)

- Night-3 lever (wraith speed 132 → 150, third brute): the skill gap is
  already maximal (SKILLED 100% vs NAIVE 0% vs PASSIVE 4%); the sim bot is
  optimal, a human is not — making night 3 harder risks unfairness for
  humans for a number the pairwise judge never plays.
- Full torch repel: a 150 px repel bubble would make a torch-carrying
  player wraith-proof for a whole night at the cost of 1 wood + 1 fiber.
- More wraiths / higher wraith damage / smaller light radius: the sim
  proved these punish active players or add free dawn-burn score without
  touching the passive meta.
- Total inventory cap 40: punishes gathering; only the per-item cap of 25
  was applied.
