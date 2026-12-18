import {
  MAX_SUPPLEMENTARY_INQUIRIES,
  type SubjectId,
  type TransitionId,
  type AudioEventId,
  type SessionId,
  type VerdictHistoryEntry,
} from '../contracts';
import type { EngineCatalog, EngineState } from './internal';

function bumpCounter(counter: number): number {
  return counter + 1;
}

function nextSessionId(counter: number): SessionId {
  return `sess_${counter}`;
}

function nextTransitionId(counter: number): TransitionId {
  return `tr_${counter}`;
}

function nextAudioId(counter: number): AudioEventId {
  return `aud_${counter}`;
}

function makeSyntheticVerdictHistory(
  catalog: EngineCatalog,
  excludeHayes: boolean,
): readonly VerdictHistoryEntry[] {
  return catalog.cases
    .filter((c) => !excludeHayes || c.subjectId !== 'hayes')
    .map((c) => ({
      subjectId: c.subjectId,
      verdict: c.groundTruth === 'human' ? 'approved' : 'terminated',
    }));
}

export function devLoadSubject(
  state: EngineState,
  subjectId: SubjectId,
  catalog: EngineCatalog,
): EngineState {
  const targetIndex = catalog.cases.findIndex((c) => c.subjectId === subjectId);
  if (targetIndex < 0) {
    return state;
  }
  const nextCounter = bumpCounter(state.nextCounter + 10);
  return {
    ...state,
    snapshot: {
      ...state.snapshot,
      sessionId: nextSessionId(nextCounter),
      phase: 'awaiting_call',
      caseIndex: targetIndex,
      currentSubjectId: null,
      inquiriesRemaining: MAX_SUPPLEMENTARY_INQUIRIES,
      answeredQuestionIds: [],
      testimony: [],
      activePinIds: [],
      confrontedPairKeys: [],
      committedVerdict: null,
      stampImpressionVisible: false,
      verdictHistory: [],
      pendingTransition: null,
      activeCharacterState: null,
      doorState: 'closed',
      endingTriggered: false,
    },
    activeDialogue: null,
    endingRoute: null,
    fallbackConfrontationIndex: 0,
    audioEvents: [],
    nextCounter,
  };
}

export function devRestartCurrentCase(
  state: EngineState,
  catalog: EngineCatalog,
): EngineState {
  const safeIndex =
    state.snapshot.caseIndex >= 0 && state.snapshot.caseIndex < catalog.cases.length
      ? state.snapshot.caseIndex
      : 0;
  const nextCounter = bumpCounter(state.nextCounter + 10);
  return {
    ...state,
    snapshot: {
      ...state.snapshot,
      sessionId: nextSessionId(nextCounter),
      phase: 'awaiting_call',
      caseIndex: safeIndex,
      currentSubjectId: null,
      inquiriesRemaining: MAX_SUPPLEMENTARY_INQUIRIES,
      answeredQuestionIds: [],
      testimony: [],
      activePinIds: [],
      confrontedPairKeys: [],
      committedVerdict: null,
      stampImpressionVisible: false,
      pendingTransition: null,
      activeCharacterState: null,
      doorState: 'closed',
      endingTriggered: false,
    },
    activeDialogue: null,
    endingRoute: null,
    fallbackConfrontationIndex: 0,
    audioEvents: [],
    nextCounter,
  };
}

export function devResetInquiryBalance(state: EngineState): EngineState {
  return {
    ...state,
    snapshot: {
      ...state.snapshot,
      inquiriesRemaining: MAX_SUPPLEMENTARY_INQUIRIES,
    },
  };
}

export function devJumpToNormalEnding(
  state: EngineState,
  catalog: EngineCatalog,
  targetPhase: 'ending_credits' | 'shift_complete',
): EngineState {
  const sesCounter = bumpCounter(state.nextCounter + 10);
  const trCounter = bumpCounter(sesCounter);
  const audCounter = bumpCounter(trCounter);
  const syntheticHistory =
    state.snapshot.verdictHistory.length > 0
      ? state.snapshot.verdictHistory
      : makeSyntheticVerdictHistory(catalog, false);

  return {
    ...state,
    snapshot: {
      ...state.snapshot,
      sessionId: nextSessionId(sesCounter),
      phase: targetPhase,
      caseIndex: catalog.cases.length,
      currentSubjectId: null,
      inquiriesRemaining: MAX_SUPPLEMENTARY_INQUIRIES,
      answeredQuestionIds: [],
      testimony: [],
      activePinIds: [],
      confrontedPairKeys: [],
      committedVerdict: null,
      stampImpressionVisible: false,
      verdictHistory: syntheticHistory,
      pendingTransition:
        targetPhase === 'ending_credits'
          ? {
              transitionId: nextTransitionId(trCounter),
              kind: 'credits_complete',
              subjectId: null,
            }
          : null,
      activeCharacterState: null,
      doorState: 'closed',
      endingTriggered: true,
    },
    activeDialogue: null,
    endingRoute: 'normal_shift_complete',
    fallbackConfrontationIndex: 0,
    audioEvents:
      targetPhase === 'ending_credits'
        ? [{ eventId: nextAudioId(audCounter), cueId: 'music.ending_credits' }]
        : [],
    nextCounter: audCounter,
  };
}

export function devJumpToHiddenEnding(
  state: EngineState,
  catalog: EngineCatalog,
  targetPhase: 'hidden_ending_finale' | 'ending_credits' | 'shift_complete',
): EngineState {
  const sesCounter = bumpCounter(state.nextCounter + 10);
  const trCounter = bumpCounter(sesCounter);
  const audCounter = bumpCounter(trCounter);
  const hayesIndex = Math.max(
    0,
    catalog.cases.findIndex((c) => c.subjectId === 'hayes'),
  );
  const syntheticHistory =
    state.snapshot.verdictHistory.length > 0
      ? state.snapshot.verdictHistory.filter((entry) => entry.subjectId !== 'hayes')
      : makeSyntheticVerdictHistory(catalog, true);

  return {
    ...state,
    snapshot: {
      ...state.snapshot,
      sessionId: nextSessionId(sesCounter),
      phase: targetPhase,
      caseIndex: hayesIndex,
      currentSubjectId: targetPhase === 'hidden_ending_finale' ? 'hayes' : null,
      inquiriesRemaining: 0,
      answeredQuestionIds: [],
      testimony: [],
      activePinIds: [],
      confrontedPairKeys: [],
      committedVerdict: null,
      stampImpressionVisible: false,
      verdictHistory: syntheticHistory,
      pendingTransition:
        targetPhase === 'hidden_ending_finale'
          ? {
              transitionId: nextTransitionId(trCounter),
              kind: 'hidden_finale_complete',
              subjectId: 'hayes',
            }
          : targetPhase === 'ending_credits'
            ? {
                transitionId: nextTransitionId(trCounter),
                kind: 'credits_complete',
                subjectId: null,
              }
            : null,
      activeCharacterState: targetPhase === 'hidden_ending_finale' ? 'standing' : null,
      doorState: 'closed',
      endingTriggered: true,
    },
    activeDialogue: null,
    endingRoute: 'project_continuity',
    fallbackConfrontationIndex: 0,
    audioEvents:
      targetPhase === 'hidden_ending_finale'
        ? [{ eventId: nextAudioId(audCounter), cueId: 'sfx.chair_scrape' }]
        : targetPhase === 'ending_credits'
          ? [{ eventId: nextAudioId(audCounter), cueId: 'music.ending_credits' }]
          : [],
    nextCounter: audCounter,
  };
}
