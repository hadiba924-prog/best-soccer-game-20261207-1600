// The crowd in the stands: hundreds of little supporters whose mood
// follows the match, and who leap to their feet when a goal goes in.

import { CANVAS_WIDTH, CANVAS_HEIGHT, PITCH } from './config.js';

// A deterministic crowd: the same seed always builds the same faces, so
// screenshots of the same scene match run to run.
export function createCrowd(seed = 20261207) {
  let state = seed;
  const next = () => {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    return state / 0x7fffffff;
  };
  const fans = [];
  const palette = ['#ffd23e', '#ffffff', '#7ec8ff', '#ff9d7e', '#b8ff9d', '#e8b4ff', '#2f7fe0', '#e04a2f'];
  // Top and bottom stands, plus the two ends, all outside the pitch.
  const zones = [
    { x0: 30, y0: 8, x1: CANVAS_WIDTH - 30, y1: PITCH.y - 22 },
    { x0: 30, y0: PITCH.y + PITCH.height + 22, x1: CANVAS_WIDTH - 30, y1: CANVAS_HEIGHT - 8 },
    { x0: 6, y0: PITCH.y + 40, x1: PITCH.x - 24, y1: PITCH.y + PITCH.height - 40 },
    { x0: PITCH.x + PITCH.width + 24, y0: PITCH.y + 40, x1: CANVAS_WIDTH - 6, y1: PITCH.y + PITCH.height - 40 },
  ];
  for (const zone of zones) {
    const cols = Math.floor((zone.x1 - zone.x0) / 13);
    const rows = Math.floor((zone.y1 - zone.y0) / 13);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (next() < 0.18) continue; // a few empty seats keep it human
        fans.push({
          x: zone.x0 + c * 13 + next() * 6,
          y: zone.y0 + r * 13 + next() * 6,
          color: palette[Math.floor(next() * palette.length)],
          phase: next() * Math.PI * 2,
          energy: 0.4 + next() * 0.6,
        });
      }
    }
  }
  return fans;
}

// Excitement drifts back toward calm after a goal, and rises a little
// whenever the ball gets near either goal.
export function updateCrowd(match, dt) {
  const ball = match.ball;
  const nearGoal =
    ball.x < PITCH.x + 190 || ball.x > PITCH.x + PITCH.width - 190;
  const target = match.phase === 'goal' ? 1 : nearGoal ? 0.55 : 0.22;
  match.crowdExcitement += (target - match.crowdExcitement) * Math.min(1, dt * 1.4);
}
