// The screenshot scenes behind ?shot=build|collapse|flight|goal. Each one plays the real
// physics forward from a fresh preset for a fixed number of steps, so the frame is what
// the game really looks like and the same seed always gives the same frame.
import { FIELD, GOAL, STEP } from './config.js';

function runSteps(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let index = 0; index < steps; index += 1) world.step(STEP);
}

/**
 * Set `world` to the named scene and return the label the shot is showing.
 * build: the playground preset settling, tower up and balls in the air.
 * collapse: heavy balls dropped on the tower, beams snapping mid-fall.
 * flight: a cannonball fired across the bridge, a wheel rolling below it.
 * goal: a ball dropping into the pink basket, confetti in the air.
 */
export function stageShot(name, world) {
  const scene = stageShotInner(name, world);
  // Screenshots show the scene, not the preset banner.
  world.state.message = '';
  return scene;
}

function stageShotInner(name, world) {
  if (name === 'collapse') {
    world.loadPreset('tower');
    world.addBall(330, 60, 24, '#e5534b');
    world.addBall(280, 30, 22, '#9b7ede');
    runSteps(world, 0.7);
    world.bomb(342, 560);
    runSteps(world, 0.28);
    return { label: 'collapse' };
  }
  if (name === 'flight') {
    world.loadPreset('bridge');
    world.addBall(640, 80, 16, '#e5534b');
    world.addBall(780, 40, 15, '#4fc3f7');
    world.fireCannon(900, 240);
    runSteps(world, 0.6);
    return { label: 'flight' };
  }
  if (name === 'goal') {
    world.loadPreset('playground');
    const ball = world.addBall(GOAL.x + GOAL.width / 2, GOAL.y - 70, 16, '#e5534b');
    ball.py = ball.y - 5;
    runSteps(world, 0.75);
    return { label: 'goal' };
  }
  world.loadPreset('playground');
  runSteps(world, 0.9);
  return { label: 'build' };
}

export { FIELD };
