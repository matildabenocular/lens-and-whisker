// Layered suit-synergy combos for Lens & Whisker — the deck-building heart
// of the duel. Every bonus is recomputed from scratch from the live board,
// so the UI preview, effective ATK and combat resolution can never disagree.
//
// The three rules STACK, which is where the depth lives:
//   Pair Bond     two cats of one suit bond        -> +1 ATK to both
//   Full Spectrum all three lanes occupied         -> +1 ATK to every cat
//   Royal Colony  all three cats share one suit    -> +2 ATK to every cat
//                 (and playing into it draws 1 card, see engine.playCard)
// So a pair completed by a third, different cat pays +2/+2/+1, while a
// Royal Colony stacks with Full Spectrum for +3 ATK on every cat — suit
// commitment is rewarded, but a mixed full board is never left behind.
export const COMBO_RULES = [
  {
    id: "pair-bond",
    name: "Pair Bond",
    label: "PAIR BOND",
    trigger: "Exactly two cats of the same suit on the board",
    atkBonus: 1,
    appliesTo: "both bonded cats",
    stacksWith: ["full-spectrum"],
  },
  {
    id: "full-spectrum",
    name: "Full Spectrum",
    label: "FULL SPECTRUM",
    trigger: "All three lanes occupied",
    atkBonus: 1,
    appliesTo: "every cat on the board",
    stacksWith: ["pair-bond", "royal-colony"],
  },
  {
    id: "royal-colony",
    name: "Royal Colony",
    label: "ROYAL COLONY",
    trigger: "All three cats share one suit",
    atkBonus: 2,
    appliesTo: "every cat on the board",
    bonusDraw: 1, // granted by engine.playCard when the colony is completed
    stacksWith: ["full-spectrum"], // +2 and +1 together: +3 ATK per cat
  },
];

const NO_BONUS = () => [0, 0, 0];

// Lane indices grouped by suit, e.g. { lens: [0, 2], ember: [1] }.
function suitLanes(side) {
  const bySuit = {};
  side.lanes.forEach((cat, lane) => {
    if (cat) (bySuit[cat.suit] ??= []).push(lane);
  });
  return bySuit;
}

// Lanes holding a Pair Bond: the two cats of a suit that appears exactly
// twice. A third cat of that suit promotes the bond to a Royal Colony,
// so a triple contributes no pair lanes.
export function pairBondLanes(side) {
  return Object.values(suitLanes(side))
    .filter((lanes) => lanes.length === 2)
    .flat();
}

// Per-lane Full Spectrum bonus: +1 to every cat once all three lanes are
// occupied, whatever their suits. This is the consolation layer that makes
// filling the board always correct, even off-suit.
export function fullSpectrumBonus(side) {
  if (side.lanes.filter(Boolean).length !== 3) return NO_BONUS();
  return side.lanes.map((cat) => (cat ? 1 : 0));
}

// Per-lane Royal Colony bonus: +2 to every cat when all three share one
// suit — the highest-commitment, highest-payoff board in the game.
export function royalColonyBonus(side) {
  const isColony = Object.values(suitLanes(side)).some((lanes) => lanes.length === 3);
  if (!isColony) return NO_BONUS();
  return side.lanes.map((cat) => (cat ? 2 : 0));
}

// Total combo state for one side's board: { bonus: [per-lane ATK], label }.
// Layers stack additively; the label names the proudest active combo
// (Royal Colony outranks Full Spectrum, which outranks a lone Pair Bond).
export function comboFor(side) {
  const bonus = NO_BONUS();
  if (side.lanes.every((cat) => !cat)) return { bonus, label: null };

  const bonded = pairBondLanes(side);
  for (const lane of bonded) bonus[lane] += 1;

  const spectrum = fullSpectrumBonus(side);
  const colony = royalColonyBonus(side);
  for (let lane = 0; lane < 3; lane++) bonus[lane] += spectrum[lane] + colony[lane];

  const label = colony.some((b) => b > 0) ? "ROYAL COLONY"
    : spectrum.some((b) => b > 0) ? "FULL SPECTRUM"
    : bonded.length > 0 ? "PAIR BOND"
    : null;
  return { bonus, label };
}
