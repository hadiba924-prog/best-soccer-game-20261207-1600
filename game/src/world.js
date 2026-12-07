// The match state: teams, players, ball, score and clock, plus the
// kickoff reset that puts everyone back on their marks after a goal.

import {
  PITCH,
  GOAL_MOUTH_HALF,
  MATCH_SECONDS,
  TEAMS,
  SQUAD_NAMES,
  FORMATION,
  STAMINA_MAX,
} from './config.js';
import { clamp } from './math.js';

export function goalMouth() {
  // In pitch space: the opening in each end wall, centred on the pitch.
  const centerY = PITCH.height / 2;
  return { top: centerY - GOAL_MOUTH_HALF, bottom: centerY + GOAL_MOUTH_HALF };
}

function makePlayer(teamKey, index, x, y) {
  return {
    team: teamKey,
    index,
    number: index + 1,
    name: SQUAD_NAMES[teamKey][index],
    x,
    y,
    vx: 0,
    vy: 0,
    homeX: x,
    homeY: y,
    stamina: STAMINA_MAX,
    sprinting: false,
    tackleCooldown: 0,
    facing: teamKey === 'home' ? 0 : Math.PI,
  };
}

// Place a team on its formation anchors. `attacksRight` flips the shape
// so each side defends its own goal.
export function placeTeam(teamKey) {
  const team = TEAMS[teamKey];
  return FORMATION.map((spot, i) => {
    const fx = team.attacksRight ? spot.x : 1 - spot.x;
    const x = PITCH.x + fx * PITCH.width;
    const y = PITCH.y + spot.y * PITCH.height;
    return makePlayer(teamKey, i, x, y);
  });
}

export function createMatch() {
  return {
    phase: 'title', // title | playing | goal | fulltime
    home: placeTeam('home'),
    away: placeTeam('away'),
    ball: { x: PITCH.x + PITCH.width / 2, y: PITCH.y + PITCH.height / 2, vx: 0, vy: 0, z: 0, vz: 0 },
    ballOwner: null, // the player currently carrying the ball, or null
    lastTouch: null,
    kickCooldown: 0, // after a pass or shot, the kicker cannot re-take it yet
    score: { home: 0, away: 0 },
    clock: MATCH_SECONDS,
    phaseTimer: 0,
    goalScorer: null,
    controlledIndex: 4, // the striker starts under the player's control
    shotCharge: 0,
    crowdExcitement: 0.25,
    winner: null,
    message: '',
  };
}

export function allPlayers(match) {
  return [...match.home, ...match.away];
}

export function teamOf(match, teamKey) {
  return teamKey === 'home' ? match.home : match.away;
}

export function opponentsOf(match, teamKey) {
  return teamKey === 'home' ? match.away : match.home;
}

// Put both teams on their marks for a kickoff. `kickingOff` is the team
// that gets the ball at the centre spot.
export function resetForKickoff(match, kickingOff) {
  match.home = placeTeam('home');
  match.away = placeTeam('away');
  match.ball = { x: PITCH.x + PITCH.width / 2, y: PITCH.y + PITCH.height / 2, vx: 0, vy: 0, z: 0, vz: 0 };
  const taker = teamOf(match, kickingOff)[4];
  taker.x = match.ball.x - 26;
  taker.y = match.ball.y;
  taker.homeX = taker.x;
  taker.homeY = taker.y;
  match.ballOwner = taker;
  match.lastTouch = taker;
  match.phaseTimer = 0;
  match.goalScorer = null;
  if (kickingOff === 'home') match.controlledIndex = 4;
}

// Advance the match clock. Returns true the moment the clock hits zero.
export function tickClock(match, dt) {
  if (match.phase !== 'playing') return false;
  match.clock = Math.max(0, match.clock - dt);
  if (match.clock <= 0) {
    match.phase = 'fulltime';
    match.winner =
      match.score.home === match.score.away
        ? 'draw'
        : match.score.home > match.score.away
          ? 'home'
          : 'away';
    match.message =
      match.winner === 'draw'
        ? 'It ends level — a hard-fought draw under the lights.'
        : `${TEAMS[match.winner].name} take the Harbor Cup!`;
    return true;
  }
  return false;
}

// Score a goal for `teamKey` and freeze play for the celebration.
export function awardGoal(match, teamKey, scorer) {
  match.score[teamKey] += 1;
  match.phase = 'goal';
  match.phaseTimer = 0;
  match.goalScorer = scorer;
  match.ballOwner = null;
  match.crowdExcitement = 1;
  match.message = `GOAL! ${scorer.name} scores for ${TEAMS[teamKey].name}!`;
}

// Drain or refill one player's stamina. Sprinting costs, resting refills.
export function updateStamina(player, sprinting, dt, drain, regen) {
  if (sprinting && player.stamina > 0) {
    player.stamina = Math.max(0, player.stamina - drain * dt);
  } else {
    player.stamina = Math.min(STAMINA_MAX, player.stamina + regen * dt);
  }
  return player.stamina;
}

export function clampClockDisplay(seconds) {
  return clamp(Math.ceil(seconds), 0, MATCH_SECONDS);
}
