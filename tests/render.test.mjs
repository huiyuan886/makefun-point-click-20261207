import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draw } from '../game/src/render.js';
import { createWorld, clickHotspot, clickInventory } from '../game/src/world.js';

// A recording stand-in for CanvasRenderingContext2D: any method call is
// recorded, any property set is recorded, measureText returns a stub.
function stubCtx() {
  const calls = [];
  const target = {
    canvas: { width: 1280, height: 720 },
    measureText: (s) => ({ width: s.length * 8 }),
    createLinearGradient: () => ({ addColorStop() {} }),
  };
  return {
    calls,
    ctx: new Proxy(target, {
      get(t, prop) {
        if (prop in t) return t[prop];
        return (...args) => {
          calls.push([prop, ...args]);
          return undefined;
        };
      },
      set(t, prop, value) {
        calls.push(['set:' + prop, value]);
        t[prop] = value;
        return true;
      },
    }),
  };
}

const texts = (calls) => calls.filter((c) => c[0] === 'fillText').map((c) => String(c[1]));

test('start scene draws sky, jar, cat, fridge, Pip, inventory and dialogue', () => {
  const { calls, ctx } = stubCtx();
  draw(ctx, createWorld(1), 0, null);
  const t = texts(calls).join(' ');
  assert.match(t, /Midnight Pantry/);
  assert.match(t, /Moon Cookie/);
  assert.match(t, /spoon|String/i);
  // Dialogue bar text is drawn.
  assert.ok(calls.some((c) => c[0] === 'fillText' && String(c[1]).length > 20));
  // Something was painted for the scene (many fillRect/arc calls).
  assert.ok(calls.filter((c) => c[0] === 'fillRect' || c[0] === 'arc').length > 20);
});

test('win state draws the win overlay', () => {
  const { calls, ctx } = stubCtx();
  const w = createWorld(1);
  clickInventory(w, 'string');
  clickInventory(w, 'spoon');
  clickHotspot(w, 'jar');
  clickHotspot(w, 'jar');
  draw(ctx, w, 0, null);
  const t = texts(calls).join(' ');
  assert.match(t, /Moon Cookie!/);
  assert.match(t, /Play again/i);
});

test('hover draws a glow and labels the hovered hotspot', () => {
  const plain = stubCtx();
  draw(plain.ctx, createWorld(1), 0, null);
  const hovered = stubCtx();
  draw(hovered.ctx, createWorld(1), 0, 'jar');
  // The hotspot label is drawn only for the hovered hotspot.
  const hasLabel = (calls) => calls.some((c) => c[0] === 'fillText' && c[1] === 'Cookie jar');
  assert.equal(hasLabel(plain.calls), false);
  assert.equal(hasLabel(hovered.calls), true);
});
