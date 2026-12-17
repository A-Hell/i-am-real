/**
 * Normalized document templates, canonical JSON input types, repeatable rows,
 * and player-facing DocumentView projections for native HTML/CSS rendering.
 * Status: REVISED DRAFT — awaiting final Head Agent and Codex review.
 */

import type { DocumentPortraitSlot, DocumentSealId } from './assets';
import type {
  DocumentFieldId,
  DocumentRecordId,
  DocumentRowId,
  EvidenceId,
  SubjectId,
} from './ids';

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
  readonly fullWidth: boolean;
}

export interface DocumentTableColumnSchema {
  readonly columnId: string;
  readonly label: string;
  readonly widthPercent: number;
}

/**
 * Normalized public template descriptor for all 17 templates,
 * including observations report columns and portrait/seal metadata.
 */
export interface NormalizedDocumentTemplateSchema {
  readonly templateId: DocumentTemplateId;
  readonly title: string;
  readonly kind: DocumentTemplateKind;
  readonly seal: DocumentSealId | null;
  readonly agency: string | null;
  readonly tagline: string | null;
  readonly subtitle: string | null;
  readonly issuerLabel: string | null;
  readonly classification: string | null;
  readonly hasPortraitSlot: boolean;
  readonly hasPriorVerdictSlot: boolean;
  readonly isVerdictTargetTemplate: boolean;
  readonly fields: readonly DocumentFieldSchema[];
  readonly sections: readonly DocumentFieldSchema[];
  readonly tableColumns: readonly DocumentTableColumnSchema[];
}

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

export type FieldPresenceStatus = 'present' | 'empty' | 'omitted';

export interface DocumentFieldView {
  readonly fieldId: DocumentFieldId;
  readonly label: string;
  readonly fullWidth: boolean;
  readonly status: FieldPresenceStatus;
  readonly value: string | null;
  readonly evidenceId: EvidenceId | null;
}

export interface DocumentTableCellView {
  readonly columnId: string;
  readonly label: string;
  readonly widthPercent: number;
  readonly status: FieldPresenceStatus;
  readonly value: string | null;
  readonly evidenceId: EvidenceId | null;
}

export interface DocumentTableRowView {
  readonly rowId: DocumentRowId;
  readonly cells: readonly DocumentTableCellView[];
}

export interface DocumentIssuerView {
  readonly label: string;
  readonly status: FieldPresenceStatus;
  readonly value: string | null;
  readonly evidenceId: EvidenceId | null;
}

export interface PriorVerdictMarkView {
  readonly label: string;
  readonly value: string | null;
  readonly evidenceId: EvidenceId | null;
}

/**
 * Player-facing normalized document projection.
 * HRA document is always orderIndex 0 and isVerdictTarget: true.
 */
export interface DocumentView {
  readonly recordId: DocumentRecordId;
  readonly subjectId: SubjectId;
  readonly schema: NormalizedDocumentTemplateSchema;
  readonly orderIndex: number;
  readonly isVerdictTarget: boolean;
  readonly portraitSlot: DocumentPortraitSlot | null;
  readonly issuer: DocumentIssuerView | null;
  readonly priorVerdict: PriorVerdictMarkView | null;
  readonly fields: readonly DocumentFieldView[];
  readonly sections: readonly DocumentFieldView[];
  readonly rows: readonly DocumentTableRowView[];
}
