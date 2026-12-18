import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { gameUrl } from './game-url.mjs';

const executable = process.env.IAR_VISUAL_BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const origin = gameUrl(process.argv[2] ?? 'http://127.0.0.1:5194/');

const tempRoot = await realpath(tmpdir());
const profile = await mkdtemp(join(tempRoot, 'iar-visual-ph04-a05-'));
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

  async function clickSelector(selector) {
    const pt = await evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el || el.disabled) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
    assert.ok(pt, `Missing clickable element: ${selector}`);
    await page('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt.x, y: pt.y });
    await page('Input.dispatchMouseEvent', { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
    await page('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
  }

  async function finishDialogue() {
    for (let i = 0; i < 10; i++) {
      if (!(await evaluate('Boolean(document.querySelector(".dialogue-line"))'))) return;
      await clickSelector('.dialogue-line');
      await delay(30);
      if (await evaluate('Boolean(document.querySelector(".dialogue-line"))')) {
        await clickSelector('.dialogue-line');
        await delay(30);
      }
    }
    assert.fail('Dialogue did not finish');
  }

  async function verifyVerdictBoxFit(verdict) {
    const fit = await evaluate(`(() => {
      const paper = document.querySelector('.paper-document');
      const box = document.querySelector('.document-determination');
      const label = document.querySelector('.document-determination-label');
      const seal = document.querySelector('.document-verdict-${verdict}');
      if (!paper || !box || !label || !seal) return { ok: false, reason: 'missing element' };
      const br = box.getBoundingClientRect();
      const lr = label.getBoundingClientRect();
      const sr = seal.getBoundingClientRect();
      return {
        ok: true,
        insideLeft: sr.left >= br.left + 1,
        insideRight: sr.right <= br.right - 1,
        insideTop: sr.top >= br.top + 1,
        insideBottom: sr.bottom <= br.bottom - 1,
        belowLabel: sr.top >= lr.bottom - 1,
        noPaperScroll: paper.scrollHeight <= paper.clientHeight + 1,
      };
    })()`);
    assert.equal(fit.ok, true);
    assert.equal(fit.insideLeft, true, `${verdict} seal clipped left`);
    assert.equal(fit.insideRight, true, `${verdict} seal clipped right`);
    assert.equal(fit.insideTop, true, `${verdict} seal clipped top`);
    assert.equal(fit.insideBottom, true, `${verdict} seal clipped bottom`);
    assert.equal(fit.belowLabel, true, `${verdict} seal overlaps heading`);
    assert.equal(fit.noPaperScroll, true, `${verdict} caused paper scroll`);
  }

  await page('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await page('Page.navigate', { url: origin });

  // Case 01 (Mara): Call -> idle neutral awaiting_introduction -> click subject -> intro -> investigation -> Approve -> awaiting_verdict_close -> manual close -> reaction -> departure
  await until('document.querySelector("button[aria-label=\\"Call subject\\"]")?.disabled === false');
  await clickSelector('button[aria-label="Call subject"]');
  await until('document.querySelector(\'[data-phase="awaiting_introduction"]\')');

  // Verify idle neutral, no dialogue, no question menu, no visible hitbox outline
  assert.equal(await evaluate('document.querySelector(".dialogue-line")'), null);
  assert.equal(await evaluate('document.querySelector(".question-panel")'), null);
  const hotspotStyle = await evaluate(`(() => {
    const hs = document.querySelector('.subject-hotspot');
    const cs = getComputedStyle(hs);
    return { border: cs.borderTopWidth, outlineStyle: cs.outlineStyle };
  })()`);
  assert.equal(hotspotStyle.border, '0px');
  assert.equal(hotspotStyle.outlineStyle, 'none');

  await clickSelector('.subject-hotspot');
  await until('document.querySelector(\'[data-phase="introduction"]\') && document.querySelector(".dialogue-line")');
  await finishDialogue();
  await until('document.querySelector(\'[data-phase="investigation"]\')');

  // Clicking subject after intro opens generic question menu
  await clickSelector('.subject-hotspot');
  await until('document.querySelector(".question-panel")');
  await clickSelector('button[aria-label="Close questions"]');
  await until('!document.querySelector(".question-panel")');

  // Stamp APPROVED -> waits indefinitely in awaiting_verdict_close with document open
  await clickSelector('button[aria-label="Pick up Approve stamp"]');
  await until('document.querySelector(".document-determination-target")');
  await clickSelector('.document-determination-target');
  await until('document.querySelector(\'[data-phase="awaiting_verdict_close"]\') && document.querySelector(".document-verdict-approved")');
  await delay(650);
  assert.equal(await evaluate('document.querySelector(\'[data-phase="awaiting_verdict_close"]\') !== null'), true);
  assert.equal(await evaluate('document.querySelector(".desk-overlay-documents[open]") !== null'), true);
  assert.equal(await evaluate('document.querySelector(".dialogue-line")'), null);
  await verifyVerdictBoxFit('approved');

  // Manual close triggers subject_reaction -> departure -> awaiting_call
  await clickSelector('button[aria-label="Close inspection"]');
  await until('document.querySelector(\'[data-phase="subject_reaction"]\') && document.querySelector(".dialogue-line")');
  await finishDialogue();
  await until('document.querySelector(\'[data-phase="awaiting_call"]\')');

  // Case 02 (Elias): Call -> awaiting_introduction -> click subject -> intro -> Terminate -> awaiting_verdict_close -> manual close -> reaction -> departure
  await clickSelector('button[aria-label="Call subject"]');
  await until('document.querySelector(\'[data-phase="awaiting_introduction"]\')');
  await clickSelector('.subject-hotspot');
  await until('document.querySelector(\'[data-phase="introduction"]\') && document.querySelector(".dialogue-line")');
  await finishDialogue();
  await until('document.querySelector(\'[data-phase="investigation"]\')');

  await clickSelector('button[aria-label="Pick up Terminate stamp"]');
  await until('document.querySelector(".document-determination-target")');
  await clickSelector('.document-determination-target');
  await until('document.querySelector(\'[data-phase="awaiting_verdict_close"]\') && document.querySelector(".document-verdict-terminated")');
  await delay(650);
  assert.equal(await evaluate('document.querySelector(\'[data-phase="awaiting_verdict_close"]\') !== null'), true);
  await verifyVerdictBoxFit('terminated');

  await clickSelector('button[aria-label="Close inspection"]');
  await until('document.querySelector(\'[data-phase="subject_reaction"]\') && document.querySelector(".dialogue-line")');
  await finishDialogue();
  await until('document.querySelector(\'[data-phase="awaiting_call"]\')');

  console.log('PASS PH04-A05 player-controlled pacing & HRA verdict box verification');
} finally {
  socket?.close();
  browser.kill();
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
