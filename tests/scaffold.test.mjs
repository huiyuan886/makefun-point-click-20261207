import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(repo, p), 'utf8');

test('LICENSE exists and is MIT', () => {
  assert.ok(existsSync(join(repo, 'LICENSE')));
  assert.match(read('LICENSE'), /MIT License/);
});

test('README carries the three live make.fun badges, no placeholders', () => {
  const md = read('README.md');
  assert.match(md, /https:\/\/make\.fun\/badge\/best-point-and-click-game-20261206-2000\.svg/);
  assert.match(md, /https:\/\/make\.fun\/badge\/best-point-and-click-game-20261206-2000\/huiyuan886\/makefun-point-click-20261207\/rank\.svg/);
  assert.match(md, /https:\/\/make\.fun\/badge\/best-point-and-click-game-20261206-2000\/huiyuan886\/makefun-point-click-20261207\/reward\.svg/);
  assert.doesNotMatch(md, /\{owner\}|\{repo\}/);
});

test('owner claim names the payout wallet', () => {
  const owner = JSON.parse(read('.makefun/owner.json'));
  assert.equal(owner.wallet, '6h3DBhku3KZmE3oJPRQhHDf8AudQQhrc5EQcJ2iJxNso');
});

test('shots.json lists the three shots', () => {
  const shots = JSON.parse(read('shots.json'));
  assert.deepEqual(shots.map((s) => s.name), ['1-start.jpg', '2-play.jpg', '3-end.jpg']);
  assert.deepEqual(shots.map((s) => s.query), ['?shot=start&seed=1', '?shot=play&seed=1', '?shot=end&seed=1']);
});

test('vendor/makefun-game.ts is the kit copy, unchanged', () => {
  const kit = '/home/hatch/workspace/makefun-agent/projects/best-point-and-click-game-20261206-2000/best-point-and-click-game-20261206-2000-kit/starter/vendor/makefun-game.ts';
  const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
  assert.equal(sha(join(repo, 'vendor/makefun-game.ts')), sha(kit));
});
