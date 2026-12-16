// The computers. Each sees exactly what a player sees: its own sheet and the dice on the table.
//   easy    keeps its most common number, rolls three times, then takes whatever scores most right now.
//   medium  plays each turn for the most points this turn with exact odds, but never plans the sheet.
//   perfect plays the solved table: the most expected final score at every decision.
import { stateOf } from "./solver.mjs";

export const LEVELS = [
  { id: "easy", name: "Easy" },
  { id: "medium", name: "Medium" },
  { id: "perfect", name: "Perfect" },
];
export const LEVEL_NAME = { easy: "Easy", medium: "Medium", perfect: "Perfect" };

// which of the five dice make up the wanted keep (a sorted list of faces)
export function holdFor(dice, wanted) {
  const left = wanted.slice(), keep = [false, false, false, false, false];
  dice.forEach((d, i) => { const j = left.indexOf(d); if (j >= 0) { left.splice(j, 1); keep[i] = true; } });
  return keep;
}

// S = makeSolver(rules), V = the solved table (needed for perfect; null is fine for the others).
// Returns { t: "score", c } or { t: "roll", keep: [5 booleans] }.
export function decide(level, S, V, sheet, dice, rollNo) {
  const rules = S.rules;
  if (level === "easy") {
    const n = [0, 0, 0, 0, 0, 0, 0]; dice.forEach((d) => n[d]++);
    let face = 6; for (let f = 6; f >= 1; f--) if (n[f] > n[face]) face = f;
    if (rollNo < 3 && n[face] < 5) return { t: "roll", keep: dice.map((d) => d === face) };
    let best = -1, bc = -1;
    rules.cats.forEach((_, c) => { if (sheet[c] != null) return; const p = rules.score(c, dice, rollNo === 1); if (p > best) { best = p; bc = c; } });
    return { t: "score", c: bc };
  }
  const st = stateOf(rules, sheet);
  const a = S.analyse(level === "perfect" ? V : null, st.mask, st.u, dice, rollNo);
  if (a.bestIsKeep) return { t: "roll", keep: holdFor(dice, a.keeps[0].dice) };
  return { t: "score", c: a.cats[0].c };
}
