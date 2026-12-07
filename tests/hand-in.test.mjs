import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, existsSync, mkdtempSync, rmSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');

function treeHash(dir) {
  // sha256 over sorted (path, bytes) pairs: a byte-identical tree check.
  const files = [];
  const walk = (d, rel = '') => {
    for (const e of readdirSync(join(d, rel), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(d, p);
      else if (e.isFile()) files.push(p);
    }
  };
  walk(dir);
  const h = createHash('sha256');
  for (const f of files) {
    h.update(f);
    h.update(readFileSync(join(dir, f)));
  }
  return h.digest('hex');
}

function runMainTs(outDir) {
  execFileSync('node', ['main.ts'], {
    cwd: repo,
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir },
    stdio: 'pipe',
  });
}

test('main.ts writes the dossier and is deterministic across two runs', { timeout: 60000 }, () => {
  const out1 = mkdtempSync(join(tmpdir(), 'pantry-out1-'));
  const out2 = mkdtempSync(join(tmpdir(), 'pantry-out2-'));
  try {
    runMainTs(out1);
    runMainTs(out2);
    for (const out of [out1, out2]) {
      assert.ok(existsSync(join(out, 'dossier.json')), 'dossier.json written');
      const dossier = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8'));
      assert.ok(JSON.stringify(dossier).includes('index.html'), 'dossier lists index.html');
      assert.ok(existsSync(join(out, 'game', 'index.html')), 'game/ copied');
      assert.ok(existsSync(join(out, 'screenshots', '1-start.jpg')), 'screenshots/ copied');
    }
    assert.equal(treeHash(out1), treeHash(out2), 'two runs are byte-identical');
  } finally {
    rmSync(out1, { recursive: true, force: true });
    rmSync(out2, { recursive: true, force: true });
  }
});

test('serve.ts serves game/ on loopback with the right MIME types', { timeout: 30000 }, async () => {
  const port = 18765;
  const server = spawn('node', ['serve.ts', '--port', String(port)], { cwd: repo, stdio: 'ignore' });
  try {
    const start = Date.now();
    let up = false;
    while (Date.now() - start < 10000) {
      try {
        const res = await fetch(`http://127.0.0.1:${port}/`);
        if (res.ok) {
          up = true;
          break;
        }
      } catch {
        // not up yet
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    assert.ok(up, 'server came up');
    const html = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(html.headers.get('content-type'), 'text/html; charset=utf-8');
    assert.match(await html.text(), /Midnight Pantry/);
    const js = await fetch(`http://127.0.0.1:${port}/src/main.js`);
    assert.equal(js.headers.get('content-type'), 'text/javascript; charset=utf-8');
    const missing = await fetch(`http://127.0.0.1:${port}/nope.js`);
    assert.equal(missing.status, 404);
    const escape = await fetch(`http://127.0.0.1:${port}/..%2f..%2fetc%2fpasswd`);
    assert.ok([400, 403, 404].includes(escape.status), 'path traversal refused');
  } finally {
    server.kill();
  }
});
