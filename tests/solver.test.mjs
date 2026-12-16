// The solver checked three ways: end states small enough to work out by hand, a separate brute-force
// search over ordered dice, and the stored tables against a fresh solve.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { RULE_SETS } from "../js/rules.mjs";
import { makeSolver, ROLLS, ROLL_P, NR, KEEPS, unpackTable, TABLE_FORMAT, stateOf } from "../js/solver.mjs";

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);
const solved = {};
const solve = (id) => (solved[id] ||= (() => { const S = makeSolver(RULE_SETS[id]); return { S, V: S.solveAll().V }; })());
const only = (rules, ids) => { let m = (1 << rules.cats.length) - 1; for (const id of ids) m &= ~(1 << rules.cats.findIndex((c) => c.id === id)); return m; };

test("dice tables: 252 rolls whose chances add to 1, 462 keeps", () => {
  assert.equal(NR, 252); assert.equal(KEEPS.length, 462);
  near([...ROLL_P].reduce((a, b) => a + b, 0), 1, 1e-12);
  near(ROLL_P[ROLLS.findIndex((d) => d.join("") === "11111")], 1 / 7776, 1e-15);
  near(ROLL_P[ROLLS.findIndex((d) => d.join("") === "12345")], 120 / 7776, 1e-15);
});

// ---- by hand -------------------------------------------------------------------------------------------
test("by hand: only Yacht left = 50 x the chance of five of a kind in three rolls (347897 / 7558272)", () => {
  const { S, V } = solve("yacht");
  near(V[S.idx(only(S.rules, ["yacht"]), 0)], 50 * 347897 / 7558272, 1e-9);     // 4.6029 %, the well-known figure
});
test("by hand: only Sixes left = 6 x 5 x (1 - (5/6)^3)", () => {
  const { S, V } = solve("yacht");
  near(V[S.idx(only(S.rules, ["n6"]), 0)], 30 * (1 - Math.pow(5 / 6, 3)), 1e-9);  // each die gets three tries at a six
});
test("by hand: only Choice left = 5 x 14/3 (keep 5-6 after roll one, 4-5-6 after roll two)", () => {
  // one die, last reroll: 3.5. Second roll: keep 4+ -> (4+5+6)/6 + 3.5/2 = 4.25. First roll: keep 5+ -> 11/6 + 4.25 x 4/6 = 14/3.
  const { S, V } = solve("yacht");
  near(V[S.idx(only(S.rules, ["choice"]), 0)], 5 * 14 / 3, 1e-9);
});
test("by hand: only Ones left in Yatzy at 57 upper points -> the bonus is out of reach, value 5 x 91/216", () => {
  const { S, V } = solve("yatzyEnd");
  near(V[S.idx(only(S.rules, ["n1"]), 57)], 5 * 91 / 216, 1e-9);
});
test("by hand: only Sixes left in Yatzy at 57 upper points: one six is enough for the 50 bonus", () => {
  // points: 30 x 91/216. Bonus: 50 x chance of at least one six in the end = 1 - (125/216)^5 (each die misses three times).
  const { S, V } = solve("yatzyEnd");
  near(V[S.idx(only(S.rules, ["n6"]), 57)], 30 * 91 / 216 + 50 * (1 - Math.pow(125 / 216, 5)), 1e-9);
});
test("by hand: Generala with only Generala left: 50 x 347897 / 7558272", () => {
  const { S, V } = solve("generala");
  near(V[S.idx(only(S.rules, ["generala"]), 0)], 50 * 347897 / 7558272, 1e-9);
});

// ---- brute force ---------------------------------------------------------------------------------------
// A separate search that shares no code with the solver's tables: ordered dice, every one of the 32 keep
// patterns, every ordered reroll, remembered by position. Slow, so only for small end games.
function brute(rules, sheet0) {
  const C = rules.cats.length, memoState = new Map();
  const gain = (sheet, c, pts) => {
    if (!rules.bonus || !rules.cats[c].upper) return pts;
    let up = 0; rules.cats.forEach((k, i) => { if (k.upper && sheet[i] != null) up += sheet[i]; });
    return pts + (up < rules.bonus.at && up + pts >= rules.bonus.at ? rules.bonus.pts : 0);
  };
  function state(sheet) {
    const open = []; for (let c = 0; c < C; c++) if (sheet[c] == null) open.push(c);
    if (!open.length) return 0;
    let up = 0; if (rules.bonus) rules.cats.forEach((k, i) => { if (k.upper && sheet[i] != null) up += sheet[i]; });
    const sk = open.join(",") + "|" + (rules.bonus ? Math.min(up, rules.bonus.at) : 0);
    if (memoState.has(sk)) return memoState.get(sk);
    const memo = new Map();
    const stopVal = (dice, first) => { let m = -1; for (const c of open) { const p = rules.score(c, dice, first); const s2 = sheet.slice(); s2[c] = p; const v = gain(sheet, c, p) + state(s2); if (v > m) m = v; } return m; };
    function after(dice, rollNo) {                      // dice sorted; value with rollNo rolls made
      const mk = ((((dice[0] * 6 + dice[1]) * 6 + dice[2]) * 6 + dice[3]) * 6 + dice[4]) * 4 + rollNo; if (memo.has(mk)) return memo.get(mk);
      let best = stopVal(dice, rollNo === 1 && rules.firstRoll);
      if (rollNo < 3) for (let pat = 0; pat < 31; pat++) {     // pat bit set = that die is kept; 31 (keep all) is the stop above
        const kept = dice.filter((_, i) => pat >> i & 1), m = 5 - kept.length; let tot = 0; const n = Math.pow(6, m);
        for (let x = 0; x < n; x++) { const d = kept.slice(); let y = x; for (let j = 0; j < m; j++) { d.push(1 + y % 6); y = Math.floor(y / 6); } d.sort(); tot += after(d, rollNo + 1); }
        if (tot / n > best) best = tot / n;
      }
      memo.set(mk, best); return best;
    }
    let tot = 0;
    for (let x = 0; x < 7776; x++) { const d = []; let y = x; for (let j = 0; j < 5; j++) { d.push(1 + y % 6); y = Math.floor(y / 6); } d.sort(); tot += after(d, 1); }
    memoState.set(sk, tot / 7776); return tot / 7776;
  }
  return state(sheet0);
}
const sheetWith = (rules, openIds, upperPts = 0) => { const s = rules.cats.map((c) => (openIds.includes(c.id) ? null : 0)); if (upperPts) s[rules.cats.findIndex((c) => c.upper && !openIds.includes(c.id))] = upperPts; return s; };

test("brute force agrees: Yacht with Full House, Big Straight and Fours left (3 turns)", () => {
  const { S, V } = solve("yacht"), rules = S.rules, open = ["full", "big", "n4"];
  near(V[S.idx(only(rules, open), 0)], brute(rules, sheetWith(rules, open)), 1e-9);
});
test("brute force agrees: Generala with Straight and Four of a Kind left (first-roll extras)", () => {
  const { S, V } = solve("generala"), rules = S.rules, open = ["straight", "four"];
  near(V[S.idx(only(rules, open), 0)], brute(rules, sheetWith(rules, open)), 1e-9);
});
test("brute force agrees: Yatzy with Sixes and Two Pairs left at 51 upper points (bonus in play)", () => {
  const { S, V } = solve("yatzyEnd"), rules = S.rules, open = ["n6", "twopair"];
  near(V[S.idx(only(rules, open), 51)], brute(rules, sheetWith(rules, open, 51)), 1e-9);
});

// ---- the stored tables ---------------------------------------------------------------------------------
const load = (id) => { const b = fs.readFileSync(new URL(`../data/${id}.bin`, import.meta.url)); return unpackTable(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), TABLE_FORMAT[id]); };
test("stored Yacht and Generala tables equal a fresh solve", () => {
  for (const id of ["yacht", "generala"]) { const { V } = solve(id), T = load(id); assert.equal(T.length, V.length); for (let i = 0; i < V.length; i++) near(T[i], V[i], 1e-4); }
});
test("stored Yatzy table: right size, and its end states equal a fresh solve to 1/128 point", () => {
  const { S, V } = solve("yatzyEnd"), T = load("yatzy");
  assert.equal(T.length, S.size);
  let n = 0; for (let i = 0; i < V.length; i++) if (V[i] > 0) { near(T[i], V[i], 1 / 256 + 1e-6); n++; }
  assert.ok(n > 5000, "compared " + n + " states");
});
test("analyse: with 6-6-6-6-6 on the last roll and only Yacht + Ones open, Yacht is best and Ones costs 50 minus what Yacht is still worth", () => {
  const { S, V } = solve("yacht"), rules = S.rules, sheet = sheetWith(rules, ["yacht", "n1"]);
  const st = stateOf(rules, sheet), a = S.analyse(V, st.mask, st.u, [6, 6, 6, 6, 6], 3);
  assert.equal(rules.cats[a.cats[0].c].id, "yacht"); assert.equal(a.cats[0].pts, 50); assert.equal(a.keeps.length, 0);
  near(a.best, 50 + 5 * 91 / 216, 1e-9);
  near(a.cats[1].ev, 0 + 50 * 347897 / 7558272, 1e-9);
});

// "yatzyEnd" = Yatzy solved only for sheets with at most 3 categories open (the full solve takes minutes; tools/solve.mjs does it).
solved.yatzyEnd = (() => {
  const S = makeSolver(RULE_SETS.yatzy), V = new Float64Array(S.size);
  const pop = (m) => { let n = 0; while (m) { n += m & 1; m >>= 1; } return n; };
  for (let mask = S.FULL - 1; mask >= 0; mask--) if (S.C - pop(mask) <= 3) for (let u = 0; u < S.W; u++) if (S.reachable(mask, u)) V[S.idx(mask, u)] = S.turn(V, mask, u);
  return { S, V };
})();
