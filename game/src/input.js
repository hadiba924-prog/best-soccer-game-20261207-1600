// Keyboard and mouse state, kept apart from the game logic so the same
// input shape can come from a real player or a test driver.

export function createInput() {
  return {
    keys: new Set(),
    moveX: 0,
    moveY: 0,
    sprint: false,
    // Edge-triggered actions, consumed once by the game loop.
    passPressed: false,
    shootPressed: false,
    shootHeld: false,
    shootReleased: false,
    pausePressed: false,
    restartPressed: false,
    confirmPressed: false,
    mutePressed: false,
    // Mouse position in canvas pixels, and a queued click target.
    mouseX: 0,
    mouseY: 0,
    clickPass: null, // { x, y } when the player clicked to pass there
    clickShoot: false, // true when the player right-clicked to shoot
  };
}

const MOVE_KEYS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
};

function recomputeAxes(input) {
  let x = 0;
  let y = 0;
  for (const [code, [dx, dy]] of Object.entries(MOVE_KEYS)) {
    if (input.keys.has(code)) {
      x += dx;
      y += dy;
    }
  }
  const length = Math.hypot(x, y);
  input.moveX = length > 0 ? x / length : 0;
  input.moveY = length > 0 ? y / length : 0;
  input.sprint = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
}

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    input.keys.add(event.code);
    if (event.code === 'KeyX') input.passPressed = true;
    if (event.code === 'Space') {
      input.shootPressed = true;
      input.shootHeld = true;
    }
    if (event.code === 'KeyP') input.pausePressed = true;
    if (event.code === 'KeyR') input.restartPressed = true;
    if (event.code === 'Enter') input.confirmPressed = true;
    if (event.code === 'KeyM') input.mutePressed = true;
    recomputeAxes(input);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
    if (event.code === 'Space') {
      input.shootHeld = false;
      input.shootReleased = true;
    }
    recomputeAxes(input);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.shootHeld = false;
    recomputeAxes(input);
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    if (event.button === 0) input.clickPass = { x, y };
    if (event.button === 2) input.clickShoot = true;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

// Clear the one-shot flags after the loop has read them.
export function consumeInput(input) {
  input.passPressed = false;
  input.shootPressed = false;
  input.shootReleased = false;
  input.pausePressed = false;
  input.restartPressed = false;
  input.confirmPressed = false;
  input.mutePressed = false;
  input.clickPass = null;
  input.clickShoot = false;
}
