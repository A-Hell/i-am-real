import type {
  DocumentView,
  EvidenceId,
  PinnedEvidenceView,
  TestimonyEntry,
} from '../contracts';

export function buildEligibleEvidenceMap(
  documents: readonly DocumentView[],
  testimony: readonly TestimonyEntry[],
): ReadonlyMap<EvidenceId, PinnedEvidenceView> {
  const map = new Map<EvidenceId, PinnedEvidenceView>();

  for (const doc of documents) {
    if (doc.issuer?.evidenceId && doc.issuer.value !== null) {
      map.set(doc.issuer.evidenceId, {
        evidenceId: doc.issuer.evidenceId,
        location: {
          kind: 'doc_field',
          recordId: doc.recordId,
          fieldId: 'issuer',
        },
        displayLabel: `${doc.schema.title} · ${doc.issuer.label}`,
        displayValue: doc.issuer.value,
      });
    }

    if (doc.priorVerdict?.evidenceId && doc.priorVerdict.value !== null) {
      map.set(doc.priorVerdict.evidenceId, {
        evidenceId: doc.priorVerdict.evidenceId,
        location: {
          kind: 'doc_field',
          recordId: doc.recordId,
          fieldId: 'determination',
        },
        displayLabel: `${doc.schema.title} · ${doc.priorVerdict.label}`,
        displayValue: doc.priorVerdict.value,
      });
    }

    for (const field of [...doc.fields, ...doc.sections]) {
      if (field.evidenceId && field.value !== null) {
        map.set(field.evidenceId, {
          evidenceId: field.evidenceId,
          location: {
            kind: 'doc_field',
            recordId: doc.recordId,
            fieldId: field.fieldId,
          },
          displayLabel: `${doc.schema.title} · ${field.label}`,
          displayValue: field.value,
        });
      }
    }

    for (const row of doc.rows) {
      for (const cell of row.cells) {
        if (cell.evidenceId && cell.value !== null) {
          map.set(cell.evidenceId, {
            evidenceId: cell.evidenceId,
            location: {
              kind: 'doc_cell',
              recordId: doc.recordId,
              rowId: row.rowId,
              columnId: cell.columnId,
            },
            displayLabel: `${doc.schema.title} · ${cell.label}`,
            displayValue: cell.value,
          });
        }
      }
    }
  }

  for (const entry of testimony) {
    if (entry.isPinnable && entry.evidenceId) {
      map.set(entry.evidenceId, {
        evidenceId: entry.evidenceId,
        location: {
          kind: 'testimony',
          testimonyId: entry.testimonyId,
        },
        displayLabel: 'Screening Testimony',
        displayValue: entry.summaryText,
      });
    }
  }

  return map;
}
