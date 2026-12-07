import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hitHotspot, hitInventory, keyAction } from '../game/src/input.js';
import { stateFromQuery, presetWorld } from '../game/src/main.js';
import { createWorld } from '../game/src/world.js';

test('stateFromQuery parses shot and seed', () => {
  assert.deepEqual(stateFromQuery('?shot=play&seed=1'), { shot: 'play', seed: 1 });
  assert.deepEqual(stateFromQuery('?shot=end'), { shot: 'end', seed: 1 });
  assert.deepEqual(stateFromQuery('?shot=start&seed=7'), { shot: 'start', seed: 7 });
  assert.deepEqual(stateFromQuery(''), { shot: 'start', seed: 1 });
  assert.deepEqual(stateFromQuery('?shot=bogus'), { shot: 'start', seed: 1 });
});

test('presetWorld builds each shot state', () => {
  const start = presetWorld('start', 1);
  assert.equal(start.phase, 'start');
  assert.deepEqual(start.inventory, ['spoon', 'string']);

  const play = presetWorld('play', 1);
  assert.equal(play.phase, 'hooked');
  assert.equal(play.jarLowered, true);
  assert.deepEqual(play.inventory, ['line']);

  const end = presetWorld('end', 1);
  assert.equal(end.phase, 'won');
  assert.equal(end.jarLowered, true);
});

test('keyAction maps keys', () => {
  assert.equal(keyAction('1'), 'jar');
  assert.equal(keyAction('2'), 'cat');
  assert.equal(keyAction('3'), 'fridge');
  assert.equal(keyAction('Escape'), 'deselect');
  assert.equal(keyAction('r'), 'restart');
  assert.equal(keyAction('R'), 'restart');
  assert.equal(keyAction('x'), null);
});

test('hitHotspot finds the jar rect, misses elsewhere', () => {
  assert.equal(hitHotspot(950, 150), 'jar');
  assert.equal(hitHotspot(600, 460), 'cat');
  assert.equal(hitHotspot(150, 300), 'fridge');
  assert.equal(hitHotspot(640, 100), null);
});

test('hitHotspot follows the lowered jar', () => {
  const lowered = { jarLowered: true };
  // The visible lowered jar is clickable…
  assert.equal(hitHotspot(976, 456, lowered), 'jar');
  // …and the now-empty shelf spot is not.
  assert.equal(hitHotspot(950, 150, lowered), null);
  // Without state, the shelf rect still works as before.
  assert.equal(hitHotspot(950, 150), 'jar');
});

test('hitInventory finds the first slot', () => {
  const w = createWorld(1);
  assert.equal(hitInventory(w, 60, 660), 'spoon');
  assert.equal(hitInventory(w, 150, 660), 'string');
  assert.equal(hitInventory(w, 600, 660), null);
});
