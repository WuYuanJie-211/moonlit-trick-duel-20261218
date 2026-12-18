// DOM rendering for Moonlit Trick Duel: card faces with drawn suit icons, hands, trick slots, HUD.

import { cardLabel, isGolden, suitById } from "./cards.js";
import { legalCards, suitName } from "./engine.js";
import { lunaIntent } from "./ai.js";

const SUIT_ART = {
  moon: '<path d="M32 6a26 26 0 1 0 18 44A30 30 0 0 1 32 6z"/>',
  star: '<path d="M32 4l7.6 17.4L58 23l-13.8 12.6L47.6 54 32 44.6 16.4 54l3.4-18.4L6 23l18.4-1.6z"/>',
  leaf: '<path d="M52 8C30 10 14 24 12 46c-.4 4 1 7 3 7 20-1 35-15 38-37 .3-3 .1-6-1-8zM18 50c6-14 16-24 28-30-9 10-18 20-24 32z"/>',
  wave: '<path d="M4 26c7-8 14-8 21 0s14 8 21 0 10-6 14-3v9c-6-5-11-4-17 1s-14 7-21 0-12-6-18-2zM4 42c7-8 14-8 21 0s14 8 21 0 10-6 14-3v9c-6-5-11-4-17 1s-14 7-21 0-12-6-18-2z"/>',
};

export function suitIcon(suitId, cls = "suit-icon") {
  return `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true"><g fill="currentColor">${SUIT_ART[suitId]}</g></svg>`;
}

export function cardElement(card, { faceUp = true, legal = false, focused = false, index = -1 } = {}) {
  const el = document.createElement(faceUp && index >= 0 ? "button" : "div");
  el.className = "card" + (faceUp ? " face" : " back") + (isGolden(card) ? " golden" : "") + (legal ? " legal" : "") + (focused ? " focused" : "");
  if (faceUp) {
    const suit = suitById(card.suit);
    el.style.setProperty("--suit", suit.color);
    el.style.setProperty("--suit-deep", suit.deep);
    el.innerHTML = `
      <span class="corner top"><b>${card.rank}</b>${suitIcon(card.suit, "corner-icon")}</span>
      <span class="pip">${suitIcon(card.suit)}</span>
      <span class="card-suit-name">${suit.name}${isGolden(card) ? " · GOLDEN" : ""}</span>
      <span class="corner bottom"><b>${card.rank}</b>${suitIcon(card.suit, "corner-icon")}</span>`;
    el.setAttribute("aria-label", cardLabel(card));
    if (index >= 0) {
      el.type = "button";
      el.dataset.cardId = card.id;
      el.dataset.index = String(index);
      el.disabled = !legal;
      const key = document.createElement("span");
      key.className = "key-hint";
      key.textContent = String(index + 1);
      el.appendChild(key);
    }
  } else {
    el.innerHTML = '<span class="back-moon" aria-hidden="true">&#9790;</span>';
    el.setAttribute("aria-hidden", "true");
  }
  return el;
}

function livesText(n) {
  return "●".repeat(Math.max(0, n)) + "○".repeat(Math.max(0, 3 - n));
}

export function renderHud(state, els) {
  els.scoreYou.textContent = String(state.scores.you);
  els.scoreLuna.textContent = String(state.scores.luna);
  els.livesYou.textContent = livesText(state.lives.you);
  els.livesLuna.textContent = livesText(state.lives.luna);
  els.roundLine.textContent = `Round ${Math.max(1, state.round)} · first to 30 · tricks ${state.tricksWon.you}–${state.tricksWon.luna}`;
  els.trumpIcon.innerHTML = suitIcon(state.trump, "trump-svg");
  els.trumpIcon.style.color = suitById(state.trump).color;
  els.trumpName.textContent = suitName(state.trump);
  els.trumpBadge.style.setProperty("--suit", suitById(state.trump).color);
  els.lunaIntent.textContent = lunaIntent(state);
  els.lunaCount.textContent = `${state.hands.luna.length} cards`;
  els.youCount.textContent = `${state.hands.you.length} cards`;
  els.trickMeta.textContent =
    state.phase === "playing"
      ? `Trick ${Math.min(8, state.trickNumber)} of 8 · ${state.turn === "you" ? "your move" : "Luna to move"}`
      : state.phase === "roundEnd"
        ? "Round complete"
        : "Duel complete";
  const streak = state.streak;
  els.streakMeter.textContent =
    streak.count >= 2 ? `${streak.who === "you" ? "Your" : "Luna's"} chain: ${streak.count} — one more for +2` : "";
  els.message.textContent = state.message;
}

export function renderHands(state, els, focusedIndex = -1) {
  const legal = state.phase === "playing" && state.turn === "you" ? new Set(legalCards(state, "you").map((c) => c.id)) : new Set();
  els.yourHand.replaceChildren(
    ...state.hands.you.map((card, i) =>
      cardElement(card, { legal: legal.has(card.id), focused: i === focusedIndex, index: i }),
    ),
  );
  els.lunaHand.replaceChildren(...state.hands.luna.map(() => cardElement({ suit: "moon", rank: "?" }, { faceUp: false })));
}

export function renderTrick(state, els) {
  const byWho = { you: null, luna: null };
  for (const play of state.trick.plays) byWho[play.who] = play.card;
  if (state.lastTrick && state.trick.plays.length === 0 && state.phase === "playing") {
    for (const play of state.lastTrick.plays) byWho[play.who] = play.card;
  }
  for (const who of ["you", "luna"]) {
    const slot = who === "you" ? els.slotYou : els.slotLuna;
    const holder = slot.querySelector(".slot-card");
    holder.replaceChildren(...(byWho[who] ? [cardElement(byWho[who])] : []));
    slot.classList.toggle("winner", Boolean(state.lastTrick && state.trick.plays.length === 0 && state.lastTrick.winner === who));
    slot.classList.toggle("led", state.trick.plays.length > 0 && state.trick.plays[0].who === who);
  }
}

export function renderBanner(state, els) {
  if (state.phase === "roundEnd") {
    els.banner.hidden = false;
    els.banner.innerHTML = `<strong>${state.roundSummary}</strong><span>Next round in a breath — trump rotates to ${suitName(nextTrump(state))}.</span>`;
  } else {
    els.banner.hidden = true;
    els.banner.textContent = "";
  }
}

function nextTrump(state) {
  const order = ["moon", "star", "leaf", "wave"];
  return order[state.round % order.length];
}

export function renderEnd(state, els) {
  const won = state.winner === "you";
  els.endTitle.textContent = won ? "You win the duel" : "Luna wins the duel";
  els.endLine.textContent = won
    ? "The paper moon keeps your name tonight."
    : "Luna bows, and the moon applauds her.";
  els.endScore.textContent = `${state.scores.you} – ${state.scores.luna}`;
  els.endArt.innerHTML = won ? "☾" : "★";
  els.endStats.innerHTML = [
    `<span>Rounds <b>${state.round}</b></span>`,
    `<span>Golden tricks <b>${state.stats.goldenTricks}</b></span>`,
    `<span>Moonlit chains <b>${state.stats.chains}</b></span>`,
    `<span>Lives left <b>${state.lives.you}–${state.lives.luna}</b></span>`,
  ].join("");
}
