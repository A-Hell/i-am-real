/**
 * Typed gameplay commands and engine validation result contracts.
 * Components dispatch commands; the engine is the sole authority for state transitions.
 * Status: DRAFT — awaiting Head Agent and Codex review.
 */

import type { PresentationAckKind } from './assets';
import type { EvidenceRef } from './case';
import type { DocumentRecordId, QuestionId, TransitionId, Verdict } from './ids';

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
      readonly type: 'advance_dialogue';
    }
  | {
      readonly type: 'ask_question';
      readonly questionId: QuestionId;
    }
  | {
      readonly type: 'pin_evidence';
      readonly evidence: EvidenceRef;
    }
  | {
      readonly type: 'unpin_evidence';
      readonly evidenceId: string;
    }
  | {
      readonly type: 'submit_confrontation';
    }
  | {
      readonly type: 'apply_verdict';
      readonly targetDocumentId: DocumentRecordId;
      readonly verdict: Verdict;
    }
  | {
      readonly type: 'acknowledge_transition';
      readonly transitionId: TransitionId;
      readonly kind: PresentationAckKind;
    };

export type CommandRejectionReason =
  | 'invalid_phase'
  | 'duplicate_command'
  | 'stale_transition'
  | 'insufficient_inquiries'
  | 'pin_limit_reached'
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
  readonly message?: string;
}
