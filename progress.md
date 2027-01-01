# Yacht: progress

## START HERE
Built 2026-12-15 in the new-games wave by one builder, then checked the same evening by a second builder who did not build it. **Live, build 3** (Settings shows "Build 3"); code commit `12c1f95`.

- **2027-01-01, build 9:** kits only, files swapped: profile 2.5.2, fx 1.0.4. Nothing in the game changed.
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
- **2026-12-30: profile kit 2.4.2** (build 6): the phone's Back closes My stats and Rules instead of leaving the site (`Profile.backStep` in `openSheet`/`closeSheet`). Games between friends aren't wired here, so that part of the kit stays off.
- **2026-12-30: game-pwa kit 1.5.0** (build 4): the "New version" check no longer fires on a deploy that didn't happen. A newer server date is only a hint now; the live files must really differ (`js/pwa.js`, `sw.js`, `tools/pwa-check.mjs` copied unchanged).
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

## Independent check (2026-12-15, second builder, on the LIVE site by scripted taps)
Driver: a Playwright script outside the repo (WebKit 393×659 unless said). Every score and total was recomputed by the script's own scorer from the dice on screen.
- **Solo, whole games, all three rule sets** (build 2): every row scored once; every row score, running total and the Yatzy bonus line matched; the advice never named a filled row and filled rows showed no advice; results "points given up" = sum of the costs shown at each decision (Yacht 26.4 vs 26.50, Yatzy 95.4 vs 95.40, Generala 25.6 vs 25.60, differences are display rounding); the dice-luck line adds up.
- **Real dice**: Yacht 2 players and Yatzy 6 players, whole games by the keypad. One tap on "Real dice" from the first screen opens the keypad. Undo while typing, the backspace key, Undo after scoring a wrong row (turn and dice come back, nothing double-counted), a reload half-way with two dice typed (same sheet, same player, same two dice), all fine. All six players' points given up matched. 6 players at 393 px: headers 12 px, totals 14.5 px bold, nothing clipped, no page scroll.
- **Bug found and fixed (build 3)**: Undo on the third roll of a real-dice turn cleared the right-most die (a held one), not the die typed last, and dropped the holds. `engine.mjs` now keeps `s.ent`, the order the dice were typed in for the roll. Test in `tests/engine.test.mjs`, seen failing first.
- **Pass-and-play** 3 players (Yacht) and 4 players (Generala), whole games: turn order right every turn; the player to move is named in the top bar and their column is highlighted.
- **Against 2 Perfect computers** (Generala, normal speed, whole game): order You, Ava, Ben every round; "Ava is playing…" under the dice and her column highlighted. Measured on screen: dice rest 850 ms (median) before a hold or pick, held dice show 630 ms before the reroll, the chosen row is highlighted 910 ms (minimum 820) before it is scored.
- **Yatzy table (4 MB)**: with the download slowed 5 s the advice line says "Loading the solver…" and the game stays playable; advice appears by itself. With the download blocked it says "The solver table did not load." with a Try again button (works once unblocked); the results say "1 choice not checked". A Perfect computer with no table plays on and a toast says "Perfect is playing as Medium for now." Nothing hangs.
- **PWA**: `tests/pwa-check.json` added; `node tools/pwa-check.mjs` 18/18 (WebKit): offline reload and cold open, an offline game against the Perfect computer, the "New version" pill mid-game, auto-update at a safe point.
- **On live build 3** (after the push): the 2-player real-dice game again, with the Undo fix seen working (third roll typed 6-1-4-5-5 with dice 4 and 5 held, Undo left 6-1-_-5-5 with both still held). `node tests/challenge-ui.mjs https://timothyhadfield.github.io/yacht-dice/`: all ok (WebKit 393 full run, Chromium 1280 short run), including "quit = one abort, one loss" and "page closed and the save gone = abort". After one finished game the Hub's My stats chip showed a "Yacht" row linking to `/yacht-dice/?stats`, and that link opened the Stats panel. Laptop pass (Chromium 1440×900): a solo Yacht game, a 6-player real-dice Yatzy game and a 3-player pass-and-play game, same checks, all fine.
- **Rules**: every scoring row compared with at least two more sources per rule set (two Scandinavian ones for Yatzy); see `docs/rules-check.md`, "Second check". Yatzy matches on every row. Open points for Tim are below.

## NOT verified
- A real iPhone (only Safari's engine headless). Home-screen install, sound, haptics.
- Yatzy advice offline: `data/yatzy.bin` is not in the offline copy. Offline, the page says the table did not load (seen with the request blocked); whether a table fetched once stays available offline afterwards was not tested.
- The win-chance side: Perfect maximises its own score, not its chance to win. Nothing measured with 3+ players or against people.
- The 1938 Yacht book page itself (the scan is lending-locked; only search highlights were seen). Heled (2020) was read for its rules page only.
- The exact rules of the 2012 KTH Yatzy thesis (so the 0.19 gap is explained only as "likely").
- Pass-and-play with 5 or 6 on-screen players (3 and 4 were played through; 6 only in real-dice mode).
- `npm test` in full was not re-run for build 3 (only `tests/engine.test.mjs`, 10 pass; the solver and rules files are unchanged).
- Undo in real-dice mode after the last row of a game (it reopens a game that is already in the game log) was not tried.

## Decisions waiting for Tim (defaults are in place)
1. Site name "Yacht" (repo `yacht-dice`).
2. Level names Easy / Medium / Perfect.
3. Generala options: no Double Generala row, 5 extra off the first roll, first-roll Generala wins at once. All three are common table choices.
4. Yatzy strict rules (two different pairs for Two Pairs). The looser rule would match the published figure.
5. Advice is on by default (off in challenge games).
6. Short row names when 3 or more play ("3 of a kind", "Small str.") and P1..P6 for unnamed players when 4 or more play.
7. Icon colours (navy with two dice).
8. Yacht, Four of a Kind: the site scores the four matching dice (Wikipedia, dice-play.com). The 1938 book (search highlight) and the Hoyle books score all five dice. Kept as it is. Changing it means re-solving and re-measuring Yacht.
9. Generala scores 50 on the site; two of four sources read say 60 (50 as a variant). Kept at 50.
10. Generala: Spanish Wikipedia also counts 3-4-5-6-1 as a straight. The site does not (already choice 3's family).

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
- Real dice: `s.ent` (the dice typed for this roll, in order) must be cleared wherever a roll starts (`rerollReal`, `score`). Games saved by build 2 have no `ent`; `backDie` falls back to the old rule for them.
- With 3+ players the sheet shows short row names ("Large str.") while the advice line uses the full name ("Large Straight"): a test that matches the two must know both.
- `tests/pwa-check.json`: its "safe" step quits the game, because mid-game is never a safe moment to reload here.

## Rejected
- (none yet)
