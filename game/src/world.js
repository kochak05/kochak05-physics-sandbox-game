// The sandbox world: what the physics points mean (beams, crates, wheels, ropes, balls),
// the one-click preset scenes, the goal basket and its score, and the dust and confetti
// particles that make a collapse and a goal feel like something happened.
import { FIELD, GOAL, GRAVITY, PALETTE } from './config.js';
import { createPhysics, STICK_BEAM, STICK_BRACE, STICK_ROPE } from './physics.js';
import { pick } from './random.js';

export const EVENT_GOAL = 1;
export const EVENT_BREAK = 2;
export const EVENT_BOOM = 4;

const BALL_COLORS = [PALETTE.ball, PALETTE.ball2, PALETTE.ball3, PALETTE.ball4];
const BEAM_BREAK = 1.45;

export function createWorld(random) {
  const physics = createPhysics();
  const state = {
    score: 0, goals: 0, breaks: 0, booms: 0, elapsed: 0,
    paused: false, slowmo: false, gravityFlip: false,
    particles: [], flashes: [], message: '', messageUntil: 0, shapes: [],
  };
  let scoredBalls = new Set();

  function burst(x, y, count, colors, speed, life, size, gravity) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const power = (0.3 + random() * 0.7) * speed;
      state.particles.push({
        x, y, vx: Math.cos(angle) * power, vy: Math.sin(angle) * power - speed * 0.3,
        life: life * (0.6 + random() * 0.6), maxLife: life,
        size: size * (0.6 + random() * 0.8), color: pick(random, colors), gravity,
      });
    }
  }

  function addBall(x, y, radius, color) {
    const point = physics.addPoint(x, y, radius, false, color || pick(random, BALL_COLORS), 'ball');
    return point;
  }

  function addCrate(x, y, size) {
    const half = size / 2;
    const r = size * 0.24;
    const a = physics.addPoint(x - half, y - half, r, false, PALETTE.crate, 'crate');
    const b = physics.addPoint(x + half, y - half, r, false, PALETTE.crate, 'crate');
    const c = physics.addPoint(x + half, y + half, r, false, PALETTE.crate, 'crate');
    const d = physics.addPoint(x - half, y + half, r, false, PALETTE.crate, 'crate');
    if (!a) return null;
    physics.addStick(a, b, STICK_BEAM, BEAM_BREAK);
    physics.addStick(b, c, STICK_BEAM, BEAM_BREAK);
    physics.addStick(c, d, STICK_BEAM, BEAM_BREAK);
    physics.addStick(d, a, STICK_BEAM, BEAM_BREAK);
    physics.addStick(a, c, STICK_BRACE, BEAM_BREAK);
    physics.addStick(b, d, STICK_BRACE, BEAM_BREAK);
    state.shapes.push({ kind: 'crate', points: [a, b, c, d] });
    return [a, b, c, d];
  }

  function addWheel(x, y, radius) {
    const center = physics.addPoint(x, y, 6, false, PALETTE.wheelHub, 'wheel');
    if (!center) return null;
    const rim = [];
    const count = 8;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      const point = physics.addPoint(
        x + Math.cos(angle) * radius, y + Math.sin(angle) * radius,
        7, false, PALETTE.wheel, 'wheel',
      );
      rim.push(point);
      physics.addStick(center, point, STICK_BEAM, 0);
    }
    for (let i = 0; i < count; i += 1) {
      physics.addStick(rim[i], rim[(i + 1) % count], STICK_BEAM, 0);
    }
    return center;
  }

  function addBeam(x1, y1, x2, y2) {
    const start = physics.nearestPoint(x1, y1, 26) || physics.addPoint(x1, y1, 6, false, PALETTE.beam, 'beam');
    const end = physics.nearestPoint(x2, y2, 26) || physics.addPoint(x2, y2, 6, false, PALETTE.beam, 'beam');
    if (!start || !end || start === end) return null;
    const stick = physics.addStick(start, end, STICK_BEAM, BEAM_BREAK);
    return stick;
  }

  function addRope(x1, y1, x2, y2) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const links = Math.max(2, Math.round(dist / 20));
    let prev = physics.nearestPoint(x1, y1, 26);
    let pinnedStart = false;
    if (!prev) {
      prev = physics.addPoint(x1, y1, 4, true, PALETTE.rope, 'rope');
      pinnedStart = true;
    }
    for (let i = 1; i <= links; i += 1) {
      const t = i / links;
      const point = physics.addPoint(
        x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 4, false, PALETTE.rope, 'rope',
      );
      if (!point) break;
      physics.addStick(prev, point, STICK_ROPE, 0);
      prev = point;
    }
    return { pinnedStart, end: prev };
  }

  function addPinned(x, y) {
    return physics.addPoint(x, y, 5, true, PALETTE.beamDark, 'pin');
  }

  function fireCannon(targetX, targetY) {
    const originX = 70;
    const originY = FIELD.groundY - 46;
    const ball = addBall(originX, originY - 30, 16, PALETTE.ball);
    if (!ball) return null;
    const dx = targetX - originX;
    const dy = targetY - originY;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = 620;
    ball.px = ball.x - (dx / dist) * speed * (1 / 60);
    ball.py = ball.y - (dy / dist) * speed * (1 / 60);
    burst(originX, originY - 20, 10, ['#ffd94d', '#ffffff', '#ff9d4d'], 160, 0.5, 4, 300);
    return ball;
  }

  function bomb(x, y) {
    const broken = physics.explode(x, y, 18, 170);
    state.booms += 1;
    state.breaks += broken;
    burst(x, y, 34, ['#ff9d4d', '#ffd94d', '#e5534b', '#5a5f6a'], 420, 0.8, 6, 500);
    state.flashes.push({ x, y, radius: 170, life: 0.35, maxLife: 0.35 });
    return broken;
  }

  function clear() {
    physics.clear();
    state.particles.length = 0;
    state.flashes.length = 0;
    state.shapes.length = 0;
    scoredBalls = new Set();
  }

  function reset() {
    clear();
    state.score = 0;
    state.goals = 0;
    state.breaks = 0;
    state.booms = 0;
    state.elapsed = 0;
    state.message = '';
  }

  // ---- preset scenes -------------------------------------------------------

  function buildTower() {
    // A little truss tower: two posts, a top beam and a diagonal brace, a crate riding
    // on the beam and a ball on the crate. The braced rectangle stands on its own,
    // where stacked crates only lean on each other's corners and slump.
    const bl = physics.addPoint(300, FIELD.groundY, 6, false, PALETTE.beam, 'beam');
    const tl = physics.addPoint(300, FIELD.groundY - 130, 6, false, PALETTE.beam, 'beam');
    const tr = physics.addPoint(384, FIELD.groundY - 130, 6, false, PALETTE.beam, 'beam');
    const br = physics.addPoint(384, FIELD.groundY, 6, false, PALETTE.beam, 'beam');
    physics.addStick(bl, tl, STICK_BEAM, BEAM_BREAK);
    physics.addStick(tl, tr, STICK_BEAM, BEAM_BREAK);
    physics.addStick(tr, br, STICK_BEAM, BEAM_BREAK);
    physics.addStick(br, bl, STICK_BEAM, BEAM_BREAK);
    physics.addStick(bl, tr, STICK_BRACE, BEAM_BREAK);
    addCrate(342, FIELD.groundY - 154, 44);
    addBall(342, FIELD.groundY - 212, 14, PALETTE.ball3);
    addBall(250, 120, 18, PALETTE.ball);
    addBall(430, 80, 16, PALETTE.ball2);
  }

  function buildBridge() {
    const left = addPinned(520, 300);
    const right = addPinned(980, 300);
    let prev = left;
    const span = 7;
    for (let i = 1; i < span; i += 1) {
      const x = 520 + ((980 - 520) * i) / span;
      const y = 300 + Math.sin((i / span) * Math.PI) * 26;
      const point = physics.addPoint(x, y, 6, false, PALETTE.beam, 'beam');
      physics.addStick(prev, point, STICK_BEAM, BEAM_BREAK);
      prev = point;
    }
    physics.addStick(prev, right, STICK_BEAM, BEAM_BREAK);
    // Deck planks hanging under the cable, and a load to test it.
    for (let i = 1; i < span; i += 1) {
      const x = 520 + ((980 - 520) * i) / span;
      addCrate(x, 360, 34);
    }
    addBall(750, 180, 17, PALETTE.ball);
    addWheel(180, 480, 26);
  }

  function buildDomino() {
    for (let i = 0; i < 12; i += 1) {
      const x = 180 + i * 62;
      const top = physics.addPoint(x, FIELD.groundY - 64, 5, false, PALETTE.crate, 'domino');
      const bottom = physics.addPoint(x, FIELD.groundY - 8, 5, false, PALETTE.crate, 'domino');
      physics.addStick(top, bottom, STICK_BEAM, 0);
      // Lean the first one so the run starts by itself.
      if (i === 0) {
        top.x += 14;
        top.px = top.x - 3;
      }
    }
    addBall(120, FIELD.groundY - 90, 16, PALETTE.ball);
    addCrate(980, FIELD.groundY - 26, 52);
    addCrate(980, FIELD.groundY - 78, 52);
  }

  function buildCatapult() {
    // A seesaw arm on a fulcrum crate, a heavy ball on the short end, a light one to launch.
    const fulcrum = addCrate(330, FIELD.groundY - 26, 52);
    const left = physics.addPoint(220, FIELD.groundY - 90, 6, false, PALETTE.beam, 'beam');
    const right = physics.addPoint(470, FIELD.groundY - 130, 6, false, PALETTE.beam, 'beam');
    const mid = physics.addPoint(330, FIELD.groundY - 62, 6, false, PALETTE.beam, 'beam');
    physics.addStick(left, mid, STICK_BEAM, 0);
    physics.addStick(mid, right, STICK_BEAM, 0);
    physics.addStick(mid, fulcrum[1], STICK_BEAM, 0);
    const heavy = addBall(250, FIELD.groundY - 150, 22, PALETTE.ball4);
    heavy.py = heavy.y - 4;
    addBall(470, FIELD.groundY - 180, 14, PALETTE.ball3);
    addWheel(700, 500, 26);
    addCrate(900, FIELD.groundY - 26, 52);
  }

  function buildSwing() {
    const anchor = addPinned(640, 90);
    let prev = anchor;
    for (let i = 1; i <= 9; i += 1) {
      const point = physics.addPoint(640, 90 + i * 22, 4, false, PALETTE.rope, 'rope');
      physics.addStick(prev, point, STICK_ROPE, 0);
      prev = point;
    }
    const seat = addCrate(640, 90 + 9 * 22 + 26, 46);
    physics.addStick(prev, seat[0], STICK_ROPE, 0);
    physics.addStick(prev, seat[1], STICK_ROPE, 0);
    addBall(420, 200, 17, PALETTE.ball2);
    addBall(860, 160, 15, PALETTE.ball);
    addCrate(300, FIELD.groundY - 26, 52);
    addCrate(980, FIELD.groundY - 26, 52);
  }

  function buildPlayground() {
    buildTower();
    buildBridge();
    addBall(640, 90, 15, PALETTE.ball2);
    addBall(900, 120, 18, PALETTE.ball4);
    addWheel(1050, 540, 26);
  }

  function loadPreset(id) {
    reset();
    if (id === 'tower') buildTower();
    else if (id === 'bridge') buildBridge();
    else if (id === 'domino') buildDomino();
    else if (id === 'catapult') buildCatapult();
    else if (id === 'swing') buildSwing();
    else buildPlayground();
    state.message = `Preset: ${id}`;
    state.messageUntil = state.elapsed + 2;
  }

  // ---- simulation ----------------------------------------------------------

  function step(dt) {
    if (state.paused) return 0;
    const scaled = state.slowmo ? dt * 0.35 : dt;
    state.elapsed += scaled;
    const before = physics.sticks.length;
    physics.step(scaled);
    const brokenNow = before - physics.sticks.length;
    if (brokenNow > 0) {
      state.breaks += brokenNow;
      burst(330, FIELD.groundY - 180, 10, ['#c98a4b', '#a96f38', '#d8cbb2'], 160, 0.9, 5, 300);
    }
    let events = 0;
    // Goal: a ball whose centre is inside the basket scores once.
    for (const point of physics.livePoints()) {
      if (point.kind !== 'ball' || scoredBalls.has(point)) continue;
      if (
        point.x > GOAL.x && point.x < GOAL.x + GOAL.width &&
        point.y > GOAL.y && point.y < GOAL.y + GOAL.height
      ) {
        scoredBalls.add(point);
        state.goals += 1;
        state.score += GOAL.points;
        events |= EVENT_GOAL;
        burst(point.x, point.y, 42, ['#ff5d8f', '#ffd94d', '#ffffff', '#4fc3f7'], 380, 1.1, 5, 420);
        state.message = `GOAL! +${GOAL.points}  —  ${state.score} points`;
        state.messageUntil = state.elapsed + 2.5;
      }
    }
    if (events & EVENT_GOAL) {
      // The scored ball pops out of the basket so the player can score again.
      for (const point of scoredBalls) {
        if (!point.dead && point.y > GOAL.y + GOAL.height - 20) {
          point.px = point.x - 6;
        }
      }
    }
    // Particles drift and fade.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const particle = state.particles[i];
      particle.life -= scaled;
      if (particle.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      particle.vy += (particle.gravity || 0) * scaled;
      particle.x += particle.vx * scaled;
      particle.y += particle.vy * scaled;
      if (particle.y > FIELD.groundY) {
        particle.y = FIELD.groundY;
        particle.vy *= -0.3;
      }
    }
    for (let i = state.flashes.length - 1; i >= 0; i -= 1) {
      state.flashes[i].life -= scaled;
      if (state.flashes[i].life <= 0) state.flashes.splice(i, 1);
    }
    return events;
  }

  loadPreset('playground');

  return {
    state, physics, step, reset, clear, loadPreset,
    addBall, addCrate, addWheel, addBeam, addRope, addPinned, fireCannon, bomb,
    buildTower, buildBridge, buildDomino, buildCatapult, buildSwing, buildPlayground,
  };
}
