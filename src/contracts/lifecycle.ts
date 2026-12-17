/**
 * Gameplay lifecycle model and strict state ownership boundary.
 * Gameplay lifecycle is owned by Antigravity; local presentation state is owned by Codex.
 * Status: REVISED DRAFT — awaiting final Head Agent and Codex review.
 */

import type {
  CharacterSpriteState,
  DeskOverlayId,
  DoorVisualState,
  PendingTransitionCue,
} from './assets';
import type { JournalEntry, TestimonyEntry } from './case';
import type {
  DocumentRecordId,
  EvidenceId,
  SessionId,
  SubjectId,
  UnorderedPairKey,
  Verdict,
} from './ids';

/**
 * Authoritative gameplay phases.
 * Opening a document, notebook, or handbook does NOT change the gameplay phase.
 */
export type GamePhase =
  | 'session_init'
  | 'awaiting_call'
  | 'subject_arriving'
  | 'introduction'
  | 'investigation'
  | 'dialogue_delivery'
  | 'verdict_committed'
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
 * Authoritative gameplay state owned by the engine/store.
 */
export interface GameplayStateSnapshot {
  readonly sessionId: SessionId;
  readonly phase: GamePhase;
  readonly caseIndex: number;
  readonly currentSubjectId: SubjectId | null;
  readonly inquiriesRemaining: number;
  readonly answeredQuestionIds: readonly string[];
  readonly testimony: readonly TestimonyEntry[];
  readonly journal: readonly JournalEntry[];
  readonly activePinIds: readonly EvidenceId[];
  readonly confrontedPairKeys: readonly UnorderedPairKey[];
  readonly committedVerdict: Verdict | null;
  readonly stampImpressionVisible: boolean;
  readonly verdictHistory: readonly VerdictHistoryEntry[];
  readonly pendingTransition: PendingTransitionCue | null;
  readonly activeCharacterState: CharacterSpriteState | null;
  readonly doorState: DoorVisualState;
  readonly endingTriggered: boolean;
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
