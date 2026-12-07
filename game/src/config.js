// Every tunable number for Sunset Strikers lives here, so balancing the
// game never means hunting through the logic files.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

// The pitch in canvas pixels. The stands sit in the margin around it.
export const PITCH = {
  x: 90,
  y: 108,
  width: 1100,
  height: 504,
};

export const GOAL_MOUTH_HALF = 62; // half the height of the goal opening
export const GOAL_DEPTH = 26; // how far the net sticks out past the line

export const MATCH_SECONDS = 180; // a full match lasts three minutes
export const GOAL_CELEBRATION_SECONDS = 2.6;

export const PLAYER_RADIUS = 16;
export const PLAYER_SPEED = 235; // pixels per second at a jog
export const PLAYER_SPRINT_SPEED = 335;
export const PLAYER_ACCELERATION = 14; // how fast velocity chases its target

export const STAMINA_MAX = 100;
export const STAMINA_SPRINT_DRAIN = 30; // per second while sprinting
export const STAMINA_REGEN = 16; // per second while not sprinting
export const STAMINA_SPRINT_FLOOR = 12; // below this, sprint is refused

export const BALL_CONTROL_RADIUS = 30; // how close a player must be to own it
export const PASS_SPEED = 560;
export const SHOT_MIN_SPEED = 640;
export const SHOT_MAX_SPEED = 980;
export const SHOT_CHARGE_SECONDS = 0.9; // hold shoot to charge a harder shot
export const SHOT_LIFT = 420; // upward speed a full-power shot gets
export const TACKLE_RADIUS = 26;
export const TACKLE_COOLDOWN = 0.9; // seconds between steal attempts

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Harbor Blues',
    short: 'HAR',
    shirt: '#2f7fe0',
    shorts: '#123a6e',
    trim: '#ffffff',
    attacksRight: true,
  },
  away: {
    key: 'away',
    name: 'Ember Reds',
    short: 'EMB',
    shirt: '#e04a2f',
    shorts: '#6e1a12',
    trim: '#ffd23e',
    attacksRight: false,
  },
};

// Fictional squad names, invented for this game.
export const SQUAD_NAMES = {
  home: ['Kip', 'Mara', 'Juno', 'Theo', 'Bram'],
  away: ['Rex', 'Lena', 'Otto', 'Sana', 'Vik'],
};

// Formation anchors as fractions of the pitch, from each team's own
// goalkeeper outward. Index 0 is the keeper, 4 is the striker.
export const FORMATION = [
  { x: 0.05, y: 0.5 },
  { x: 0.28, y: 0.26 },
  { x: 0.28, y: 0.74 },
  { x: 0.55, y: 0.5 },
  { x: 0.8, y: 0.5 },
];
