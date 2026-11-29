// The physics core: verlet points joined by sticks and ropes, with circle collisions,
// ground and wall bounces, wind, gravity, explosions and beams that snap under strain.
// Nothing here draws or reads input; world.js owns what the points mean.
import { FIELD, GRAVITY, ITERATIONS, MAX_POINTS, MAX_STICKS, SUBSTEPS } from './config.js';

export const STICK_BEAM = 0;
export const STICK_ROPE = 1;
export const STICK_BRACE = 2;

export function createPhysics() {
  const points = [];
  const sticks = [];
  let gravity = GRAVITY;
  let wind = 0;
  let time = 0;

  function addPoint(x, y, radius, pinned, color, kind) {
    if (points.length >= MAX_POINTS) return null;
    const point = {
      x, y, px: x, py: y, radius, pinned: !!pinned,
      color: color || '#e5534b', kind: kind || 'ball',
      dead: false, id: points.length,
    };
    points.push(point);
    return point;
  }

  function addStick(a, b, kind, breakAt) {
    if (!a || !b || a === b) return null;
    if (sticks.length >= MAX_STICKS) return null;
    for (const stick of sticks) {
      if (stick.dead) continue;
      if ((stick.a === a && stick.b === b) || (stick.a === b && stick.b === a)) return stick;
    }
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const stick = {
      a, b, kind: kind === undefined ? STICK_BEAM : kind,
      rest: Math.hypot(dx, dy) || 1,
      breakAt: breakAt || 0, dead: false,
    };
    sticks.push(stick);
    return stick;
  }

  function removePoint(point) {
    point.dead = true;
    for (const stick of sticks) {
      if (stick.a === point || stick.b === point) stick.dead = true;
    }
  }

  function explode(x, y, power, radius) {
    const broken = [];
    for (const point of points) {
      if (point.dead || point.pinned) continue;
      const dx = point.x - x;
      const dy = point.y - y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > radius) continue;
      const force = (1 - dist / radius) * power;
      const nx = dx / dist;
      const ny = dy / dist;
      point.px -= nx * force;
      point.py -= ny * force;
    }
    for (const stick of sticks) {
      if (stick.dead) continue;
      const mx = (stick.a.x + stick.b.x) / 2 - x;
      const my = (stick.a.y + stick.b.y) / 2 - y;
      if (Math.hypot(mx, my) < radius * 0.62) {
        stick.dead = true;
        broken.push(stick);
      }
    }
    return broken.length;
  }

  function nearestPoint(x, y, maxDist) {
    let best = null;
    let bestDist = maxDist === undefined ? 60 : maxDist;
    for (const point of points) {
      if (point.dead) continue;
      const dist = Math.hypot(point.x - x, point.y - y);
      if (dist < bestDist) {
        bestDist = dist;
        best = point;
      }
    }
    return best;
  }

  function livePoints() {
    return points.filter((point) => !point.dead);
  }

  function liveSticks() {
    return sticks.filter((stick) => !stick.dead);
  }

  function step(dt) {
    time += dt;
    const sub = dt / SUBSTEPS;
    for (let s = 0; s < SUBSTEPS; s += 1) {
      integrate(sub);
      for (let i = 0; i < ITERATIONS; i += 1) satisfy();
      collide();
    }
    // Sweep dead entries out so the pools stay small over a long session.
    for (let i = points.length - 1; i >= 0; i -= 1) {
      if (points[i].dead) points.splice(i, 1);
    }
    for (let i = sticks.length - 1; i >= 0; i -= 1) {
      if (sticks[i].dead || sticks[i].a.dead || sticks[i].b.dead) sticks.splice(i, 1);
    }
  }

  function integrate(dt) {
    const gx = wind;
    const gy = gravity;
    const drag = 0.999;
    const maxMove = 30;
    for (const point of points) {
      if (point.dead || point.pinned) continue;
      let vx = (point.x - point.px) * drag;
      let vy = (point.y - point.py) * drag;
      // Clamp one step's travel: a single bad overlap must never fling a part
      // across the field, however the constraints below fight it.
      const speed = Math.hypot(vx, vy);
      if (speed > maxMove) {
        vx = (vx / speed) * maxMove;
        vy = (vy / speed) * maxMove;
      }
      point.px = point.x;
      point.py = point.y;
      point.x += vx + gx * dt * dt;
      point.y += vy + gy * dt * dt;
    }
  }

  function satisfy() {
    for (const stick of sticks) {
      if (stick.dead) continue;
      const a = stick.a;
      const b = stick.b;
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const diff = dist - stick.rest;
      // A rope only pulls when it is stretched; a beam pushes and pulls.
      if (stick.kind === STICK_ROPE && diff <= 0) continue;
      // Beams snap when they are stretched far past their rest length.
      if (stick.breakAt > 0 && dist > stick.rest * stick.breakAt) {
        stick.dead = true;
        continue;
      }
      const scale = diff / dist;
      const wa = a.pinned ? 0 : 0.5;
      const wb = b.pinned ? 0 : 0.5;
      const sum = wa + wb;
      if (sum === 0) continue;
      // Clamp one correction: two points that landed on top of each other
      // (dist near zero) would otherwise scale the fix to infinity.
      let cx = dx * scale;
      let cy = dy * scale;
      const move = Math.hypot(cx, cy);
      const maxMove = 10;
      if (move > maxMove) {
        cx = (cx / move) * maxMove;
        cy = (cy / move) * maxMove;
      }
      a.x += cx * (wa / sum);
      a.y += cy * (wa / sum);
      b.x -= cx * (wb / sum);
      b.y -= cy * (wb / sum);
    }
  }

  function collide() {
    const live = livePoints();
    // Ground and walls, with a little bounce and friction.
    for (const point of live) {
      if (point.pinned) continue;
      const r = point.radius;
      if (point.y + r > FIELD.groundY) {
        point.y = FIELD.groundY - r;
        const vy = point.y - point.py;
        point.py = point.y + vy * 0.45;
        point.px += (point.x - point.px) * 0.12;
      }
      if (point.y - r < 0) {
        point.y = r;
        point.py = point.y;
      }
      if (point.x - r < 0) {
        point.x = r;
        point.px = point.x;
      }
      if (point.x + r > FIELD.width) {
        point.x = FIELD.width - r;
        point.px = point.x;
      }
    }
    // Circle against circle, pairwise; the pools are small enough for this to stay fast.
    for (let i = 0; i < live.length; i += 1) {
      const a = live[i];
      for (let j = i + 1; j < live.length; j += 1) {
        const b = live[j];
        if (a.pinned && b.pinned) continue;
        const min = a.radius + b.radius;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const distSq = dx * dx + dy * dy;
        if (distSq >= min * min || distSq === 0) continue;
        const dist = Math.sqrt(distSq);
        const push = (min - dist) / dist;
        const wa = a.pinned ? 0 : 0.5;
        const wb = b.pinned ? 0 : 0.5;
        const sum = wa + wb;
        if (sum === 0) continue;
        dx *= push;
        dy *= push;
        a.x -= dx * (wa / sum);
        a.y -= dy * (wa / sum);
        b.x += dx * (wb / sum);
        b.y += dy * (wb / sum);
      }
    }
  }

  function clear() {
    points.length = 0;
    sticks.length = 0;
    time = 0;
  }

  return {
    points, sticks, step, clear, explode, nearestPoint, livePoints, liveSticks,
    addPoint, addStick, removePoint,
    get gravity() { return gravity; },
    set gravity(value) { gravity = value; },
    get wind() { return wind; },
    set wind(value) { wind = value; },
    get time() { return time; },
  };
}
