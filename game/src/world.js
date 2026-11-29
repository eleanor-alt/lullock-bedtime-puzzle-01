// Lullock's world: one ring, four motes, four nests, and the slow dimming.
// The ring turns; a mote settles when it drifts over its matching nest.
// Each settled mote dims the scene one step and quiets the hum. When the
// last mote settles, the session moves to the breathing cue: three slow
// breaths, then goodnight. There is no score, no timer and no fail state.

import { BREATH, HUES, MOTES, RING, SETTLE_ARC, SETTLE_GLOW, SLOTS, TURN } from './config.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATHE = 'breathe';
export const PHASE_NIGHT = 'night';

/** Event bits a step may return. */
export const EVENT_SETTLED = 1;
export const EVENT_BREATHE = 2;
export const EVENT_NIGHT = 4;

/** Smallest absolute difference between two angles, in radians. */
function angleGap(a, b) {
  let gap = (a - b) % (Math.PI * 2);
  if (gap > Math.PI) gap -= Math.PI * 2;
  if (gap < -Math.PI) gap += Math.PI * 2;
  return Math.abs(gap);
}

/** A fresh world: stars placed by the seed, motes scattered, nests waiting. */
export function createWorld(random) {
  const stars = [];
  for (let index = 0; index < 90; index += 1) {
    stars.push({
      x: random.next(),
      y: random.next() * 0.62,
      size: 0.6 + random.next() * 1.5,
      twinkle: random.next() * Math.PI * 2,
    });
  }
  // Nests sit at four spread slots; motes start on four other slots, so the
  // player turns the ring back and forth to bring each one home.
  const nestSlots = [0, 3, 6, 9];
  const moteSlots = [1, 5, 7, 10];
  const state = {
    phase: PHASE_TITLE,
    angle: 0,
    angleSpeed: 0,
    settled: 0,
    dim: 0,
    glow: 0,
    breathTime: 0,
    breathsDone: 0,
    time: 0,
    stars,
    nests: nestSlots.map((slot, index) => ({
      angle: (slot / SLOTS) * Math.PI * 2,
      hue: HUES[index],
      filled: false,
    })),
    motes: moteSlots.map((slot, index) => ({
      home: (slot / SLOTS) * Math.PI * 2,
      hue: HUES[index],
      settled: false,
      glow: 0,
    })),
  };

  /** Back to the opening: the ring un-settles, the light comes back up. */
  function reset() {
    state.phase = PHASE_TITLE;
    state.angle = 0;
    state.angleSpeed = 0;
    state.settled = 0;
    state.dim = 0;
    state.glow = 0;
    state.breathTime = 0;
    state.breathsDone = 0;
    state.time = 0;
    for (const nest of state.nests) nest.filled = false;
    for (const mote of state.motes) {
      mote.settled = false;
      mote.glow = 0;
    }
  }

  /**
   * Advance the world one step. `turn` is -1, 0 or 1 from the keys, and
   * `drag` the ring's angular speed from a pointer drag, radians per second.
   */
  function step(dt, turn, drag) {
    state.time += dt;
    let events = 0;
    if (state.phase === PHASE_TITLE || state.phase === PHASE_PLAY) {
      const wanted = turn * TURN.key + drag;
      const capped = Math.max(-TURN.max, Math.min(TURN.max, wanted));
      // The ring eases toward the wanted turn, never jerking to speed.
      state.angleSpeed += (capped - state.angleSpeed) * Math.min(1, dt * 6);
      state.angle = (state.angle + state.angleSpeed * dt) % (Math.PI * 2);
      for (let index = 0; index < MOTES; index += 1) {
        const mote = state.motes[index];
        const nest = state.nests[index];
        if (mote.settled) {
          mote.glow = Math.max(0, mote.glow - dt / SETTLE_GLOW);
          continue;
        }
        const where = state.angle + mote.home;
        if (angleGap(where, nest.angle) < SETTLE_ARC) {
          mote.settled = true;
          mote.glow = 1;
          nest.filled = true;
          state.settled += 1;
          state.dim = state.settled / MOTES;
          state.glow = 1;
          events |= EVENT_SETTLED;
        }
      }
      state.glow = Math.max(0, state.glow - dt / SETTLE_GLOW);
      if (state.settled === MOTES) {
        state.phase = PHASE_BREATHE;
        state.breathTime = 0;
        state.breathsDone = 0;
        events |= EVENT_BREATHE;
      }
    } else if (state.phase === PHASE_BREATHE) {
      state.breathTime += dt;
      const breaths = Math.floor(state.breathTime / BREATH.seconds);
      if (breaths > state.breathsDone) state.breathsDone = breaths;
      if (state.breathsDone >= BREATH.count) {
        state.phase = PHASE_NIGHT;
        events |= EVENT_NIGHT;
      }
    }
    return events;
  }

  return { state, reset, step };
}

/** The ring's current angle, in radians, as the renderer reads it. */
export function ringAngle(state) {
  return state.angle;
}

/** Where a mote sits on screen: its home slot plus the ring's turn. */
export function moteAngle(state, index) {
  return state.angle + state.motes[index].home;
}
