// DOM rendering: cards, hands, lanes, HUD. State lives in engine.js;
// this module only paints it and reports clicks back through callbacks.
import { SUITS, catSvg } from "./cards.js";
import { comboFor } from "./engine.js";

const $ = (id) => document.getElementById(id);

export function cardEl(card, opts = {}) {
  const suit = SUITS[card.suit];
  const el = document.createElement("div");
  el.className = `card ${card.rarity}`;
  el.style.setProperty("--c1", suit.c1);
  el.style.setProperty("--c2", suit.c2);
  el.style.setProperty("--c3", suit.c3);
  el.style.setProperty("--rim", suit.rim);
  const hpNow = card.hpNow ?? card.hp;
  const atk = card.atk + (opts.atkBonus ?? 0);
  el.innerHTML = `
    <div class="shine"></div>
    <div class="card-head">
      <span class="cost" title="Focus cost">${card.cost}</span>
      <span class="suit-badge" style="color:${suit.color}">${suit.glyph} ${suit.name}</span>
    </div>
    <div class="card-art">${catSvg(card, opts.mood)}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-effect">${suit.effect}</div>
    ${card.shield ? `<span class="shield-tag">🛡 ${card.shield}</span>` : ""}
    <div class="card-stats">
      <span class="stat atk ${opts.atkBonus ? "buffed" : ""}" title="Attack">${atk}</span>
      <span class="stat hp ${hpNow < card.hp ? "hurt" : ""}" title="Health">${hpNow}</span>
    </div>`;
  return el;
}

export function renderAll(state, ui, handlers) {
  const { player, rival } = state;
  $("round-num").textContent = state.round;
  $("phase-label").textContent =
    state.winner ? "Duel over" : state.phase === "player" ? "Your move" : "Rival is thinking…";
  for (const [who, side] of [["player", player], ["rival", rival]]) {
    const pct = Math.max(0, (side.hp / side.maxHp) * 100);
    $(`${who}-hp-fill`).style.width = `${pct}%`;
    $(`${who}-hp-text`).textContent = `${Math.max(0, side.hp)} / ${side.maxHp} HP`;
    $(`${who}-deck`).textContent = `Deck ${side.deck.length}`;
    $(`${who}-focus`).innerHTML = Array.from({ length: side.focusCap }, (_, i) =>
      `<span class="${i < side.focus ? "" : "spent"}">◆</span>`).join("");
  }

  // Rival hand: face-down backs.
  const rivalHand = $("rival-hand");
  rivalHand.innerHTML = "";
  rival.hand.forEach((_, i) => {
    const back = document.createElement("div");
    back.className = "card-back";
    back.textContent = "🐾";
    back.style.transform = `rotate(${(i - (rival.hand.length - 1) / 2) * 5}deg) translateY(${Math.abs(i - (rival.hand.length - 1) / 2) * 4}px)`;
    rivalHand.appendChild(back);
  });

  // Lanes.
  const lanes = $("lanes");
  lanes.innerHTML = "";
  const pBonus = comboFor(player).bonus, rBonus = comboFor(rival).bonus;
  for (let lane = 0; lane < 3; lane++) {
    const col = document.createElement("div");
    col.className = "lane";
    col.appendChild(slotEl("rival", lane, rival.lanes[lane], rBonus[lane], ui, handlers));
    const vs = document.createElement("div");
    vs.className = "lane-vs";
    vs.textContent = ["◈ LANE I ◈", "◈ LANE II ◈", "◈ LANE III ◈"][lane];
    col.appendChild(vs);
    col.appendChild(slotEl("player", lane, player.lanes[lane], pBonus[lane], ui, handlers));
    lanes.appendChild(col);
  }

  // Player hand: fanned, playable cards lift on hover.
  const hand = $("player-hand");
  hand.innerHTML = "";
  player.hand.forEach((card, i) => {
    const el = cardEl(card);
    const mid = (player.hand.length - 1) / 2;
    el.style.transform = `rotate(${(i - mid) * 4.5}deg) translateY(${Math.abs(i - mid) * 7}px)`;
    el.style.zIndex = i + 1;
    const playable = state.phase === "player" && !state.winner && card.cost <= player.focus
      && player.lanes.some((u) => !u);
    el.classList.add(playable ? "playable" : "unaffordable");
    if (ui.selected === i) el.classList.add("selected");
    if (ui.dealtUids?.has(card.uid)) el.classList.add("dealt");
    el.addEventListener("click", () => handlers.onCard(i));
    hand.appendChild(el);
  });

  $("btn-end").disabled = state.phase !== "player" || !!state.winner;
  $("hint").textContent = ui.hint;
  $("log-line").textContent = state.log[state.log.length - 1] ?? "";
}

function slotEl(who, lane, unit, atkBonus, ui, handlers) {
  const slot = document.createElement("div");
  slot.className = "slot";
  slot.dataset.who = who;
  slot.dataset.lane = lane;
  if (unit) {
    const el = cardEl(unit, { atkBonus, mood: unit.hpNow <= 2 ? "sleepy" : "happy" });
    el.dataset.uid = unit.uid;
    if (unit.justPlayed) el.classList.add("dealt");
    slot.appendChild(el);
  } else {
    slot.innerHTML = `<span class="slot-glyph">${who === "player" ? "🐾" : "✦"}</span>`;
    if (who === "player" && ui.selected !== null && ui.phase === "player") {
      slot.classList.add("targetable");
      slot.addEventListener("click", () => handlers.onLane(lane));
    }
  }
  return slot;
}

export function floatText(anchorEl, text, cls = "") {
  if (!anchorEl) return;
  const table = $("table").getBoundingClientRect();
  const r = anchorEl.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = `dmg-float ${cls}`;
  el.textContent = text;
  el.style.left = `${r.left - table.left + r.width / 2 - 18}px`;
  el.style.top = `${r.top - table.top + 8}px`;
  $("table").appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

export function slotAnchor(who, lane) {
  return document.querySelector(`.slot[data-who="${who}"][data-lane="${lane}"]`);
}
export function heroAnchor(who) {
  return document.querySelector(who === "player" ? ".hero-player" : ".hero-rival");
}
export function showCombo(label, who) {
  const banner = $("combo-banner");
  const sub = {
    "PAIR BOND": "+1 ATK to the bonded pair",
    "FULL SPECTRUM": "+1 ATK to every cat",
    "ROYAL COLONY": "+2 ATK, draw 1 — stacks to +3",
  }[label] ?? "";
  banner.innerHTML = `${label}<small>${who === "player" ? "your" : "rival"} combo · ${sub}</small>`;
  banner.classList.remove("hidden");
  banner.style.animation = "none";
  void banner.offsetWidth;
  banner.style.animation = "";
  clearTimeout(showCombo.timer);
  showCombo.timer = setTimeout(() => banner.classList.add("hidden"), 1600);
}
