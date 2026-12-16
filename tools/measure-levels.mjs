// Measure the three computers:  node tools/measure-levels.mjs [games per level] [yacht|yatzy|generala|all]
// One process. Each level plays that many whole solo games per rule set with its own dice stream (fixed seeds,
// so a run can be repeated). Head to head: game i of one level against game i of the other, a tie counts half;
// in Generala five the same off the first roll wins at once (the earlier round wins, the same round is a tie).
// Writes js/strength-data.mjs (never edit it by hand).
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import * as E from "../js/engine.mjs";
import { RULE_SETS, RULE_IDS } from "../js/rules.mjs";
import { makeSolver, unpackTable, TABLE_FORMAT } from "../js/solver.mjs";
import { decide } from "../js/bots.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const N = Math.max(100, +process.argv[2] || 20000);
const which = process.argv[3] || "all";
const ids = which === "all" ? RULE_IDS : [which];
const LV = ["easy", "medium", "perfect"];
const SEED = { easy: 101, medium: 202, perfect: 303 };
const outFile = path.join(root, "js", "strength-data.mjs");

function rngFrom(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// one solo game; returns the total and, for Generala, the round a first-roll five of a kind was scored (0 = never)
function playOut(id, level, S, V, rng) {
  const rules = RULE_SETS[id], s = E.newGame({ rules: id, seats: [{ name: "C", kind: "computer", level }] });
  const gen = rules.firstRoll ? rules.cats.findIndex((c) => c.id === "generala") : -1;
  let instant = 0, guard = 0;
  while (!s.over) {
    if (++guard > 500) throw new Error("stuck");
    if (s.roll === 0) { E.roll(s, rng); continue; }
    const d = decide(level, S, V, s.sheets[0], s.dice, s.roll);
    if (d.t === "roll") { s.keep = d.keep; E.roll(s, rng); }
    else { if (d.c === gen && s.roll === 1 && !instant && s.dice.every((x) => x === s.dice[0])) instant = s.round; E.score(s, d.c); }
  }
  return { total: E.totalOf(s, 0).total, instant };
}
const beat = (a, b) => {          // 1, 0.5 or 0 for a against b
  if (a.instant || b.instant) { if (!b.instant) return 1; if (!a.instant) return 0; return a.instant < b.instant ? 1 : a.instant > b.instant ? 0 : 0.5; }
  return a.total > b.total ? 1 : a.total < b.total ? 0 : 0.5;
};

let out = {};
if (fs.existsSync(outFile)) { try { out = JSON.parse(fs.readFileSync(outFile, "utf8").replace(/^[^{]*/, "").replace(/;\s*$/, "")) || {}; } catch { out = {}; } }
for (const id of ids) {
  if (os.freemem() < 1.5e9) { console.error("under 1.5 GB of memory free: not starting " + id); process.exit(2); }
  const S = makeSolver(RULE_SETS[id]);
  const buf = fs.readFileSync(path.join(root, "data", id + ".bin"));
  const V = unpackTable(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), TABLE_FORMAT[id]);
  const res = {}, t0 = Date.now();
  for (const level of LV) {
    const rng = rngFrom(SEED[level] + RULE_IDS.indexOf(id) * 1000), list = [];
    let last = Date.now();
    for (let g = 0; g < N; g++) { list.push(playOut(id, level, S, V, rng)); if (Date.now() - last > 15000) { last = Date.now(); console.log(`  ${id} ${level} ${g + 1}/${N}  ${((Date.now() - t0) / 1000).toFixed(0)} s`); } }
    res[level] = list;
  }
  const avg = {}, se = {}, sd = {};
  for (const level of LV) {
    const xs = res[level].map((r) => r.total), m = xs.reduce((a, b) => a + b, 0) / N, v = xs.reduce((a, b) => a + (b - m) * (b - m), 0) / (N - 1);
    avg[level] = +m.toFixed(2); sd[level] = +Math.sqrt(v).toFixed(1); se[level] = +Math.sqrt(v / N).toFixed(2);
  }
  const h2h = {};
  for (const [a, b] of [["medium", "easy"], ["perfect", "easy"], ["perfect", "medium"]]) { let w = 0; for (let i = 0; i < N; i++) w += beat(res[a][i], res[b][i]); h2h[a + ">" + b] = +(w / N).toFixed(4); }
  out[id] = { games: N, avg, sd, se, h2h, solver: +V[0].toFixed(2), seconds: +((Date.now() - t0) / 1000).toFixed(0) };
  console.log(`${RULE_SETS[id].name}: ${JSON.stringify(out[id])}`);
}
// ratings for the game log: Medium fixed at 1200, the others placed by their measured win rate against Medium in Yacht
if (out.yacht) {
  const gap = (p) => 400 * Math.log10(Math.min(0.999, Math.max(0.001, p)) / (1 - Math.min(0.999, Math.max(0.001, p))));
  out.ratings = { easy: Math.round(1200 - gap(out.yacht.h2h["medium>easy"])), medium: 1200, perfect: Math.round(1200 + gap(out.yacht.h2h["perfect>medium"])) };
}
out.measured = new Date().toISOString().slice(0, 10);
fs.writeFileSync(outFile, "// Written by tools/measure-levels.mjs. Do not edit by hand.\nexport const STRENGTH = " + JSON.stringify(out, null, 2) + ";\n");
console.log("ratings " + JSON.stringify(out.ratings));
