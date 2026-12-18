import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GENERIC_QUESTION_IDS,
  MAX_SUPPLEMENTARY_INQUIRIES,
  type GameStoreAdapter,
  type QuestionId,
} from '../../src/contracts';
import { createGameStore } from '../../src/store';

function advanceToMaraInvestigation(store: GameStoreAdapter): void {
  assert.equal(store.dispatch({ type: 'start_session' }).accepted, true);
  assert.equal(store.dispatch({ type: 'call_subject' }).accepted, true);
  const arriving = store.getView();
  const tr = arriving.presentation.pendingTransition;
  if (!tr) throw new Error('Expected arrival transition');
  assert.equal(
    store.dispatch({
      type: 'acknowledge_transition',
      sessionId: arriving.sessionId,
      transitionId: tr.transitionId,
      kind: tr.kind,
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

function askAndComplete(store: GameStoreAdapter, questionId: QuestionId): string {
  const res = store.dispatch({ type: 'ask_question', questionId });
  assert.equal(res.accepted, true);
  assert.equal(store.getView().phase, 'dialogue_delivery');

  // Rapid duplicate ask_question during dialogue_delivery must reject safely
  const dupAsk = store.dispatch({ type: 'ask_question', questionId });
  assert.equal(dupAsk.accepted, false);
  assert.equal(dupAsk.rejectionReason, 'invalid_phase');

  let lastText = '';
  while (store.getView().phase === 'dialogue_delivery') {
    const view = store.getView();
    const dlg = view.dialogue;
    if (!dlg) throw new Error('Expected active dialogue');
    lastText = dlg.currentLine.text;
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
  return lastText;
}

test('all 10 generic questions are playable across sessions and record unique testimony', () => {
  const batch1 = GENERIC_QUESTION_IDS.slice(0, 5);
  const batch2 = GENERIC_QUESTION_IDS.slice(5, 10);

  for (const batch of [batch1, batch2]) {
    const store = createGameStore();
    advanceToMaraInvestigation(store);
    assert.equal(store.getView().testimony.length, 1); // intro testimony

    for (const qId of batch) {
      const answer = askAndComplete(store, qId);
      assert.ok(answer.length > 0);
    }

    assert.equal(store.getView().inquiryBalance.remaining, 0);
    assert.equal(store.getView().testimony.length, 6);
  }
});

test('contextual inquiries associate with document IDs, share 5-inquiry budget, and support free replay at zero', () => {
  const store = createGameStore();
  advanceToMaraInvestigation(store);

  const view = store.getView();
  assert.equal(view.questions.length, 14); // 10 generic + 4 contextual

  const ctxQuestions = view.questions.filter((q) => q.category === 'contextual');
  assert.equal(ctxQuestions.length, 4);
  assert.deepEqual(
    ctxQuestions.map((c) => [c.questionId, c.documentRecordId]),
    [
      ['mara.ctx.hra_residence_duration', 'mara-hra'],
      ['mara.ctx.employment_permanent_year', 'mara-employment'],
      ['mara.ctx.employment_responsibilities', 'mara-employment'],
      ['mara.ctx.contractor_previous', 'mara-contractor'],
    ],
  );

  // Spend 3 contextual + 2 generic = 5 total
  assert.equal(askAndComplete(store, 'mara.ctx.hra_residence_duration'), 'About twelve years now.');
  assert.equal(askAndComplete(store, 'mara.ctx.employment_permanent_year'), 'In 2021.');
  assert.equal(
    askAndComplete(store, 'mara.ctx.contractor_previous'),
    'I worked through an agency before the hospital hired me directly.',
  );
  assert.equal(askAndComplete(store, 'generic.identity.residence'), '24 Ashford Street.');
  assert.equal(askAndComplete(store, 'generic.memory.android_encounter'), "Not that I'm aware of. Have you?");

  const zeroView = store.getView();
  assert.equal(zeroView.inquiryBalance.remaining, 0);
  assert.equal(zeroView.testimony.length, 6);

  // Unanswered question at zero balance is unavailable and rejected
  const unansweredOpt = zeroView.questions.find(
    (q) => q.questionId === 'mara.ctx.employment_responsibilities',
  );
  assert.equal(unansweredOpt?.canAskNow, false);
  assert.equal(unansweredOpt?.effectiveCost, 1);

  const rejectZero = store.dispatch({
    type: 'ask_question',
    questionId: 'mara.ctx.employment_responsibilities',
  });
  assert.equal(rejectZero.accepted, false);
  assert.equal(rejectZero.rejectionReason, 'insufficient_inquiries');

  // Answered question at zero balance is free to replay and does not duplicate testimony
  const replayOpt = zeroView.questions.find(
    (q) => q.questionId === 'mara.ctx.employment_permanent_year',
  );
  assert.equal(replayOpt?.isAnswered, true);
  assert.equal(replayOpt?.effectiveCost, 0);
  assert.equal(replayOpt?.allowsZeroBalance, true);
  assert.equal(replayOpt?.canAskNow, true);

  assert.equal(askAndComplete(store, 'mara.ctx.employment_permanent_year'), 'In 2021.');
  const afterReplay = store.getView();
  assert.equal(afterReplay.inquiryBalance.remaining, 0);
  assert.equal(afterReplay.testimony.length, 6);

  // Unknown question rejected
  const unknownRes = store.dispatch({
    type: 'ask_question',
    questionId: 'mara.ctx.nonexistent',
  });
  assert.equal(unknownRes.accepted, false);
  assert.equal(unknownRes.rejectionReason, 'not_available');
});

test('stale dialogue advances and restart_session reset inquiry state cleanly', () => {
  const store = createGameStore();
  advanceToMaraInvestigation(store);

  assert.equal(
    store.dispatch({ type: 'ask_question', questionId: 'generic.history.education' }).accepted,
    true,
  );
  const dlgView = store.getView();
  const dlg = dlgView.dialogue;
  if (!dlg) throw new Error('Expected dialogue');

  // Stale sessionId & stale lineId rejected
  assert.equal(
    store.dispatch({
      type: 'advance_dialogue',
      sessionId: 'sess_999',
      playbackInstanceId: dlg.playbackInstanceId,
      expectedLineId: dlg.currentLine.lineId,
    }).rejectionReason,
    'stale_session',
  );
  assert.equal(
    store.dispatch({
      type: 'advance_dialogue',
      sessionId: dlgView.sessionId,
      playbackInstanceId: 'pb_999',
      expectedLineId: dlg.currentLine.lineId,
    }).rejectionReason,
    'stale_playback',
  );

  // Restart mid-dialogue resets everything
  assert.equal(store.dispatch({ type: 'restart_session' }).accepted, true);
  const restarted = store.getView();
  assert.equal(restarted.phase, 'awaiting_call');
  assert.equal(restarted.inquiryBalance.remaining, MAX_SUPPLEMENTARY_INQUIRIES);
  assert.equal(restarted.testimony.length, 0);
  assert.equal(restarted.dialogue, null);

  // Old session advance rejected
  assert.equal(
    store.dispatch({
      type: 'advance_dialogue',
      sessionId: dlgView.sessionId,
      playbackInstanceId: dlg.playbackInstanceId,
      expectedLineId: dlg.currentLine.lineId,
    }).rejectionReason,
    'stale_session',
  );
});
