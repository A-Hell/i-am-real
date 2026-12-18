import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export async function verifyPh08Audio(page, origin) {
  const output = process.env.IAR_PH08_LISTEN ? await mkdtemp(join(tmpdir(), 'iar-ph08-mix-')) : null;
  const evaluate = async (expression) => {
    const result = await page('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
    return result.result.value;
  };
  const until = async (expression, timeout = 9000) => {
    const deadline = Date.now() + timeout;
    do {
      const value = await evaluate(expression);
      if (value) return value;
      await delay(30);
    } while (Date.now() < deadline);
    throw new Error(`Audio condition timed out: ${expression}`);
  };
  const selector = query => `document.querySelector(${JSON.stringify(query)})`;
  const click = query => evaluate(`void ${selector(query)}.click()`);
  const phase = name => `Boolean(${selector(`[data-phase="${name}"]`)})`;
  const events = () => evaluate('window.ph08');
  const starts = (records, name) => records.filter(event => event.type === 'start' && event.name === name);
  async function saveMix(name) {
    if (!output) return;
    const data = await evaluate('window.takePh08Mix()');
    await writeFile(join(output, `${name}.wav`), Buffer.from(data, 'base64'));
  }

  await page('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    const urls = new WeakMap(), names = new WeakMap(), gainBySource = new WeakMap();
    const gainOwners = new WeakMap();
    window.ph08 = [];
    const blobs = new WeakMap();
    const responseBlob = Response.prototype.blob;
    Response.prototype.blob = async function () {
      const blob = await responseBlob.call(this);
      if (this.url.includes('/audio/ph08/')) blobs.set(blob, this.url);
      return blob;
    };
    const bytes = Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer = async function () {
      const data = await bytes.call(this);
      const name = blobs.get(this);
      if (name) urls.set(data, name);
      return data;
    };
    const decode = OfflineAudioContext.prototype.decodeAudioData;
    OfflineAudioContext.prototype.decodeAudioData = function (data, ...args) {
      const url = urls.get(data);
      const actual = decode.call(this, data, ...args);
      return url ? actual.then(buffer => {
        const name = new URL(url).pathname.split('/').at(-1).replace('.ogg', '');
        names.set(buffer, name);
        const samples = buffer.getChannelData(0);
        let peak = 0, loudest = 0;
        for (let i = 0; i < samples.length; i++) {
          if (Math.abs(samples[i]) > peak) { peak = Math.abs(samples[i]); loudest = i; }
        }
        const edge = Math.abs(samples[0] - samples.at(-1));
        window.ph08.push({type:'decode', name, url, duration: buffer.duration, peak, peakAt: loudest / buffer.sampleRate, edge});
        return buffer;
      }) : actual;
    };
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function(destination, ...args) {
      if (this instanceof AudioBufferSourceNode && destination instanceof GainNode) {
        gainBySource.set(this, destination);
        gainOwners.set(destination.gain, this);
      }
      return connect.call(this, destination, ...args);
    };
    for (const type of ['start','stop']) {
      const original = AudioBufferSourceNode.prototype[type];
      AudioBufferSourceNode.prototype[type] = function (...args) {
        const name = names.get(this.buffer);
        if (name) window.ph08.push({type,name,now:this.context.currentTime,when:args[0],offset:args[1],
          loop:this.loop,level:gainBySource.get(this)?.gain.value,
          phase:document.querySelector('[data-menu-phase]')?.dataset.menuPhase});
        return original.apply(this,args);
      };
    }
    const ramp = AudioParam.prototype.linearRampToValueAtTime;
    AudioParam.prototype.linearRampToValueAtTime = function(value, until) {
      const source = gainOwners.get(this), name = names.get(source?.buffer);
      if (name) window.ph08.push({type:'ramp',name, value, seconds:until-source.context.currentTime});
      return ramp.call(this,value,until);
    };
    if (${Boolean(output)}) {
      const compressor = AudioContext.prototype.createDynamicsCompressor;
      let chunks = [], sampleRate = 24000;
      AudioContext.prototype.createDynamicsCompressor = function() {
        const node = compressor.call(this);
        const tap = this.createScriptProcessor(2048, 1, 1);
        sampleRate = this.sampleRate / 2;
        tap.onaudioprocess = event => {
          const input = event.inputBuffer.getChannelData(0);
          const samples = new Int16Array(input.length / 2);
          for (let i = 0; i < samples.length; i++) samples[i] = Math.round(32767 *
            Math.min(1,Math.max(-1,(input[2*i] + input[2*i+1]) / 2)));
          chunks.push(samples);
        };
        node.connect(tap).connect(this.destination);
        return node;
      };
      window.takePh08Mix = () => {
        const length = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
        const bytes = new Uint8Array(44 + length);
        const view = new DataView(bytes.buffer);
        const tag = (at,name) => bytes.set(Array.from(name,letter=>letter.charCodeAt(0)),at);
        tag(0,'RIFF'); view.setUint32(4,length+36,true); tag(8,'WAVE');
        tag(12,'fmt '); view.setUint32(16,16,true); view.setUint16(20,1,true); view.setUint16(22,1,true);
        view.setUint32(24,sampleRate,true); view.setUint32(28,sampleRate*2,true);
        view.setUint16(32,2,true); view.setUint16(34,16,true); tag(36,'data'); view.setUint32(40,length,true);
        let at=44;
        for (const chunk of chunks) { bytes.set(new Uint8Array(chunk.buffer),at); at+=chunk.byteLength; }
        chunks=[];
        let binary='';
        for(let i=0;i<bytes.length;i+=8192) binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
        return btoa(binary);
      };
    }
  })()` });
  await page('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await page('Page.navigate', { url: origin });
  await until(`Boolean(${selector('.main-menu-primary:enabled')})`);
  await until('window.ph08.filter(event => event.type === "decode").length === 21');
  let records = await events();
  const basePath = new URL('assets/audio/ph08/', origin).pathname;
  assert.ok(records.every(event => new URL(event.url).pathname.startsWith(basePath) && event.peak > 0));
  assert.ok(records.find(event => event.name === 'ventilation').edge < 0.02);
  console.log('Key clip peaks (seconds):', records.filter(event =>
    ['room-door-close','menu-latch','stamp-impact'].includes(event.name)).map(event => [event.name,event.peakAt]));
  assert.equal(starts(records, 'main-theme-preserving-humanity').length, 0);
  const key = async (name, code) => {
    const params = { key: name, code: name, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code };
    await page('Input.dispatchKeyEvent', { type: 'keyDown', ...params, ...(name === 'Enter' ? { text: '\r' } : {}) });
    await page('Input.dispatchKeyEvent', { type: 'keyUp', ...params });
  };
  await key('Tab', 9);
  await until('window.ph08.some(event => event.type === "start" && event.name === "main-theme-preserving-humanity")');
  await click('.main-menu-choice:nth-of-type(2)');
  await until(`${selector('.main-menu-dialog')}?.open`);
  await key('Escape', 27);
  assert.equal(starts(await events(), 'main-theme-preserving-humanity').length, 1);

  if (output) await delay(4000);
  await click('.main-menu-primary');
  await until(`${phase('awaiting_call')} && !${selector('.main-menu-viewport')}`);
  await until('window.ph08.filter(event => event.name === "ventilation" && event.type === "start").length === 2');
  await saveMix('menu-approach');
  records = await events();
  for (const name of ['officer-step-01','officer-step-02','menu-handle','menu-latch']) assert.equal(starts(records, name).length, 1);
  assert.equal(starts(records,'menu-latch')[0].phase, 'blackout');
  assert.equal(starts(records,'menu-latch')[0].offset, 0.038);
  assert.equal(starts(records,'officer-step-01')[0].offset, 0);
  const fade = records.find(event => event.type === 'ramp' && event.name === 'main-theme-preserving-humanity' && event.value === 0);
  assert.ok(Math.abs(fade.seconds - 1.5) < 0.025);
  assert.ok(records.some(event => event.type === 'stop' && event.name === 'ventilation'));
  assert.equal(starts(records,'room-door-open').length, 0);
  assert.equal(records.filter(event => event.name === 'ventilation' && event.type === 'start').length, 2);

  await click('[aria-label="Call subject"]');
  await until(phase('awaiting_introduction'));
  await saveMix('room-arrival');
  records = await events();
  const steps = records.filter(event => event.type === 'start' && event.name.startsWith('subjects-step-'));
  assert.equal(steps.length, 6);
  assert.ok(steps.slice(1).every((step, i) => step.name !== steps[i].name && step.level > steps[i].level));
  assert.equal(starts(records,'room-door-open').length, 1);
  assert.equal(starts(records,'room-door-close').length, 1);
  const open = starts(records,'room-door-open')[0];
  const close = starts(records,'room-door-close')[0];
  assert.ok(Math.abs(close.when - open.when + 0.125 - 1.323) < 0.07);
  assert.equal(starts(records,'main-theme-preserving-humanity').length, 1);

  await click('.subject-hotspot');
  for (let i = 0; i < 8 && !(await evaluate(phase('investigation'))); i++) {
    await until(`Boolean(${selector('.dialogue-line')})`);
    await click('.dialogue-line');
    await delay(70);
  }
  await until(phase('investigation'));
  await click('[aria-label="Inspect documents"]');
  await until(`Boolean(${selector('.inspection-sheet')})`);
  await click('[aria-label="Next document"]');
  await click('[aria-label="Close inspection"]');
  await click('[aria-label="Pick up Approve stamp"]');
  await until(`Boolean(${selector('.document-determination-target')})`);
  await click('.document-determination-target');
  await until(phase('awaiting_verdict_close'));
  await saveMix('dialogue-and-desk');
  records = await events();
  for (const name of ['paper-pickup','paper-rustle','stamp-pickup','stamp-impact']) assert.equal(starts(records,name).length, 1);
  const stamp = starts(records,'stamp-impact')[0];
  assert.equal(stamp.offset, 0);
  assert.ok(Math.abs(stamp.when - stamp.now - 0.18) < 0.025);
  await click('[aria-label="Close inspection"]');
  for (let i = 0; i < 8 && !(await evaluate(phase('subject_departing'))); i++) {
    await until(`Boolean(${selector('.dialogue-line')})`);
    await click('.dialogue-line');
    await delay(70);
  }
  await until(phase('awaiting_call'));
  if (output) await delay(550);
  await saveMix('reaction-and-departure');
  records = await events();
  assert.equal(starts(records,'room-door-close').length, 2);
  const exit = records.filter(event => event.type === 'start' && event.name.startsWith('subjects-step-')).slice(6);
  assert.equal(exit.length, 6);
  assert.ok(exit.slice(1).every((step, i) => step.name !== exit[i].name && step.level < exit[i].level));
  console.log('PASS 21 decoded assets, gesture, theme continuity/fade, menu latch, room motion sync, desk cues and departure');
  await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page('Page.navigate', { url: origin });
  await until(`Boolean(${selector('.main-menu-primary:enabled')})`);
  await until('window.ph08.filter(event => event.type === "decode").length === 21');
  await key('Tab', 9);
  await until('window.ph08.some(event => event.type === "start" && event.name === "main-theme-preserving-humanity")');
  await click('.main-menu-primary');
  await until(`${phase('awaiting_call')} && !${selector('.main-menu-viewport')}`);
  records = await events();
  assert.equal(starts(records,'officer-step-01').length, 0);
  assert.equal(starts(records,'officer-step-02').length, 0);
  assert.equal(starts(records,'menu-handle').length, 0);
  assert.equal(starts(records,'menu-latch').length, 1);
  const briefFade = records.find(event => event.type === 'ramp' && event.name === 'main-theme-preserving-humanity' && event.value === 0);
  assert.ok(Math.abs(briefFade.seconds - 0.24) < 0.025);
  console.log('PASS reduced-motion menu fade, skipped travel cues and single cut latch');
  if (output) console.log('Post-compressor browser audio:', output);
}
