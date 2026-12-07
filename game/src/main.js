// Sunset Strikers — Harbor Cup. Bootstraps the canvas, runs the game
// loop and owns the phase machine: title, playing, goal, full time.

import { CANVAS_WIDTH, CANVAS_HEIGHT, PITCH, GOAL_CELEBRATION_SECONDS, MATCH_SECONDS, SHOT_CHARGE_SECONDS } from './config.js';
import { createMatch, resetForKickoff, tickClock, awardGoal, updateStamina, goalMouth, teamOf } from './world.js';
import { stepBall, ballCrossedGoalLine, BALL_RADIUS } from './physics.js';
import {
  pickControlledPlayer,
  controlledPlayer,
  moveControlledPlayer,
  findBallOwner,
  carryBall,
  passBall,
  shootBall,
  tryTackles,
} from './players.js';
import { updateAi } from './ai.js';
import { createInput, attachInput, consumeInput } from './input.js';
import { createCrowd, updateCrowd } from './crowd.js';
import { createSoundBank, unlockAudio, toggleMute, playKick, playWhistle, playCheer } from './audio.js';
import { renderGame } from './render.js';
import { sceneFromUrl, applyScene } from './scenes.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
const ctx = canvas.getContext('2d');

const match = createMatch();
const input = createInput();
attachInput(input, canvas);
const crowd = createCrowd();
const sounds = createSoundBank();
const trail = []; // recent ball positions, for the motion trail

let lastTime = performance.now();
let paused = false;
let sceneMode = false;

function startMatch() {
  resetForKickoff(match, 'home');
  match.score = { home: 0, away: 0 };
  match.clock = MATCH_SECONDS;
  match.phase = 'playing';
  match.winner = null;
  match.message = '';
  paused = false;
  playWhistle(sounds, 1);
}

function onGoal(teamKey) {
  const scorer = match.lastTouch && match.lastTouch.team === teamKey ? match.lastTouch : teamOf(match, teamKey)[4];
  awardGoal(match, teamKey, scorer);
  playCheer(sounds);
  playWhistle(sounds, 1);
}

function handleShooting(dt) {
  const owner = match.ballOwner;
  if (!owner || owner.team !== 'home' || owner.index !== match.controlledIndex) {
    match.shotCharge = 0;
    return;
  }
  if (input.shootHeld) {
    match.shotCharge = Math.min(SHOT_CHARGE_SECONDS, match.shotCharge + dt);
  }
  if (input.shootReleased && match.shotCharge > 0.05) {
    if (shootBall(match, match.shotCharge)) playKick(sounds, true);
    match.shotCharge = 0;
  } else if (input.shootReleased) {
    match.shotCharge = 0;
  }
  if (input.clickShoot) {
    if (shootBall(match, SHOT_CHARGE_SECONDS * 0.7)) playKick(sounds, true);
  }
}

function handlePassing() {
  const owner = match.ballOwner;
  if (!owner || owner.team !== 'home' || owner.index !== match.controlledIndex) return;
  if (input.passPressed) {
    // Keyboard pass: aim at the most forward teammate.
    const goalX = PITCH.x + PITCH.width;
    if (passBall(match, goalX, PITCH.y + PITCH.height / 2)) playKick(sounds, false);
  } else if (input.clickPass) {
    if (passBall(match, input.clickPass.x, input.clickPass.y)) playKick(sounds, false);
  }
}

function update(dt) {
  if (match.phase === 'goal') {
    match.phaseTimer += dt;
    if (match.phaseTimer >= GOAL_CELEBRATION_SECONDS) {
      const conceding = match.goalScorer.team === 'home' ? 'away' : 'home';
      resetForKickoff(match, conceding);
      match.phase = 'playing';
    }
  }

  if (match.phase !== 'playing' || paused) return;

  // Clock first: a match that runs out ends right here.
  if (tickClock(match, dt)) {
    playWhistle(sounds, 3);
    return;
  }

  const player = moveControlledPlayer(match, input, dt);
  updateStamina(player, player.sprinting, dt, 30, 16);
  match.kickCooldown = Math.max(0, match.kickCooldown - dt);

  handleShooting(dt);
  handlePassing();

  // Possession: whoever is closest to a loose ball takes it.
  if (!match.ballOwner) {
    const owner = findBallOwner(match);
    if (owner) {
      match.ballOwner = owner;
      match.lastTouch = owner;
    }
  }
  tryTackles(match, dt);
  updateAi(match, dt);

  if (match.ballOwner) {
    carryBall(match);
  } else {
    // Step the ball in pitch space, then shift it back to canvas space.
    const relative = { ...match.ball, x: match.ball.x - PITCH.x, y: match.ball.y - PITCH.y };
    const stepped = stepBall(relative, dt, { width: PITCH.width, height: PITCH.height }, goalMouth());
    match.ball = { ...stepped, x: stepped.x + PITCH.x, y: stepped.y + PITCH.y };
    // A spent shot becomes an ordinary loose ball anyone can collect.
    if (Math.hypot(match.ball.vx, match.ball.vy) < 300) match.ball.shot = false;
  }

  // Goal check: the ball fully past an end line inside the mouth.
  const crossed = ballCrossedGoalLine(match.ball.x - PITCH.x, match.ball.y - PITCH.y, PITCH.width, goalMouth());
  if (crossed === 'left') onGoal('away');
  else if (crossed === 'right') onGoal('home');

  // Control switches to the home player nearest the ball, so the human
  // is always the one who can act next.
  const next = pickControlledPlayer(match);
  match.controlledIndex = next.index;

  updateCrowd(match, dt);
}

// The ball trail records canvas-space positions after each update.
function recordTrail() {
  trail.push({ x: match.ball.x, y: match.ball.y });
  if (trail.length > 7) trail.shift();
  const speed = Math.hypot(match.ball.vx, match.ball.vy);
  if (speed < 200) trail.length = 0;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (input.mutePressed) toggleMute(sounds);
  if (input.pausePressed && match.phase === 'playing') paused = !paused;
  if (input.restartPressed && (match.phase === 'fulltime' || match.phase === 'playing')) startMatch();
  if (input.confirmPressed) {
    unlockAudio(sounds);
    if (match.phase === 'title') startMatch();
    else if (match.phase === 'fulltime') startMatch();
  }
  if (input.clickPass && match.phase === 'title') {
    unlockAudio(sounds);
    startMatch();
  }

  if (!sceneMode) update(dt);
  recordTrail();
  renderGame(ctx, match, crowd, now / 1000, trail, sounds.muted);
  consumeInput(input);
  requestAnimationFrame(frame);
}

// Scene mode freezes the simulation so a screenshot shows one exact
// moment; the crowd still sways because render time keeps moving.
const scene = sceneFromUrl();
if (scene) {
  sceneMode = applyScene(match, scene);
  if (sceneMode && match.phase === 'goal') {
    // Hold the celebration banner up for the shot.
    match.phaseTimer = 0;
  }
}

// A small handle for play-testing: lets an automated driver read the
// live match state and start a match without a keyboard.
window.__sunsetStrikers = { match, input, startMatch };

requestAnimationFrame(frame);
