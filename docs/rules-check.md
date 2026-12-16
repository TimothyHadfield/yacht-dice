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

## Second check against other sources (2026-12-15, by a second builder)

Every row was compared again with sources other than English Wikipedia. "Read" = the page or PDF text was fetched and read.
"Highlight" = only the matching lines from archive.org's search inside a lending-locked scan were seen, not the page around them.
**No scoring rule was changed.** Rows where sources disagree with the site are listed for Tim under each table.

### Yacht

| Row | Site | Wood and Goddard 1938 (highlight) | Hoyle's Rules of Games 1954 (highlight + snippets) | dice-play.com (read) |
|---|---|---|---|---|
| Ones to Sixes | total of that number | row names only | sheet maxima 5, 10, 15, 20, 25, 30 | same as site |
| Full House | total of all five | "the added value of all 5 dice" | "5-5-5-3-3 scores 21"; maximum 28 | total of all dice |
| Four of a Kind | **total of the four** | "Full House ..., Four of a Kind and Choice (any 5 dice): the added value of all 5 dice" = **all five** | "scores the total of the numbers on the dice, provided they include four of a kind"; maximum **29** = **all five** | "total value of the four dice. i.e. 6, 6, 6, 6, 2 scores 24" = **the four** |
| Little Straight | 30 | "30 each" | "Each scores 30" | 30 |
| Big Straight | 30 | "30 each" | 30 | 30 |
| Choice | total of all five | added value of all 5 dice | maximum 30 | total of all five |
| Yacht | 50 | row present, value not in the highlight | "any five of a kind. It scores 50." | 50 |
| Bonus | none | none seen | none on the sheet | none in the rules text |

- Sources: https://archive.org/details/completebookofga0000clem (1938), https://archive.org/details/hoylesrulesofgam0000albe_n9p9 (1954), https://www.dice-play.com/Games/Yacht.htm.
- **Four of a Kind is a real split.** The 1938 book (as far as the highlight shows) and the Hoyle line (1954; also Culbertson's Hoyle 1950, "the total of pips") count **all five dice**. English Wikipedia ("Sum of those four ... not all five dice"), dice-play.com, Gibson 1970 and Brandreth 1981 (both snippets) count **the four**. The site follows Wikipedia.
- **Five the same in the Four of a Kind row.** The site allows it (4 × the number), as Wikipedia says ("can be scored on Four of a Kind, although the fifth die is not counted"). No other source read states it; Hoyle's maximum of 29 (6-6-6-6-5) implies it is not allowed there.
- The in-app Source line says the Wikipedia article "follows Wood and Goddard". For the Four of a Kind row that is doubtful; the wording was left alone.
- Not read: the 1938 page itself (lending-locked), pagat.com, Parlett, Knizia.

### Yatzy (two Scandinavian sources read in full)

| Row | Site | Clas Ohlson rule sheet (Swedish / Norwegian, read) | KTH thesis 2013, appendix (Swedish, read) | Norwegian Wikipedia (read) |
|---|---|---|---|---|
| Ones to Sixes | total of that number | same ("2-2-2-3-3 ger 6 poäng på tvåor") | same | same |
| Bonus | 50 at 63 | "63 eller mer, får du 50 bonuspoäng" | 50 when the upper total "överstiger 62" | "63 eller flere ... 50 poeng i bonus" |
| One Pair | highest pair, total of the two | "6-6-X-X-X ger 12 poäng" | total of two equal dice | "(det mest verdifulle) paret" |
| Two Pairs | two different pairs | "Fyra lika tärningar godkänns normalt inte som två par, men i vissa spelversioner gör man det" | "två unika par ... inte {1,1} och {1,1}" | two pairs of different values |
| Three of a Kind | total of the three | "3-3-3-X-X ger 9" | total of the three | same |
| Four of a Kind | total of the four | "4-4-4-4-X ger 16" | total of the four | same |
| Small Straight | 1-2-3-4-5 = 15 | 15 | 15 | 15 |
| Large Straight | 2-3-4-5-6 = 20 | 20 | 20 | 20 |
| Full House | total of all five, two different numbers | "Fem lika tärningar godkänns normalt inte som kåk, men i vissa spelversioner gör man det" | "tre lika tärningar och ett par av annat antal prickar" | two of another value |
| Chance | total of all five | same | same | same |
| Yatzy | 50 | 50 whatever the number | "kan endast fyllas med 50 poäng" | "alltid 50 poeng" |

- Sources: https://www.clasohlson.com/medias/sys_master/9622794600478.pdf, https://www.csc.kth.se/utbildning/kth/kurser/DD143X/dkand13/Group2Douglas/report/engstrom_henriksson.pdf, https://no.wikipedia.org/wiki/Yatzy. Swedish Wikipedia agrees on the bonus, the straights and Yatzy = 50.
- **Every row matches the site**, including the strict Two Pairs and Full House rules. The Clas Ohlson sheet confirms that the looser readings exist as house versions ("i vissa spelversioner"), which fits the 0.19 gap to the 2012 KTH figure in `docs/ai-strength.md`.
- One odd wording, not confirmed elsewhere: Danish Wikipedia says a Yatzy gives "50 point oveni" (50 on top of the dice). Every Swedish and Norwegian source says a flat 50.
- A smaller combination may be taken from a bigger one (a pair from three the same, and so on): the site allows this, as the sources do.

### Generala

| Row | Site | Heled 2020, "Stay in Command" (read, page 1) | Spanish Wikipedia (read) | boardgamecentral.com (read) | playonlinedicegames.com (read) |
|---|---|---|---|---|---|
| Ones to Sixes | total of that number | same | "se deben sumar los números iguales" | not listed | same |
| Straight | 20, 25 off the first roll; 1-2-3-4-5 or 2-3-4-5-6 | 20; "1-2-3-4-5 or 2-3-4-5-6" | 20 / 25; **also 3-4-5-6-1** | 20 / 25; the two plain straights, 3-4-5-6-1 as a variation | 20, +5; the two plain straights |
| Full House | 30 / 35 | 30 | 30 / 35 | 30 / 35 | 30, +5 |
| Four of a Kind | 40 / 45, five the same counts | 40 | 40 / 45 | 40 / 45 | 40, +5; "at least four dice showing the same number" |
| Generala | 50 | 50 | **"60 puntos (o 50 puntos, según la variante)"** | **60** | 50 |
| Generala off the first roll | wins a game between players at once | not used (plain game) | "se gana la partida" | wins outright | "automatically wins the game" |
| Double Generala | no row | none; 10 rows | a row that players may agree to leave out | a variation (100, or 120 off the first roll) | not mentioned |

- Sources: https://figshare.com/articles/preprint/Stay_in_Command_Optimal_Play_for_Two_Person_Generala/10250957, https://es.wikipedia.org/wiki/Generala, https://www.boardgamecentral.com/rules/generala-rules.html, https://www.playonlinedicegames.com/generala.
- The site's Generala is the same game Heled solves (10 rows, Generala 50, two plain straights) plus the first-roll extras.
- Where tables differ, all three are already in `progress.md` as Tim's choices or belong there: **Generala 50 or 60** (two of four sources say 60), **3-4-5-6-1 as a straight** (Spanish Wikipedia counts it), **the Double Generala row** (Spanish Wikipedia treats it as normal but optional).
- Portuguese Wikipedia's "General" is a different Brazilian game and was not used.

## Tests

`tests/rules.test.mjs` has a worked example for every category of every rule set.
`node tools/mutation-check.mjs rules` breaks each scoring rule in a temp copy, one at a time, and confirms a test fails:
25 breaks, 25 caught (2026-12-15).
