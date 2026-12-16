# Direction (Tim's words rule over everything else here)

## Tim's words (verbatim, 2026-12-15)
- "I have a huge amount of usage left and only 3 hours to use it. What Ideas do you think we should do with it on either existing projects or new ones. quickly."
- "I already have another agent working on the Board and card games AI right now so I don't want to do anything related to that right now."
- "I think expanding our work on board and card games (just nothing with catan, ticket to ride, or skull king) would be cool. Things like expanding our game catelog and also having like score calculators for in-person games of various sorts that just help and aren't used as the game themselves might be good."
- About his game computers, earlier: "I eventually want to make them all basically perfect".

Tim did not pick this game. The manager picked it (2026-12-15) because it is a game where perfect play is actually computable.

## What this site is
Play the traditional five-dice category games (Yacht, Yatzy, Generala), or use the site beside real dice as the score sheet and adviser. At every decision it shows the exact expected final score of every keep and every category, from a full solve of the solo game.

## Prior art (5 lines)
- Solving the solo game by dynamic programming over (categories filled, upper-section progress) is well known: Tom Verhoeff's optimal solitaire player and James Glenn's papers (both for the commercial 13-category game), and a KTH thesis for Scandinavian Yatzy.
- Borrowed as ideas only: the state layout of the solve, and showing "what the best play was worth" next to your own play.
- Most score-sheet apps only add up. This one adds the solver's advice to the sheet, for real dice too.
- Most solver pages cover one commercial rule set. This one covers three traditional public-domain rule sets and says for each whether a published figure exists to check against.
- Not copied: any commercial product's name, scorecard layout, wording or look. Dice and sheet are drawn here in the house style.

## Scope decisions made without Tim (flagged in progress.md)
- Rule sets and their exact scoring follow the cited traditional rules in `docs/rules-check.md`.
- Computer levels are named Easy, Medium, Perfect.
