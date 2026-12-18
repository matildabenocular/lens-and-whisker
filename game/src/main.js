// Lens & Whisker — game flow: screens, turns, combat animation, input.
// Rules live in engine.js, rival brain in ai.js, painting in render.js.
import { SUITS, CATALOG, catSvg, HERO_CATS } from "./cards.js";
import { newGame, playCard, resolveCombat, DIFFICULTIES } from "./engine.js";
import { planRivalTurn } from "./ai.js";
import { renderAll, floatText, slotAnchor, heroAnchor, showCombo } from "./render.js";
import { sfx } from "./audio.js";
import { burst } from "./particles.js";

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");

let difficulty = "professor";
let state = null;
const ui = { selected: null, hint: "Pick a card, then a glowing lane", phase: "player", dealtUids: new Set() };

function show(id) {
  for (const s of ["screen-title", "screen-how", "screen-battle", "screen-end"])
    $(s).classList.toggle("hidden", s !== id);
}
function log(msg) { state.log.push(msg); }
function paint() { ui.phase = state.phase; renderAll(state, ui, handlers); }

function burstAt(el, color) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, color);
}

async function animateEvents(events) {
  for (const ev of events) {
    if (ev.type === "play") {
      sfx.play();
      paint();
      burstAt(slotAnchor(ev.who, ev.lane), SUITS[ev.card.suit].color);
      log(`${ev.who === "player" ? "You play" : "Rival plays"} ${ev.card.name} ${SUITS[ev.card.suit].glyph}`);
      paint();
      await wait(420);
    } else if (ev.type === "combo") {
      sfx.combo();
      showCombo(ev.label, ev.who);
      await wait(650);
    } else if (ev.type === "burn") {
      sfx.hurt();
      floatText(heroAnchor(ev.who === "player" ? "rival" : "player"), "−1 🔥", "hero");
      paint(); await wait(380);
    } else if (ev.type === "heal") {
      sfx.heal();
      floatText(heroAnchor(ev.who), "+1 ♥", "heal");
      paint(); await wait(320);
    } else if (ev.type === "draw") {
      sfx.draw(); paint(); await wait(240);
    } else if (ev.type === "drain") {
      floatText(heroAnchor(ev.who === "player" ? "rival" : "player"), "−1 ◆");
      paint(); await wait(320);
    }
  }
}

const handlers = {
  async onCard(i) {
    if (!state || state.phase !== "player" || state.winner) return;
    const card = state.player.hand[i];
    if (card.cost > state.player.focus) {
      ui.hint = `Not enough Focus for ${card.name} (needs ${card.cost} ◆)`;
      paint(); return;
    }
    if (!state.player.lanes.some((u) => !u)) {
      ui.hint = "All lanes are full — end your turn";
      paint(); return;
    }
    ui.selected = ui.selected === i ? null : i;
    ui.hint = ui.selected === null ? "Pick a card, then a glowing lane"
      : `${card.name}: choose a glowing lane (Q / W / E)`;
    sfx.pick();
    paint();
  },
  async onLane(lane) {
    if (ui.selected === null || state.phase !== "player") return;
    const events = playCard(state, "player", ui.selected, lane);
    ui.selected = null;
    ui.hint = state.player.lanes.some((u) => !u) && state.player.hand.some((c) => c.cost <= state.player.focus)
      ? "Play another cat, or end your turn" : "End your turn to clash!";
    await animateEvents(events);
    paint();
    if (state.winner) await endGame();
  },
};

async function endTurn() {
  if (!state || state.phase !== "player" || state.winner) return;
  ui.selected = null;
  state.phase = "rival";
  ui.hint = "Rival is plotting…";
  paint();
  await wait(650);
  const skill = DIFFICULTIES[difficulty].aiSkill;
  for (const play of planRivalTurn(state, skill)) {
    // handIndex shifts as cards leave the hand; planRivalTurn already
    // accounts for that by simulating the same removals in order.
    const events = playCard(state, "rival", play.handIndex, play.lane);
    await animateEvents(events);
    if (state.winner) { await endGame(); return; }
  }
  ui.hint = "Lanes clash!";
  paint();
  await wait(420);
  // Lunge animation before numbers land.
  document.querySelectorAll(".slot .card").forEach((el) => {
    const who = el.closest(".slot").dataset.who;
    el.style.setProperty("--lunge", who === "player" ? "-38px" : "38px");
    el.classList.add("attacking");
  });
  sfx.hit();
  await wait(340);
  const events = resolveCombat(state);
  paint();
  for (const ev of events) {
    if (ev.type === "unitHit") {
      const anchor = slotAnchor(ev.target, ev.lane);
      floatText(anchor, ev.absorbed ? `🛡−${ev.amount}` : `−${ev.amount}`);
      anchor?.querySelector(".card")?.classList.add(ev.died ? "dying" : "shaking");
      burstAt(anchor, "#ffd166");
    } else if (ev.type === "heroHit") {
      const who = ev.target === "rivalHero" ? "rival" : "player";
      floatText(heroAnchor(who), `−${ev.amount}`, "hero");
      burstAt(heroAnchor(who), "#ff8fa3");
      if (who === "player") sfx.hurt();
    }
  }
  log(`Round ${state.round - (state.winner ? 0 : 1)} clash done — you ${Math.max(0, state.player.hp)} HP · rival ${Math.max(0, state.rival.hp)} HP`);
  await wait(950);
  if (state.winner) { await endGame(); return; }
  ui.dealtUids = new Set(state.player.hand.slice(-1).map((c) => c.uid));
  ui.hint = "Your move — pick a card, then a glowing lane";
  sfx.deal();
  paint();
}

async function endGame() {
  paint();
  await wait(900);
  const won = state.winner === "player";
  const draw = state.winner === "draw";
  $("end-cat").innerHTML = catSvg(won || draw ? HERO_CATS.player : HERO_CATS.rival, won ? "happy" : "sleepy");
  $("end-title").textContent = draw ? "STALEMATE" : won ? "VICTORY!" : "DEFEAT";
  $("end-title").classList.toggle("defeat", !won && !draw);
  $("end-sub").textContent = draw
    ? "Both colonies fall together. The microscope is silent."
    : won ? "The petri dish is yours, Lab Cat. Colony champion!"
          : `${DIFFICULTIES[difficulty].rivalName} keeps the dish… this time.`;
  $("end-stats").innerHTML = [
    [state.round, "rounds"], [state.stats.damage, "damage dealt"],
    [state.stats.kills, "cats felled"], [state.stats.combos, "combos"],
  ].map(([n, label]) => `<div class="end-stat"><b>${n}</b><span>${label}</span></div>`).join("");
  show("screen-end");
  if (won) { sfx.win(); for (let i = 0; i < 5; i++) setTimeout(() =>
    burst(innerWidth * (0.2 + i * 0.15), innerHeight * 0.3, ["#ffb648", "#39d5e8", "#ff6b9d", "#7ee787", "#c792ff"][i], 42), i * 160); }
  else sfx.lose();
}

function startGame(seed) {
  state = newGame(difficulty, seed);
  ui.selected = null;
  ui.hint = "Pick a card, then a glowing lane";
  ui.dealtUids = new Set(state.player.hand.map((c) => c.uid));
  $("rival-name").textContent = DIFFICULTIES[difficulty].rivalName;
  log(`Round 1 — ${DIFFICULTIES[difficulty].rivalName} glares through the lens…`);
  show("screen-battle");
  paint();
}

// ---- title screen dressing ----
$("title-cat").innerHTML = catSvg(HERO_CATS.title);
$("player-portrait").innerHTML = catSvg(HERO_CATS.player);
$("rival-portrait").innerHTML = catSvg(HERO_CATS.rival);
$("suit-legend").innerHTML = Object.values(SUITS).map((s) =>
  `<span class="suit-chip" style="border-color:${s.color};color:${s.color}">${s.glyph} ${s.name} <small>${s.short}</small></span>`).join("");

document.querySelectorAll(".diff-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    difficulty = btn.dataset.diff;
    document.querySelectorAll(".diff-btn").forEach((b) => b.classList.toggle("selected", b === btn));
    sfx.click();
  });
});
$("btn-start").addEventListener("click", () => { sfx.combo(); startGame(); });
$("btn-how").addEventListener("click", () => { sfx.click(); show("screen-how"); });
$("btn-how-back").addEventListener("click", () => { sfx.click(); show("screen-title"); });
$("btn-end").addEventListener("click", endTurn);
$("btn-rematch").addEventListener("click", () => { sfx.combo(); startGame(); });
$("btn-menu").addEventListener("click", () => { sfx.click(); show("screen-title"); });
$("btn-mute").addEventListener("click", (e) => { e.target.textContent = sfx.toggle() ? "♪ Muted" : "♪ Sound"; });

addEventListener("keydown", (e) => {
  if (!state || $("screen-battle").classList.contains("hidden")) return;
  if (e.key >= "1" && e.key <= "7") handlers.onCard(Number(e.key) - 1);
  else if (["q", "w", "e"].includes(e.key.toLowerCase()))
    handlers.onLane(["q", "w", "e"].indexOf(e.key.toLowerCase()));
  else if (e.key === " ") { e.preventDefault(); endTurn(); }
});

// ---- deterministic screenshot scenes (real renders of the real game) ----
function shotScene(name) {
  const seed = Number(params.get("seed") ?? 7);
  if (name === "title") { show("screen-title"); return; }
  difficulty = "professor";
  startGame(seed);
  const byName = (n) => CATALOG.find((c) => c.name === n);
  const place = (who, lane, cardName, hpNow, shield = 0) => {
    const card = byName(cardName);
    state[who].lanes[lane] = { ...card, uid: 9000 + lane * 10 + (who === "rival" ? 1 : 0), hpNow, shield, justPlayed: false };
  };
  if (name === "battle" || name === "combo") {
    state.round = 6;
    state.player.hp = 24; state.rival.hp = 11;
    state.player.focus = 8; state.player.focusCap = 8;
    state.rival.focus = 3; state.rival.focusCap = 8;
    state.player.deck = state.player.deck.slice(0, 18);
    state.rival.deck = state.rival.deck.slice(0, 17);
    place("rival", 0, "Madame Umbra", 3);
    place("rival", 1, "Broccoli Baron", 6, 2);
    place("rival", 2, "Chili Whisker", 2);
    place("player", 0, "Prism Paw", 3);
    place("player", 1, "Captain Focus", 4);
    if (name === "combo") place("player", 2, "Dewdrop Diva", 3);
    state.player.hand = ["The Observer", "Grandma Mycelia", "Solar Furnace", "Event Horizon", "Toast"]
      .map((n, i) => ({ ...byName(n), uid: 9100 + i }));
    state.rival.hand = state.rival.hand.slice(0, 5);
    ui.selected = 2;
    log(name === "combo" ? "ROYAL COLONY! Three Lens cats reign — +3 ATK each, draw 1." : "Round 6 — your cats hold the dish…");
    ui.hint = name === "combo" ? "Royal Colony stacks with Full Spectrum: +3 ATK, draw 1!" : "Solar Furnace: choose a glowing lane (Q / W / E)";
    paint();
    if (name === "combo") showCombo("ROYAL COLONY", "player");
  } else if (name === "victory") {
    state.round = 7;
    state.stats = { played: 14, damage: 31, combos: 5, kills: 8 };
    state.winner = "player";
    state.rival.hp = 0; state.player.hp = 13;
    endGame();
  } else if (name === "defeat") {
    state.round = 6;
    state.stats = { played: 11, damage: 18, combos: 3, kills: 5 };
    state.winner = "rival";
    state.player.hp = 0; state.rival.hp = 9;
    endGame();
  }
}
if (shotMode) shotScene(shotMode);
