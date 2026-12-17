import rawCaseDocuments from '../../docs/canon/case-documents.json';
import rawTemplateSchema from '../../docs/canon/template-schema.json';
import type { DocumentPortraitSlot, DocumentSealId } from '../contracts';
import type {
  DocumentFieldSchema,
  DocumentFieldView,
  DocumentIssuerView,
  DocumentRecordId,
  DocumentRowId,
  DocumentTableCellView,
  DocumentTableColumnSchema,
  DocumentTableRowView,
  DocumentTemplateId,
  DocumentTemplateKind,
  DocumentView,
  EvidenceId,
  FieldPresenceStatus,
  NormalizedDocumentTemplateSchema,
  PriorVerdictMarkView,
  SubjectId,
  UnorderedPairKey,
} from '../contracts';
import { DOCUMENT_TEMPLATE_IDS, SUBJECT_IDS } from '../contracts';
import type { CanonicalDocumentRecord } from '../contracts/authoring';

interface RawTemplateEntry {
  title: string;
  kind: DocumentTemplateKind;
  seal?: DocumentSealId;
  agency?: string;
  tagline?: string;
  subtitle?: string;
  issuerLabel?: string;
  classification?: string;
  priorVerdict?: boolean;
  fields?: readonly (readonly [string, string, number?])[];
  sections?: readonly (readonly [string, string, number?])[];
  table?: readonly (readonly [string, string, number])[];
}

const OBSERVATION_REPORT_COLUMNS: readonly DocumentTableColumnSchema[] = [
  { columnId: 'unit', label: 'Unit', widthPercent: 14 },
  { columnId: 'handler', label: 'Handler', widthPercent: 20 },
  { columnId: 'status', label: 'Status', widthPercent: 16 },
  { columnId: 'observation', label: 'Observation', widthPercent: 34 },
  { columnId: 'recommendation', label: 'Recommendation', widthPercent: 16 },
];

const EVIDENCE_ID_PATTERN = /^ev\.[a-z0-9._-]+$/;

export function assertValidEvidenceId(id: string): asserts id is EvidenceId {
  if (!EVIDENCE_ID_PATTERN.test(id) || id.includes('::')) {
    throw new Error(`Invalid EvidenceId "${id}": must match ${EVIDENCE_ID_PATTERN.source} and not contain "::".`);
  }
}

export function makeEvidenceId(recordId: string, scope: string, key: string): EvidenceId {
  const sanitize = (part: string): string =>
    part
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '_')
      .replace(/\.{2,}/g, '.');
  const candidate = `ev.${sanitize(recordId)}.${sanitize(scope)}.${sanitize(key)}`;
  assertValidEvidenceId(candidate);
  return candidate;
}

export function makeUnorderedPairKey(a: EvidenceId, b: EvidenceId): UnorderedPairKey {
  assertValidEvidenceId(a);
  assertValidEvidenceId(b);
  if (a === b) {
    throw new Error(`Cannot form unordered pair key from identical EvidenceId "${a}".`);
  }
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

function toFieldSchemas(
  entries?: readonly (readonly [string, string, number?])[],
): readonly DocumentFieldSchema[] {
  if (!entries) {
    return [];
  }
  return entries.map(([fieldId, label, fullWidthFlag]) => ({
    fieldId,
    label,
    fullWidth: fullWidthFlag === 1,
  }));
}

function toTableColumns(
  templateId: DocumentTemplateId,
  rawTable?: readonly (readonly [string, string, number])[],
): readonly DocumentTableColumnSchema[] {
  if (templateId === 'observations') {
    return OBSERVATION_REPORT_COLUMNS;
  }
  if (!rawTable) {
    return [];
  }
  return rawTable.map(([columnId, label, widthPercent]) => ({
    columnId,
    label,
    widthPercent,
  }));
}

export function normalizeTemplateSchema(
  templateId: DocumentTemplateId,
  raw: RawTemplateEntry,
): NormalizedDocumentTemplateSchema {
  return {
    templateId,
    title: raw.title,
    kind: raw.kind,
    seal: raw.seal ?? null,
    agency: raw.agency ?? null,
    tagline: raw.tagline ?? null,
    subtitle: raw.subtitle ?? null,
    issuerLabel: raw.issuerLabel ?? null,
    classification: raw.classification ?? null,
    hasPortraitSlot: templateId === 'hra' || templateId === 'governmentId',
    hasPriorVerdictSlot: raw.priorVerdict === true,
    isVerdictTargetTemplate: templateId === 'hra',
    fields: toFieldSchemas(raw.fields),
    sections: toFieldSchemas(raw.sections),
    tableColumns: toTableColumns(templateId, raw.table),
  };
}

const rawSchemaMap = rawTemplateSchema as unknown as Record<DocumentTemplateId, RawTemplateEntry>;

export const NORMALIZED_TEMPLATE_SCHEMAS: Readonly<
  Record<DocumentTemplateId, NormalizedDocumentTemplateSchema>
> = Object.fromEntries(
  DOCUMENT_TEMPLATE_IDS.map((templateId) => [
    templateId,
    normalizeTemplateSchema(templateId, rawSchemaMap[templateId]),
  ]),
) as Record<DocumentTemplateId, NormalizedDocumentTemplateSchema>;

function classifyFieldPresence(rawValue: string | undefined): {
  status: FieldPresenceStatus;
  value: string | null;
} {
  if (rawValue === undefined) {
    return { status: 'omitted', value: null };
  }
  if (rawValue === '') {
    return { status: 'empty', value: '' };
  }
  return { status: 'present', value: rawValue };
}

function buildFieldViews(
  recordId: DocumentRecordId,
  scope: 'field' | 'section',
  schemas: readonly DocumentFieldSchema[],
  rawFields: Readonly<Record<string, string | undefined>>,
): readonly DocumentFieldView[] {
  return schemas.map((fieldSchema) => {
    const { status, value } = classifyFieldPresence(rawFields[fieldSchema.fieldId]);
    const evidenceId =
      status === 'present' ? makeEvidenceId(recordId, scope, fieldSchema.fieldId) : null;
    return {
      fieldId: fieldSchema.fieldId,
      label: fieldSchema.label,
      fullWidth: fieldSchema.fullWidth,
      status,
      value,
      evidenceId,
    };
  });
}

function deriveStableRowKey(
  recordId: DocumentRecordId,
  row: Readonly<Record<string, string | undefined>>,
  index: number,
): string {
  const candidate = row.unit ?? row.institution ?? row.relative ?? `r${index}`;
  const normalized = candidate
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `${recordId}.${normalized || `r${index}`}`;
}

function buildTableRows(
  recordId: DocumentRecordId,
  columns: readonly DocumentTableColumnSchema[],
  rawRows?: readonly Readonly<Record<string, string | undefined>>[],
): readonly DocumentTableRowView[] {
  if (!rawRows || rawRows.length === 0) {
    return [];
  }
  const seenRowKeys = new Set<string>();
  return rawRows.map((rawRow, index) => {
    let rowKey = deriveStableRowKey(recordId, rawRow, index);
    if (seenRowKeys.has(rowKey)) {
      rowKey = `${rowKey}_${index}`;
    }
    seenRowKeys.add(rowKey);
    const rowId: DocumentRowId = `row.${rowKey}`;
    const cells: readonly DocumentTableCellView[] = columns.map((col) => {
      const { status, value } = classifyFieldPresence(rawRow[col.columnId]);
      const evidenceId =
        status === 'present' ? makeEvidenceId(recordId, `row.${index}`, col.columnId) : null;
      return {
        columnId: col.columnId,
        label: col.label,
        widthPercent: col.widthPercent,
        status,
        value,
        evidenceId,
      };
    });
    return { rowId, cells };
  });
}

function buildPortraitSlot(
  subjectId: SubjectId,
  schema: NormalizedDocumentTemplateSchema,
): DocumentPortraitSlot | null {
  if (!schema.hasPortraitSlot) {
    return null;
  }
  return {
    portraitKey: subjectId,
    fallbackAssetPath: `characters/${subjectId}/neutral.png`,
  };
}

function buildIssuerView(
  recordId: DocumentRecordId,
  schema: NormalizedDocumentTemplateSchema,
  rawFields: Readonly<Record<string, string | undefined>>,
): DocumentIssuerView | null {
  if (schema.issuerLabel === null) {
    return null;
  }
  const { status, value } = classifyFieldPresence(rawFields.issuer);
  const evidenceId = status === 'present' ? makeEvidenceId(recordId, 'meta', 'issuer') : null;
  return {
    label: schema.issuerLabel,
    status,
    value,
    evidenceId,
  };
}

function buildPriorVerdictView(
  recordId: DocumentRecordId,
  schema: NormalizedDocumentTemplateSchema,
  rawFields: Readonly<Record<string, string | undefined>>,
): PriorVerdictMarkView | null {
  if (!schema.hasPriorVerdictSlot) {
    return null;
  }
  const { status, value } = classifyFieldPresence(rawFields.determination);
  const evidenceId =
    status === 'present' ? makeEvidenceId(recordId, 'meta', 'determination') : null;
  return {
    label: 'Previous Determination',
    value,
    evidenceId,
  };
}

export function normalizeSubjectDocuments(
  subjectId: SubjectId,
  rawRecords: readonly CanonicalDocumentRecord[],
): readonly DocumentView[] {
  const ordered = [...rawRecords].sort((a, b) => {
    if (a.type === 'hra' && b.type !== 'hra') return -1;
    if (a.type !== 'hra' && b.type === 'hra') return 1;
    return 0;
  });

  if (ordered.length === 0 || ordered[0].type !== 'hra') {
    throw new Error(`Subject "${subjectId}" must have an HRA document as its first record.`);
  }

  return ordered.map((record, orderIndex) => {
    const schema = NORMALIZED_TEMPLATE_SCHEMAS[record.type];
    if (!schema) {
      throw new Error(`Unknown document template "${record.type}" in record "${record.id}".`);
    }
    return {
      recordId: record.id,
      subjectId,
      schema,
      orderIndex,
      isVerdictTarget: record.type === 'hra',
      portraitSlot: buildPortraitSlot(subjectId, schema),
      issuer: buildIssuerView(record.id, schema, record.fields),
      priorVerdict: buildPriorVerdictView(record.id, schema, record.fields),
      fields: buildFieldViews(record.id, 'field', schema.fields, record.fields),
      sections: buildFieldViews(record.id, 'section', schema.sections, record.fields),
      rows: buildTableRows(record.id, schema.tableColumns, record.rows),
    };
  });
}

const rawDocumentsBySubject = rawCaseDocuments as unknown as Record<
  SubjectId,
  readonly CanonicalDocumentRecord[]
>;

export const CANONICAL_DOCUMENTS_BY_SUBJECT: Readonly<
  Record<SubjectId, readonly DocumentView[]>
> = Object.fromEntries(
  SUBJECT_IDS.map((subjectId) => [
    subjectId,
    normalizeSubjectDocuments(subjectId, rawDocumentsBySubject[subjectId]),
  ]),
) as Record<SubjectId, readonly DocumentView[]>;

export function collectDocumentEvidenceIds(docs: readonly DocumentView[]): readonly EvidenceId[] {
  const ids: EvidenceId[] = [];
  for (const doc of docs) {
    if (doc.issuer?.evidenceId) ids.push(doc.issuer.evidenceId);
    if (doc.priorVerdict?.evidenceId) ids.push(doc.priorVerdict.evidenceId);
    for (const f of doc.fields) {
      if (f.evidenceId) ids.push(f.evidenceId);
    }
    for (const s of doc.sections) {
      if (s.evidenceId) ids.push(s.evidenceId);
    }
    for (const row of doc.rows) {
      for (const cell of row.cells) {
        if (cell.evidenceId) ids.push(cell.evidenceId);
      }
    }
  }
  return ids;
}
