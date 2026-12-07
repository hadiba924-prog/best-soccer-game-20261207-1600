// The brains of the other ten players: teammates hold their shape and
// offer for the ball, opponents press the carrier, and both keepers read
// the ball and guard their line.

import { PITCH, PLAYER_SPEED, PLAYER_SPRINT_SPEED, PLAYER_ACCELERATION, BALL_CONTROL_RADIUS } from './config.js';
import { clamp, distanceBetween, angleTo, moveToward } from './math.js';
import { clampPlayerToPitch } from './physics.js';
import { allPlayers, teamOf, opponentsOf } from './world.js';
import { passBall, shootBall } from './players.js';

function steerToward(player, targetX, targetY, speed, dt) {
  const angle = angleTo(player.x, player.y, targetX, targetY);
  const dist = distanceBetween(player.x, player.y, targetX, targetY);
  const want = Math.min(speed, dist * 6);
  const targetVx = Math.cos(angle) * want;
  const targetVy = Math.sin(angle) * want;
  const blend = Math.min(1, PLAYER_ACCELERATION * dt);
  player.vx += (targetVx - player.vx) * blend;
  player.vy += (targetVy - player.vy) * blend;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  const clamped = clampPlayerToPitch(player, PITCH);
  player.x = clamped.x;
  player.y = clamped.y;
  if (Math.abs(player.vx) + Math.abs(player.vy) > 20) {
    player.facing = Math.atan2(player.vy, player.vx);
  }
}

// The keeper shuffles along the goal line tracking the ball, and rushes
// out when a loose ball dies close to goal. A keeper who catches the
// ball holds it briefly, then punts it upfield so play never stalls.
export function updateKeeper(match, keeper, dt) {
  const goalX = keeper.team === 'home' ? PITCH.x + 14 : PITCH.x + PITCH.width - 14;
  const centerY = PITCH.y + PITCH.height / 2;
  const ball = match.ball;
  const ballNear = distanceBetween(ball.x, ball.y, goalX, centerY) < 240;
  if (match.ballOwner === keeper) {
    keeper.holdTime = (keeper.holdTime || 0) + dt;
    if (keeper.holdTime > 1.2) {
      keeper.holdTime = 0;
      const upfield = keeper.team === 'home' ? 1 : -1;
      match.ball.vx = upfield * 520;
      match.ball.vy = (Math.random() - 0.5) * 220;
      match.ball.vz = 130;
      match.ballOwner = null;
      match.lastTouch = keeper;
      match.kickCooldown = 0.3;
    }
    return;
  }
  if (!match.ballOwner && ballNear && ball.z < 20) {
    steerToward(keeper, ball.x, ball.y, PLAYER_SPRINT_SPEED, dt);
    return;
  }
  const guardY = clamp(centerY + (ball.y - centerY) * 0.45, centerY - 78, centerY + 78);
  steerToward(keeper, goalX, guardY, PLAYER_SPEED, dt);
}

// An AI carrier dribbles at the opposing goal, shoots when in range and
// lays the ball off when a defender closes them down.
export function updateCarrier(match, player, dt) {
  const goalX = player.team === 'home' ? PITCH.x + PITCH.width : PITCH.x;
  const goalY = PITCH.y + PITCH.height / 2;
  const distGoal = distanceBetween(player.x, player.y, goalX, goalY);
  if (distGoal < 300) {
    shootBall(match, 0.55 + Math.random() * 0.25);
    return;
  }
  for (const foe of opponentsOf(match, player.team)) {
    if (distanceBetween(foe.x, foe.y, player.x, player.y) < 42) {
      const mates = teamOf(match, player.team).filter((p) => p !== player);
      let best = null;
      let bestForward = -Infinity;
      for (const mate of mates) {
        const forward = player.team === 'home' ? mate.x - player.x : player.x - mate.x;
        if (forward > 0 && forward > bestForward) {
          bestForward = forward;
          best = mate;
        }
      }
      if (best) {
        passBall(match, best.x, best.y);
        return;
      }
      break;
    }
  }
  const weave = Math.sin(performance.now() / 700 + player.index * 1.7) * 44;
  steerToward(player, goalX, goalY + weave, PLAYER_SPEED * 0.95, dt);
}

// A teammate without the ball: drift to a support spot near their home
// anchor, shaded toward the ball, and push up when their side has it.
export function updateTeammate(match, player, dt) {
  const ball = match.ball;
  const attacking = match.ballOwner && match.ballOwner.team === player.team;
  const shade = attacking ? 0.34 : 0.18;
  const push = attacking ? 46 : 0;
  const flip = player.team === 'home' ? 1 : -1;
  const targetX = clamp(player.homeX + (ball.x - player.homeX) * shade + push * flip, PITCH.x + 20, PITCH.x + PITCH.width - 20);
  const targetY = clamp(player.homeY + (ball.y - player.homeY) * shade, PITCH.y + 20, PITCH.y + PITCH.height - 20);
  steerToward(player, targetX, targetY, PLAYER_SPEED * 0.92, dt);
}

// An opponent without the ball: the nearest one presses the carrier,
// the rest drop into a goal-side screen between ball and goal.
export function updateOpponent(match, player, dt) {
  const ball = match.ball;
  const foes = opponentsOf(match, player.team);
  const carrier = match.ballOwner;
  let nearest = null;
  let nearestDist = Infinity;
  for (const foe of foes) {
    if (foe.index === 0) continue;
    const d = distanceBetween(foe.x, foe.y, ball.x, ball.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = foe;
    }
  }
  if (carrier && carrier.team !== player.team && player === nearest) {
    const speed = carrier.team === 'home' && match.controlledIndex === carrier.index ? PLAYER_SPRINT_SPEED : PLAYER_SPEED * 1.06;
    steerToward(player, ball.x, ball.y, speed, dt);
    return;
  }
  const goalX = player.team === 'home' ? PITCH.x + 30 : PITCH.x + PITCH.width - 30;
  const midX = (ball.x + goalX) / 2;
  const midY = (ball.y + (PITCH.y + PITCH.height / 2)) / 2;
  const targetX = clamp(player.homeX * 0.4 + midX * 0.6, PITCH.x + 20, PITCH.x + PITCH.width - 20);
  const targetY = clamp(player.homeY * 0.4 + midY * 0.6, PITCH.y + 20, PITCH.y + PITCH.height - 20);
  steerToward(player, targetX, targetY, PLAYER_SPEED * 0.9, dt);
}

// Run every AI player for one tick. The controlled player and the ball
// carrier are skipped here; the human and carryBall drive those. When
// the ball is loose, each side's nearest outfield player chases it down.
export function updateAi(match, dt) {
  if (!match.ballOwner) {
    for (const teamKey of ['home', 'away']) {
      let chaser = null;
      let nearestDist = Infinity;
      for (const player of teamOf(match, teamKey)) {
        if (player.index === 0) continue;
        if (teamKey === 'home' && player.index === match.controlledIndex) continue;
        const d = distanceBetween(player.x, player.y, match.ball.x, match.ball.y);
        if (d < nearestDist) {
          nearestDist = d;
          chaser = player;
        }
      }
      if (chaser && match.ball.z < 20) {
        steerToward(chaser, match.ball.x, match.ball.y, PLAYER_SPEED * 1.05, dt);
        chaser.chasingLoose = true;
      }
    }
  }
  for (const player of allPlayers(match)) {
    if (player.team === 'home' && player.index === match.controlledIndex) continue;
    if (match.ballOwner === player) {
      if (player.index === 0) updateKeeper(match, player, dt);
      else updateCarrier(match, player, dt);
      continue;
    }
    if (player.chasingLoose) {
      player.chasingLoose = false;
      continue;
    }
    if (player.index === 0) {
      updateKeeper(match, player, dt);
    } else if (player.team === 'home') {
      updateTeammate(match, player, dt);
    } else {
      updateOpponent(match, player, dt);
    }
  }
}
