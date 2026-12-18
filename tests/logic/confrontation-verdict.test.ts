import assert from 'node:assert/strict';
import test from 'node:test';
import type { EvidenceId, GameStoreAdapter, QuestionId, Verdict } from '../../src/contracts';
import { createGameStore } from '../../src/store';

function callAndFinishIntro(store: GameStoreAdapter) {
  assert.equal(store.dispatch({ type: 'call_subject' }).accepted, true);
  const arriving = store.getView();
  const tr = arriving.presentation.pendingTransition;
  if (!tr) throw new Error('Expected arrival transition');
  assert.equal(
    store.dispatch({
      type: 'acknowledge_transition',
      sessionId: arriving.sessionId,
      transitionId: tr.transitionId,
      kind: 'subject_entrance_complete',
    }).accepted,
    true,
  );
  assert.equal(store.getView().phase, 'awaiting_introduction');
  assert.equal(store.dispatch({ type: 'begin_introduction' }).accepted, true);
  while (store.getView().phase === 'introduction') {
    const view = store.getView();
    const dlg = view.dialogue;
    if (!dlg) throw new Error('Expected intro dialogue');
    assert.equal(
      store.dispatch({
        type: 'advance_dialogue',
        sessionId: view.sessionId,
        playbackInstanceId: dlg.playbackInstanceId,
        expectedLineId: dlg.currentLine.lineId,
      }).accepted,
      true,
    );
  }
  assert.equal(store.getView().phase, 'investigation');
}

function askQuestionToCompletion(store: GameStoreAdapter, questionId: QuestionId): string {
  assert.equal(store.dispatch({ type: 'ask_question', questionId }).accepted, true);
  let lastLine = '';
  while (store.getView().phase === 'dialogue_delivery') {
    const view = store.getView();
    const dlg = view.dialogue;
    if (!dlg) throw new Error('Expected dialogue_delivery');
    lastLine = dlg.currentLine.text;
    assert.equal(
      store.dispatch({
        type: 'advance_dialogue',
        sessionId: view.sessionId,
        playbackInstanceId: dlg.playbackInstanceId,
        expectedLineId: dlg.currentLine.lineId,
      }).accepted,
      true,
    );
  }
  assert.equal(store.getView().phase, 'investigation');
  return lastLine;
}

function completeVerdictAndDeparture(
  store: GameStoreAdapter,
  targetDocumentId: `${'mara' | 'elias'}-hra`,
  verdict: Verdict,
): string {
  assert.equal(
    store.dispatch({
      type: 'apply_verdict',
      targetDocumentId,
      verdict,
    }).accepted,
    true,
  );

  const committed = store.getView();
  assert.equal(committed.phase, 'verdict_committed');
  assert.equal(committed.verdict.committedVerdict, verdict);
  assert.equal(committed.presentation.showVerdictStampImpression, false);
  assert.equal(committed.dialogue, null);

  // Duplicate verdict rejected
  const dupVerdict = store.dispatch({
    type: 'apply_verdict',
    targetDocumentId,
    verdict: verdict === 'approved' ? 'terminated' : 'approved',
  });
  assert.equal(dupVerdict.accepted, false);
  assert.equal(dupVerdict.rejectionReason, 'verdict_already_committed');

  const stampCue = committed.presentation.pendingTransition;
  if (!stampCue || stampCue.kind !== 'stamp_impact_complete') {
    throw new Error('Expected stamp_impact_complete cue');
  }

  // Stale stamp ack rejected without persisting impression
  assert.equal(
    store.dispatch({
      type: 'acknowledge_transition',
      sessionId: committed.sessionId,
      transitionId: 'tr_wrong',
      kind: 'stamp_impact_complete',
    }).rejectionReason,
    'stale_transition',
  );
  assert.equal(store.getView().presentation.showVerdictStampImpression, false);

  // Valid stamp impact ack -> persists impression and waits in awaiting_verdict_close
  assert.equal(
    store.dispatch({
      type: 'acknowledge_transition',
      sessionId: committed.sessionId,
      transitionId: stampCue.transitionId,
      kind: 'stamp_impact_complete',
    }).accepted,
    true,
  );
  const awaitingCloseView = store.getView();
  assert.equal(awaitingCloseView.phase, 'awaiting_verdict_close');
  assert.equal(awaitingCloseView.presentation.showVerdictStampImpression, true);
  assert.equal(awaitingCloseView.dialogue, null);
  assert.equal(awaitingCloseView.availableInteractions.canCloseVerdictDocument, true);
  assert.equal(awaitingCloseView.availableInteractions.canApplyVerdict, false);
  assert.equal(awaitingCloseView.availableInteractions.canAskQuestions, false);
  assert.equal(awaitingCloseView.availableInteractions.canPinAdd, false);
  assert.equal(
    store.dispatch({ type: 'ask_question', questionId: 'generic.identity.residence' }).rejectionReason,
    'invalid_phase',
  );
  assert.equal(
    store.dispatch({ type: 'close_verdict_document', sessionId: 'sess_stale' }).rejectionReason,
    'stale_session',
  );
  assert.equal(
    store.dispatch({ type: 'close_verdict_document', sessionId: awaitingCloseView.sessionId }).accepted,
    true,
  );
  const reactionView = store.getView();
  assert.equal(reactionView.phase, 'subject_reaction');
  assert.equal(reactionView.presentation.showVerdictStampImpression, true);
  assert.ok(reactionView.dialogue);

  let reactionText = '';
  while (store.getView().phase === 'subject_reaction') {
    const view = store.getView();
    const dlg = view.dialogue;
    if (!dlg) throw new Error('Expected reaction dialogue');
    reactionText = dlg.currentLine.text;
    assert.equal(
      store.dispatch({
        type: 'advance_dialogue',
        sessionId: view.sessionId,
        playbackInstanceId: dlg.playbackInstanceId,
        expectedLineId: dlg.currentLine.lineId,
      }).accepted,
      true,
    );
  }

  const departing = store.getView();
  assert.equal(departing.phase, 'subject_departing');
  assert.equal(departing.presentation.characterState, 'departure');
  assert.equal(departing.presentation.doorState, 'open');
  const depCue = departing.presentation.pendingTransition;
  if (!depCue || depCue.kind !== 'subject_departure_complete') {
    throw new Error('Expected subject_departure_complete cue');
  }

  // Stale departure ack rejected
  assert.equal(
    store.dispatch({
      type: 'acknowledge_transition',
      sessionId: departing.sessionId,
      transitionId: 'tr_wrong_dep',
      kind: 'subject_departure_complete',
    }).rejectionReason,
    'stale_transition',
  );

  assert.equal(
    store.dispatch({
      type: 'acknowledge_transition',
      sessionId: departing.sessionId,
      transitionId: depCue.transitionId,
      kind: 'subject_departure_complete',
    }).accepted,
    true,
  );

  assert.equal(store.getView().phase, 'awaiting_call');
  return reactionText;
}

test('pin capacity, oldest-pin replacement, removal, duplicate, and cross-subject rejection', () => {
  const store = createGameStore();
  assert.equal(store.dispatch({ type: 'start_session' }).accepted, true);
  callAndFinishIntro(store);

  const hraName = store.getView().documents[0].fields.find((f) => f.fieldId === 'name')?.evidenceId;
  const hraAge = store.getView().documents[0].fields.find((f) => f.fieldId === 'age')?.evidenceId;
  const empStart = store
    .getView()
    .documents.find((d) => d.recordId === 'mara-employment')
    ?.fields.find((f) => f.fieldId === 'commencement')?.evidenceId;
  const introTestimony = store.getView().testimony[0].evidenceId;
  if (!hraName || !hraAge || !empStart || !introTestimony) {
    throw new Error('Expected Mara evidence IDs');
  }

  // Cross-subject or bogus evidence rejected
  assert.equal(
    store.dispatch({
      type: 'pin_evidence',
      evidenceId: 'ev.elias-hra.field.name',
    }).rejectionReason,
    'invalid_target',
  );

  // Pin 1st item (testimony)
  assert.equal(store.dispatch({ type: 'pin_evidence', evidenceId: introTestimony }).accepted, true);
  assert.equal(store.getView().pins.activePins.length, 1);
  assert.equal(store.getView().pins.canEnquire, false);
  assert.equal(store.getView().availableInteractions.canPinAdd, true);
  assert.equal(store.getView().availableInteractions.canPinRemove, true);

  // Duplicate pin rejected
  assert.equal(
    store.dispatch({ type: 'pin_evidence', evidenceId: introTestimony }).rejectionReason,
    'duplicate_pin',
  );

  // Pin 2nd item (document field)
  assert.equal(store.dispatch({ type: 'pin_evidence', evidenceId: hraName }).accepted, true);
  assert.equal(store.getView().pins.activePins.length, 2);
  assert.equal(store.getView().pins.canEnquire, true);
  assert.equal(store.getView().availableInteractions.canPinAdd, false);
  assert.equal(store.getView().availableInteractions.canPinReplace, true);

  // Adding 3rd distinct item replaces oldest pin (introTestimony replaced by empStart)
  assert.equal(store.dispatch({ type: 'pin_evidence', evidenceId: empStart }).accepted, true);
  assert.deepEqual(
    store.getView().pins.activePins.map((p) => p.evidenceId),
    [hraName, empStart],
  );

  // Removal works
  assert.equal(store.dispatch({ type: 'unpin_evidence', evidenceId: hraName }).accepted, true);
  assert.deepEqual(
    store.getView().pins.activePins.map((p) => p.evidenceId),
    [empStart],
  );
  assert.equal(
    store.dispatch({ type: 'unpin_evidence', evidenceId: hraAge }).rejectionReason,
    'invalid_target',
  );
});

test('order-independent confrontation, locking, zero cost, fallback, and duplicate pair rejection', () => {
  const storeA = createGameStore();
  assert.equal(storeA.dispatch({ type: 'start_session' }).accepted, true);
  callAndFinishIntro(storeA);

  const storeB = createGameStore();
  assert.equal(storeB.dispatch({ type: 'start_session' }).accepted, true);
  callAndFinishIntro(storeB);

  const introEv = storeA.getView().testimony[0].evidenceId;
  const empStartEv = storeA
    .getView()
    .documents.find((d) => d.recordId === 'mara-employment')
    ?.fields.find((f) => f.fieldId === 'commencement')?.evidenceId;
  const contractorPeriodEv = storeA
    .getView()
    .documents.find((d) => d.recordId === 'mara-contractor')
    ?.fields.find((f) => f.fieldId === 'contractPeriod')?.evidenceId;
  const hraAgeEv = storeA.getView().documents[0].fields.find((f) => f.fieldId === 'age')?.evidenceId;
  if (!introEv || !empStartEv || !contractorPeriodEv || !hraAgeEv) {
    throw new Error('Missing Mara evidence IDs');
  }

  // Order A: [introEv, empStartEv]
  assert.equal(storeA.dispatch({ type: 'pin_evidence', evidenceId: introEv }).accepted, true);
  assert.equal(storeA.dispatch({ type: 'pin_evidence', evidenceId: empStartEv }).accepted, true);
  const pairKeyA = storeA.getView().pins.expectedPairKey;
  if (!pairKeyA) throw new Error('Expected pairKeyA');

  // Stale expectedPairKey rejected
  assert.equal(
    storeA.dispatch({
      type: 'submit_confrontation',
      expectedPairKey: 'ev.wrong.a::ev.wrong.b',
    }).rejectionReason,
    'stale_pair',
  );

  // Order B (reversed): [empStartEv, introEv]
  assert.equal(storeB.dispatch({ type: 'pin_evidence', evidenceId: empStartEv }).accepted, true);
  assert.equal(storeB.dispatch({ type: 'pin_evidence', evidenceId: introEv }).accepted, true);
  const pairKeyB = storeB.getView().pins.expectedPairKey;
  assert.equal(pairKeyA, pairKeyB);

  // Submit confrontation on both
  assert.equal(
    storeA.dispatch({ type: 'submit_confrontation', expectedPairKey: pairKeyA }).accepted,
    true,
  );
  assert.equal(
    storeB.dispatch({ type: 'submit_confrontation', expectedPairKey: pairKeyB! }).accepted,
    true,
  );

  // During dialogue_delivery: pins retained, mutations & verdict & questions locked, cost 0
  const midA = storeA.getView();
  assert.equal(midA.phase, 'dialogue_delivery');
  assert.equal(midA.inquiryBalance.remaining, 5);
  assert.equal(midA.pins.activePins.length, 2);
  assert.equal(midA.pins.canEnquire, false);
  assert.equal(midA.availableInteractions.canPinAdd, false);
  assert.equal(midA.availableInteractions.canPinReplace, false);
  assert.equal(midA.availableInteractions.canPinRemove, false);
  assert.equal(midA.availableInteractions.canApplyVerdict, false);
  assert.equal(midA.availableInteractions.canAskQuestions, false);
  assert.equal(midA.dialogue?.currentLine.text, storeB.getView().dialogue?.currentLine.text);
  assert.match(midA.dialogue?.currentLine.text ?? '', /contract before that/);

  // Pin mutation during dialogue_delivery rejected
  assert.equal(
    storeA.dispatch({ type: 'unpin_evidence', evidenceId: introEv }).rejectionReason,
    'invalid_phase',
  );

  // Complete confrontation -> atomically clears pins, records testimony, restores investigation
  const dlgA = midA.dialogue!;
  assert.equal(
    storeA.dispatch({
      type: 'advance_dialogue',
      sessionId: midA.sessionId,
      playbackInstanceId: dlgA.playbackInstanceId,
      expectedLineId: dlgA.currentLine.lineId,
    }).accepted,
    true,
  );
  const afterA = storeA.getView();
  assert.equal(afterA.phase, 'investigation');
  assert.equal(afterA.pins.activePins.length, 0);
  assert.equal(afterA.inquiryBalance.remaining, 5);
  assert.equal(afterA.testimony.length, 2); // intro + confrontation reply

  // Re-pinning the exact same pair disables Enquire and rejects submit_confrontation
  assert.equal(storeA.dispatch({ type: 'pin_evidence', evidenceId: empStartEv }).accepted, true);
  assert.equal(storeA.dispatch({ type: 'pin_evidence', evidenceId: introEv }).accepted, true);
  assert.equal(storeA.getView().pins.canEnquire, false);
  assert.equal(
    storeA.dispatch({ type: 'submit_confrontation', expectedPairKey: pairKeyA }).rejectionReason,
    'pair_already_confronted',
  );

  // Irrelevant pair plays deterministic fallback at zero cost
  assert.equal(storeA.dispatch({ type: 'pin_evidence', evidenceId: hraAgeEv }).accepted, true);
  assert.equal(
    storeA.dispatch({ type: 'pin_evidence', evidenceId: contractorPeriodEv }).accepted,
    true,
  );
  const fallbackPair = storeA.getView().pins.expectedPairKey!;
  assert.equal(
    storeA.dispatch({ type: 'submit_confrontation', expectedPairKey: fallbackPair }).accepted,
    true,
  );
  assert.equal(
    storeA.getView().dialogue?.currentLine.text,
    "I'm not sure what you're asking.",
  );
});

test('complete deterministic screening loop across Case 01 (Mara) and Case 02 (Elias)', () => {
  const store = createGameStore();
  assert.equal(store.dispatch({ type: 'start_session' }).accepted, true);

  // --- CASE 01: MARA ELLIS ---
  callAndFinishIntro(store);
  assert.equal(store.getView().presentation.subjectId, 'mara');

  // Invalid verdict targets rejected
  assert.equal(
    store.dispatch({
      type: 'apply_verdict',
      targetDocumentId: 'mara-employment',
      verdict: 'approved',
    }).rejectionReason,
    'invalid_target',
  );
  assert.equal(
    store.dispatch({
      type: 'apply_verdict',
      targetDocumentId: 'elias-hra',
      verdict: 'approved',
    }).rejectionReason,
    'invalid_target',
  );

  // Spend 1 inquiry + run 1 confrontation (0 cost)
  assert.equal(askQuestionToCompletion(store, 'generic.identity.residence'), '24 Ashford Street.');
  assert.equal(store.getView().inquiryBalance.remaining, 4);

  const maraResTestimony = store.getView().testimony[1].evidenceId!;
  const maraResField = store
    .getView()
    .documents[0].fields.find((f) => f.fieldId === 'residence')!.evidenceId!;
  assert.equal(store.dispatch({ type: 'pin_evidence', evidenceId: maraResTestimony }).accepted, true);
  assert.equal(store.dispatch({ type: 'pin_evidence', evidenceId: maraResField }).accepted, true);
  assert.equal(
    store.dispatch({
      type: 'submit_confrontation',
      expectedPairKey: store.getView().pins.expectedPairKey!,
    }).accepted,
    true,
  );
  const maraConfDlg = store.getView().dialogue!;
  assert.equal(maraConfDlg.currentLine.text, "Yes, officer. That's my address.");
  assert.equal(
    store.dispatch({
      type: 'advance_dialogue',
      sessionId: store.getView().sessionId,
      playbackInstanceId: maraConfDlg.playbackInstanceId,
      expectedLineId: maraConfDlg.currentLine.lineId,
    }).accepted,
    true,
  );
  assert.equal(store.getView().inquiryBalance.remaining, 4);

  const maraReaction = completeVerdictAndDeparture(store, 'mara-hra', 'approved');
  assert.equal(maraReaction, 'Finally. Thank you.');

  // Waiting room between Mara and Elias
  const betweenView = store.getView();
  assert.equal(betweenView.phase, 'awaiting_call');
  assert.equal(betweenView.caseIndex, 1);
  assert.equal(betweenView.presentation.subjectId, null);
  assert.equal(betweenView.documents.length, 0);
  assert.equal(betweenView.testimony.length, 0);
  assert.equal(betweenView.pins.activePins.length, 0);
  assert.equal(betweenView.journal.length, 12);
  assert.deepEqual(betweenView.verdict.verdictHistory, [
    { subjectId: 'mara', verdict: 'approved' },
  ]);
  assert.equal(betweenView.availableInteractions.canCallSubject, true);

  // --- CASE 02: ELIAS WARD ---
  callAndFinishIntro(store);
  const eliasStart = store.getView();
  assert.equal(eliasStart.presentation.subjectId, 'elias');
  assert.equal(eliasStart.inquiryBalance.remaining, 5);
  assert.equal(eliasStart.documents.length, 4);
  assert.equal(eliasStart.documents[0].recordId, 'elias-hra');
  assert.equal(eliasStart.questions.length, 16); // 10 generic + 6 contextual
  assert.equal(eliasStart.testimony.length, 1); // Elias intro only (no Mara leak)
  assert.equal(eliasStart.verdict.postShiftReport, null);
  assert.equal('groundTruth' in eliasStart, false);

  // Ask Elias contextual inquiry and confront Education graduation (2010) vs Municipal table cell (Closed 1998; demolished 2000)
  assert.equal(
    askQuestionToCompletion(store, 'elias.ctx.education_describe'),
    'An old brick building. There was a courtyard where we spent our lunch breaks.',
  );
  assert.equal(store.getView().inquiryBalance.remaining, 4);

  const eliasGradField = store
    .getView()
    .documents.find((d) => d.recordId === 'elias-education')!
    .fields.find((f) => f.fieldId === 'graduation')!.evidenceId!;
  const eastbrookStatusCell = store
    .getView()
    .documents.find((d) => d.recordId === 'elias-municipal')!
    .rows[1].cells.find((c) => c.columnId === 'status')!.evidenceId!;

  assert.equal(store.dispatch({ type: 'pin_evidence', evidenceId: eliasGradField }).accepted, true);
  assert.equal(
    store.dispatch({ type: 'pin_evidence', evidenceId: eastbrookStatusCell }).accepted,
    true,
  );
  assert.equal(
    store.dispatch({
      type: 'submit_confrontation',
      expectedPairKey: store.getView().pins.expectedPairKey!,
    }).accepted,
    true,
  );
  const eliasConfDlg = store.getView().dialogue!;
  assert.match(eliasConfDlg.currentLine.text, /error in the records/);
  assert.equal(
    store.dispatch({
      type: 'advance_dialogue',
      sessionId: store.getView().sessionId,
      playbackInstanceId: eliasConfDlg.playbackInstanceId,
      expectedLineId: eliasConfDlg.currentLine.lineId,
    }).accepted,
    true,
  );

  // Confrontation generates pinnable testimony; spend remaining 4 inquiries to hit 0 and verify confrontation is still 0-cost
  for (const qId of [
    'generic.identity.residence',
    'generic.identity.household',
    'generic.history.education',
    'elias.ctx.employment_joined',
  ] as const) {
    askQuestionToCompletion(store, qId);
  }
  assert.equal(store.getView().inquiryBalance.remaining, 0);

  // Zero-cost confrontation still works at 0 remaining inquiries
  const eliasSchoolTestimony = store
    .getView()
    .testimony.find((t) => t.testimonyId === 'elias.testimony.ctx.education_describe')!.evidenceId!;
  assert.equal(
    store.dispatch({ type: 'pin_evidence', evidenceId: eliasSchoolTestimony }).accepted,
    true,
  );
  assert.equal(
    store.dispatch({ type: 'pin_evidence', evidenceId: eastbrookStatusCell }).accepted,
    true,
  );
  assert.equal(
    store.dispatch({
      type: 'submit_confrontation',
      expectedPairKey: store.getView().pins.expectedPairKey!,
    }).accepted,
    true,
  );
  const eliasConf2Dlg = store.getView().dialogue!;
  assert.match(eliasConf2Dlg.currentLine.text, /mistaken about the dates/);
  assert.equal(
    store.dispatch({
      type: 'advance_dialogue',
      sessionId: store.getView().sessionId,
      playbackInstanceId: eliasConf2Dlg.playbackInstanceId,
      expectedLineId: eliasConf2Dlg.currentLine.lineId,
    }).accepted,
    true,
  );

  const eliasReaction = completeVerdictAndDeparture(store, 'elias-hra', 'terminated');
  assert.equal(eliasReaction, "You're making a mistake, officer. I have done nothing wrong.");

  const afterElias = store.getView();
  assert.equal(afterElias.phase, 'awaiting_call');
  assert.equal(afterElias.caseIndex, 2);
  assert.equal(afterElias.totalCases, 11);
  assert.deepEqual(afterElias.verdict.verdictHistory, [
    { subjectId: 'mara', verdict: 'approved' },
    { subjectId: 'elias', verdict: 'terminated' },
  ]);
  assert.equal(afterElias.availableInteractions.canCallSubject, true);

  // Restart resets session completely
  assert.equal(store.dispatch({ type: 'restart_session' }).accepted, true);
  const reset = store.getView();
  assert.equal(reset.phase, 'awaiting_call');
  assert.equal(reset.caseIndex, 0);
  assert.deepEqual(reset.verdict.verdictHistory, []);
  assert.equal(reset.availableInteractions.canCallSubject, true);
});
