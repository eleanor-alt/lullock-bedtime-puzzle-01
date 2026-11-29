// Lullock's sound, made only from the Web Audio API: a very quiet low hum
// that plays while the ring turns, and one soft chime each time a mote
// settles. Both fade as the session dims, so the room gets quieter as the
// player winds down. No audio file is loaded; nothing is heard until the
// player first touches the page, as browsers require.

/** The hum's two low tones, and the chime's three soft notes. */
const HUM_TONES = [110, 164.81];
const CHIME_NOTES = [523.25, 659.25, 783.99];

/** Builds the hum and chimes on demand; silent until the player interacts. */
export function createSound() {
  let context = null;
  let humGain = null;
  let started = false;

  /** Create the audio context and the low hum, once, on first touch. */
  function ensure() {
    if (context !== null) return;
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
    humGain = context.createGain();
    humGain.gain.value = 0;
    humGain.connect(context.destination);
    for (const frequency of HUM_TONES) {
      const tone = context.createOscillator();
      tone.type = 'sine';
      tone.frequency.value = frequency;
      const toneGain = context.createGain();
      toneGain.gain.value = 0.5;
      tone.connect(toneGain);
      toneGain.connect(humGain);
      tone.start();
    }
  }

  return {
    /** Start the hum after the player's first gesture (a key or a pointer). */
    begin() {
      ensure();
      if (context === null || started) return;
      started = true;
      void context.resume();
      humGain.gain.linearRampToValueAtTime(0.035, context.currentTime + 2.5);
    },
    /**
     * Fade the hum toward `level` (1 is the opening volume, 0 is silent),
     * over two slow seconds, so the quieting is gradual, never a jump.
     */
    setCalm(level) {
      if (context === null || humGain === null) return;
      const target = 0.035 * Math.max(0, Math.min(1, level));
      humGain.gain.linearRampToValueAtTime(target, context.currentTime + 2);
    },
    /** One soft chime, quieter the later in the session it sounds. */
    chime(quietness) {
      if (context === null) return;
      const now = context.currentTime;
      const volume = 0.12 * Math.max(0.25, 1 - quietness * 0.6);
      CHIME_NOTES.forEach((frequency, index) => {
        const tone = context.createOscillator();
        tone.type = 'sine';
        tone.frequency.value = frequency;
        const gain = context.createGain();
        const start = now + index * 0.18;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(volume, start + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.6);
        tone.connect(gain);
        gain.connect(context.destination);
        tone.start(start);
        tone.stop(start + 1.8);
      });
    },
  };
}
