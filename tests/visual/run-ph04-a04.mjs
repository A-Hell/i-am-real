import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { gameUrl } from './game-url.mjs';

const executable = process.env.IAR_VISUAL_BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const origin = gameUrl(process.argv[2] ?? 'http://127.0.0.1:5193/');

const tempRoot = await realpath(tmpdir());
const profile = await mkdtemp(join(tempRoot, 'iar-visual-ph04-a04-'));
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

  async function clickAt(x, y) {
    await page('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await page('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await page('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }

  async function clickSelector(selector) {
    const pt = await evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el || el.disabled) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
    assert.ok(pt, `Missing clickable element: ${selector}`);
    await clickAt(pt.x, pt.y);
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

  // Test across standard 1920x1080, scaled 1366x768, and letterboxed 1280x960 viewports
  for (const [w, h] of [[1920, 1080], [1366, 768], [1280, 960]]) {
    await page('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await page('Page.navigate', { url: origin });
    await until('document.querySelector("button[aria-label=\\"Call subject\\"]")?.disabled === false');
    await clickSelector('button[aria-label="Call subject"]');
    await until('document.querySelector(".dialogue-line")');
    await finishDialogue();
    await until('document.querySelector(\'[data-phase="investigation"]\')');

    // Measure desk stamp rect before pickup
    const deskRect = await evaluate(`(() => {
      const btn = document.querySelector('button[aria-label="Pick up Approve stamp"]');
      const prop = btn?.closest('.desk-prop');
      if (!prop) return null;
      const r = prop.getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    })()`);
    assert.ok(deskRect && deskRect.width > 20 && deskRect.height > 20, `Invalid desk stamp rect at ${w}x${h}`);

    // Grab off-center (28% width, 34% height)
    const grabX = deskRect.left + deskRect.width * 0.28;
    const grabY = deskRect.top + deskRect.height * 0.34;
    await clickAt(grabX, grabY);
    await until('document.querySelector(".held-stamp-cursor[data-continuous=\\"true\\"]")');

    const heldInitial = await evaluate(`(() => {
      const el = document.querySelector('.held-stamp-cursor');
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return { left: r.left, top: r.top, width: r.width, height: r.height, transform: cs.transform };
    })()`);

    assert.ok(Math.abs(heldInitial.left - deskRect.left) <= 1.5, `Initial left snap at ${w}x${h}: ${heldInitial.left} vs ${deskRect.left}`);
    assert.ok(Math.abs(heldInitial.top - deskRect.top) <= 1.5, `Initial top snap at ${w}x${h}: ${heldInitial.top} vs ${deskRect.top}`);
    assert.ok(Math.abs(heldInitial.width - deskRect.width) <= 1.5, `Initial width mismatch at ${w}x${h}`);
    assert.ok(Math.abs(heldInitial.height - deskRect.height) <= 1.5, `Initial height mismatch at ${w}x${h}`);
    assert.equal(heldInitial.transform, 'none', `Expected 0deg orientation at ${w}x${h}`);

    // Move pointer by (+120, -90) and verify grab offset preserved
    await page('Input.dispatchMouseEvent', { type: 'mouseMoved', x: grabX + 120, y: grabY - 90 });
    await delay(40);
    const heldMoved = await evaluate(`(() => {
      const r = document.querySelector('.held-stamp-cursor').getBoundingClientRect();
      return { left: r.left, top: r.top };
    })()`);
    assert.ok(Math.abs(heldMoved.left - (deskRect.left + 120)) <= 1.5, `Moved left mismatch at ${w}x${h}`);
    assert.ok(Math.abs(heldMoved.top - (deskRect.top - 90)) <= 1.5, `Moved top mismatch at ${w}x${h}`);

    // Cancel held stamp via Escape
    await page('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
    await page('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' });
    await until('!document.querySelector(".held-stamp-cursor")');
    await clickSelector('button[aria-label="Close inspection"]');
    await until('!document.querySelector("dialog[open]")');
  }

  // Verify navigation & close control styling + hit sizes + >=12px clearance at 1920x1080, 1366x768, 1280x720
  for (const [w, h] of [[1920, 1080], [1366, 768], [1280, 720]]) {
    await page('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await clickSelector('button[aria-label="Inspect documents"]');
    await until('document.querySelector(".desk-overlay-documents[open]")');
    const docControls = await evaluate(`(() => {
      const dialog = document.querySelector('.desk-overlay-documents');
      const paper = document.querySelector('.paper-document');
      const close = document.querySelector('.desk-overlay-documents .inspection-close');
      const prev = document.querySelector('.desk-overlay-documents .inspection-prev');
      const next = document.querySelector('.desk-overlay-documents .inspection-next');
      const dr = dialog.getBoundingClientRect();
      const pr = paper.getBoundingClientRect();
      const cr = close.getBoundingClientRect();
      const pvr = prev.getBoundingClientRect();
      const nr = next.getBoundingClientRect();
      const cSvg = close.querySelector('svg').getBoundingClientRect();
      const nSvg = next.querySelector('svg').getBoundingClientRect();
      const cStyle = getComputedStyle(close);
      const nStyle = getComputedStyle(next);
      return {
        closeColor: cStyle.color,
        nextColor: nStyle.color,
        closeBg: cStyle.backgroundColor,
        nextBg: nStyle.backgroundColor,
        closeBorder: cStyle.borderTopWidth,
        nextBorder: nStyle.borderTopWidth,
        closeHit: [cr.width, cr.height],
        nextHit: [nr.width, nr.height],
        closeIcon: [cSvg.width, cSvg.height],
        nextIcon: [nSvg.width, nSvg.height],
        topClearance: pr.top - pvr.bottom,
        bottomClearance: nr.top - pr.bottom,
        centerOffset: Math.abs((pr.left + pr.width / 2) - (dr.left + dr.width / 2)),
      };
    })()`);
    assert.equal(docControls.closeColor, 'rgb(233, 217, 181)');
    assert.equal(docControls.nextColor, 'rgb(233, 217, 181)');
    assert.equal(docControls.closeBg, 'rgba(0, 0, 0, 0)');
    assert.equal(docControls.nextBg, 'rgba(0, 0, 0, 0)');
    assert.equal(docControls.closeBorder, '0px');
    assert.equal(docControls.nextBorder, '0px');
    assert.ok(docControls.closeHit[0] >= 44 && docControls.closeHit[1] >= 44);
    assert.ok(docControls.nextHit[0] >= 44 && docControls.nextHit[1] >= 44);
    assert.ok(docControls.closeIcon[0] >= 26 && docControls.closeIcon[0] <= 34);
    assert.ok(docControls.nextIcon[0] >= 26 && docControls.nextIcon[0] <= 34);
    assert.ok(docControls.topClearance >= 12, `Top clearance < 12px at ${w}x${h}: ${docControls.topClearance}`);
    assert.ok(docControls.bottomClearance >= 12, `Bottom clearance < 12px at ${w}x${h}: ${docControls.bottomClearance}`);
    assert.ok(docControls.centerOffset <= 2, `Document not centered at ${w}x${h}: ${docControls.centerOffset}`);
    await clickSelector('button[aria-label="Close inspection"]');
    await until('!document.querySelector("dialog[open]")');
  }

  await page('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await clickSelector('button[aria-label="Inspect documents"]');
  await until('document.querySelector(".desk-overlay-documents[open]")');

  // Pin one field and check notebook + comparison controls
  await clickSelector('.evidence-pin-button');
  await clickSelector('button[aria-label="Close inspection"]');
  await until('!document.querySelector("dialog[open]")');

  await clickSelector('button[aria-label="Open notebook"]');
  await until('document.querySelector(".desk-overlay-notebook[open]")');
  const nbControls = await evaluate(`(() => {
    const close = document.querySelector('.desk-overlay-notebook .inspection-close');
    const prev = document.querySelector('.notebook-prev');
    const pr = prev.getBoundingClientRect();
    const pSvg = prev.querySelector('svg').getBoundingClientRect();
    const ps = getComputedStyle(prev);
    return {
      closeColor: getComputedStyle(close).color,
      prevColor: ps.color,
      prevBg: ps.backgroundColor,
      prevBorder: ps.borderTopWidth,
      prevHit: [pr.width, pr.height],
      prevIcon: [pSvg.width, pSvg.height],
    };
  })()`);
  assert.equal(nbControls.closeColor, 'rgb(233, 217, 181)');
  assert.equal(nbControls.prevColor, 'rgb(87, 66, 41)');
  assert.equal(nbControls.prevBg, 'rgba(0, 0, 0, 0)');
  assert.equal(nbControls.prevBorder, '0px');
  assert.ok(nbControls.prevHit[0] >= 44 && nbControls.prevHit[1] >= 44);
  assert.ok(nbControls.prevIcon[0] >= 26 && nbControls.prevIcon[0] <= 34);
  await clickSelector('button[aria-label="Close inspection"]');
  await until('!document.querySelector("dialog[open]")');

  await clickSelector('.desk-evidence-stack');
  await until('document.querySelector(".desk-overlay-comparison[open]")');
  const cmpControls = await evaluate(`(() => {
    const close = document.querySelector('.comparison-shell .inspection-close');
    const rem = document.querySelector('.comparison-card-remove');
    const rr = rem.getBoundingClientRect();
    const rSvg = rem.querySelector('svg').getBoundingClientRect();
    const rs = getComputedStyle(rem);
    return {
      closeColor: getComputedStyle(close).color,
      remColor: rs.color,
      remBg: rs.backgroundColor,
      remBorder: rs.borderTopWidth,
      remHit: [rr.width, rr.height],
      remIcon: [rSvg.width, rSvg.height],
    };
  })()`);
  assert.equal(cmpControls.closeColor, 'rgb(233, 217, 181)');
  assert.equal(cmpControls.remColor, 'rgb(87, 66, 41)');
  assert.equal(cmpControls.remBg, 'rgba(0, 0, 0, 0)');
  assert.equal(cmpControls.remBorder, '0px');
  assert.ok(cmpControls.remHit[0] >= 44 && cmpControls.remHit[1] >= 44);
  assert.ok(cmpControls.remIcon[0] >= 26 && cmpControls.remIcon[0] <= 34);
  await clickSelector('button[aria-label="Close evidence comparison"]');
  await until('!document.querySelector("dialog[open]")');

  // Complete a full stamp pickup -> verdict target -> reaction check
  await clickSelector('button[aria-label="Pick up Approve stamp"]');
  await until('document.querySelector(".document-determination-target")');
  await clickSelector('.document-determination-target');
  await until('document.querySelector(\'[data-phase="subject_reaction"]\') && document.querySelector(".dialogue-line")');

  console.log('PASS PH04-A04 targeted interaction verification (zero screenshots/recordings)');
} finally {
  socket?.close();
  browser.kill();
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
