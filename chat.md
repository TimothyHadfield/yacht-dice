# Yacht: chat log (one entry per session)

## 2026-12-15: site created and shipped (new-games wave builder)
- Repo, Pages and handoff files created. First version pushed as `f7ed3c6`: three rule sets, play, real-dice mode, exact solver advice, results review, game log.
- Solver: Yacht 166.9551, Yatzy 248.4400, Generala 149.1133. Checked by hand end states, brute force on reduced games, stored tables against a fresh solve.
- Yatzy published figure 248.63 (KTH 2012): three looser rule readings solved; "four the same counts as Two Pairs" gives 248.64. Site keeps the strict rule.
- Second push `99c2fce` (build 2): computers measured over 10,000 games per level per rule set, shown on the Odds tab; mutation check tool (30 breaks, 30 caught); docs; sheet tidied for 3 to 6 players; setup steppers fit a phone.
- Challenge check all ok on a local server; live checked at 393 px and 1440 px.
- The laptop slept about 35 minutes mid-measurement; results are unaffected (fixed seeds, the run finished), only the stored Generala timing is wrong.
- Cut: online rooms, daily game, coach. Not run: the PWA offline check.
