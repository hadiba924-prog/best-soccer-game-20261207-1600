// Screenshot scenes: deterministic setups of real game states, so the
// screenshots the entry ships are honest renders of the game's own code
// — a kickoff, a live attack, a goal celebration and the full-time whistle.
// Each scene only positions the match state and picks a phase; the
// renderer and the update loop do the rest.

import { PITCH, MATCH_SECONDS } from './config.js';
import { resetForKickoff, awardGoal } from './world.js';

// A scene name comes from the page URL, ?scene=kickoff (and friends).
export function sceneFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('scene');
}

function placeForAttack(match) {
  // Blues pouring forward: carrier near the red box, support runners
  // either side, reds scrambling back, keeper set on his line.
  const blue = match.home;
  const red = match.away;
  const cx = PITCH.x + PITCH.width * 0.72;
  const cy = PITCH.y + PITCH.height * 0.42;
  blue[4].x = cx;
  blue[4].y = cy;
  blue[4].facing = 0;
  blue[3].x = cx - 130;
  blue[3].y = cy + 110;
  blue[2].x = cx - 220;
  blue[2].y = cy - 150;
  blue[1].x = PITCH.x + PITCH.width * 0.42;
  blue[1].y = PITCH.y + PITCH.height * 0.8;
  blue[0].x = PITCH.x + 16;
  blue[0].y = PITCH.y + PITCH.height / 2;
  red[4].x = cx + 150;
  red[4].y = cy - 80;
  red[3].x = cx + 60;
  red[3].y = cy + 90;
  red[2].x = PITCH.x + PITCH.width - 260;
  red[2].y = PITCH.y + PITCH.height * 0.22;
  red[1].x = PITCH.x + PITCH.width - 170;
  red[1].y = PITCH.y + PITCH.height * 0.72;
  red[0].x = PITCH.x + PITCH.width - 16;
  red[0].y = PITCH.y + PITCH.height / 2 - 30;
  match.ball.x = cx + 26;
  match.ball.y = cy + 4;
  match.ball.vx = 420;
  match.ball.vy = 60;
  match.ball.z = 12;
  match.ball.vz = 120;
  match.ballOwner = null;
  match.lastTouch = blue[4];
}

export function applyScene(match, scene) {
  if (!scene) return false;
  if (scene === 'kickoff') {
    resetForKickoff(match, 'home');
    match.phase = 'playing';
    match.clock = MATCH_SECONDS;
    match.score = { home: 0, away: 0 };
    return true;
  }
  if (scene === 'attack') {
    resetForKickoff(match, 'home');
    match.phase = 'playing';
    match.clock = 96; // a minute and a half gone, still level
    match.score = { home: 0, away: 0 };
    placeForAttack(match);
    return true;
  }
  if (scene === 'goal') {
    resetForKickoff(match, 'home');
    match.phase = 'playing';
    match.clock = 84;
    match.score = { home: 0, away: 0 };
    placeForAttack(match);
    match.ball.x = PITCH.x + PITCH.width + 8;
    match.ball.y = PITCH.y + PITCH.height / 2 - 18;
    match.ball.vx = 260;
    match.ball.vy = 0;
    match.ball.z = 6;
    awardGoal(match, 'home', match.home[4]);
    return true;
  }
  if (scene === 'fulltime') {
    resetForKickoff(match, 'home');
    match.score = { home: 2, away: 1 };
    match.clock = 0;
    match.phase = 'fulltime';
    match.winner = 'home';
    match.message = 'Harbor Blues take the Harbor Cup!';
    return true;
  }
  return false;
}
