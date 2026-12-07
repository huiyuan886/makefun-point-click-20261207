// Midnight Pantry — screenshot + play-through driver. Pure Node standard
// library: it launches the cached headless Chromium, drives it over the
// DevTools protocol with the built-in WebSocket, and serves game/ with a
// loopback-only python http.server. No Playwright, no test helpers from
// any skill: this file is the entry's own tooling, written in-session.
//
// Usage: node scripts/shots.mjs  (from the repository root)
//   Serves game/, captures the three shots from shots.json into
//   screenshots/, plays the whole puzzle chain by clicking, and prints a
//   JSON report (console errors, failed requests, external URLs, phases).
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME =
  '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // not up yet
    }
    await sleep(200);
  }
  throw new Error(`timed out waiting for ${url}`);
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = [];
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id !== undefined && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        for (const fn of this.listeners) fn(msg.method, msg.params ?? {});
      }
    };
  }

  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });
    return new Cdp(ws);
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(fn) {
    this.listeners.push(fn);
  }

  close() {
    this.ws.close();
  }
}

async function newPage(port, url) {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t) => t.type === 'page');
  const cdp = await Cdp.connect(page.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Log.enable');
  const issues = { consoleErrors: [], failedRequests: [], requests: [] };
  cdp.on((method, params) => {
    if (method === 'Runtime.exceptionThrown') {
      issues.consoleErrors.push(params.exceptionDetails?.text ?? 'exception');
    } else if (method === 'Runtime.consoleAPICalled' && params.type === 'error') {
      issues.consoleErrors.push(params.args?.map((a) => a.value ?? a.description ?? '').join(' '));
    } else if (method === 'Log.entryAdded' && params.entry?.level === 'error') {
      issues.consoleErrors.push(params.entry.text);
    } else if (method === 'Network.loadingFailed') {
      issues.failedRequests.push(params.errorText);
    } else if (method === 'Network.requestWillBeSent') {
      issues.requests.push(params.request.url);
    }
  });
  await cdp.send('Page.navigate', { url });
  await sleep(1200);
  return { cdp, issues };
}

async function evalJs(cdp, expression) {
  const res = await cdp.send('Runtime.evaluate', { expression, returnByValue: true });
  if (res.exceptionDetails) throw new Error('evaluate failed: ' + JSON.stringify(res.exceptionDetails));
  return res.result.value;
}

async function shotPng(cdp) {
  const res = await cdp.send('Page.captureScreenshot', { format: 'png' });
  return Buffer.from(res.data, 'base64');
}

async function shotJpeg(cdp, quality = 85) {
  const res = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality });
  return Buffer.from(res.data, 'base64');
}

export async function runShots({ root = ROOT } = {}) {
  const gameDir = join(root, 'game');
  const shotsDir = join(root, 'screenshots');
  mkdirSync(shotsDir, { recursive: true });
  const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));

  const server = spawn('python3', ['-m', 'http.server', '8123', '--bind', '127.0.0.1', '--directory', gameDir], {
    stdio: 'ignore',
  });
  const chrome = spawn(CHROME, [
    '--headless',
    '--no-sandbox',
    '--disable-gpu',
    '--window-size=1280,720',
    '--remote-debugging-port=9223',
    'about:blank',
  ], { stdio: 'ignore' });
  const report = { shots: {}, playthrough: {}, issues: { consoleErrors: [], failedRequests: [], requests: [] } };
  try {
    await waitFor('http://127.0.0.1:8123/index.html');
    await waitFor('http://127.0.0.1:9223/json/version');

    for (const shot of shots) {
      const { cdp, issues } = await newPage(9223, `http://127.0.0.1:8123/${shot.query}`);
      const jpg = await shotJpeg(cdp);
      writeFileSync(join(shotsDir, shot.name), jpg);
      // Determinism: the same shot captured twice must be byte-identical.
      const png1 = await shotPng(cdp);
      const png2 = await shotPng(cdp);
      const probe = await evalJs(
        cdp,
        'window.__midnightPantry ? { phase: window.__midnightPantry.state.phase, inventory: window.__midnightPantry.state.inventory.length, dialogue: window.__midnightPantry.state.dialogue, statusText: document.getElementById("status").textContent } : "missing"',
      );
      report.shots[shot.name] = {
        bytes: jpg.length,
        deterministic: png1.equals(png2),
        ...probe,
      };
      report.issues.consoleErrors.push(...issues.consoleErrors);
      report.issues.failedRequests.push(...issues.failedRequests);
      report.issues.requests.push(...issues.requests);
      cdp.close();
    }

    // Interactive play-through: click the whole puzzle chain.
    const { cdp, issues } = await newPage(9223, 'http://127.0.0.1:8123/');
    const click = (x, y) =>
      evalJs(
        cdp,
        `(() => { const c = document.getElementById('game'); const r = c.getBoundingClientRect(); c.dispatchEvent(new MouseEvent('click', { clientX: r.left + ${x}, clientY: r.top + ${y}, bubbles: true })); const s = window.__midnightPantry.state; return { phase: s.phase, dialogue: s.dialogue, inventory: s.inventory }; })()`,
      );
    const steps = [];
    steps.push(['jar', await click(975, 176)]);
    steps.push(['spoon', await click(78, 660)]);
    steps.push(['jar+spoon', await click(975, 176)]);
    // String is clicked while the spoon is selected, so this combines
    // the two into the fishing line (already selected afterwards).
    steps.push(['string=combine', await click(166, 660)]);
    steps.push(['jar+line', await click(975, 176)]);
    // The jar is lowered now: the win click must land on the jar the
    // player actually sees, not the empty shelf spot.
    steps.push(['jar=win', await click(976, 456)]);
    const finalPhase = await evalJs(cdp, 'window.__midnightPantry.state.phase');
    const winJpg = await shotJpeg(cdp);
    // The play-through capture is a check artifact only: it lives in /tmp
    // so screenshots/ holds exactly the three deliverable shots.
    const { tmpdir } = await import('node:os');
    writeFileSync(join(tmpdir(), 'midnight-pantry-playthrough-win.jpg'), winJpg);
    // A key on the win screen restarts the night, like clicking does.
    const winKeyRestart = await evalJs(
      cdp,
      `(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true })); return window.__midnightPantry.state.phase; })()`,
    );
    report.playthrough = { steps, finalPhase, winKeyRestart, winShotBytes: winJpg.length };
    report.issues.consoleErrors.push(...issues.consoleErrors);
    report.issues.failedRequests.push(...issues.failedRequests);
    report.issues.requests.push(...issues.requests);
    cdp.close();
  } finally {
    server.kill();
    chrome.kill();
  }
  report.issues.requests = [...new Set(report.issues.requests)];
  report.issues.externalRequests = report.issues.requests.filter((u) => !u.startsWith('http://127.0.0.1:8123'));
  return report;
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  runShots()
    .then((r) => {
      console.log(JSON.stringify(r, null, 2));
    })
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
