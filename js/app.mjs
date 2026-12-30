// Yacht: the page. Setup, the table (play and real-dice mode), advice from the exact solver, results, odds, settings.
import { RULE_SETS, RULE_IDS } from "./rules.mjs";
import { makeSolver, stateOf, unpackTable, TABLE_FORMAT, keepIndex } from "./solver.mjs";
import * as E from "./engine.mjs";
import { decide, holdFor, LEVELS, LEVEL_NAME } from "./bots.mjs";
import { SOLVED } from "./solved-data.mjs";
import { STRENGTH } from "./strength-data.mjs";

const FX = window.FX, TABLE = window.TABLE, Profile = window.Profile;
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, lo, hi, d) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
const BUILD = (document.querySelector("script[data-version]") || { dataset: {} }).dataset.version || "0";
const BOT_NAMES = ["Ava", "Ben", "Cleo", "Dev", "Esme"];
const f1 = (v) => v.toFixed(1);

// ------------------------------------------------------------------ storage (always try/catch)
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
};
const SET_DEF = { rules: "yacht", people: 1, computers: 0, level: "perfect", names: [], advice: true, speed: "normal" };
const settings = Object.assign({}, SET_DEF, store.get("yacht:settings", {}));
if (!RULE_SETS[settings.rules]) settings.rules = "yacht";
if (!LEVEL_NAME[settings.level]) settings.level = "perfect";
settings.people = clamp(settings.people, 1, 6, 1); settings.computers = clamp(settings.computers, 0, 5, 0);
if (!Array.isArray(settings.names)) settings.names = [];
const saveSettings = () => store.set("yacht:settings", settings);

// ------------------------------------------------------------------ the solver tables (loaded when first needed)
const SOL = {};
function sol(id) { return SOL[id] || (SOL[id] = { S: makeSolver(RULE_SETS[id]), V: null, state: "idle", p: null }); }
function loadTable(id) {
  const o = sol(id);
  if (o.V) return Promise.resolve(o);
  if (o.p) return o.p;
  o.state = "loading";
  o.p = fetch(`data/${id}.bin?v=${(SOLVED[id] || {}).solved || BUILD}`)
    .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); })
    .then((buf) => { const V = unpackTable(buf, TABLE_FORMAT[id]); if (V.length !== o.S.size) throw new Error("wrong size"); o.V = V; o.state = "ready"; })
    .catch(() => { o.state = "failed"; o.p = null; })
    .then(() => { if (G && G.s.rules === id && tab === "play" && !busy) renderGame(); return o; });
  return o.p;
}

// ------------------------------------------------------------------ game holder
// G.s = engine state; G.here = seats played on this device; G.kind = solo | computer | friends | table
let G = null, sel = null, busy = false, timer = null, gen = 0, tab = "play", advMemo = { key: "", a: null }, finishedShown = "";
function saveGame() { if (G) store.set("yacht:game", G); }
const isChal = () => !!(Profile && G && Profile.isChallenge("g"));
const curHuman = () => !!G && !G.s.over && G.s.kinds[G.s.turn] === "human";
const speed = (ms) => (settings.speed === "fast" || (FX && FX.settings && FX.settings.animSpeed === "fast") ? Math.round(ms * 0.4) : ms);
const variantOf = (g) => RULE_SETS[g.s.rules].name + (g.s.real ? ", real dice" : "");

function startGame(real) {
  const people = clamp(settings.people, 1, 6, 1), comps = real ? 0 : clamp(settings.computers, 0, 6 - people, 0), seats = [];
  for (let i = 0; i < people; i++) seats.push({ kind: "human", name: (settings.names[i] || "").trim() || (people === 1 ? (Profile && Profile.name) || "You" : "Player " + (i + 1)) });
  for (let i = 0; i < comps; i++) seats.push({ kind: "computer", name: BOT_NAMES[i], level: settings.level });
  gen++; clearTimeout(timer); busy = false; sel = null; finishedShown = "";
  G = { s: E.newGame({ rules: settings.rules, seats, real }), gid: Date.now().toString(36), here: seats.map((x, i) => (x.kind === "human" ? i : -1)).filter((i) => i >= 0),
    level: settings.level, kind: real ? "table" : people > 1 ? "friends" : comps ? "computer" : "solo", recorded: false, undo: [], fresh: true };
  saveGame(); loadTable(settings.rules); renderPlay(); schedule();
}
function quitGame() {
  gen++; clearTimeout(timer); busy = false; sel = null;
  if (Profile && G && !G.s.over) { try { Profile.abandon("g"); } catch (e) { /* ignore */ } }
  G = null; store.del("yacht:game"); closeSheet(); setTab("play");
}

// ------------------------------------------------------------------ game log + challenge games (profile kit 2.0)
const LOG = { scoreName: "Score", othersName: "Best opponent", roundsName: "Turns", note: "Advice is off in a challenge game. Quitting is a loss.",
  x: { lost: { name: "Points given up", dp: 1 }, luck: { name: "Dice luck", dp: 1 } } };
function logSync() {
  if (!Profile) return;
  try {
    if (!G) { Profile.settle(false); return; }
    if (G.s.over || G.recorded) return;
    const s = G.s, one = G.here.length === 1, comps = s.kinds.filter((k) => k === "computer").length;
    Profile.begin({ key: String(G.gid), mode: G.kind, level: one && comps ? G.level : null, players: s.n, seat: one ? G.here[0] + 1 : null, variant: variantOf(G),
      opp: s.levels.filter((_, i) => s.kinds[i] === "computer"), challenge: G.fresh && one && !s.real ? undefined : false });
  } catch (e) { /* stats never break the game */ }
}
// what a player gave up against perfect play, and how the dice treated them
function review(p) {
  const s = G.s, d = s.dec[p] || [], lost = d.reduce((a, x) => a + x.cost, 0), total = E.totalOf(s, p).total;
  const start = (SOLVED[s.rules] || {}).start, full = s.sheets[p].every((v) => v != null);
  return { lost, total, missed: s.missed[p] || 0, luck: full && start != null && !(s.missed[p] > 0) ? total - start + lost : null, worst: d.filter((x) => x.cost >= 0.05).sort((a, b) => b.cost - a.cost).slice(0, 3) };
}

// ------------------------------------------------------------------ advice
function adviceNow() {
  if (!G) return null;
  const s = G.s, o = sol(s.rules);
  if (s.over || !E.diceReady(s) || !o.V) return null;
  const key = G.gid + ":" + s.hist.length + ":" + s.dice.join("") + s.roll;
  if (advMemo.key === key) return advMemo.a;
  const st = stateOf(o.S.rules, s.sheets[s.turn]), a = o.S.analyse(o.V, st.mask, st.u, s.dice, s.roll);
  a.byCat = {}; a.cats.forEach((x) => { a.byCat[x.c] = x; });
  a.base = E.totalOf(s, s.turn).total;
  advMemo = { key, a }; return a;
}
const showAdvice = () => settings.advice && !isChal() && curHuman();
const heldDice = (s) => s.dice.filter((d, i) => d && s.keep[i]).sort();
// remember what a person did and what it cost, for the results (computers are not reviewed)
function note(kind, pick) {
  const s = G.s, p = s.turn; if (s.kinds[p] !== "human") return;
  const a = adviceNow(); if (!a) { s.missed[p] = (s.missed[p] || 0) + 1; return; }
  let ev;
  if (kind === "c") ev = a.byCat[pick].ev; else { const k = keepIndex(pick), e = a.keeps.find((x) => x.k === k); ev = e ? e.ev : a.best; }
  s.dec[p].push({ r: s.round, n: s.roll, d: s.dice.slice().sort(), t: kind, x: pick, cost: +Math.max(0, a.best - ev).toFixed(3),
    b: a.bestIsKeep ? { t: "k", x: a.keeps[0].dice } : { t: "c", x: a.cats[0].c } });
}

// ------------------------------------------------------------------ moves
function pushUndo() { if (G.s.real) G.undo = (G.undo || []).concat([clone(G.s)]).slice(-12); }
async function doRoll() {
  const s = G.s, first = s.roll === 0, was = s.keep.slice(), token = gen;
  E.roll(s, Math.random); G.fresh = false; saveGame();
  busy = true; sel = null; renderGame();
  FX && FX.play("diceRoll");
  const jobs = []; for (let i = 0; i < 5; i++) if (first || !was[i]) { const el = $("#d" + i); if (el) jobs.push(TABLE.roll(el, s.dice[i], { duration: speed(520 + i * 40) })); }
  await Promise.all(jobs);
  if (token !== gen) return;
  FX && FX.play("diceLand");
  busy = false; renderGame();
}
function doScore(c) {
  const s = G.s, p = s.turn, pts = E.scoreNow(s, c), five = RULE_SETS[s.rules].cats[c].id === RULE_SETS[s.rules].five.toLowerCase() && pts > 0;
  E.score(s, c); G.fresh = false; sel = null; saveGame(); renderGame();
  if (five) { FX && FX.play("ding"); FX && FX.celebrate({ kind: "big", at: $(".felt") }); if (s.kinds[p] === "human") G.five = true; }
  else FX && FX.play(pts > 0 ? "coins" : "chips");
  schedule();
}
function act(a, t) {
  if (a === "play") return startGame(false);
  if (a === "real") return startGame(true);
  if (!G) return;
  const s = G.s;
  if (a === "again") { closeSheet(); G = null; store.del("yacht:game"); renderPlay(); return; }
  if (a === "results") return showResults();
  if (busy || s.over || !curHuman()) return;
  if (a === "roll") {
    if (s.real) { if (!E.diceReady(s) || s.roll >= 3 || s.keep.every((k) => k)) return; pushUndo(); note("k", heldDice(s)); E.rerollReal(s); sel = null; saveGame(); renderGame(); return; }
    if (!E.canRoll(s)) return;
    if (s.roll >= 1) note("k", heldDice(s));
    doRoll().then(schedule);
  } else if (a === "die") { E.toggleKeep(s, +t.dataset.i); sel = null; saveGame(); renderGame(); }
  else if (a === "cat") { if (!E.diceReady(s)) return; const c = +t.dataset.c; if (s.sheets[s.turn][c] != null) return; sel = sel === c ? null : c; renderGame(); }
  else if (a === "score") { if (sel == null || !E.diceReady(s)) return; pushUndo(); note("c", sel); doScore(sel); }
  else if (a === "key") { try { E.enterDie(s, +t.dataset.f); } catch (e) { return; } FX && FX.play("chips"); G.fresh = false; saveGame(); renderGame(); }
  else if (a === "back") { E.backDie(s); sel = null; saveGame(); renderGame(); }
  else if (a === "usekeep") { const k = t.dataset.k.split("").map(Number); s.keep = holdFor(s.dice, k); sel = null; saveGame(); closeSheet(); renderGame(); }
}
// real dice: take back the last die, or the last reroll / score
function undo() {
  if (!G || !G.s.real || busy) return;
  const s = G.s, before = s.dice.join("") + s.roll;
  if (!s.over) E.backDie(s);
  if (before === s.dice.join("") + s.roll) {
    if (!G.undo || !G.undo.length) return;
    G.s = G.undo.pop(); finishedShown = ""; closeSheet();    // the snapshot was taken before the choice was noted, so it is no longer counted
  }
  sel = null; saveGame(); renderGame();
}

// ------------------------------------------------------------------ computers
function schedule() {
  clearTimeout(timer); timer = null;
  if (!G || busy) return;
  if (G.s.over) { finish(); return; }
  if (G.s.kinds[G.s.turn] === "computer") timer = setTimeout(botStep, speed(G.s.roll === 0 ? 650 : 850));
}
async function botStep() {
  if (!G || busy || G.s.over) return;
  const s = G.s, p = s.turn, token = gen, o = sol(s.rules);
  if (s.kinds[p] !== "computer") return;
  if (s.roll === 0) { await doRoll(); if (token === gen) schedule(); return; }
  let level = s.levels[p];
  if (level === "perfect" && !o.V) { await loadTable(s.rules); if (token !== gen) return; if (!o.V) { level = "medium"; toast("The solver table did not load: Perfect is playing as Medium for now."); } }
  const d = decide(level, o.S, o.V, s.sheets[p], s.dice, s.roll);
  if (d.t === "roll") { s.keep = d.keep; renderGame(); await wait(speed(600)); if (token !== gen) return; await doRoll(); if (token === gen) schedule(); }
  else { sel = d.c; renderGame(); await wait(speed(900)); if (token !== gen) return; doScore(d.c); }
}

// ------------------------------------------------------------------ the end
function finish() {
  const key = G.gid + ":" + G.s.hist.length;
  if (finishedShown === key) return;
  finishedShown = key;
  const s = G.s, me = G.here.length === 1 ? G.here[0] : -1, iWon = me >= 0 && s.winners.includes(me);
  if (!G.recorded && Profile) {
    G.recorded = true; saveGame();
    try {
      const rv = me >= 0 ? review(me) : null, comps = s.kinds.filter((k) => k === "computer").length, t = s.sheets.map((_, i) => E.totalOf(s, i).total);
      const versus = me >= 0 && s.n > 1;
      Profile.recordResult({
        mode: G.kind, level: G.kind === "computer" && comps ? G.level : undefined,
        won: versus ? iWon && s.winners.length === 1 : null, draw: versus && iWon && s.winners.length > 1,
        score: me >= 0 ? t[me] : undefined,
        extra: { five: !!G.five, total: me >= 0 ? t[me] : 0, lost: rv && !rv.missed ? rv.lost : null, beatPerfect: versus && iWon && G.kind === "computer" && G.level === "perfect", rules: s.rules },
        log: { slot: "g", players: s.n, rounds: s.hist.filter((h) => h.p === Math.max(0, me)).length, variant: variantOf(G), score: me >= 0 ? t[me] : undefined, others: me >= 0 ? t.filter((_, i) => i !== me) : undefined,
          opp: s.levels.filter((_, i) => s.kinds[i] === "computer"), x: rv ? { lost: rv.missed ? null : +rv.lost.toFixed(1), luck: rv.luck == null ? null : +rv.luck.toFixed(1) } : undefined },
      });
    } catch (e) { /* stats must never break the game */ }
  }
  renderGame();
  setTimeout(() => { FX && FX.celebrate({ kind: me < 0 || iWon || s.n === 1 ? "win" : "lose" }); }, 300);
  setTimeout(() => { if (G && G.s.over && finishedShown === key && !$(".sheet-back")) showResults(); }, speed(1400));
}
const diceChips = (d) => (d.length ? d.map((v) => `<span class="md">${v}</span>`).join("") : "");
function describe(rules, x) { return x.t === "c" ? "score " + rules.cats[x.x].name : x.x.length === 5 ? "keep all five" : x.x.length ? "keep " + diceChips(x.x) : "roll all five"; }
function showResults() {
  if (!G || !G.s.over) return;
  const s = G.s, rules = RULE_SETS[s.rules], t = s.sheets.map((_, i) => E.totalOf(s, i).total), order = t.map((_, i) => i).sort((a, b) => t[b] - t[a]);
  const title = s.n === 1 ? "Final score " + t[0] : s.winners.length > 1 ? "A tie at " + t[s.winners[0]] : esc(s.names[s.winners[0]]) + " wins";
  const reviews = G.here.map((p) => {
    const r = review(p);
    const head = r.missed && !s.dec[p].length ? "" : `<div class="big">${s.n > 1 ? esc(s.names[p]) + ": " : ""}${f1(r.lost)} points given up <button class="q" data-pop="How far your choices fell below perfect play, added up over the game. Perfect play gives up 0.${r.luck != null ? " Dice luck is how much better your rolls ran than average." : ""}" aria-label="What is this?">?</button></div>`;
    const luck = r.luck != null ? `<div class="muted">Dice luck ${r.luck >= 0 ? "+" : "−"}${f1(Math.abs(r.luck))} · perfect play averages ${f1(SOLVED[s.rules].start)}</div>` : "";
    const worst = r.worst.map((x) => `<div class="w"><span>Turn ${x.r}, roll ${x.n}, ${diceChips(x.d)}: you chose to ${describe(rules, x)}. Best: ${describe(rules, x.b)}.</span><i class="cost c3">−${f1(x.cost)}</i></div>`).join("");
    const miss = r.missed ? `<div class="muted">${r.missed} choice${r.missed === 1 ? "" : "s"} not checked (the solver table was not loaded).</div>` : "";
    return head || miss ? `<div class="given">${head}${luck}${worst || (head ? '<div class="muted">No choice cost more than 0.05.</div>' : "")}${miss}</div>` : "";
  }).join("");
  openSheet(`<h3>${title}</h3>
    ${s.instant >= 0 ? `<p>${esc(s.names[s.instant])} rolled a Generala off the first roll, which wins at once.</p>` : ""}
    ${s.n > 1 ? `<ol class="ranks">${order.map((i) => `<li class="${s.winners.includes(i) ? "win" : ""}"><span class="grow">${esc(s.names[i])}${s.kinds[i] === "computer" ? ` <span class="muted small">${LEVEL_NAME[s.levels[i]]}</span>` : ""}</span><b class="num">${t[i]}</b></li>`).join("")}</ol>` : ""}
    ${reviews}
    <div class="row"><button class="btn grow" data-act="close">See the sheet</button><button class="btn warm grow" data-act="again">New game</button></div>`);
}

// ------------------------------------------------------------------ setup screen
function renderSetup() {
  const v = $("#v-play"), people = settings.people, maxC = 6 - people, comps = Math.min(settings.computers, maxC);
  const names = people > 1 ? `<div class="names ${people > 4 ? "many" : ""}">${Array.from({ length: people }, (_, i) => `<input class="txt" data-name="${i}" maxlength="12" placeholder="Player ${i + 1}" value="${esc(settings.names[i] || "")}" aria-label="Name of player ${i + 1}">`).join("")}</div>` : "";
  v.innerHTML = `<div class="setup">
    <div class="hero"><a class="hub" href="../" aria-label="All games"><img src="icon.svg" alt=""></a><div class="hero-dice"><span class="hd" id="hd1"></span><span class="hd" id="hd2"></span></div><h1>Yacht</h1></div>
    <div class="lbl-row"><span class="label">Rules</span><button class="q" data-act="rules" aria-label="Rules">?</button></div>
    <div class="seg" id="ruleSeg">${RULE_IDS.map((id) => `<button data-rules="${id}" aria-pressed="${settings.rules === id}">${RULE_SETS[id].name}</button>`).join("")}</div>
    <div class="set-grid">
      <div class="stepper"><span>People</span><div class="row"><button class="btn small" data-step="people" data-d="-1" aria-label="Fewer people" ${people <= 1 ? "disabled" : ""}>−</button><b class="num">${people}</b><button class="btn small" data-step="people" data-d="1" aria-label="More people" ${people >= 6 ? "disabled" : ""}>+</button></div></div>
      <div class="stepper"><span>Computers</span><div class="row"><button class="btn small" data-step="computers" data-d="-1" aria-label="Fewer computers" ${comps <= 0 ? "disabled" : ""}>−</button><b class="num">${comps}</b><button class="btn small" data-step="computers" data-d="1" aria-label="More computers" ${comps >= maxC ? "disabled" : ""}>+</button></div></div>
    </div>
    ${comps ? `<div class="lbl-row"><span class="label">Computers play</span><button class="q" data-pop="${esc(levelBlurb())}" aria-label="How strong are they?">?</button></div>
    <div class="seg">${LEVELS.map((l) => `<button data-level="${l.id}" aria-pressed="${settings.level === l.id}">${l.name}</button>`).join("")}</div>` : ""}
    ${names}
    ${Profile && people === 1 ? Profile.challengeHTML() : ""}
    <div class="starts">
      <button class="btn big warm" data-act="play">Play<span class="sub">${people > 1 ? "pass and play" : comps ? "vs " + comps + " computer" + (comps > 1 ? "s" : "") : "solo, for a high score"}</span></button>
      <button class="btn big primary" data-act="real">Real dice<span class="sub">score sheet + advice</span></button>
    </div>
    <div class="links"><button class="btn small ghost" data-act="rules">Rules</button><button class="btn small ghost pf-open" data-act="stats">${Profile ? Profile.avatarSVG(Profile.avatar, 22) : ""}My stats</button></div>
  </div>`;
  TABLE.die($("#hd1"), 6); TABLE.die($("#hd2"), 6);
}
function levelBlurb() {
  const m = STRENGTH && STRENGTH[settings.rules];
  const how = "Easy keeps its most common number. Medium plays each turn for the most points now. Perfect plays the solved game.";
  if (!m) return how;
  return `${how} Measured in ${RULE_SETS[settings.rules].name} over ${m.games.toLocaleString()} games each: Easy averages ${f1(m.avg.easy)}, Medium ${f1(m.avg.medium)}, Perfect ${f1(m.avg.perfect)}.`;
}

// ------------------------------------------------------------------ the table
function costTag(c) { return c < 0.005 ? '<i class="cost c0">best</i>' : `<i class="cost c${c < 1 ? 1 : c < 4 ? 2 : 3}">−${c < 0.095 ? c.toFixed(2) : f1(c)}</i>`; }
function renderGame() {
  const v = $("#v-play"); if (!G) return renderSetup();
  logSync();
  const s = G.s, rules = RULE_SETS[s.rules], p = s.turn, human = curHuman(), ready = E.diceReady(s), o = sol(s.rules);
  const adv = showAdvice(), a = adv && ready ? adviceNow() : null, t = s.sheets.map((_, i) => E.totalOf(s, i)), top = Math.max(...t.map((x) => x.total));
  if (sel != null && (!ready || s.sheets[p][sel] != null)) sel = null;
  const advCol = adv || (!s.over && settings.advice && !isChal());
  // ---- the sheet
  const rowsN = rules.cats.length + 2 + (rules.bonus ? 1 : 0), tight = s.n >= 4 || (s.n === 3 && innerWidth < 380), hn = (n) => (tight && /^Player \d$/.test(n) ? "P" + n.slice(-1) : n);
  let h = `<div class="hd lab"></div>` + s.names.map((n, i) => `<div class="hd ${i === p && !s.over ? "cur" : ""}"><span>${esc(s.n === 1 ? "Score" : hn(n))}</span></div>`).join("") + (advCol ? (tight ? `<div class="hd adv tap" data-pop="How many points of expected final score that row gives up against the best play right now. 0 is the best play.">Cost</div>` : `<div class="hd adv">${s.n >= 3 ? "Exp." : "Exp. final"} <button class="q" data-pop="Your expected final score if you take that row now and play perfectly afterwards. The red number is how far it is below the best play." aria-label="What is this?" style="margin-left:5px">?</button></div>`) : "");
  rules.cats.forEach((cat, c) => {
    const openRow = human && ready && s.sheets[p][c] == null && !busy, cls = (sel === c ? " sel" : "") + (openRow ? " open" : ""), at = openRow ? ` data-act="cat" data-c="${c}"` : "";
    h += `<div class="lab${cls}"${at} title="${esc(cat.how || "Total of the " + cat.name.toLowerCase() + " showing.")}"><span>${tight || s.n >= 3 ? cat.short : cat.name}</span></div>`;
    for (let i = 0; i < s.n; i++) {
      const val = s.sheets[i][c], mine = i === p && !s.over;
      if (val != null) h += `<div class="${mine ? "cur" : ""}${val === 0 ? " zero" : ""}">${val}</div>`;
      else if (mine && ready && (human || sel === c)) h += `<div class="cur pv${cls}"${at}>${E.scoreNow(s, c)}</div>`;
      else h += `<div class="${mine ? "cur" : ""}"></div>`;
    }
    if (advCol) { const x = a && s.sheets[p][c] == null ? a.byCat[c] : null; h += `<div class="adv${cls}"${at}>${x ? `<span class="ev">${f1(a.base + x.ev)}</span>${costTag(a.best - x.ev)}` : ""}</div>`; }
    if (c === 5 && rules.bonus) {
      h += `<div class="lab sub"><span>${tight ? "Bonus " : "Bonus at "}${rules.bonus.at}</span></div>` + t.map((x) => `<div class="sub">${x.bonus ? "<b>+" + x.bonus + "</b>" : x.upper + "/" + rules.bonus.at}</div>`).join("") + (advCol ? `<div class="sub"></div>` : "");
    }
  });
  h += `<div class="lab tot"><span>Total</span></div>` + t.map((x) => `<div class="tot ${s.n > 1 && x.total === top && top > 0 ? "lead" : ""}">${x.total}</div>`).join("") + (advCol ? `<div class="tot"></div>` : "");
  // ---- advice lines
  let l1 = "", l2 = "", allBtn = "";
  if (human && ready && settings.advice && !isChal()) {
    if (a) {
      l1 = a.bestIsKeep ? `<b>Best:</b> ${describe(rules, { t: "k", x: a.keeps[0].dice })} and roll · exp. ${f1(a.base + a.best)}` : `<b>Best:</b> score ${rules.cats[a.cats[0].c].name} for ${a.cats[0].pts} · exp. ${f1(a.base + a.best)}`;
      if (sel != null) l2 = `${rules.cats[sel].name} for ${a.byCat[sel].pts}: exp. ${f1(a.base + a.byCat[sel].ev)} ${costTag(a.best - a.byCat[sel].ev)}`;
      else if (s.roll < 3 && !s.keep.every((k) => k)) { const k = keepIndex(heldDice(s)), e = a.keeps.find((x) => x.k === k); if (e) l2 = `Yours: ${describe(rules, { t: "k", x: e.dice })} · exp. ${f1(a.base + e.ev)} ${costTag(a.best - e.ev)}`; }
      else if (s.roll < 3) l2 = "All five held: pick a row to score.";
      if (s.roll < 3) allBtn = `<button class="btn small allk" data-act="keeps">All keeps</button>`;
    } else l1 = o.state === "failed" ? `<span class="muted">The solver table did not load.</span> <button class="btn small ghost" data-act="retry" style="min-height:20px">Try again</button>` : `<span class="muted">Loading the solver…</span>`;
  } else if (human && isChal() && ready) l1 = `<span class="muted">Challenge game: advice is off.</span>`;
  // ---- dice
  const rec = a && a.bestIsKeep && s.roll < 3 ? holdFor(s.dice, a.keeps[0].dice) : null, canHold = human && ready && s.roll < 3 && !busy;
  const dice = [0, 1, 2, 3, 4].map((i) => { const d = s.dice[i];
    return `<button class="dslot${d ? "" : s.real && !s.over && s.roll < 3 ? " empty" : " idle"}${d && s.keep[i] ? " held" : ""}${rec && rec[i] ? " rec" : ""}" data-act="die" data-i="${i}" ${canHold && d ? "" : "disabled"} aria-label="${d ? "Die showing " + d + (s.keep[i] ? ", held" : "") : "Empty die"}" aria-pressed="${!!s.keep[i]}"><span class="dd" id="d${i}"></span></button>`; }).join("");
  // ---- buttons
  let actions;
  if (s.over) { const tt = t.map((x) => x.total); actions = `<div class="endbar"><span>${s.n === 1 ? "Final score " + tt[0] : s.winners.length > 1 ? "A tie at " + top : esc(s.names[s.winners[0]]) + " wins with " + tt[s.winners[0]]}</span><button class="btn small" data-act="results">Results</button><button class="btn small warm" data-act="again">New game</button></div>`; }
  else if (!human) actions = `<div class="wait">${esc(s.names[p])} is playing…</div>`;
  else if (s.real && !ready) actions = `<div class="keys">${[1, 2, 3, 4, 5, 6].map((f) => `<button class="btn" data-act="key" data-f="${f}" aria-label="A ${f} was rolled"><span class="kd" data-kd="${f}"></span></button>`).join("")}<button class="btn" data-act="back" aria-label="Take back the last die" ${s.dice.some((d, i) => d && !s.keep[i]) ? "" : "disabled"}>⌫</button></div>`;
  else {
    const left = 3 - s.roll, allHeld = s.keep.every((k) => k);
    const rollBtn = s.roll === 0 ? `<button class="btn big warm" data-act="roll" ${busy ? "disabled" : ""}>Roll</button>`
      : `<button class="btn big warm" data-act="roll" ${busy || left === 0 || allHeld ? "disabled" : ""}>${s.real ? "Reroll" : "Roll again"}<span class="sub">${left === 0 ? "no rolls left" : left + " left" + (allHeld ? " · all held" : "")}</span></button>`;
    const scoreBtn = s.roll === 0 ? "" : `<button class="btn big primary" data-act="score" ${sel == null || busy ? "disabled" : ""}>${sel == null ? "Score" : "Score " + E.scoreNow(s, sel)}<span class="sub">${sel == null ? "tap a row first" : rules.cats[sel].name}</span></button>`;
    actions = rollBtn + scoreBtn;
  }
  const who = s.over ? "Game over" : s.n === 1 ? (s.roll ? `Roll ${s.roll} of 3` : s.real ? "Enter your five dice" : "Your roll") : `${esc(s.names[p])}${s.roll ? ` · roll ${s.roll} of 3` : s.real && human ? ": enter the dice" : ""}`;
  v.innerHTML = `<div class="game${s.real ? " real" : ""}">
    <div class="topbar"><a class="hub" href="../" aria-label="All games"><img src="icon.svg" alt=""></a><span class="rnd"><b>${rules.name}</b>${Math.min(s.round, rules.turns)}/${rules.turns}</span><span class="phase">${who}</span><span id="chalMark">${isChal() ? Profile.markHTML("g") : ""}</span>
      ${s.real ? `<button class="undo-btn" data-act="undo" ${(G.undo && G.undo.length) || s.dice.some((d) => d) ? "" : "disabled"}>Undo</button>` : ""}<button class="q" data-act="rules" aria-label="Rules">?</button></div>
    <div class="sheetwrap"><div class="sheet${advCol ? "" : " noadv"}${tight ? " tight" : ""}" style="--n:${s.n};--rows:${rowsN}">${h}</div></div>
    <div class="advice"><div class="l1">${l1}</div><div class="l2">${l2}</div>${allBtn}</div>
    <div class="felt tbl-surface tbl-felt-green"><div class="dice">${dice}</div></div>
    <div class="actions">${actions}</div>
    <div class="keeps">${keepsHTML(a, 12)}</div>
  </div>`;
  for (let i = 0; i < 5; i++) TABLE.die($("#d" + i), s.dice[i] || (s.last && s.last[i]) || 1);
  v.querySelectorAll("[data-kd]").forEach((el) => TABLE.die(el, +el.dataset.kd));
}
function keepsHTML(a, max) {
  if (!G || !a || !a.keeps.length) return "";
  const s = G.s, mine = s.keep.every((k) => k) ? -1 : keepIndex(heldDice(s));
  return `<span class="label">Every keep, best first</span><div class="klist">${a.keeps.slice(0, max).map((k) => `<button class="krow${k.k === mine ? " mine" : ""}" data-act="usekeep" data-k="${k.dice.join("")}"><span>${k.dice.length ? diceChips(k.dice) : '<span class="muted">roll all five</span>'}</span><span class="ev">${f1(a.base + k.ev)}</span>${costTag(a.best - k.ev)}</button>`).join("")}</div>`;
}
function renderPlay() { if (G) renderGame(); else { logSync(); renderSetup(); } if (Profile && Profile.refreshChallenge) Profile.refreshChallenge(); }

// ------------------------------------------------------------------ odds
const CHECK = {
  yacht: "No published figure found to compare with.",
  yatzy: "One published figure: 248.63 (Larsson and Sjöberg, KTH, 2012). Ours is 248.44 with the strict rules and 248.64 if four the same may be scored as Two Pairs; see ?.",
  generala: "No published figure found to compare with.",
};
function renderOdds() {
  const rows = RULE_IDS.map((id) => { const m = SOLVED[id]; return m ? `<tr><td>${RULE_SETS[id].name}</td><td><b>${m.start.toFixed(2)}</b></td><td>${m.states.toLocaleString()}</td></tr>` : ""; }).join("");
  const lv = RULE_IDS.map((id) => {
    const m = STRENGTH && STRENGTH[id]; if (!m) return "";
    return `<div class="panel"><span class="label">${RULE_SETS[id].name} computers · ${m.games.toLocaleString()} games each</span>
      <table class="nums"><thead><tr><th>Level</th><th>Average</th><th>Beats Easy</th><th>Beats Medium</th></tr></thead><tbody>
      ${LEVELS.map((l) => `<tr><td>${l.name}</td><td><b>${f1(m.avg[l.id])}</b></td><td>${l.id === "easy" ? "" : pct(m.h2h[l.id + ">easy"])}</td><td>${l.id === "perfect" ? pct(m.h2h["perfect>medium"]) : ""}</td></tr>`).join("")}
      </tbody></table><span class="muted small">Perfect measured ${m.avg.perfect.toFixed(2)} ± ${m.se.perfect.toFixed(2)}; the solver says ${SOLVED[id].start.toFixed(2)}.</span></div>`;
  }).join("");
  $("#v-odds").innerHTML = `<div class="page">
    <div class="panel"><div class="row"><h2 class="grow">Solved exactly</h2><button class="q" data-act="solverhelp" aria-label="How it was solved">?</button></div>
      <table class="nums"><thead><tr><th>Rules</th><th>Perfect solo average</th><th>Positions solved</th></tr></thead><tbody>${rows}</tbody></table>
      ${RULE_IDS.map((id) => `<span class="muted small">${RULE_SETS[id].name}: ${CHECK[id]}</span>`).join("")}</div>
    <div class="odds-grid">${lv || '<div class="panel"><span class="muted">The computers are being measured.</span></div>'}</div>
    <span class="muted small">Two-player figures are whole games between two computers; a tie counts as half. Perfect plays for the highest expected score, which is not quite the same as the best chance to win.</span>
  </div>`;
}
const pct = (x) => (x == null ? "" : (x * 100).toFixed(1) + "%");

// ------------------------------------------------------------------ settings
function renderSettings() {
  $("#v-settings").innerHTML = `<div class="page settings">
    <span class="label">Play</span>
    <div class="set-row"><span class="grow">Show advice <button class="q" data-pop="The expected final score of every keep and every row, from the solved game. Always off in a challenge game. Your choices are still checked for the results at the end." aria-label="What is this?">?</button></span><label class="switch"><input type="checkbox" id="setAdvice" ${settings.advice ? "checked" : ""}><span></span></label></div>
    <div class="set-row"><span class="grow">Computer speed</span><div class="seg" style="width:190px"><button data-speed="normal" aria-pressed="${settings.speed !== "fast"}">Normal</button><button data-speed="fast" aria-pressed="${settings.speed === "fast"}">Fast</button></div></div>
    <span class="label">Sound and motion</span><div id="fxset"></div>
    <span class="label">More</span>
    <div class="row wrap"><button class="btn small" data-act="rules">Rules</button><button class="btn small pf-open" data-act="stats">${Profile ? Profile.avatarSVG(Profile.avatar, 22) : ""}My stats</button><a class="btn small" href="../">All games</a></div>
    ${G && !G.s.over ? `<button class="btn danger" data-act="quit">Quit this game</button>` : ""}
    <span class="muted small">Build ${esc(BUILD)}</span>
  </div>`;
  if (FX && FX.renderSettings) FX.renderSettings($("#fxset"));
}

// ------------------------------------------------------------------ sheets, pop-ups, toast
let sheetDone = null;   // the phone's Back closes the sheet (profile kit's backStep)
function openSheet(html) {
  closeSheet();
  const b = document.createElement("div"); b.className = "sheet-back"; b.innerHTML = `<div class="bsheet" role="dialog" aria-modal="true">${html}</div>`;
  b.addEventListener("click", (e) => { if (e.target === b) closeSheet(); });
  document.body.appendChild(b);
  if (Profile && Profile.backStep) sheetDone = Profile.backStep(closeSheet);
}
function closeSheet() { const b = $(".sheet-back"); if (b) b.remove(); if (sheetDone) { const d = sheetDone; sheetDone = null; d(); } }
let popEl = null;
function closePop() { if (popEl) { popEl.remove(); popEl = null; } }
function openPop(btn, text) {
  closePop();
  popEl = document.createElement("div"); popEl.className = "pop"; popEl.textContent = text; document.body.appendChild(popEl);
  const r = btn.getBoundingClientRect(), w = popEl.offsetWidth, hh = popEl.offsetHeight;
  popEl.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px";
  popEl.style.top = (r.bottom + hh + 12 > innerHeight ? Math.max(8, r.top - hh - 8) : r.bottom + 8) + "px";
}
let toastT = null;
function toast(msg) { let t = $(".toast"); if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); } t.textContent = msg; clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 3200); }

const SOURCES = {
  yacht: `Rules as in the Wikipedia article <a href="https://en.wikipedia.org/wiki/Yacht_(dice_game)" target="_blank" rel="noopener">Yacht (dice game)</a>, which follows Wood and Goddard, <i>The Complete Book of Games</i> (1938). Both straights score 30, the usual value.`,
  yatzy: `Rules as in the Wikipedia article <a href="https://en.wikipedia.org/wiki/Yatzy" target="_blank" rel="noopener">Yatzy</a> (the Scandinavian public-domain game).`,
  generala: `Rules as in the Wikipedia article <a href="https://en.wikipedia.org/wiki/Generala" target="_blank" rel="noopener">Generala</a>: 5 extra off the first roll, Generala 50, no Double Generala, straights do not wrap round.`,
};
function openRules(id) {
  id = RULE_SETS[id] ? id : G ? G.s.rules : settings.rules;
  const r = RULE_SETS[id];
  openSheet(`<div class="row"><h3 class="grow">How to play ${r.name}</h3><button class="btn small" data-act="close">Close</button></div>
    <div class="seg">${RULE_IDS.map((x) => `<button data-rulehelp="${x}" aria-pressed="${x === id}">${RULE_SETS[x].name}</button>`).join("")}</div>
    <p>Roll five dice. Up to twice more, hold any dice and roll the rest. Then score the dice in one empty row. Every row is used once, so a game is ${r.turns} turns each. You may stop rolling early. If nothing fits, a row takes a 0. Most points wins.</p>
    <h4>Rows</h4>
    <ul><li><b>Ones to Sixes:</b> total of the dice showing that number.</li>${r.bonus ? `<li><b>Bonus:</b> ${r.bonus.pts} extra once Ones to Sixes total ${r.bonus.at} or more.</li>` : ""}${r.cats.filter((c) => !c.upper).map((c) => `<li><b>${c.name}:</b> ${c.how}</li>`).join("")}</ul>
    <h4>Real dice</h4><p>Tap Real dice on the first screen, roll at the table and tap in what you rolled. The sheet, totals and advice work the same.</p>
    <h4>Source</h4><p class="small muted">${SOURCES[id]}</p>`);
}
function openSolverHelp() {
  openSheet(`<div class="row"><h3 class="grow">How it was solved</h3><button class="btn small" data-act="close">Close</button></div>
    <p>A solo game is fully described between turns by which rows are filled${" "}and, in Yatzy, the points so far towards the bonus. Working backwards from a full sheet, every such position gets its exact expected future score: each of the 252 different rolls, each of the 462 different keeps, each row. Nothing is simulated.</p>
    <p>The page then shows, for your dice, the expected final score of every keep and every row.</p>
    <h4>Checks</h4>
    <ul><li>End positions worked out by hand (one row left) match to 9 decimals.</li><li>A separate brute-force search over ordered dice matches on small end games, including the Yatzy bonus and Generala's first-roll extras.</li><li>The Perfect computer's average over 10,000 played games is within 2 standard errors of the solver's figure in all three rule sets.</li><li>Every scoring rule was broken on purpose, one at a time, to confirm a test catches it.</li></ul>
    <h4>Published figures</h4>
    <p>Yatzy: a KTH thesis (Larsson and Sjöberg, <i>Optimal Yatzy</i>, 2012) reports 248.63. This solver gets 248.44 with the rules in ?. The thesis's exact scoring rules were not available to check. Solving three looser readings of the rules gave 248.47 (five the same counts as a Full House), 248.64 (four the same counts as Two Pairs) and 248.67 (both). The second is within 0.01 of the thesis, so the gap is most likely that one rule; this is not proven. Yacht and Generala: no published figure found.</p>
    <p class="small muted">The Yatzy table is stored to 1/128 of a point to keep the download at 4 MB.</p>`);
}
function openKeeps() { const a = adviceNow(); if (!a) return; openSheet(`<div class="row"><h3 class="grow">Keeps</h3><button class="btn small" data-act="close">Close</button></div><p class="small muted">Expected final score, and how far each is below the best play. Tap one to hold those dice.</p>${keepsHTML(a, 40)}`); }

// ------------------------------------------------------------------ tabs + events
function setTab(t) {
  tab = t; closePop();
  document.querySelectorAll("#tabs [data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === t));
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("on", v.id === "v-" + t));
  if (t === "play") renderPlay(); else if (t === "odds") renderOdds(); else renderSettings();
}
document.addEventListener("click", (e) => {
  const q = e.target.closest("[data-pop]");
  if (q) { e.stopPropagation(); if (popEl && popEl._for === q) { closePop(); return; } openPop(q, q.dataset.pop); popEl._for = q; return; }
  closePop();
  const tb = e.target.closest("#tabs [data-tab]"); if (tb) { setTab(tb.dataset.tab); return; }
  const rs = e.target.closest("[data-rules]"); if (rs) { settings.rules = rs.dataset.rules; saveSettings(); renderSetup(); if (Profile && Profile.refreshChallenge) Profile.refreshChallenge(); return; }
  const lv = e.target.closest("[data-level]"); if (lv) { settings.level = lv.dataset.level; saveSettings(); renderSetup(); if (Profile && Profile.refreshChallenge) Profile.refreshChallenge(); return; }
  const st = e.target.closest("[data-step]");
  if (st) { const k = st.dataset.step; settings[k] = clamp(settings[k] + +st.dataset.d, k === "people" ? 1 : 0, k === "people" ? 6 : 6 - settings.people, settings[k]); settings.computers = Math.min(settings.computers, 6 - settings.people); saveSettings(); renderSetup(); if (Profile && Profile.refreshChallenge) Profile.refreshChallenge(); return; }
  const sp = e.target.closest("[data-speed]"); if (sp) { settings.speed = sp.dataset.speed; saveSettings(); renderSettings(); return; }
  const rh = e.target.closest("[data-rulehelp]"); if (rh) { openRules(rh.dataset.rulehelp); return; }
  const b = e.target.closest("[data-act]"); if (!b || b.disabled) return;
  const a = b.dataset.act;
  if (a === "rules") openRules();
  else if (a === "solverhelp") openSolverHelp();
  else if (a === "close") closeSheet();
  else if (a === "stats") Profile && Profile.openPanel();
  else if (a === "keeps") openKeeps();
  else if (a === "retry") loadTable(G.s.rules);
  else if (a === "undo") undo();
  else if (a === "quit") { if (Profile && G && Profile.openGame && (Profile.openGame("g") || {}).c) Profile.confirmQuit("g").then((y) => { if (y) quitGame(); }); else quitGame(); }
  else act(a, b);
});
document.addEventListener("input", (e) => { const n = e.target.closest("[data-name]"); if (n) { settings.names[+n.dataset.name] = n.value.slice(0, 12); saveSettings(); } });
document.addEventListener("change", (e) => { if (e.target.id === "setAdvice") { settings.advice = e.target.checked; saveSettings(); } });
document.addEventListener("keydown", (e) => {
  if (e.target.closest("input, textarea") || $(".sheet-back") || tab !== "play" || !G) return;
  if (e.key === "Escape") closePop();
  if (e.key === " " || e.key === "Enter") { const b = $("[data-act=roll]:not(:disabled)"); if (b && document.activeElement === document.body) { e.preventDefault(); b.click(); } }
  if (G.s.real && e.key >= "1" && e.key <= "6") { const b = $(`[data-act=key][data-f="${e.key}"]`); if (b) b.click(); }
  if (G.s.real && e.key === "Backspace") { const b = $("[data-act=back]:not(:disabled)"); if (b) b.click(); }
});
let rz = null; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { closePop(); if (tab === "play" && G && !busy && !document.activeElement.closest("input")) renderGame(); }, 150); });

// ------------------------------------------------------------------ boot
function boot() {
  if (FX) FX.init({ game: "yacht-dice", accent: "#f0b354" });
  if (Profile) {
    const r = (STRENGTH && STRENGTH.ratings) || { easy: 1000, medium: 1200, perfect: 1300 };
    Profile.init({
      game: "yacht-dice", log: LOG,
      levels: LEVELS.map((l) => ({ id: l.id, name: l.name, rating: r[l.id] })),
      modes: { solo: { name: "Solo" }, computer: { name: "Vs computers" }, friends: { name: "Pass and play" }, table: { name: "Real dice" } },
      achievements: [
        { id: "first", title: "First game", desc: "Finish a game", test: (c) => c.stats.games >= 1 },
        { id: "five", title: "Five of a kind", desc: "Score the 50-point row", test: (c) => !!c.last && !!c.last.extra.five },
        { id: "two-hundred", title: "200 club", desc: "Score 200 or more", test: (c) => !!c.last && c.last.extra.total >= 200 },
        { id: "sharp", title: "Sharp", desc: "Finish a game giving up under 10 points", test: (c) => !!c.last && c.last.extra.lost != null && c.last.extra.lost < 10 },
        { id: "beat-perfect", title: "Beat Perfect", desc: "Win against a Perfect computer", test: (c) => !!c.last && !!c.last.extra.beatPerfect },
      ],
    });
  }
  const saved = store.get("yacht:game", null);
  if (saved && saved.s && saved.s.v === 1 && RULE_SETS[saved.s.rules] && Array.isArray(saved.s.sheets)) { G = saved; if (!G.s.over) loadTable(G.s.rules); if (G.s.over) finishedShown = G.gid + ":" + G.s.hist.length; }
  else store.del("yacht:game");
  setTab("play"); schedule();
  if (window.PWA) PWA.safeToReload = () => !busy && !$(".sheet-back") && (!G || G.s.over) && !(document.activeElement && document.activeElement.closest && document.activeElement.closest("input"));
  window.YachtApp = { get G() { return G; }, get busy() { return busy; }, settings, sol, loadTable };
}
boot();
