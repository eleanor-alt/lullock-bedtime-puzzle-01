// Input: the arrow keys turn the ring, a slow horizontal drag does the same,
// Space or a click begins, and R begins again after goodnight. Everything is
// gentle: holding a key turns at one fixed slow speed, and a drag's speed is
// capped so the ring can never spin fast.

import { TURN } from './config.js';

export const ACTION_BEGIN = 1;
export const ACTION_AGAIN = 2;

/** Keyboard and pointer input for the canvas. */
export function createInput(canvas) {
  const keys = new Set();
  let dragSpeed = 0;
  let dragging = false;
  let lastX = 0;
  let actions = 0;

  function onKeyDown(event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      keys.add(event.key);
      event.preventDefault();
    } else if (event.key === ' ' || event.key === 'Enter') {
      actions |= ACTION_BEGIN;
      event.preventDefault();
    } else if (event.key === 'r' || event.key === 'R') {
      actions |= ACTION_AGAIN;
    }
  }

  function onKeyUp(event) {
    keys.delete(event.key);
  }

  function onPointerDown(event) {
    dragging = true;
    lastX = event.clientX;
    actions |= ACTION_BEGIN;
    canvas.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    lastX = event.clientX;
    // A drag turns the ring by how far the hand moves, capped slow.
    dragSpeed = Math.max(-TURN.drag, Math.min(TURN.drag, dx * 0.012));
  }

  function onPointerUp() {
    dragging = false;
    dragSpeed = 0;
  }

  canvas.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.tabIndex = 0;

  return {
    /** -1, 0 or 1: which way the held arrow keys turn the ring. */
    direction() {
      const left = keys.has('ArrowLeft') ? 1 : 0;
      const right = keys.has('ArrowRight') ? 1 : 0;
      return right - left;
    },
    /** The drag's current angular speed, in radians per second. */
    drag() {
      const speed = dragSpeed;
      dragSpeed *= 0.86;
      return speed;
    },
    /** Actions pressed since the last read, then cleared. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The first gesture: used to wake the sound. */
    get touched() {
      return dragging || keys.size > 0 || actions !== 0;
    },
  };
}
