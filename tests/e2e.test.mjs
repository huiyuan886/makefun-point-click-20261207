import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runShots } from '../scripts/shots.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const shotsDir = join(repo, 'screenshots');

test('screenshots are real renders, deterministic, within caps', { timeout: 180000 }, async () => {
  const report = await runShots({ root: repo });

  // Exactly the three deliverable shots, each a JPEG under the 256 KiB cap.
  assert.deepEqual(readdirSync(shotsDir).sort(), ['1-start.jpg', '2-play.jpg', '3-end.jpg']);
  for (const name of ['1-start.jpg', '2-play.jpg', '3-end.jpg']) {
    assert.ok(existsSync(join(shotsDir, name)), `${name} exists`);
    assert.ok(statSync(join(shotsDir, name)).size <= 262144, `${name} under 256 KiB`);
    assert.ok(report.shots[name].bytes <= 262144, `${name} report size under 256 KiB`);
    assert.equal(report.shots[name].deterministic, true, `${name} deterministic`);
  }

  // Each shot shows the right phase, with dialogue and inventory present.
  assert.equal(report.shots['1-start.jpg'].phase, 'start');
  assert.equal(report.shots['2-play.jpg'].phase, 'hooked');
  assert.equal(report.shots['3-end.jpg'].phase, 'won');
  assert.equal(report.shots['1-start.jpg'].inventory, 2);
  assert.match(report.shots['1-start.jpg'].dialogue, /Moon Cookie/);
  assert.equal(report.shots['1-start.jpg'].statusText, report.shots['1-start.jpg'].dialogue);

  // The game runs clean: no console errors, no failed requests, and no
  // request ever leaves localhost.
  assert.deepEqual(report.issues.consoleErrors, []);
  assert.deepEqual(report.issues.failedRequests, []);
  assert.deepEqual(report.issues.externalRequests, []);
});

test('clicking the whole puzzle chain wins the game', { timeout: 180000 }, async () => {
  const report = await runShots({ root: repo });
  assert.equal(report.playthrough.finalPhase, 'won');
  const phases = report.playthrough.steps.map(([, s]) => s.phase);
  assert.deepEqual(phases, ['start', 'start', 'start', 'start', 'hooked', 'won']);
  const last = report.playthrough.steps.at(-1)[1];
  assert.deepEqual(last.inventory, ['line']);
  assert.match(last.dialogue, /Moon Cookie/);
  assert.equal(report.playthrough.winKeyRestart, 'start');
});
