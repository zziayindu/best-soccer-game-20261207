[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/zziayindu/best-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/zziayindu/best-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# EMBER DERBY — Ashfield Rovers vs Cinder Town

A 5-a-side arcade soccer match under the floodlights, built for the
[make.fun best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600)
($100 prize pool, free entry). Ember-orange Ashfield Rovers take on ash-blue
Cinder Town in a 3-minute derby on a night pitch.

## One rule

**PASS INTO SPACE — THE BALL MOVES FASTER THAN FEET.**

Chase the ball and you lose. Shape the move: pass into the gap, let a
teammate run onto it, and shoot when the keeper is beaten. A full stamina
bar banks one **SECOND WIND** burst sprint — spend it on the run that
matters.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network requests, no build step.

- **Move** — WASD / arrow keys
- **Sprint** — Shift (drains stamina; a full bar grants SECOND WIND)
- **Pass** — J, or click anywhere to pass toward it
- **Shoot** — K for a quick strike, or hold Space to charge the power bar
- **Switch player** — tap Space, or click a teammate
- **Pause** — Esc · **Restart at full time** — R

## What is in the match

- A full pitch with marked areas, two goals with nets, two 5-player teams
  with named players, a ball that rises on a shot (arc + shadow), and a
  scoreboard with a 3-minute clock — the match ends at full time.
- Teammates make runs into space; opponents press the carrier and mark;
  the keeper dives at fast shots.
- Goal banners with the scorer and the build-up (how many passes made it),
  a crowd that waves and roars, and a full-time settlement screen with
  scorers and a match ledger (shots, passes, tackles, stamina spent).
- Conceding tells you why, with numbers and a fix tip.
- Sound is WebAudio synth only (kick thump, whistle, crowd swell) — no
  audio files.

## Files

- `game/src/config.js` — teams, kits, pitch, tuning
- `game/src/input.js` — keyboard + mouse
- `game/src/physics.js` — ball and player movement, shot arc
- `game/src/ai.js` — teammate runs, pressing, marking, keeper dives
- `game/src/passing.js` — pass targeting, shooting, stamina / SECOND WIND
- `game/src/match.js` — clock, score, kickoff, goal, full time
- `game/src/crowd.js` — crowd reaction and banners
- `game/src/renderPitch.js`, `renderPlayers.js`, `renderHud.js`,
  `renderScreens.js` — drawing, one job each
- `game/src/audio.js` — WebAudio synth
- `game/src/main.js` — loop, state machine, shot scenes, self-test
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes
  `dossier.json` with the kit's `buildDossier`

## Screenshots

Four real renders of the game in headless Chrome (`node shoot.mjs`):
cover (mid-play), goal moment, charged shot with the keeper diving, and
the full-time settlement screen. A self-test hook (`?selftest=1`) runs a
scripted kickoff → pass → shot → goal → full-time sequence and reports
its assertions to `window.__selftest`.

## License

MIT — see `LICENSE`.
