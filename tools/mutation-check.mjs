// Are the tests able to fail?  node tools/mutation-check.mjs [rules|solver|all]
// Copies the scoring rules, the solver and their tests to a temp folder, breaks one rule at a time there
// and runs the tests: every break must make a test fail. Nothing in the project itself is changed.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const which = process.argv[2] || "all";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "yacht-mut-"));
for (const d of ["js", "tests", "data"]) fs.mkdirSync(path.join(tmp, d));
for (const f of ["js/rules.mjs", "js/solver.mjs", "js/solved-data.mjs", "tests/rules.test.mjs", "tests/solver.test.mjs", "data/yacht.bin", "data/generala.bin", "data/yatzy.bin"]) fs.copyFileSync(path.join(root, f), path.join(tmp, f));

const UP = "if (ci < 6) return c[ci + 1] * (ci + 1);", UPX = "if (ci < 6) return c[ci + 1] * (ci + 1) + 1;";
// [what is broken, file, find, replace, which occurrence (1 = first)]
const RULES = [
  ["Yacht number rows", UP, UPX, 1],
  ["Yacht Full House", "case 6: return fullHouse(c) ? sum(dice) : 0;", "case 6: return fullHouse(c) ? 25 : 0;"],
  ["Yacht Four of a Kind", "return f ? 4 * f : 0;", "return f ? sum(dice) : 0;"],
  ["Yacht Little Straight", "case 8: return isRun(c, 1) ? 30 : 0;", "case 8: return isRun(c, 1) ? 40 : 0;"],
  ["Yacht Big Straight", "case 9: return isRun(c, 2) ? 30 : 0;", "case 9: return isRun(c, 2) ? 40 : 0;"],
  ["Yacht Choice", "case 10: return sum(dice);", "case 10: return sum(dice) + 1;"],
  ["Yacht Yacht", "case 11: return faceWith(c, 5) ? 50 : 0;", "case 11: return faceWith(c, 5) ? 100 : 0;"],
  ["Yatzy number rows", UP, UPX, 2],
  ["Yatzy One Pair", "case 6: return 2 * faceWith(c, 2);", "case 6: return faceWith(c, 2);"],
  ["Yatzy Two Pairs (one pair counted twice)", "for (let f = a - 1; f >= 1; f--)", "for (let f = a; f >= 1; f--)"],
  ["Yatzy Three of a Kind", "case 8: return 3 * faceWith(c, 3);", "case 8: return faceWith(c, 3) ? sum(dice) : 0;"],
  ["Yatzy Four of a Kind", "case 9: return 4 * faceWith(c, 4);", "case 9: return faceWith(c, 4) ? sum(dice) : 0;"],
  ["Yatzy Small Straight", "case 10: return isRun(c, 1) ? 15 : 0;", "case 10: return isRun(c, 1) ? 30 : 0;"],
  ["Yatzy Large Straight", "case 11: return isRun(c, 2) ? 20 : 0;", "case 11: return isRun(c, 2) ? 30 : 0;"],
  ["Yatzy Full House", "case 12: return fullHouse(c) ? sum(dice) : 0;", "case 12: return fullHouse(c) ? 25 : 0;"],
  ["Yatzy Chance", "case 13: return sum(dice);", "case 13: return sum(dice) + 1;"],
  ["Yatzy Yatzy", "case 14: return faceWith(c, 5) ? 50 : 0;", "case 14: return faceWith(c, 5) ? 100 : 0;"],
  ["Yatzy bonus line (62 would not be refused)", "upper >= rules.bonus.at ?", "upper >= rules.bonus.at - 1 ?"],
  ["Full House (five the same allowed)", "c.includes(3) && c.includes(2);", "(c.includes(3) && c.includes(2)) || c.includes(5);"],
  ["Generala number rows", UP, UPX, 3],
  ["Generala Straight (2-3-4-5-6 refused)", "case 6: return isRun(c, 1) || isRun(c, 2) ? 20 + b : 0;", "case 6: return isRun(c, 1) ? 20 + b : 0;"],
  ["Generala Full House", "case 7: return fullHouse(c) ? 30 + b : 0;", "case 7: return fullHouse(c) ? 25 + b : 0;"],
  ["Generala Four of a Kind", "case 8: return faceWith(c, 4) ? 40 + b : 0;", "case 8: return faceWith(c, 4) ? 30 + b : 0;"],
  ["Generala Generala (first-roll extra added)", "case 9: return faceWith(c, 5) ? 50 : 0;", "case 9: return faceWith(c, 5) ? 50 + b : 0;"],
  ["Generala first-roll extra", "b = first ? 5 : 0;", "b = 0;"],
].map(([what, find, rep, nth]) => ({ what, file: "js/rules.mjs", test: "tests/rules.test.mjs", find, rep, nth: nth || 1 }));
const QUICK = "by hand|brute force agrees: Generala|analyse";
const SOLVER = [
  ["bonus never paid when the line is crossed", "(u < AT && nu >= AT ? BONUS : 0)", "(u < AT && nu > AT ? BONUS : 0)"],
  ["first-roll points ignored after roll one", "if (rules.firstRoll) fillStop(mask, SC1, stop1); else stop1.set(stop);", "stop1.set(stop);"],
  ["second reroll forgotten", "s += kP[j] * v2[kOut[j]]; k1[k] = s;", "s += kP[j] * stop[kOut[j]]; k1[k] = s;"],
  ["worst keep chosen instead of best", "if (v > m) m = v; } v2[d] = m;", "if (v < m) m = v; } v2[d] = m;"],
  ["future value of a row left out", "} else catBase[c] = V ? V[nm * W + u] : 0;", "} else catBase[c] = 0;"],
].map(([what, find, rep]) => ({ what, file: "js/solver.mjs", test: "tests/solver.test.mjs", find, rep, nth: 1, pattern: QUICK }));

const run = (m) => spawnSync(process.execPath, ["--test", "--test-reporter=tap"].concat(m.pattern ? ["--test-name-pattern", m.pattern] : [], [path.join(tmp, m.test)]), { encoding: "utf8" });
const failedNames = (out) => [...out.matchAll(/^\s*not ok \d+ - (.*)$/gm)].map((x) => x[1]).filter((n) => !/\.mjs$/.test(n));
let bad = 0;
for (const [name, list] of [["rules", RULES], ["solver", SOLVER]]) {
  if (which !== "all" && which !== name) continue;
  const base = run(list[0]);
  if (base.status !== 0) { console.log(`${name}: the unbroken code does not pass`); bad++; continue; }
  console.log(`${name}: unbroken code passes${list[0].pattern ? " (tests: " + list[0].pattern + ")" : ""}`);
  for (const m of list) {
    const file = path.join(tmp, m.file), orig = fs.readFileSync(file, "utf8");
    let at = -1; for (let i = 0; i < m.nth; i++) at = orig.indexOf(m.find, at + 1);
    if (at < 0) { console.log(`  NOT FOUND  ${m.what}`); bad++; continue; }
    fs.writeFileSync(file, orig.slice(0, at) + m.rep + orig.slice(at + m.find.length));
    const r = run(m); fs.writeFileSync(file, orig);
    const f = failedNames(r.stdout || "");
    if (r.status === 0 || !f.length) { console.log(`  SURVIVED   ${m.what}`); bad++; }
    else console.log(`  caught     ${m.what}  ->  ${f.length} test${f.length > 1 ? "s" : ""} failed, first: ${f[0].slice(0, 70)}`);
  }
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad ? `${bad} break(s) were not caught` : "every break was caught");
process.exit(bad ? 1 : 0);
