import {
  MAX_ACTIVE_PINS,
  MAX_SUPPLEMENTARY_INQUIRIES,
  type AudioEventId,
  type CommandResult,
  type GameCommand,
  type GenericQuestionId,
  type PlaybackInstanceId,
  type SessionId,
  type TestimonyEntry,
  type TestimonyId,
  type TransitionId,
} from '../contracts';
import type { CaseAuthoringRecord, DialogueSequence } from '../contracts/authoring';
import { makeEvidenceId, makeUnorderedPairKey } from '../data/documents';
import { INITIAL_JOURNAL_ENTRIES } from '../data/mara';
import { buildEligibleEvidenceMap } from './evidence';
import type { EngineCatalog, EngineState } from './internal';

function nextId(counter: number): number {
  return counter + 1;
}

function makeSessionId(counter: number): SessionId {
  return `sess_${counter}`;
}

function makeTransitionId(counter: number): TransitionId {
  return `tr_${counter}`;
}

function makePlaybackId(counter: number): PlaybackInstanceId {
  return `pb_${counter}`;
}

function makeAudioEventId(counter: number): AudioEventId {
  return `aud_${counter}`;
}

export function createInitialEngineState(): EngineState {
  return {
    snapshot: {
      sessionId: makeSessionId(1),
      phase: 'session_init',
      caseIndex: 0,
      currentSubjectId: null,
      inquiriesRemaining: MAX_SUPPLEMENTARY_INQUIRIES,
      answeredQuestionIds: [],
      testimony: [],
      journal: INITIAL_JOURNAL_ENTRIES,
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
    nextCounter: 1,
  };
}

function reject(
  commandType: GameCommand['type'],
  rejectionReason: NonNullable<CommandResult['rejectionReason']>,
  debugMessage: string,
): { readonly state: null; readonly result: CommandResult } {
  return {
    state: null,
    result: {
      accepted: false,
      commandType,
      rejectionReason,
      debugMessage,
    },
  };
}

function accept(
  state: EngineState,
  commandType: GameCommand['type'],
): { readonly state: EngineState; readonly result: CommandResult } {
  return {
    state,
    result: {
      accepted: true,
      commandType,
    },
  };
}

interface ResolvedQuestion {
  readonly sequence: DialogueSequence;
  readonly inquiryCost: 0 | 1;
  readonly allowsZeroBalance: boolean;
  readonly testimonyId: TestimonyId | null;
  readonly testimonySummary: string | null;
}

function resolveQuestion(
  currentCase: CaseAuthoringRecord,
  questionId: string,
): ResolvedQuestion | null {
  if (questionId in currentCase.genericResponses) {
    const generic = currentCase.genericResponses[questionId as GenericQuestionId];
    return {
      sequence: generic.sequence,
      inquiryCost: generic.inquiryCost,
      allowsZeroBalance: generic.allowsZeroBalance,
      testimonyId: generic.testimonyId,
      testimonySummary: generic.testimonySummary,
    };
  }
  const ctx = currentCase.contextualInquiries.find((c) => c.questionId === questionId);
  if (ctx) {
    return {
      sequence: ctx.sequence,
      inquiryCost: ctx.inquiryCost,
      allowsZeroBalance: ctx.allowsZeroBalance,
      testimonyId: ctx.testimonyId ?? null,
      testimonySummary: ctx.testimonySummary ?? null,
    };
  }
  return null;
}

function appendUniqueTestimony(
  existing: readonly TestimonyEntry[],
  addition: TestimonyEntry | null,
): readonly TestimonyEntry[] {
  if (!addition) {
    return existing;
  }
  if (existing.some((t) => t.testimonyId === addition.testimonyId)) {
    return existing;
  }
  return [...existing, addition];
}

export function applyEngineCommand(
  state: EngineState,
  command: GameCommand,
  catalog: EngineCatalog,
): { readonly state: EngineState; readonly result: CommandResult } {
  const outcome = reduceCommand(state, command, catalog);
  if (outcome.state === null) {
    return { state, result: outcome.result };
  }
  return { state: outcome.state, result: outcome.result };
}

function reduceCommand(
  state: EngineState,
  command: GameCommand,
  catalog: EngineCatalog,
): { readonly state: EngineState | null; readonly result: CommandResult } {
  switch (command.type) {
    case 'start_session': {
      if (state.snapshot.phase !== 'session_init') {
        return reject('start_session', 'invalid_phase', 'Session already started.');
      }
      return accept(
        {
          ...state,
          snapshot: {
            ...state.snapshot,
            phase: 'awaiting_call',
          },
          audioEvents: [],
        },
        'start_session',
      );
    }

    case 'restart_session': {
      const counter = nextId(state.nextCounter);
      const fresh = createInitialEngineState();
      return accept(
        {
          ...fresh,
          snapshot: {
            ...fresh.snapshot,
            sessionId: makeSessionId(counter),
            phase: 'awaiting_call',
          },
          nextCounter: counter,
        },
        'restart_session',
      );
    }

    case 'call_subject': {
      if (state.snapshot.phase !== 'awaiting_call') {
        return reject('call_subject', 'invalid_phase', 'Cannot call subject outside awaiting_call.');
      }
      const nextCase = catalog.cases[state.snapshot.caseIndex];
      if (!nextCase) {
        return reject('call_subject', 'not_available', 'No further subjects in catalog.');
      }
      const trCounter = nextId(state.nextCounter);
      const audCounter1 = nextId(trCounter);
      const audCounter2 = nextId(audCounter1);
      return accept(
        {
          ...state,
          snapshot: {
            ...state.snapshot,
            phase: 'subject_arriving',
            currentSubjectId: nextCase.subjectId,
            inquiriesRemaining: MAX_SUPPLEMENTARY_INQUIRIES,
            answeredQuestionIds: [],
            testimony: [],
            activePinIds: [],
            confrontedPairKeys: [],
            committedVerdict: null,
            stampImpressionVisible: false,
            activeCharacterState: 'entrance',
            doorState: 'open',
            pendingTransition: {
              transitionId: makeTransitionId(trCounter),
              kind: 'subject_entrance_complete',
              subjectId: nextCase.subjectId,
            },
          },
          fallbackConfrontationIndex: 0,
          audioEvents: [
            { eventId: makeAudioEventId(audCounter1), cueId: 'sfx.door_open' },
            { eventId: makeAudioEventId(audCounter2), cueId: 'sfx.footsteps' },
          ],
          nextCounter: audCounter2,
        },
        'call_subject',
      );
    }

    case 'acknowledge_transition': {
      if (command.sessionId !== state.snapshot.sessionId) {
        return reject('acknowledge_transition', 'stale_session', 'Session ID mismatch.');
      }
      const pending = state.snapshot.pendingTransition;
      if (
        pending === null ||
        command.transitionId !== pending.transitionId ||
        command.kind !== pending.kind
      ) {
        return reject('acknowledge_transition', 'stale_transition', 'Transition ID or kind mismatch.');
      }

      if (pending.kind === 'subject_entrance_complete') {
        const currentCase = catalog.cases.find(
          (c) => c.subjectId === state.snapshot.currentSubjectId,
        );
        if (!currentCase) {
          return reject('acknowledge_transition', 'not_available', 'Current subject not found.');
        }
        const audCounter = nextId(state.nextCounter);
        return accept(
          {
            ...state,
            snapshot: {
              ...state.snapshot,
              phase: 'awaiting_introduction',
              doorState: 'closed',
              activeCharacterState: 'neutral',
              pendingTransition: null,
            },
            activeDialogue: null,
            audioEvents: [{ eventId: makeAudioEventId(audCounter), cueId: 'sfx.door_close' }],
            nextCounter: audCounter,
          },
          'acknowledge_transition',
        );
      }

      if (pending.kind === 'stamp_impact_complete') {
        if (state.snapshot.phase !== 'verdict_committed' || state.snapshot.committedVerdict === null) {
          return reject('acknowledge_transition', 'invalid_phase', 'No committed verdict awaiting stamp impact.');
        }
        return accept(
          {
            ...state,
            snapshot: {
              ...state.snapshot,
              phase: 'awaiting_verdict_close',
              stampImpressionVisible: true,
              pendingTransition: null,
            },
            audioEvents: [],
          },
          'acknowledge_transition',
        );
      }

      if (pending.kind === 'subject_departure_complete') {
        if (
          state.snapshot.phase !== 'subject_departing' ||
          state.snapshot.currentSubjectId === null ||
          state.snapshot.committedVerdict === null
        ) {
          return reject('acknowledge_transition', 'invalid_phase', 'No subject departure pending.');
        }
        const audCounter = nextId(state.nextCounter);
        const nextHistory = [
          ...state.snapshot.verdictHistory,
          {
            subjectId: state.snapshot.currentSubjectId,
            verdict: state.snapshot.committedVerdict,
          },
        ];

        const nextCaseIndex = state.snapshot.caseIndex + 1;
        const isNormalShiftComplete = nextCaseIndex >= catalog.cases.length;

        if (isNormalShiftComplete) {
          const trCounter = nextId(audCounter);
          const musicCounter = nextId(trCounter);
          return accept(
            {
              ...state,
              snapshot: {
                ...state.snapshot,
                phase: 'ending_credits',
                caseIndex: nextCaseIndex,
                currentSubjectId: null,
                inquiriesRemaining: MAX_SUPPLEMENTARY_INQUIRIES,
                answeredQuestionIds: [],
                testimony: [],
                activePinIds: [],
                confrontedPairKeys: [],
                committedVerdict: null,
                stampImpressionVisible: false,
                verdictHistory: nextHistory,
                pendingTransition: {
                  transitionId: makeTransitionId(trCounter),
                  kind: 'credits_complete',
                  subjectId: null,
                },
                activeCharacterState: null,
                doorState: 'closed',
                endingTriggered: true,
              },
              activeDialogue: null,
              endingRoute: 'normal_shift_complete',
              fallbackConfrontationIndex: 0,
              audioEvents: [
                { eventId: makeAudioEventId(audCounter), cueId: 'sfx.door_close' },
                { eventId: makeAudioEventId(musicCounter), cueId: 'music.ending_credits' },
              ],
              nextCounter: musicCounter,
            },
            'acknowledge_transition',
          );
        }

        return accept(
          {
            ...state,
            snapshot: {
              ...state.snapshot,
              phase: 'awaiting_call',
              caseIndex: nextCaseIndex,
              currentSubjectId: null,
              inquiriesRemaining: MAX_SUPPLEMENTARY_INQUIRIES,
              answeredQuestionIds: [],
              testimony: [],
              activePinIds: [],
              confrontedPairKeys: [],
              committedVerdict: null,
              stampImpressionVisible: false,
              verdictHistory: nextHistory,
              pendingTransition: null,
              activeCharacterState: null,
              doorState: 'closed',
            },
            activeDialogue: null,
            fallbackConfrontationIndex: 0,
            audioEvents: [{ eventId: makeAudioEventId(audCounter), cueId: 'sfx.door_close' }],
            nextCounter: audCounter,
          },
          'acknowledge_transition',
        );
      }

      if (pending.kind === 'hidden_finale_complete') {
        if (state.snapshot.phase !== 'hidden_ending_finale') {
          return reject('acknowledge_transition', 'invalid_phase', 'No hidden ending finale pending.');
        }
        const trCounter = nextId(state.nextCounter);
        const musicCounter = nextId(trCounter);
        return accept(
          {
            ...state,
            snapshot: {
              ...state.snapshot,
              phase: 'ending_credits',
              currentSubjectId: null,
              inquiriesRemaining: MAX_SUPPLEMENTARY_INQUIRIES,
              answeredQuestionIds: [],
              testimony: [],
              activePinIds: [],
              confrontedPairKeys: [],
              committedVerdict: null,
              stampImpressionVisible: false,
              pendingTransition: {
                transitionId: makeTransitionId(trCounter),
                kind: 'credits_complete',
                subjectId: null,
              },
              activeCharacterState: null,
              doorState: 'closed',
              endingTriggered: true,
            },
            activeDialogue: null,
            endingRoute: state.endingRoute ?? 'project_continuity',
            audioEvents: [{ eventId: makeAudioEventId(musicCounter), cueId: 'music.ending_credits' }],
            nextCounter: musicCounter,
          },
          'acknowledge_transition',
        );
      }

      if (pending.kind === 'credits_complete') {
        if (state.snapshot.phase !== 'ending_credits') {
          return reject('acknowledge_transition', 'invalid_phase', 'No ending credits pending.');
        }
        return accept(
          {
            ...state,
            snapshot: {
              ...state.snapshot,
              phase: 'shift_complete',
              pendingTransition: null,
            },
            audioEvents: [],
          },
          'acknowledge_transition',
        );
      }

      return reject(
        'acknowledge_transition',
        'not_available',
        `Transition kind "${pending.kind}" is not supported.`,
      );
    }

    case 'ask_question': {
      if (state.snapshot.phase !== 'investigation') {
        return reject('ask_question', 'invalid_phase', `Cannot ask question in ${state.snapshot.phase}.`);
      }
      const currentCase = catalog.cases.find(
        (c) => c.subjectId === state.snapshot.currentSubjectId,
      );
      if (!currentCase) {
        return reject('ask_question', 'not_available', 'No active subject.');
      }

      const resolved = resolveQuestion(currentCase, command.questionId);
      if (!resolved) {
        return reject('ask_question', 'not_available', `Question "${command.questionId}" is not available.`);
      }

      const isReplay = state.snapshot.answeredQuestionIds.includes(command.questionId);
      const effectiveCost = isReplay ? 0 : resolved.inquiryCost;
      const allowsZeroBalance = isReplay ? true : resolved.allowsZeroBalance;

      if (!allowsZeroBalance && state.snapshot.inquiriesRemaining < effectiveCost) {
        return reject('ask_question', 'insufficient_inquiries', 'No supplementary inquiries remaining.');
      }

      const pbCounter = nextId(state.nextCounter);
      const firstLine = resolved.sequence.lines[0];
      const pendingTestimony: TestimonyEntry | null =
        !isReplay && resolved.testimonyId && resolved.testimonySummary
          ? {
              testimonyId: resolved.testimonyId,
              evidenceId: makeEvidenceId(currentCase.subjectId, 'testimony', resolved.testimonyId),
              subjectId: currentCase.subjectId,
              summaryText: resolved.testimonySummary,
              isPinnable: true,
            }
          : null;

      const triggersHiddenEnding = resolved.sequence.triggersEnding === 'project_continuity';

      return accept(
        {
          ...state,
          snapshot: {
            ...state.snapshot,
            phase: triggersHiddenEnding ? 'hidden_ending_dialogue' : 'dialogue_delivery',
            inquiriesRemaining: state.snapshot.inquiriesRemaining - effectiveCost,
            answeredQuestionIds: isReplay
              ? state.snapshot.answeredQuestionIds
              : [...state.snapshot.answeredQuestionIds, command.questionId],
            activePinIds: triggersHiddenEnding ? [] : state.snapshot.activePinIds,
            endingTriggered: triggersHiddenEnding ? true : state.snapshot.endingTriggered,
            activeCharacterState: firstLine?.expression ?? 'neutral',
          },
          activeDialogue: {
            playbackInstanceId: makePlaybackId(pbCounter),
            sequence: resolved.sequence,
            lineIndex: 0,
            isReplay,
            pendingTestimony,
            clearPinsOnComplete: false,
          },
          endingRoute: triggersHiddenEnding ? 'project_continuity' : state.endingRoute,
          audioEvents: [],
          nextCounter: pbCounter,
        },
        'ask_question',
      );
    }

    case 'pin_evidence': {
      if (state.snapshot.phase !== 'investigation') {
        return reject('pin_evidence', 'invalid_phase', `Cannot pin evidence in ${state.snapshot.phase}.`);
      }
      const subjectId = state.snapshot.currentSubjectId;
      if (subjectId === null) {
        return reject('pin_evidence', 'invalid_target', 'No active subject.');
      }
      const documents = catalog.getDocumentsForSubject(subjectId);
      const eligibleMap = buildEligibleEvidenceMap(documents, state.snapshot.testimony);
      if (!eligibleMap.has(command.evidenceId)) {
        return reject('pin_evidence', 'invalid_target', `Evidence "${command.evidenceId}" is not eligible.`);
      }
      if (state.snapshot.activePinIds.includes(command.evidenceId)) {
        return reject('pin_evidence', 'duplicate_pin', `Evidence "${command.evidenceId}" is already pinned.`);
      }
      const nextPins =
        state.snapshot.activePinIds.length < MAX_ACTIVE_PINS
          ? [...state.snapshot.activePinIds, command.evidenceId]
          : [state.snapshot.activePinIds[1], command.evidenceId];

      return accept(
        {
          ...state,
          snapshot: {
            ...state.snapshot,
            activePinIds: nextPins,
          },
          audioEvents: [
            {
              eventId: makeAudioEventId(nextId(state.nextCounter)),
              cueId: 'sfx.pin_click',
            },
          ],
          nextCounter: nextId(state.nextCounter),
        },
        'pin_evidence',
      );
    }

    case 'unpin_evidence': {
      if (state.snapshot.phase !== 'investigation') {
        return reject('unpin_evidence', 'invalid_phase', `Cannot unpin evidence in ${state.snapshot.phase}.`);
      }
      if (!state.snapshot.activePinIds.includes(command.evidenceId)) {
        return reject('unpin_evidence', 'invalid_target', `Evidence "${command.evidenceId}" is not pinned.`);
      }
      return accept(
        {
          ...state,
          snapshot: {
            ...state.snapshot,
            activePinIds: state.snapshot.activePinIds.filter((id) => id !== command.evidenceId),
          },
          audioEvents: [],
        },
        'unpin_evidence',
      );
    }

    case 'submit_confrontation': {
      if (state.snapshot.phase !== 'investigation') {
        return reject(
          'submit_confrontation',
          'invalid_phase',
          `Cannot confront in ${state.snapshot.phase}.`,
        );
      }
      if (state.snapshot.activePinIds.length !== MAX_ACTIVE_PINS) {
        return reject(
          'submit_confrontation',
          'insufficient_pins',
          'Two distinct pinned items are required to confront.',
        );
      }
      const actualPairKey = makeUnorderedPairKey(
        state.snapshot.activePinIds[0],
        state.snapshot.activePinIds[1],
      );
      if (command.expectedPairKey !== actualPairKey) {
        return reject(
          'submit_confrontation',
          'stale_pair',
          'Submitted pair does not match currently pinned evidence.',
        );
      }
      if (state.snapshot.confrontedPairKeys.includes(actualPairKey)) {
        return reject(
          'submit_confrontation',
          'pair_already_confronted',
          'This evidence pair has already been confronted for the current subject.',
        );
      }
      const currentCase = catalog.cases.find(
        (c) => c.subjectId === state.snapshot.currentSubjectId,
      );
      if (!currentCase) {
        return reject('submit_confrontation', 'not_available', 'No active subject.');
      }

      const authored = currentCase.authoredConfrontations.find((r) => r.pairKey === actualPairKey);
      let sequence: DialogueSequence;
      let pendingTestimony: TestimonyEntry | null = null;
      let nextFallbackIndex = state.fallbackConfrontationIndex;

      if (authored) {
        sequence = authored.sequence;
        pendingTestimony = {
          testimonyId: authored.generatedTestimonyId,
          evidenceId: makeEvidenceId(
            currentCase.subjectId,
            'testimony',
            authored.generatedTestimonyId,
          ),
          subjectId: currentCase.subjectId,
          summaryText: authored.generatedTestimonySummary,
          isPinnable: true,
        };
      } else {
        const fallbacks = currentCase.fallbackConfrontations.responses;
        if (fallbacks.length === 0) {
          return reject(
            'submit_confrontation',
            'not_available',
            'No fallback confrontation responses authored.',
          );
        }
        sequence = fallbacks[nextFallbackIndex % fallbacks.length];
        nextFallbackIndex += 1;
        const lastSubjectLine =
          [...sequence.lines].reverse().find((l) => l.speaker === currentCase.subjectId) ??
          sequence.lines[sequence.lines.length - 1];
        const fallbackTestimonyId: TestimonyId = `${currentCase.subjectId}.testimony.conf_fallback_${
          state.snapshot.confrontedPairKeys.length + 1
        }`;
        if (lastSubjectLine) {
          pendingTestimony = {
            testimonyId: fallbackTestimonyId,
            evidenceId: makeEvidenceId(
              currentCase.subjectId,
              'testimony',
              fallbackTestimonyId,
            ),
            subjectId: currentCase.subjectId,
            summaryText: lastSubjectLine.text,
            isPinnable: true,
          };
        }
      }

      const pbCounter = nextId(state.nextCounter);
      const firstLine = sequence.lines[0];

      return accept(
        {
          ...state,
          snapshot: {
            ...state.snapshot,
            phase: 'dialogue_delivery',
            confrontedPairKeys: [...state.snapshot.confrontedPairKeys, actualPairKey],
            activeCharacterState: firstLine?.expression ?? 'neutral',
          },
          activeDialogue: {
            playbackInstanceId: makePlaybackId(pbCounter),
            sequence,
            lineIndex: 0,
            isReplay: false,
            pendingTestimony,
            clearPinsOnComplete: true,
          },
          fallbackConfrontationIndex: nextFallbackIndex,
          audioEvents: [],
          nextCounter: pbCounter,
        },
        'submit_confrontation',
      );
    }

    case 'apply_verdict': {
      if (state.snapshot.committedVerdict !== null) {
        return reject(
          'apply_verdict',
          'verdict_already_committed',
          'A verdict has already been committed for this subject.',
        );
      }
      if (state.snapshot.phase !== 'investigation') {
        return reject(
          'apply_verdict',
          'invalid_phase',
          `Cannot apply verdict in ${state.snapshot.phase}.`,
        );
      }
      const subjectId = state.snapshot.currentSubjectId;
      if (subjectId === null) {
        return reject('apply_verdict', 'invalid_target', 'No active subject.');
      }
      const targetDoc = catalog
        .getDocumentsForSubject(subjectId)
        .find((d) => d.isVerdictTarget);
      if (!targetDoc || command.targetDocumentId !== targetDoc.recordId) {
        return reject(
          'apply_verdict',
          'invalid_target',
          `Target "${command.targetDocumentId}" is not the current subject's HRA determination target.`,
        );
      }

      const trCounter = nextId(state.nextCounter);
      return accept(
        {
          ...state,
          snapshot: {
            ...state.snapshot,
            phase: 'verdict_committed',
            committedVerdict: command.verdict,
            stampImpressionVisible: false,
            pendingTransition: {
              transitionId: makeTransitionId(trCounter),
              kind: 'stamp_impact_complete',
              subjectId,
            },
          },
          audioEvents: [],
          nextCounter: trCounter,
        },
        'apply_verdict',
      );
    }

    case 'begin_introduction': {
      if (state.snapshot.phase !== 'awaiting_introduction') {
        return reject(
          'begin_introduction',
          'invalid_phase',
          `Cannot begin introduction in ${state.snapshot.phase}.`,
        );
      }
      const currentCase = catalog.cases.find(
        (c) => c.subjectId === state.snapshot.currentSubjectId,
      );
      if (!currentCase) {
        return reject('begin_introduction', 'not_available', 'Current subject not found.');
      }
      const pbCounter = nextId(state.nextCounter);
      const firstLine = currentCase.introduction.lines[0];
      const subjectLines = currentCase.introduction.lines.filter(
        (l) => l.speaker === currentCase.subjectId,
      );
      const introTestimonyId: TestimonyId = `${currentCase.subjectId}.testimony.intro`;
      const introTestimony: TestimonyEntry | null =
        subjectLines.length > 0
          ? {
              testimonyId: introTestimonyId,
              evidenceId: makeEvidenceId(currentCase.subjectId, 'testimony', introTestimonyId),
              subjectId: currentCase.subjectId,
              summaryText: subjectLines.map((l) => l.text).join(' '),
              isPinnable: true,
            }
          : null;

      return accept(
        {
          ...state,
          snapshot: {
            ...state.snapshot,
            phase: 'introduction',
            activeCharacterState: firstLine?.expression ?? 'neutral',
          },
          activeDialogue: {
            playbackInstanceId: makePlaybackId(pbCounter),
            sequence: currentCase.introduction,
            lineIndex: 0,
            isReplay: false,
            pendingTestimony: introTestimony,
            clearPinsOnComplete: false,
          },
          audioEvents: [],
          nextCounter: pbCounter,
        },
        'begin_introduction',
      );
    }

    case 'close_verdict_document': {
      if (command.sessionId !== state.snapshot.sessionId) {
        return reject('close_verdict_document', 'stale_session', 'Session ID mismatch.');
      }
      if (
        state.snapshot.phase !== 'awaiting_verdict_close' ||
        state.snapshot.committedVerdict === null
      ) {
        return reject(
          'close_verdict_document',
          'invalid_phase',
          `Cannot close verdict document in ${state.snapshot.phase}.`,
        );
      }
      const currentCase = catalog.cases.find(
        (c) => c.subjectId === state.snapshot.currentSubjectId,
      );
      if (!currentCase) {
        return reject('close_verdict_document', 'not_available', 'Current subject not found.');
      }
      const reaction = currentCase.verdictReactions[state.snapshot.committedVerdict];
      const pbCounter = nextId(state.nextCounter);
      const firstLine = reaction.sequence.lines[0];
      return accept(
        {
          ...state,
          snapshot: {
            ...state.snapshot,
            phase: 'subject_reaction',
            activeCharacterState: firstLine?.expression ?? 'neutral',
          },
          activeDialogue: {
            playbackInstanceId: makePlaybackId(pbCounter),
            sequence: reaction.sequence,
            lineIndex: 0,
            isReplay: false,
            pendingTestimony: null,
            clearPinsOnComplete: false,
          },
          audioEvents: [],
          nextCounter: pbCounter,
        },
        'close_verdict_document',
      );
    }

    case 'advance_dialogue': {
      if (command.sessionId !== state.snapshot.sessionId) {
        return reject('advance_dialogue', 'stale_session', 'Session ID mismatch.');
      }
      if (
        state.snapshot.phase !== 'introduction' &&
        state.snapshot.phase !== 'dialogue_delivery' &&
        state.snapshot.phase !== 'subject_reaction' &&
        state.snapshot.phase !== 'hidden_ending_dialogue'
      ) {
        return reject('advance_dialogue', 'invalid_phase', 'No active dialogue phase.');
      }
      const active = state.activeDialogue;
      if (active === null || command.playbackInstanceId !== active.playbackInstanceId) {
        return reject('advance_dialogue', 'stale_playback', 'Playback instance mismatch.');
      }
      const currentLine = active.sequence.lines[active.lineIndex];
      if (!currentLine || command.expectedLineId !== currentLine.lineId) {
        return reject('advance_dialogue', 'stale_playback', 'Expected line ID mismatch.');
      }

      const nextLineIndex = active.lineIndex + 1;
      if (nextLineIndex < active.sequence.lines.length) {
        const nextLine = active.sequence.lines[nextLineIndex];
        return accept(
          {
            ...state,
            snapshot: {
              ...state.snapshot,
              activeCharacterState: nextLine.expression ?? state.snapshot.activeCharacterState,
            },
            activeDialogue: {
              ...active,
              lineIndex: nextLineIndex,
            },
            audioEvents: [],
          },
          'advance_dialogue',
        );
      }

      if (state.snapshot.phase === 'hidden_ending_dialogue') {
        const trCounter = nextId(state.nextCounter);
        const audCounter = nextId(trCounter);
        return accept(
          {
            ...state,
            snapshot: {
              ...state.snapshot,
              phase: 'hidden_ending_finale',
              activeCharacterState: 'standing',
              pendingTransition: {
                transitionId: makeTransitionId(trCounter),
                kind: 'hidden_finale_complete',
                subjectId: state.snapshot.currentSubjectId ?? 'hayes',
              },
            },
            activeDialogue: null,
            audioEvents: [{ eventId: makeAudioEventId(audCounter), cueId: 'sfx.chair_scrape' }],
            nextCounter: audCounter,
          },
          'advance_dialogue',
        );
      }

      if (state.snapshot.phase === 'subject_reaction') {
        const trCounter = nextId(state.nextCounter);
        const aud1 = nextId(trCounter);
        const aud2 = nextId(aud1);
        const aud3 = nextId(aud2);
        return accept(
          {
            ...state,
            snapshot: {
              ...state.snapshot,
              phase: 'subject_departing',
              activeCharacterState: 'departure',
              doorState: 'open',
              pendingTransition: {
                transitionId: makeTransitionId(trCounter),
                kind: 'subject_departure_complete',
                subjectId: state.snapshot.currentSubjectId,
              },
            },
            activeDialogue: null,
            audioEvents: [
              { eventId: makeAudioEventId(aud1), cueId: 'sfx.chair_scrape' },
              { eventId: makeAudioEventId(aud2), cueId: 'sfx.door_open' },
              { eventId: makeAudioEventId(aud3), cueId: 'sfx.footsteps' },
            ],
            nextCounter: aud3,
          },
          'advance_dialogue',
        );
      }

      const updatedTestimony = active.isReplay
        ? state.snapshot.testimony
        : appendUniqueTestimony(state.snapshot.testimony, active.pendingTestimony);

      const nextPins = active.clearPinsOnComplete ? [] : state.snapshot.activePinIds;

      return accept(
        {
          ...state,
          snapshot: {
            ...state.snapshot,
            phase: 'investigation',
            testimony: updatedTestimony,
            activePinIds: nextPins,
            activeCharacterState: 'neutral',
          },
          activeDialogue: null,
          audioEvents: [],
        },
        'advance_dialogue',
      );
    }
  }
}
