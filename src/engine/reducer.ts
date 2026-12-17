import {
  MAX_SUPPLEMENTARY_INQUIRIES,
  type AudioEventId,
  type CommandResult,
  type GameCommand,
  type PlaybackInstanceId,
  type SessionId,
  type TransitionId,
} from '../contracts';
import { INITIAL_JOURNAL_ENTRIES } from '../data/mara';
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
        const pbCounter = nextId(state.nextCounter);
        const audCounter = nextId(pbCounter);
        const firstLine = currentCase.introduction.lines[0];
        return accept(
          {
            ...state,
            snapshot: {
              ...state.snapshot,
              phase: 'introduction',
              doorState: 'closed',
              activeCharacterState: firstLine?.expression ?? 'neutral',
              pendingTransition: null,
            },
            activeDialogue: {
              playbackInstanceId: makePlaybackId(pbCounter),
              sequence: currentCase.introduction,
              lineIndex: 0,
            },
            audioEvents: [{ eventId: makeAudioEventId(audCounter), cueId: 'sfx.door_close' }],
            nextCounter: audCounter,
          },
          'acknowledge_transition',
        );
      }

      return reject(
        'acknowledge_transition',
        'not_available',
        `Transition kind "${pending.kind}" is not implemented in PH02-A01.`,
      );
    }

    case 'advance_dialogue': {
      if (command.sessionId !== state.snapshot.sessionId) {
        return reject('advance_dialogue', 'stale_session', 'Session ID mismatch.');
      }
      if (state.snapshot.phase !== 'introduction') {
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

      return accept(
        {
          ...state,
          snapshot: {
            ...state.snapshot,
            phase: 'investigation',
            inquiriesRemaining: MAX_SUPPLEMENTARY_INQUIRIES,
            activeCharacterState: 'neutral',
          },
          activeDialogue: null,
          audioEvents: [],
        },
        'advance_dialogue',
      );
    }

    case 'ask_question':
    case 'pin_evidence':
    case 'unpin_evidence':
    case 'submit_confrontation':
    case 'apply_verdict': {
      if (state.snapshot.phase !== 'investigation') {
        return reject(command.type, 'invalid_phase', `Cannot run ${command.type} in ${state.snapshot.phase}.`);
      }
      return reject(
        command.type,
        'not_available',
        `${command.type} is scheduled for subsequent PH02 phases.`,
      );
    }
  }
}
