// The exact solver for the solo game, shared by node (tools/solve.mjs builds the tables) and the page (advice).
//
// State between turns = (which categories are filled, upper-section points so far capped at the bonus line).
// V[state] = the expected points still to come with perfect play. Inside a turn the dice are one of 252
// unordered rolls and a keep is one of 462 unordered sets of 0..5 dice; the turn is solved backwards from
// the third roll. Nothing is sampled: every probability is a count out of 6^k.

// ---------------------------------------------------------------- dice tables (built once)
const key = (c) => c[1] + 6 * (c[2] + 6 * (c[3] + 6 * (c[4] + 6 * (c[5] + 6 * c[6]))));
const FACT = [1, 1, 2, 6, 24, 120];
function vectors(maxTotal) {      // every count vector [_, c1..c6] with total <= maxTotal
  const out = [], c = [0, 0, 0, 0, 0, 0, 0];
  (function rec(f, left) { if (f === 7) { out.push(c.slice()); return; } for (let n = 0; n <= left; n++) { c[f] = n; rec(f + 1, left - n); } c[f] = 0; })(1, maxTotal);
  return out;
}
const sizeOf = (c) => c[1] + c[2] + c[3] + c[4] + c[5] + c[6];
const toDice = (c) => { const d = []; for (let f = 1; f <= 6; f++) for (let i = 0; i < c[f]; i++) d.push(f); return d; };

const ALL = vectors(5);
export const KEEPS = ALL.map(toDice);                               // 462 keeps (sorted dice arrays, length 0..5)
const keepId = new Map(ALL.map((c, i) => [key(c), i]));
const ROLL_KEEP = [];                                               // roll index -> its keep id (the keep of all five)
ALL.forEach((c, i) => { if (sizeOf(c) === 5) ROLL_KEEP.push(i); });
export const NR = ROLL_KEEP.length;                                 // 252
export const ROLLS = ROLL_KEEP.map((k) => KEEPS[k]);
const rollOfKeep = new Int16Array(ALL.length).fill(-1); ROLL_KEEP.forEach((k, r) => { rollOfKeep[k] = r; });
export const ROLL_P = new Float64Array(NR);                         // chance of each roll when all five are thrown
ROLL_KEEP.forEach((k, r) => { const c = ALL[k]; let w = 120; for (let f = 1; f <= 6; f++) w /= FACT[c[f]]; ROLL_P[r] = w / 7776; });

// keep -> the rolls it can become, with exact chances
const kStart = new Int32Array(ALL.length + 1); const kOutL = [], kPL = [];
const byRest = [0, 1, 2, 3, 4, 5].map((m) => ALL.filter((c) => sizeOf(c) === m));
ALL.forEach((c, i) => {
  const m = 5 - sizeOf(c), den = Math.pow(6, m);
  for (const r of byRest[m]) {
    let w = FACT[m]; for (let f = 1; f <= 6; f++) w /= FACT[r[f]];
    const t = [0, 0, 0, 0, 0, 0, 0]; for (let f = 1; f <= 6; f++) t[f] = c[f] + r[f];
    kOutL.push(rollOfKeep[keepId.get(key(t))]); kPL.push(w / den);
  }
  kStart[i + 1] = kOutL.length;
});
const kOut = Uint8Array.from(kOutL), kP = Float64Array.from(kPL);
// roll -> every different keep you can make from it (including "keep all" and "keep none")
const rStart = new Int32Array(NR + 1); const rKeepL = [];
ROLL_KEEP.forEach((k, r) => {
  const c = ALL[k], t = [0, 0, 0, 0, 0, 0, 0];
  (function rec(f) { if (f === 7) { rKeepL.push(keepId.get(key(t))); return; } for (let n = 0; n <= c[f]; n++) { t[f] = n; rec(f + 1); } t[f] = 0; })(1);
  rStart[r + 1] = rKeepL.length;
});
const rKeep = Uint16Array.from(rKeepL);

export function rollIndex(dice) { const c = [0, 0, 0, 0, 0, 0, 0]; for (const d of dice) c[d]++; return rollOfKeep[keepId.get(key(c))]; }
export function keepIndex(dice) { const c = [0, 0, 0, 0, 0, 0, 0]; for (const d of dice) c[d]++; return keepId.get(key(c)); }

// ---------------------------------------------------------------- one rule set
export function makeSolver(rules) {
  const C = rules.cats.length, FULL = (1 << C) - 1;
  const AT = rules.bonus ? rules.bonus.at : 0, BONUS = rules.bonus ? rules.bonus.pts : 0, W = AT + 1;
  const SC = [], SC1 = [];                                            // points per category per roll (normal / off the first roll)
  for (let c = 0; c < C; c++) {
    SC.push(Int16Array.from(ROLLS, (d) => rules.score(c, d, false)));
    SC1.push(rules.firstRoll ? Int16Array.from(ROLLS, (d) => rules.score(c, d, true)) : SC[c]);
  }
  const upperFace = rules.cats.map((k) => k.upper || 0);
  const idx = (mask, u) => mask * W + u;
  // which upper totals can really happen for each set of filled upper categories (bits 0..5)
  const reach = [];
  for (let s = 0; s < 64; s++) {
    let set = new Set([0]);
    for (let f = 1; f <= 6; f++) if (s >> (f - 1) & 1) { const nx = new Set(); for (const v of set) for (let n = 0; n <= 5; n++) nx.add(Math.min(AT, v + n * f)); set = nx; }
    const a = new Uint8Array(W); for (const v of set) a[v] = 1; reach.push(a);
  }
  const reachable = (mask, u) => (W === 1 ? u === 0 : reach[mask & 63][u] === 1);

  // scratch arrays, reused
  const stop = new Float64Array(NR), stop1 = new Float64Array(NR), v2 = new Float64Array(NR), v1 = new Float64Array(NR);
  const k2 = new Float64Array(ALL.length), k1 = new Float64Array(ALL.length);
  const catBase = new Float64Array(C), upVal = new Float64Array(C * 6);

  // value of taking category c for s points in state (mask, u): the points, any bonus it earns, and the future
  function prep(V, mask, u) {
    for (let c = 0; c < C; c++) {
      if (mask >> c & 1) continue;
      const nm = mask | (1 << c), f = upperFace[c];
      if (f && W > 1) {
        for (let n = 0; n <= 5; n++) { const s = n * f, nu = Math.min(AT, u + s); upVal[c * 6 + n] = s + (u < AT && nu >= AT ? BONUS : 0) + (V ? V[nm * W + nu] : 0); }
      } else catBase[c] = V ? V[nm * W + u] : 0;      // V = null: no thought for later turns (the Medium computer)
    }
  }
  function fillStop(mask, tab, out) {
    out.fill(-1);
    for (let c = 0; c < C; c++) {
      if (mask >> c & 1) continue;
      const sc = tab[c], f = upperFace[c];
      if (f && W > 1) { const o = c * 6; for (let d = 0; d < NR; d++) { const v = upVal[o + sc[d] / f]; if (v > out[d]) out[d] = v; } }
      else { const b = catBase[c]; for (let d = 0; d < NR; d++) { const v = sc[d] + b; if (v > out[d]) out[d] = v; } }
    }
  }
  // Solve one turn from state (mask, u). Returns the state's value; leaves stop/stop1/k1/k2/v1/v2 filled for analyse().
  function turn(V, mask, u) {
    prep(V, mask, u);
    fillStop(mask, SC, stop);
    if (rules.firstRoll) fillStop(mask, SC1, stop1); else stop1.set(stop);
    for (let k = 0; k < k2.length; k++) { let s = 0; for (let j = kStart[k], e = kStart[k + 1]; j < e; j++) s += kP[j] * stop[kOut[j]]; k2[k] = s; }
    for (let d = 0; d < NR; d++) { let m = stop[d]; for (let j = rStart[d], e = rStart[d + 1]; j < e; j++) { const v = k2[rKeep[j]]; if (v > m) m = v; } v2[d] = m; }
    for (let k = 0; k < k1.length; k++) { let s = 0; for (let j = kStart[k], e = kStart[k + 1]; j < e; j++) s += kP[j] * v2[kOut[j]]; k1[k] = s; }
    let total = 0;
    for (let d = 0; d < NR; d++) { let m = stop1[d]; for (let j = rStart[d], e = rStart[d + 1]; j < e; j++) { const v = k1[rKeep[j]]; if (v > m) m = v; } v1[d] = m; total += ROLL_P[d] * m; }
    return total;
  }

  // The whole game, backwards from the full sheet. About 4,096 states for Yacht, 1,024 for Generala, 2.1 million for Yatzy.
  function solveAll(onProgress) {
    const V = new Float64Array((FULL + 1) * W); let done = 0;
    for (let mask = FULL - 1; mask >= 0; mask--) {
      for (let u = 0; u < W; u++) if (reachable(mask, u)) { V[mask * W + u] = turn(V, mask, u); done++; }
      if (onProgress && (mask & 1023) === 0) onProgress(1 - mask / FULL);
    }
    return { V, states: done };
  }

  // Everything a player can do right now, each with its expected points still to come (this turn's points included).
  //   rollNo: 1..3 = rolls already made this turn. dice: the five dice showing.
  function analyse(V, mask, u, dice, rollNo) {
    turn(V, mask, u);
    const d = rollIndex(dice), first = rollNo === 1 && rules.firstRoll, tab = first ? SC1 : SC;
    const cats = [];
    for (let c = 0; c < C; c++) {
      if (mask >> c & 1) continue;
      const pts = tab[c][d], f = upperFace[c];
      cats.push({ c, pts, ev: f && W > 1 ? upVal[c * 6 + pts / f] : pts + catBase[c] });
    }
    const keeps = [];
    if (rollNo < 3) {
      const kv = rollNo === 1 ? k1 : k2;
      for (let j = rStart[d], e = rStart[d + 1]; j < e; j++) { const k = rKeep[j]; if (k !== ROLL_KEEP[d]) keeps.push({ k, dice: KEEPS[k], ev: kv[k] }); }
      keeps.sort((a, b) => b.ev - a.ev || b.dice.length - a.dice.length);
    }
    cats.sort((a, b) => b.ev - a.ev || b.pts - a.pts);
    const bestCat = cats[0], bestKeep = keeps[0] || null;
    const best = bestKeep && bestKeep.ev > bestCat.ev + 1e-9 ? bestKeep.ev : bestCat.ev;
    return { best, bestIsKeep: !!bestKeep && bestKeep.ev > bestCat.ev + 1e-9, cats, keeps };
  }
  const value = (V, mask, u) => (mask === FULL ? 0 : V[mask * W + u]);
  return { rules, C, W, AT, BONUS, FULL, size: (FULL + 1) * W, idx, reachable, turn, solveAll, analyse, value, SC, SC1 };
}

// The state a sheet is in: which categories are filled and the capped upper total.
export function stateOf(rules, sheet) {
  let mask = 0, u = 0;
  rules.cats.forEach((cat, i) => { if (sheet[i] != null) { mask |= 1 << i; if (cat.upper) u += sheet[i]; } });
  return { mask, u: rules.bonus ? Math.min(rules.bonus.at, u) : 0 };
}

// ---------------------------------------------------------------- table files (data/<rules>.bin)
// "f32" = raw 32-bit floats. "u16" = whole 16-bit numbers, value = n / 128 (Yatzy: 2.1 million states in 4 MB).
export const TABLE_FORMAT = { yacht: "f32", generala: "f32", yatzy: "u16" };
export function packTable(V, format) {
  if (format === "f32") return new Uint8Array(Float32Array.from(V).buffer);
  const a = new Uint16Array(V.length); for (let i = 0; i < V.length; i++) a[i] = Math.round(V[i] * 128); return new Uint8Array(a.buffer);
}
export function unpackTable(buf, format) {
  if (format === "f32") return new Float32Array(buf);
  const a = new Uint16Array(buf), V = new Float32Array(a.length); for (let i = 0; i < a.length; i++) V[i] = a[i] / 128; return V;
}
