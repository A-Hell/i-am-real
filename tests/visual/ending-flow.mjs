import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

export async function verifyEndings(page, origin, fromStartup = false) {
  const captures = await mkdtemp(join(tmpdir(), 'iar-ph07-'));
  async function capture(name) {
    const { data } = await page('Page.captureScreenshot', { format: 'png' });
    await writeFile(join(captures, `${name}.png`), Buffer.from(data, 'base64'));
  }
  async function evaluate(expression) {
    const result = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  }
  async function until(expression, timeout = 6500) {
    const deadline = Date.now() + timeout;
    do {
      const value = await evaluate(expression);
      if (value) return value;
      await delay(28);
    } while (Date.now() < deadline);
    throw new Error(`Ending condition timed out: ${expression}`);
  }
  const present = selector => `Boolean(document.querySelector(${JSON.stringify(selector)}))`;
  const click = selector => evaluate(`void document.querySelector(${JSON.stringify(selector)}).click()`);
  const text = selector => `document.querySelector(${JSON.stringify(selector)})?.textContent`;
  const line = '.dialogue-line';
  const reveal = '.dialogue-reveal';
  const ready = `${present('.dialogue-line[data-complete="true"]')}`;
  const interruption = "That's my number... That can't be... I—";
  const watchInterruption = () => evaluate(`(() => {
    window.sawInterruption = false;
    const observer = new MutationObserver(() => {
      if (document.querySelector('.dialogue-reveal')?.textContent === ${JSON.stringify(interruption)}) {
        window.sawInterruption = true;
        observer.disconnect();
      }
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  })()`);
  const cues = () => evaluate('window.endingEvents');
  const starts = (events, name) => events.filter(event => event.action === 'start' && event.name === name);
  const soundAt = (events, name) => starts(events, name)[0].at;
  const stats = () => evaluate('[...document.querySelectorAll(".ending-report dd")].map(node => Number(node.textContent))');
  const state = (body) => evaluate(`(() => {
    const store = window.endingTestStore;
    function command(value) {
      const result = store.dispatch(value);
      if (!result.accepted) throw new Error(JSON.stringify(result));
    }
    function advance() {
      const { sessionId, dialogue } = store.getView();
      command({type:'advance_dialogue',sessionId,playbackInstanceId:dialogue.playbackInstanceId,expectedLineId:dialogue.currentLine.lineId});
    }
    function ack() {
      const { sessionId, presentation:{pendingTransition: cue} } = store.getView();
      command({type:'acknowledge_transition',sessionId,transitionId:cue.transitionId,kind:cue.kind});
    }
    ${body}
  })()`);

  await page('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    const names = new WeakMap(), decoded = new WeakMap();
    window.endingEvents = [];
    const blobs = new WeakMap();
    const responseBlob = Response.prototype.blob;
    Response.prototype.blob = async function () {
      const blob = await responseBlob.call(this);
      if (this.url.includes('/audio/ending/')) blobs.set(blob, this.url.split('/').at(-1).replace('.ogg', ''));
      return blob;
    };
    const bytes = Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer = async function () {
      const data = await bytes.call(this);
      const name = blobs.get(this);
      if (name) names.set(data, name);
      return data;
    };
    const decode = OfflineAudioContext.prototype.decodeAudioData;
    OfflineAudioContext.prototype.decodeAudioData = function (data, ...args) {
      const name = names.get(data);
      const result = decode.call(this, data, ...args);
      return name ? result.then(buffer => {
        decoded.set(buffer, name);
        window.endingEvents.push({ action: 'decode', name, amplitude: buffer.getChannelData(0).some(sample => Math.abs(sample) > .001) });
        return buffer;
      }) : result;
    };
    for (const action of ['start', 'stop']) {
      const method = AudioBufferSourceNode.prototype[action];
      AudioBufferSourceNode.prototype[action] = function (...args) {
        const name = decoded.get(this.buffer);
        if (name) window.endingEvents.push({ action, name, at: performance.now(), loop: this.loop, state: this.context.state });
        return method.apply(this, args);
      };
    }
  })()` });

  await page('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await page('Page.navigate', { url: origin });
  if (fromStartup) {
    await until(present('.broadcast-skip'), 35000);
    await page('Network.enable');
    await page('Network.setBlockedURLs', { urls: ['*/assets/*'] });
    await click('.broadcast-skip');
  }
  await until(present('.main-menu-primary:enabled'));
  for (const type of ['mousePressed','mouseReleased']) {
    const center = await evaluate(`(() => {
      const box = document.querySelector('.main-menu-primary').getBoundingClientRect();
      return {x:box.x+box.width/2,y:box.y+box.height/2};
    })()`);
    await page('Input.dispatchMouseEvent', { type, ...center, button: 'left', clickCount: 1 });
  }
  await until(present('[data-phase=awaiting_call]'));
  assert.equal(await evaluate(`(async () => {
    const {gameStore,applyDevStoreTransform} = await import('/src/store/gameStore.ts');
    const {assetUrl} = await import('/src/scene/assets.ts');
    window.endingAssetIsVisible = path => [...document.images].some(
      image => image.getAttribute('src') === assetUrl(path) && image.naturalWidth > 0
    );
    const {devLoadSubject,devJumpToNormalEnding} = await import('/src/engine/devTools.ts');
    const audioModule = performance.getEntriesByType('resource')
      .find(entry => new URL(entry.name).pathname === '/src/scene/audio.ts');
    const {getAudioPlaybackContext, isAudioMuted, setAudioMuted} = await import(audioModule?.name ?? '/src/scene/audio.ts');
    const {ctx,out} = getAudioPlaybackContext();
    const analyser = ctx.createAnalyser();
    const waveform = new Float32Array(analyser.fftSize);
    const measurementSink = ctx.createGain();
    measurementSink.gain.value = 0;
    out.connect(analyser).connect(measurementSink).connect(ctx.destination);
    window.endingAudioState = () => ctx.state;
    window.endingIsMuted = isAudioMuted;
    window.endingPeak = () => { analyser.getFloatTimeDomainData(waveform); return Math.max(...waveform.map(Math.abs)); };
    window.setEndingTestMuted = setAudioMuted;
    window.endingTestStore = gameStore;
    window.seedHayes = () => applyDevStoreTransform(gameStore, (engine, catalog) => {
      const fresh = devLoadSubject(engine, 'hayes', catalog);
      const history = devJumpToNormalEnding(fresh, catalog, 'shift_complete').snapshot.verdictHistory
        .filter(entry => entry.subjectId !== 'hayes');
      return {...fresh,snapshot:{...fresh.snapshot,verdictHistory:history}};
    });
    return gameStore.getView().caseIndex;
  })()`), 0);
  await until('window.endingAudioState() === "running"');
  await until('window.endingEvents.filter(event => event.action === "decode" && event.amplitude).length === 8');

  async function seed() {
    await state(`window.seedHayes(); command({type:'call_subject'}); ack();
      command({type:'begin_introduction'}); while (store.getView().phase === 'introduction') advance();`);
    await until(present('[data-phase=investigation]'));
  }

  await seed();
  await state(`const view = store.getView();
    command({type:'apply_verdict',targetDocumentId:view.verdict.targetDocumentId,verdict:'approved'});
    ack(); command({type:'close_verdict_document',sessionId:view.sessionId});
    while (store.getView().phase === 'subject_reaction') advance();`);
  await until(present('[data-ending=normal]'), 10000);
  assert.equal(await evaluate(present('.ending-crt')), false);
  await until(present('.ending-crt'));
  await delay(450);
  await capture('normal-crt');
  await until('window.endingEvents.some(event => event.action === "start" && event.name === "telephone-ring")');
  await until('window.endingPeak() > 0.008');
  assert.match(await evaluate(text('.ending-crt')), /SHIFT COMPLETEYour service is appreciated\.Preserving Humanity\./);
  await until(present(line), 9000);
  for (const expected of ['When are you coming home?', "I'm about to leave.", 'Long day?', 'Nothing out of the ordinary.',
    'We should go somewhere this weekend. Fishing, perhaps?', 'You know I hate fishing.', 'I know, darling.']) {
    await click(line);
    await until(ready);
    assert.equal(await evaluate(text(reveal)), expected);
    if (expected !== 'I know, darling.') await click(line);
  }
  assert.equal(await evaluate(text('.dialogue-action')), '');
  await until(present('.ending-title'));
  assert.equal(await evaluate(present('[data-ending=normal]')), false);
  await until(`${text('.ending-title-lockup p')} === 'Your claim is under review.'`);
  await capture('title');
  await until(present('.ending-credits'));
  let events = await cues();
  assert.equal(starts(events, 'telephone-ring').length, 1);
  assert.ok(Math.abs(soundAt(events, 'telephone-ring') - soundAt(events, 'crt-startup') - 2900) < 230);
  assert.ok(Math.abs(soundAt(events, 'receiver-pickup') - soundAt(events, 'telephone-ring') - 3000) < 230);
  assert.ok(events.some(event => event.action === 'stop' && event.name === 'telephone-line'));
  assert.ok(starts(events, 'title-impact').every(event => event.state === 'running'));
  assert.ok(starts(events, 'ending-theme')[0].loop);
  assert.equal(starts(events, 'desk-slam').length, 0);
  assert.equal(await evaluate(present('.ending-report')), false);
  await click('.ending-skip');
  await until(present('.ending-report'));
  assert.deepEqual(await stats(), [11,11,0]);
  await delay(680);
  await capture('normal-report');
  assert.equal(starts(await cues(), 'ending-theme').length, 1);
  const old = await state('return store.getView().sessionId;');
  await click('.ending-report button');
  await until(present('.main-menu-primary:enabled'));
  assert.notEqual(await state('return store.getView().sessionId;'), old);
  assert.ok((await cues()).some(event => event.action === 'stop' && event.name === 'ending-theme'));
  console.log('PASS Hayes departure, CRT, seven phone lines, decoded audio cues, title, skipped credits, aggregate and reset');

  await click('.main-menu-primary');
  await until(present('[data-phase=awaiting_call]'));
  await page('Emulation.setDeviceMetricsOverride', { width: 1600, height: 800, deviceScaleFactor: 1, mobile: false });
  await seed();
  const zero = await state(`for (const question of store.getView().questions.filter(q => q.category !== 'contextual').slice(0,5)) {
      command({type:'ask_question',questionId:question.questionId});
      while(store.getView().phase === 'dialogue_delivery') advance();
    }
    const view = store.getView();
    command({type:'pin_evidence',evidenceId:view.documents[0].fields[0].evidenceId});
    if (store.getView().phase !== 'investigation') throw new Error('Pin triggered ending');
    command({type:'ask_question',questionId:'hayes.ctx.project_continuity'});
    return store.getView().inquiryBalance.remaining;`);
  assert.equal(zero, 0);
  await until(present('[data-ending=hidden]'));
  await click(line);
  await until(ready);
  assert.equal(await evaluate(text(reveal)), 'What is Project Continuity?');
  await click(line);
  await until(present(line));
  await click(line);
  await until(ready);
  assert.equal(await evaluate(text(reveal)), 'Put that down.');
  await until("window.endingAssetIsVisible('characters/hayes/stern.png')");
  await delay(750);
  await watchInterruption();
  await click(line);
  await until(present('.ending-hidden[data-slam=true]'));
  assert.equal(await evaluate(text(reveal)), "That's my number... That can't be...");
  await until("window.endingAssetIsVisible('characters/hayes/desk-slam.png')");
  await capture('hidden-desk-slam');
  await until('window.sawInterruption');
  assert.equal(await evaluate(present('.dialogue-line button, button.dialogue-line')), false);
  await until(present('.ending-title'));
  await until(present('.ending-credits'));
  const rollTop = await evaluate("document.querySelector('.ending-credit-roll').getBoundingClientRect().y");
  await delay(700);
  assert.ok(await evaluate("document.querySelector('.ending-credit-roll').getBoundingClientRect().y") < rollTop - 10);
  events = await cues();
  assert.equal(starts(events, 'desk-slam').length, 1);
  assert.ok(starts(events, 'heartbeat').length >= 3);
  assert.equal(starts(events, 'telephone-ring').length, 1);
  assert.equal(starts(events, 'title-impact').length, 2);
  assert.equal(starts(events, 'ending-theme').length, 2);
  await until(present('.ending-report'), 38000);
  assert.deepEqual(await stats(), [10,10,0]);
  assert.match(await evaluate(text('.ending-report')), /100%/);
  await click('.ending-report button');
  await until(present('.main-menu-primary:enabled'));
  console.log('PASS zero-balance trigger, seated stern, exact interruption, heartbeat and slam, natural credits, hidden report and actual menu return');

  await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await evaluate('window.setEndingTestMuted(true)');
  await click('.main-menu-primary');
  await until(present('[data-phase=awaiting_call]'));
  await seed();
  await state("command({type:'ask_question',questionId:'hayes.ctx.project_continuity'});");
  await until(ready);
  await click(line);
  await until(ready);
  await watchInterruption();
  await click(line);
  await until(present('button[aria-label="Reveal line through the interruption"]'));
  await click(line);
  await until(present('.ending-hidden[data-slam=true]'));
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".ending-hidden .scene-master")).animationName'), 'none');
  assert.match(await evaluate(text(reveal)), /That can't be\.\.\.$/);
  await until('window.sawInterruption');
  await until(present('.ending-title'));
  await until('window.endingIsMuted() && (window.endingAudioState() === "suspended" || window.endingPeak() < 0.001)');
  await until(present('.ending-credit-roll[data-static=true]'));
  assert.equal(await evaluate(text('.ending-skip')), 'Continue to report ›');
  assert.match(await evaluate(text('.ending-credit-roll')), /Lead DeveloperArmaghan/);
  await click('.ending-skip');
  await until(present('.ending-report'));
  await click('.ending-report button');
  await until(present('.main-menu-primary:enabled'));
  console.log('PASS reduced motion, early reveal beat, muted title, static credits and replay');
  console.log(`PH07 visual captures: ${captures}`);
}
