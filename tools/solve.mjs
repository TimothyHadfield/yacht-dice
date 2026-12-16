// Solve a rule set exactly and write its table:  node tools/solve.mjs yacht|yatzy|generala|all
// One process. Yacht and Generala take under a second; Yatzy (2.1 million states) a few minutes.
// Writes data/<rules>.bin and the facts about the solve into js/solved-data.mjs (never edit either by hand).
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { RULE_SETS, RULE_IDS } from "../js/rules.mjs";
import { makeSolver, packTable, TABLE_FORMAT } from "../js/solver.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const which = process.argv[2] || "all";
const ids = which === "all" ? RULE_IDS : [which];
const metaFile = path.join(root, "js", "solved-data.mjs");
let meta = {};
if (fs.existsSync(metaFile)) meta = JSON.parse(fs.readFileSync(metaFile, "utf8").replace(/^[^{]*/, "").replace(/;\s*$/, ""));

for (const id of ids) {
  const rules = RULE_SETS[id];
  if (!rules) { console.error("unknown rule set " + id); process.exit(1); }
  if (os.freemem() < 1.5e9) { console.error("under 1.5 GB of memory free: not starting " + id); process.exit(2); }
  const S = makeSolver(rules), t0 = Date.now();
  let last = 0;
  const { V, states } = S.solveAll((p) => { if (Date.now() - last > 10000) { last = Date.now(); console.log(`  ${id} ${(p * 100).toFixed(0)}%  ${((Date.now() - t0) / 1000).toFixed(0)} s`); } });
  const secs = (Date.now() - t0) / 1000, format = TABLE_FORMAT[id];
  const bytes = packTable(V, format);
  fs.mkdirSync(path.join(root, "data"), { recursive: true });
  fs.writeFileSync(path.join(root, "data", id + ".bin"), bytes);
  meta[id] = { start: +V[0].toFixed(4), states, entries: V.length, format, bytes: bytes.length, seconds: +secs.toFixed(1), solved: new Date().toISOString().slice(0, 10) };
  console.log(`${rules.name}: perfect solo play averages ${V[0].toFixed(4)} points. ${states} states, ${secs.toFixed(1)} s, ${bytes.length} bytes (${format}).`);
}
fs.writeFileSync(metaFile, "// Written by tools/solve.mjs. Do not edit by hand.\nexport const SOLVED = " + JSON.stringify(meta, null, 2) + ";\n");
