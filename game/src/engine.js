// Duel rules for Moonlit Trick Duel: dealing, legal plays, trick judging, scoring, lives.
// Pure state transitions only — no DOM — so the same code can be play-tested headlessly.

import { SUITS, isGolden, makeRng, shuffledDeck, sortHand } from "./cards.js";

export const TARGET_SCORE = 30;
export const HAND_SIZE = 8;
export const START_LIVES = 3;

export function createMatch(seed = 20261218) {
  return {
    phase: "title", // title | playing | roundEnd | matchEnd
    seed,
    round: 0,
    trump: SUITS[0].id,
    leader: "you",
    turn: "you",
    hands: { you: [], luna: [] },
    trick: { leader: "you", plays: [] },
    trickNumber: 1,
    scores: { you: 0, luna: 0 },
    lives: { you: START_LIVES, luna: START_LIVES },
    tricksWon: { you: 0, luna: 0 },
    streak: { who: null, count: 0 },
    stats: { tricks: 0, goldenTricks: 0, chains: 0, rounds: 0 },
    lastTrick: null,
    message: "Press Start to duel.",
    winner: null,
    roundSummary: "",
    suddenDeath: false,
  };
}

export function startRound(state) {
  const rng = makeRng(state.seed + state.round * 7919);
  const deck = shuffledDeck(rng);
  state.round += 1;
  state.stats.rounds = state.round;
  state.trump = SUITS[(state.round - 1) % SUITS.length].id;
  state.hands.you = sortHand(deck.slice(0, HAND_SIZE));
  state.hands.luna = sortHand(deck.slice(HAND_SIZE, HAND_SIZE * 2));
  state.leader = state.round % 2 === 1 ? "you" : "luna";
  state.turn = state.leader;
  state.trick = { leader: state.leader, plays: [] };
  state.trickNumber = 1;
  state.tricksWon = { you: 0, luna: 0 };
  state.streak = { who: null, count: 0 };
  state.lastTrick = null;
  state.roundSummary = "";
  state.phase = "playing";
  state.message =
    state.leader === "you"
      ? `Round ${state.round}: ${suitName(state.trump)} is trump. You lead.`
      : `Round ${state.round}: ${suitName(state.trump)} is trump. Luna leads.`;
  return state;
}

export function suitName(id) {
  return SUITS.find((s) => s.id === id).name;
}

export function ledSuit(state) {
  return state.trick.plays.length > 0 ? state.trick.plays[0].card.suit : null;
}

export function legalCards(state, who) {
  const hand = state.hands[who];
  const led = ledSuit(state);
  if (!led) return [...hand];
  const followers = hand.filter((c) => c.suit === led);
  if (followers.length === 0) return [...hand];
  const golden = hand.filter((c) => isGolden(c) && c.suit !== led);
  return [...followers, ...golden];
}

export function isLegal(state, who, cardId) {
  return legalCards(state, who).some((c) => c.id === cardId);
}

export function trickWinner(plays, trump) {
  const [first, second] = plays;
  if (isGolden(first.card)) return first.who;
  if (isGolden(second.card)) return second.who;
  const led = first.card.suit;
  const score = (play) => {
    if (play.card.suit === trump) return 100 + play.card.value;
    if (play.card.suit === led) return play.card.value;
    return 0;
  };
  return score(second) > score(first) ? second.who : first.who;
}

function other(who) {
  return who === "you" ? "luna" : "you";
}

function finishTrick(state) {
  const winner = trickWinner(state.trick.plays, state.trump);
  const goldenPlayed = state.trick.plays.some((p) => isGolden(p.card));
  let points = goldenPlayed ? 3 : 1;
  state.tricksWon[winner] += 1;
  state.stats.tricks += 1;
  if (goldenPlayed) state.stats.goldenTricks += 1;
  if (state.streak.who === winner) state.streak.count += 1;
  else state.streak = { who: winner, count: 1 };
  let chainBonus = 0;
  if (state.streak.count % 3 === 0) {
    chainBonus = 2;
    points += chainBonus;
    state.stats.chains += 1;
  }
  state.scores[winner] += points;
  state.lastTrick = {
    winner,
    plays: state.trick.plays.map((p) => ({ who: p.who, card: p.card })),
    points,
    goldenPlayed,
    chainBonus,
  };
  const name = winner === "you" ? "You take" : "Luna takes";
  state.message = `${name} the trick (+${points}${goldenPlayed ? ", golden" : ""}${chainBonus ? ", moonlit chain" : ""}).`;
  state.leader = winner;
  state.turn = winner;
  state.trick = { leader: winner, plays: [] };
  state.trickNumber += 1;
  if (state.hands.you.length === 0 && state.hands.luna.length === 0) {
    finishRound(state);
  }
}

function finishRound(state) {
  const margin = state.tricksWon.you - state.tricksWon.luna;
  let lifeNote = "";
  if (margin >= 5) {
    state.lives.luna -= 1;
    lifeNote = " Luna loses a life.";
  } else if (margin <= -5) {
    state.lives.you -= 1;
    lifeNote = " You lose a life.";
  }
  state.roundSummary = `Round ${state.round}: tricks ${state.tricksWon.you}–${state.tricksWon.luna}. Score ${state.scores.you}–${state.scores.luna}.${lifeNote}`;
  const tiedAtTarget =
    state.scores.you >= TARGET_SCORE && state.scores.you === state.scores.luna;
  if (tiedAtTarget) state.suddenDeath = true;
  const suddenDeathDecided =
    state.suddenDeath && state.tricksWon.you !== state.tricksWon.luna;
  const decided =
    state.lives.you <= 0 ||
    state.lives.luna <= 0 ||
    suddenDeathDecided ||
    (state.scores.you >= TARGET_SCORE || state.scores.luna >= TARGET_SCORE) && state.scores.you !== state.scores.luna;
  if (decided) {
    state.phase = "matchEnd";
    if (suddenDeathDecided) {
      state.winner = state.tricksWon.you > state.tricksWon.luna ? "you" : "luna";
    } else {
      state.winner =
        state.lives.luna <= 0 || state.scores.you > state.scores.luna ? "you" : "luna";
    }
    state.message = state.winner === "you" ? "You win the duel." : "Luna wins the duel.";
  } else {
    state.phase = "roundEnd";
    state.message = tiedAtTarget
      ? `${state.roundSummary} Tied at the target — sudden death: win the next round to take the duel.`
      : state.roundSummary;
  }
}

// Plays one card. Returns an event list the UI can animate: [{type:'played'|'trick'|'round'|'match', ...}]
export function playCard(state, who, cardId) {
  const events = [];
  if (state.phase !== "playing" || state.turn !== who) return events;
  const hand = state.hands[who];
  const index = hand.findIndex((c) => c.id === cardId);
  if (index < 0 || !isLegal(state, who, cardId)) return events;
  const [card] = hand.splice(index, 1);
  state.trick.plays.push({ who, card });
  events.push({ type: "played", who, card });
  if (state.trick.plays.length === 2) {
    const before = state.phase;
    finishTrick(state);
    events.push({ type: "trick", ...state.lastTrick });
    if (state.phase === "roundEnd" && before === "playing") events.push({ type: "round", summary: state.roundSummary });
    if (state.phase === "matchEnd") events.push({ type: "match", winner: state.winner });
  } else {
    state.turn = other(who);
    state.message = who === "you" ? "Luna considers her answer…" : "Your move — follow suit if you can.";
  }
  return events;
}

export function nextRound(state) {
  if (state.phase !== "roundEnd") return state;
  return startRound(state);
}

export function matchVerdict(state) {
  if (state.phase !== "matchEnd") return null;
  return {
    winner: state.winner,
    scoreLine: `${state.scores.you} – ${state.scores.luna}`,
    rounds: state.round,
    goldenTricks: state.stats.goldenTricks,
    chains: state.stats.chains,
  };
}
