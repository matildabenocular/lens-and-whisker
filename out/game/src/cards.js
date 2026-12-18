// Card catalogue: four suits, each with an identity a judge can read by
// colour and shape alone, plus procedural cat portraits (original SVG art).
export const SUITS = {
  lens:  { name: "LENS",  glyph: "◎", color: "#39d5e8", c1: "#0e6d84", c2: "#0a4a63", c3: "#062f42", rim: "#7fe7f7",
           effect: "Draw 1 card", short: "draw" },
  spore: { name: "SPORE", glyph: "✿", color: "#7ee787", c1: "#2c7a3f", c2: "#1c5a34", c3: "#0e3a22", rim: "#a7f3b2",
           effect: "+2 shield · heal hero 1", short: "shield+heal" },
  ember: { name: "EMBER", glyph: "▲", color: "#ff9a3d", c1: "#a34d00", c2: "#7c3200", c3: "#4d1e00", rim: "#ffc98a",
           effect: "Burn rival hero 1", short: "burn" },
  void:  { name: "VOID",  glyph: "◆", color: "#c792ff", c1: "#5b2a86", c2: "#3f1d63", c3: "#26103f", rim: "#dcb8ff",
           effect: "Drain rival Focus 1", short: "drain" },
};

// name, suit, cost, atk, hp, rarity, fur, accent, pattern
const RAW = [
  ["Pip the Speck",     "lens",  1, 1, 2, "common", "#f2c14e", "#fff3d6", "spots"],
  ["Mote",              "lens",  1, 2, 1, "common", "#e8e3d8", "#8a7f6a", "patch"],
  ["Dewdrop Diva",      "lens",  2, 2, 3, "common", "#9adbe8", "#e8fbff", "stripes"],
  ["Prism Paw",         "lens",  3, 3, 3, "rare",   "#c9b8ff", "#fff0ff", "spots"],
  ["Captain Focus",     "lens",  4, 4, 5, "rare",   "#f2a65a", "#7c3200", "stripes"],
  ["The Observer",      "lens",  6, 6, 7, "legend", "#2b2b3a", "#39d5e8", "stars"],
  ["Button Mushroom",   "spore", 1, 1, 3, "common", "#f4e3c2", "#c96f4a", "spots"],
  ["Moss Mitten",       "spore", 2, 2, 4, "common", "#8fbf6f", "#eaf7d8", "patch"],
  ["Nurse Nettle",      "spore", 3, 2, 6, "rare",   "#f7f3e8", "#7ee787", "stripes"],
  ["Broccoli Baron",    "spore", 4, 4, 6, "rare",   "#4e9a51", "#dff5c8", "spots"],
  ["Grandma Mycelia",   "spore", 5, 4, 9, "legend", "#d8c7a8", "#8a5a2b", "stars"],
  ["Spark Kitten",      "ember", 1, 2, 1, "common", "#ffb648", "#c21807", "stripes"],
  ["Toast",             "ember", 2, 3, 2, "common", "#e0a458", "#7c3200", "patch"],
  ["Chili Whisker",     "ember", 3, 4, 3, "rare",   "#e4572e", "#ffe2a8", "stripes"],
  ["Madame Brûlée",     "ember", 4, 5, 4, "rare",   "#8a4b2a", "#ffd166", "spots"],
  ["Solar Furnace",     "ember", 6, 8, 5, "legend", "#ff8a3d", "#fff3d6", "stars"],
  ["Echo",              "void",  1, 1, 2, "common", "#6b6f8a", "#c792ff", "patch"],
  ["Null Pointer",      "void",  2, 3, 2, "common", "#3a3f5c", "#9adbe8", "stripes"],
  ["Madame Umbra",      "void",  3, 3, 4, "rare",   "#4a2a6b", "#ffb6e8", "spots"],
  ["Gravity Gremlin",   "void",  4, 5, 5, "rare",   "#2e2a4a", "#7ee787", "patch"],
  ["Event Horizon",     "void",  6, 7, 7, "legend", "#17142b", "#ff6b9d", "stars"],
  ["Slide Sample",      "lens",  2, 3, 2, "common", "#ffd9a0", "#0e6d84", "patch"],
  ["Agar Angel",        "spore", 2, 1, 5, "common", "#fff6e8", "#ffb648", "spots"],
  ["Ember Imp",         "ember", 2, 2, 3, "common", "#c95d2e", "#ffe2a8", "spots"],
  ["Static",            "void",  3, 4, 3, "common", "#8a93b8", "#17142b", "stripes"],
];

export const CATALOG = RAW.map(([name, suit, cost, atk, hp, rarity, fur, accent, pattern], i) => ({
  id: i, name, suit, cost, atk, hp, rarity, fur, accent, pattern,
}));

let uid = 0;
export function buildDeck(rng) {
  const deck = [];
  for (const card of CATALOG) {
    deck.push({ ...card, uid: ++uid });
    if (card.rarity === "common") deck.push({ ...card, uid: ++uid });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Original procedural cat portrait: ears, face, pattern, eyes, whiskers,
// plus a suit emblem. Deterministic per card so screenshots are stable.
export function catSvg(card, mood = "happy") {
  const { fur, accent, pattern, suit } = card;
  const seed = card.id * 37 + 11;
  const eyeY = 52, eyeDX = 17;
  const eyes = mood === "sleepy"
    ? `<path d="M${50 - eyeDX - 7} ${eyeY} q7 5 14 0" stroke="#26221c" stroke-width="3.4" fill="none" stroke-linecap="round"/>
       <path d="M${50 + eyeDX - 7} ${eyeY} q7 5 14 0" stroke="#26221c" stroke-width="3.4" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="${50 - eyeDX}" cy="${eyeY}" rx="6.4" ry="8.6" fill="#26221c"/>
       <ellipse cx="${50 + eyeDX}" cy="${eyeY}" rx="6.4" ry="8.6" fill="#26221c"/>
       <circle cx="${50 - eyeDX + 2.2}" cy="${eyeY - 3}" r="2.3" fill="#fff"/>
       <circle cx="${50 + eyeDX + 2.2}" cy="${eyeY - 3}" r="2.3" fill="#fff"/>`;
  let marks = "";
  if (pattern === "stripes") {
    marks = [38, 50, 62].map((x) =>
      `<path d="M${x} 22 q2 9 0 17" stroke="${accent}" stroke-width="4.4" fill="none" stroke-linecap="round" opacity=".85"/>`).join("");
  } else if (pattern === "spots") {
    marks = [[30, 40], [70, 36], [64, 74], [34, 78], [50, 26]].map(([x, y], i) =>
      `<circle cx="${x}" cy="${y}" r="${4 + ((seed + i * 3) % 4)}" fill="${accent}" opacity=".8"/>`).join("");
  } else if (pattern === "patch") {
    marks = `<ellipse cx="70" cy="46" rx="17" ry="20" fill="${accent}" opacity=".85"/>`;
  } else if (pattern === "stars") {
    marks = [[28, 34], [72, 30], [58, 82], [36, 84], [50, 20]].map(([x, y]) =>
      `<path d="M${x} ${y - 6} l1.8 4.2 4.2 1.8 -4.2 1.8 -1.8 4.2 -1.8 -4.2 -4.2 -1.8 4.2 -1.8z" fill="${accent}"/>`).join("");
  }
  const emblem = {
    lens: `<circle cx="50" cy="88" r="7" fill="none" stroke="${accent}" stroke-width="3"/><circle cx="50" cy="88" r="2.6" fill="${accent}"/>`,
    spore: `<path d="M42 92 a8 7 0 0 1 16 0z" fill="${accent}"/><rect x="47.4" y="92" width="5.2" height="6" rx="2" fill="${accent}"/>`,
    ember: `<path d="M50 80 q7 9 3.5 15 q-3.5 5 -7 0 q-3.5 -6 3.5 -15z" fill="${accent}"/>`,
    void: `<path d="M50 80 l8 9 -8 9 -8 -9z" fill="${accent}"/>`,
  }[suit];
  return `<svg viewBox="0 0 100 104" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${card.name}">
    <path d="M22 40 L16 10 L42 26z" fill="${fur}"/>
    <path d="M78 40 L84 10 L58 26z" fill="${fur}"/>
    <path d="M25 34 L21 18 L37 27z" fill="#ffb6c9"/>
    <path d="M75 34 L79 18 L63 27z" fill="#ffb6c9"/>
    <ellipse cx="50" cy="58" rx="37" ry="34" fill="${fur}"/>
    ${marks}
    <ellipse cx="50" cy="72" rx="17" ry="12" fill="#fff8ee" opacity=".92"/>
    ${eyes}
    <path d="M46 66 h8 l-4 5z" fill="#ff6b9d"/>
    <path d="M50 71 q0 5 -6 5 M50 71 q0 5 6 5" stroke="#26221c" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <g stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" opacity=".85">
      <path d="M14 62 L34 66"/><path d="M15 74 L34 71"/>
      <path d="M86 62 L66 66"/><path d="M85 74 L66 71"/>
    </g>
    <circle cx="30" cy="68" r="5" fill="#ff9db8" opacity=".55"/>
    <circle cx="70" cy="68" r="5" fill="#ff9db8" opacity=".55"/>
    ${emblem}
  </svg>`;
}

export const HERO_CATS = {
  player: { id: 90, name: "Lab Cat", suit: "lens", fur: "#f2a65a", accent: "#0e6d84", pattern: "stripes" },
  rival:  { id: 91, name: "Professor Miso", suit: "void", fur: "#4a4460", accent: "#ffb648", pattern: "stars" },
  title:  { id: 92, name: "Lens Cat", suit: "lens", fur: "#f7b267", accent: "#0e6d84", pattern: "stripes" },
};
