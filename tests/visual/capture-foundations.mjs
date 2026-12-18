import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { verifyScreeningFlow } from './screening-flow.mjs';
import { verifyInvestigation } from './investigation-flow.mjs';
import { verifyCharacterMotion } from './character-motion.mjs';
import { recordPresentation } from './record-presentation.mjs';
import { verifyMainMenu } from './main-menu-flow.mjs';
import { gameUrl } from './game-url.mjs';
import { verifyEndings } from './ending-flow.mjs';
import { verifyPh08Audio } from './ph08-audio.mjs';
import { verifyStartup } from './startup-flow.mjs';
import { verifyBroadcast } from './broadcast-flow.mjs';

const executable = process.env.IAR_VISUAL_BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const origin = process.argv[2] ?? 'http://127.0.0.1:5192/';
const gameOrigin = gameUrl(origin);
const menuOrigin = process.argv.includes('--production') ? origin : new URL('?view=menu', origin).href;
const output = fileURLToPath(new URL('./ph02-c01/', import.meta.url));
const tempRoot = await realpath(tmpdir());
const profile = await mkdtemp(join(tempRoot, 'iar-visual-'));
const browser = spawn(executable, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  ...(process.argv.some(arg => arg === '--broadcast' || arg === '--broadcast-full')
    ? ['--autoplay-policy=no-user-gesture-required'] : []),
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
], { stdio: 'ignore', windowsHide: true });
const browserExit = new Promise(resolve => browser.once('exit', resolve));
let launchError;
browser.once('error', error => { launchError = error; });

async function debuggerUrl() {
  for (let attempt = 0; attempt < 80; attempt++) {
    if (launchError) throw launchError;
    if (browser.exitCode !== null) throw new Error(`Browser exited with status ${browser.exitCode}`);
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
      }, method === 'Runtime.evaluate' && params.awaitPromise ? 25000 : 10000);
      pending.set(id, { resolve, reject, timer });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params) => send(method, params, sessionId);
  await page('Page.enable');
  const deskPass = process.argv.find(arg => arg === '--desk-before' || arg === '--desk-after');
  if (process.argv.includes('--startup')) {
    await verifyStartup(page, origin);
  } else if (process.argv.includes('--broadcast') || process.argv.includes('--broadcast-full')) {
    await verifyBroadcast(page, origin, {
      production: process.argv.includes('--production'),
      full: process.argv.includes('--broadcast-full'),
    });
  } else if (process.argv.includes('--ph08-audio')) {
    await verifyPh08Audio(page, menuOrigin);
  } else if (process.argv.includes('--startup-endings')) {
    await verifyEndings(page, origin, true);
  } else if (process.argv.includes('--endings')) {
    await verifyEndings(page, menuOrigin);
  } else if (process.argv.includes('--main-menu')) {
    await verifyMainMenu(page, menuOrigin, !process.argv.includes('--production'));
  } else if (process.argv.includes('--character-motion') || process.argv.includes('--campaign')) {
    await verifyCharacterMotion(page, gameOrigin, process.argv.includes('--campaign'));
  } else if (process.argv.includes('--record-presentation')) {
    await recordPresentation(page, gameOrigin, fileURLToPath(new URL('./ph03-c02/', import.meta.url)));
  } else if (process.argv.includes('--investigation')) {
    await verifyInvestigation(page, gameOrigin, fileURLToPath(new URL('./ph03-c03/', import.meta.url)));
  } else if (process.argv.includes('--mara-contact')) {
    await verifyScreeningFlow(page, gameOrigin, fileURLToPath(new URL('./ph02-c04/', import.meta.url)), 'contact');
    await verifyMaraContact(page);
  } else if (deskPass) {
    await verifyScreeningFlow(page, gameOrigin, fileURLToPath(new URL('./ph02-c03/', import.meta.url)), deskPass.slice(7));
  } else if (process.argv.includes('--integration') || process.argv.includes('--transition-check')) {
    await verifyScreeningFlow(page, gameOrigin, fileURLToPath(new URL('./ph02-c02/', import.meta.url)), undefined,
      !process.argv.includes('--transition-check'));
  } else {
    await captureFixtures(page);
  }
} finally {
  socket?.close();
  if (browser.pid && browser.exitCode === null) browser.kill();
  if (browser.pid) await Promise.race([browserExit, delay(2000)]);
  const resolvedProfile = await realpath(profile).catch(() => null);
  if (resolvedProfile && dirname(resolvedProfile) === tempRoot && basename(resolvedProfile).startsWith('iar-visual-')) {
    await rm(resolvedProfile, { recursive: true, force: true, maxRetries: 4, retryDelay: 100 }).catch(error => {
      console.warn(`Temporary browser profile could not be removed: ${error.code}`);
    });
  }
}

async function captureFixtures(page) {
  const capture = !process.argv.includes('--check-fixtures');
  if (capture) await mkdir(output, { recursive: true });

  for (const [width, height] of [[1920, 1080], [1366, 768], [1280, 720]]) {
    await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    const views = width === 1920 ? ['empty', 'seated', 'open-door'] : ['empty', 'seated'];
    for (const view of views) {
      const url = new URL(origin);
      url.searchParams.set('view', view);
      const navigation = await page('Page.navigate', { url: url.href });
      assert.equal(navigation.errorText, undefined);
      let state;
      for (let attempt = 0; attempt < 100; attempt++) {
        try {
          const { result } = await page('Runtime.evaluate', { returnByValue: true, expression: `(() => {
            const stage = document.querySelector('.interrogation-stage');
            if (location.href !== ${JSON.stringify(url.href)} || !stage) return null;
            const images = [...stage.querySelectorAll('img')];
            if (${view === 'seated'} && !stage.querySelector('.seated-contact-art')) return null;
            if (!images.every(img => img.complete && img.naturalWidth > 0)) return null;
            const rect = stage.getBoundingClientRect();
            return {
              dimensions: [innerWidth, innerHeight], stage: [rect.width, rect.height],
              layers: [...stage.querySelectorAll('[data-layer]')].map(node => node.dataset.layer),
              imagePaths: images.map(img => new URL(img.src).pathname),
              docs: stage.querySelectorAll('img[src*="/documents/"]').length,
            };
          })()` });
          state = result.value;
        } catch (error) {
          if (!/context/i.test(error.message)) throw error;
        }
        if (state) break;
        await delay(50);
      }
      assert.ok(state, `${view} at ${width} × ${height} did not finish rendering`);
      assert.deepEqual(state.dimensions, [width, height]);
      assert.ok(Math.abs(state.stage[0] / state.stage[1] - 16 / 9) < 0.001);
      assert.ok(state.stage[0] <= width && state.stage[1] <= height);
      assert.deepEqual(state.layers, ['room', 'chair', 'subject', 'desk', 'subject-contact', 'objects', 'interface']);
      assert.equal(state.docs, 0);
      assert.equal(state.imagePaths.length, view === 'seated' ? 13 : 11);
      assert.equal(state.imagePaths.some(path => path.endsWith('/characters/mara/neutral.png')), view === 'seated');
      assert.ok(state.imagePaths.some(path => path.endsWith(view === 'open-door' ? '/door-open.png' : '/door-closed.png')));
      const filename = `${view}-${width}x${height}.webp`;
      if (capture) {
        const { data } = await page('Page.captureScreenshot', { format: 'webp', quality: 92 });
        await writeFile(join(output, filename), Buffer.from(data, 'base64'));
      }
      console.log(`PASS ${filename}`);
    }
  }
}

async function verifyMaraContact(page) {
  await page('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  for (const pose of ['neutral', 'blink', 'irritated', 'relieved', 'shocked']) {
    const url = new URL(origin);
    url.searchParams.set('view', 'mara-contact');
    url.searchParams.set('pose', pose);
    assert.equal((await page('Page.navigate', { url: url.href })).errorText, undefined);
    let frames;
    for (let attempt = 0; attempt < 100; attempt++) {
      try {
        const { result } = await page('Runtime.evaluate', { returnByValue: true, expression: `(() => {
          if (location.href !== ${JSON.stringify(url.href)}) return null;
          const behind = document.querySelector('[data-layer="subject"] img:not(.seated-blink-art)');
          const front = document.querySelector('.seated-contact-art');
          const blink = document.querySelector('.seated-blink-art');
          if (!front?.complete || !front.naturalWidth || (blink && (!blink.complete || !blink.naturalWidth))) return null;
          const master = document.querySelector('.scene-master').getBoundingClientRect();
          const box = front.getBoundingClientRect();
          const clip = Number.parseFloat(front.style.clipPath.slice(6)) / 100;
          return { behind: behind.src, front: front.src, blink: blink?.src, maskedBlink: blink ? getComputedStyle(blink).maskImage !== 'none' : false,
            aligned: ['x','y','width','height'].every(k => Math.abs(box[k] - behind.getBoundingClientRect()[k]) < .1),
            seam: Math.round((box.top + box.height * clip - master.top) * 941 / master.height),
            shadows: document.querySelectorAll('.seated-contact-shadow').length };
        })()` });
        frames = result.value;
      } catch (error) {
        if (!/context/i.test(error.message)) throw error;
      }
      if (frames) break;
      await delay(45);
    }
    assert.ok(frames, `Mara contact fixture did not render for ${pose}`);
    assert.equal(frames.behind, frames.front);
    assert.ok(frames.front.endsWith(`/${pose === 'blink' ? 'neutral' : pose}.png`));
    assert.ok(frames.aligned);
    assert.equal(frames.seam, 545);
    assert.equal(frames.shadows, 3);
    if (pose === 'blink') assert.ok(frames.blink?.endsWith('/blink.png') && frames.maskedBlink);
    else assert.equal(frames.blink, undefined);
    console.log(`PASS aligned Mara tabletop contact in ${pose} fixture`);
  }
}
