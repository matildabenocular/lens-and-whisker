// Rival AI: scores every legal play by board value, lane pressure and
// combo potential, then plays greedily. Skill scales how often it takes
// the best line instead of a merely decent one.
import { comboFor, effectiveAtk } from "./engine.js";

function laneThreat(state, lane) {
  // How hard the player's cat in this lane will hit the rival.
  return effectiveAtk(state.player, lane);
}

function scorePlay(state, card, lane) {
  const rival = state.rival;
  let score = card.atk * 2 + card.hp * 1.4 - card.cost * 0.6;
  const foe = state.player.lanes[lane];
  if (foe) {
    if (card.atk >= foe.hpNow) score += 5;               // clean kill
    if (foe.atk >= card.hp) score -= 2.5;                // trades down
    score += laneThreat(state, lane) * 0.9;              // block big hits
  } else {
    score += card.atk * 1.6;                             // free hero damage
  }
  const suits = rival.lanes.filter(Boolean).map((c) => c.suit);
  if (suits.filter((s) => s === card.suit).length === 1) score += 3.5; // pair bond
  if (suits.filter((s) => s === card.suit).length === 2) score += 8;   // royal colony
  if (rival.lanes.filter(Boolean).length === 2) score += 3;            // full spectrum
  if (card.suit === "ember" && state.player.hp <= 4) score += 6;       // lethal burn
  if (card.suit === "spore" && rival.hp <= 8) score += 2.5;
  if (card.suit === "lens" && rival.hand.length <= 2) score += 2;
  return score;
}

// Returns a list of {handIndex, lane} plays for this turn (not applied).
export function planRivalTurn(state, skill = 0.7) {
  const rival = state.rival;
  const sim = {
    ...state,
    rival: { ...rival, hand: [...rival.hand], lanes: [...rival.lanes] },
  };
  const plays = [];
  for (;;) {
    const options = [];
    sim.rival.hand.forEach((card, handIndex) => {
      if (card.cost > sim.rival.focus) return;
      sim.rival.lanes.forEach((unit, lane) => {
        if (!unit) options.push({ handIndex, lane, card, score: scorePlay(sim, card, lane) });
      });
    });
    if (options.length === 0) break;
    options.sort((a, b) => b.score - a.score);
    const best = options[0];
    const pick = state.rng() < skill || options.length === 1
      ? best
      : options[Math.floor(state.rng() * Math.min(3, options.length))];
    if (pick.score < 1.5 && plays.length > 0) break; // hold weak cards
    plays.push({ handIndex: pick.handIndex, lane: pick.lane });
    sim.rival.focus -= pick.card.cost;
    sim.rival.lanes[pick.lane] = { ...pick.card, hpNow: pick.card.hp, shield: 0 };
    sim.rival.hand.splice(pick.handIndex, 1);
    void comboFor;
  }
  return plays;
}
