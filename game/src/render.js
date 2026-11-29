// Lullock's painting: a night sky that dims as the session goes, a crescent
// moon, and the lull ring with its motes and nests. Everything is drawn with
// the canvas 2D API in soft, low-contrast colours that stay readable as the
// light falls. The breathing cue is one slow circle, growing and shrinking.

import { BREATH, RING, SKY, VIEW } from './config.js';
import { PHASE_BREATHE, PHASE_NIGHT, PHASE_PLAY, PHASE_TITLE, moteAngle } from './world.js';

const FONT = 'Georgia, "Times New Roman", serif';

/** Blend two hex colours by `amount` (0 is the first, 1 the second). */
function blend(first, second, amount) {
  const a = Number.parseInt(first.slice(1), 16);
  const b = Number.parseInt(second.slice(1), 16);
  const mix = (shift) => {
    const x = (a >> shift) & 0xff;
    const y = (b >> shift) & 0xff;
    return Math.round(x + (y - x) * amount);
  };
  return `rgb(${mix(16)}, ${mix(8)}, ${mix(0)})`;
}

/** The canvas renderer: fits the logical view to the window, then paints. */
export function createRenderer(canvas) {
  const context = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.width = Math.round(VIEW.width * scale * window.devicePixelRatio);
    canvas.height = Math.round(VIEW.height * scale * window.devicePixelRatio);
    context.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
  }

  function paintSky(state) {
    const top = blend(SKY.topStart, SKY.topEnd, state.dim);
    const bottom = blend(SKY.bottomStart, SKY.bottomEnd, state.dim);
    const sky = context.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, top);
    sky.addColorStop(1, bottom);
    context.fillStyle = sky;
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    // Stars fade as the room darkens, and each twinkles slowly.
    const starAlpha = 0.9 - state.dim * 0.55;
    for (const star of state.stars) {
      const twinkle = 0.7 + 0.3 * Math.sin(state.time * 0.7 + star.twinkle);
      context.globalAlpha = starAlpha * twinkle;
      context.fillStyle = '#e8ecff';
      context.beginPath();
      context.arc(star.x * VIEW.width, star.y * VIEW.height, star.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function paintMoon(state) {
    const glow = 0.85 - state.dim * 0.5;
    const x = 640;
    const y = 162;
    const radius = 46;
    const halo = context.createRadialGradient(x, y, radius * 0.4, x, y, radius * 2.4);
    halo.addColorStop(0, `rgba(255, 240, 200, ${0.28 * glow})`);
    halo.addColorStop(1, 'rgba(255, 240, 200, 0)');
    context.fillStyle = halo;
    context.fillRect(x - radius * 2.5, y - radius * 2.5, radius * 5, radius * 5);
    // A crescent: a full pale disc with a sky-coloured disc cut from it.
    context.fillStyle = `rgba(255, 244, 214, ${0.95 * glow + 0.05})`;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = blend(SKY.topStart, SKY.topEnd, state.dim);
    context.beginPath();
    context.arc(x + 20, y - 8, radius * 0.92, 0, Math.PI * 2);
    context.fill();
  }

  function paintRing(state) {
    const cx = RING.x;
    const cy = RING.y;
    const radius = RING.radius;
    const half = RING.thickness / 2;
    // The ring itself: a soft band, slightly brighter than the sky.
    context.strokeStyle = `rgba(190, 200, 235, ${0.28 - state.dim * 0.1})`;
    context.lineWidth = RING.thickness;
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = `rgba(230, 235, 255, ${0.16 - state.dim * 0.05})`;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(cx, cy, radius - half, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.arc(cx, cy, radius + half, 0, Math.PI * 2);
    context.stroke();

    // Nests: hollow crescents waiting on the ring, one per mote's hue.
    for (const nest of state.nests) {
      const x = cx + Math.cos(nest.angle) * radius;
      const y = cy + Math.sin(nest.angle) * radius;
      context.strokeStyle = nest.filled ? nest.hue : 'rgba(220, 228, 255, 0.55)';
      context.lineWidth = nest.filled ? 4 : 2.5;
      context.globalAlpha = nest.filled ? 0.95 : 0.75 - state.dim * 0.2;
      context.beginPath();
      context.arc(x, y, 17, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.arc(x, y, 9, 0, Math.PI * 2);
      context.stroke();
    }
    context.globalAlpha = 1;
    // Motes: soft glowing dots that ride the ring until they find their nest.
    for (let index = 0; index < state.motes.length; index += 1) {
      const mote = state.motes[index];
      if (mote.settled) continue;
      const angle = moteAngle(state, index);
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      const pulse = 1 + 0.12 * Math.sin(state.time * 1.4 + index * 1.7);
      const halo = context.createRadialGradient(x, y, 2, x, y, 30 * pulse);
      halo.addColorStop(0, mote.hue);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.globalAlpha = 0.55;
      context.fillStyle = halo;
      context.fillRect(x - 30, y - 30, 60, 60);
      context.globalAlpha = 1;
      context.fillStyle = mote.hue;
      context.beginPath();
      context.arc(x, y, 9 * pulse, 0, Math.PI * 2);
      context.fill();
    }
    // A settled mote rests in its nest as a soft glow, fading slowly.
    for (let index = 0; index < state.motes.length; index += 1) {
      const mote = state.motes[index];
      if (!mote.settled || mote.glow <= 0) continue;
      const nest = state.nests[index];
      const x = cx + Math.cos(nest.angle) * radius;
      const y = cy + Math.sin(nest.angle) * radius;
      context.globalAlpha = 0.35 * mote.glow;
      context.fillStyle = mote.hue;
      context.beginPath();
      context.arc(x, y, 26, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
    }
  }

  function paintText(state, screen) {
    context.textAlign = 'center';
    context.fillStyle = `rgba(232, 236, 255, ${0.92 - state.dim * 0.25})`;
    if (screen === PHASE_TITLE) {
      context.font = `44px ${FONT}`;
      context.fillText('Lullock', 640, 72);
      context.font = `19px ${FONT}`;
      context.fillStyle = 'rgba(210, 218, 245, 0.85)';
      context.fillText('a bedtime puzzle — turn the ring slowly, settle each mote into its nest', 640, 106);
      context.font = `17px ${FONT}`;
      context.fillText('← → or drag to turn · click or press Space to begin · R to start over', 640, 716);
    } else if (screen === PHASE_PLAY) {
      context.font = `18px ${FONT}`;
      context.fillStyle = `rgba(210, 218, 245, ${0.8 - state.dim * 0.3})`;
      const left = state.motes.filter((mote) => !mote.settled).length;
      context.fillText(left === 1 ? 'one mote left to settle' : `${left} motes left to settle`, 640, 716);
      context.font = `16px ${FONT}`;
      context.fillText('no hurry — the light dims as you settle', 640, 744);
    } else if (screen === PHASE_BREATHE) {
      paintBreath(state);
    } else if (screen === PHASE_NIGHT) {
      context.font = `34px ${FONT}`;
      context.fillText('Goodnight.', 640, 380);
      context.font = `19px ${FONT}`;
      context.fillStyle = 'rgba(210, 218, 245, 0.8)';
      context.fillText('The light stays low. Sleep well.', 640, 420);
      context.font = `16px ${FONT}`;
      context.fillText('press R to begin again', 640, 716);
    }
  }

  /** The closing breathing cue: one circle, slowly in and out. */
  function paintBreath(state) {
    const cycle = (state.breathTime % BREATH.seconds) / BREATH.seconds;
    const inhale = cycle < 0.5;
    const phase = inhale ? cycle / 0.5 : 1 - (cycle - 0.5) / 0.5;
    // Ease in and out so the circle never jumps.
    const eased = 0.5 - 0.5 * Math.cos(phase * Math.PI);
    const radius = 70 + eased * 90;
    const cx = 640;
    const cy = 400;
    context.strokeStyle = 'rgba(232, 236, 255, 0.75)';
    context.lineWidth = 2.5;
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = 'rgba(200, 210, 245, 0.12)';
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(232, 236, 255, 0.92)';
    context.font = `26px ${FONT}`;
    context.textAlign = 'center';
    context.fillText(inhale ? 'breathe in…' : 'breathe out…', cx, cy + 9);
    context.font = `17px ${FONT}`;
    context.fillStyle = 'rgba(210, 218, 245, 0.8)';
    const breath = Math.min(state.breathsDone + 1, BREATH.count);
    context.fillText(`breath ${breath} of ${BREATH.count}`, cx, 716);
  }

  return {
    /** Paint the whole scene for `screen` over the world's state. */
    draw(state, screen) {
      fit();
      paintSky(state);
      paintMoon(state);
      if (screen === PHASE_BREATHE || screen === PHASE_NIGHT) {
        // The ring rests behind the breathing cue, dim and quiet.
        context.globalAlpha = 0.35;
        paintRing(state);
        context.globalAlpha = 1;
      } else {
        paintRing(state);
      }
      paintText(state, screen);
    },
  };
}
