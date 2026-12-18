import {
  MAX_ACTIVE_PINS,
  MAX_SUPPLEMENTARY_INQUIRIES,
  type ActiveDialogueProjection,
  type AvailableInteractionsProjection,
  type GameViewProjection,
  type PinnedEvidenceView,
  type PinTrayProjection,
  type PostShiftReport,
  type PostShiftReportRow,
  type QuestionOptionView,
  type UnorderedPairKey,
} from '../contracts';
import { makeUnorderedPairKey } from '../data/documents';
import { STANDARD_GENERIC_QUESTIONS } from '../data/mara';
import { buildEligibleEvidenceMap } from './evidence';
import type { EngineCatalog, EngineState } from './internal';

function buildAvailableInteractions(
  state: EngineState,
  catalog: EngineCatalog,
): AvailableInteractionsProjection {
  const { phase, pendingTransition, activePinIds, caseIndex } = state.snapshot;
  const isWaiting = phase === 'awaiting_call';
  const isInvestigation = phase === 'investigation';
  const isDialogue =
    phase === 'introduction' ||
    phase === 'dialogue_delivery' ||
    phase === 'subject_reaction' ||
    phase === 'hidden_ending_dialogue';

  const hasSubject = state.snapshot.currentSubjectId !== null;
  const isTerminal =
    phase === 'session_init' ||
    phase === 'hidden_ending_finale' ||
    phase === 'ending_credits' ||
    phase === 'shift_complete';

  return {
    canCallSubject:
      isWaiting && pendingTransition === null && catalog.cases[caseIndex] !== undefined,
    canBeginIntroduction: phase === 'awaiting_introduction' && pendingTransition === null,
    canAdvanceDialogue: isDialogue && state.activeDialogue !== null,
    canAskQuestions: isInvestigation,
    canPinAdd: isInvestigation && activePinIds.length < MAX_ACTIVE_PINS,
    canPinReplace: isInvestigation && activePinIds.length >= MAX_ACTIVE_PINS,
    canPinRemove: isInvestigation && activePinIds.length > 0,
    canApplyVerdict: isInvestigation && state.snapshot.committedVerdict === null,
    canCloseVerdictDocument:
      phase === 'awaiting_verdict_close' &&
      pendingTransition === null &&
      state.snapshot.committedVerdict !== null,
    canOpenHandbook: !isTerminal,
    canOpenNotebook: !isTerminal,
    canInspectDocuments: hasSubject && !isTerminal && phase !== 'subject_arriving',
  };
}

function buildActiveDialogueProjection(
  state: EngineState,
  catalog: EngineCatalog,
): ActiveDialogueProjection | null {
  if (!state.activeDialogue) {
    return null;
  }
  const { playbackInstanceId, sequence, lineIndex } = state.activeDialogue;
  const currentLine = sequence.lines[lineIndex];
  if (!currentLine) {
    return null;
  }
  const currentCase =
    state.snapshot.currentSubjectId !== null
      ? catalog.cases.find((c) => c.subjectId === state.snapshot.currentSubjectId) ?? null
      : null;

  return {
    playbackInstanceId,
    sequenceId: sequence.sequenceId,
    currentLine,
    lineIndex,
    totalLines: sequence.lines.length,
    isFinalLine: lineIndex >= sequence.lines.length - 1,
    chatterProfile: currentCase ? currentCase.chatterProfile : null,
  };
}

function buildQuestionOptions(
  state: EngineState,
  catalog: EngineCatalog,
): readonly QuestionOptionView[] {
  const { phase, currentSubjectId, answeredQuestionIds, inquiriesRemaining } = state.snapshot;
  if (phase !== 'investigation' || currentSubjectId === null) {
    return [];
  }

  const currentCase = catalog.cases.find((c) => c.subjectId === currentSubjectId);
  if (!currentCase) {
    return [];
  }

  const genericOptions: QuestionOptionView[] = STANDARD_GENERIC_QUESTIONS.map((q) => {
    const authored = currentCase.genericResponses[q.questionId];
    const isAnswered = answeredQuestionIds.includes(q.questionId);
    const effectiveCost: 0 | 1 = isAnswered ? 0 : authored.inquiryCost;
    const allowsZeroBalance = isAnswered ? true : authored.allowsZeroBalance;
    return {
      questionId: q.questionId,
      category: q.category,
      promptText: authored.promptText,
      documentRecordId: null,
      revealDelayMs: 0,
      isAnswered,
      effectiveCost,
      allowsZeroBalance,
      canAskNow: isAnswered || allowsZeroBalance || inquiriesRemaining >= effectiveCost,
    };
  });

  const contextualOptions: QuestionOptionView[] = currentCase.contextualInquiries.map((ctx) => {
    const isAnswered = answeredQuestionIds.includes(ctx.questionId);
    const effectiveCost: 0 | 1 = isAnswered ? 0 : ctx.inquiryCost;
    const allowsZeroBalance = isAnswered ? true : ctx.allowsZeroBalance;
    return {
      questionId: ctx.questionId,
      category: 'contextual',
      promptText: ctx.promptText,
      documentRecordId: ctx.documentRecordId,
      revealDelayMs: ctx.revealDelayMs,
      isAnswered,
      effectiveCost,
      allowsZeroBalance,
      canAskNow: isAnswered || allowsZeroBalance || inquiriesRemaining >= effectiveCost,
    };
  });

  return [...genericOptions, ...contextualOptions];
}

function buildPinTrayProjection(
  state: EngineState,
  documents: readonly import('../contracts').DocumentView[],
): PinTrayProjection {
  const { phase, activePinIds, testimony, confrontedPairKeys } = state.snapshot;
  const eligibleMap = buildEligibleEvidenceMap(documents, testimony);
  const activePins: PinnedEvidenceView[] = activePinIds
    .map((id) => eligibleMap.get(id))
    .filter((item): item is PinnedEvidenceView => item !== undefined);

  let expectedPairKey: UnorderedPairKey | null = null;
  let canEnquire = false;

  if (activePins.length === MAX_ACTIVE_PINS) {
    expectedPairKey = makeUnorderedPairKey(activePins[0].evidenceId, activePins[1].evidenceId);
    canEnquire =
      phase === 'investigation' && !confrontedPairKeys.includes(expectedPairKey);
  }

  return {
    activePins,
    maxPins: MAX_ACTIVE_PINS,
    canEnquire,
    expectedPairKey,
  };
}

function buildPostShiftReport(
  state: EngineState,
  catalog: EngineCatalog,
): PostShiftReport | null {
  if (state.snapshot.phase !== 'shift_complete') {
    return null;
  }

  const rows: PostShiftReportRow[] = state.snapshot.verdictHistory
    .map((entry) => {
      const subjectCase = catalog.cases.find((c) => c.subjectId === entry.subjectId);
      if (!subjectCase) {
        return null;
      }
      const expectedVerdict = subjectCase.groundTruth === 'human' ? 'approved' : 'terminated';
      return {
        subjectId: entry.subjectId,
        displayName: subjectCase.displayName,
        actualIdentity: subjectCase.groundTruth,
        playerVerdict: entry.verdict,
        isCorrect: entry.verdict === expectedVerdict,
      };
    })
    .filter((row): row is PostShiftReportRow => row !== null);

  const totalCompletedVerdicts = rows.length;
  const totalCorrectVerdicts = rows.filter((r) => r.isCorrect).length;
  const accuracy = totalCompletedVerdicts > 0 ? totalCorrectVerdicts / totalCompletedVerdicts : 0;

  return {
    rows,
    totalCompletedVerdicts,
    totalCorrectVerdicts,
    accuracy,
  };
}

export function projectGameView(state: EngineState, catalog: EngineCatalog): GameViewProjection {
  const { snapshot } = state;
  const currentSubjectId = snapshot.currentSubjectId;
  const currentCase =
    currentSubjectId !== null
      ? catalog.cases.find((c) => c.subjectId === currentSubjectId) ?? null
      : null;

  const documents =
    currentSubjectId !== null &&
    snapshot.phase !== 'awaiting_call' &&
    snapshot.phase !== 'session_init' &&
    snapshot.phase !== 'shift_complete'
      ? catalog.getDocumentsForSubject(currentSubjectId)
      : [];

  const targetDoc = documents.find((d) => d.isVerdictTarget) ?? null;

  return {
    sessionId: snapshot.sessionId,
    phase: snapshot.phase,
    caseIndex: snapshot.caseIndex,
    totalCases: catalog.cases.length,
    availableInteractions: buildAvailableInteractions(state, catalog),
    dialogue: buildActiveDialogueProjection(state, catalog),
    documents,
    questions: buildQuestionOptions(state, catalog),
    testimony: snapshot.testimony,
    journal: snapshot.journal,
    pins: buildPinTrayProjection(state, documents),
    inquiryBalance: {
      remaining: snapshot.inquiriesRemaining,
      max: MAX_SUPPLEMENTARY_INQUIRIES,
    },
    verdict: {
      targetDocumentId: targetDoc ? targetDoc.recordId : null,
      targetSlotId: 'hra_determination',
      committedVerdict: snapshot.committedVerdict,
      verdictHistory: snapshot.verdictHistory,
      postShiftReport: buildPostShiftReport(state, catalog),
    },
    presentation: {
      sessionId: snapshot.sessionId,
      subjectId: currentSubjectId,
      subjectDisplayName: currentCase ? currentCase.displayName : null,
      characterState: snapshot.activeCharacterState,
      doorState: snapshot.doorState,
      pendingTransition: snapshot.pendingTransition,
      audioEvents: state.audioEvents,
      endingRoute: state.endingRoute,
      showVerdictStampImpression: snapshot.stampImpressionVisible,
    },
  };
}
