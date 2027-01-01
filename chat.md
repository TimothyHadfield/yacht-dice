# Yacht: chat log (one entry per session)

## 2026-12-15: site created and shipped (new-games wave builder)
- Repo, Pages and handoff files created. First version pushed as `f7ed3c6`: three rule sets, play, real-dice mode, exact solver advice, results review, game log.
- Solver: Yacht 166.9551, Yatzy 248.4400, Generala 149.1133. Checked by hand end states, brute force on reduced games, stored tables against a fresh solve.
- Yatzy published figure 248.63 (KTH 2012): three looser rule readings solved; "four the same counts as Two Pairs" gives 248.64. Site keeps the strict rule.
- Second push `99c2fce` (build 2): computers measured over 10,000 games per level per rule set, shown on the Odds tab; mutation check tool (30 breaks, 30 caught); docs; sheet tidied for 3 to 6 players; setup steppers fit a phone.
- Challenge check all ok on a local server; live checked at 393 px and 1440 px.
- The laptop slept about 35 minutes mid-measurement; results are unaffected (fixed seeds, the run finished), only the stored Generala timing is wrong.
- Cut: online rooms, daily game, coach. Not run: the PWA offline check.

## 2026-12-15 (evening): independent check by a second builder, build 3
- Played the live site by scripted taps (WebKit 393 px): whole solo games in all three rule sets, real-dice games with 2 and 6 players, pass-and-play with 3 and 4, a game against 2 Perfect computers, the Yatzy table slowed and blocked. Scores, totals, bonus, advice and "points given up" all checked against the script's own arithmetic. Details in `progress.md`, "Independent check".
- One bug: Undo on the third roll in real-dice mode removed a held die instead of the die typed last. Fixed in `js/engine.mjs` (`s.ent`), test seen failing first, pushed as `12c1f95`, build 3.
- PWA check config added, 18/18. Challenge check and the Hub's My stats link run against the live site.
- Rules: every row compared with two or more further sources per rule set; written into `docs/rules-check.md`. Yatzy matches everywhere. Yacht Four of a Kind (four dice or all five) and Generala 50 or 60 are real splits between sources: left as built, listed for Tim.
- No names, level names, looks or rule choices were changed.

## 2027-01-01: kit rollout, build 9 (builder): profile 2.5.2 and fx 1.0.4 swapped in; 38 unit tests pass, page and My stats open without errors at 393 and 1440 (headless).
