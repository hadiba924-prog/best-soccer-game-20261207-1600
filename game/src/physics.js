// Ball movement: friction, wall bounces, goal-mouth openings and the
// little hop a shot gets, so the ball reads as rising off the grass.
// Pure functions over plain ball objects, so tests can drive them directly.

import { clamp } from './math.js';

export const BALL_RADIUS = 9;
export const BALL_FRICTION = 0.985; // speed kept each 60fps tick on the ground
export const BALL_AIR_FRICTION = 0.995; // speed kept each tick while airborne
export const BALL_STOP_SPEED = 8; // below this the ball is treated as still
export const BALL_GRAVITY = 1400; // pixels per second squared, pulls z back down
export const WALL_BOUNCE = 0.62; // speed kept after hitting a wall

// Advance the ball one tick. `bounds` is { width, height } of the pitch in
// pixels; `goalMouth` is { top, bottom } in pitch y, the open gap in each
// end wall where a goal can happen instead of a bounce.
export function stepBall(ball, dt, bounds, goalMouth) {
  const next = { ...ball };
  const airborne = next.z > 0 || next.vz > 0;
  const drag = airborne ? BALL_AIR_FRICTION : BALL_FRICTION;
  const keep = Math.pow(drag, dt * 60);
  next.vx *= keep;
  next.vy *= keep;
  if (Math.abs(next.vx) < BALL_STOP_SPEED) next.vx = 0;
  if (Math.abs(next.vy) < BALL_STOP_SPEED) next.vy = 0;

  next.x += next.vx * dt;
  next.y += next.vy * dt;

  // Height: a shot's vz lifts the ball, gravity brings it back down.
  if (airborne || next.vz !== 0) {
    next.vz -= BALL_GRAVITY * dt;
    next.z += next.vz * dt;
    if (next.z <= 0) {
      next.z = 0;
      next.vz = 0;
    }
  }

  const r = BALL_RADIUS;
  const mouth = goalMouth || { top: -1, bottom: -1 };
  const inMouth = next.y > mouth.top + r && next.y < mouth.bottom - r;

  // Left and right walls: bounce, unless the ball is inside the goal mouth
  // and travelling out through it (a goal is checked by the caller).
  if (next.x < r && !(inMouth && next.vx < 0)) {
    next.x = r;
    next.vx = Math.abs(next.vx) * WALL_BOUNCE;
  } else if (next.x > bounds.width - r && !(inMouth && next.vx > 0)) {
    next.x = bounds.width - r;
    next.vx = -Math.abs(next.vx) * WALL_BOUNCE;
  }
  // Top and bottom walls always bounce.
  if (next.y < r) {
    next.y = r;
    next.vy = Math.abs(next.vy) * WALL_BOUNCE;
  } else if (next.y > bounds.height - r) {
    next.y = bounds.height - r;
    next.vy = -Math.abs(next.vy) * WALL_BOUNCE;
  }
  return next;
}

// Which end line the ball has fully crossed, if any. Returns 'left',
// 'right', or null. Only counts when the ball's centre is inside the
// goal mouth; a ball crossing outside the mouth has already bounced.
export function ballCrossedGoalLine(x, y, pitchWidth, goalMouth) {
  if (x < 0 && y > goalMouth.top && y < goalMouth.bottom) return 'left';
  if (x > pitchWidth && y > goalMouth.top && y < goalMouth.bottom) return 'right';
  return null;
}

// Keep a player inside the pitch plus a small margin for the stands gap.
export function clampPlayerToPitch(player, pitch) {
  return {
    x: clamp(player.x, pitch.x - 14, pitch.x + pitch.width + 14),
    y: clamp(player.y, pitch.y - 14, pitch.y + pitch.height + 14),
  };
}
