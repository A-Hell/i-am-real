import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

export async function verifyInvestigation(page, origin, output) {
  await mkdir(output, { recursive: true });
  const dialogue = '.dialogue-line';
  const question = '.question-options button';
  const subject = '[data-layer="subject"] > img.scene-art';
  const documents = 'button[aria-label="Inspect documents"]';
  const notebook = 'button[aria-label="Open notebook"]';
  const next = 'button[aria-label="Next document"]';
  const previous = 'button[aria-label="Previous document"]';
  const panel = 'dialog[open]';

  async function evaluate(expression) {
    const result = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  }

  async function until(expression) {
    for (let attempt = 0; attempt < 120; attempt++) {
      try {
        if (await evaluate(`Boolean(${expression})`)) return;
      } catch (error) {
        if (!/context/i.test(error.message)) throw error;
      }
      await delay(40);
    }
    throw new Error(`Browser condition timed out: ${expression}`);
  }

  async function click(selector, label) {
    const point = await evaluate(`(() => {
      const button = [...document.querySelectorAll(${JSON.stringify(selector)})].find(button =>
        ${label === undefined ? 'true' : `button.textContent.trim() === ${JSON.stringify(label)}`});
      if (!button || button.disabled) return null;
      button.scrollIntoView({ block: 'nearest' });
      const rect = button.getBoundingClientRect();
      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
      return { x, y, hit: button.contains(document.elementFromPoint(x, y)) };
    })()`);
    assert.ok(point?.hit, `Obscured or unavailable: ${selector} ${label ?? ''}`);
    await page('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1 });
    await page('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x, y: point.y, button: 'left', clickCount: 1 });
  }

  async function capture(name) {
    await until('document.fonts.status === "loaded" && [...document.images].every(img => img.complete && img.naturalWidth > 0)');
    await evaluate(`Promise.all(document.querySelector('.document-inquiries')?.getAnimations()
      .map(animation => animation.finished.catch(() => {})) ?? []).then(() => true)`);
    const { data } = await page('Page.captureScreenshot', { format: 'webp', quality: 92 });
    await writeFile(join(output, `${name}.webp`), Buffer.from(data, 'base64'));
  }

  function resize(width, height) {
    return page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  }

  async function finishDialogue() {
    for (let attempts = 0; attempts < 8; attempts++) {
      if (!(await evaluate(`Boolean(document.querySelector('${dialogue}'))`))) return;
      await click(dialogue);
    }
    assert.fail('Dialogue did not finish');
  }

  await resize(1920, 1080);
  await page('Page.navigate', { url: origin });
  await until('document.querySelector(\'button[aria-label="Call subject"]\')?.disabled === false');
  await click(notebook);
  assert.equal(await evaluate(`document.querySelector('${panel} .notebook-copy').textContent`), 'No screening testimony recorded.');
  await click(`${panel} button`, 'Personal journal');
  assert.ok(await evaluate(`document.querySelector('${panel} .notebook-copy').textContent.trim().length > 0`));
  await click(`${panel} button[aria-label="Close inspection"]`);

  await click('button[aria-label="Call subject"]');
  await until(`document.querySelector('${dialogue}')?.dataset.complete === 'false'`);
  await click(dialogue);
  assert.equal(await evaluate(`document.querySelector('.dialogue-reveal').textContent`), 'Introduce yourself.');
  await click(dialogue);
  await until('document.querySelector(".screening-speaker")?.textContent === "Mara Ellis"');
  assert.equal(await evaluate('document.querySelector(".dialogue-line").dataset.complete'), 'false');
  await click(dialogue);
  assert.match(await evaluate('document.querySelector(".dialogue-reveal").textContent'), /I am real\.$/);
  await capture('dialogue-1920x1080');
  await click(dialogue);
  await until('document.querySelector(\'[data-phase="investigation"]\')');
  await capture('desk-1920x1080');

  const aligned = await evaluate(`(() => {
    const base = document.querySelector(${JSON.stringify(subject)}), blink = document.querySelector('.seated-blink-art');
    const contact = document.querySelector('.seated-contact-art');
    window.neutralFrame = base;
    const box = base.getBoundingClientRect();
    return [contact, blink].every(img => {
      const rect = img.getBoundingClientRect();
      return ['x', 'y', 'width', 'height'].every(key => Math.abs(rect[key] - box[key]) < .01);
    }) && contact.src === base.src;
  })()`);
  assert.ok(aligned);
  await until('Number(getComputedStyle(document.querySelector(".seated-blink-art")).opacity) === 1');
  assert.ok(await evaluate(`window.neutralFrame === document.querySelector(${JSON.stringify(subject)})`));
  await evaluate(`(() => {
    const animation = document.querySelector('.seated-blink-art').getAnimations()[0];
    animation.pause();
    animation.currentTime = animation.effect.getTiming().duration * .9;
  })()`);
  await capture('blink-1920x1080');
  await evaluate('document.querySelector(".seated-blink-art").getAnimations()[0].play()');
  await until('Number(getComputedStyle(document.querySelector(".seated-blink-art")).opacity) === 0');

  await click('button[aria-label="Speak to Mara Ellis"]');
  for (const category of ['Memory', 'History', 'Identity']) {
    await click('.question-categories button', category);
    assert.equal(await evaluate('document.querySelector(".question-header h2").textContent'), category);
    if (category !== 'Identity') await click('.question-footer button', '‹ Back');
  }
  assert.match(await evaluate('document.querySelector(".inquiry-count").textContent'), /^5 \/ 5/);
  await capture('identity-1920x1080');
  await click(question, 'Where do you live?');
  await finishDialogue();
  assert.match(await evaluate('document.querySelector(".inquiry-count").textContent'), /^4 \/ 5/);
  await click(`${question}:has(small)`);
  await finishDialogue();
  assert.match(await evaluate('document.querySelector(".inquiry-count").textContent'), /^4 \/ 5/);
  await click('.question-footer button[aria-label="Close questions"]');

  await click(documents);
  assert.equal(await evaluate('document.querySelector(".inspection-count").textContent'), '1 / 3');
  assert.equal(await evaluate('document.querySelector(".document-inquiries") === null'), true);
  assert.match(await evaluate('document.querySelector(".paper-document dd").textContent'), /Mara Ellis/);
  await delay(400);
  assert.equal(await evaluate('document.querySelector(".document-inquiries") === null'), true);
  const beforePrompt = await evaluate('JSON.stringify(document.querySelector(".paper-document").getBoundingClientRect())');
  await until('document.querySelector(".document-inquiries button")?.textContent.includes("this address")');
  assert.equal(await evaluate('JSON.stringify(document.querySelector(".paper-document").getBoundingClientRect())'), beforePrompt);
  await until('document.querySelector(".document-portrait img")?.naturalWidth > 0');
  assert.match(await evaluate('document.querySelector(".document-portrait img").src'), /\/mara-id\.png$/);
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".document-inquiries")).animationDuration'), '0.35s');
  await capture('hra-1920x1080');
  await click(next);
  assert.equal(await evaluate('document.querySelector(".document-inquiries") === null'), true);
  assert.equal(await evaluate('document.querySelector(".inspection-count").textContent'), '2 / 3');
  await until('document.querySelector(".document-inquiries button")?.textContent.includes("permanent employee")');
  await capture('employment-1920x1080');
  await click(next);
  assert.equal(await evaluate('document.querySelector(".inspection-count").textContent'), '3 / 3');
  await until('document.querySelector(".document-inquiries button")');
  await capture('contractor-1920x1080');
  await click(next);
  assert.equal(await evaluate('document.querySelector(".inspection-count").textContent'), '1 / 3');
  await click(previous);
  assert.equal(await evaluate('document.querySelector(".inspection-count").textContent'), '3 / 3');
  await until('document.querySelector(".document-inquiries button")');
  await click('.document-inquiries button');
  await finishDialogue();
  assert.equal(await evaluate(`document.querySelector('${panel}') === null`), true);

  await click(notebook);
  const testimony = await evaluate('document.querySelector(".notebook-copy").textContent');
  assert.equal(testimony.match(/Lives at 24 Ashford Street\./g)?.length, 1);
  await capture('notebook-testimony-1920x1080');
  await click(`${panel} button`, 'Personal journal');
  await capture('notebook-journal-1920x1080');
  const firstLeaf = await evaluate('document.querySelector(".notebook-copy").textContent');
  await click('button[aria-label="Next notebook page"]');
  assert.notEqual(await evaluate('document.querySelector(".notebook-copy").textContent'), firstLeaf);
  await click('button[aria-label="Previous notebook page"]');
  assert.equal(await evaluate('document.querySelector(".notebook-copy").textContent'), firstLeaf);
  await page('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await page('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await until(`!document.querySelector('${panel}')`);

  // Spend the remaining projected inquiries and verify that replay stays available.
  await click('button[aria-label="Speak to Mara Ellis"]');
  await click('.question-categories button', 'Identity');
  for (let inquiry = 0; inquiry < 3; inquiry++) {
    await click(`${question}:not(:has(small)):enabled`);
    await finishDialogue();
  }
  assert.match(await evaluate('document.querySelector(".inquiry-count").textContent'), /^0 \/ 5/);
  assert.ok(await evaluate(`[...document.querySelectorAll('${question}')].every(button => !button.disabled && button.querySelector('small'))`));
  await click('.question-footer button', '‹ Back');
  await click('.question-categories button', 'History');
  assert.ok(await evaluate(`[...document.querySelectorAll('${question}')].every(button => button.disabled)`));
  await click('.question-footer button[aria-label="Close questions"]');

  for (const [width, height] of [[1366, 768], [1280, 720], [1600, 800], [390, 844]]) {
    await resize(width, height);
    const stageFits = await evaluate(`(() => {
      const rect = document.querySelector('.interrogation-stage').getBoundingClientRect();
      return rect.width <= innerWidth && rect.height <= innerHeight && Math.abs(rect.width / rect.height - 16/9) < .002;
    })()`);
    assert.ok(stageFits, `Stage did not fit ${width} × ${height}`);
    await click(documents);
    assert.ok(await evaluate(`(() => {
      const rect = document.querySelector('${panel}').getBoundingClientRect();
      const stage = document.querySelector('.interrogation-stage').getBoundingClientRect();
      return rect.x >= stage.x && rect.right <= stage.right && ${width < height
        ? 'rect.y >= 0 && rect.bottom <= innerHeight'
        : 'rect.y >= stage.y && rect.bottom <= stage.bottom'};
    })()`), `Dialog out of bounds at ${width} × ${height}`);
    for (const template of ['hra', 'employment', 'contractor']) {
      await until(`document.querySelector('.paper-document[data-template="${template}"]')`);
      await until('document.querySelector(".document-inquiries button")');
      assert.equal(await evaluate('document.querySelector(".document-inquiries button").disabled'), template !== 'contractor');
      const pageFit = await evaluate(`(() => {
        const dialog = document.querySelector('${panel}');
        const sheet = dialog.querySelector('.paper-document');
        const paper = sheet.getBoundingClientRect();
        const bounds = dialog.getBoundingClientRect();
        dialog.scrollTop = 20;
        return { canScroll: dialog.scrollTop > 0, inside: paper.bottom <= bounds.bottom + 1 && paper.right <= bounds.right + 1 && paper.left >= bounds.left - 1,
          sheetScroll: sheet.scrollHeight, sheetHeight: sheet.clientHeight };
      })()`);
      assert.ok(!pageFit.canScroll && pageFit.inside && pageFit.sheetScroll <= pageFit.sheetHeight + 1,
        `${template} clipped or scrollable at ${width} × ${height}: ${JSON.stringify(pageFit)}`);
      if (template === 'employment' && (width === 1366 || width === 390)) await capture(`employment-${width}x${height}`);
      if (template !== 'contractor') await click(next);
    }
    await click(`${panel} button[aria-label="Close inspection"]`);
  }

  await resize(1920, 1080);

  for (const [width, height] of [[1920, 1080], [1366, 768], [1280, 720]]) {
    await resize(width, height);
    await page('Page.navigate', { url: origin });
    await until('document.querySelector(\'button[aria-label="Call subject"]\')?.disabled === false');
    await click('button[aria-label="Call subject"]');
    await until('document.querySelector(".dialogue-line")');
    await click(dialogue);
    await click(dialogue);
    await until('document.querySelector(".screening-speaker")?.textContent === "Mara Ellis"');
    const bounds = await evaluate('JSON.stringify(document.querySelector(".dialogue-line").getBoundingClientRect())');
    await click(dialogue);
    assert.equal(await evaluate('JSON.stringify(document.querySelector(".dialogue-line").getBoundingClientRect())'), bounds);
    assert.ok(await evaluate('document.querySelector(".dialogue-copy").getBoundingClientRect().bottom <= document.querySelector(".dialogue-action").getBoundingClientRect().top'));
    await capture('introduction-' + width + 'x' + height);
    await click(dialogue);
    await click(notebook);
    await click(panel + ' button', 'Personal journal');
    for (let leaf = 0; leaf < 20; leaf++) {
      assert.ok(await evaluate('document.querySelector(".notebook-copy").getBoundingClientRect().bottom < document.querySelector(".notebook-pagination").getBoundingClientRect().top'));
      const alignment = await evaluate('(() => { const copy = document.querySelector(".notebook-copy"); const copyBox = copy.getBoundingClientRect(); const marker = document.createElement("span"); marker.style.display = "inline-block"; copy.querySelector("h2").prepend(marker); const baseline = marker.getBoundingClientRect().top - copyBox.top; marker.remove(); const style = getComputedStyle(copy); return { baseline, pitch: parseFloat(style.lineHeight), fontSize: parseFloat(style.fontSize), overflow: copy.scrollHeight > copy.clientHeight + 1 }; })()');
      assert.ok(alignment.baseline > 0 && alignment.baseline <= alignment.pitch && !alignment.overflow, JSON.stringify(alignment));
      if (width === 1920) {
        assert.ok(alignment.fontSize >= 21 && alignment.fontSize <= 23, JSON.stringify(alignment));
        assert.ok(Math.abs(alignment.pitch - 30) <= 0.5, JSON.stringify(alignment));
      }
      if (leaf === 0) await capture('notebook-journal-' + width + 'x' + height);
      if (await evaluate('document.querySelector(\'button[aria-label="Next notebook page"]\').disabled')) break;
      await click('button[aria-label="Next notebook page"]');
    }
    await click(`${panel} button`, 'Screening testimony');
    await capture('notebook-testimony-' + width + 'x' + height);
    await click(`${panel} button[aria-label="Close inspection"]`);
    await click(documents);
    await until('document.querySelector(".paper-document[data-template=\\"hra\\"]")');
    await until('document.querySelector(".document-inquiries button")');
    await capture('hra-' + width + 'x' + height);
    await click(`${panel} button[aria-label="Close inspection"]`);
  }
  await resize(1920, 1080);
  await page('Page.navigate', { url: new URL('?view=expressions', origin).href });
  await until('document.querySelector(".expression-controls button")');
  for (const pose of ['irritated', 'relieved', 'shocked', 'neutral']) {
    await click('.expression-controls button', pose);
    await until(`document.querySelector(${JSON.stringify(subject)})?.src.endsWith('/${pose}.png') &&
      document.querySelector('.seated-contact-art')?.src.endsWith('/${pose}.png')`);
    if (pose === 'irritated') await capture('expression-1920x1080');
  }

  await page('Page.navigate', { url: new URL('?view=departure', origin).href });
  await until('document.querySelector("[data-departing=true]")?.getAnimations().some(animation => animation.currentTime > 350)');
  await capture('departure-1920x1080');
  await until('document.querySelector(".departure-replay")');
  assert.equal(await evaluate(`document.querySelector(${JSON.stringify(subject)}) === null`), true);
  await click('.departure-replay');
  await until('document.querySelector("[data-departing=true]")?.getAnimations().some(animation => animation.playState === "running")');
  console.log('PASS investigation interactions, projection-driven availability, sprite registration, departure and responsive stage');
}
