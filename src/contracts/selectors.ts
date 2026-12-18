/**
 * Read-only selectors, player-facing view projections, and store subscription adapter.
 * Codex consumes these projections without duplicating gameplay rules or reading internal ground truth.
 * Status: REVISED DRAFT — awaiting final Head Agent and Codex review.
 */

import type {
  CharacterSpriteState,
  ChatterAudioProfile,
  DoorVisualState,
  KeyedAudioEvent,
  PendingTransitionCue,
} from './assets';
import type {
  DialogueLine,
  JournalEntry,
  PinnedEvidenceView,
  PostShiftReport,
  QuestionOptionView,
  TestimonyEntry,
} from './case';
import type { CommandResult, GameCommand } from './commands';
import type { DocumentView } from './documents';
import type {
  DocumentRecordId,
  EndingRoute,
  PlaybackInstanceId,
  SessionId,
  SubjectId,
  UnorderedPairKey,
  Verdict,
} from './ids';
import type { GamePhase, VerdictHistoryEntry } from './lifecycle';

export interface AvailableInteractionsProjection {
  readonly canCallSubject: boolean;
  readonly canBeginIntroduction: boolean;
  readonly canAdvanceDialogue: boolean;
  readonly canAskQuestions: boolean;
  readonly canPinAdd: boolean;
  readonly canPinReplace: boolean;
  readonly canPinRemove: boolean;
  readonly canApplyVerdict: boolean;
  readonly canCloseVerdictDocument: boolean;
  readonly canOpenHandbook: boolean;
  readonly canOpenNotebook: boolean;
  readonly canInspectDocuments: boolean;
}

export interface ActiveDialogueProjection {
  readonly playbackInstanceId: PlaybackInstanceId;
  readonly sequenceId: string;
  readonly currentLine: DialogueLine;
  readonly lineIndex: number;
  readonly totalLines: number;
  readonly isFinalLine: boolean;
  readonly chatterProfile: ChatterAudioProfile | null;
}

export interface PinTrayProjection {
  readonly activePins: readonly PinnedEvidenceView[];
  readonly maxPins: 2;
  readonly canEnquire: boolean;
  readonly expectedPairKey: UnorderedPairKey | null;
}

export interface InquiryBalanceProjection {
  readonly remaining: number;
  readonly max: 5;
}

export interface PresentationCuesProjection {
  readonly sessionId: SessionId;
  readonly subjectId: SubjectId | null;
  readonly subjectDisplayName: string | null;
  readonly characterState: CharacterSpriteState | null;
  readonly doorState: DoorVisualState;
  readonly pendingTransition: PendingTransitionCue | null;
  readonly audioEvents: readonly KeyedAudioEvent[];
  readonly endingRoute: EndingRoute | null;
  readonly showVerdictStampImpression: boolean;
}

export interface VerdictProjection {
  readonly targetDocumentId: DocumentRecordId | null;
  readonly targetSlotId: 'hra_determination';
  readonly committedVerdict: Verdict | null;
  readonly verdictHistory: readonly VerdictHistoryEntry[];
  readonly postShiftReport: PostShiftReport | null;
}

export interface GameViewProjection {
  readonly sessionId: SessionId;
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

export type CommandDispatcher = (command: GameCommand) => CommandResult;

/**
 * Stable read/subscription adapter for presentation consumers.
 * Every accepted command atomically publishes one updated GameViewProjection.
 */
export interface GameStoreAdapter {
  getView(): GameViewProjection;
  subscribe(listener: (view: GameViewProjection) => void): () => void;
  dispatch: CommandDispatcher;
}
