import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

export async function verifyBroadcast(page, origin, { production = false, full = false } = {}) {
  const evaluate = async (expression) => {
    const result = await page('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  const until = async (expression, timeout = 30000) => {
    const deadline = Date.now() + timeout;
    do {
      try {
        const value = await evaluate(expression);
        if (value) return value;
      } catch (error) {
        if (!/context|document unloaded/i.test(error.message)) throw error;
      }
      await delay(30);
    } while (Date.now() < deadline);
    throw new Error(`Broadcast condition timed out: ${expression}`);
  };
  const click = async selector => {
    const point = await evaluate(`(() => {
      const box = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
      return {x:box.x + box.width/2,y:box.y + box.height/2};
    })()`);
    for (const type of ['mousePressed', 'mouseReleased']) {
      await page('Input.dispatchMouseEvent', { ...point, type, button: 'left', clickCount: 1 });
    }
  };
  const menu = 'Boolean(document.querySelector(".main-menu-primary:enabled"))';
  const phase = name => `document.querySelector('.broadcast-stage')?.dataset.broadcastState === "${name}"`;
  const time = 'Number(document.querySelector(".broadcast-stage")?.dataset.broadcastTime)';
  const open = async (url = origin) => {
    assert.equal((await page('Page.navigate', { url })).errorText, undefined);
  };
  const noBroadcast = async () => assert.equal(await evaluate('Boolean(document.querySelector(".broadcast-stage, audio[src*=broadcast]"))'), false);

  const blockedAutoplay = new URL('?test-autoplay=blocked', origin).href;
  // Reproduce blocked autoplay independently of the profile's playback policy.
  await page('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    // Stabilize the stochastic grain when comparing pixel registration.
    ${!production && !full ? 'Math.random = () => 0.53;' : ''}
    const play = HTMLMediaElement.prototype.play;
    const start = AudioBufferSourceNode.prototype.start;
    window.introThemeStarts = [];
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop && Math.abs((this.buffer?.duration ?? 0) - 90) < 0.2) {
        window.introThemeStarts.push({ broadcast: Boolean(document.querySelector('.broadcast-stage')) });
      }
      return start.apply(this, args);
    };
    HTMLMediaElement.prototype.play = function() {
      if (location.search === '?test-autoplay=blocked' && this.closest('.broadcast-stage')) {
        return Promise.reject(new DOMException('Autoplay denied', 'NotAllowedError'));
      }
      return play.call(this);
    };
  })()` });

  await page('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await open(blockedAutoplay);
  await until(phase('silent'));
  assert.equal(await evaluate('Boolean(document.querySelector(".main-menu-viewport, .interrogation-stage"))'), false);
  assert.equal(await evaluate('document.activeElement.className'), 'broadcast-skip');
  assert.ok(await until(`${time} > 0.2`));
  const introButtons = '[...document.querySelectorAll(".broadcast-stage button")].map(button => button.textContent)';
  assert.deepEqual(await evaluate(introButtons), ['Skip Intro']);
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".broadcast-skip")).borderWidth'), '0px');
  await until('Boolean(document.querySelector(".broadcast-caption")?.textContent.trim())');
  await open();
  await until(phase('playing'));
  assert.deepEqual(await evaluate(introButtons), ['Skip Intro']);
  assert.equal(await evaluate('document.querySelector(".broadcast-stage audio").muted'), false);

  const base = new URL('assets/broadcast/', origin).pathname;
  const assetRequests = await evaluate(`performance.getEntriesByType('resource')
    .filter(entry => entry.name.includes('/assets/broadcast/'))
    .map(entry => new URL(entry.name).pathname)`);
  assert.equal(new Set(assetRequests).size, 10);
  assert.ok(assetRequests.every(path => path.startsWith(base)));

  // Capture the actual decoded audio element's stream into a silent measurement branch.
  const supported = await evaluate(`(() => {
    const media = document.querySelector('.broadcast-stage audio');
    if (typeof media.captureStream !== 'function') return false;
    const context = new AudioContext();
    const stream = media.captureStream();
    const track = stream.getAudioTracks()[0];
    if (!track) return false;
    window.broadcastMedia = media;
    window.broadcastTrack = track;
    const source = context.createMediaStreamSource(stream);
    const meter = context.createAnalyser();
    const silent = context.createGain();
    silent.gain.value = 0;
    source.connect(meter).connect(silent).connect(context.destination);
    const data = new Float32Array(meter.fftSize);
    window.broadcastAmplitude = () => { meter.getFloatTimeDomainData(data); return Math.max(...data.map(Math.abs)); };
    return true;
  })()`);
  assert.ok(supported);
  await until('window.broadcastAmplitude() > 0.015');
  console.log('PASS automatic sound, silent autoplay fallback without replay control, captions on, borderless skip, and live A2 signal');

  if (full) {
    const start = Date.now();
    await until(`${time} > 98.23 && ${time} < 104.95`, 105000);
    assert.equal(await evaluate('Boolean(document.querySelector(".main-menu-viewport"))'), false);
    await until(menu, 13000);
    assert.ok(Date.now() - start > 94000);
    await noBroadcast();
    // Chromium can retain the final analyser buffer after a captured stream stops rendering.
    await until('window.broadcastMedia.paused && !window.broadcastMedia.hasAttribute("src")');
    await evaluate('window.broadcastTrack.stop()');
    await until('window.introThemeStarts.length === 1');
    assert.equal(await evaluate('window.introThemeStarts[0].broadcast'), false);
    await click('.main-menu-primary');
    await until('Boolean(document.querySelector("[data-phase=awaiting_call]")) && !document.querySelector(".main-menu-viewport")', 10000);
    await noBroadcast();
    console.log('PASS natural 105.12-second audible run, title, cleanup, menu handoff and real Begin Shift');
    return;
  }

  const seek = async seconds => {
    await evaluate(`(() => {
      const media = document.querySelector('.broadcast-stage audio');
      media.pause();
      media.currentTime = ${seconds};
    })()`);
    await until(`!document.querySelector('.broadcast-stage audio')?.seeking &&
      Math.abs(${time} - ${seconds}) < 0.001`);
  };

  // Compare the rendered game canvas to the exact kit renderer after seeking the production audio clock.
  if (!production) {
    await evaluate(`(async () => {
      const {createBroadcastRenderer} = await import('/docs/art-reference/opening-broadcast/source/broadcast-renderer.mjs');
      const manifest = await (await fetch('/docs/art-reference/opening-broadcast/asset-manifest.json')).json();
      const timing = await (await fetch('/assets/broadcast/timeline.json')).json();
      const images = await Promise.all(Object.entries(manifest.assets).filter(([name]) => name !== 'narration')
        .map(async ([name, asset]) => {
          const im = new Image();
          im.src = '/assets/broadcast/' + asset.path;
          await im.decode();
          return [name,im];
        }));
      const refCanvas = document.createElement('canvas');
      const reference = createBroadcastRenderer(refCanvas, Object.fromEntries(images), timing.cuts);
      const sample = document.createElement('canvas');
      sample.width = 112; sample.height = 63;
      const display = sample.getContext('2d', {willReadFrequently:true});
      function read(canvas) {
        display.drawImage(canvas,0,0,112,63);
        return display.getImageData(0,0,112,63).data;
      }
      window.compareV5 = at => {
        reference.render(at, false);
        const expected = read(refCanvas), actual = read(document.querySelector('.broadcast-stage canvas'));
        return actual.reduce((sum,value,index) => sum + Math.abs(value-expected[index]), 0) / actual.length;
      };
    })()`);
  }
  for (const at of [0.45,2.8,19.54,25.59,50.7,70.34,83.26,95.46,97.25,98.229,104.95]) {
    await seek(at);
    if (!production) {
      const error = await evaluate("window.compareV5(document.querySelector('.broadcast-stage audio').currentTime)");
      assert.ok(error < 5, `V5 frame at ${at}s differs by ${error.toFixed(2)} average pixel levels`);
    }
  }
  for (const [at, start] of [[13.97,'the presence'],[42.1,'all citizens'],[62.05,'the responsibility'],[70.34,'and documented']]) {
    await seek(at + 0.04);
    await until(`document.querySelector('.broadcast-caption')?.textContent.startsWith(${JSON.stringify(start)})`);
  }
  console.log('PASS eleven checkpoints and four automatic caption splits');
  await seek(104.82);
  await evaluate("document.querySelector('.broadcast-stage audio').play()");
  await until(menu);
  await noBroadcast();
  await until('window.broadcastMedia.paused && !window.broadcastMedia.hasAttribute("src")');
  await until('window.introThemeStarts.length === 1');
  assert.equal(await evaluate('window.introThemeStarts[0].broadcast'), false);

  for (const [width, height, at] of [[1920,1080,0],[1280,720,50.7],[1600,800,97.25],[1366,768,98.4]]) {
    await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await open();
    await until('Boolean(document.querySelector(".broadcast-skip"))');
    if (at > 0) {
      await until(phase('playing'));
      await seek(at);
    }
    const stage = await evaluate(`(() => {
      const box = document.querySelector('.broadcast-stage').getBoundingClientRect();
      return [box.x,box.y,box.width,box.height];
    })()`);
    assert.ok(Math.abs(stage[2]/stage[3] - 16/9) < 0.01);
    assert.ok(Math.abs(stage[0]*2+stage[2]-width) < 1);
    if (at === 0) {
      const keys = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 };
      await page('Input.dispatchKeyEvent', { ...keys, type: 'keyDown', text: '\r' });
      await page('Input.dispatchKeyEvent', { ...keys, type: 'keyUp' });
    } else {
      await evaluate(`(() => {
        const skip = document.querySelector('.broadcast-skip');
        skip.click(); skip.click();
      })()`);
    }
    await until(menu);
    await noBroadcast();
    assert.equal(await evaluate('document.querySelectorAll(".main-menu-viewport").length'), 1);
    await until('window.introThemeStarts.length === 1');
    assert.equal(await evaluate('window.introThemeStarts[0].broadcast'), false);
  }
  console.log('PASS startup/midpoint/warning/title skip, keyboard, duplicate input, four desktop sizes');

  await page('Emulation.setEmulatedMedia', { features: [{name:'prefers-reduced-motion',value:'reduce'}] });
  await open(blockedAutoplay);
  await until(phase('silent'));
  await until(`${time} > 1`);
  await click('.broadcast-skip');
  await until(menu);
  await noBroadcast();
  if (!production) {
    await open(new URL('?view=game', origin).href);
    await until('Boolean(document.querySelector("[data-phase=awaiting_call]"))');
    await noBroadcast();
    await open(new URL('?view=seated', origin).href);
    await until('Boolean(document.querySelector(".interrogation-stage"))');
    await noBroadcast();
  }
  await page('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('iar_audio_settings',
    JSON.stringify({ masterMuted: true, masterVolume: 0.5 }));` });
  await open();
  await until(phase('silent'));
  assert.equal(await evaluate('document.querySelector(".broadcast-stage audio").muted'), true);
  assert.ok(await until(`${time} > 0.2`));
  await click('.broadcast-skip');
  await until(menu);
  assert.equal(await evaluate('window.introThemeStarts.length'), 0);
  console.log('PASS reduced-motion clock, global mute and development route bypass');
}
