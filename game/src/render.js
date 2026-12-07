// Everything the eye sees: the stands and crowd, the marked pitch, the
// goals, the players and the ball, and the scoreboard, clock and banners.
// Drawing reads the match state and never changes it.

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PITCH,
  GOAL_MOUTH_HALF,
  GOAL_DEPTH,
  PLAYER_RADIUS,
  TEAMS,
  MATCH_SECONDS,
} from './config.js';
import { clamp } from './math.js';
import { allPlayers } from './world.js';

function pitchCenterY() {
  return PITCH.y + PITCH.height / 2;
}

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

function drawStands(ctx, crowd, excitement, time) {
  ctx.fillStyle = '#1d3a24';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Stand tiers: darker bands framing the pitch.
  ctx.fillStyle = '#24492c';
  ctx.fillRect(0, 0, CANVAS_WIDTH, PITCH.y - 16);
  ctx.fillRect(0, PITCH.y + PITCH.height + 16, CANVAS_WIDTH, CANVAS_HEIGHT - PITCH.y - PITCH.height - 16);
  ctx.fillRect(0, PITCH.y - 16, PITCH.x - 16, PITCH.height + 32);
  ctx.fillRect(PITCH.x + PITCH.width + 16, PITCH.y - 16, CANVAS_WIDTH - PITCH.x - PITCH.width - 16, PITCH.height + 32);
  // The fans themselves: dots that bounce higher as excitement rises.
  for (const fan of crowd) {
    const bounce = Math.sin(time * 5 + fan.phase) * excitement * fan.energy * 5;
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - Math.max(0, bounce), 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPitch(ctx) {
  // Mown stripes across the grass.
  const stripes = 11;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3da33d' : '#359636';
    ctx.fillRect(PITCH.x + (i * PITCH.width) / stripes, PITCH.y, PITCH.width / stripes + 1, PITCH.height);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  // Halfway line and centre circle with the spot.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.width / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, pitchCenterY(), 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, pitchCenterY(), 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and penalty spots at both ends.
  for (const side of [0, 1]) {
    const left = side === 0;
    const boxW = 150;
    const boxH = 300;
    const sixW = 62;
    const sixH = 170;
    const bx = left ? PITCH.x : PITCH.x + PITCH.width - boxW;
    const sx = left ? PITCH.x : PITCH.x + PITCH.width - sixW;
    ctx.strokeRect(bx, pitchCenterY() - boxH / 2, boxW, boxH);
    ctx.strokeRect(sx, pitchCenterY() - sixH / 2, sixW, sixH);
    const spotX = left ? PITCH.x + 108 : PITCH.x + PITCH.width - 108;
    ctx.beginPath();
    ctx.arc(spotX, pitchCenterY(), 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(spotX, pitchCenterY(), 62, left ? -0.9 : Math.PI - 0.9, left ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [PITCH.y, PITCH.y + PITCH.height]) {
      ctx.beginPath();
      ctx.arc(left ? PITCH.x : PITCH.x + PITCH.width, cy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  const cy = pitchCenterY();
  for (const side of [0, 1]) {
    const left = side === 0;
    const lineX = left ? PITCH.x : PITCH.x + PITCH.width;
    const outerX = left ? lineX - GOAL_DEPTH : lineX + GOAL_DEPTH;
    // Net: pale mesh behind the mouth.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(Math.min(lineX, outerX), cy - GOAL_MOUTH_HALF, GOAL_DEPTH, GOAL_MOUTH_HALF * 2);
    ctx.strokeStyle = 'rgba(120,120,120,0.6)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      const ny = cy - GOAL_MOUTH_HALF + (i * GOAL_MOUTH_HALF * 2) / 5;
      ctx.beginPath();
      ctx.moveTo(Math.min(lineX, outerX), ny);
      ctx.lineTo(Math.max(lineX, outerX), ny);
      ctx.stroke();
    }
    // Posts and crossbar in bright white.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(lineX, cy - GOAL_MOUTH_HALF);
    ctx.lineTo(outerX, cy - GOAL_MOUTH_HALF);
    ctx.lineTo(outerX, cy + GOAL_MOUTH_HALF);
    ctx.lineTo(lineX, cy + GOAL_MOUTH_HALF);
    ctx.stroke();
  }
}

function drawPlayer(ctx, player, isControlled, time) {
  const team = TEAMS[player.team];
  // Selection ring and stamina arc under the controlled player.
  if (isControlled) {
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = player.stamina < 30 ? '#ff5a3c' : '#7dff8a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 12, -Math.PI / 2, -Math.PI / 2 + (player.stamina / 100) * Math.PI * 2);
    ctx.stroke();
  }
  // Shadow, then the body in the team shirt with a trim ring.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + 12, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER_RADIUS - 1, 0, Math.PI * 2);
  ctx.stroke();
  // Facing tick: a short nose showing which way the player runs.
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(player.x + Math.cos(player.facing) * (PLAYER_RADIUS + 3), player.y + Math.sin(player.facing) * (PLAYER_RADIUS + 3));
  ctx.stroke();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 0.5);
}

function drawBall(ctx, ball, trail) {
  // Motion trail so a fast ball still reads at speed.
  for (let i = 0; i < trail.length; i++) {
    const point = trail[i];
    const alpha = 0.12 + (i / trail.length) * 0.25;
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow stays on the grass while the ball itself lifts with z.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const lift = ball.z * 0.55;
  const scale = 1 + ball.z / 320;
  const bx = ball.x;
  const by = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by, 9 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(bx, by, 9 * scale, 0, Math.PI * 2);
  ctx.stroke();
  // Patches so the ball reads as a ball, not a plain dot.
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(bx, by, 3.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx - 5 * scale, by - 4 * scale, 1.8 * scale, 0, Math.PI * 2);
  ctx.arc(bx + 5 * scale, by + 3 * scale, 1.8 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, match) {
  const width = 460;
  const height = 58;
  const x = (CANVAS_WIDTH - width) / 2;
  const y = 26;
  ctx.fillStyle = 'rgba(10,18,32,0.92)';
  roundRect(ctx, x, y, width, height, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, width, height, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('HAR', x + 52, y + height / 2);
  ctx.fillText('EMB', x + width - 52, y + height / 2);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${match.score.home}  -  ${match.score.away}`, x + width / 2, y + height / 2 - 2);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(formatClock(match.clock), x + width / 2, y + height - 16);
  // Team colour chips.
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillRect(x + 8, y + height / 2 - 8, 14, 16);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.fillRect(x + width - 22, y + height / 2 - 8, 14, 16);
  // Match label above the bar, on its own dark pill so it reads over the crowd.
  ctx.fillStyle = 'rgba(10,18,32,0.85)';
  roundRect(ctx, CANVAS_WIDTH / 2 - 150, y - 22, 300, 20, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('SUNSET STRIKERS  •  HARBOR CUP FINAL', CANVAS_WIDTH / 2, y - 12);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBanner(ctx, title, subtitle) {
  const width = 620;
  const height = 120;
  const x = (CANVAS_WIDTH - width) / 2;
  const y = 250;
  ctx.fillStyle = 'rgba(10,18,32,0.88)';
  roundRect(ctx, x, y, width, height, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, width, height, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(title, CANVAS_WIDTH / 2, y + 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(subtitle, CANVAS_WIDTH / 2, y + 88);
}

function drawHints(ctx, muted) {
  // A dark strip keeps the controls readable over the bottom crowd.
  ctx.fillStyle = 'rgba(10,18,32,0.75)';
  ctx.fillRect(0, CANVAS_HEIGHT - 30, CANVAS_WIDTH, 30);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(
    'WASD / Arrows move  •  Shift sprint  •  X or Click pass  •  Hold Space / Right-click to shoot  •  P pause  •  M sound ' + (muted ? '(muted)' : '(on)'),
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT - 14,
  );
}

function drawChargeMeter(ctx, match) {
  if (match.shotCharge <= 0) return;
  const width = 220;
  const x = (CANVAS_WIDTH - width) / 2;
  const y = CANVAS_HEIGHT - 52;
  ctx.fillStyle = 'rgba(10,18,32,0.85)';
  roundRect(ctx, x, y, width, 18, 9);
  ctx.fill();
  ctx.fillStyle = match.shotCharge > 0.7 ? '#ff5a3c' : '#ffd23e';
  roundRect(ctx, x + 2, y + 2, (width - 4) * clamp(match.shotCharge, 0, 1), 14, 7);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHOT POWER', CANVAS_WIDTH / 2, y - 10);
}

// The whole frame, in order: stands, pitch, goals, players, ball, HUD.
export function renderGame(ctx, match, crowd, time, trail, muted) {
  drawStands(ctx, crowd, match.crowdExcitement, time);
  drawPitch(ctx);
  drawGoals(ctx);
  const players = allPlayers(match).slice().sort((a, b) => a.y - b.y);
  for (const player of players) {
    const isControlled = player.team === 'home' && player.index === match.controlledIndex;
    drawPlayer(ctx, player, isControlled && match.phase === 'playing', time);
  }
  drawBall(ctx, match.ball, trail);
  drawScoreboard(ctx, match);
  drawHints(ctx, muted);
  drawChargeMeter(ctx, match);

  if (match.phase === 'title') {
    ctx.fillStyle = 'rgba(8,14,28,0.55)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawBanner(ctx, 'SUNSET STRIKERS', 'Harbor Cup Final — Harbor Blues vs Ember Reds');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press Enter or click to kick off  •  3-minute match', CANVAS_WIDTH / 2, 420);
  } else if (match.phase === 'goal') {
    drawBanner(ctx, 'GOAL!', match.message.replace('GOAL! ', ''));
  } else if (match.phase === 'fulltime') {
    ctx.fillStyle = 'rgba(8,14,28,0.55)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    const title = match.winner === 'draw' ? 'FULL TIME — DRAW' : 'FULL TIME';
    drawBanner(ctx, title, `${match.message}   ${match.score.home} - ${match.score.away}`);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press R to play again', CANVAS_WIDTH / 2, 420);
  }
}
