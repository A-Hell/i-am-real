/**
 * Gameplay lifecycle phases and presentation-local state boundary.
 * Authoritative engine state snapshot lives in ./authoring.ts.
 * Status: FINAL DRAFT — awaiting lock.
 */

import type { DeskOverlayId } from './assets';
import type { DocumentRecordId, SubjectId, Verdict } from './ids';

/**
 * Authoritative gameplay phases.
 * Opening a document, notebook, or handbook does NOT change the gameplay phase.
 */
export type GamePhase =
  | 'session_init'
  | 'awaiting_call'
  | 'subject_arriving'
  | 'awaiting_introduction'
  | 'introduction'
  | 'investigation'
  | 'dialogue_delivery'
  | 'verdict_committed'
  | 'awaiting_verdict_close'
  | 'subject_reaction'
  | 'subject_departing'
  | 'hidden_ending_dialogue'
  | 'hidden_ending_finale'
  | 'ending_credits'
  | 'shift_complete';

export interface VerdictHistoryEntry {
  readonly subjectId: SubjectId;
  readonly verdict: Verdict;
}

/**
 * Purely local UI/presentation state owned by Codex components.
 * Must never bypass gameplay command validation or mutate gameplay state directly.
 */
export interface PresentationLocalState {
  readonly focusedDocumentId: DocumentRecordId | null;
  readonly activeOverlay: DeskOverlayId | null;
  readonly notebookTab: 'screening_notes' | 'personal_journal';
  readonly heldStamp: Verdict | null;
  readonly hoveredTargetId: string | null;
  readonly typewriterRevealedChars: number;
  readonly typewriterComplete: boolean;
  readonly isAudioMuted: boolean;
  readonly audioVolume: number;
}
