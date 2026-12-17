import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

export async function recordPresentation(page, origin, output) {
  await mkdir(output, { recursive: true });
  await page('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  async function evaluate(expression) {
    const response = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description ?? response.exceptionDetails.text);
    return response.result.value;
  }

  async function click(selector) {
    for (let attempt = 0; attempt < 50; attempt++) {
      const clicked = await evaluate(`(() => {
        const button = document.querySelector(${JSON.stringify(selector)});
        if (!button || button.disabled) return false;
        button.click(); return true;
      })()`);
      if (clicked) return;
      await delay(50);
    }
    throw new Error(`Recording could not find ${selector}`);
  }

  const frames = [];
  let recording = true;
  async function sample() {
    while (recording) {
      const at = performance.now();
      const { data } = await page('Page.captureScreenshot', { format: 'jpeg', quality: 74 });
      frames.push({ at, data });
      await delay(Math.max(0, 65 - (performance.now() - at)));
    }
  }

  await page('Page.navigate', { url: origin });
  await delay(450);
  const capture = sample();
  try {
    await click('button[aria-label="Call subject"]');
    await delay(2100);
    await click('.dialogue-line');
    await click('.dialogue-line');
    await click('.dialogue-line');
    await delay(550);
    await click('.dialogue-line');
    await click('button[aria-label="Inspect documents"]');
    await delay(1300);
    await click('button[aria-label="Close inspection"]');
    await click('button[aria-label="Open notebook"]');
    await delay(650);
    await page('Page.navigate', { url: new URL('?view=departure', origin).href });
    await delay(2400);
  } finally {
    recording = false;
    await capture;
  }
  assert.ok(frames.length > 40);

  // Encode the captured browser frames with Chromium's native WebM encoder.
  const data = await evaluate(`(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280; canvas.height = 720;
    const context = canvas.getContext('2d');
    const frames = ${JSON.stringify(frames)};
    const images = await Promise.all(frames.map(({data}) => {
      const image = new Image(); image.src = 'data:image/jpeg;base64,' + data;
      return image.decode().then(() => image);
    }));
    const stream = canvas.captureStream(0);
    const track = stream.getVideoTracks()[0];
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 1600000 });
    const chunks = [];
    recorder.ondataavailable = event => chunks.push(event.data);
    const done = new Promise(resolve => recorder.onstop = resolve);
    recorder.start();
    const start = performance.now();
    for (let index = 0; index < images.length; index++) {
      const wait = frames[index].at - frames[0].at - (performance.now() - start);
      if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
      context.drawImage(images[index], 0, 0);
      track.requestFrame();
    }
    await new Promise(resolve => setTimeout(resolve, 70));
    recorder.stop(); await done; track.stop();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(new Blob(chunks, { type: 'video/webm' }));
    });
  })()`);
  await writeFile(join(output, 'screening-and-departure.webm'), Buffer.from(data, 'base64'));
  console.log(`Recorded ${frames.length} Chromium frames`);
}
