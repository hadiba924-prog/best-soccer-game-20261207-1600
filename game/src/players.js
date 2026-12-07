// The human side of the game: moving the controlled player, switching
// control to the teammate best placed to act, and the pass and shot.

import {
  PITCH,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  PLAYER_SPRINT_SPEED,
  PLAYER_ACCELERATION,
  STAMINA_SPRINT_FLOOR,
  BALL_CONTROL_RADIUS,
  PASS_SPEED,
  SHOT_MIN_SPEED,
  SHOT_MAX_SPEED,
  SHOT_CHARGE_SECONDS,
  SHOT_LIFT,
  TACKLE_RADIUS,
} from './config.js';
import { clamp, distanceBetween, angleTo } from './math.js';
import { clampPlayerToPitch } from './physics.js';
import { allPlayers, teamOf, opponentsOf } from './world.js';

// Who the player controls: the home outfield player nearest the ball.
// The goalkeeper is never handed to the player; they hold their line.
export function pickControlledPlayer(match) {
  let best = null;
  let bestDist = Infinity;
  for (const player of match.home) {
    if (player.index === 0) continue;
    const d = distanceBetween(player.x, player.y, match.ball.x, match.ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  return best || match.home[4];
}

export function controlledPlayer(match) {
  return match.home[match.controlledIndex];
}

// Move the controlled player from the input axes. Sprinting costs stamina
// and is refused when the tank is nearly empty.
export function moveControlledPlayer(match, input, dt) {
  const player = controlledPlayer(match);
  const wantSprint = input.sprint && player.stamina > STAMINA_SPRINT_FLOOR;
  const speed = wantSprint ? PLAYER_SPRINT_SPEED : PLAYER_SPEED;
  const tired = player.stamina < 30 ? 0.85 : 1; // gassed players jog slower
  const targetVx = input.moveX * speed * tired;
  const targetVy = input.moveY * speed * tired;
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
  player.sprinting = wantSprint && (input.moveX !== 0 || input.moveY !== 0);
  return player;
}

// Find who has the ball: the nearest player inside the control radius.
// A loose ball can be picked up by either side. The player who just
// kicked it is ignored until the kick cooldown runs out, so a pass or a
// shot actually leaves their feet instead of bouncing straight back.
export function findBallOwner(match) {
  let best = null;
  let bestDist = BALL_CONTROL_RADIUS;
  for (const player of allPlayers(match)) {
    if (match.kickCooldown > 0 && player === match.lastTouch) continue;
    // A shot in flight can only be stopped by a goalkeeper.
    if (match.ball.shot && player.index !== 0) continue;
    const d = distanceBetween(player.x, player.y, match.ball.x, match.ball.y);
    if (d < bestDist && match.ball.z < 26) {
      bestDist = d;
      best = player;
    }
  }
  return best;
}

// Keep the ball glued a step ahead of its carrier, in the direction they face.
export function carryBall(match) {
  const owner = match.ballOwner;
  if (!owner) return;
  match.ball.x = owner.x + Math.cos(owner.facing) * (PLAYER_RADIUS + 8);
  match.ball.y = owner.y + Math.sin(owner.facing) * (PLAYER_RADIUS + 8);
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.z = 0;
  match.ball.vz = 0;
  match.ball.shot = false;
}

// Pass to the teammate nearest the aim point. Falls back to the most
// forward teammate when the aim is vague.
export function passBall(match, aimX, aimY) {
  const owner = match.ballOwner;
  if (!owner) return false;
  const mates = teamOf(match, owner.team).filter((p) => p !== owner);
  let best = null;
  let bestScore = Infinity;
  for (const mate of mates) {
    const toAim = distanceBetween(mate.x, mate.y, aimX, aimY);
    const forward = owner.team === 'home' ? mate.x - owner.x : owner.x - mate.x;
    const score = toAim - Math.max(0, forward) * 0.35;
    if (score < bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (!best) return false;
  const angle = angleTo(match.ball.x, match.ball.y, best.x, best.y);
  const lead = 26; // lead the receiver slightly so the pass arrives ahead
  const targetX = best.x + Math.cos(angle) * lead;
  const targetY = best.y + Math.sin(angle) * lead;
  const dist = distanceBetween(match.ball.x, match.ball.y, targetX, targetY);
  const speed = clamp(PASS_SPEED, 420, 640);
  match.ball.vx = Math.cos(angle) * speed;
  match.ball.vy = Math.sin(angle) * speed;
  match.ball.vz = 0;
  match.ballOwner = null;
  match.lastTouch = owner;
  match.kickCooldown = 0.35;
  return true;
}

// Shoot at the opposing goal. `charge` runs 0 to 1 with how long the
// button was held: harder shots fly faster and lift off the grass.
export function shootBall(match, charge) {
  const owner = match.ballOwner;
  if (!owner) return false;
  const goalX = owner.team === 'home' ? PITCH.x + PITCH.width + 40 : PITCH.x - 40;
  const goalY = PITCH.y + PITCH.height / 2;
  // Aim a little off-centre so shots test the keeper instead of always
  // finding the same corner.
  const spread = (owner.y - goalY) * 0.12;
  const aimY = clamp(goalY + spread, goalY - 52, goalY + 52);
  const angle = angleTo(match.ball.x, match.ball.y, goalX, aimY);
  const power = clamp(charge / SHOT_CHARGE_SECONDS, 0, 1);
  const speed = SHOT_MIN_SPEED + (SHOT_MAX_SPEED - SHOT_MIN_SPEED) * power;
  match.ball.vx = Math.cos(angle) * speed;
  match.ball.vy = Math.sin(angle) * speed;
  match.ball.vz = SHOT_LIFT * power;
  match.ballOwner = null;
  match.lastTouch = owner;
  match.kickCooldown = 0.35;
  match.ball.shot = true; // a shot flies past outfield players; only a keeper can stop it
  return true;
}

// A defender standing on the carrier can win the ball, but only once
// their tackle has cooled down, so tackles feel earned, not free.
export function tryTackles(match, dt) {
  const owner = match.ballOwner;
  if (!owner) return null;
  const foes = opponentsOf(match, owner.team);
  for (const foe of foes) {
    foe.tackleCooldown = Math.max(0, foe.tackleCooldown - dt);
    if (foe.tackleCooldown > 0) continue;
    const d = distanceBetween(foe.x, foe.y, match.ball.x, match.ball.y);
    if (d < TACKLE_RADIUS) {
      foe.tackleCooldown = 0.9;
      match.ballOwner = foe;
      match.lastTouch = foe;
      return foe;
    }
  }
  return null;
}
