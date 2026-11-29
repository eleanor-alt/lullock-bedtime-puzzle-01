// Lullock's fixed numbers: one slow rotating puzzle, four motes to settle,
// and a short breathing cue to close the session. Nothing here hurries:
// the ring turns gently, the light dims a little with each mote that settles,
// and there is no score, no timer and no fail state anywhere in the game.

/** Fixed step the world advances in, seconds. */
export const STEP = 1 / 60;
/** Logical canvas size the renderer fits to the window. */
export const VIEW = { width: 1280, height: 800 };
/** Centre of the lull ring, and its outer radius in logical pixels. */
export const RING = { x: 640, y: 430, radius: 235, thickness: 46 };
/** How many motes drift on the ring, and how many nests wait for them. */
export const MOTES = 4;
/** Slots around the ring; motes and nests sit on these angles (radians). */
export const SLOTS = 12;
/** A mote settles when it drifts this close to its nest, in radians. */
export const SETTLE_ARC = 0.14;
/** The slowest and fastest the ring may turn, radians per second. */
export const TURN = { key: 0.55, drag: 1.1, max: 1.1 };
/** Seconds of one full breath in the closing cue, and how many breaths. */
export const BREATH = { seconds: 6, count: 3 };
/** Soft hues for the four motes and their matching nests. */
export const HUES = ['#ffd9a0', '#a8d8c8', '#c9b8e8', '#f2b8c6'];
/** How long a settled mote keeps its soft pulse, in seconds. */
export const SETTLE_GLOW = 2.5;
/** Sky colours, from the brighter opening dusk to the dim end of the session. */
export const SKY = {
  topStart: '#2c3560',
  topEnd: '#0a0d1e',
  bottomStart: '#4a4a72',
  bottomEnd: '#141428',
};
