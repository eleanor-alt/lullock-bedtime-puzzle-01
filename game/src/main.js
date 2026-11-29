// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The session moves between four screens:
// title, play, the breathing cue, and goodnight.
//
// ?seed=N fixes the night sky. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createSound } from './audio.js';
import { createWorld, EVENT_BREATHE, EVENT_NIGHT, EVENT_SETTLED, PHASE_BREATHE, PHASE_NIGHT, PHASE_PLAY, PHASE_TITLE } from './world.js';
import { ACTION_AGAIN, ACTION_BEGIN, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function runShot(name) {
  const screen = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = PHASE_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function beginSession() {
    world.reset();
    screen = PHASE_PLAY;
    sound.begin();
    sound.setCalm(1);
    announce('Playing. Turn the ring slowly and settle each mote into its nest.');
  }

  function step() {
    if (screen === PHASE_TITLE) {
      world.step(STEP, 0, 0);
      return;
    }
    const events = world.step(STEP, input.direction(), input.drag());
    if (events & EVENT_SETTLED) {
      sound.chime(world.state.dim);
      sound.setCalm(1 - world.state.dim * 0.8);
      announce(world.state.settled === 1 ? 'One mote settled. The light dims a little.' : `${world.state.settled} motes settled.`);
    }
    if (events & EVENT_BREATHE) {
      screen = PHASE_BREATHE;
      sound.setCalm(0.2);
      announce('All motes settled. Breathe in, breathe out.');
    }
    if (events & EVENT_NIGHT) {
      screen = PHASE_NIGHT;
      sound.setCalm(0);
      announce('Goodnight. The light stays low.');
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_BEGIN) {
      sound.begin();
      if (screen === PHASE_TITLE) beginSession();
    }
    if (actions & ACTION_AGAIN && (screen === PHASE_NIGHT || screen === PHASE_BREATHE)) {
      beginSession();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === PHASE_TITLE || screen === PHASE_PLAY || screen === PHASE_BREATHE) {
      while (accumulator >= STEP && (screen === PHASE_TITLE || screen === PHASE_PLAY || screen === PHASE_BREATHE)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen);
  }

  // Leaving the tab quiets the hum while the player is away.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sound.setCalm(0);
    else if (screen === PHASE_PLAY) sound.setCalm(1 - world.state.dim * 0.8);
  });

  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
