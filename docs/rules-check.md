# Rules check

Where every scoring rule in `js/rules.mjs` comes from, and the choices made where sources allow more than one reading.
Checked 2026-12-15. Only traditional, public-domain games are used; nothing here is taken from a commercial product.

## Sources read

| Rule set | Source | What it gave |
|---|---|---|
| Yacht | Wikipedia, "Yacht (dice game)": https://en.wikipedia.org/wiki/Yacht_(dice_game) | The 12 categories, their scores, a worked example per category, best possible sheet 297 |
| Yatzy | Wikipedia, "Yatzy": https://en.wikipedia.org/wiki/Yatzy | The 15 categories, bonus 50 at 63, the 2-2-5-5-5 example, best possible sheet 374 |
| Generala | Wikipedia, "Generala": https://en.wikipedia.org/wiki/Generala | The 10 categories, 5 extra off the first roll, the first-roll Generala win |

The Yacht article follows Wood and Goddard, *The Complete Book of Games* (1938). The book itself was **not** read; only the article's account of it.

## Yacht (12 turns)

| Category | Score |
|---|---|
| Ones to Sixes | total of the dice showing that number |
| Full House | three of one number and two of another: total of all five |
| Four of a Kind | at least four the same: total of those four (five the same counts, its fifth die does not) |
| Little Straight | 1-2-3-4-5: 30 |
| Big Straight | 2-3-4-5-6: 30 |
| Choice | total of all five |
| Yacht | five the same: 50 |

No bonus line. Choice made: both straights score 30 (the article's table); five the same is not a Full House.

## Yatzy (15 turns)

| Category | Score |
|---|---|
| Ones to Sixes | total of the dice showing that number; 50 extra once these six rows total 63 or more |
| One Pair | the highest pair: total of those two |
| Two Pairs | two different pairs: total of those four |
| Three of a Kind | total of those three |
| Four of a Kind | total of those four |
| Small Straight | 1-2-3-4-5: 15 |
| Large Straight | 2-3-4-5-6: 20 |
| Full House | three of one number and two of another: total of all five |
| Chance | total of all five |
| Yatzy | five the same: 50 |

Choices made: Two Pairs needs two different numbers (four the same is not two pairs); Full House needs two different numbers.
These two choices matter for the solver's figure: see `docs/ai-strength.md`, "Published figures".

## Generala (10 turns)

| Category | Score |
|---|---|
| Ones to Sixes | total of the dice showing that number |
| Straight | 1-2-3-4-5 or 2-3-4-5-6: 20, or 25 straight off the first roll |
| Full House | 30, or 35 off the first roll |
| Four of a Kind | 40, or 45 off the first roll (five the same counts) |
| Generala | five the same: 50. Off the first roll it wins a game between players at once |

Choices made, where tables differ from place to place: no Double Generala row; straights do not wrap round (3-4-5-6-1 is not a straight);
the first-roll extra is 5; the first-roll Generala win applies only between players, never in a solo game.

## Tests

`tests/rules.test.mjs` has a worked example for every category of every rule set.
`node tools/mutation-check.mjs rules` breaks each scoring rule in a temp copy, one at a time, and confirms a test fails:
25 breaks, 25 caught (2026-12-15).
