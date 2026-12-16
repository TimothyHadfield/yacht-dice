# Yacht (five-dice category games, with an exact solver)

Live: https://timothyhadfield.github.io/yacht-dice/ (repo TimothyHadfield/yacht-dice, Pages from main / root).
Read progress.md first. Tim's global rules and Code Projects/CLAUDE.md apply.

- Plain static site, no build step. `npm test` runs the rules, solver and engine tests (node --test, about 4 minutes). `node tools/mutation-check.mjs` confirms the tests can fail. `node tests/challenge-ui.mjs <url>` is the headless challenge-game check (needs a browser slot).
- Three traditional public-domain rule sets only: Yacht, Yatzy, Generala. Sources in `docs/rules-check.md`. No commercial game's name, sheet layout, wording or look, anywhere (site, docs, commit messages).
- `js/rules.mjs` scoring (pure). `js/solver.mjs` the exact solver (shared by node and the page). `js/engine.mjs` the game. `js/bots.mjs` the computers. `js/app.mjs` the page.
- `data/*.bin` are the solved tables, written only by `node tools/solve.mjs <rules>`. Never edit by hand. `js/strength-data.mjs` is written only by `node tools/measure-levels.mjs`.
- Shared kit copies are UNCHANGED copies: js/table.js, fx.js, profile.js, pwa.js, sw.js, css/table.css, profile.css, tools/make-icons.mjs, tools/pwa-check.mjs. Don't edit them here; update from the kit.
- Rules accuracy first: change a scoring rule only with a source in `docs/rules-check.md` and a test seen failing first. A rule change means re-running the solver and the measurements.
- Bump `data-version` on the pwa.js script tag in index.html (and the ?v= on css/js) on every deploy that changes files.
