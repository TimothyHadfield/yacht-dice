// Scoring for every category of every rule set, with worked examples.
// Yacht examples are the ones in the Wikipedia scoring table; the Yatzy 2-2-5-5-5 example is Wikipedia's too
// (docs/rules-check.md has the sources). Each test was seen failing against a broken score() first.
import test from "node:test";
import assert from "node:assert/strict";
import { RULE_SETS, totals } from "../js/rules.mjs";

const sc = (rid, cid, dice, first = false) => { const r = RULE_SETS[rid], i = r.cats.findIndex((c) => c.id === cid); assert.ok(i >= 0, cid); return r.score(i, dice, first); };
const each = (rid, rows) => { for (const [cid, dice, want, first] of rows) assert.equal(sc(rid, cid, dice, !!first), want, `${rid} ${cid} ${dice.join("")}${first ? " (first roll)" : ""}`); };

test("three rule sets with 12, 15 and 10 categories", () => {
  assert.deepEqual(Object.values(RULE_SETS).map((r) => [r.id, r.cats.length, r.turns]), [["yacht", 12, 12], ["yatzy", 15, 15], ["generala", 10, 10]]);
});

test("Yacht: the number rows (Wikipedia's examples)", () => each("yacht", [
  ["n1", [1, 1, 1, 3, 4], 3], ["n2", [2, 2, 2, 5, 6], 6], ["n3", [2, 3, 3, 3, 5], 9],
  ["n4", [1, 4, 4, 4, 6], 12], ["n5", [1, 4, 5, 5, 5], 15], ["n6", [2, 3, 6, 6, 6], 18], ["n6", [1, 2, 3, 4, 5], 0],
]));
test("Yacht: Full House is the total of all dice; five the same is not a full house", () => each("yacht", [
  ["full", [2, 2, 5, 5, 5], 19], ["full", [5, 5, 5, 5, 5], 0], ["full", [2, 2, 5, 5, 6], 0], ["full", [1, 1, 1, 1, 2], 0],
]));
test("Yacht: Four of a Kind is the total of the four; a Yacht counts but its fifth die does not", () => each("yacht", [
  ["four", [4, 5, 5, 5, 5], 20], ["four", [6, 6, 6, 6, 6], 24], ["four", [5, 5, 5, 4, 4], 0], ["four", [1, 1, 1, 1, 6], 4],
]));
test("Yacht: both straights score 30 and only their own run", () => each("yacht", [
  ["little", [1, 2, 3, 4, 5], 30], ["little", [2, 3, 4, 5, 6], 0], ["little", [1, 2, 3, 4, 4], 0],
  ["big", [2, 3, 4, 5, 6], 30], ["big", [1, 2, 3, 4, 5], 0], ["big", [6, 5, 4, 3, 2], 30],
]));
test("Yacht: Choice is the total; Yacht is 50", () => each("yacht", [
  ["choice", [1, 1, 3, 3, 5], 13], ["choice", [6, 6, 6, 6, 6], 30], ["yacht", [1, 1, 1, 1, 1], 50], ["yacht", [1, 1, 1, 1, 2], 0],
]));
test("Yacht: the best possible sheet is 297 (Wikipedia)", () => {
  const r = RULE_SETS.yacht, best = [[1, 1, 1, 1, 1], [2, 2, 2, 2, 2], [3, 3, 3, 3, 3], [4, 4, 4, 4, 4], [5, 5, 5, 5, 5], [6, 6, 6, 6, 6], [6, 6, 6, 5, 5], [6, 6, 6, 6, 6], [1, 2, 3, 4, 5], [2, 3, 4, 5, 6], [6, 6, 6, 6, 6], [6, 6, 6, 6, 6]];
  assert.equal(totals(r, best.map((d, i) => r.score(i, d))).total, 297);
});

test("Yatzy: Wikipedia's 2-2-5-5-5 example in every category", () => each("yatzy", [
  ["full", [2, 2, 5, 5, 5], 19], ["chance", [2, 2, 5, 5, 5], 19], ["n5", [2, 2, 5, 5, 5], 15], ["three", [2, 2, 5, 5, 5], 15],
  ["twopair", [2, 2, 5, 5, 5], 14], ["pair", [2, 2, 5, 5, 5], 10], ["n2", [2, 2, 5, 5, 5], 4],
  ["four", [2, 2, 5, 5, 5], 0], ["small", [2, 2, 5, 5, 5], 0], ["large", [2, 2, 5, 5, 5], 0], ["yatzy", [2, 2, 5, 5, 5], 0], ["n6", [2, 2, 5, 5, 5], 0],
]));
test("Yatzy: One Pair takes the highest pair; Two Pairs needs two different pairs", () => each("yatzy", [
  ["pair", [3, 3, 6, 6, 1], 12], ["pair", [1, 2, 3, 4, 6], 0], ["pair", [4, 4, 4, 4, 4], 8],
  ["twopair", [3, 3, 5, 5, 1], 16], ["twopair", [5, 5, 5, 5, 1], 0], ["twopair", [6, 6, 6, 6, 6], 0], ["twopair", [1, 1, 2, 3, 4], 0],
]));
test("Yatzy: three and four of a kind count only the matching dice", () => each("yatzy", [
  ["three", [4, 4, 4, 1, 6], 12], ["three", [4, 4, 1, 1, 6], 0], ["three", [6, 6, 6, 6, 6], 18],
  ["four", [2, 2, 2, 2, 5], 8], ["four", [2, 2, 2, 5, 5], 0], ["four", [6, 6, 6, 6, 6], 24],
]));
test("Yatzy: straights are 15 and 20; Full House needs two different numbers; Yatzy is 50", () => each("yatzy", [
  ["small", [1, 2, 3, 4, 5], 15], ["small", [2, 3, 4, 5, 6], 0], ["large", [2, 3, 4, 5, 6], 20], ["large", [1, 2, 3, 4, 5], 0],
  ["full", [6, 6, 6, 5, 5], 28], ["full", [6, 6, 6, 6, 6], 0], ["full", [6, 6, 5, 5, 4], 0],
  ["chance", [6, 6, 6, 6, 6], 30], ["yatzy", [3, 3, 3, 3, 3], 50], ["yatzy", [3, 3, 3, 3, 4], 0],
]));
test("Yatzy: 63 upper points earn the 50 bonus, 62 do not; the best possible sheet is 374 (Wikipedia)", () => {
  const r = RULE_SETS.yatzy, blank = r.cats.map(() => null);
  const s63 = blank.slice(); [3, 6, 9, 12, 15, 18].forEach((v, i) => { s63[i] = v; });
  assert.deepEqual(totals(r, s63), { upper: 63, lower: 0, bonus: 50, total: 113, filled: 6 });
  const s62 = s63.slice(); s62[0] = 2;
  assert.equal(totals(r, s62).bonus, 0); assert.equal(totals(r, s62).total, 62);
  // Wikipedia's breakdown: 5 10 15 20 25 30, bonus 50, then 12 22 18 24 15 20 28 30 50
  const best = [[1, 1, 1, 1, 1], [2, 2, 2, 2, 2], [3, 3, 3, 3, 3], [4, 4, 4, 4, 4], [5, 5, 5, 5, 5], [6, 6, 6, 6, 6], [6, 6, 1, 2, 3], [6, 6, 5, 5, 1], [6, 6, 6, 1, 2], [6, 6, 6, 6, 1], [1, 2, 3, 4, 5], [2, 3, 4, 5, 6], [6, 6, 6, 5, 5], [6, 6, 6, 6, 6], [6, 6, 6, 6, 6]];
  const pts = best.map((d, i) => r.score(i, d));
  assert.deepEqual(pts, [5, 10, 15, 20, 25, 30, 12, 22, 18, 24, 15, 20, 28, 30, 50]);
  assert.equal(totals(r, pts).total, 374);
});

test("Generala: number rows add the matching dice (Wikipedia: 4-4-4-2-6 is 12 in Fours)", () => each("generala", [
  ["n4", [4, 4, 4, 2, 6], 12], ["n1", [1, 1, 2, 3, 4], 2], ["n6", [6, 6, 6, 6, 6], 30], ["n3", [1, 2, 4, 5, 6], 0], ["n2", [2, 2, 2, 1, 1], 6], ["n5", [5, 1, 1, 1, 1], 5],
]));
test("Generala: Straight 20, Full House 30, Four of a Kind 40, Generala 50", () => each("generala", [
  ["straight", [1, 2, 3, 4, 5], 20], ["straight", [2, 3, 4, 5, 6], 20], ["straight", [1, 3, 4, 5, 6], 0], ["straight", [1, 2, 3, 4, 4], 0],
  ["full", [3, 3, 3, 1, 1], 30], ["full", [3, 3, 3, 3, 3], 0], ["full", [3, 3, 1, 1, 2], 0],
  ["four", [5, 5, 5, 5, 2], 40], ["four", [5, 5, 5, 2, 2], 0], ["four", [5, 5, 5, 5, 5], 40],
  ["generala", [2, 2, 2, 2, 2], 50], ["generala", [2, 2, 2, 2, 3], 0],
]));
test("Generala: 5 extra for a Straight, Full House or Four of a Kind off the first roll, nothing extra elsewhere", () => each("generala", [
  ["straight", [1, 2, 3, 4, 5], 25, true], ["full", [3, 3, 3, 1, 1], 35, true], ["four", [5, 5, 5, 5, 2], 45, true],
  ["generala", [2, 2, 2, 2, 2], 50, true], ["n4", [4, 4, 4, 2, 6], 12, true], ["straight", [1, 3, 4, 5, 6], 0, true], ["full", [3, 3, 1, 1, 2], 0, true],
]));
test("no bonus line outside Yatzy", () => {
  for (const id of ["yacht", "generala"]) { const r = RULE_SETS[id], s = r.cats.map((c) => (c.upper ? 5 * c.upper : null)); assert.equal(totals(r, s).bonus, 0); assert.equal(totals(r, s).total, 105); }
});
