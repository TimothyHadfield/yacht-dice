// The three traditional rule sets and their scoring. Pure: no page, no storage.
// Sources for every rule: docs/rules-check.md. Change a rule only with a source and a test.

const counts = (dice) => { const c = [0, 0, 0, 0, 0, 0, 0]; for (const d of dice) c[d]++; return c; };
const sum = (dice) => dice.reduce((a, b) => a + b, 0);
const upperCat = (f, name) => ({ id: "n" + f, name, short: name, upper: f });
const UPPER = [upperCat(1, "Ones"), upperCat(2, "Twos"), upperCat(3, "Threes"), upperCat(4, "Fours"), upperCat(5, "Fives"), upperCat(6, "Sixes")];
const isRun = (c, lo) => c[lo] === 1 && c[lo + 1] === 1 && c[lo + 2] === 1 && c[lo + 3] === 1 && c[lo + 4] === 1;
const faceWith = (c, n) => { for (let f = 6; f >= 1; f--) if (c[f] >= n) return f; return 0; };   // highest face shown at least n times
const fullHouse = (c) => c.includes(3) && c.includes(2);                                          // three of one number and two of another

// score(cat index, dice[5], first) -> points. `first` = scored straight after the first roll (only Generala cares).
export const RULE_SETS = {
  yacht: {
    id: "yacht", name: "Yacht", turns: 12, bonus: null, firstRoll: false, five: "Yacht",
    cats: UPPER.concat([
      { id: "full", name: "Full House", short: "Full House", upper: 0, how: "Three of one number and two of another: total of all five dice." },
      { id: "four", name: "Four of a Kind", short: "Four of a Kind", upper: 0, how: "At least four the same: total of those four dice." },
      { id: "little", name: "Little Straight", short: "Little Straight", upper: 0, how: "1-2-3-4-5 scores 30." },
      { id: "big", name: "Big Straight", short: "Big Straight", upper: 0, how: "2-3-4-5-6 scores 30." },
      { id: "choice", name: "Choice", short: "Choice", upper: 0, how: "Any dice: total of all five." },
      { id: "yacht", name: "Yacht", short: "Yacht", upper: 0, how: "All five the same scores 50." },
    ]),
    score(ci, dice) {
      const c = counts(dice);
      if (ci < 6) return c[ci + 1] * (ci + 1);
      switch (ci) {
        case 6: return fullHouse(c) ? sum(dice) : 0;
        case 7: { const f = faceWith(c, 4); return f ? 4 * f : 0; }
        case 8: return isRun(c, 1) ? 30 : 0;
        case 9: return isRun(c, 2) ? 30 : 0;
        case 10: return sum(dice);
        case 11: return faceWith(c, 5) ? 50 : 0;
      }
      return 0;
    },
  },
  yatzy: {
    id: "yatzy", name: "Yatzy", turns: 15, bonus: { at: 63, pts: 50 }, firstRoll: false, five: "Yatzy",
    cats: UPPER.concat([
      { id: "pair", name: "One Pair", short: "One Pair", upper: 0, how: "Two the same: total of those two (the highest pair you have)." },
      { id: "twopair", name: "Two Pairs", short: "Two Pairs", upper: 0, how: "Two different pairs: total of those four dice." },
      { id: "three", name: "Three of a Kind", short: "Three of a Kind", upper: 0, how: "Three the same: total of those three." },
      { id: "four", name: "Four of a Kind", short: "Four of a Kind", upper: 0, how: "Four the same: total of those four." },
      { id: "small", name: "Small Straight", short: "Small Straight", upper: 0, how: "1-2-3-4-5 scores 15." },
      { id: "large", name: "Large Straight", short: "Large Straight", upper: 0, how: "2-3-4-5-6 scores 20." },
      { id: "full", name: "Full House", short: "Full House", upper: 0, how: "Three of one number and two of another: total of all five." },
      { id: "chance", name: "Chance", short: "Chance", upper: 0, how: "Any dice: total of all five." },
      { id: "yatzy", name: "Yatzy", short: "Yatzy", upper: 0, how: "All five the same scores 50." },
    ]),
    score(ci, dice) {
      const c = counts(dice);
      if (ci < 6) return c[ci + 1] * (ci + 1);
      switch (ci) {
        case 6: return 2 * faceWith(c, 2);
        case 7: { const a = faceWith(c, 2); if (!a) return 0; for (let f = a - 1; f >= 1; f--) if (c[f] >= 2) return 2 * a + 2 * f; return 0; }
        case 8: return 3 * faceWith(c, 3);
        case 9: return 4 * faceWith(c, 4);
        case 10: return isRun(c, 1) ? 15 : 0;
        case 11: return isRun(c, 2) ? 20 : 0;
        case 12: return fullHouse(c) ? sum(dice) : 0;
        case 13: return sum(dice);
        case 14: return faceWith(c, 5) ? 50 : 0;
      }
      return 0;
    },
  },
  generala: {
    id: "generala", name: "Generala", turns: 10, bonus: null, firstRoll: true, five: "Generala",
    cats: UPPER.concat([
      { id: "straight", name: "Straight", short: "Straight", upper: 0, how: "1-2-3-4-5 or 2-3-4-5-6 scores 20, or 25 straight off the first roll." },
      { id: "full", name: "Full House", short: "Full House", upper: 0, how: "Three of one number and two of another scores 30, or 35 off the first roll." },
      { id: "four", name: "Four of a Kind", short: "Four of a Kind", upper: 0, how: "Four the same scores 40, or 45 off the first roll." },
      { id: "generala", name: "Generala", short: "Generala", upper: 0, how: "All five the same scores 50. Off the first roll it wins a game between players outright." },
    ]),
    score(ci, dice, first) {
      const c = counts(dice), b = first ? 5 : 0;
      if (ci < 6) return c[ci + 1] * (ci + 1);
      switch (ci) {
        case 6: return isRun(c, 1) || isRun(c, 2) ? 20 + b : 0;
        case 7: return fullHouse(c) ? 30 + b : 0;
        case 8: return faceWith(c, 4) ? 40 + b : 0;
        case 9: return faceWith(c, 5) ? 50 : 0;
      }
      return 0;
    },
  },
};
export const RULE_IDS = ["yacht", "yatzy", "generala"];

// Totals for one player's sheet (array of points or null per category).
export function totals(rules, sheet) {
  let upper = 0, lower = 0, filled = 0;
  rules.cats.forEach((cat, i) => { const v = sheet[i]; if (v == null) return; filled++; if (cat.upper) upper += v; else lower += v; });
  const bonus = rules.bonus && upper >= rules.bonus.at ? rules.bonus.pts : 0;
  return { upper, lower, bonus, total: upper + lower + bonus, filled };
}
