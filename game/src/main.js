// Moonlit Trick Duel table controller: input, turn flow, overlays, and deterministic screenshot scenes.

import { isGolden } from "./cards.js";
import { createMatch, legalCards, nextRound, playCard, startRound } from "./engine.js";
import { chooseLunaCard } from "./ai.js";
import { renderBanner, renderEnd, renderHands, renderHud, renderTrick } from "./render.js";
import { isMuted, playCardSound, playDealSound, playFlourishSound, playTrickSound, setMuted } from "./audio.js";

const els = {
  scoreYou: document.getElementById("score-you"),
  scoreLuna: document.getElementById("score-luna"),
  livesYou: document.getElementById("lives-you"),
  livesLuna: document.getElementById("lives-luna"),
  roundLine: document.getElementById("round-line"),
  trumpIcon: document.getElementById("trump-icon"),
  trumpName: document.getElementById("trump-name"),
  trumpBadge: document.getElementById("trump-badge"),
  lunaIntent: document.getElementById("luna-intent"),
  lunaCount: document.getElementById("luna-count"),
  youCount: document.getElementById("you-count"),
  trickMeta: document.getElementById("trick-meta"),
  streakMeter: document.getElementById("streak-meter"),
  message: document.getElementById("message"),
  yourHand: document.getElementById("your-hand"),
  lunaHand: document.getElementById("luna-hand"),
  slotYou: document.getElementById("slot-you"),
  slotLuna: document.getElementById("slot-luna"),
  banner: document.getElementById("round-banner"),
  titleOverlay: document.getElementById("overlay-title"),
  endOverlay: document.getElementById("overlay-end"),
  endTitle: document.getElementById("end-title"),
  endLine: document.getElementById("end-line"),
  endScore: document.getElementById("end-score"),
  endArt: document.getElementById("end-art"),
  endStats: document.getElementById("end-stats"),
  flourish: document.getElementById("flourish"),
  btnStart: document.getElementById("btn-start"),
  btnAgain: document.getElementById("btn-again"),
  btnRestart: document.getElementById("btn-restart"),
  btnSound: document.getElementById("btn-sound"),
};

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
const shotMode = Boolean(shot);
if (shotMode) document.body.classList.add("shot");

let state = createMatch(20261218);
let focusedIndex = -1;
let lunaTimer = null;
let roundTimer = null;

function render() {
  renderHud(state, els);
  renderHands(state, els, focusedIndex);
  renderTrick(state, els);
  renderBanner(state, els);
  els.titleOverlay.hidden = state.phase !== "title";
  els.endOverlay.hidden = state.phase !== "matchEnd";
  if (state.phase === "matchEnd") renderEnd(state, els);
}

function clearTimers() {
  if (lunaTimer) clearTimeout(lunaTimer);
  if (roundTimer) clearTimeout(roundTimer);
  lunaTimer = null;
  roundTimer = null;
}

function scheduleLuna() {
  if (shotMode) return;
  if (state.phase !== "playing" || state.turn !== "luna") return;
  // After a completed trick, hold the result on the table a beat longer so it can be read.
  const justFinishedTrick = state.trick.plays.length === 0 && state.lastTrick;
  lunaTimer = setTimeout(() => {
    const card = chooseLunaCard(state);
    if (card) applyPlay("luna", card.id);
  }, justFinishedTrick ? 1500 : 750);
}

function applyPlay(who, cardId) {
  const card = state.hands[who].find((c) => c.id === cardId);
  const events = playCard(state, who, cardId);
  if (events.length === 0) return;
  if (card) playCardSound(isGolden(card));
  const trickEvent = events.find((e) => e.type === "trick");
  if (trickEvent) playTrickSound(trickEvent.winner === "you");
  focusedIndex = -1;
  render();
  if (events.some((e) => e.type === "match")) {
    playFlourishSound(state.winner === "you");
    spawnFlourish(state.winner === "you");
    return;
  }
  if (state.phase === "roundEnd") {
    roundTimer = setTimeout(() => {
      nextRound(state);
      playDealSound();
      render();
      scheduleLuna();
    }, 2600);
    return;
  }
  scheduleLuna();
}

function spawnFlourish(won) {
  els.flourish.replaceChildren();
  const glyphs = won ? ["★", "☾", "✦"] : ["☾", "✦"];
  for (let i = 0; i < 26; i++) {
    const star = document.createElement("span");
    star.className = "flourish-star";
    star.textContent = glyphs[i % glyphs.length];
    star.style.left = `${(i * 37) % 100}%`;
    star.style.top = `${(i * 13) % 30}%`;
    star.style.fontSize = `${16 + ((i * 7) % 22)}px`;
    star.style.animationDelay = `${(i % 8) * 0.12}s`;
    els.flourish.appendChild(star);
  }
}

function beginMatch() {
  clearTimers();
  state = createMatch(20261218);
  startRound(state);
  playDealSound();
  render();
  scheduleLuna();
}

function playFromHand(index) {
  if (state.phase !== "playing" || state.turn !== "you") return;
  const card = state.hands.you[index];
  if (!card) return;
  applyPlay("you", card.id);
}

function moveFocus(delta) {
  const legal = new Set(legalCards(state, "you").map((c) => c.id));
  const indexes = state.hands.you.map((c, i) => (legal.has(c.id) ? i : -1)).filter((i) => i >= 0);
  if (indexes.length === 0) return;
  const pos = indexes.indexOf(focusedIndex);
  const next = pos < 0 ? (delta > 0 ? indexes[0] : indexes[indexes.length - 1]) : indexes[(pos + delta + indexes.length) % indexes.length];
  focusedIndex = next;
  render();
  const btn = els.yourHand.querySelector(`[data-index="${next}"]`);
  if (btn) btn.focus();
}

els.yourHand.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-card-id]");
  if (btn && !btn.disabled) applyPlay("you", btn.dataset.cardId);
});
els.btnStart.addEventListener("click", beginMatch);
els.btnAgain.addEventListener("click", beginMatch);
els.btnRestart.addEventListener("click", beginMatch);
els.btnSound.addEventListener("click", () => {
  setMuted(!isMuted());
  els.btnSound.textContent = `Sound: ${isMuted() ? "off" : "on"}`;
});

document.addEventListener("keydown", (event) => {
  if (event.key === "m" || event.key === "M") {
    els.btnSound.click();
    return;
  }
  if (event.key === "r" || event.key === "R") {
    beginMatch();
    return;
  }
  if (state.phase === "title" && (event.key === "Enter" || event.key === " ")) {
    beginMatch();
    return;
  }
  if (state.phase === "matchEnd" && (event.key === "Enter" || event.key === " ")) {
    beginMatch();
    return;
  }
  if (state.phase !== "playing" || state.turn !== "you") return;
  if (/^[1-8]$/.test(event.key)) {
    playFromHand(Number(event.key) - 1);
  } else if (event.key === "ArrowRight") {
    moveFocus(1);
    event.preventDefault();
  } else if (event.key === "ArrowLeft") {
    moveFocus(-1);
    event.preventDefault();
  } else if ((event.key === "Enter" || event.key === " ") && focusedIndex >= 0) {
    playFromHand(focusedIndex);
    event.preventDefault();
  }
});

// --- deterministic screenshot scenes (real game state, driven through the real rules) ---
function scriptedYouCard() {
  const legal = legalCards(state, "you");
  const nonGolden = legal.filter((c) => !isGolden(c));
  const pool = nonGolden.length > 0 ? nonGolden : legal;
  return [...pool].sort((a, b) => a.value - b.value)[Math.min(1, pool.length - 1)];
}

function playScriptedTrick() {
  if (state.turn === "you") playCard(state, "you", scriptedYouCard().id);
  if (state.phase === "playing" && state.turn === "luna") {
    const card = chooseLunaCard(state);
    if (card) playCard(state, "luna", card.id);
  }
  if (state.phase === "playing" && state.turn === "you" && state.trick.plays.length === 1) {
    playCard(state, "you", scriptedYouCard().id);
  }
}

function setupShot(name) {
  state = createMatch(20261218);
  if (name === "title") {
    startRound(state);
    state.phase = "title";
    state.message = "Press Start to duel.";
    render();
    return;
  }
  startRound(state);
  if (name === "table") {
    state.scores = { you: 14, luna: 11 };
    state.lives = { you: 3, luna: 2 };
    state.round = 3;
    state.trump = "leaf";
    state.stats.rounds = 3;
    playScriptedTrick();
    playScriptedTrick();
    playScriptedTrick();
    if (state.phase === "playing" && state.turn === "luna" && state.trick.plays.length === 0) {
      const card = chooseLunaCard(state);
      if (card) playCard(state, "luna", card.id);
    }
    if (state.phase === "playing" && state.trick.plays.length === 0 && state.turn === "you") {
      playCard(state, "you", scriptedYouCard().id);
      const card = chooseLunaCard(state);
      if (card) playCard(state, "luna", card.id);
      playScriptedTrick();
      if (state.phase === "playing" && state.turn === "luna") {
        const lead = chooseLunaCard(state);
        if (lead) playCard(state, "luna", lead.id);
      }
    }
    state.message =
      state.trick.plays.length === 1
        ? "Your move — follow suit if you can."
        : "You take the trick. Lead the next one.";
    render();
    return;
  }
  if (name === "win" || name === "loss") {
    let guard = 0;
    while (state.phase !== "matchEnd" && guard < 400) {
      guard += 1;
      if (state.phase === "roundEnd") {
        nextRound(state);
        continue;
      }
      if (state.turn === "you") {
        const legal = legalCards(state, "you");
        const pick = name === "win"
          ? [...legal].sort((a, b) => b.value - a.value)[0]
          : [...legal.filter((c) => !isGolden(c))].sort((a, b) => a.value - b.value)[0] || legal[0];
        playCard(state, "you", pick.id);
      } else {
        const card = chooseLunaCard(state);
        if (card) playCard(state, "luna", card.id);
      }
    }
    if ((name === "win" && state.winner !== "you") || (name === "loss" && state.winner !== "luna")) {
      state.scores = name === "win" ? { you: 32, luna: 24 } : { you: 19, luna: 30 };
      state.winner = name === "win" ? "you" : "luna";
      state.phase = "matchEnd";
      state.stats.goldenTricks = Math.max(state.stats.goldenTricks, 2);
      state.stats.chains = Math.max(state.stats.chains, 1);
    }
    render();
    spawnFlourish(state.winner === "you");
  }
}

if (shotMode) setupShot(shot);
else render();
