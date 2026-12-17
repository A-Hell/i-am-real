import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

export async function verifyScreeningFlow(page, origin, output, deskPass, saveCaptures = true) {
  if (saveCaptures) await mkdir(output, { recursive: true });
  await page('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  const call = 'button[aria-label="Call subject"]';
  const next = '.dialogue-line';

  async function evaluate(expression) {
    const result = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  }

  async function until(expression) {
    for (let attempt = 0; attempt < 110; attempt++) {
      try {
        const value = await evaluate(expression);
        if (value) return value;
      } catch (error) {
        if (!/context/i.test(error.message)) throw error;
      }
      await delay(40);
    }
    throw new Error(`Browser condition timed out: ${expression}`);
  }

  async function openRoom() {
    const { errorText } = await page('Page.navigate', { url: origin });
    assert.equal(errorText, undefined);
    await until(`document.querySelector('[data-phase="awaiting_call"] ${call}')?.disabled === false`);
  }

  async function capture(name) {
    if (!saveCaptures) return;
    if (deskPass === 'contact' && name !== 'investigation') return;
    if (deskPass && name !== 'empty' && name !== 'investigation') return;
    if (deskPass === 'contact') await until(`document.querySelector('.seated-contact-art')?.naturalWidth > 0`);
    await until(`document.images.length > 0 && [...document.images].every(img => img.complete && img.naturalWidth > 0)`);
    const { data } = await page('Page.captureScreenshot', { format: 'webp', quality: 92 });
    const prefix = deskPass === 'contact' ? 'after-' : deskPass ? `${deskPass}-` : '';
    await writeFile(join(output, `${prefix}${name}-1920x1080.webp`), Buffer.from(data, 'base64'));
  }

  // Inspect the same public adapter that the application subscribes to in this dev page.
  const withStore = body => `(async () => {
    const { gameStore } = await import('/src/store/index.ts');
    ${body}
  })()`;

  await openRoom();
  assert.deepEqual(await evaluate(withStore('return gameStore.getView().documents;')), []);
  await capture('empty');

  const repeatedCall = await evaluate(withStore(`
    const button = document.querySelector(${JSON.stringify(call)});
    button.click();
    const first = gameStore.getView();
    button.click();
    const second = gameStore.getView();
    return { phase: first.phase, unchanged: first === second, pending: first.presentation.pendingTransition?.kind };
  `));
  assert.deepEqual(repeatedCall, { phase: 'subject_arriving', unchanged: true, pending: 'subject_entrance_complete' });
  await until(`document.querySelector('[data-phase="subject_arriving"]') &&
    document.querySelector('[data-layer="subject"]').getAnimations().some(a => a.currentTime > 350 && a.playState === 'running')`);
  assert.equal(await evaluate(`document.querySelector(${JSON.stringify(call)}).disabled`), true);
  assert.equal(await evaluate('document.querySelector(".dialogue-line") === null'), true);
  await capture('entrance');

  const officerLine = await until(`document.querySelector('.dialogue-line[data-complete="true"] .dialogue-reveal')?.textContent`);
  assert.equal(officerLine, 'Introduce yourself.');
  const repeatedAdvance = await evaluate(withStore(`
    const button = document.querySelector(${JSON.stringify(next)});
    button.click();
    const first = gameStore.getView();
    button.click();
    return { phase: first.phase, unchanged: first === gameStore.getView(), lineIndex: first.dialogue?.lineIndex };
  `));
  assert.deepEqual(repeatedAdvance, { phase: 'introduction', unchanged: true, lineIndex: 1 });
  const answer = await until(`document.querySelector('.dialogue-line[data-complete="true"] .dialogue-reveal')?.textContent`);
  assert.equal(answer, 'Mara Ellis. I’m 43, I live on Ashford Street, and I’ve been working at Central Hospital as a nurse since 2016. I am real.');
  await capture('introduction');
  await evaluate(`document.querySelector(${JSON.stringify(next)}).click()`);
  await until(`document.querySelector('[data-phase="investigation"]') !== null`);
  const investigation = await evaluate(withStore(`
    const view = gameStore.getView();
    return { documents: view.documents.map(doc => doc.recordId), inquiries: view.inquiryBalance.remaining,
      subject: view.presentation.subjectId, pose: view.presentation.characterState, door: view.presentation.doorState };
  `));
  assert.deepEqual(investigation, { documents: ['mara-hra', 'mara-employment', 'mara-contractor'], inquiries: 5,
    subject: 'mara', pose: 'neutral', door: 'closed' });
  assert.equal(await evaluate('document.querySelector(".document-pile:not(:disabled)") !== null'), true);
  await capture('investigation');
  console.log('PASS real-store sequence, duplicate CALL and rapid dialogue advancement');

  if (deskPass) {
    await page('Emulation.setDeviceMetricsOverride', { width: 1600, height: 800, deviceScaleFactor: 1, mobile: false });
    await openRoom();
    const hit = await evaluate(`(() => {
      const button = document.querySelector(${JSON.stringify(call)});
      const buttonBox = button.getBoundingClientRect();
      const stage = document.querySelector('.interrogation-stage').getBoundingClientRect();
      const art = document.querySelector('img[src$="/call-idle.png"]').getBoundingClientRect();
      const x = art.x + art.width / 2, y = art.y + art.height / 2;
      return { x, y, stageX: stage.x, stageWidth: stage.width, stageHeight: stage.height,
        aligned: ['x', 'y', 'width', 'height'].every(key => Math.abs(art[key] - buttonBox[key]) < .5),
        centerHit: document.elementFromPoint(x, y) === button };
    })()`);
    assert.ok(hit.stageX > 0 && Math.abs(hit.stageWidth / hit.stageHeight - 16 / 9) < 0.001);
    assert.ok(hit.aligned && hit.centerHit);
    await page('Input.dispatchMouseEvent', { type: 'mousePressed', x: hit.x, y: hit.y, button: 'left', clickCount: 1 });
    await page('Input.dispatchMouseEvent', { type: 'mouseReleased', x: hit.x, y: hit.y, button: 'left', clickCount: 1 });
    await until(`document.querySelector('[data-phase="subject_arriving"]') !== null`);
    console.log('PASS physical CALL hotspot aligned with artwork in a letterboxed viewport');
    return;
  }

  await openRoom();
  await evaluate(`document.querySelector(${JSON.stringify(call)}).click()`);
  await until(`document.querySelector('[data-layer="subject"]').getAnimations().some(a => a.playState === 'running')`);
  const restarted = await evaluate(withStore(`
    const old = gameStore.getView();
    gameStore.dispatch({ type: 'restart_session' });
    gameStore.dispatch({ type: 'call_subject' });
    const fresh = gameStore.getView();
    return { differentSession: old.sessionId !== fresh.sessionId,
      differentTransition: old.presentation.pendingTransition.transitionId !== fresh.presentation.pendingTransition.transitionId };
  `));
  assert.deepEqual(restarted, { differentSession: true, differentTransition: true });
  await until(`document.querySelector('[data-phase="subject_arriving"]') &&
    document.querySelector('[data-layer="subject"]').getAnimations().some(a => a.currentTime > 100 && a.playState === 'running')`);
  await until(`document.querySelector('[data-phase="introduction"]') !== null`);
  console.log('PASS cancelled arrival cannot complete a newer transition after restart');

  const { identifier } = await page('Page.addScriptToEvaluateOnNewDocument', { source: 'Element.prototype.animate = undefined;' });
  await openRoom();
  await evaluate(`document.querySelector(${JSON.stringify(call)}).click()`);
  await until(`document.querySelector('[data-phase="introduction"]') !== null`);
  await page('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  console.log('PASS introduction remains reachable without the animation API');

  await page('Network.enable');
  await page('Network.setCacheDisabled', { cacheDisabled: true });
  await page('Network.setBlockedURLs', { urls: ['*/characters/mara/entrance.png'] });
  await openRoom();
  await evaluate(`document.querySelector(${JSON.stringify(call)}).click()`);
  await until(`document.querySelector('[data-phase="introduction"]') !== null`);
  await page('Network.setBlockedURLs', { urls: [] });
  console.log('PASS introduction remains reachable with the entrance sprite blocked');
}
