import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

export async function verifyStartup(page, origin) {
  const target = 'characters/hayes/desk-slam.png';
  const run = async (expression) => {
    const result = await page('Runtime.evaluate', { expression, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  const until = async expression => {
    const deadline = Date.now() + 35_000;
    do {
      try {
        const value = await run(expression);
        if (value) return value;
      } catch (error) {
        if (!/context|unloaded/i.test(error.message)) throw error;
      }
      await delay(40);
    } while (Date.now() < deadline);
    const phase = await run("document.querySelector('[data-phase]')?.dataset.phase");
    throw new Error(`Startup condition timed out: ${expression}. Game phase: ${phase}`);
  };
  const monitor = `(() => {
    const nativeFetch = window.fetch.bind(window);
    const counts = Object.create(null);
    const pending = new Promise(resolve => { window.releaseLateAsset = resolve; });
    const target = ${JSON.stringify(target)};
    const mode = new URLSearchParams(location.search).get('startupTest');
    let active = 0;
    const log = window.startupProbe = { counts, maximum: 0, logged: [] };
    document.addEventListener('play', () => {
      if (document.querySelector('.startup-viewport')) log.playedDuringStartup = true;
    }, true);
    new MutationObserver(() => {
      const progress = document.querySelector('.startup-track');
      if (progress) log.logged.push(Number(progress.getAttribute('aria-valuenow')));
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-valuenow'] });
    window.fetch = async (url, opts) => {
      const path = new URL(url, location.href).pathname.split('/assets/')[1];
      if (!path) return nativeFetch(url, opts);
      counts[path] = (counts[path] || 0) + 1;
      if (log.denyNewRequests) throw new Error('Unexpected runtime network request for ' + path);
      log.maximum = Math.max(log.maximum, ++active);
      try {
        if (path === target) {
          if (mode === 'retry' && counts[path] <= 2) return new Response(null, { status: 404 });
          if (mode === 'delay') await pending;
        }
        return await nativeFetch(url, opts);
      } finally {
        active--;
      }
    };
  })();`;
  await page('Page.addScriptToEvaluateOnNewDocument', { source: monitor });
  const open = async mode => {
    const url = new URL(origin);
    url.searchParams.set('startupTest', mode);
    assert.equal((await page('Page.navigate', { url: url.href })).errorText, undefined);
    await until(`location.href === ${JSON.stringify(url.href)} && Boolean(document.querySelector('.startup-stage'))`);
  };
  const phase = status => `document.querySelector('.startup-stage')?.dataset.status === '${status}'`;
  const hasBroadcast = "Boolean(document.querySelector('.broadcast-stage'))";
  const hasMenu = "Boolean(document.querySelector('.main-menu-primary:enabled'))";

  await page('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await open('delay');
  await until(`startupProbe.counts['${target}'] && Object.keys(startupProbe.counts).length > 80`);
  assert.equal(await run(hasBroadcast), false);
  assert.equal(await run(hasMenu), false);
  assert.ok(await run("Number(document.querySelector('.startup-track').getAttribute('aria-valuenow')) < 100"));
  await until("document.querySelector('.startup-brand img')?.naturalWidth > 0");
  for (const [width, height] of [[1920,1080],[1366,768],[1280,720],[1600,800],[390,844]]) {
    await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    const box = await run("JSON.stringify(document.querySelector('.startup-stage').getBoundingClientRect())").then(JSON.parse);
    assert.ok(Math.abs(box.width / box.height - 16 / 9) < .02);
    assert.ok(box.width <= width + 1 && box.height <= height + 1);
    const hint = await run(`(() => {
      const node = document.querySelector('.startup-fullscreen-hint');
      const note = node.getBoundingClientRect();
      const bar = document.querySelector('.startup-track').getBoundingClientRect();
      return { visible: note.height > 0, left: note.left, top: note.top, barLeft: bar.left, barBottom: bar.bottom };
    })()`);
    assert.equal(hint.visible, width > 600);
    if (hint.visible) {
      assert.equal(hint.left, hint.barLeft);
      assert.ok(hint.top > hint.barBottom);
    }
  }
  await run('void releaseLateAsset()');
  await until(phase('ready'));
  const cold = await run('Math.round(performance.now())');
  const coverage = await run('startupProbe.counts');
  assert.equal(await run('startupProbe.playedDuringStartup'), undefined);
  assert.ok(await run('startupProbe.maximum <= 5'));
  assert.ok(await run('startupProbe.logged.every((n,i,list) => !i || n >= list[i-1])'));
  assert.ok(Object.values(coverage).every(count => count === 1));
  for (const subject of ['mara','elias','walter','nora','victor','daniel','adrian','clara','simon','rajiv','hayes']) {
    for (const pose of ['neutral','entrance','departure','blink']) assert.equal(coverage[`characters/${subject}/${pose}.png`], 1);
    assert.equal(coverage[`portraits/${subject}-id.png`], 1);
  }
  for (const path of [target, 'characters/hayes/standing.png', 'broadcast/timeline.json',
    'broadcast/audio/broadcast-a2-final-mix.mp3', 'audio/ending/ending-theme.ogg',
    'audio/ending/telephone-ring.ogg', 'audio/ph08/music/main-theme-preserving-humanity.ogg',
    'documents/aged-paper.png', 'documents/seals/hra.png', 'fonts/dm-mono.ttf']) assert.equal(coverage[path], 1);
  assert.ok(Object.keys(coverage).every(path => !/chair-scrape|\.mp4$|^docs\//.test(path)));
  await run('startupProbe.denyNewRequests = true');
  await page('Network.enable');
  await page('Network.setBlockedURLs', { urls: ['*/assets/*'] });
  await page('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await until(hasBroadcast);
  await until("Boolean(document.querySelector('.broadcast-caption')?.textContent.trim())");
  await run("document.querySelector('.broadcast-skip').click()");
  await until(hasMenu);
  await run("document.querySelector('.main-menu-primary').click()");
  await until("Boolean(document.querySelector('[data-phase=awaiting_call]')) && !document.querySelector('.main-menu-viewport')");
  await until("[...document.images].every(img=>img.complete && img.naturalWidth>0)");
  await until("Boolean(document.querySelector('[aria-label=\"Call subject\"]:enabled'))");
  const point = await run(`(() => {
    const box = document.querySelector('[aria-label="Call subject"]').getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  })()`);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page('Input.dispatchMouseEvent', { ...point, type, button: 'left', clickCount: 1 });
  }
  await until("Boolean(document.querySelector('[data-phase=awaiting_introduction] .subject-hotspot'))");
  await run("document.querySelector('.subject-hotspot').click()");
  await until("Boolean(document.querySelector('[data-phase=introduction]'))");
  assert.equal(await run('Object.keys(startupProbe.counts).length'), Object.keys(coverage).length);
  await page('Network.setBlockedURLs', { urls: [] });
  console.log(`PASS held late asset, monotonic gate, five-request maximum, all eleven subjects, five layouts and cache-only intro/menu/first CALL. ${Object.keys(coverage).length} files, ${cold} ms to ready with test hold.`);

  await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await open('retry');
  await until(phase('failed'));
  assert.equal(await run("Boolean(document.querySelector('.startup-fullscreen-hint'))"), false);
  assert.equal(await run(hasBroadcast), false);
  assert.equal(await run(`startupProbe.counts['${target}']`), 2);
  await run("document.querySelector('.startup-progress button').click()");
  await until(hasBroadcast);
  assert.equal(await run(`startupProbe.counts['${target}']`), 3);
  assert.ok(await run(`Object.entries(startupProbe.counts).every(([path,count])=>path==='${target}' || count===1)`));
  console.log('PASS required 404, Retry only failed file, reduced-motion handoff');

  const warmUrl = new URL('?startupTest=warm', origin).href;
  await page('Page.navigate', { url: warmUrl });
  await until(`location.href === ${JSON.stringify(warmUrl)} && ${hasBroadcast}`);
  const warm = await run("Math.round(performance.now())");
  const transfer = await run(`performance.getEntriesByType('resource').filter(entry =>
    Object.hasOwn(startupProbe.counts, new URL(entry.name).pathname.split('/assets/')[1])
  ).reduce((sum, entry) => sum + entry.transferSize, 0)`);
  console.log(`PASS warm reload, ${warm} ms to broadcast and ${transfer} asset transfer bytes including HTTP headers`);
}
