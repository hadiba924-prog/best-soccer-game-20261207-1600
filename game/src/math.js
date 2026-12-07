// Small vector helpers shared by the physics, AI and rendering code.
// Every function here is pure: same inputs, same outputs, no game state.

export function clamp(value, low, high) {
  if (value < low) return low;
  if (value > high) return high;
  return value;
}

export function distanceBetween(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

export function angleTo(fromX, fromY, toX, toY) {
  return Math.atan2(toY - fromY, toX - fromX);
}

// Step from (x, y) toward (targetX, targetY) by at most `step` pixels,
// stopping exactly on the target instead of overshooting past it.
export function moveToward(x, y, targetX, targetY, step) {
  const dist = distanceBetween(x, y, targetX, targetY);
  if (dist <= step || dist === 0) return { x: targetX, y: targetY };
  const ratio = step / dist;
  return { x: x + (targetX - x) * ratio, y: y + (targetY - y) * ratio };
}

// Blend `current` toward `target` by `amount` (0 keeps current, 1 jumps).
export function approach(current, target, amount) {
  return current + (target - current) * amount;
}
