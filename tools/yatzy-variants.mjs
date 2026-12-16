// Why is the one published Yatzy figure (248.63, Larsson & Sjoberg, KTH 2012) not our 248.44?
// Solves Yatzy under looser readings of two rules to see which, if any, gives the published number.
//   node tools/yatzy-variants.mjs            (about 2 minutes per variant, one process)
import { RULE_SETS } from "../js/rules.mjs";
import { makeSolver } from "../js/solver.mjs";

const base = RULE_SETS.yatzy;
const counts = (dice) => { const c = [0, 0, 0, 0, 0, 0, 0]; for (const d of dice) c[d]++; return c; };
const sum = (d) => d.reduce((a, b) => a + b, 0);
const variant = (name, { fiveIsFull, fourIsTwoPairs }) => ({ ...base, name, score(ci, dice, first) {
  const c = counts(dice), id = base.cats[ci].id;
  if (id === "full" && fiveIsFull && c.includes(5)) return sum(dice);
  if (id === "twopair" && fourIsTwoPairs) { const f = c.findIndex((n, i) => i > 0 && n >= 4); if (f > 0) return 4 * f; }
  return base.score(ci, dice, first);
} });
const which = process.argv[2] || "all";
const list = [
  ["A", "five of a kind also counts as a Full House", { fiveIsFull: true }],
  ["B", "four of a kind also counts as Two Pairs", { fourIsTwoPairs: true }],
  ["C", "both", { fiveIsFull: true, fourIsTwoPairs: true }],
].filter((v) => which === "all" || v[0] === which);
for (const [tag, name, o] of list) {
  const t0 = Date.now(), { V } = makeSolver(variant(name, o)).solveAll();
  console.log(`${tag}: ${name}: ${V[0].toFixed(4)}  (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
