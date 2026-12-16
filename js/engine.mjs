// The game itself: whose turn, the three rolls, the sheets. Pure (plain JSON state), shared by play and real-dice mode.
import { RULE_SETS, totals } from "./rules.mjs";

// seats: [{ name, kind: "human" | "computer", level }]. real = real dice at a real table (faces are entered, not rolled).
export function newGame({ rules = "yacht", seats, real = false }) {
  const R = RULE_SETS[rules]; if (!R) throw new Error("Unknown rules");
  if (!seats || seats.length < 1 || seats.length > 6) throw new Error("1 to 6 players");
  return {
    v: 1, rules, n: seats.length, names: seats.map((p) => String(p.name)), kinds: seats.map((p) => p.kind || "human"), levels: seats.map((p) => p.level || null),
    sheets: seats.map(() => R.cats.map(() => null)), turn: 0, round: 1, roll: 0, dice: [0, 0, 0, 0, 0], keep: [false, false, false, false, false],
    real: !!real, over: false, winners: [], instant: -1, hist: [], dec: seats.map(() => []), missed: seats.map(() => 0),
  };
}
export const rulesOf = (s) => RULE_SETS[s.rules];
export const diceReady = (s) => s.roll >= 1 && s.dice.every((d) => d >= 1);
export const canRoll = (s) => !s.over && !s.real && s.roll < 3 && (s.roll === 0 || s.keep.some((k) => !k));
export const scoreNow = (s, c) => rulesOf(s).score(c, s.dice, s.roll === 1);
export const totalOf = (s, p) => totals(rulesOf(s), s.sheets[p]);

// Throw every die that is not held. rng() -> [0, 1).
export function roll(s, rng = Math.random) {
  if (!canRoll(s)) throw new Error("No roll left");
  for (let i = 0; i < 5; i++) if (s.roll === 0 || !s.keep[i]) s.dice[i] = 1 + Math.floor(rng() * 6);
  s.roll++; if (s.roll === 3) s.keep = [false, false, false, false, false];
  return s;
}
export function toggleKeep(s, i) {
  if (s.over || s.roll < 1 || s.roll > 2 || !s.dice[i] || !diceReady(s)) return s;
  s.keep[i] = !s.keep[i]; return s;
}
// ---- real dice: faces go in one at a time; a full set of five counts as the roll
export function enterDie(s, face) {
  if (s.over || !s.real || s.roll >= 3 && diceReady(s)) throw new Error("Nothing to enter");
  const i = s.dice.indexOf(0); if (i < 0) throw new Error("All five are in");
  if (!(face >= 1 && face <= 6)) throw new Error("A die shows 1 to 6");
  s.dice[i] = face; (s.ent || (s.ent = [])).push(i);   // ent = the dice typed for this roll, in order
  if (s.dice.every((d) => d >= 1)) { s.roll++; if (s.roll === 3) s.keep = [false, false, false, false, false]; }
  return s;
}
// take back the last die entered for this roll
export function backDie(s) {
  if (s.over || !s.real) return s;
  const full = s.dice.every((d) => d >= 1), ent = s.ent || [];
  let i = -1;
  if (ent.length && s.dice[ent[ent.length - 1]]) {
    i = ent.pop();
    // the third roll let go of the held dice; taking a die back returns to the second roll, so hold again every die not typed in this roll
    if (full && s.roll === 3) s.keep = s.dice.map((_, j) => j !== i && !ent.includes(j));
  } else for (let j = 4; j >= 0; j--) if (s.dice[j] && !(s.keep[j] && (!full || s.roll < 3))) { i = j; break; }   // a game saved before ent existed
  if (i < 0) return s;
  if (full) s.roll--;
  s.dice[i] = 0; return s;
}
// the dice not held were thrown again at the table: clear them for the new faces
export function rerollReal(s) {
  if (s.over || !s.real || !diceReady(s) || s.roll >= 3 || s.keep.every((k) => k)) throw new Error("No roll left");
  for (let i = 0; i < 5; i++) if (!s.keep[i]) s.dice[i] = 0;
  s.ent = [];
  return s;
}

export function score(s, c) {
  const R = rulesOf(s), p = s.turn;
  if (s.over || !diceReady(s)) throw new Error("Roll first");
  if (!(c >= 0 && c < R.cats.length) || s.sheets[p][c] != null) throw new Error("That row is taken");
  const pts = scoreNow(s, c);
  s.sheets[p][c] = pts;
  s.hist.push({ p, c, pts, dice: s.dice.slice().sort(), roll: s.roll, round: s.round });
  // Generala: all five the same off the first roll wins a game between players at once
  const instant = R.firstRoll && s.n > 1 && s.roll === 1 && R.cats[c].id === "generala" && pts > 0;
  s.roll = 0; s.keep = [false, false, false, false, false]; s.last = s.dice.slice(); s.dice = [0, 0, 0, 0, 0]; s.ent = [];
  if (instant) { s.over = true; s.instant = p; s.winners = [p]; return s; }
  s.turn = (p + 1) % s.n; if (s.turn === 0) s.round++;
  if (s.sheets.every((sh) => sh.every((v) => v != null))) {
    s.over = true; s.turn = p; s.round = R.turns;
    const t = s.sheets.map((sh) => totals(R, sh).total), top = Math.max(...t);
    s.winners = t.map((v, i) => (v === top ? i : -1)).filter((i) => i >= 0);
  }
  return s;
}
