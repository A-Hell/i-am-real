/**
 * Typed gameplay commands and engine validation result contracts.
 * Components dispatch commands; the engine is the sole authority for state transitions.
 * Status: REVISED DRAFT — awaiting final Head Agent and Codex review.
 */

import type { PresentationAckKind } from './assets';
import type {
  DialogueLineId,
  DocumentRecordId,
  EvidenceId,
  PlaybackInstanceId,
  QuestionId,
  SessionId,
  TransitionId,
  UnorderedPairKey,
  Verdict,
} from './ids';

export type GameCommand =
  | {
      readonly type: 'start_session';
    }
  | {
      readonly type: 'restart_session';
    }
  | {
      readonly type: 'call_subject';
    }
  | {
      readonly type: 'begin_introduction';
    }
  | {
      readonly type: 'close_verdict_document';
      readonly sessionId: SessionId;
    }
  | {
      readonly type: 'advance_dialogue';
      readonly sessionId: SessionId;
      readonly playbackInstanceId: PlaybackInstanceId;
      readonly expectedLineId: DialogueLineId;
    }
  | {
      readonly type: 'ask_question';
      readonly questionId: QuestionId;
    }
  | {
      readonly type: 'pin_evidence';
      readonly evidenceId: EvidenceId;
    }
  | {
      readonly type: 'unpin_evidence';
      readonly evidenceId: EvidenceId;
    }
  | {
      readonly type: 'submit_confrontation';
      readonly expectedPairKey: UnorderedPairKey;
    }
  | {
      readonly type: 'apply_verdict';
      readonly targetDocumentId: DocumentRecordId;
      readonly verdict: Verdict;
    }
  | {
      readonly type: 'acknowledge_transition';
      readonly sessionId: SessionId;
      readonly transitionId: TransitionId;
      readonly kind: PresentationAckKind;
    };

export type CommandRejectionReason =
  | 'invalid_phase'
  | 'duplicate_command'
  | 'stale_session'
  | 'stale_transition'
  | 'stale_playback'
  | 'stale_pair'
  | 'insufficient_inquiries'
  | 'duplicate_pin'
  | 'insufficient_pins'
  | 'pair_already_confronted'
  | 'invalid_target'
  | 'verdict_already_committed'
  | 'not_available';

export interface CommandResult {
  readonly accepted: boolean;
  readonly commandType: GameCommand['type'];
  readonly rejectionReason?: CommandRejectionReason;
  /** Internal diagnostic detail; never render directly as player-facing copy. */
  readonly debugMessage?: string;
}
