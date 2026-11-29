// Mouse and keyboard input, translated into sandbox actions. The canvas reports pointer
// positions in logical field coordinates; this module owns the drag state for every tool
// (beam, ball, rope, grab, erase) and the keyboard shortcuts, and nothing else.
import { FIELD } from './config.js';

export const ACTION_PAUSE = 1;
export const ACTION_CLEAR = 2;

export function createInput(canvas, world, ui) {
  let tool = 'beam';
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let grabbed = null;
  let grabOffsetX = 0;
  let grabOffsetY = 0;
  let erased = new Set();
  let actions = 0;

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function setTool(next) {
    tool = next;
    ui.setTool(next);
  }

  function pointerDown(event) {
    event.preventDefault();
    const pos = toField(event);
    dragging = true;
    startX = pos.x;
    startY = pos.y;
    lastX = pos.x;
    lastY = pos.y;
    grabbed = null;
    erased = new Set();
    if (tool === 'grab') {
      grabbed = world.physics.nearestPoint(pos.x, pos.y, 70);
      if (grabbed) {
        grabOffsetX = grabbed.x - pos.x;
        grabOffsetY = grabbed.y - pos.y;
        grabbed.px = grabbed.x;
        grabbed.py = grabbed.y;
      }
    } else if (tool === 'bomb') {
      world.bomb(pos.x, pos.y);
      ui.blip('boom');
      dragging = false;
    } else if (tool === 'cannon') {
      world.fireCannon(pos.x, pos.y);
      ui.blip('fire');
      dragging = false;
    } else if (tool === 'box') {
      world.addCrate(pos.x, pos.y, 52);
      ui.blip('drop');
      dragging = false;
    } else if (tool === 'wheel') {
      world.addWheel(pos.x, pos.y, 28);
      ui.blip('drop');
      dragging = false;
    } else if (tool === 'erase') {
      eraseAt(pos.x, pos.y);
    }
  }

  function eraseAt(x, y) {
    const point = world.physics.nearestPoint(x, y, 42);
    if (point && !erased.has(point)) {
      erased.add(point);
      world.physics.removePoint(point);
      ui.blip('erase');
    }
  }

  function pointerMove(event) {
    const pos = toField(event);
    lastX = pos.x;
    lastY = pos.y;
    if (!dragging) return;
    if (tool === 'grab' && grabbed) {
      grabbed.x = pos.x + grabOffsetX;
      grabbed.y = pos.y + grabOffsetY;
      grabbed.px = grabbed.x;
      grabbed.py = grabbed.y;
    } else if (tool === 'erase') {
      eraseAt(pos.x, pos.y);
    }
  }

  function pointerUp(event) {
    if (!dragging) return;
    dragging = false;
    const pos = event ? toField(event) : { x: lastX, y: lastY };
    if (tool === 'beam') {
      if (Math.hypot(pos.x - startX, pos.y - startY) > 18) {
        world.addBeam(startX, startY, pos.x, pos.y);
        ui.blip('build');
      }
    } else if (tool === 'ball') {
      const radius = Math.min(34, Math.max(12, Math.hypot(pos.x - startX, pos.y - startY) / 2 + 12));
      world.addBall(startX, startY, radius);
      ui.blip('drop');
    } else if (tool === 'rope') {
      if (Math.hypot(pos.x - startX, pos.y - startY) > 24) {
        world.addRope(startX, startY, pos.x, pos.y);
        ui.blip('build');
      }
    }
    grabbed = null;
  }

  function keyDown(event) {
    const key = event.key.toLowerCase();
    const toolByKey = { 1: 'beam', 2: 'ball', 3: 'box', 4: 'wheel', 5: 'rope', 6: 'bomb', 7: 'cannon', 8: 'grab', 9: 'erase' };
    if (toolByKey[key]) {
      setTool(toolByKey[key]);
      return;
    }
    if (key === ' ' || key === 'p') {
      event.preventDefault();
      actions |= ACTION_PAUSE;
    } else if (key === 'c') {
      actions |= ACTION_CLEAR;
    } else if (key === 'g') {
      ui.toggleGravity();
    } else if (key === 's') {
      ui.toggleSlowmo();
    } else if (key === 'w') {
      ui.toggleWind();
    }
  }

  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('pointermove', pointerMove);
  window.addEventListener('pointerup', pointerUp);
  window.addEventListener('keydown', keyDown);

  return {
    get tool() { return tool; },
    setTool,
    get dragging() { return dragging; },
    get dragStart() { return { x: startX, y: startY }; },
    get dragNow() { return { x: lastX, y: lastY }; },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
