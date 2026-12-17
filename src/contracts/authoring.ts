/**
 * Engine-only authoring contracts (ground truth, confrontation outcome tags, narrative triggers).
 * Excluded from src/contracts/index.ts so presentation components never import internal truth.
 * Status: REVISED DRAFT — awaiting final Head Agent and Codex review.
 */

import type { ChatterAudioProfile, DocumentPortraitSlot } from './assets';
import type { DialogueLine, SubjectClassification } from './case';
import type { CanonicalDocumentRecord } from './documents';
import type {
  CaseId,
  ContextualQuestionId,
  DocumentRecordId,
  EndingRoute,
  GenericQuestionId,
  QuestionCategory,
  QuestionId,
  SubjectId,
  TestimonyId,
  UnorderedPairKey,
  Verdict,
} from './ids';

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
