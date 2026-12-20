import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DOCUMENT_TEMPLATE_IDS,
  MAX_SUPPLEMENTARY_INQUIRIES,
  SUBJECT_IDS,
  type GameViewProjection,
} from '../../src/contracts';
import {
  CANONICAL_DOCUMENTS_BY_SUBJECT,
  NORMALIZED_TEMPLATE_SCHEMAS,
  collectDocumentEvidenceIds,
  makeUnorderedPairKey,
} from '../../src/data/documents';
import { createGameStore } from '../../src/store';

test('document normalization covers all 17 templates, 37 records, and 49 repeatable cells', () => {
  assert.equal(Object.keys(NORMALIZED_TEMPLATE_SCHEMAS).length, 17);
  for (const id of DOCUMENT_TEMPLATE_IDS) {
    assert.ok(NORMALIZED_TEMPLATE_SCHEMAS[id], `Missing schema for ${id}`);
  }

  let totalRecords = 0;
  let totalRepeatableCells = 0;
  const seenRowIds = new Set<string>();
  const seenEvidenceIds = new Set<string>();

  for (const subjectId of SUBJECT_IDS) {
    const docs = CANONICAL_DOCUMENTS_BY_SUBJECT[subjectId];
    assert.ok(docs.length > 0, `Expected documents for ${subjectId}`);
    assert.equal(docs[0].schema.templateId, 'hra');
    assert.equal(docs[0].orderIndex, 0);
    assert.equal(docs[0].isVerdictTarget, true);
    assert.ok(docs[0].portraitSlot !== null);

    totalRecords += docs.length;
    for (const doc of docs) {
      for (const row of doc.rows) {
        assert.ok(!seenRowIds.has(row.rowId), `Duplicate rowId: ${row.rowId}`);
        seenRowIds.add(row.rowId);
        for (const cell of row.cells) {
          totalRepeatableCells += 1;
          assert.ok(
            cell.evidenceId !== null,
            `Expected evidenceId for ${doc.recordId}.${row.rowId}.${cell.columnId}`,
          );
        }
      }
    }

    for (const evId of collectDocumentEvidenceIds(docs)) {
      assert.match(evId, /^ev\.[a-z0-9._-]+$/);
      assert.ok(!seenEvidenceIds.has(evId), `Duplicate EvidenceId: ${evId}`);
      seenEvidenceIds.add(evId);
    }
  }

  assert.equal(totalRecords, 37);
  assert.equal(totalRepeatableCells, 49);
});

test('document normalization preserves present, empty, omitted, issuer, and priorVerdict', () => {
  const maraDocs = CANONICAL_DOCUMENTS_BY_SUBJECT.mara;
  const maraEmp = maraDocs.find((d) => d.recordId === 'mara-employment');
  if (!maraEmp) throw new Error('Missing mara-employment');
  assert.equal(maraEmp.issuer?.label, 'Issuing employer');
  assert.equal(maraEmp.issuer?.status, 'present');
  assert.equal(maraEmp.issuer?.value, 'Central Hospital');
  const occField = maraEmp.fields.find((f) => f.fieldId === 'occupation');
  assert.equal(occField?.status, 'omitted');
  assert.equal(occField?.value, null);
  assert.equal(occField?.evidenceId, null);

  const walterHra = CANONICAL_DOCUMENTS_BY_SUBJECT.walter[0];
  const employerField = walterHra.fields.find((f) => f.fieldId === 'employer');
  assert.equal(employerField?.status, 'present');
  assert.equal(employerField?.value, 'None (Unemployed)');
  assert.ok(employerField?.evidenceId);

  const danielPrev = CANONICAL_DOCUMENTS_BY_SUBJECT.daniel.find(
    (d) => d.recordId === 'daniel-previousScreening',
  );
  if (!danielPrev) throw new Error('Missing daniel-previousScreening');
  assert.equal(danielPrev.priorVerdict?.value, 'APPROVED');
  assert.equal(danielPrev.isVerdictTarget, false);

  const hayesObs = CANONICAL_DOCUMENTS_BY_SUBJECT.hayes.find(
    (d) => d.recordId === 'hayes-observations',
  );
  if (!hayesObs) throw new Error('Missing hayes-observations');
  assert.equal(hayesObs.schema.tableColumns.length, 5);
  assert.equal(hayesObs.rows.length, 5);
});

test('unordered pair key is order-independent and collision-safe', () => {
  const a = 'ev.mara-hra.field.name';
  const b = 'ev.mara-employment.field.commencement';
  assert.equal(makeUnorderedPairKey(a, b), makeUnorderedPairKey(b, a));
  assert.throws(() => makeUnorderedPairKey(a, a));
});

test('initial lifecycle, duplicate CALL rejection, stale guards, and atomic store publication', () => {
  const store = createGameStore();
  const notifications: GameViewProjection[] = [];
  const unsubscribe = store.subscribe((view) => notifications.push(view));

  assert.equal(store.getView().phase, 'session_init');
  assert.equal(store.getView().documents.length, 0);

  const earlyCall = store.dispatch({ type: 'call_subject' });
  assert.equal(earlyCall.accepted, false);
  assert.equal(earlyCall.rejectionReason, 'invalid_phase');
  assert.equal(notifications.length, 0);

  const startRes = store.dispatch({ type: 'start_session' });
  assert.equal(startRes.accepted, true);
  assert.equal(notifications.length, 1);
  assert.equal(store.getView().phase, 'awaiting_call');
  assert.equal(store.getView().availableInteractions.canCallSubject, true);
  assert.equal(store.getView().documents.length, 0);

  const dupStart = store.dispatch({ type: 'start_session' });
  assert.equal(dupStart.accepted, false);
  assert.equal(dupStart.rejectionReason, 'invalid_phase');

  const callRes = store.dispatch({ type: 'call_subject' });
  assert.equal(callRes.accepted, true);
  const arrivingView = store.getView();
  assert.equal(arrivingView.phase, 'subject_arriving');
  assert.equal(arrivingView.presentation.subjectId, 'mara');
  const arrivalTransition = arrivingView.presentation.pendingTransition;
  if (!arrivalTransition) throw new Error('Missing arrival transition');

  const dupCall = store.dispatch({ type: 'call_subject' });
  assert.equal(dupCall.accepted, false);
  assert.equal(dupCall.rejectionReason, 'invalid_phase');

  const badAck = store.dispatch({
    type: 'acknowledge_transition',
    sessionId: arrivingView.sessionId,
    transitionId: 'tr_wrong',
    kind: 'subject_entrance_complete',
  });
  assert.equal(badAck.accepted, false);
  assert.equal(badAck.rejectionReason, 'stale_transition');

  const ackRes = store.dispatch({
    type: 'acknowledge_transition',
    sessionId: arrivingView.sessionId,
    transitionId: arrivalTransition.transitionId,
    kind: 'subject_entrance_complete',
  });
  assert.equal(ackRes.accepted, true);
  const awaitingIntro = store.getView();
  assert.equal(awaitingIntro.phase, 'awaiting_introduction');
  assert.equal(awaitingIntro.presentation.characterState, 'neutral');
  assert.equal(awaitingIntro.availableInteractions.canBeginIntroduction, true);
  assert.equal(awaitingIntro.availableInteractions.canAskQuestions, false);
  assert.equal(awaitingIntro.dialogue, null);
  assert.equal(
    store.dispatch({ type: 'ask_question', questionId: 'generic.identity.residence' }).rejectionReason,
    'invalid_phase',
  );

  assert.equal(store.dispatch({ type: 'begin_introduction' }).accepted, true);
  const introView1 = store.getView();
  assert.equal(introView1.phase, 'introduction');
  assert.equal(introView1.availableInteractions.canBeginIntroduction, false);
  assert.equal(store.dispatch({ type: 'begin_introduction' }).rejectionReason, 'invalid_phase');
  const introDialogue1 = introView1.dialogue;
  if (!introDialogue1) throw new Error('Missing introDialogue1');
  assert.equal(introDialogue1.currentLine.speaker, 'officer');

  const staleLine = store.dispatch({
    type: 'advance_dialogue',
    sessionId: introView1.sessionId,
    playbackInstanceId: introDialogue1.playbackInstanceId,
    expectedLineId: 'wrong.line',
  });
  assert.equal(staleLine.accepted, false);
  assert.equal(staleLine.rejectionReason, 'stale_playback');

  const adv1 = store.dispatch({
    type: 'advance_dialogue',
    sessionId: introView1.sessionId,
    playbackInstanceId: introDialogue1.playbackInstanceId,
    expectedLineId: introDialogue1.currentLine.lineId,
  });
  assert.equal(adv1.accepted, true);
  const introView2 = store.getView();
  const introDialogue2 = introView2.dialogue;
  if (!introDialogue2) throw new Error('Missing introDialogue2');
  assert.equal(introDialogue2.isFinalLine, true);

  const adv2 = store.dispatch({
    type: 'advance_dialogue',
    sessionId: introView2.sessionId,
    playbackInstanceId: introDialogue2.playbackInstanceId,
    expectedLineId: introDialogue2.currentLine.lineId,
  });
  assert.equal(adv2.accepted, true);
  const invView = store.getView();
  assert.equal(invView.phase, 'investigation');
  assert.equal(invView.inquiryBalance.remaining, MAX_SUPPLEMENTARY_INQUIRIES);
  assert.equal(invView.questions.length, 14);
  assert.equal(invView.documents.length, 3);
  assert.equal(invView.verdict.targetDocumentId, 'mara-hra');
  assert.equal(invView.verdict.postShiftReport, null);
  assert.equal(invView.presentation.endingRoute, null);
  assert.equal('groundTruth' in invView, false);

  const oldSessionId = invView.sessionId;
  const restartRes = store.dispatch({ type: 'restart_session' });
  assert.equal(restartRes.accepted, true);
  const restartedView = store.getView();
  assert.notEqual(restartedView.sessionId, oldSessionId);
  assert.equal(restartedView.phase, 'awaiting_call');
  assert.equal(restartedView.documents.length, 0);

  const staleSessionAck = store.dispatch({
    type: 'acknowledge_transition',
    sessionId: oldSessionId,
    transitionId: arrivalTransition.transitionId,
    kind: 'subject_entrance_complete',
  });
  assert.equal(staleSessionAck.accepted, false);
  assert.equal(staleSessionAck.rejectionReason, 'stale_session');

  unsubscribe();
});
