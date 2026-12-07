// Midnight Pantry — hit-testing and keyboard mapping. Pure functions over
// the rects config.js and render.js define, so the game logic and the
// painting can never disagree about where a thing is.
import { HOTSPOTS, JAR_LOWERED } from './config.js';
import { inventoryRects } from './render.js';

export function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

// When the jar is lowered, it is hit-tested where it hangs, not where it
// sat on the shelf: the shelf spot is empty by then.
export function hitHotspot(x, y, state = null) {
  const rects = { ...HOTSPOTS };
  if (state?.jarLowered) rects.jar = { ...JAR_LOWERED, label: HOTSPOTS.jar.label };
  for (const [id, r] of Object.entries(rects)) {
    if (inRect(x, y, r)) return id;
  }
  return null;
}

export function hitInventory(state, x, y) {
  for (const r of inventoryRects(state)) {
    if (inRect(x, y, r)) return r.id;
  }
  return null;
}

// Keyboard: 1/2/3 jump to the hotspots, Esc clears the selection,
// R restarts the night.
export function keyAction(key) {
  if (key === '1') return 'jar';
  if (key === '2') return 'cat';
  if (key === '3') return 'fridge';
  if (key === 'Escape') return 'deselect';
  if (key === 'r' || key === 'R') return 'restart';
  return null;
}
