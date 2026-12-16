# Yacht: progress

## START HERE
Built 2026-12-15 in the new-games wave by one builder. **Live, build 2** (Settings shows "Build 2"); code commit `99c2fce`.

- Live: https://timothyhadfield.github.io/yacht-dice/ (repo TimothyHadfield/yacht-dice, Pages from main / root)
- Tim's intent: `direction.md`. Rules sources: `docs/rules-check.md`. Solver and computers (method, sources, results): `docs/ai-strength.md`.
- The point of the site: the solo game is **solved exactly**, so every keep and every row shows its expected final score.

## What is built
- **Three rule sets** (picker on the first screen): Yacht (12 rows), Yatzy (15 rows, 50 bonus at 63), Generala (10 rows, 5 extra off the first roll, first-roll Generala wins a game between players).
- **Play**: solo, pass-and-play 1 to 6 people, vs 1 to 5 computers. Roll, tap dice to hold, up to three rolls, tap a row, Score. Sheet and dice fit an iPhone screen with no scrolling.
- **Exact solver advice** at every decision: best play in words, the dice to hold marked with a dot, expected final score and cost of every row in the sheet, "All keeps" list (always open on a laptop). Switch in Settings; off in challenge games.
- **Computers**: Easy, Medium, Perfect (the solver). Measured numbers on the Odds tab and in the "?" next to the level picker.
- **Real dice** (table mode): one tap from the first screen. Thumb keypad of six dice to enter a roll, same advice, tap a row to score, Undo, totals for all players.
- **After a game**: points given up against perfect play, dice luck, and the three worst decisions (humans only).
- **Game log + challenge games** via the `_profile` kit (game id `yacht-dice`).
- PWA kit (offline, update prompt), sound and motion kit, house look.

## Numbers (2026-12-15)
| Rules | Perfect solo average (exact) | Easy | Medium | Perfect (10,000 games) |
|---|---|---|---|---|
| Yacht | 166.9551 | 108.7 | 152.2 | 166.44 ± 0.35 |
| Yatzy | 248.4400 | 168.3 | 200.4 | 248.86 ± 0.38 |
| Generala | 149.1133 | 116.0 | 140.8 | 149.55 ± 0.30 |

Perfect beats Medium 61.0% / 81.1% / 59.1% and beats Easy 88.8% / 91.9% / 77.1% (Yacht / Yatzy / Generala).
Published figure: only Yatzy, 248.63 (Larsson and Sjöberg, KTH 2012). Ours is 0.19 lower with strict rules; letting four the same count as Two Pairs gives 248.64. Likely cause, not proven. None found for Yacht or Generala.

## Checks run (all 2026-12-15)
- `npm test`: 37 pass, 0 fail (about 4 minutes; the brute-force and Yatzy checks are the slow ones).
- `node tools/mutation-check.mjs`: scoring rules 25 breaks, 25 caught; solver 5 breaks, 5 caught.
- `node tests/challenge-ui.mjs http://127.0.0.1:<port>/`: all ok (WebKit 393 px full run, Chromium 1280 px short run), against a local server.
- phone-view (WebKit 393×659 and 1440×900), local and live: no console errors, no failed requests, no sideways or page scroll on the game screen. Screens looked at: setup, solo game, vs computers, 6-player real-dice Yatzy, results, Odds, Settings, laptop game and Odds.

## NOT verified
- A real iPhone (only Safari's engine headless). Home-screen install, sound, haptics.
- `node tools/pwa-check.mjs` was not run (no `tests/pwa-check.json` yet), so offline play and the update prompt are untested.
- The win-chance side: Perfect maximises its own score, not its chance to win. Nothing measured with 3+ players or against people.
- The 1938 book behind the Yacht rules was not read, only the Wikipedia account. Heled (2020) on two-player Generala was not read.
- The exact rules of the KTH Yatzy thesis (so the 0.19 gap is explained only as "likely").
- Pass-and-play with 4 to 6 on-screen players was looked at only in real-dice mode.

## Decisions waiting for Tim (defaults are in place)
1. Site name "Yacht" (repo `yacht-dice`).
2. Level names Easy / Medium / Perfect.
3. Generala options: no Double Generala row, 5 extra off the first roll, first-roll Generala wins at once. All three are common table choices.
4. Yatzy strict rules (two different pairs for Two Pairs). The looser rule would match the published figure.
5. Advice is on by default (off in challenge games).
6. Short row names when 3 or more play ("3 of a kind", "Small str.") and P1..P6 for unnamed players when 4 or more play.
7. Icon colours (navy with two dice).

## Cut
- Online friend rooms (`_online`), a daily game, a coach/tutorial. Nothing of these is started.

## Standing instructions
- Only the traditional public-domain rule sets (Yacht, Yatzy, Generala). No commercial product's name, sheet, wording or look, anywhere (site, docs, commit messages).
- Shared kit files are unchanged copies (list in `CLAUDE.md`).
- A scoring-rule change needs a source in `docs/rules-check.md`, a test seen failing first, then `node tools/solve.mjs all` and `node tools/measure-levels.mjs 10000 all`.
- Bump `data-version` and the `?v=` tags in `index.html` on every deploy that changes files.

## Traps
- The parent folder is not a repo: run git only inside `Yacht_Dice` (or its worktree).
- `data/yatzy.bin` is 4 MB and is **not** in the PWA's precache list (`data-extra`); it loads the first time Yatzy advice is needed. Yatzy advice therefore needs a connection once.
- `js/solved-data.mjs` and `js/strength-data.mjs` are written by tools; never edit by hand. The Generala `seconds` in strength-data includes a laptop sleep.
- Node's test runner prints the "spec" format by default: anything that parses test output must pass `--test-reporter=tap`.
- The Yatzy solve takes about 2 minutes and one process; check free memory first.
- Undo in real-dice mode takes its snapshot before the decision is logged; keep that order or "points given up" double-counts.

## Rejected
- (none yet)
