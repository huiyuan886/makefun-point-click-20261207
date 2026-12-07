// Midnight Pantry — main loop. The pure helpers (stateFromQuery,
// presetWorld) are exported for tests; the browser boot at the bottom only
// runs where a document exists, so importing this module under node:test is
// safe. Screenshots use ?shot=start|play|end&seed=N to jump to a fixed,
// deterministic state.
import { CANVAS } from './config.js';
import { createWorld, clickHotspot, clickInventory, resetWorld } from './world.js';
import { draw } from './render.js';
import { hitHotspot, hitInventory, keyAction } from './input.js';

const SHOTS = ['start', 'play', 'end'];

export function stateFromQuery(query) {
  const params = new URLSearchParams(query.startsWith('?') ? query.slice(1) : query);
  const shot = params.get('shot');
  const seed = Number.parseInt(params.get('seed') ?? '1', 10);
  return {
    shot: SHOTS.includes(shot) ? shot : 'start',
    seed: Number.isFinite(seed) ? seed : 1,
  };
}

// Build the world for a screenshot state by playing the puzzle chain
// through the real functions, so a shot can never show an impossible state.
export function presetWorld(shot, seed) {
  const world = createWorld(seed);
  if (shot === 'play' || shot === 'end') {
    clickInventory(world, 'string');
    clickInventory(world, 'spoon');
    clickHotspot(world, 'jar');
  }
  if (shot === 'end') clickHotspot(world, 'jar');
  return world;
}

function boot() {
  const canvas = document.getElementById('game');
  const status = document.getElementById('status');
  const ctx = canvas.getContext('2d');
  canvas.width = CANVAS.width;
  canvas.height = CANVAS.height;

  const { shot, seed } = stateFromQuery(window.location.search);
  // Screenshot states freeze time so a capture is deterministic: the same
  // ?shot= URL always paints the same pixels.
  const frozenT = window.location.search.includes('shot=') ? 1000 : null;
  let state = presetWorld(shot, seed);
  let hoverId = null;
  let lastDialogue = state.dialogue;
  let audio = null;

  // Exposed for automated play-testing only: the live world state.
  window.__midnightPantry = { get state() { return state; }, canvas };

  function blip(freq, dur = 0.07, type = 'sine', when = 0) {
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') void audio.resume();
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.06, audio.currentTime + when);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + when + dur);
      osc.connect(gain).connect(audio.destination);
      osc.start(audio.currentTime + when);
      osc.stop(audio.currentTime + when + dur);
    } catch {
      // Sound is garnish: a browser without audio still plays.
    }
  }

  function playEvents(events) {
    for (const e of events) {
      if (e.type === 'sound') {
        if (e.name === 'combine') {
          blip(440, 0.08);
          blip(880, 0.1, 'sine', 0.08);
        } else if (e.name === 'hook') blip(300, 0.12, 'triangle');
        else if (e.name === 'win') {
          [523, 659, 784].forEach((f, i) => blip(f, 0.16, 'sine', i * 0.11));
        }
      }
    }
  }

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS.width,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toCanvas(event);
    hoverId = hitHotspot(x, y, state);
    canvas.style.cursor = hoverId || hitInventory(state, x, y) ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (event) => {
    if (state.phase === 'won') {
      resetWorld(state);
      lastDialogue = '';
      blip(660);
      return;
    }
    const { x, y } = toCanvas(event);
    const item = hitInventory(state, x, y);
    if (item) {
      playEvents(clickInventory(state, item));
      blip(660);
      return;
    }
    const hotspot = hitHotspot(x, y, state);
    if (hotspot) {
      playEvents(clickHotspot(state, hotspot));
      blip(520, 0.06);
    }
  });

  window.addEventListener('keydown', (event) => {
    const action = keyAction(event.key);
    if (!action) return;
    // On the win screen any key restarts the night, like clicking does.
    if (state.phase === 'won') {
      resetWorld(state);
      lastDialogue = '';
      blip(660);
      return;
    }
    if (action === 'deselect') {
      state.selected = null;
    } else if (action === 'restart') {
      resetWorld(state);
      lastDialogue = '';
    } else {
      playEvents(clickHotspot(state, action));
      blip(520, 0.06);
    }
  });

  let last = performance.now();
  function frame(now) {
    const t = frozenT ?? now;
    const dt = frozenT === null ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    // Pip walks toward his target.
    const dx = state.pipTarget.x - state.pip.x;
    const dy = state.pipTarget.y - state.pip.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) {
      const step = Math.min(dist, 280 * dt);
      state.pip.x += (dx / dist) * step;
      state.pip.y += (dy / dist) * step;
    }
    draw(ctx, state, t, hoverId);
    if (state.dialogue !== lastDialogue) {
      status.textContent = state.dialogue;
      lastDialogue = state.dialogue;
    }
    requestAnimationFrame(frame);
  }
  status.textContent = state.dialogue;
  requestAnimationFrame(frame);
}

if (typeof document !== 'undefined') boot();
