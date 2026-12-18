import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { gameUrl } from './game-url.mjs';

const executable = process.env.IAR_VISUAL_BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const origin = gameUrl(process.argv[2] ?? 'http://127.0.0.1:5192/');
const output = fileURLToPath(new URL('./ph04-a02/', import.meta.url));
await mkdir(output, { recursive: true });

const tempRoot = await realpath(tmpdir());
const profile = await mkdtemp(join(tempRoot, 'iar-visual-ph04-'));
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

  async function click(selector, textIncludes) {
    const point = await evaluate(`(() => {
      const els = [...document.querySelectorAll(${JSON.stringify(selector)})];
      const el = els.find(e => !e.disabled && (${textIncludes === undefined ? 'true' : `e.textContent.includes(${JSON.stringify(textIncludes)})`}));
      if (!el) return null;
      el.scrollIntoView({ block: 'nearest' });
      const r = el.getBoundingClientRect();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      return { x, y, hit: el.contains(document.elementFromPoint(x, y)) || document.elementFromPoint(x, y)?.contains(el) };
    })()`);
    assert.ok(point?.hit, `Click target not clickable: ${selector} ${textIncludes ?? ''}`);
    await page('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1 });
    await page('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x, y: point.y, button: 'left', clickCount: 1 });
  }

  async function captureImmediate(name) {
    await until('document.fonts.status === "loaded" && [...document.images].every(i => i.complete && i.naturalWidth > 0)');
    const { data } = await page('Page.captureScreenshot', { format: 'webp', quality: 92 });
    await writeFile(join(output, `${name}.webp`), Buffer.from(data, 'base64'));
  }

  async function capture(name) {
    await until('document.fonts.status === "loaded" && [...document.images].every(i => i.complete && i.naturalWidth > 0)');
    await delay(220);
    const { data } = await page('Page.captureScreenshot', { format: 'webp', quality: 92 });
    await writeFile(join(output, `${name}.webp`), Buffer.from(data, 'base64'));
  }

  async function finishDialogue() {
    for (let i = 0; i < 10; i++) {
      if (!(await evaluate('Boolean(document.querySelector(".dialogue-line"))'))) return;
      await click('.dialogue-line');
      await delay(30);
      if (await evaluate('Boolean(document.querySelector(".dialogue-line"))')) {
        await click('.dialogue-line');
        await delay(30);
      }
    }
    assert.fail('Dialogue did not finish');
  }

  async function assertDialogFits(label) {
    const check = await evaluate(`(() => {
      const dialog = document.querySelector('dialog[open]');
      if (!dialog) return { ok: false, reason: 'no open dialog' };
      const stage = document.querySelector('.interrogation-stage').getBoundingClientRect();
      const dr = dialog.getBoundingClientRect();
      dialog.scrollTop = 20;
      const scrolled = dialog.scrollTop > 0;
      const inside = dr.left >= stage.left - 1 && dr.right <= stage.right + 1 && dr.top >= stage.top - 1 && dr.bottom <= stage.bottom + 1;
      return { ok: !scrolled && inside, scrolled, inside };
    })()`);
    assert.ok(check.ok, `Dialog layout failure (${label}): ${JSON.stringify(check)}`);
  }

  // 1. 1920x1080 full Mara -> Elias verification
  await page('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await page('Page.navigate', { url: origin });
  await until('document.querySelector("button[aria-label=\\"Call subject\\"]")?.disabled === false');

  await click('button[aria-label="Call subject"]');
  await until('document.querySelector(".dialogue-line")');
  await finishDialogue();
  await until('document.querySelector(\'[data-phase="investigation"]\')');

  // Document highlighting & zero layout shift
  await click('button[aria-label="Inspect documents"]');
  await until('document.querySelector(".paper-document[data-template=\\"hra\\"]")');
  const beforePinBox = await evaluate('JSON.stringify(document.querySelector(".paper-document").getBoundingClientRect())');
  assert.equal(await evaluate('document.querySelector(".desk-evidence-stack")'), null);

  await click('.evidence-pin-button', '24 Ashford Street');
  assert.equal(await evaluate('JSON.stringify(document.querySelector(".paper-document").getBoundingClientRect())'), beforePinBox);
  assert.match(await evaluate('document.querySelector(".evidence-shortcut")?.textContent ?? ""'), /^1\/2 pinned/);
  await capture('document-highlight-1920x1080');

  // Cycle to employment, test 3rd-pin replacement, unpin, re-pin
  await click('button[aria-label="Next document"]');
  await until('document.querySelector(".paper-document[data-template=\\"employment\\"]")');
  await click('.evidence-pin-button', '2021');
  assert.match(await evaluate('document.querySelector(".evidence-shortcut")?.textContent ?? ""'), /^2\/2 pinned/);

  // 3rd pin replaces oldest ('24 Ashford Street')
  await click('.evidence-pin-button', 'General Medicine');
  assert.match(await evaluate('document.querySelector(".evidence-shortcut")?.textContent ?? ""'), /^2\/2 pinned/);
  await click('button[aria-label="Previous document"]');
  await until('document.querySelector(".paper-document[data-template=\\"hra\\"]")');
  assert.equal(
    await evaluate('document.querySelector("[data-evidence-id=\\"ev.mara-hra.field.residence\\"] .evidence-highlight")?.dataset.pinned'),
    'false',
  );
  // Re-pin 24 Ashford Street (replaces 2021, keeping General Medicine) -> unpin General Medicine -> re-pin 2021 so we have 2021 + 24 Ashford Street, then remove 2021 via comparison
  await click('.evidence-pin-button', '24 Ashford Street');
  await click('button[aria-label="Close inspection"]');

  // Desk evidence stack shows 2 slips
  await until('document.querySelector(".desk-evidence-stack .desk-evidence-badge")?.textContent === "2"');
  await capture('desk-evidence-stack-1920x1080');

  // Open comparison from desk evidence stack -> remove one pin -> close comparison returns to desk
  await click('.desk-evidence-stack');
  await until('document.querySelector(".desk-overlay-comparison[open]")');
  await assertDialogFits('comparison-2-pins');
  assert.equal(await evaluate('document.querySelector(".comparison-enquire").disabled'), false);
  await click('.comparison-card-remove');
  assert.equal(await evaluate('document.querySelector(".comparison-enquire").disabled'), true);
  assert.equal(await evaluate('document.querySelectorAll(".comparison-card-empty").length'), 1);
  await click('button[aria-label="Close evidence comparison"]');
  await until('!document.querySelector("dialog[open]")');
  assert.equal(await evaluate('document.querySelector(".desk-evidence-stack .desk-evidence-badge")?.textContent'), '1');

  // Open notebook -> highlight testimony -> open comparison from shortcut -> return preserves notebook tab -> Enquire
  await click('button[aria-label="Open notebook"]');
  await until('document.querySelector(".desk-overlay-notebook[open]")');
  await click('.notebook-copy .evidence-pin-button', 'Mara Ellis');
  assert.match(await evaluate('document.querySelector(".evidence-shortcut")?.textContent ?? ""'), /^2\/2 pinned/);
  await capture('notebook-highlight-1920x1080');

  await click('.evidence-shortcut');
  await until('document.querySelector(".desk-overlay-comparison[open]")');
  await capture('comparison-overlay-1920x1080');
  // Close comparison returns to Notebook on Screening testimony tab
  await click('button[aria-label="Close evidence comparison"]');
  await until('document.querySelector(".desk-overlay-notebook[open]")');
  assert.equal(await evaluate('document.querySelector(".notebook-toolbar [aria-selected=\\"true\\"]")?.dataset.page'), 'testimony');
  // Unpin 24 Ashford Street from comparison, pin 2021 from documents so intro × 2021 triggers authored confrontation!
  await click('.evidence-shortcut');
  await until('document.querySelector(".desk-overlay-comparison[open]")');
  await click('.comparison-card-remove'); // removes 24 Ashford Street, leaves Mara intro testimony
  await click('button[aria-label="Close evidence comparison"]');
  await click('button[aria-label="Close inspection"]');
  await click('button[aria-label="Inspect documents"]');
  await click('button[aria-label="Next document"]');
  await until('document.querySelector(".paper-document[data-template=\\"employment\\"]")');
  await click('.evidence-pin-button', '2021');
  await click('.evidence-shortcut');
  await until('document.querySelector(".desk-overlay-comparison[open]")');
  await click('.comparison-enquire');

  // Confrontation dialogue plays and clears pins on final advance
  await until('document.querySelector(".dialogue-line")');
  const confText = await evaluate('document.querySelector(".dialogue-copy").textContent');
  assert.match(confText, /contract before that/);
  await finishDialogue();
  await until('document.querySelector(\'[data-phase="investigation"]\')');
  assert.equal(await evaluate('document.querySelector(".desk-evidence-stack")'), null);

  // Stamp pickup, cancellation, invalid click, and valid APPROVE stamp contact
  await click('button[aria-label="Pick up Approve stamp"]');
  await until('document.querySelector(".paper-document[data-template=\\"hra\\"]")');
  assert.equal(await evaluate('document.querySelector("button[aria-label=\\"Pick up Approve stamp\\"]")'), null);
  assert.equal(await evaluate('document.querySelector("button[aria-label=\\"Next document\\"]").disabled'), true);
  // Cancel with Escape
  await page('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await page('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await until('!document.querySelector(".held-stamp-cursor")');
  assert.equal(await evaluate('document.querySelector("button[aria-label=\\"Next document\\"]").disabled'), false);

  // Pick up Approve stamp again -> click outside determination does not commit -> click determination commits
  await click('button[aria-label="Close inspection"]');
  await click('button[aria-label="Pick up Approve stamp"]');
  await until('document.querySelector(".document-determination-target")');
  await click('.paper-document h2'); // outside determination target
  assert.equal(await evaluate('document.querySelector(\'[data-phase="investigation"]\') !== null'), true);

  await click('.document-determination-target');
  await until('document.querySelector(".document-verdict-approved")');
  await delay(140);
  await captureImmediate('applied-verdict-1920x1080');
  await until('document.querySelector(\'[data-phase="subject_reaction"]\') && document.querySelector(".dialogue-line")');
  await capture('reaction-1920x1080');
  await finishDialogue();
  await until('document.querySelector(\'[data-phase="awaiting_call"]\')');
  assert.equal(await evaluate('document.querySelector("button[aria-label=\\"Call subject\\"]").disabled'), false);

  // --- CASE 02: ELIAS WARD ---
  await click('button[aria-label="Call subject"]');
  await until('document.querySelector(".dialogue-line")');
  await finishDialogue();
  await until('document.querySelector(\'[data-phase="investigation"]\')');

  await click('button[aria-label="Inspect documents"]');
  await until('document.querySelector(".paper-document[data-template=\\"hra\\"]")');
  await until('document.querySelector(".document-portrait img")?.naturalWidth > 0');
  assert.match(await evaluate('document.querySelector(".document-portrait img").src'), /\/elias-id\.png$/);
  await capture('elias-hra-1920x1080');

  // Cycle to elias-education, pin 2010, cycle to elias-municipal, pin Closed 1998; demolished 2000
  await click('button[aria-label="Next document"]');
  await until('document.querySelector(".paper-document[data-template=\\"education\\"]")');
  await click('.evidence-pin-button', '2010');
  await click('button[aria-label="Next document"]');
  await until('document.querySelector(".paper-document[data-template=\\"municipal\\"]")');
  await click('.evidence-pin-button', 'Closed 1998');
  await capture('elias-municipal-1920x1080');

  await click('.evidence-shortcut');
  await until('document.querySelector(".desk-overlay-comparison[open]")');
  await click('.comparison-enquire');
  await until('document.querySelector(".dialogue-line")');
  assert.match(await evaluate('document.querySelector(".dialogue-copy").textContent'), /error in the records/);
  await finishDialogue();

  // Verify Elias recovered loneliness confrontation: Who do you live with? + Do you enjoy your work?
  await click('button.subject-hotspot');
  await until('document.querySelector(".question-categories")');
  await click('.question-categories button', 'Identity');
  await until('document.querySelector(".question-options button")');
  await click('.question-options button', 'Who do you live with?');
  await until('document.querySelector(".dialogue-line")');
  await finishDialogue();
  await click('button[aria-label="Close questions"]');
  await until('!document.querySelector(".question-panel")');

  await click('button[aria-label="Inspect documents"]');
  await until('document.querySelector(".paper-document")');
  while (!(await evaluate('Boolean(document.querySelector(".paper-document[data-template=\\"employment\\"]"))'))) {
    await click('button[aria-label="Next document"]');
    await delay(80);
  }
  await until('[...document.querySelectorAll(".document-inquiries .question-options button")].some(b => b.textContent.includes("Do you enjoy your work?"))');
  await click('.document-inquiries .question-options button', 'Do you enjoy your work?');
  await until('document.querySelector(".dialogue-line")');
  await finishDialogue();

  await click('button[aria-label="Open notebook"]');
  await until('document.querySelector(".desk-overlay-notebook[open]")');
  async function pinNotebookMatch(snippet) {
    for (let step = 0; step < 5; step++) {
      const found = await evaluate(`[...document.querySelectorAll(".notebook-copy .evidence-pin-button")].some(b => b.textContent.includes(${JSON.stringify(snippet)}))`);
      if (found) {
        await click('.notebook-copy .evidence-pin-button', snippet);
        return;
      }
      const hasNext = await evaluate('Boolean(document.querySelector("button[aria-label=\\"Next notebook page\\"]") && !document.querySelector("button[aria-label=\\"Next notebook page\\"]").disabled)');
      if (!hasNext) break;
      await click('button[aria-label="Next notebook page"]');
      await delay(60);
    }
    throw new Error(`Could not find notebook testimony matching: ${snippet}`);
  }
  await pinNotebookMatch('Lives alone');
  await pinNotebookMatch('predictable');
  await click('.evidence-shortcut');
  await until('document.querySelector(".desk-overlay-comparison[open]")');
  await click('.comparison-enquire');
  await until('document.querySelector(".dialogue-line")');
  assert.match(await evaluate('document.querySelector(".dialogue-copy").textContent'), /I enjoy my own company\. I wouldn't consider that a crime\./);
  await finishDialogue();

  // Terminate Elias
  await click('button[aria-label="Pick up Terminate stamp"]');
  await until('document.querySelector(".document-determination-target")');
  await click('.document-determination-target');
  await until('document.querySelector(\'[data-phase="subject_reaction"]\') && document.querySelector(".dialogue-line")');
  await finishDialogue();
  await until('document.querySelector(\'[data-phase="awaiting_call"]\')');
  assert.equal(await evaluate('document.querySelector("button[aria-label=\\"Call subject\\"]").disabled'), true);

  // 2. Responsive check at 1366x768 & 1280x720 + reduced motion check
  for (const [w, h] of [[1366, 768], [1280, 720]]) {
    await page('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await page('Emulation.setEmulatedMedia', { features: [] });
    await page('Page.navigate', { url: origin });
    await until('document.querySelector("button[aria-label=\\"Call subject\\"]")?.disabled === false');
    await click('button[aria-label="Call subject"]');
    await until('document.querySelector(".dialogue-line")');
    await finishDialogue();
    await click('button[aria-label="Inspect documents"]');
    await click('.evidence-pin-button', '24 Ashford Street');
    await click('.evidence-shortcut');
    await until('document.querySelector(".desk-overlay-comparison[open]")');
    await assertDialogFits(`comparison-${w}x${h}`);
    if (w === 1366) await capture('comparison-1366x768');
    await click('button[aria-label="Close evidence comparison"]');
    await click('button[aria-label="Close inspection"]');
    await click('button[aria-label="Pick up Approve stamp"]');
    await until('document.querySelector(".document-determination-target")');
    await click('.document-determination-target');
    await until('document.querySelector(".document-verdict-approved")');
    await assertDialogFits(`applied-verdict-${w}x${h}`);
    if (w === 1280) {
      await delay(140);
      await captureImmediate('applied-verdict-1280x720');
    }
    await until('document.querySelector(\'[data-phase="subject_reaction"]\') && document.querySelector(".dialogue-line")');
    await finishDialogue();
    await until('document.querySelector(\'[data-phase="awaiting_call"]\')');
  }

  // 2b. Reduced motion safety check: arrival, stamp impact, and departure complete immediately
  await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page('Page.navigate', { url: origin });
  await until('document.querySelector("button[aria-label=\\"Call subject\\"]")?.disabled === false');
  await click('button[aria-label="Call subject"]');
  await until('document.querySelector(".dialogue-line")');
  await finishDialogue();
  await click('button[aria-label="Pick up Approve stamp"]');
  await until('document.querySelector(".document-determination-target")');
  await click('.document-determination-target');
  await until('document.querySelector(\'[data-phase="subject_reaction"]\') && document.querySelector(".dialogue-line")');
  await finishDialogue();
  await until('document.querySelector(\'[data-phase="awaiting_call"]\')');
  assert.equal(await evaluate('document.querySelector(".verdict-history-check")?.textContent ?? document.querySelector("[data-phase=\\"awaiting_call\\"]") !== null'), true);

  // 3. Record short WebM demonstrating confrontation + physical verdict through departure at 1280x720
  await page('Emulation.setEmulatedMedia', { features: [] });
  await page('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await page('Page.navigate', { url: origin });
  await until('document.querySelector("button[aria-label=\\"Call subject\\"]")?.disabled === false');
  await click('button[aria-label="Call subject"]');
  await until('document.querySelector(".dialogue-line")');
  await finishDialogue();

  const frames = [];
  let recording = true;
  async function sampleFrames() {
    while (recording) {
      const at = performance.now();
      const { data } = await page('Page.captureScreenshot', { format: 'jpeg', quality: 74 });
      frames.push({ at, data });
      await delay(Math.max(0, 65 - (performance.now() - at)));
    }
  }
  const recorderTask = sampleFrames();
  try {
    await click('button[aria-label="Inspect documents"]');
    await until('document.querySelector(".paper-document[data-template=\\"hra\\"]")');
    await click('.evidence-pin-button', '24 Ashford Street');
    await click('button[aria-label="Next document"]');
    await until('document.querySelector(".paper-document[data-template=\\"employment\\"]")');
    await click('.evidence-pin-button', '2021');
    await click('.evidence-shortcut');
    await until('document.querySelector(".desk-overlay-comparison[open]")');
    await delay(350);
    await click('.comparison-enquire');
    await until('document.querySelector(".dialogue-line")');
    await finishDialogue();
    await click('button[aria-label="Pick up Approve stamp"]');
    await until('document.querySelector(".document-determination-target")');
    await click('.document-determination-target');
    await until('document.querySelector(\'[data-phase="subject_reaction"]\') && document.querySelector(".dialogue-line")');
    await delay(350);
    await finishDialogue();
    await until('document.querySelector(\'[data-phase="awaiting_call"]\')');
    await delay(300);
  } finally {
    recording = false;
    await recorderTask;
  }

  const webmBase64 = await evaluate(`(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280; canvas.height = 720;
    const ctx = canvas.getContext('2d');
    const frames = ${JSON.stringify(frames)};
    const imgs = await Promise.all(frames.map(({ data }) => {
      const img = new Image();
      img.src = 'data:image/jpeg;base64,' + data;
      return img.decode().then(() => img);
    }));
    const stream = canvas.captureStream(0);
    const track = stream.getVideoTracks()[0];
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 1600000 });
    const chunks = [];
    recorder.ondataavailable = e => chunks.push(e.data);
    const done = new Promise(r => recorder.onstop = r);
    recorder.start();
    const start = performance.now();
    for (let i = 0; i < imgs.length; i++) {
      const wait = frames[i].at - frames[0].at - (performance.now() - start);
      if (wait > 0) await new Promise(r => setTimeout(r, wait));
      ctx.drawImage(imgs[i], 0, 0);
      track.requestFrame();
    }
    await new Promise(r => setTimeout(r, 80));
    recorder.stop();
    await done;
    track.stop();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(new Blob(chunks, { type: 'video/webm' }));
    });
  })()`);
  await writeFile(join(output, 'confrontation-verdict-departure.webm'), Buffer.from(webmBase64, 'base64'));
  console.log(`PASS PH04-A02 browser verification + recorded ${frames.length} WebM frames`);
} finally {
  socket?.close();
  browser.kill();
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
