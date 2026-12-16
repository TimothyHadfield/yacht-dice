# The solver and the computers: method, sources, results

Measured 2026-12-15. Everything here can be re-run: `node tools/solve.mjs all`, `node tools/measure-levels.mjs 10000 all`, `npm test`, `node tools/mutation-check.mjs`.

## 1. The exact solver (`js/solver.mjs`)

A solo game is fully described between turns by **which rows are filled** and, in Yatzy, **the upper points so far, capped at 63** (the bonus line).
`V[state]` is the expected number of points still to come with perfect play. It is computed backwards from the full sheet.

Inside one turn the five dice are one of **252** unordered rolls and a keep is one of **462** unordered sets of 0 to 5 dice. The turn is solved backwards:
value of stopping on each roll (best row: its points, any bonus it earns, plus `V` of the next state) → expected value of every keep before the last roll → best choice after roll two → every keep before roll two → best choice after roll one → average over the first roll.
Every probability is an exact count out of 6^k; nothing is sampled.

Generala pays 5 extra for some rows straight off the first roll, so the first roll uses its own score table. Yatzy's bonus is paid at the moment the upper total crosses 63; only upper totals that can really happen are solved.

| Rule set | Perfect solo average (expected final score) | States solved | Time | Table file |
|---|---|---|---|---|
| Yacht | **166.9551** | 4,095 | 0.5 s | `data/yacht.bin`, 16 KB, 32-bit floats |
| Yatzy | **248.4400** | 1,430,464 | 125 s | `data/yatzy.bin`, 4 MB, 16-bit, steps of 1/128 point |
| Generala | **149.1133** | 1,023 | 0.1 s | `data/generala.bin`, 4 KB, 32-bit floats |

All three are exact for the solo game. The Yatzy table is rounded to 1/128 of a point (0.008) for the download; the figure above is from the unrounded solve.

**What "perfect" means.** It maximises the expected final score of its own sheet. Against other players that is very close to, but not exactly, the best chance of winning (a player far behind should gamble more than this does). In Generala the win-at-once rule for five the same off the first roll is not part of what it maximises. The site says so.

## 2. How the solver was checked

1. **By hand** (`tests/solver.test.mjs`, to 9 decimals): one row left.
   Only Yacht left = 50 × 347897/7558272 (the chance of five the same within three rolls). Only Sixes left = 30 × (1 − (5/6)³). Only Choice left = 5 × 14/3.
   Yatzy, only Ones left at 57 upper points = 5 × 91/216 (bonus out of reach). Yatzy, only Sixes left at 57 = 30 × 91/216 + 50 × (1 − (125/216)⁵). Generala, only Generala left = 50 × 347897/7558272.
2. **Brute force on reduced games**: a separate search over *ordered* dice (no shared tables) agrees to 1e-9 on Yacht with three rows open, Generala with two rows open (first-roll extras in play) and Yatzy with two rows open at 51 upper points (bonus in play).
3. **Stored tables equal a fresh solve** (Yatzy to 1/128 point).
4. **The tests can fail**: `node tools/mutation-check.mjs` breaks the code one rule at a time in a temp copy and confirms a test fails. Scoring rules: 25 breaks, 25 caught. Solver: see the run output in `progress.md`.
5. **Simulation agrees**: the Perfect computer's measured average over 10,000 games is within 2 standard errors of the solver's figure in all three rule sets (table below).

## 3. Published figures

- **Yatzy: 248.63**, Larsson and Sjöberg, *Optimal Yatzy*, KTH bachelor's thesis, 2012 (abstract: https://www.csc.kth.se/utbildning/kth/kurser/DD143X/dkand12/Group89Michael/report/Larsson+Sjoberg-eng.html).
  This solver gets **248.44**, 0.19 lower. The thesis's exact scoring rules could not be retrieved, so three looser readings were solved (`node tools/yatzy-variants.mjs all`):

  | Reading | Perfect solo average |
  |---|---|
  | The rules on the site (strict) | 248.4400 |
  | Five the same also counts as a Full House | 248.4681 |
  | Four the same also counts as Two Pairs | 248.6441 |
  | Both | 248.6749 |

  "Four the same counts as Two Pairs" lands within 0.014 of the published figure. That is the likely cause of the gap, **not proven**. The site keeps the strict rule (two different pairs), as in the Wikipedia article.
- **Yacht: none found.** The Wikipedia article gives only the best possible sheet, 297, which the rules test confirms.
- **Generala: none found** for the solo expected score. Wikipedia cites Heled (2020), "Stay in Command: Optimal Play for Two Person Generala", a two-player win-chance study that was **not** read.

## 4. The computers (`js/bots.mjs`)

| Level | What it does |
|---|---|
| Easy | Keeps its most common number, rolls three times, then takes whichever open row scores most right now. |
| Medium | Exact odds for this turn only: plays for the most points this turn and never plans the sheet (the solver with no future value). |
| Perfect | Plays the solved table: the highest expected final score at every keep and every row. |

### Method
`node tools/measure-levels.mjs 10000 all`, one process. Each level played 10,000 whole solo games per rule set with its own fixed-seed dice stream.
Head to head: game *i* of one level against game *i* of the other (the players do not affect each other's dice, so this is the same as a two-player game); a tie counts half.
In Generala five the same off the first roll wins at once (earlier round wins). The standard error of a head-to-head figure is at most 0.5 percentage points.

### Results (10,000 games per level per rule set)

| Rule set | Level | Average | Std. error | Spread (sd) |
|---|---|---|---|---|
| Yacht | Easy | 108.65 | 0.31 | 30.6 |
| Yacht | Medium | 152.17 | 0.37 | 37.5 |
| Yacht | Perfect | 166.44 | 0.35 | 34.7 |
| Yatzy | Easy | 168.35 | 0.40 | 40.2 |
| Yatzy | Medium | 200.37 | 0.39 | 39.2 |
| Yatzy | Perfect | 248.86 | 0.38 | 38.4 |
| Generala | Easy | 115.99 | 0.32 | 31.9 |
| Generala | Medium | 140.82 | 0.32 | 31.8 |
| Generala | Perfect | 149.55 | 0.30 | 29.8 |

Perfect against the solver: Yacht 166.44 vs 166.96 (−1.5 standard errors), Yatzy 248.86 vs 248.44 (+1.1), Generala 149.55 vs 149.11 (+1.5).

| Rule set | Medium beats Easy | Perfect beats Easy | Perfect beats Medium |
|---|---|---|---|
| Yacht | 80.9% | 88.8% | 61.0% |
| Yatzy | 71.1% | 91.9% | 81.1% |
| Generala | 70.5% | 77.1% | 59.1% |

Even perfect play loses about four games in ten to Medium in Yacht and Generala: the dice decide a lot.

Ratings shown in the game log (Medium fixed at 1200, the others placed by their Yacht win rate against Medium with the usual 400·log10 formula): Easy 949, Medium 1200, Perfect 1278.

Note: the `seconds` value stored for Generala in `js/strength-data.mjs` includes a stretch when the laptop was asleep; the real run is about 100 s.

## 5. Not measured

- Win-chance-optimal play between players (the solver maximises score, not win chance).
- Games with three or more players.
- The computers against people.
