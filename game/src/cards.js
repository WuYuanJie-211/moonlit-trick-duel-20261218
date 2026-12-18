// Card data for Moonlit Trick Duel: suits, ranks, the 32-card deck, and a seeded shuffle.

export const SUITS = [
  { id: "moon", name: "Moon", glyph: "☾", color: "#ffd75e", deep: "#8a5a00" },
  { id: "star", name: "Star", glyph: "★", color: "#5ee7ff", deep: "#005f73" },
  { id: "leaf", name: "Leaf", glyph: "❦", color: "#7dff9a", deep: "#0b6b2d" },
  { id: "wave", name: "Wave", glyph: "∿", color: "#8fb7ff", deep: "#1d3fae" },
];

export const RANKS = ["7", "8", "9", "10", "J", "Q", "K", "A"];

export function suitById(id) {
  return SUITS.find((s) => s.id === id);
}

export function rankValue(rank) {
  return RANKS.indexOf(rank) + 7;
}

export function isGolden(card) {
  return card.suit === "moon" && card.rank === "A";
}

export function cardLabel(card) {
  const suit = suitById(card.suit);
  return `${card.rank} of ${suit.name}${isGolden(card) ? " (golden)" : ""}`;
}

export function buildDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${suit.id}-${rank}`, suit: suit.id, rank, value: rankValue(rank) });
    }
  }
  return deck;
}

// mulberry32: tiny deterministic generator so a seed always deals the same duel.
export function makeRng(seed) {
  let state = seed >>> 0;
  return {
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    get state() {
      return state;
    },
  };
}

export function shuffledDeck(rng) {
  const deck = buildDeck();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function sortHand(hand) {
  const suitOrder = new Map(SUITS.map((s, i) => [s.id, i]));
  return [...hand].sort((a, b) => {
    const bySuit = suitOrder.get(a.suit) - suitOrder.get(b.suit);
    return bySuit !== 0 ? bySuit : a.value - b.value;
  });
}
