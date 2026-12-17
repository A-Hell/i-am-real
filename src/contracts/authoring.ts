/**
 * Engine-only authoring and internal state snapshot contracts.
 * Excluded from src/contracts/index.ts so presentation components never import internal truth.
 * Status: FINAL DRAFT — awaiting lock.
 */

import type {
  CharacterSpriteState,
  ChatterAudioProfile,
  DocumentPortraitSlot,
  DoorVisualState,
  PendingTransitionCue,
} from './assets';
import type { DialogueLine, JournalEntry, SubjectClassification, TestimonyEntry } from './case';
import type { DocumentTemplateId } from './documents';
import type {
  CaseId,
  ContextualQuestionId,
  DocumentRecordId,
  EndingRoute,
  EvidenceId,
  GenericQuestionId,
  QuestionCategory,
  QuestionId,
  SessionId,
  SubjectId,
  TestimonyId,
  UnorderedPairKey,
  Verdict,
} from './ids';
import type { GamePhase, VerdictHistoryEntry } from './lifecycle';

export type CanonicalDocumentFieldValues = Readonly<Record<string, string | undefined>>;
export type CanonicalDocumentRowValues = Readonly<Record<string, string | undefined>>;

/**
 * Raw authored document record shape matching docs/canon/case-documents.json.
 */
export interface CanonicalDocumentRecord {
  readonly id: DocumentRecordId;
  readonly type: DocumentTemplateId;
  readonly fields: CanonicalDocumentFieldValues;
  readonly rows?: readonly CanonicalDocumentRowValues[];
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

export type NarrativeEventId =
  | 'daniel.recognition'
  | 'victor.doubt'
  | 'simon.deflection'
  | 'hayes.project_continuity_trigger'
  | 'shift.normal_complete';

export interface DialogueSequence {
  readonly sequenceId: string;
  readonly lines: readonly DialogueLine[];
  readonly narrativeEventId?: NarrativeEventId;
  readonly triggersEnding?: EndingRoute;
}

export interface GenericQuestionDefinition {
  readonly questionId: GenericQuestionId;
  readonly category: QuestionCategory;
  readonly promptText: string;
}

export interface AuthoredQuestionResponse {
  readonly questionId: QuestionId;
  readonly category: QuestionCategory | 'contextual';
  readonly promptText: string;
  readonly inquiryCost: 0 | 1;
  readonly allowsZeroBalance: boolean;
  readonly sequence: DialogueSequence;
  readonly testimonyId: TestimonyId;
  readonly testimonySummary: string;
}

export interface ContextualInquiryDefinition {
  readonly questionId: ContextualQuestionId;
  readonly documentRecordId: DocumentRecordId;
  readonly promptText: string;
  readonly revealDelayMs: number;
  readonly inquiryCost: 0 | 1;
  readonly allowsZeroBalance: boolean;
  readonly sequence: DialogueSequence;
  readonly testimonyId?: TestimonyId;
  readonly testimonySummary?: string;
}

export type ConfrontationOutcomeKind =
  | 'discrepancy'
  | 'consistent'
  | 'irrelevant'
  | 'deflection';

export interface AuthoredConfrontationRule {
  readonly pairKey: UnorderedPairKey;
  readonly outcomeKind: ConfrontationOutcomeKind;
  readonly sequence: DialogueSequence;
  readonly generatedTestimonyId: TestimonyId;
  readonly generatedTestimonySummary: string;
}

export interface FallbackConfrontationSequence {
  readonly responses: readonly DialogueSequence[];
}

export interface VerdictReaction {
  readonly verdict: Verdict;
  readonly sequence: DialogueSequence;
}

export interface JournalEntryDefinition {
  readonly entryId: string;
  readonly heading: string;
  readonly body: string;
  readonly unlockedAtCaseIndex?: number;
}

export interface CaseAuthoringRecord {
  readonly caseId: CaseId;
  readonly subjectId: SubjectId;
  readonly displayName: string;
  readonly groundTruth: SubjectClassification;
  readonly portrait: DocumentPortraitSlot;
  readonly chatterProfile: ChatterAudioProfile;
  readonly introduction: DialogueSequence;
  readonly documents: readonly CanonicalDocumentRecord[];
  readonly genericResponses: Readonly<Record<GenericQuestionId, AuthoredQuestionResponse>>;
  readonly contextualInquiries: readonly ContextualInquiryDefinition[];
  readonly authoredConfrontations: readonly AuthoredConfrontationRule[];
  readonly fallbackConfrontations: FallbackConfrontationSequence;
  readonly verdictReactions: Readonly<Record<Verdict, VerdictReaction>>;
}
