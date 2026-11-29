// Boot and the one loop: the world advances in fixed 1/60 s steps, the renderer paints
// what is there, and the toolbar wires every tool, preset and toggle to the world.
// ?seed=N fixes the random pattern. ?shot=build|collapse|flight|goal (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, FIELD, GOAL, GRAVITY, PRESETS, STEP, TOOLS } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_GOAL } from './world.js';
import { ACTION_CLEAR, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

let audio = null;
function blip(kind) {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const now = audio.currentTime;
    const notes = {
      build: [220, 0.06, 'square'],
      drop: [330, 0.08, 'sine'],
      fire: [180, 0.12, 'sawtooth'],
      boom: [70, 0.35, 'sawtooth'],
      erase: [440, 0.05, 'square'],
      goal: [523, 0.1, 'sine'],
    };
    const note = notes[kind] || notes.drop;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = note[2];
    osc.frequency.setValueAtTime(note[0], now);
    if (kind === 'boom') osc.frequency.exponentialRampToValueAtTime(40, now + note[1]);
    if (kind === 'goal') osc.frequency.setValueAtTime(784, now + 0.09);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + note[1]);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + note[1] + 0.02);
  } catch {
    // Sound is decoration: silence never stops the game.
  }
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

// ---- toolbar ---------------------------------------------------------------

const toolButtons = {};
const toolsRow = document.getElementById('tools');
for (const tool of TOOLS) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tool';
  button.textContent = `${tool.label} ${tool.key}`;
  button.title = tool.hint;
  button.addEventListener('click', () => input.setTool(tool.id));
  toolsRow.appendChild(button);
  toolButtons[tool.id] = button;
}

const presetRow = document.getElementById('presets');
for (const preset of PRESETS) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'preset';
  button.textContent = preset.label;
  button.addEventListener('click', () => {
    world.loadPreset(preset.id);
    blip('build');
    announce(`Preset ${preset.label} loaded.`);
  });
  presetRow.appendChild(button);
}

const scoreEl = document.getElementById('score');
const goalsEl = document.getElementById('goals');
const partsEl = document.getElementById('parts');
const hintEl = document.getElementById('hint');
const pauseButton = document.getElementById('pause');
const gravityButton = document.getElementById('gravity');
const windButton = document.getElementById('wind');
const slowButton = document.getElementById('slow');
const clearButton = document.getElementById('clear');

let windState = 0;
const ui = {
  setTool(next) {
    for (const [id, button] of Object.entries(toolButtons)) {
      button.classList.toggle('active', id === next);
    }
    const tool = TOOLS.find((entry) => entry.id === next);
    hintEl.textContent = tool ? tool.hint : '';
  },
  blip,
  toggleGravity() {
    world.state.gravityFlip = !world.state.gravityFlip;
    world.physics.gravity = world.state.gravityFlip ? -GRAVITY : GRAVITY;
    gravityButton.textContent = world.state.gravityFlip ? 'Gravity: Up' : 'Gravity: Down';
    gravityButton.classList.toggle('active', world.state.gravityFlip);
    announce(world.state.gravityFlip ? 'Gravity flipped up.' : 'Gravity back down.');
  },
  toggleWind() {
    windState = windState === 0 ? 260 : windState === 260 ? -260 : 0;
    world.physics.wind = windState;
    windButton.textContent = windState === 0 ? 'Wind: Off' : windState > 0 ? 'Wind: →' : 'Wind: ←';
    windButton.classList.toggle('active', windState !== 0);
  },
  toggleSlowmo() {
    world.state.slowmo = !world.state.slowmo;
    slowButton.textContent = world.state.slowmo ? 'Slow-mo: On' : 'Slow-mo: Off';
    slowButton.classList.toggle('active', world.state.slowmo);
  },
};

const input = createInput(canvas, world, ui);
ui.setTool('beam');

pauseButton.addEventListener('click', () => togglePause());
gravityButton.addEventListener('click', () => ui.toggleGravity());
windButton.addEventListener('click', () => ui.toggleWind());
slowButton.addEventListener('click', () => ui.toggleSlowmo());
clearButton.addEventListener('click', () => {
  world.reset();
  world.loadPreset('playground');
  announce('Playground rebuilt.');
});

function togglePause() {
  world.state.paused = !world.state.paused;
  pauseButton.textContent = world.state.paused ? '▶ Play' : '⏸ Pause';
  pauseButton.classList.toggle('active', world.state.paused);
  announce(world.state.paused ? 'Paused.' : 'Playing.');
}

function announce(message) {
  status.textContent = message;
}

function updateHud() {
  scoreEl.textContent = `Score ${world.state.score}`;
  goalsEl.textContent = `Goals ${world.state.goals}`;
  const parts = world.physics.livePoints().length + world.physics.liveSticks().length;
  partsEl.textContent = `Parts ${parts}`;
}

// ---- run modes ---------------------------------------------------------------

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, input);
    updateHud();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  announce(`Crash Yard screenshot: ${scene.label}.`);
  requestAnimationFrame(paint);
}

function runGame() {
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    if (actions & ACTION_PAUSE) togglePause();
    if (actions & ACTION_CLEAR) {
      world.reset();
      world.loadPreset('playground');
    }
    if (!world.state.paused) {
      while (accumulator >= STEP) {
        const events = world.step(STEP);
        if (events & EVENT_GOAL) {
          blip('goal');
          if (world.state.score > best) {
            best = world.state.score;
            saveBest(best);
          }
          announce(`Goal! Score ${world.state.score}.`);
        }
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, input);
    updateHud();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !world.state.paused) togglePause();
  });

  announce('Crash Yard. Build with the Beam tool, drop balls in the pink goal, or load a preset.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

export { FIELD, GOAL };
