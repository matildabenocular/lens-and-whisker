// Pure game rules for Lens & Whisker. No DOM here: main.js renders state,
// ai.js picks rival moves, and this module resolves every rule.
import { buildDeck } from "./cards.js";

export const DIFFICULTIES = {
  kitten:    { rivalHp: 24, rivalName: "Kitten Miso",    aiSkill: 0.35 },
  professor: { rivalHp: 30, rivalName: "Professor Miso", aiSkill: 0.7 },
  overlord:  { rivalHp: 36, rivalName: "Overlord Miso",  aiSkill: 1.0 },
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeSide(hp, deck) {
  return { hp, maxHp: hp, deck, hand: [], lanes: [null, null, null],
           focus: 0, focusCap: 0, focusDebt: 0, shield: 0 };
}

export function newGame(difficulty = "professor", seed = (Math.random() * 1e9) | 0) {
  const rng = mulberry32(seed);
  const d = DIFFICULTIES[difficulty] ?? DIFFICULTIES.professor;
  const state = {
    difficulty, rng, round: 0, phase: "player", winner: null,
    player: makeSide(30, buildDeck(rng)),
    rival: makeSide(d.rivalHp, buildDeck(rng)),
    stats: { played: 0, damage: 0, combos: 0, kills: 0 },
    log: [],
  };
  drawCards(state, state.player, 5);
  drawCards(state, state.rival, 5);
  startRound(state);
  return state;
}

export function drawCards(state, side, n) {
  const drawn = [];
  for (let i = 0; i < n; i++) {
    if (side.deck.length === 0) break;
    const card = side.deck.pop();
    if (side.hand.length < 7) { side.hand.push(card); drawn.push(card); }
  }
  return drawn;
}

export function startRound(state) {
  state.round += 1;
  for (const side of [state.player, state.rival]) {
    side.focusCap = Math.min(3 + state.round - 1, 8);
    side.focus = Math.max(0, side.focusCap - side.focusDebt);
    side.focusDebt = 0;
  }
  state.phase = "player";
}

// Combo bonuses for one side's board, recomputed from scratch so the UI
// and combat always agree. Returns {atkBonus per lane, label|null}.
export function comboFor(side) {
  const cats = side.lanes.filter(Boolean);
  const bonus = [0, 0, 0];
  if (cats.length === 0) return { bonus, label: null };
  const bySuit = {};
  side.lanes.forEach((c, i) => { if (c) (bySuit[c.suit] ??= []).push(i); });
  let label = null;
  for (const lanes of Object.values(bySuit)) {
    if (lanes.length === 3) { lanes.forEach((i) => bonus[i] += 2); label = "ROYAL COLONY"; }
    else if (lanes.length === 2) { lanes.forEach((i) => bonus[i] += 1); label ??= "PAIR BOND"; }
  }
  if (cats.length === 3) {
    side.lanes.forEach((c, i) => { if (c) bonus[i] += 1; });
    label = label === "ROYAL COLONY" ? label : "FULL SPECTRUM";
  }
  return { bonus, label };
}

export function effectiveAtk(side, lane) {
  const cat = side.lanes[lane];
  if (!cat) return 0;
  return cat.atk + comboFor(side).bonus[lane];
}

// Play a hand card into an empty lane. Returns event list for animation.
export function playCard(state, who, handIndex, lane) {
  const side = state[who], foe = who === "player" ? state.rival : state.player;
  const card = side.hand[handIndex];
  const events = [];
  if (!card || side.lanes[lane] || card.cost > side.focus) return events;
  side.hand.splice(handIndex, 1);
  side.focus -= card.cost;
  const unit = { ...card, hpNow: card.hp, shield: 0, justPlayed: true };
  side.lanes[lane] = unit;
  if (who === "player") state.stats.played += 1;
  events.push({ type: "play", who, lane, card: unit });

  if (card.suit === "lens") {
    const [drawn] = drawCards(state, side, 1);
    if (drawn) events.push({ type: "draw", who });
  } else if (card.suit === "spore") {
    unit.shield += 2;
    side.hp = Math.min(side.maxHp, side.hp + 1);
    events.push({ type: "heal", who, amount: 1 });
  } else if (card.suit === "ember") {
    foe.hp -= 1;
    if (who === "player") state.stats.damage += 1;
    events.push({ type: "burn", who, amount: 1 });
  } else if (card.suit === "void") {
    foe.focusDebt += 1;
    foe.focus = Math.max(0, foe.focus - 1);
    events.push({ type: "drain", who, amount: 1 });
  }
  const combo = comboFor(side);
  if (combo.label) {
    if (who === "player") state.stats.combos += 1;
    events.push({ type: "combo", who, label: combo.label });
    if (combo.label === "ROYAL COLONY") drawCards(state, side, 1);
  }
  checkWinner(state);
  return events;
}

// Simultaneous lane combat. Returns ordered events for animation.
export function resolveCombat(state) {
  const events = [];
  const pBonus = comboFor(state.player).bonus;
  const rBonus = comboFor(state.rival).bonus;
  const damage = [];
  for (let lane = 0; lane < 3; lane++) {
    const p = state.player.lanes[lane], r = state.rival.lanes[lane];
    if (p && r) {
      damage.push({ lane, target: "rival", amount: p.atk + pBonus[lane] });
      damage.push({ lane, target: "player", amount: r.atk + rBonus[lane] });
    } else if (p) {
      damage.push({ lane, target: "rivalHero", amount: p.atk + pBonus[lane] });
    } else if (r) {
      damage.push({ lane, target: "playerHero", amount: r.atk + rBonus[lane] });
    }
  }
  for (const hit of damage) {
    if (hit.target === "rivalHero" || hit.target === "playerHero") {
      const hero = hit.target === "rivalHero" ? state.rival : state.player;
      hero.hp -= hit.amount;
      if (hit.target === "rivalHero") state.stats.damage += hit.amount;
      events.push({ type: "heroHit", ...hit });
    } else {
      const side = state[hit.target];
      const unit = side.lanes[hit.lane];
      if (!unit) continue;
      let left = hit.amount;
      const absorbed = Math.min(unit.shield, left);
      unit.shield -= absorbed; left -= absorbed;
      unit.hpNow -= left;
      events.push({ type: "unitHit", ...hit, absorbed, died: unit.hpNow <= 0 });
    }
  }
  for (const who of ["player", "rival"]) {
    state[who].lanes = state[who].lanes.map((unit) => {
      if (unit && unit.hpNow <= 0) {
        if (who === "rival") state.stats.kills += 1;
        return null;
      }
      if (unit) unit.justPlayed = false;
      return unit;
    });
  }
  checkWinner(state);
  if (!state.winner) {
    drawCards(state, state.player, 1);
    drawCards(state, state.rival, 1);
    startRound(state);
  }
  return events;
}

function checkWinner(state) {
  if (state.rival.hp <= 0 && state.player.hp <= 0) state.winner = "draw";
  else if (state.rival.hp <= 0) state.winner = "player";
  else if (state.player.hp <= 0) state.winner = "rival";
}
