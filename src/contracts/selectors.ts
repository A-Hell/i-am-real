/**
 * Read-only selectors and player-facing view projections.
 * Codex consumes these projections without duplicating gameplay rules or reading internal ground truth.
 * Status: DRAFT — awaiting Head Agent and Codex review.
 */

import type {
  AudioCueId,
  CharacterSpriteState,
  ChatterAudioProfile,
  DoorVisualState,
  PendingTransitionCue,
} from './assets';
import type {
  DialogueLine,
  EvidenceRef,
  JournalEntry,
  QuestionOptionView,
  TestimonyEntry,
} from './case';
import type { GameCommand } from './commands';
import type { DocumentView } from './documents';
import type {
  EndingRoute,
  SubjectId,
  UnorderedPairKey,
  Verdict,
} from './ids';
import type { GamePhase, VerdictHistoryEntry } from './lifecycle';

export interface AvailableInteractionsProjection {
  readonly canCallSubject: boolean;
  readonly canAdvanceDialogue: boolean;
  readonly canAskQuestions: boolean;
  readonly canPinEvidence: boolean;
  readonly canSubmitConfrontation: boolean;
  readonly canApplyVerdict: boolean;
}

export interface ActiveDialogueProjection {
  readonly sequenceId: string;
  readonly currentLine: DialogueLine;
  readonly lineIndex: number;
  readonly totalLines: number;
  readonly isFinalLine: boolean;
  readonly chatterProfile: ChatterAudioProfile | null;
}

export interface PinTrayProjection {
  readonly activePins: readonly EvidenceRef[];
  readonly maxPins: 2;
  readonly canEnquire: boolean;
  readonly currentPairKey: UnorderedPairKey | null;
  readonly isCurrentPairAlreadyConfronted: boolean;
}

export interface InquiryBalanceProjection {
  readonly remaining: number;
  readonly max: 5;
}

export interface PresentationCuesProjection {
  readonly subjectId: SubjectId | null;
  readonly subjectDisplayName: string | null;
  readonly characterState: CharacterSpriteState | null;
  readonly doorState: DoorVisualState;
  readonly pendingTransition: PendingTransitionCue | null;
  readonly suggestedAudioCues: readonly AudioCueId[];
  readonly endingRoute: EndingRoute | null;
}

export interface VerdictProjection {
  readonly targetDocumentId: string | null;
  readonly committedVerdict: Verdict | null;
  readonly verdictHistory: readonly VerdictHistoryEntry[];
}

export interface GameViewProjection {
  readonly phase: GamePhase;
  readonly caseIndex: number;
  readonly totalCases: number;
  readonly availableInteractions: AvailableInteractionsProjection;
  readonly dialogue: ActiveDialogueProjection | null;
  readonly documents: readonly DocumentView[];
  readonly questions: readonly QuestionOptionView[];
  readonly testimony: readonly TestimonyEntry[];
  readonly journal: readonly JournalEntry[];
  readonly pins: PinTrayProjection;
  readonly inquiryBalance: InquiryBalanceProjection;
  readonly verdict: VerdictProjection;
  readonly presentation: PresentationCuesProjection;
}

export type CommandDispatcher = (command: GameCommand) => import('./commands').CommandResult;
