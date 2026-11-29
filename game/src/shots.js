// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world, turning the ring at a steady slow pace,
// so the frame is what a short session really looks like and the same seed
// always gives the same frame.
//
// The four motes settle at two ring angles: three of them at -0.52 radians
// and the last at -1.05, so the play scene turns toward the first and stops
// with three settled and the light most of the way dimmed, and the end scene
// turns on to the second, then breathes.

import { BREATH, STEP } from './config.js';
import { PHASE_BREATHE, PHASE_NIGHT, PHASE_PLAY, PHASE_TITLE } from './world.js';

/** Seconds of slow turning each scene plays forward. */
const START_SECONDS = 2;
const PLAY_SECONDS = 12;
const END_SECONDS = BREATH.seconds * BREATH.count + 1;
/** The ring angle where three motes settle, and where the last one does. */
const THREE_SETTLED_ANGLE = -0.6;
const LAST_SETTLED_ANGLE = -1.1;

/** Turn the ring toward `target` at the key speed, one fixed step at a time. */
function turnToward(world, target, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const gap = target - world.state.angle;
    const direction = gap > 0.15 ? 1 : gap < -0.15 ? -1 : 0;
    world.step(STEP, direction, 0);
    if (world.state.phase === PHASE_BREATHE) return;
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, 0);
    return PHASE_TITLE;
  }
  // The play scene turns the ring slowly until three motes have settled.
  turnToward(world, THREE_SETTLED_ANGLE, PLAY_SECONDS);
  if (name === 'play') return PHASE_PLAY;
  // The end scene finishes the last mote, then breathes: halfway through the
  // second breath, the circle half open.
  turnToward(world, LAST_SETTLED_ANGLE, PLAY_SECONDS);
  for (let index = 0; index < END_SECONDS / STEP; index += 1) {
    world.step(STEP, 0, 0);
    if (world.state.phase === PHASE_NIGHT) break;
    if (world.state.phase === PHASE_BREATHE && world.state.breathTime > BREATH.seconds * 1.4) break;
  }
  return world.state.phase === PHASE_NIGHT ? PHASE_NIGHT : PHASE_BREATHE;
}
