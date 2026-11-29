// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 648 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Verlet constraint passes per step; two substeps keep fast balls from tunnelling. */
export const SUBSTEPS = 2;
export const ITERATIONS = 3;

export const GRAVITY = 1500;
export const MAX_POINTS = 900;
export const MAX_STICKS = 1400;

export const TOOLS = [
  { id: 'beam', key: '1', label: 'Beam', hint: 'Drag to build a wooden beam' },
  { id: 'ball', key: '2', label: 'Ball', hint: 'Click to drop a ball, drag for a bigger one' },
  { id: 'box', key: '3', label: 'Crate', hint: 'Click to drop a crate' },
  { id: 'wheel', key: '4', label: 'Wheel', hint: 'Click to drop a rolling wheel' },
  { id: 'rope', key: '5', label: 'Rope', hint: 'Drag to hang a rope between two points' },
  { id: 'bomb', key: '6', label: 'Bomb', hint: 'Click to blow things apart' },
  { id: 'cannon', key: '7', label: 'Cannon', hint: 'Click anywhere to fire at it' },
  { id: 'grab', key: '8', label: 'Grab', hint: 'Drag parts around with your mouse' },
  { id: 'erase', key: '9', label: 'Erase', hint: 'Click or drag to delete parts' },
];

export const PRESETS = [
  { id: 'playground', label: 'Playground' },
  { id: 'tower', label: 'Tower' },
  { id: 'bridge', label: 'Bridge' },
  { id: 'domino', label: 'Domino Run' },
  { id: 'catapult', label: 'Catapult' },
  { id: 'swing', label: 'Rope Swing' },
];

export const GOAL = { x: 1108, y: FIELD.groundY - 132, width: 128, height: 132, points: 10 };

export const PALETTE = {
  skyTop: '#7ec8f7',
  skyMid: '#bfe6fb',
  skyBottom: '#ffe9b8',
  sun: '#ffd94d',
  hillFar: '#8fc97e',
  hillNear: '#6db35e',
  ground: '#7a5230',
  groundTop: '#9c6b3f',
  grass: '#58b368',
  beam: '#c98a4b',
  beamDark: '#a96f38',
  beamEnd: '#8a5a2b',
  rope: '#e8dcc0',
  ball: '#e5534b',
  ball2: '#4fc3f7',
  ball3: '#f2c94c',
  ball4: '#9b7ede',
  crate: '#d9a441',
  crateDark: '#b9832f',
  wheel: '#3d4451',
  wheelHub: '#f2c94c',
  bomb: '#22252b',
  goal: '#ff5d8f',
  goalNet: '#ffffff',
  panel: '#1d2733',
  panelEdge: '#31404f',
  text: '#f4f7fa',
  muted: '#9fb0c0',
  accent: '#ffd94d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'crash-yard.best';
