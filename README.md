# Moonlit Trick Duel

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/WuYuanJie-211/moonlit-trick-duel-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/WuYuanJie-211/moonlit-trick-duel-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A moonlit trick-taking duel against Luna, the moon's own card sharp.

## How to play

- 32-card deck: Moon, Star, Leaf and Wave, ranks 7 through Ace. Eight cards each per round.
- Follow suit when you can. The highest trump takes the trick, otherwise the highest card of the led suit.
- The golden Moon Ace may be played at any time and always wins its trick for 3 points.
- Win three tricks in a row for a +2 moonlit-chain bonus. Lose a round by five or more tricks and lose a life.
- Trump rotates every round. First to 30 points wins the duel.
- Luna telegraphs her mood — watch her intent line, guard against her trump, and time your golden ace.

Controls: click a glowing card, press 1–8, or use arrow keys plus Enter. R restarts, M toggles sound.

## Layout

- `game/` — the static game (HTML, CSS, ES modules; no network, no build step).
- `game/src/cards.js` — suits, deck, seeded shuffle.
- `game/src/engine.js` — pure duel rules: dealing, legal plays, trick judging, scoring, lives.
- `game/src/ai.js` — Luna's readable strategy and intent hints.
- `game/src/render.js` — DOM rendering of cards, hands, trick slots and the HUD.
- `game/src/audio.js` — generated WebAudio table sounds.
- `game/src/main.js` — input, turn flow, overlays, deterministic screenshot scenes.
- `main.ts` — stages `game/` and `screenshots/` into the output directory and builds the dossier.
- `screenshots/` — renders of the game at title, mid-duel, victory and defeat.

## License

MIT — see `LICENSE`.
