// Everything the eye sees: sky, hills and ground, the goal basket and cannon, every
// beam, rope, crate, wheel and ball, the dust and confetti, and the drag preview. The
// renderer only paints the world's state; it never changes it.
import { FIELD, GOAL, PALETTE } from './config.js';
import { STICK_BRACE, STICK_ROPE } from './physics.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const clouds = [
    { x: 120, y: 90, s: 1.1, v: 6 },
    { x: 520, y: 60, s: 0.8, v: 9 },
    { x: 900, y: 120, s: 1.3, v: 5 },
    { x: 1150, y: 70, s: 0.7, v: 11 },
  ];
  const speckles = [];
  for (let i = 0; i < 70; i += 1) {
    speckles.push({ x: (i * 173) % FIELD.width, y: FIELD.groundY + 14 + ((i * 41) % 44), r: 2 + (i % 3) });
  }

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = FIELD.width;
    canvas.height = FIELD.height;
    canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky(time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(0.55, PALETTE.skyMid);
    gradient.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun with a soft halo.
    ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
    ctx.beginPath();
    ctx.arc(1080, 96, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1080, 96, 40, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    for (const cloud of clouds) {
      const x = ((cloud.x + time * cloud.v) % (FIELD.width + 240)) - 120;
      ctx.beginPath();
      ctx.arc(x, cloud.y, 26 * cloud.s, 0, Math.PI * 2);
      ctx.arc(x + 30 * cloud.s, cloud.y - 10 * cloud.s, 22 * cloud.s, 0, Math.PI * 2);
      ctx.arc(x + 58 * cloud.s, cloud.y, 24 * cloud.s, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rolling hills behind the playfield.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    ctx.quadraticCurveTo(320, FIELD.groundY - 150, 640, FIELD.groundY - 40);
    ctx.quadraticCurveTo(980, FIELD.groundY - 130, FIELD.width, FIELD.groundY - 30);
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    ctx.quadraticCurveTo(260, FIELD.groundY - 70, 560, FIELD.groundY - 16);
    ctx.quadraticCurveTo(900, FIELD.groundY - 80, FIELD.width, FIELD.groundY - 10);
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
  }

  function drawGround() {
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, FIELD.groundY - 6, FIELD.width, 8);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (const speckle of speckles) {
      ctx.beginPath();
      ctx.arc(speckle.x, speckle.y, speckle.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGoal() {
    // A pink basket with a net: the target every ball wants to reach.
    ctx.fillStyle = PALETTE.goal;
    roundRect(GOAL.x - 6, GOAL.y - 10, GOAL.width + 12, 16, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.goalNet;
    ctx.lineWidth = 2;
    for (let i = 0; i <= 6; i += 1) {
      const x = GOAL.x + (GOAL.width * i) / 6;
      ctx.beginPath();
      ctx.moveTo(x, GOAL.y + 6);
      ctx.lineTo(GOAL.x + GOAL.width / 2 + (x - (GOAL.x + GOAL.width / 2)) * 0.55, GOAL.y + GOAL.height);
      ctx.stroke();
    }
    for (let i = 1; i <= 3; i += 1) {
      const y = GOAL.y + (GOAL.height * i) / 4;
      ctx.beginPath();
      ctx.moveTo(GOAL.x + 4, y);
      ctx.lineTo(GOAL.x + GOAL.width - 4, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GOAL  +10', GOAL.x + GOAL.width / 2, GOAL.y - 22);
  }

  function drawCannon() {
    const x = 70;
    const y = FIELD.groundY - 30;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#3d4451';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(-0.6);
    ctx.fillStyle = '#22252b';
    roundRect(0, -11, 52, 22, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CANNON', 52, FIELD.groundY - 82);
  }

  function drawSticks(world) {
    for (const stick of world.physics.sticks) {
      if (stick.dead) continue;
      const a = stick.a;
      const b = stick.b;
      if (stick.kind === STICK_BRACE) continue;
      if (stick.kind === STICK_ROPE) {
        ctx.strokeStyle = PALETTE.rope;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        continue;
      }
      const wheel = a.kind === 'wheel' && b.kind === 'wheel';
      ctx.strokeStyle = wheel ? '#22252b' : PALETTE.beam;
      ctx.lineWidth = wheel ? 5 : 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      if (!wheel) {
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y + 2);
        ctx.lineTo(b.x, b.y + 2);
        ctx.stroke();
      }
    }
  }

  function drawPoint(point) {
    if (point.dead) return;
    if (point.kind === 'ball') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.beginPath();
      ctx.ellipse(point.x, FIELD.groundY + 4, point.radius * 0.9, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = point.color;
      ctx.beginPath();
      ctx.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(point.x - point.radius * 0.35, point.y - point.radius * 0.4, point.radius * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (point.kind === 'wheel') {
      ctx.fillStyle = PALETTE.wheelHub;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (point.kind === 'crate' || point.kind === 'domino') {
      ctx.fillStyle = PALETTE.beamDark;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (point.kind === 'pin') {
      ctx.fillStyle = '#22252b';
      ctx.beginPath();
      ctx.arc(point.x, point.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (point.kind === 'beam') {
      ctx.fillStyle = PALETTE.beamEnd;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (point.kind === 'rope') {
      ctx.fillStyle = PALETTE.rope;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCrates(world) {
    for (const shape of world.state.shapes || []) {
      if (shape.kind !== 'crate') continue;
      const pts = shape.points.filter((p) => !p.dead);
      if (pts.length < 3) continue;
      // A crate whose corners were blown apart is debris, not a box: once its
      // points are far from their centre, stop drawing the filled quad.
      const cx0 = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const cy0 = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      if (pts.some((p) => Math.hypot(p.x - cx0, p.y - cy0) > 70)) continue;
      ctx.fillStyle = PALETTE.crate;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PALETTE.crateDark;
      ctx.lineWidth = 3;
      ctx.stroke();
      const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('×', cx, cy + 8);
    }
  }

  function drawParticles(world) {
    for (const particle of world.state.particles) {
      const alpha = Math.max(0, particle.life / particle.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const flash of world.state.flashes) {
      const alpha = Math.max(0, flash.life / flash.maxLife);
      ctx.globalAlpha = alpha * 0.55;
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(flash.x, flash.y, flash.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPreview(input) {
    if (!input || !input.dragging) return;
    const start = input.dragStart;
    const now = input.dragNow;
    ctx.save();
    ctx.setLineDash([8, 6]);
    if (input.tool === 'beam' || input.tool === 'rope') {
      ctx.strokeStyle = input.tool === 'rope' ? PALETTE.rope : PALETTE.beam;
      ctx.lineWidth = input.tool === 'rope' ? 3 : 11;
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(now.x, now.y);
      ctx.stroke();
    } else if (input.tool === 'ball') {
      const radius = Math.min(34, Math.max(12, Math.hypot(now.x - start.x, now.y - start.y) / 2 + 12));
      ctx.strokeStyle = PALETTE.ball;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(start.x, start.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMessage(world) {
    if (!world.state.message || world.state.elapsed > world.state.messageUntil) return;
    ctx.fillStyle = 'rgba(29, 39, 51, 0.85)';
    const text = world.state.message;
    ctx.font = 'bold 26px system-ui, sans-serif';
    const width = ctx.measureText(text).width + 36;
    roundRect(FIELD.width / 2 - width / 2, 84, width, 46, 12);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.textAlign = 'center';
    ctx.fillText(text, FIELD.width / 2, 115);
  }

  function draw(world, input) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawSky(world.physics.time);
    drawGoal();
    drawCannon();
    drawGround();
    drawCrates(world);
    drawSticks(world);
    for (const point of world.physics.points) drawPoint(point);
    drawParticles(world);
    drawPreview(input);
    drawMessage(world);
  }

  window.addEventListener('resize', resize);
  resize();

  return { draw, resize };
}
