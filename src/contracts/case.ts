/**
 * Case authoring schema, dialogue, inquiry rules, evidence, confrontations, and journal contracts.
 * Separates internal ground truth from player-facing projections.
 * Status: DRAFT — awaiting Head Agent and Codex review.
 */

import type { ChatterAudioProfile, CharacterSpriteState, DocumentPortraitRef } from './assets';
import type { CanonicalDocumentRecord, DocumentContextualPrompt } from './documents';
import type {
  CaseId,
  ContextualQuestionId,
  DocumentFieldId,
  DocumentRecordId,
  EndingRoute,
  GenericQuestionId,
  NarrativeEventId,
  QuestionCategory,
  QuestionId,
  SpeakerId,
  SubjectId,
  TestimonyId,
  UnorderedPairKey,
  Verdict,
} from './ids';

export type SubjectGroundTruth = 'human' | 'android';

export interface DialogueLine {
  readonly lineId: string;
  readonly speaker: SpeakerId;
  readonly text: string;
  readonly expression?: CharacterSpriteState;
  readonly pauseMs?: number;
}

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
  readonly delayMs: number;
  readonly inquiryCost: 0 | 1;
  readonly allowsZeroBalance: boolean;
  readonly sequence: DialogueSequence;
  readonly testimonyId?: TestimonyId;
  readonly testimonySummary?: string;
}

/**
 * Stable evidence reference independent of displayed text.
 */
export type EvidenceRef =
  | {
      readonly kind: 'doc_field';
      readonly evidenceId: string;
      readonly recordId: DocumentRecordId;
      readonly fieldId: DocumentFieldId;
      readonly rowIndex?: number;
      readonly columnId?: string;
      readonly displayLabel: string;
      readonly displayValue: string;
    }
  | {
      readonly kind: 'testimony';
      readonly evidenceId: TestimonyId;
      readonly testimonyId: TestimonyId;
      readonly sourceQuestionOrPair: string;
      readonly displayLabel: string;
      readonly displayValue: string;
    };

/**
 * Internal-only classification for authored confrontation pairs.
 * Never exposed to the player-facing UI.
 */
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

/**
 * Internal authored case record including ground truth and hidden tags.
 * Must not be passed wholesale to Codex presentation components.
 */
export interface CaseAuthoringRecord {
  readonly caseId: CaseId;
  readonly subjectId: SubjectId;
  readonly displayName: string;
  readonly groundTruth: SubjectGroundTruth;
  readonly portrait: DocumentPortraitRef;
  readonly chatterProfile: ChatterAudioProfile;
  readonly introduction: DialogueSequence;
  readonly documents: readonly CanonicalDocumentRecord[];
  readonly genericResponses: Readonly<Record<GenericQuestionId, AuthoredQuestionResponse>>;
  readonly contextualInquiries: readonly ContextualInquiryDefinition[];
  readonly authoredConfrontations: readonly AuthoredConfrontationRule[];
  readonly fallbackConfrontations: FallbackConfrontationSequence;
  readonly verdictReactions: Readonly<Record<Verdict, VerdictReaction>>;
}

export interface TestimonyEntry {
  readonly testimonyId: TestimonyId;
  readonly subjectId: SubjectId;
  readonly sourceKind: 'question' | 'confrontation';
  readonly sourceId: QuestionId | UnorderedPairKey;
  readonly summaryText: string;
  readonly isPinnable: boolean;
}

export interface JournalEntry {
  readonly entryId: string;
  readonly heading: string;
  readonly body: string;
  readonly unlockedAtCaseIndex?: number;
}

export interface QuestionOptionView {
  readonly questionId: QuestionId;
  readonly category: QuestionCategory | 'contextual';
  readonly promptText: string;
  readonly isAnswered: boolean;
  readonly effectiveCost: 0 | 1;
  readonly allowsZeroBalance: boolean;
  readonly canAskNow: boolean;
  readonly contextualPrompt?: DocumentContextualPrompt;
}
