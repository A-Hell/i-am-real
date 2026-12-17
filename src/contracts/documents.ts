/**
 * Document templates, record shapes, repeatable table rows, and field-level pinning contracts.
 * Mirrors docs/canon/template-schema.json and docs/canon/case-documents.json.
 * Status: DRAFT — awaiting Head Agent and Codex review.
 */

import type { DocumentSealId } from './assets';
import type { ContextualQuestionId, DocumentFieldId, DocumentRecordId, SubjectId } from './ids';

export const DOCUMENT_TEMPLATE_IDS = [
  'hra',
  'governmentId',
  'employment',
  'contractor',
  'education',
  'municipal',
  'offence',
  'medical',
  'student',
  'service',
  'previousScreening',
  'family',
  'residence',
  'blog',
  'continuity',
  'handlers',
  'observations',
] as const;

export type DocumentTemplateId = (typeof DOCUMENT_TEMPLATE_IDS)[number];

export type DocumentTemplateKind =
  | 'hra'
  | 'id'
  | 'record'
  | 'archive'
  | 'certificate'
  | 'blog'
  | 'classified'
  | 'reports';

export interface DocumentFieldSchema {
  readonly fieldId: DocumentFieldId;
  readonly label: string;
  readonly fullWidth?: boolean;
}

export interface DocumentTableColumnSchema {
  readonly columnId: string;
  readonly label: string;
  readonly widthPercent: number;
}

export interface DocumentTemplateSchema {
  readonly templateId: DocumentTemplateId;
  readonly title: string;
  readonly kind: DocumentTemplateKind;
  readonly seal?: DocumentSealId;
  readonly agency?: string;
  readonly tagline?: string;
  readonly subtitle?: string;
  readonly issuerLabel?: string;
  readonly classification?: string;
  readonly priorVerdict?: boolean;
  readonly fields?: readonly DocumentFieldSchema[];
  readonly sections?: readonly DocumentFieldSchema[];
  readonly table?: readonly DocumentTableColumnSchema[];
}

export type DocumentFieldValues = Readonly<Record<DocumentFieldId, string>>;
export type DocumentTableRow = Readonly<Record<string, string>>;

/**
 * Authored document record matching docs/canon/case-documents.json.
 */
export interface CanonicalDocumentRecord {
  readonly id: DocumentRecordId;
  readonly type: DocumentTemplateId;
  readonly fields: DocumentFieldValues;
  readonly rows?: readonly DocumentTableRow[];
}

/**
 * Contextual prompt surfaced under a specific document after a short reading delay.
 */
export interface DocumentContextualPrompt {
  readonly questionId: ContextualQuestionId;
  readonly promptText: string;
  readonly delayMs: number;
  readonly isAnswered: boolean;
  readonly inquiryCost: 0 | 1;
  readonly allowsZeroBalance: boolean;
}

/**
 * Player-facing document projection.
 * HRA document is always index 0; all subject documents are available upfront.
 */
export interface DocumentView {
  readonly recordId: DocumentRecordId;
  readonly subjectId: SubjectId;
  readonly templateId: DocumentTemplateId;
  readonly isVerdictTarget: boolean;
  readonly orderIndex: number;
  readonly fields: DocumentFieldValues;
  readonly rows?: readonly DocumentTableRow[];
  readonly pinnableFieldIds: readonly DocumentFieldId[];
  readonly contextualPrompts: readonly DocumentContextualPrompt[];
}
