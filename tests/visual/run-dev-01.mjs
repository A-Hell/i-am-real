import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { gameUrl } from './game-url.mjs';

const executable = process.env.IAR_VISUAL_BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const origin = gameUrl(process.argv[2] ?? 'http://127.0.0.1:5195/');

const tempRoot = await realpath(tmpdir());
const profile = await mkdtemp(join(tempRoot, 'iar-dev-01-'));
const browser = spawn(executable, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
], { stdio: 'ignore', windowsHide: true });

async function debuggerUrl() {
  for (let attempt = 0; attempt < 80; attempt++) {
    const address = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '');
    const [port, path] = address.trim().split(/\r?\n/);
    if (port && path) return `ws://127.0.0.1:${port}${path}`;
    await delay(100);
  }
  throw new Error('Chromium did not expose its DevTools port');
}

let socket;
try {
  socket = new WebSocket(await debuggerUrl());
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  socket.addEventListener('message', event => {
    const { id, result, error } = JSON.parse(event.data);
    const call = pending.get(id);
    if (!call) return;
    pending.delete(id);
    clearTimeout(call.timer);
    if (error) call.reject(new Error(error.message));
    else call.resolve(result);
  });
  function send(method, params = {}, sessionId) {
    return new Promise((resolve, reject) => {
      const id = ++nextId;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`DevTools timed out on ${method}`));
      }, 20000);
      pending.set(id, { resolve, reject, timer });
      socket.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }));
    });
  }

  const { targetInfos } = await send('Target.getTargets');
  const pageTarget = targetInfos.find(t => t.type === 'page');
  const { sessionId } = await send('Target.attachToTarget', { targetId: pageTarget.targetId, flatten: true });
  const page = (method, params) => send(method, params, sessionId);
  await page('Page.enable');
  await page('Runtime.enable');

  async function evaluate(expression) {
    const res = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text);
    return res.result.value;
  }

  async function until(expression, timeoutMs = 8000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      try {
        if (await evaluate(`Boolean(${expression})`)) return;
      } catch (err) {
        if (!/context/i.test(err.message)) throw err;
      }
      await delay(40);
    }
    throw new Error(`Timed out waiting for: ${expression}`);
  }

  async function clickSelector(selector, textIncludes) {
    const pt = await evaluate(`(() => {
      const els = [...document.querySelectorAll(${JSON.stringify(selector)})];
      const el = els.find(e => !e.disabled && (${textIncludes === undefined ? 'true' : `e.textContent.includes(${JSON.stringify(textIncludes)})`}));
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
    assert.ok(pt, `Missing clickable element: ${selector} ${textIncludes ?? ''}`);
    await page('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt.x, y: pt.y });
    await page('Input.dispatchMouseEvent', { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
    await page('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
  }

  async function pressF2() {
    await page('Input.dispatchKeyEvent', {
      type: 'rawKeyDown',
      key: 'F2',
      code: 'F2',
      windowsVirtualKeyCode: 113,
      nativeVirtualKeyCode: 113,
    });
    await page('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: 'F2',
      code: 'F2',
      windowsVirtualKeyCode: 113,
      nativeVirtualKeyCode: 113,
    });
  }

  await page('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await page('Page.navigate', { url: origin });
  await until('document.querySelector("button[aria-label=\\"Call subject\\"]")?.disabled === false');
  await delay(250);

  // Toggle F2 open -> check 11 subjects
  assert.equal(await evaluate('document.querySelector("[data-dev-panel]")'), null);
  await pressF2();
  await until('document.querySelector("[data-dev-panel]")');
  const options = await evaluate('[...document.querySelectorAll("select[aria-label=\\"Select subject\\"] option")].map(o => o.value)');
  assert.deepEqual(options, ['mara', 'elias', 'walter', 'nora', 'victor', 'daniel', 'adrian', 'clara', 'simon', 'rajiv', 'hayes']);

  // Load Daniel (case 6/11) -> awaiting_call -> call -> open documents -> Restart current case cancels overlay
  await evaluate(`(() => {
    const sel = document.querySelector('select[aria-label="Select subject"]');
    const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
    setter.call(sel, 'daniel');
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await clickSelector('[data-dev-panel] button', 'Load selected subject');
  await until('document.querySelector("[data-dev-panel]").textContent.includes("case: 6/11")');
  await until('document.querySelector(\'[data-phase="awaiting_call"]\')');

  await clickSelector('button[aria-label="Call subject"]');
  await until('document.querySelector(\'[data-phase="awaiting_introduction"]\')');
  await clickSelector('.subject-hotspot');
  await until('document.querySelector(".dialogue-line")');
  // Finish intro
  for (let i = 0; i < 6; i++) {
    if (!(await evaluate('Boolean(document.querySelector(".dialogue-line"))'))) break;
    await clickSelector('.dialogue-line');
    await delay(30);
    if (await evaluate('Boolean(document.querySelector(".dialogue-line"))')) {
      await clickSelector('.dialogue-line');
      await delay(30);
    }
  }
  await until('document.querySelector(\'[data-phase="investigation"]\')');

  // Spend 1 inquiry then reset balance to 5
  await clickSelector('.subject-hotspot');
  await until('document.querySelector(".question-categories")');
  await clickSelector('.question-categories button', 'Identity');
  await until('document.querySelector(".question-options button")');
  await clickSelector('.question-options button', 'Where do you live?');
  await until('document.querySelector(".dialogue-line")');
  for (let i = 0; i < 6; i++) {
    if (!(await evaluate('Boolean(document.querySelector(".dialogue-line"))'))) break;
    await clickSelector('.dialogue-line');
    await delay(30);
    if (await evaluate('Boolean(document.querySelector(".dialogue-line"))')) {
      await clickSelector('.dialogue-line');
      await delay(30);
    }
  }
  await until('document.querySelector(".inquiry-count")?.textContent.includes("4 / 5")');
  await clickSelector('[data-dev-panel] button', 'Reset inquiry balance (5)');
  await until('document.querySelector(".inquiry-count")?.textContent.includes("5 / 5")');

  // Restart current case closes question panel and returns to case 6/11 awaiting_call
  await clickSelector('[data-dev-panel] button', 'Restart current case');
  await until('document.querySelector(\'[data-phase="awaiting_call"]\')');
  assert.equal(await evaluate('document.querySelector(".question-panel")'), null);

  // Jump to Normal & Hidden ending states
  await clickSelector('[data-dev-panel] button', 'Jump: Normal ending (credits)');
  await until('document.querySelector(\'[data-phase="ending_credits"]\')');
  await clickSelector('[data-dev-panel] button', 'Jump: Hidden ending (finale)');
  await until('document.querySelector(\'[data-phase="hidden_ending_finale"]\')');

  // Toggle F2 closed
  await pressF2();
  await until('!document.querySelector("[data-dev-panel]")');

  console.log('PASS DEV-01 F2 developer panel & state jump verification');
} finally {
  socket?.close();
  browser.kill();
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
