import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GENERIC_QUESTION_IDS,
  SUBJECT_IDS,
  type EvidenceId,
  type GameStoreAdapter,
  type QuestionId,
  type UnorderedPairKey,
} from '../../src/contracts';
import type { CaseAuthoringRecord } from '../../src/contracts/authoring';
import { ACTIVE_SUBJECT_IDS, ALL_CANONICAL_CASES, CAMPAIGN_CASES } from '../../src/data/cases';
import {
  CANONICAL_DOCUMENTS_BY_SUBJECT,
  collectDocumentEvidenceIds,
  makeEvidenceId,
  makeUnorderedPairKey,
} from '../../src/data/documents';
import { INITIAL_JOURNAL_ENTRIES } from '../../src/data/mara';
import type { EngineCatalog } from '../../src/engine';
import { createGameStore } from '../../src/store';

function makeSingleCaseStore(record: CaseAuthoringRecord): GameStoreAdapter {
  const catalog: EngineCatalog = {
    cases: [record],
    getDocumentsForSubject: (subjectId) => CANONICAL_DOCUMENTS_BY_SUBJECT[subjectId],
  };
  const store = createGameStore(catalog);
  assert.equal(store.dispatch({ type: 'start_session' }).accepted, true);
  assert.equal(store.dispatch({ type: 'call_subject' }).accepted, true);
  const arriving = store.getView();
  const tr = arriving.presentation.pendingTransition;
  if (!tr) throw new Error('Expected arrival cue');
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
    const v = store.getView();
    const d = v.dialogue!;
    assert.equal(
      store.dispatch({
        type: 'advance_dialogue',
        sessionId: v.sessionId,
        playbackInstanceId: d.playbackInstanceId,
        expectedLineId: d.currentLine.lineId,
      }).accepted,
      true,
    );
  }
  return store;
}

function advanceDialogueToInvestigation(store: GameStoreAdapter): readonly string[] {
  const lines: string[] = [];
  while (
    store.getView().phase === 'dialogue_delivery' ||
    store.getView().phase === 'introduction'
  ) {
    const v = store.getView();
    const d = v.dialogue!;
    lines.push(d.currentLine.text);
    assert.equal(
      store.dispatch({
        type: 'advance_dialogue',
        sessionId: v.sessionId,
        playbackInstanceId: d.playbackInstanceId,
        expectedLineId: d.currentLine.lineId,
      }).accepted,
      true,
    );
  }
  assert.equal(store.getView().phase, 'investigation');
  return lines;
}

test('all 11 canonical cases satisfy catalogue counts, unique pair keys, and obtainable evidence', () => {
  assert.equal(ALL_CANONICAL_CASES.length, 11);
  assert.deepEqual(
    ALL_CANONICAL_CASES.map((c) => c.subjectId),
    [...SUBJECT_IDS],
  );

  let totalGeneric = 0;
  let totalContextual = 0;
  let totalConfrontations = 0;

  for (const record of ALL_CANONICAL_CASES) {
    // 10 generic slots
    for (const qId of GENERIC_QUESTION_IDS) {
      assert.ok(record.genericResponses[qId], `Missing ${qId} on ${record.subjectId}`);
      totalGeneric += 1;
    }
    totalContextual += record.contextualInquiries.length;
    totalConfrontations += record.authoredConfrontations.length;

    // All authored pair keys must be unique and map to obtainable evidence IDs for that subject
    const obtainable = new Set<EvidenceId>(
      collectDocumentEvidenceIds(CANONICAL_DOCUMENTS_BY_SUBJECT[record.subjectId]),
    );
    obtainable.add(makeEvidenceId(record.subjectId, 'testimony', `${record.subjectId}.testimony.intro`));
    for (const qId of GENERIC_QUESTION_IDS) {
      const g = record.genericResponses[qId];
      obtainable.add(makeEvidenceId(record.subjectId, 'testimony', g.testimonyId));
    }
    for (const ctx of record.contextualInquiries) {
      if (ctx.testimonyId) {
        obtainable.add(makeEvidenceId(record.subjectId, 'testimony', ctx.testimonyId));
      }
    }
    for (const conf of record.authoredConfrontations) {
      obtainable.add(makeEvidenceId(record.subjectId, 'testimony', conf.generatedTestimonyId));
    }

    const seenPairs = new Set<UnorderedPairKey>();
    for (const rule of record.authoredConfrontations) {
      assert.ok(!seenPairs.has(rule.pairKey), `Duplicate pairKey ${rule.pairKey} on ${record.subjectId}`);
      seenPairs.add(rule.pairKey);

      const [a, b] = rule.pairKey.split('::') as [EvidenceId, EvidenceId];
      assert.ok(a < b, `Pair key not normalized: ${rule.pairKey}`);
      assert.ok(obtainable.has(a), `Unobtainable evidence ${a} in ${record.subjectId}.${rule.sequence.sequenceId}`);
      assert.ok(obtainable.has(b), `Unobtainable evidence ${b} in ${record.subjectId}.${rule.sequence.sequenceId}`);
    }

    assert.ok(record.fallbackConfrontations.responses.length >= 1);
    assert.ok(record.verdictReactions.approved.sequence.lines.length >= 1);
    assert.ok(record.verdictReactions.terminated.sequence.lines.length >= 1);
  }

  assert.equal(totalGeneric, 110);
  assert.ok(totalContextual >= 60, `Expected >=60 contextual inquiries, got ${totalContextual}`);
  assert.equal(totalContextual, 61);
  assert.ok(totalConfrontations >= 100, `Expected >=100 authored pairs, got ${totalConfrontations}`);
});

test('every authored confrontation across all 11 subjects resolves its custom sequence (not fallback) in both pin orders', () => {
  for (const record of ALL_CANONICAL_CASES) {
    // Map each testimony evidenceId -> questionId or confrontation rule needed to obtain it
    const testimonySource = new Map<EvidenceId, { kind: 'question'; id: QuestionId } | { kind: 'conf'; ruleIndex: number }>();
    for (const qId of GENERIC_QUESTION_IDS) {
      const g = record.genericResponses[qId];
      testimonySource.set(makeEvidenceId(record.subjectId, 'testimony', g.testimonyId), {
        kind: 'question',
        id: qId,
      });
    }
    for (const ctx of record.contextualInquiries) {
      if (ctx.testimonyId && !ctx.sequence.triggersEnding) {
        testimonySource.set(makeEvidenceId(record.subjectId, 'testimony', ctx.testimonyId), {
          kind: 'question',
          id: ctx.questionId,
        });
      }
    }
    record.authoredConfrontations.forEach((rule, ruleIndex) => {
      testimonySource.set(
        makeEvidenceId(record.subjectId, 'testimony', rule.generatedTestimonyId),
        { kind: 'conf', ruleIndex },
      );
    });

    const fallbackTexts = new Set(
      record.fallbackConfrontations.responses.map((r) => r.lines[0].text),
    );

    const ensureEvidence = (store: GameStoreAdapter, evId: EvidenceId) => {
      if (store.getView().testimony.some((t) => t.evidenceId === evId)) return;
      const src = testimonySource.get(evId);
      if (!src) return; // document evidence is already available upfront
      if (src.kind === 'question') {
        assert.equal(store.dispatch({ type: 'ask_question', questionId: src.id }).accepted, true);
        advanceDialogueToInvestigation(store);
      } else {
        const prereqRule = record.authoredConfrontations[src.ruleIndex];
        const [pa, pb] = prereqRule.pairKey.split('::') as [EvidenceId, EvidenceId];
        ensureEvidence(store, pa);
        ensureEvidence(store, pb);
        assert.equal(store.dispatch({ type: 'pin_evidence', evidenceId: pa }).accepted, true);
        assert.equal(store.dispatch({ type: 'pin_evidence', evidenceId: pb }).accepted, true);
        assert.equal(
          store.dispatch({
            type: 'submit_confrontation',
            expectedPairKey: store.getView().pins.expectedPairKey!,
          }).accepted,
          true,
        );
        advanceDialogueToInvestigation(store);
      }
    };

    for (const rule of record.authoredConfrontations) {
      const [a, b] = rule.pairKey.split('::') as [EvidenceId, EvidenceId];
      for (const [first, second] of [
        [a, b],
        [b, a],
      ]) {
        const store = makeSingleCaseStore(record);
        ensureEvidence(store, first);
        ensureEvidence(store, second);

        assert.equal(store.dispatch({ type: 'pin_evidence', evidenceId: first }).accepted, true);
        assert.equal(store.dispatch({ type: 'pin_evidence', evidenceId: second }).accepted, true);
        const pairKey = store.getView().pins.expectedPairKey;
        assert.equal(pairKey, makeUnorderedPairKey(first, second));
        assert.equal(
          store.dispatch({ type: 'submit_confrontation', expectedPairKey: pairKey! }).accepted,
          true,
        );

        const spoken = advanceDialogueToInvestigation(store);
        assert.deepEqual(
          spoken,
          rule.sequence.lines.map((l) => l.text),
          `Mismatch for ${record.subjectId} rule ${rule.sequence.sequenceId}`,
        );
        assert.equal(fallbackTexts.has(spoken[0]), false);
      }
    }
  }
});

test('Elias recovered loneliness confrontation, special exchanges, fishing memory, and Hayes costs', () => {
  // 1. Elias loneliness confrontation
  const elias = ALL_CANONICAL_CASES.find((c) => c.subjectId === 'elias')!;
  const eliasStore = makeSingleCaseStore(elias);
  assert.equal(eliasStore.dispatch({ type: 'ask_question', questionId: 'generic.identity.household' }).accepted, true);
  advanceDialogueToInvestigation(eliasStore);
  assert.equal(eliasStore.dispatch({ type: 'ask_question', questionId: 'elias.ctx.employment_enjoy' }).accepted, true);
  advanceDialogueToInvestigation(eliasStore);
  const livingAloneEv = makeEvidenceId('elias', 'testimony', 'elias.testimony.generic.identity.household');
  const enjoyWorkEv = makeEvidenceId('elias', 'testimony', 'elias.testimony.ctx.employment_enjoy');
  assert.equal(eliasStore.dispatch({ type: 'pin_evidence', evidenceId: livingAloneEv }).accepted, true);
  assert.equal(eliasStore.dispatch({ type: 'pin_evidence', evidenceId: enjoyWorkEv }).accepted, true);
  assert.equal(
    eliasStore.dispatch({
      type: 'submit_confrontation',
      expectedPairKey: eliasStore.getView().pins.expectedPairKey!,
    }).accepted,
    true,
  );
  const lonelinessLines = advanceDialogueToInvestigation(eliasStore);
  assert.deepEqual(lonelinessLines, ["I enjoy my own company. I wouldn't consider that a crime."]);

  // 2. Verbatim fishing memory across Journal, Daniel, and Hayes observations
  const fishingQuote = 'I hated fishing, but I went because it made him happy.';
  assert.ok(INITIAL_JOURNAL_ENTRIES.some((e) => e.body.includes(fishingQuote)));
  const daniel = ALL_CANONICAL_CASES.find((c) => c.subjectId === 'daniel')!;
  const danielStore = makeSingleCaseStore(daniel);
  assert.equal(danielStore.dispatch({ type: 'ask_question', questionId: 'daniel.ctx.have_we_met' }).accepted, true);
  const danielLines = advanceDialogueToInvestigation(danielStore);
  assert.ok(danielLines.some((l) => l.includes(fishingQuote)));
  assert.equal(danielStore.getView().inquiryBalance.remaining, 4); // single paid inquiry total for 9 lines
  const hayesObs = CANONICAL_DOCUMENTS_BY_SUBJECT.hayes.find((d) => d.recordId === 'hayes-observations')!;
  assert.ok(hayesObs.rows[2].cells.some((c) => c.value?.includes(fishingQuote)));

  // 3. Walter, Victor, and Simon special exchanges each cost 1 inquiry total
  const walter = ALL_CANONICAL_CASES.find((c) => c.subjectId === 'walter')!;
  const walterStore = makeSingleCaseStore(walter);
  assert.equal(walterStore.dispatch({ type: 'ask_question', questionId: 'generic.memory.android_encounter' }).accepted, true);
  assert.equal(advanceDialogueToInvestigation(walterStore).length, 4);
  assert.equal(walterStore.getView().inquiryBalance.remaining, 4);

  const victor = ALL_CANONICAL_CASES.find((c) => c.subjectId === 'victor')!;
  const victorStore = makeSingleCaseStore(victor);
  assert.equal(victorStore.dispatch({ type: 'ask_question', questionId: 'generic.memory.android_encounter' }).accepted, true);
  assert.equal(advanceDialogueToInvestigation(victorStore).length, 8);
  assert.equal(victorStore.getView().inquiryBalance.remaining, 4);

  const simon = ALL_CANONICAL_CASES.find((c) => c.subjectId === 'simon')!;
  const simonStore = makeSingleCaseStore(simon);
  assert.equal(simonStore.dispatch({ type: 'ask_question', questionId: 'simon.ctx.blog_friend' }).accepted, true);
  assert.equal(advanceDialogueToInvestigation(simonStore).length, 8);
  assert.equal(simonStore.getView().inquiryBalance.remaining, 4);

  // 4. Hayes Project Continuity question is free at 0 remaining inquiries
  const hayes = ALL_CANONICAL_CASES.find((c) => c.subjectId === 'hayes')!;
  const hayesStore = makeSingleCaseStore(hayes);
  for (const qId of GENERIC_QUESTION_IDS.slice(0, 5)) {
    assert.equal(hayesStore.dispatch({ type: 'ask_question', questionId: qId }).accepted, true);
    advanceDialogueToInvestigation(hayesStore);
  }
  assert.equal(hayesStore.getView().inquiryBalance.remaining, 0);
  const continuityOpt = hayesStore.getView().questions.find((q) => q.questionId === 'hayes.ctx.project_continuity')!;
  assert.equal(continuityOpt.effectiveCost, 0);
  assert.equal(continuityOpt.allowsZeroBalance, true);
  assert.equal(continuityOpt.canAskNow, true);
});

test('full active 9-case campaign progression, case-local resets, journal persistence, and both verdicts', () => {
  const store = createGameStore();
  assert.equal(store.dispatch({ type: 'start_session' }).accepted, true);
  assert.equal(store.getView().totalCases, CAMPAIGN_CASES.length);
  assert.equal(CAMPAIGN_CASES.length, 9);

  for (let i = 0; i < ACTIVE_SUBJECT_IDS.length; i += 1) {
    const expectedSubject = ACTIVE_SUBJECT_IDS[i];
    const beforeCall = store.getView();
    assert.equal(beforeCall.phase, 'awaiting_call');
    assert.equal(beforeCall.caseIndex, i);
    assert.equal(beforeCall.availableInteractions.canCallSubject, true);

    assert.equal(store.dispatch({ type: 'call_subject' }).accepted, true);
    const arriving = store.getView();
    assert.equal(arriving.presentation.subjectId, expectedSubject);
    const trIn = arriving.presentation.pendingTransition!;
    assert.equal(
      store.dispatch({
        type: 'acknowledge_transition',
        sessionId: arriving.sessionId,
        transitionId: trIn.transitionId,
        kind: 'subject_entrance_complete',
      }).accepted,
      true,
    );
    assert.equal(store.getView().phase, 'awaiting_introduction');
    assert.equal(store.dispatch({ type: 'begin_introduction' }).accepted, true);
    advanceDialogueToInvestigation(store);

    const inv = store.getView();
    assert.equal(inv.inquiryBalance.remaining, 5);
    assert.equal(inv.testimony.length, 1);
    assert.equal(inv.pins.activePins.length, 0);
    assert.equal(inv.journal.length, 12);
    assert.equal('groundTruth' in inv, false);
    assert.equal(inv.documents[0].isVerdictTarget, true);
    assert.equal(inv.verdict.targetDocumentId, inv.documents[0].recordId);

    // Ask 1 generic question + free replay
    assert.equal(store.dispatch({ type: 'ask_question', questionId: 'generic.identity.residence' }).accepted, true);
    advanceDialogueToInvestigation(store);
    assert.equal(store.getView().inquiryBalance.remaining, 4);
    assert.equal(store.dispatch({ type: 'ask_question', questionId: 'generic.identity.residence' }).accepted, true);
    advanceDialogueToInvestigation(store);
    assert.equal(store.getView().inquiryBalance.remaining, 4);

    // Alternate approved / terminated across all 11 cases
    const verdict = i % 2 === 0 ? 'approved' : 'terminated';
    assert.equal(
      store.dispatch({
        type: 'apply_verdict',
        targetDocumentId: inv.verdict.targetDocumentId!,
        verdict,
      }).accepted,
      true,
    );
    const committed = store.getView();
    const trStamp = committed.presentation.pendingTransition!;
    assert.equal(
      store.dispatch({
        type: 'acknowledge_transition',
        sessionId: committed.sessionId,
        transitionId: trStamp.transitionId,
        kind: 'stamp_impact_complete',
      }).accepted,
      true,
    );
    assert.equal(store.getView().phase, 'awaiting_verdict_close');
    assert.equal(
      store.dispatch({ type: 'close_verdict_document', sessionId: store.getView().sessionId }).accepted,
      true,
    );
    assert.equal(store.getView().phase, 'subject_reaction');
    while (store.getView().phase === 'subject_reaction') {
      const rv = store.getView();
      const rd = rv.dialogue!;
      assert.equal(
        store.dispatch({
          type: 'advance_dialogue',
          sessionId: rv.sessionId,
          playbackInstanceId: rd.playbackInstanceId,
          expectedLineId: rd.currentLine.lineId,
        }).accepted,
        true,
      );
    }
    const dep = store.getView();
    assert.equal(dep.phase, 'subject_departing');
    const trOut = dep.presentation.pendingTransition!;
    assert.equal(
      store.dispatch({
        type: 'acknowledge_transition',
        sessionId: dep.sessionId,
        transitionId: trOut.transitionId,
        kind: 'subject_departure_complete',
      }).accepted,
      true,
    );
  }

  const credits = store.getView();
  assert.equal(credits.phase, 'ending_credits');
  assert.equal(credits.caseIndex, CAMPAIGN_CASES.length);
  assert.equal(credits.presentation.endingRoute, 'normal_shift_complete');
  assert.equal(credits.presentation.pendingTransition?.kind, 'credits_complete');
  assert.equal(credits.presentation.audioEvents.some((e) => e.cueId === 'music.ending_credits'), true);
  assert.equal(credits.verdict.postShiftReport, null);
  assert.equal(credits.availableInteractions.canCallSubject, false);
  assert.equal(store.dispatch({ type: 'call_subject' }).rejectionReason, 'invalid_phase');
  assert.equal(
    store.dispatch({
      type: 'acknowledge_transition',
      sessionId: credits.sessionId,
      transitionId: 'tr_stale',
      kind: 'credits_complete',
    }).rejectionReason,
    'stale_transition',
  );

  assert.equal(
    store.dispatch({
      type: 'acknowledge_transition',
      sessionId: credits.sessionId,
      transitionId: credits.presentation.pendingTransition!.transitionId,
      kind: 'credits_complete',
    }).accepted,
    true,
  );

  const end = store.getView();
  assert.equal(end.phase, 'shift_complete');
  assert.equal(end.verdict.verdictHistory.length, CAMPAIGN_CASES.length);
  assert.equal(end.availableInteractions.canCallSubject, false);
  assert.equal(end.availableInteractions.canAskQuestions, false);
  assert.equal(end.availableInteractions.canOpenNotebook, false);
  assert.equal(end.availableInteractions.canInspectDocuments, false);
  assert.equal(
    store.dispatch({
      type: 'acknowledge_transition',
      sessionId: end.sessionId,
      transitionId: credits.presentation.pendingTransition!.transitionId,
      kind: 'credits_complete',
    }).rejectionReason,
    'stale_transition',
  );

  const report = end.verdict.postShiftReport!;
  assert.ok(report);
  assert.equal(report.totalCompletedVerdicts, CAMPAIGN_CASES.length);
  assert.equal(report.rows.length, CAMPAIGN_CASES.length);
  const expectedCorrect = CAMPAIGN_CASES.filter((c, idx) => {
    const playerVerdict = idx % 2 === 0 ? 'approved' : 'terminated';
    const expected = c.groundTruth === 'human' ? 'approved' : 'terminated';
    return playerVerdict === expected;
  }).length;
  assert.equal(report.totalCorrectVerdicts, expectedCorrect);
  assert.equal(report.accuracy, expectedCorrect / CAMPAIGN_CASES.length);

  // Verify both verdict reactions are authored & reachable for every subject
  for (const record of ALL_CANONICAL_CASES) {
    for (const verdict of ['approved', 'terminated'] as const) {
      const single = makeSingleCaseStore(record);
      const targetDocId = single.getView().verdict.targetDocumentId!;
      assert.equal(single.dispatch({ type: 'apply_verdict', targetDocumentId: targetDocId, verdict }).accepted, true);
      const tr = single.getView().presentation.pendingTransition!;
      assert.equal(
        single.dispatch({
          type: 'acknowledge_transition',
          sessionId: single.getView().sessionId,
          transitionId: tr.transitionId,
          kind: 'stamp_impact_complete',
        }).accepted,
        true,
      );
      assert.equal(
        single.dispatch({ type: 'close_verdict_document', sessionId: single.getView().sessionId }).accepted,
        true,
      );
      assert.equal(single.getView().phase, 'subject_reaction');
      assert.equal(
        single.getView().dialogue?.currentLine.text,
        record.verdictReactions[verdict].sequence.lines[0].text,
      );
    }
  }
});

test('Hayes Project Continuity trigger locks investigation at zero balance and emits hayes_standing_start', () => {
  const store = createGameStore();
  assert.equal(store.dispatch({ type: 'start_session' }).accepted, true);

  // Advance through all active subjects before Hayes
  for (let i = 0; i < CAMPAIGN_CASES.length - 1; i += 1) {
    assert.equal(store.dispatch({ type: 'call_subject' }).accepted, true);
    const arr = store.getView();
    assert.equal(
      store.dispatch({
        type: 'acknowledge_transition',
        sessionId: arr.sessionId,
        transitionId: arr.presentation.pendingTransition!.transitionId,
        kind: 'subject_entrance_complete',
      }).accepted,
      true,
    );
    assert.equal(store.dispatch({ type: 'begin_introduction' }).accepted, true);
    advanceDialogueToInvestigation(store);
    const groundTruthVerdict = CAMPAIGN_CASES[i].groundTruth === 'human' ? 'approved' : 'terminated';
    assert.equal(
      store.dispatch({
        type: 'apply_verdict',
        targetDocumentId: store.getView().verdict.targetDocumentId!,
        verdict: groundTruthVerdict,
      }).accepted,
      true,
    );
    assert.equal(
      store.dispatch({
        type: 'acknowledge_transition',
        sessionId: store.getView().sessionId,
        transitionId: store.getView().presentation.pendingTransition!.transitionId,
        kind: 'stamp_impact_complete',
      }).accepted,
      true,
    );
    assert.equal(
      store.dispatch({ type: 'close_verdict_document', sessionId: store.getView().sessionId }).accepted,
      true,
    );
    while (store.getView().phase === 'subject_reaction') {
      const rv = store.getView();
      const rd = rv.dialogue!;
      assert.equal(
        store.dispatch({
          type: 'advance_dialogue',
          sessionId: rv.sessionId,
          playbackInstanceId: rd.playbackInstanceId,
          expectedLineId: rd.currentLine.lineId,
        }).accepted,
        true,
      );
    }
    const dep = store.getView();
    assert.equal(
      store.dispatch({
        type: 'acknowledge_transition',
        sessionId: dep.sessionId,
        transitionId: dep.presentation.pendingTransition!.transitionId,
        kind: 'subject_departure_complete',
      }).accepted,
      true,
    );
  }

  // Case 11: Hayes
  assert.equal(store.dispatch({ type: 'call_subject' }).accepted, true);
  const hayesArr = store.getView();
  assert.equal(hayesArr.presentation.subjectId, 'hayes');
  assert.equal(
    store.dispatch({
      type: 'acknowledge_transition',
      sessionId: hayesArr.sessionId,
      transitionId: hayesArr.presentation.pendingTransition!.transitionId,
      kind: 'subject_entrance_complete',
    }).accepted,
    true,
  );
  assert.equal(store.dispatch({ type: 'begin_introduction' }).accepted, true);
  advanceDialogueToInvestigation(store);

  // Spend all 5 inquiries and pin one item
  for (const qId of GENERIC_QUESTION_IDS.slice(0, 5)) {
    assert.equal(store.dispatch({ type: 'ask_question', questionId: qId }).accepted, true);
    advanceDialogueToInvestigation(store);
  }
  assert.equal(store.getView().inquiryBalance.remaining, 0);
  const continuityField = store.getView().documents[0].fields[0].evidenceId!;
  assert.equal(store.dispatch({ type: 'pin_evidence', evidenceId: continuityField }).accepted, true);

  // Trigger Project Continuity -> immediately enters hidden_ending_dialogue, clears pins, locks investigation
  assert.equal(store.dispatch({ type: 'ask_question', questionId: 'hayes.ctx.project_continuity' }).accepted, true);
  const hid = store.getView();
  assert.equal(hid.phase, 'hidden_ending_dialogue');
  assert.equal(hid.presentation.endingRoute, 'project_continuity');
  assert.equal(hid.pins.activePins.length, 0);
  assert.equal(hid.availableInteractions.canAskQuestions, false);
  assert.equal(hid.availableInteractions.canApplyVerdict, false);
  assert.equal(hid.availableInteractions.canPinAdd, false);
  assert.equal(
    store.dispatch({
      type: 'apply_verdict',
      targetDocumentId: hid.verdict.targetDocumentId!,
      verdict: 'terminated',
    }).rejectionReason,
    'invalid_phase',
  );

  // Advance through all Project Continuity lines -> hidden_ending_finale + hayes_standing_start
  while (store.getView().phase === 'hidden_ending_dialogue') {
    const hv = store.getView();
    const hd = hv.dialogue!;
    assert.equal(
      store.dispatch({
        type: 'advance_dialogue',
        sessionId: hv.sessionId,
        playbackInstanceId: hd.playbackInstanceId,
        expectedLineId: hd.currentLine.lineId,
      }).accepted,
      true,
    );
  }

  const finale = store.getView();
  assert.equal(finale.phase, 'hidden_ending_finale');
  assert.equal(finale.presentation.characterState, 'standing');
  assert.equal(finale.presentation.pendingTransition?.kind, 'hidden_finale_complete');
  assert.equal(finale.presentation.audioEvents.some((e) => e.cueId === 'sfx.chair_scrape'), false);
  assert.equal(finale.verdict.verdictHistory.length, CAMPAIGN_CASES.length - 1); // Hayes never gets a verdict entry
  assert.equal(finale.verdict.postShiftReport, null);

  // Stale transition & session checks on hidden finale
  assert.equal(
    store.dispatch({
      type: 'acknowledge_transition',
      sessionId: 'sess_wrong',
      transitionId: finale.presentation.pendingTransition!.transitionId,
      kind: 'hidden_finale_complete',
    }).rejectionReason,
    'stale_session',
  );
  assert.equal(
    store.dispatch({
      type: 'acknowledge_transition',
      sessionId: finale.sessionId,
      transitionId: 'tr_wrong',
      kind: 'hidden_finale_complete',
    }).rejectionReason,
    'stale_transition',
  );

  // Hidden finale -> ending_credits -> shift_complete -> postShiftReport (10/10 accuracy, no Hayes row)
  assert.equal(
    store.dispatch({
      type: 'acknowledge_transition',
      sessionId: finale.sessionId,
      transitionId: finale.presentation.pendingTransition!.transitionId,
      kind: 'hidden_finale_complete',
    }).accepted,
    true,
  );
  const credits = store.getView();
  assert.equal(credits.phase, 'ending_credits');
  assert.equal(credits.presentation.endingRoute, 'project_continuity');
  assert.equal(credits.presentation.pendingTransition?.kind, 'credits_complete');
  assert.equal(credits.presentation.audioEvents.some((e) => e.cueId === 'music.ending_credits'), true);
  assert.equal(credits.verdict.postShiftReport, null);

  assert.equal(
    store.dispatch({
      type: 'acknowledge_transition',
      sessionId: credits.sessionId,
      transitionId: credits.presentation.pendingTransition!.transitionId,
      kind: 'credits_complete',
    }).accepted,
    true,
  );
  const terminal = store.getView();
  assert.equal(terminal.phase, 'shift_complete');
  assert.equal(terminal.availableInteractions.canCallSubject, false);
  assert.equal(terminal.availableInteractions.canAskQuestions, false);
  assert.equal(terminal.availableInteractions.canApplyVerdict, false);
  const report = terminal.verdict.postShiftReport!;
  assert.ok(report);
  assert.equal(report.rows.length, CAMPAIGN_CASES.length - 1);
  assert.equal(report.rows.some((r) => r.subjectId === 'hayes'), false);
  assert.equal(report.totalCompletedVerdicts, CAMPAIGN_CASES.length - 1);
  assert.equal(report.totalCorrectVerdicts, CAMPAIGN_CASES.length - 1);
  assert.equal(report.accuracy, 1);

  // Restart safety from shift_complete
  assert.equal(store.dispatch({ type: 'restart_session' }).accepted, true);
  const restarted = store.getView();
  assert.equal(restarted.phase, 'awaiting_call');
  assert.equal(restarted.caseIndex, 0);
  assert.equal(restarted.verdict.postShiftReport, null);
  assert.equal(restarted.presentation.endingRoute, null);
  assert.deepEqual(restarted.verdict.verdictHistory, []);
});
