// Midnight Pantry — the world state machine. Pure logic, no drawing, no
// DOM: render.js paints this state, input.js feeds it clicks. Every
// function returns the events the moment produced, so the main loop can
// play sounds and announce dialogue from them.
import { LINES, PIP_HOME } from './config.js';

export function createWorld(seed = 1) {
  return {
    seed,
    phase: 'start', // 'start' | 'hooked' | 'won'
    selected: null, // null | 'spoon' | 'string' | 'line'
    inventory: ['spoon', 'string'],
    combined: false,
    jarLowered: false,
    dialogue: LINES.intro,
    clicks: 0,
    pip: { ...PIP_HOME },
    pipTarget: { ...PIP_HOME },
  };
}

function say(state, text) {
  state.dialogue = text;
  return [{ type: 'dialogue', text }];
}

// Select an inventory item. Selecting the partner of the item already
// selected combines the two into the fishing line.
export function clickInventory(state, id) {
  if (!state.inventory.includes(id)) return [];
  state.clicks++;
  if (state.selected === id) {
    state.selected = null;
    return [];
  }
  const partner = { spoon: 'string', string: 'spoon' };
  if (state.selected === partner[id] && !state.combined) {
    state.combined = true;
    state.inventory = ['line'];
    state.selected = 'line';
    return say(state, LINES.combine).concat([{ type: 'sound', name: 'combine' }]);
  }
  state.selected = id;
  const line = id === 'spoon' ? LINES.selectSpoon : id === 'string' ? LINES.selectString : LINES.selectLine;
  return say(state, line);
}

// Click a hotspot. Pip walks toward it; the puzzle advances only on the
// jar, and only with the right item selected.
export function clickHotspot(state, id) {
  state.clicks++;
  const targets = {
    jar: { x: 920, y: 300 },
    cat: { x: 430, y: 500 },
    fridge: { x: 260, y: 420 },
  };
  if (targets[id]) state.pipTarget = targets[id];

  if (id === 'cat') return say(state, LINES.cat);
  if (id === 'fridge') return say(state, LINES.fridge);
  if (id === 'jar') {
    if (state.phase === 'hooked') {
      state.phase = 'won';
      return say(state, LINES.jarWon).concat([
        { type: 'sound', name: 'win' },
        { type: 'win' },
      ]);
    }
    if (state.phase === 'won') return say(state, LINES.win);
    if (state.selected === 'line') {
      state.phase = 'hooked';
      state.jarLowered = true;
      return say(state, LINES.jarHooked).concat([{ type: 'sound', name: 'hook' }]);
    }
    if (state.selected === 'spoon') return say(state, LINES.jarSpoon);
    if (state.selected === 'string') return say(state, LINES.jarString);
    return say(state, LINES.jarHigh);
  }
  return [];
}

export function resetWorld(state) {
  const fresh = createWorld(state.seed);
  Object.assign(state, fresh);
  return state;
}
