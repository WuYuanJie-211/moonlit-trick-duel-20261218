// Luna's table manners: a readable opponent. She wins cheaply, guards her trump,
// saves the golden Moon Ace for late tricks, and telegraphs her mood so you can counter her.

import { isGolden, suitById } from "./cards.js";
import { ledSuit, legalCards, trickWinner } from "./engine.js";

function byValue(a, b) {
  return a.value - b.value;
}

function lowest(cards) {
  return [...cards].sort(byValue)[0];
}

function wouldWin(state, card) {
  const plays = [...state.trick.plays, { who: "luna", card }];
  return trickWinner(plays, state.trump) === "luna";
}

function leadChoice(state, legal) {
  const hand = state.hands.luna;
  const golden = legal.find((c) => isGolden(c));
  const tricksLeft = hand.length;
  const closeRace = Math.abs(state.scores.you - state.scores.luna) <= 4;
  if (golden && (tricksLeft <= 3 || (closeRace && state.trickNumber >= 5))) return golden;
  // Trailing badly, Luna stops hoarding and leads trump to seize the round.
  if (state.scores.you - state.scores.luna >= 8) {
    const trumps = legal.filter((c) => c.suit === state.trump && !isGolden(c));
    if (trumps.length >= 2) return [...trumps].sort(byValue)[trumps.length - 1];
  }
  const nonTrump = legal.filter((c) => c.suit !== state.trump && !isGolden(c));
  if (nonTrump.length > 0) {
    const bySuit = new Map();
    for (const card of nonTrump) {
      if (!bySuit.has(card.suit)) bySuit.set(card.suit, []);
      bySuit.get(card.suit).push(card);
    }
    const longest = [...bySuit.values()].sort((a, b) => b.length - a.length)[0];
    return lowest(longest);
  }
  return lowest(legal.filter((c) => !isGolden(c))) || legal[0];
}

function followChoice(state, legal) {
  const winners = legal.filter((c) => wouldWin(state, c));
  const led = ledSuit(state);
  const golden = legal.find((c) => isGolden(c));
  const goldenLed = state.trick.plays.some((p) => isGolden(p.card));
  if (goldenLed) return lowest(legal.filter((c) => !isGolden(c))) || legal[0];
  if (winners.length > 0) {
    const ledWinners = winners.filter((c) => c.suit === led && !isGolden(c));
    if (ledWinners.length > 0) return lowest(ledWinners);
    const trumpWinners = winners.filter((c) => c.suit === state.trump && !isGolden(c));
    const yourCard = state.trick.plays[0].card;
    const worthTrumping = yourCard.value >= 11 || state.streak.who === "you" || state.trickNumber >= 6;
    if (trumpWinners.length > 0 && worthTrumping) return lowest(trumpWinners);
    if (golden && (state.trickNumber >= 6 || state.streak.who === "you")) return golden;
    if (trumpWinners.length > 0 && state.hands.luna.filter((c) => c.suit === state.trump).length >= 3) {
      return lowest(trumpWinners);
    }
  }
  const discards = legal.filter((c) => c.suit !== state.trump && !isGolden(c));
  if (discards.length > 0) return lowest(discards);
  return lowest(legal.filter((c) => !isGolden(c))) || legal[0];
}

export function chooseLunaCard(state) {
  const legal = legalCards(state, "luna");
  if (legal.length === 0) return null;
  return state.trick.plays.length === 0 ? leadChoice(state, legal) : followChoice(state, legal);
}

export function lunaIntent(state) {
  if (state.phase !== "playing") return "Luna watches the moon.";
  const hand = state.hands.luna;
  const trumpCount = hand.filter((c) => c.suit === state.trump).length;
  const holdsGolden = hand.some((c) => isGolden(c));
  if (holdsGolden && state.trickNumber >= 4) return "Luna is saving something golden…";
  if (state.streak.who === "you" && state.streak.count >= 2) return "Luna wants to break your chain.";
  if (trumpCount >= 3) return `Luna guards her ${suitById(state.trump).name} trump.`;
  if (state.scores.luna < state.scores.you) return "Luna hunts the lead.";
  if (state.trick.plays.length === 1) return "Luna weighs the trick.";
  return "Luna smiles at the moon.";
}
