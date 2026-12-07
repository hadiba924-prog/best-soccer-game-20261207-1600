# Sunset Strikers — Harbor Cup

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/hadiba924-prog/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/hadiba924-prog/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete 5-a-side soccer game that runs offline in a desktop browser from
static files — no network, no libraries, just canvas and a little
synthesised sound. It was built for the
[best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600)
on make.fun.

## The match

Harbor Blues meet Ember Reds in the Harbor Cup Final, under the lights, in
front of a full stand. Three minutes on the clock, one winner at the end.

- **A real game, end to end.** Kickoff, goals, celebrations, kickoffs again,
  and a full-time whistle with the winner on screen. Play it again with `R`.
- **Passing that rewards a plan.** `X` or a mouse click passes to the
  teammate nearest your aim; hold `Space` (or right-click) to charge a shot
  that lifts off the grass.
- **Stamina that shapes tactics.** `Shift` sprints, but the tank drains —
  a gassed player jogs slower, so sprint for the moment that matters.
- **A defence that thinks.** The nearest red presses your carrier, the rest
  drop goal-side, and both keepers track the ball along their line.
- **A crowd that reacts.** The stands sway with the play and erupt when the
  ball crosses the line, with a roar, a whistle and a GOAL banner to match.

## How to play

Open `game/index.html` in desktop Chrome (serve the `game/` folder with any
static server, or open the file directly) and press `Enter` to kick off.

| Key | Action |
| --- | --- |
| WASD / Arrows | Move your highlighted player |
| Shift | Sprint (drains stamina) |
| X or left-click | Pass toward your aim |
| Hold Space / right-click | Charge and release a shot |
| P | Pause |
| M | Mute |
| R | Restart the match |

Control switches automatically to the blue player nearest the ball, so you
are always the one who can act next.

## How it is built

Plain Canvas 2D, no engine and no vendored library. The source is split so
each file has one clear job:

- `game/src/config.js` — every tunable number in one place
- `game/src/world.js` — match state, formations and kickoff resets
- `game/src/physics.js` — ball friction, bounces, goal-mouth checks
- `game/src/players.js` — movement, switching, passing, shooting, tackles
- `game/src/ai.js` — teammates, pressing opponents and keepers
- `game/src/input.js` — keyboard and mouse state
- `game/src/crowd.js` — the supporters and their excitement
- `game/src/audio.js` — synthesised whistle, kick and crowd roar
- `game/src/render.js` — pitch, players, ball, scoreboard and banners
- `game/src/scenes.js` — deterministic setups for the screenshots
- `game/src/main.js` — the loop and the phase machine

Everything in it — the teams, the names, the art, the sounds — is original
work made for this entry.

## License

MIT — see [LICENSE](LICENSE).
