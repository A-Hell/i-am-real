import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

export async function verifyCharacterMotion(page, origin, campaign = false) {
  const width = campaign ? Number(process.env.IAR_VISUAL_WIDTH ?? 1366) : 1366;
  await page('Emulation.setDeviceMetricsOverride', { width, height: Math.round(width * 9 / 16), deviceScaleFactor: 1, mobile: false });
  const evaluate = async expression => {
    const result = await page('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  async function until(expression) {
    for (let index = 0; index < 130; index++) {
      try { if (await evaluate(`Boolean(${expression})`)) return; }
      catch (error) { if (!/context/i.test(error.message)) throw error; }
      await delay(40);
    }
    throw new Error(`Timed out: ${expression}`);
  }
  const phase = name => `Boolean(document.querySelector('[data-phase="${name}"]'))`;
  async function click(selector) {
    const match = `document.querySelector(${JSON.stringify(selector)})`;
    await until(`Boolean(${match} && !${match}.disabled)`);
    await evaluate(`${match}.click()`);
  }
  async function finishDialogue(expected) {
    for (let line = 0; line < 18; line++) {
      if (await evaluate(phase(expected))) return;
      await click('.dialogue-line');
      await delay(25);
    }
    throw new Error(`Dialogue did not reach ${expected}`);
  }

  async function sample(subjectId, departing) {
    const cue = departing ? 'subject_departing' : 'subject_arriving';
    await until(`${phase(cue)} && document.querySelector('[data-layer="subject"]').getAnimations().length === 2`);
    const result = await evaluate(`(() => {
      const walker = document.querySelector('[data-layer="subject"]');
      const seat = document.querySelector('.seat-transition:has(img)');
      const desk = document.querySelector('[data-layer="desk"]');
      const chair = document.querySelector('[data-layer="chair"]');
      const door = document.querySelector('.arrival-door');
      const contact = [...document.querySelectorAll('.seat-transition')].at(-1);
      const tracks = [walker, seat, door, contact].flatMap(element => element.getAnimations());
      tracks.forEach(track => track.pause());
      const duration = walker.getAnimations()[0].effect.getComputedTiming().duration;
      const frames = [0, .195, .368, .575, .833, .879, .989].map(progress => {
        const time = progress * duration;
        tracks.forEach(track => { track.currentTime = time; });
        const matrix = new DOMMatrixReadOnly(getComputedStyle(walker).transform);
        return { x: matrix.e, y: matrix.f, scale: matrix.a, walk: +getComputedStyle(walker).opacity,
          seat: +getComputedStyle(seat).opacity, door: +getComputedStyle(door).opacity };
      });
      const art = walker.querySelector('img');
      const mirrored = new DOMMatrixReadOnly(getComputedStyle(art).transform).a < 0;
      const source = art.src;
      const aperture = getComputedStyle(walker.parentElement).clipPath;
      const ordered = Boolean(walker.parentElement.compareDocumentPosition(chair) & Node.DOCUMENT_POSITION_FOLLOWING) &&
        Boolean(chair.compareDocumentPosition(seat) & Node.DOCUMENT_POSITION_FOLLOWING) &&
        (${!['mara', 'elias'].includes(subjectId)}
          ? Boolean(desk.compareDocumentPosition(seat) & Node.DOCUMENT_POSITION_FOLLOWING)
          : Boolean(seat.compareDocumentPosition(desk) & Node.DOCUMENT_POSITION_FOLLOWING));
      tracks.forEach(track => { track.currentTime = 0; track.play(); });
      return { frames, mirrored, source, aperture, ordered, duration };
    })()`);
    assert.ok(result.source.endsWith(`/${subjectId}/${departing ? 'departure' : 'entrance'}.png`));
    assert.equal(result.duration, 2100);
    assert.equal(result.mirrored, departing && !['clara', 'mara', 'simon'].includes(subjectId));
    assert.notEqual(result.aperture, 'none');
    assert.ok(result.ordered);
    assert.ok(result.frames.every(frame => frame.walk + frame.seat === 1), JSON.stringify(result.frames));
    const early = result.frames[1], late = result.frames[4];
    assert.ok(departing ? early.scale > late.scale && early.x > late.x : early.scale < late.scale && early.x < late.x);
    assert.ok(Math.abs(early.y - late.y) > 6);
    assert.ok(result.frames.some(frame => frame.door > .95));
    console.log(`PASS ${subjectId} ${departing ? 'departure' : 'entrance'} depth, facing, aperture and single-pose transfer`);
  }

  const covered = new Map();
  const store = body => `(async () => { const {gameStore} = await import('/src/store/index.ts'); ${body} })()`;
  async function inspectDocuments(id) {
    const docs = await evaluate(store('return gameStore.getView().documents;'));
    const expected = new Map(docs.map(doc => [doc.recordId, new Set([
      ...doc.fields, ...doc.sections, ...doc.rows.flatMap(row => row.cells), doc.issuer, doc.priorVerdict,
    ].filter(field => field?.value && field.evidenceId).map(field => field.evidenceId))]));
    await click('button[aria-label="Inspect documents"]');
    const count = +(await evaluate(`document.querySelector('.inspection-count').textContent.split('/').at(-1)`));
    for (let index = 0; index < count; index++) {
      await until(`document.querySelector('.paper-document') && [...document.querySelectorAll('.paper-document img')].every(img => img.complete && img.naturalWidth > 0)`);
      const view = await evaluate(`(() => {
        const paper = document.querySelector('.paper-document');
        const dialog = paper.closest('dialog');
        const r = paper.getBoundingClientRect(), b = dialog.getBoundingClientRect();
        const portrait = paper.querySelector('.document-portrait img');
        return { record: paper.dataset.record, template: paper.dataset.template, sheet: +paper.dataset.sheet,
          portrait: portrait?.src, valid: r.bottom <= b.bottom + 1 && paper.scrollHeight <= paper.clientHeight + 1 && paper.scrollWidth <= paper.clientWidth + 1,
          evidence: [...paper.querySelectorAll('[data-evidence-id]:has(button.evidence-pin-button)')].map(node => node.dataset.evidenceId),
          omitted: paper.querySelectorAll('[data-presence="omitted"]').length };
      })()`);
      assert.ok(view.valid, `Sheet overflow: ${view.record} part ${view.sheet + 1}`);
      assert.ok(expected.has(view.record), view.record);
      assert.equal(view.omitted, 0);
      if (['hra', 'governmentId'].includes(view.template) && view.sheet === 0) assert.ok(view.portrait.endsWith(`/${id}-id.png`));
      view.evidence.forEach(evidence => expected.get(view.record).delete(evidence));
      covered.set(view.record, view.template);
      if (view.evidence.length && (index === 0 || ['municipal', 'family', 'handlers', 'observations'].includes(view.template))) {
        const pin = `[data-evidence-id="${view.evidence.at(-1)}"] .evidence-pin-button`;
        await click(pin);
        await until(`document.querySelector(${JSON.stringify(pin)})?.querySelector('[data-pinned="true"]')`);
        // Leave one pin across the verdict to verify the case boundary clears it.
        if (index !== 0) await click(pin);
      }
      if (index + 1 < count) await click('button[aria-label="Next document"]');
    }
    for (const [record, ids] of expected) assert.equal(ids.size, 0, `${record} missing pins ${[...ids].join(', ')}`);
    await click('button[aria-label="Close inspection"]');
  }

  await page('Page.navigate', { url: origin });
  if (campaign) {
    await until(phase('awaiting_call'));
    const registered = await evaluate(`(async () => {
      const { SUBJECT_IDS } = await import('/src/contracts/index.ts');
      const { resolveExpressionSources } = await import('/src/scene/assets.ts');
      const { registerSprite } = await import('/src/scene/spriteRegistration.ts');
      return SUBJECT_IDS.flatMap(id => resolveExpressionSources(id).filter(src => !['entrance.png', 'departure.png'].includes(src.split('/').at(-1)))
        .map(src => {
          const pose = src.split('/').at(-1).split('.')[0];
          const frame = registerSprite(id, pose, [601,114,470,470]);
          return frame.rect[2] === frame.rect[3] && frame.rect[2] > 0;
        }));
    })()`);
    assert.equal(registered.length, 55);
    assert.ok(registered.every(Boolean));
  }
  const subjects = campaign ? ['mara', 'elias', 'walter', 'nora', 'victor', 'daniel', 'adrian', 'clara', 'simon', 'rajiv', 'hayes'] : ['mara', 'elias'];
  for (const [index, id] of subjects.entries()) {
    const verdict = index % 2 === 0 ? 'Approve' : 'Terminate';
    await click('button[aria-label="Call subject"]');
    await sample(id, false);
    await until(phase('awaiting_introduction'));
    await click('.subject-hotspot');
    await finishDialogue('investigation');
    await until(`document.querySelector('[data-layer="subject-contact"] img, .seated-contact-art')?.src.endsWith('/${id}/neutral.png')`);
    await until(`document.querySelector('.seated-blink-art')?.naturalWidth > 0`);
    assert.notEqual(await evaluate(`getComputedStyle(document.querySelector('.seated-blink-art')).maskImage`), 'none');
    if (campaign) {
      await inspectDocuments(id);
      await click('.subject-hotspot');
      await click('.question-categories button');
      await click('.question-options button');
      await finishDialogue('investigation');
      assert.equal(await evaluate(store('return gameStore.getView().inquiryBalance.remaining;')), 4);
    }
    await click(`button[aria-label="Pick up ${verdict} stamp"]`);
    await click('.document-determination-target');
    await until(phase('awaiting_verdict_close'));
    await click('button[aria-label="Close inspection"]');
    const reaction = await evaluate(store('return gameStore.getView().presentation.characterState;'));
    await until(`document.querySelector('[data-layer="subject-contact"] img, .seated-contact-art')?.src.endsWith('/${id}/${reaction}.png')`);
    if (id === 'mara' || id === 'elias') {
      assert.equal(await evaluate(`(() => {
        const base = document.querySelector('[data-layer="subject"] img');
        const hands = document.querySelector('.seated-contact-art');
        const a = base.getBoundingClientRect(), b = hands.getBoundingClientRect();
        return base.src === hands.src && a.x === b.x && a.y === b.y && a.width === b.width &&
          getComputedStyle(base).filter === getComputedStyle(hands).filter;
      })()`), true);
    }
    await finishDialogue('subject_departing');
    await until(`document.querySelector('.seat-transition img')?.src.endsWith('/${id}/${reaction}.png')`);
    await sample(id, true);
    if (id === 'hayes') await until(`${phase('ending_credits')} || ${phase('shift_complete')}`);
    else await until(phase('awaiting_call'));
    assert.equal(await evaluate(`Boolean(document.querySelector('dialog, .held-stamp-cursor, .seated-contact-art, .evidence-highlight[data-pinned="true"]'))`), false);
    if (id !== 'hayes') assert.equal(await evaluate(store('return gameStore.getView().pins.activePins.length;')), 0);
  }
  if (campaign) {
    assert.equal(covered.size, 37);
    assert.equal(new Set(covered.values()).size, 17);
    console.log('PASS 37 projected records, 17 templates, 11 subjects and clean case boundaries');
  }
}
