import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

export async function verifyMainMenu(page, origin, development) {
  const phase = 'document.querySelector("[data-menu-phase]")?.dataset.menuPhase';
  const button = 'document.querySelector(".main-menu-primary")';
  const camera = 'new DOMMatrix(getComputedStyle(document.querySelector(".main-menu-world")).transform)';
  const key = async (name, code, shift = false) => {
    const params = { key: name, code: name, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, modifiers: shift ? 8 : 0 };
    await page('Input.dispatchKeyEvent', { type: 'keyDown', ...params, ...(name === 'Enter' ? { text: '\r' } : {}) });
    await page('Input.dispatchKeyEvent', { type: 'keyUp', ...params });
  };

  async function evaluate(expression) {
    const result = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  }

  async function until(expression) {
    for (let attempt = 0; attempt < 600; attempt++) {
      try {
        if (await evaluate(`Boolean(${expression})`)) return;
      } catch (error) {
        if (!/context was destroyed|Cannot find context/i.test(error.message)) throw error;
      }
      await delay(40);
    }
    throw new Error(`Menu condition timed out: ${expression}`);
  }

  async function open(url = origin) {
    assert.equal((await page('Page.navigate', { url })).errorText, undefined);
    if (!development && url === origin) {
      await until('document.querySelector(".broadcast-skip")');
      await evaluate('void document.querySelector(".broadcast-skip").click()');
    }
  }

  const assetPaths = ['/assets/menu/hallway-master-v1.png', '/assets/menu/hand-reach.png',
    '/assets/menu/hand-grip.png', '/assets/branding/logo.svg'];
  const expectedPaths = assetPaths.map(path => new URL(`.${path}`, origin).pathname);
  for (const [width, height] of [[1920, 1080], [1366, 768], [1280, 720], [1600, 800]]) {
    await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await open();
    await until(`${phase} === 'idle' && (${button})?.disabled === false && [...document.images].length === 4 &&
      [...document.images].every(image => image.complete && image.naturalWidth > 0)`);
    if (development) {
      assert.deepEqual((await evaluate('[...document.images].map(img => new URL(img.src).pathname)')).sort(), expectedPaths.toSorted());
    } else {
      assert.ok(await evaluate("[...document.images].every(img => img.src.startsWith('blob:'))"));
      const requested = await evaluate("performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname)");
      assert.ok(expectedPaths.every(path => requested.includes(path)));
    }
    assert.equal(await evaluate("document.querySelector('.main-menu-stage canvas, .menu-fog, .menu-dust') === null"), true);
    assert.deepEqual(await evaluate(`['.menu-light-falloff', '.menu-lamp'].map(selector =>
      getComputedStyle(document.querySelector(selector)).mixBlendMode)`), ['multiply', 'screen']);
    const bounds = await evaluate(`(() => {
      const stage = document.querySelector('.main-menu-stage').getBoundingClientRect();
      const nav = document.querySelector('.main-menu-nav');
      const begin = ${button};
      const target = begin.getBoundingClientRect();
      return { width: stage.width, height: stage.height, x: stage.x, y: stage.y,
        registered: nav.parentElement.className === 'main-menu-world',
        hit: document.elementFromPoint(target.x + target.width / 2, target.y + target.height / 2) === begin };
    })()`);
    assert.ok(bounds.registered && bounds.hit);
    assert.ok(Math.abs(bounds.width / bounds.height - 1672 / 941) < 0.001);
    assert.ok(Math.abs(bounds.x * 2 + bounds.width - width) < 1 && Math.abs(bounds.y * 2 + bounds.height - height) < 1);
    const edge = { x: bounds.x + bounds.width - 3, y: bounds.y + 3 };
    await page('Input.dispatchMouseEvent', { type: 'mouseMoved', ...edge });
    await until(`${camera}.e > -33 && ${camera}.f < -27`);
    const covers = await evaluate(`(() => {
      const inverse = (${camera}).inverse();
      return [[0, 0], [1672, 0], [1672, 941], [0, 941]].every(([x,y]) => {
        const p = inverse.transformPoint(new DOMPoint(x, y));
        return p.x >= 0 && p.x <= 1672 && p.y >= 0 && p.y <= 941;
      });
    })()`);
    assert.ok(covers);
    if (bounds.x > 10) {
      await page('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
      await until(`Math.abs(${camera}.e + 41.8) < 0.5`);
    }
  }

  if (development) {
    assert.equal(await evaluate(`(async () => {
      const { gameStore } = await import('/src/store/index.ts');
      window.started = [];
      gameStore.subscribe(view => window.started.push(view.phase));
      return gameStore.getView().phase;
    })()`), 'session_init');
  }
  assert.equal(await evaluate('document.querySelector(".interrogation-stage")'), null);
  await key('Tab', 9);
  assert.equal(await evaluate('document.activeElement.textContent'), 'Begin Shift');
  await key('Tab', 9);
  assert.equal(await evaluate('document.activeElement.textContent'), 'Settings');
  await key('Enter', 13);
  await until('document.querySelector(".main-menu-dialog")?.open && document.activeElement.closest(".main-menu-dialog")');
  await key('Tab', 9);
  // Chromium may include the location bar in the tab cycle of a native modal.
  if (!await evaluate('document.activeElement.closest(".main-menu-dialog") !== null')) await key('Tab', 9);
  assert.equal(await evaluate('document.activeElement.closest(".main-menu-dialog") !== null'), true);
  await key('Escape', 27);
  await until('document.querySelector(".main-menu-dialog")?.open === false');
  assert.equal(await evaluate('document.activeElement.textContent'), 'Settings');
  await key('Tab', 9);
  assert.equal(await evaluate('document.activeElement.textContent'), 'Credits');
  await key('Enter', 13);
  await until('document.querySelector(".ending-credits .ending-skip")');
  await evaluate('void document.querySelector(".ending-credits .ending-skip").click()');
  await until('document.querySelector(".main-menu-primary:enabled")');

  await evaluate(`window.openingTrace = [];
    const recordOpening = now => {
      const frame = document.querySelector('[data-menu-phase]');
      if (!frame) return;
      const hands = [...frame.querySelectorAll('.opening-hand')].map(hand => Number(getComputedStyle(hand).opacity));
      const m = ${camera};
      const lamp = Number(getComputedStyle(frame.querySelector('.menu-lamp')).opacity);
      const black = Number(getComputedStyle(frame.querySelector('.opening-blackout')).opacity);
      const room = document.querySelector('.interrogation-stage');
      window.openingTrace.push({ now, phase: frame.dataset.menuPhase, hands, scale: Math.hypot(m.a, m.b),
        knob: [694 * m.a + 433 * m.c + m.e, 694 * m.b + 433 * m.d + m.f],
        lamp, black, room: !!room,
        inert: !!room?.closest('[inert]') });
      requestAnimationFrame(recordOpening);
    };
    requestAnimationFrame(recordOpening);
    (${button}).focus();`);
  await key('Enter', 13);
  await evaluate(`(${button}).click(); (${button}).click()`);
  await until('!document.querySelector("[data-menu-phase]") && document.querySelector("[data-phase=awaiting_call]")');
  const trace = await evaluate('window.openingTrace');
  const approach = trace.filter(frame => frame.phase === 'opening');
  assert.ok(approach.some(frame => frame.scale > 1.2 && frame.scale < 2.4));
  assert.ok(approach.some(frame => frame.hands[0] > 0.5) && approach.some(frame => frame.hands[1] === 1));
  assert.ok(approach.every(frame => !(frame.hands[0] > 0 && frame.hands[1] > 0) && !frame.room));
  assert.ok(approach.every(frame => frame.lamp > 0.70 && frame.lamp < 0.82));
  for (const frame of approach.filter(frame => frame.hands[1] === 1)) {
    assert.ok(Math.abs(frame.knob[0] - 400) < 0.01 && Math.abs(frame.knob[1] - 610) < 0.01);
  }
  const blackout = trace.filter(frame => frame.phase === 'blackout');
  const reveal = trace.filter(frame => frame.phase === 'room-fade');
  assert.ok(blackout.length > 0 && blackout.every(frame => frame.black === 1));
  assert.ok(reveal.some(frame => frame.black > 0.2 && frame.black < 0.8));
  assert.ok(reveal.every(frame => frame.room && frame.inert));
  const duration = trace.at(-1).now - approach[0].now;
  assert.ok(duration > 3600 && duration < 4400, `Opening took ${duration}ms`);
  if (development) assert.deepEqual(await evaluate('window.started'), ['awaiting_call']);
  assert.equal(await evaluate('document.activeElement.getAttribute("aria-label")'), 'Call subject');
  await key('Enter', 13);
  await until('document.querySelector("[data-phase=awaiting_introduction] .subject-hotspot")');
  await evaluate('document.querySelector(".subject-hotspot").click()');
  await until('document.querySelector("[data-phase=introduction]")');
  console.log('PASS main menu layout, camera, keyboard dialogs, registered opening and single gameplay entry');

  if (development) {
    await page('Network.enable');
    await page('Network.setCacheDisabled', { cacheDisabled: true });
    await page('Network.setBlockedURLs', { urls: ['*/hand-grip.png'] });
    await open();
    await until(`${phase} === 'idle' && (${button})?.disabled === false && document.querySelector('.opening-hand')?.naturalWidth > 0`);
    await evaluate(`(${button}).click()`);
    await until(`${phase} === 'opening' && Math.abs(${camera}.e + 1473.8) < 0.01 &&
      getComputedStyle(document.querySelector('.opening-hand')).opacity === '1'`);
    await until('!document.querySelector("[data-menu-phase]") && document.querySelector("[data-phase=awaiting_call]")');
    await page('Network.setBlockedURLs', { urls: [] });
    await page('Network.setCacheDisabled', { cacheDisabled: false });
  }

  await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await open();
  await until(`${phase} === 'idle' && (${button})?.disabled === false`);
  const still = await evaluate(`(${camera}).toString()`);
  await page('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 650, y: 80 });
  await delay(500);
  assert.equal(await evaluate(`(${camera}).toString()`), still);
  await evaluate(`(${button}).click()`);
  await until(`${phase} === 'blackout'`);
  assert.equal(await evaluate(`(${camera}).toString()`), still);
  await until('!document.querySelector("[data-menu-phase]") && document.querySelector("[data-phase=awaiting_call]")');
  await page('Emulation.setEmulatedMedia', { features: [] });
  if (development) {
    await open(new URL('?view=empty', origin).href);
    await until('document.querySelector(".interrogation-stage") && !document.querySelector("[data-menu-phase]")');
    await open(new URL('?view=game', origin).href);
    await until('document.querySelector("[data-phase=awaiting_call]") && !document.querySelector("[data-menu-phase]")');
  }
  console.log(development ? 'PASS reduced motion, missing artwork recovery and existing dev routes' : 'PASS reduced-motion production opening');
}
