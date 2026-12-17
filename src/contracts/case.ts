/**
 * Player-facing dialogue, question, evidence, testimony, journal, and post-shift report contracts.
 * Internal authoring types live in ./authoring.ts and are excluded from public presentation exports.
 * Status: REVISED DRAFT — awaiting final Head Agent and Codex review.
 */

import type { CharacterSpriteState } from './assets';
import type {
  DialogueLineId,
  DocumentFieldId,
  DocumentRecordId,
  DocumentRowId,
  EvidenceId,
  QuestionCategory,
  QuestionId,
  SpeakerId,
  SubjectId,
  TestimonyId,
  Verdict,
} from './ids';

export type SubjectClassification = 'human' | 'android';

export interface DialogueLine {
  readonly lineId: DialogueLineId;
  readonly speaker: SpeakerId;
  readonly text: string;
  readonly expression?: CharacterSpriteState;
  readonly pauseMs?: number;
}

/**
 * Discriminated location for resolved evidence items.
 * UI dispatches opaque EvidenceId only; gameplay resolves location and content.
 */
export type EvidenceLocation =
  | {
      readonly kind: 'doc_field';
      readonly recordId: DocumentRecordId;
      readonly fieldId: DocumentFieldId;
    }
  | {
      readonly kind: 'doc_cell';
      readonly recordId: DocumentRecordId;
      readonly rowId: DocumentRowId;
      readonly columnId: string;
    }
  | {
      readonly kind: 'testimony';
      readonly testimonyId: TestimonyId;
    };

export interface PinnedEvidenceView {
  readonly evidenceId: EvidenceId;
  readonly location: EvidenceLocation;
  readonly displayLabel: string;
  readonly displayValue: string;
}

export interface TestimonyEntry {
  readonly testimonyId: TestimonyId;
  readonly evidenceId: EvidenceId | null;
  readonly subjectId: SubjectId;
  readonly summaryText: string;
  readonly isPinnable: boolean;
}

export interface JournalEntry {
  readonly entryId: string;
  readonly heading: string;
  readonly body: string;
}

/**
 * Single authoritative option model for both generic and contextual questions.
 */
export interface QuestionOptionView {
  readonly questionId: QuestionId;
  readonly category: QuestionCategory | 'contextual';
  readonly promptText: string;
  readonly documentRecordId: DocumentRecordId | null;
  readonly revealDelayMs: number;
  readonly isAnswered: boolean;
  readonly effectiveCost: 0 | 1;
  readonly allowsZeroBalance: boolean;
  readonly canAskNow: boolean;
}

export interface PostShiftReportRow {
  readonly subjectId: SubjectId;
  readonly displayName: string;
  readonly actualIdentity: SubjectClassification;
  readonly playerVerdict: Verdict;
  readonly isCorrect: boolean;
}

/**
 * Engine-computed post-shift report, populated only after credits complete on either ending route.
 * Excludes protagonist classification and unrelated authoring metadata.
 */
export interface PostShiftReport {
  readonly rows: readonly PostShiftReportRow[];
  readonly totalCompletedVerdicts: number;
  readonly totalCorrectVerdicts: number;
  readonly accuracy: number;
}
