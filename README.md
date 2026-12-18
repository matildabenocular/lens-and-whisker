# Lens & Whisker — Microscopic Cat Card Duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![make.fun rank](https://make.fun/badge/best-card-game-20261218-0000/matildabenocular/lens-and-whisker/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![make.fun reward](https://make.fun/badge/best-card-game-20261218-0000/matildabenocular/lens-and-whisker/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A complete, original card duel that runs offline in a desktop browser with
zero external assets. You face Professor Miso across **3 lanes** of a petri
dish, fielding **25 illustrated microscopic cats** in **4 suits**, each with
its own on-play identity: ◎ **Lens** draws a card, ✿ **Spore** shields itself
and heals your hero, ▲ **Ember** burns the rival hero, ◆ **Void** drains the
rival's Focus. Suit synergy layers into stacking combos — **Pair Bond** (+1
ATK to two same-suit cats), **Full Spectrum** (+1 ATK to every cat once all
three lanes are filled) and **Royal Colony** (+2 ATK to a full same-suit
board, plus a bonus draw; stacked with Full Spectrum that is +3 ATK per
cat). The rival is a **scoring AI** that weighs blocking your biggest lane,
favourable trades and lethal burn before every play, across **3
difficulties** (Kitten / Professor / Overlord Miso). A built-in tutorial,
full **keyboard + mouse** controls, synthesized **WebAudio** sound effects
and hand-drawn procedural SVG cat portraits round out a game with dedicated
title, victory and defeat screens — no downloads, no accounts, no assets.

## Screenshots

- `screenshots/1-royal-colony.jpg` — cover: mid-battle board with a Royal Colony combo live
- `screenshots/2-title.jpg` — title screen
- `screenshots/3-victory.jpg` — victory screen
- `screenshots/4-defeat.jpg` — defeat screen

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Hand in / verify the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/` — the static game (index.html, style.css, src/: cards, combos, engine, ai, render, audio, particles, main)
- `screenshots/` — 4 real renders: royal-colony cover (battle + combo), title, victory, defeat
- `main.ts` — copies game/ + screenshots/ to /output and writes dossier.json
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
