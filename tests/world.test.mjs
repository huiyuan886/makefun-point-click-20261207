import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, clickHotspot, clickInventory } from '../game/src/world.js';

test('fresh world: start phase, spoon + string, intro dialogue', () => {
  const w = createWorld(1);
  assert.equal(w.phase, 'start');
  assert.deepEqual(w.inventory, ['spoon', 'string']);
  assert.equal(w.selected, null);
  assert.equal(w.combined, false);
  assert.match(w.dialogue, /Moon Cookie/);
});

test('jar with nothing selected: too high', () => {
  const w = createWorld(1);
  clickHotspot(w, 'jar');
  assert.equal(w.phase, 'start');
  assert.match(w.dialogue, /too high/i);
});

test('spoon selected, jar: too short', () => {
  const w = createWorld(1);
  clickInventory(w, 'spoon');
  assert.equal(w.selected, 'spoon');
  clickHotspot(w, 'jar');
  assert.equal(w.phase, 'start');
  assert.match(w.dialogue, /too short/i);
});

test('string then spoon combines into a fishing line', () => {
  const w = createWorld(1);
  clickInventory(w, 'string');
  clickInventory(w, 'spoon');
  assert.equal(w.combined, true);
  assert.deepEqual(w.inventory, ['line']);
  assert.equal(w.selected, 'line');
  assert.match(w.dialogue, /fishing line/i);
});

test('spoon then string also combines', () => {
  const w = createWorld(1);
  clickInventory(w, 'spoon');
  clickInventory(w, 'string');
  assert.equal(w.combined, true);
  assert.deepEqual(w.inventory, ['line']);
});

test('line on jar hooks it down, jar again wins', () => {
  const w = createWorld(1);
  clickInventory(w, 'string');
  clickInventory(w, 'spoon');
  clickHotspot(w, 'jar');
  assert.equal(w.phase, 'hooked');
  assert.equal(w.jarLowered, true);
  const ev = clickHotspot(w, 'jar');
  assert.equal(w.phase, 'won');
  assert.match(w.dialogue, /Moon Cookie/);
  assert.ok(ev.some((e) => e.type === 'win'));
});

test('cat click warns and changes nothing', () => {
  const w = createWorld(1);
  clickHotspot(w, 'cat');
  assert.equal(w.phase, 'start');
  assert.match(w.dialogue, /Shh/i);
});

test('fridge click is flavour only', () => {
  const w = createWorld(1);
  clickHotspot(w, 'fridge');
  assert.equal(w.phase, 'start');
  assert.match(w.dialogue, /leftover/i);
});

test('seeded world is deterministic', () => {
  assert.equal(JSON.stringify(createWorld(1)), JSON.stringify(createWorld(1)));
  assert.notEqual(JSON.stringify(createWorld(1)), JSON.stringify(createWorld(2)));
});

test('clicking an item not held does not count', () => {
  const w = createWorld(1);
  assert.deepEqual(clickInventory(w, 'line'), []);
  assert.equal(w.clicks, 0);
});
