// The game engine: turns, rolls, holds, real-dice entry, the end, and the computers playing whole games.
import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../js/engine.mjs";
import { RULE_SETS } from "../js/rules.mjs";
import { makeSolver, stateOf } from "../js/solver.mjs";
import { decide, holdFor } from "../js/bots.mjs";

const seq = (list) => { let i = 0; return () => (list[i++ % list.length] - 0.5) / 6; };   // rng that yields these faces in order
const two = () => E.newGame({ rules: "yacht", seats: [{ name: "A" }, { name: "B" }] });

test("a turn: three rolls at most, held dice stay, the row is scored once", () => {
  const s = two();
  assert.throws(() => E.score(s, 0), /Roll first/);
  E.roll(s, seq([6, 6, 2, 3, 6])); assert.deepEqual(s.dice, [6, 6, 2, 3, 6]); assert.equal(s.roll, 1);
  E.toggleKeep(s, 0); E.toggleKeep(s, 1); E.toggleKeep(s, 4);
  E.roll(s, seq([6, 1])); assert.deepEqual(s.dice, [6, 6, 6, 1, 6]); assert.equal(s.roll, 2);
  assert.deepEqual(s.keep, [true, true, false, false, true], "holds carry to the next roll");
  E.toggleKeep(s, 2);
  E.roll(s, seq([6])); assert.deepEqual(s.dice, [6, 6, 6, 6, 6]); assert.equal(s.roll, 3);
  assert.throws(() => E.roll(s, seq([1])), /No roll left/);
  E.score(s, 11);
  assert.equal(s.sheets[0][11], 50); assert.equal(s.turn, 1); assert.equal(s.roll, 0); assert.deepEqual(s.dice, [0, 0, 0, 0, 0]);
  E.roll(s, seq([1, 2, 3, 4, 5])); E.score(s, 8); assert.equal(s.sheets[1][8], 30); assert.equal(s.turn, 0); assert.equal(s.round, 2);
  E.roll(s, seq([1, 1, 1, 1, 1]));
  assert.throws(() => E.score(s, 11), /taken/);
});
test("rolling with every die held is refused", () => {
  const s = two(); E.roll(s, seq([1, 2, 3, 4, 5])); for (let i = 0; i < 5; i++) E.toggleKeep(s, i);
  assert.equal(E.canRoll(s), false); assert.throws(() => E.roll(s), /No roll left/);
});
test("real dice: five faces make a roll, held dice stay through a reroll, the last die can be taken back", () => {
  const s = E.newGame({ rules: "yatzy", seats: [{ name: "A" }], real: true });
  assert.throws(() => E.roll(s), /No roll left/, "real-dice games never roll on screen");
  [4, 4, 2, 6].forEach((f) => E.enterDie(s, f)); assert.equal(s.roll, 0); assert.equal(E.diceReady(s), false);
  E.enterDie(s, 1); assert.equal(s.roll, 1); assert.equal(E.diceReady(s), true);
  E.backDie(s); assert.equal(s.roll, 0); assert.deepEqual(s.dice, [4, 4, 2, 6, 0]);
  E.enterDie(s, 4); assert.equal(s.roll, 1);
  E.toggleKeep(s, 0); E.toggleKeep(s, 1); E.toggleKeep(s, 4);
  E.rerollReal(s); assert.deepEqual(s.dice, [4, 4, 0, 0, 4]); assert.equal(E.diceReady(s), false);
  E.enterDie(s, 4); E.enterDie(s, 3); assert.equal(s.roll, 2); assert.deepEqual(s.dice, [4, 4, 4, 3, 4]);
  E.score(s, 9); assert.equal(s.sheets[0][9], 16, "four fours in Four of a Kind");
  assert.throws(() => E.enterDie(s, 7), /1 to 6/);
});
test("real dice: taking back a die on the third roll removes the last die typed, never a held one, and the held dice stay held", () => {
  // seen on the live site (build 2): dice 4 and 5 held through two rerolls, third roll typed, Undo cleared die 5 (a held die)
  const s = E.newGame({ rules: "yacht", seats: [{ name: "A" }, { name: "B" }], real: true });
  [6, 5, 3, 2, 1].forEach((f) => E.enterDie(s, f));
  E.toggleKeep(s, 3); E.toggleKeep(s, 4); E.rerollReal(s); [4, 1, 4].forEach((f) => E.enterDie(s, f)); assert.equal(s.roll, 2);
  E.rerollReal(s); [4, 1, 6].forEach((f) => E.enterDie(s, f)); assert.equal(s.roll, 3); assert.deepEqual(s.dice, [4, 1, 6, 2, 1]);
  E.backDie(s);
  assert.deepEqual(s.dice, [4, 1, 0, 2, 1], "the 6 typed last is the one taken back");
  assert.equal(s.roll, 2); assert.deepEqual(s.keep, [false, false, false, true, true], "the two held dice are still held");
  E.backDie(s); assert.deepEqual(s.dice, [4, 0, 0, 2, 1], "and then the one typed before it");
  E.enterDie(s, 5); E.enterDie(s, 5); assert.equal(s.roll, 3); assert.deepEqual(s.dice, [4, 5, 5, 2, 1]);
  // on the second roll, letting go of a held die does not make it "the last die typed"
  const t = E.newGame({ rules: "yacht", seats: [{ name: "A" }], real: true });
  [1, 2, 3, 4, 5].forEach((f) => E.enterDie(t, f)); E.toggleKeep(t, 4); E.rerollReal(t); [6, 6, 6, 2].forEach((f) => E.enterDie(t, f)); assert.equal(t.roll, 2);
  E.toggleKeep(t, 4); E.backDie(t); assert.deepEqual(t.dice, [6, 6, 6, 0, 5]); assert.equal(t.roll, 1);
  // a game saved by build 2 has no entry list: the old behaviour still works
  const u = E.newGame({ rules: "yacht", seats: [{ name: "A" }], real: true }); [1, 2, 3].forEach((f) => E.enterDie(u, f)); delete u.ent;
  E.backDie(u); assert.deepEqual(u.dice, [1, 2, 0, 0, 0]);
});
test("Generala: five the same off the first roll ends a game between players at once; not solo, not after rerolling", () => {
  const g = (n) => E.newGame({ rules: "generala", seats: Array.from({ length: n }, (_, i) => ({ name: "P" + i })) });
  let s = g(2); E.roll(s, seq([3, 3, 3, 3, 3])); E.score(s, 9);
  assert.equal(s.over, true); assert.deepEqual(s.winners, [0]); assert.equal(s.instant, 0);
  s = g(1); E.roll(s, seq([3, 3, 3, 3, 3])); E.score(s, 9); assert.equal(s.over, false); assert.equal(s.sheets[0][9], 50);
  s = g(2); E.roll(s, seq([3, 3, 3, 3, 1])); for (let i = 0; i < 4; i++) E.toggleKeep(s, i); E.roll(s, seq([3])); E.score(s, 9);
  assert.equal(s.over, false); assert.equal(s.sheets[0][9], 50);
});
test("Generala: a Full House off the first roll is 35, after a reroll 30", () => {
  let s = E.newGame({ rules: "generala", seats: [{ name: "A" }] }); E.roll(s, seq([2, 2, 5, 5, 5])); assert.equal(E.scoreNow(s, 7), 35);
  s = E.newGame({ rules: "generala", seats: [{ name: "A" }] }); E.roll(s, seq([2, 2, 5, 5, 1])); for (let i = 0; i < 4; i++) E.toggleKeep(s, i); E.roll(s, seq([5])); assert.equal(E.scoreNow(s, 7), 30);
});
test("holdFor picks the right dice for a keep", () => {
  assert.deepEqual(holdFor([6, 2, 6, 3, 6], [6, 6]), [true, false, true, false, false]);
  assert.deepEqual(holdFor([1, 2, 3, 4, 5], []), [false, false, false, false, false]);
});

// whole games by each computer, with a fixed stream of dice
function rngFrom(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function playOut(rules, level, S, V, rng) {
  const s = E.newGame({ rules, seats: [{ name: "C", kind: "computer", level }] });
  let guard = 0;
  while (!s.over) {
    if (++guard > 500) throw new Error("stuck");
    if (s.roll === 0) { E.roll(s, rng); continue; }
    const d = decide(level, S, V, s.sheets[0], s.dice, s.roll);
    if (d.t === "roll") { assert.ok(s.roll < 3 && d.keep.some((k) => !k), "a legal reroll"); s.keep = d.keep; E.roll(s, rng); } else E.score(s, d.c);
  }
  return E.totalOf(s, 0).total;
}
test("every level finishes legal games in every rule set; with the same dice stream Perfect out-scores Medium out-scores Easy over 300 games", () => {
  for (const id of ["yacht", "generala"]) {
    const S = makeSolver(RULE_SETS[id]), V = S.solveAll().V, avg = {};
    for (const level of ["easy", "medium", "perfect"]) { const rng = rngFrom(12345); let t = 0; for (let g = 0; g < 300; g++) t += playOut(id, level, S, V, rng); avg[level] = t / 300; }
    assert.ok(avg.perfect > avg.medium && avg.medium > avg.easy, id + " " + JSON.stringify(avg));
    assert.ok(Math.abs(avg.perfect - V[0]) < 12, `${id}: Perfect's ${avg.perfect} is near the solver's ${V[0]}`);
  }
  const S = makeSolver(RULE_SETS.yatzy);
  for (const level of ["easy", "medium"]) { const t = playOut("yatzy", level, S, null, rngFrom(7)); assert.ok(t > 0 && t <= 374); }
});
test("stateOf reads a sheet: filled rows and the capped upper total", () => {
  const r = RULE_SETS.yatzy, sh = r.cats.map(() => null); sh[5] = 30; sh[4] = 25; sh[3] = 16; sh[14] = 50;
  assert.deepEqual(stateOf(r, sh), { mask: (1 << 5) | (1 << 4) | (1 << 3) | (1 << 14), u: 63 });
  sh[3] = 4; assert.equal(stateOf(r, sh).u, 59);
  assert.equal(stateOf(RULE_SETS.yacht, RULE_SETS.yacht.cats.map((c) => (c.upper ? 5 : null))).u, 0);
});
