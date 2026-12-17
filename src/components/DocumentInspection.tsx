import { useEffect, useState } from 'react';
import type { DocumentFieldView, DocumentView, InquiryBalanceProjection, QuestionOptionView } from '../contracts';
import { resolveDocumentPortrait, resolveDocumentSeal } from '../scene/assets';
import { paginate, splitText } from '../scene/pagination';
import { DeskOverlay } from './DeskOverlay';
import { InquiryCount, QuestionOptions } from './DialoguePanel';
import { InspectionArrow, InspectionClose } from './InspectionControls';

function DocumentFields({ fields }: { fields: readonly DocumentFieldView[] }) {
  return (
    <dl className="document-fields">
      {fields.filter(field => field.status !== 'omitted').map((field, index) => (
        <div key={`${field.fieldId}-${index}`} data-evidence-id={field.evidenceId ?? undefined}
          className={field.fullWidth ? 'document-field-wide' : undefined}>
          <dt>{field.label}</dt>
          <dd>{field.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function DocumentPage({ document, part }: { document: DocumentView; part: number }) {
  const { schema, issuer, portraitSlot, priorVerdict, fields } = document;
  const details = documentParts(document)[part];
  const portrait = portraitSlot ? resolveDocumentPortrait(portraitSlot.portraitKey) : null;
  return (
    <article className="paper-document" data-template={schema.templateId} aria-label={schema.title}>
      <header className="document-letterhead">
        {schema.seal && <img src={resolveDocumentSeal(schema.seal)} alt="" draggable={false} />}
        <div>
          {schema.agency && <p>{schema.agency}</p>}
          {schema.tagline && <p className="document-tagline">{schema.tagline}</p>}
        </div>
      </header>
      <h2>{schema.title}</h2>
      {schema.subtitle && <p>{schema.subtitle}</p>}
      {schema.classification && <p>{schema.classification}</p>}
      {part === 0 && issuer && issuer.status !== 'omitted' && (
        <dl className="document-issuer" data-evidence-id={issuer.evidenceId ?? undefined}><dt>{issuer.label}</dt><dd>{issuer.value}</dd></dl>
      )}
      {part === 0 && <div className="document-body">
        <DocumentFields fields={fields} />
        {portrait && (
          <figure className="document-portrait">
            <img src={portrait} alt="Subject identification photograph" draggable={false} />
          </figure>
        )}
      </div>}
      {details.sections.length > 0 && <DocumentFields fields={details.sections} />}
      {details.rows.length > 0 && schema.kind === 'reports' && details.rows.map(row => (
        <dl className="document-report" key={row.rowId}>
          {row.cells.map(cell => <div key={cell.columnId} data-evidence-id={cell.evidenceId ?? undefined}><dt>{cell.label}</dt><dd>{cell.value}</dd></div>)}
        </dl>
      ))}
      {details.rows.length > 0 && schema.kind !== 'reports' && (
        <table>
          <thead><tr>{schema.tableColumns.map(column => <th scope="col" key={column.columnId}>{column.label}</th>)}</tr></thead>
          <tbody>{details.rows.map(row => <tr key={row.rowId}>{row.cells.map(cell => (
            <td key={cell.columnId} data-evidence-id={cell.evidenceId ?? undefined}>{cell.value}</td>
          ))}</tr>)}</tbody>
        </table>
      )}
      {part === 0 && priorVerdict && <dl className="document-issuer" data-evidence-id={priorVerdict.evidenceId ?? undefined}><dt>{priorVerdict.label}</dt><dd>{priorVerdict.value}</dd></dl>}
      {part === 0 && schema.isVerdictTargetTemplate && (
        <div className="document-determination">Officer Final Determination</div>
      )}
    </article>
  );
}

function documentParts(document: DocumentView) {
  const sections = paginate(document.sections.flatMap(field => splitText(field.value ?? '', 320)
    .map(value => ({ ...field, value, fullWidth: true }))), 2);
  const rows = paginate(document.rows, document.schema.kind === 'reports' ? 1 : 5);
  return Array.from({ length: Math.max(1, sections.length, rows.length) }, (_, index) => ({
    sections: sections[index] ?? [], rows: rows[index] ?? [],
  }));
}

function ContextualQuestions({ recordId, questions, canAsk, onAsk }: {
  recordId: DocumentView['recordId'];
  questions: readonly QuestionOptionView[];
  canAsk: boolean;
  onAsk: (option: QuestionOptionView) => void;
}) {
  const [revealed, setRevealed] = useState<readonly QuestionOptionView['questionId'][]>([]);
  useEffect(() => {
    const timers = questions.filter(option => option.category === 'contextual' && option.documentRecordId === recordId)
      .map(option => window.setTimeout(
        () => setRevealed(ids => [...ids, option.questionId]),
        option.revealDelayMs,
      ));
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [questions, recordId]);

  const visible = questions.filter(option => option.category === 'contextual' &&
    option.documentRecordId === recordId && revealed.includes(option.questionId));
  return visible.length > 0 && (
    <section className="document-inquiries" aria-label="Questions about this document">
      <QuestionOptions questions={visible} canAsk={canAsk} onAsk={onAsk} />
    </section>
  );
}

export function DocumentInspection({ documents, questions, canAsk, balance, onAsk, onClose }: {
  documents: readonly DocumentView[];
  questions: readonly QuestionOptionView[];
  canAsk: boolean;
  balance: InquiryBalanceProjection;
  onAsk: (option: QuestionOptionView) => void;
  onClose: () => void;
}) {
  const ordered = [...documents].sort((a, b) => a.orderIndex - b.orderIndex);
  const pages = ordered.flatMap(document => documentParts(document).map((_, part) => ({ document, part })));
  const [focused, setFocused] = useState(0);
  const page = Math.min(focused, pages.length - 1);
  const current = pages[page];
  if (!current) return null;
  const { document, part } = current;
  const count = pages.length;

  function cycle(step: number) {
    setFocused((page + step + count) % count);
  }

  return (
    <DeskOverlay label="Case documents" kind="documents" onClose={onClose}>
      <div className="inspection-sheet">
        <InspectionArrow label="Previous document" disabled={count < 2} onClick={() => cycle(-1)} />
        <DocumentPage document={document} part={part} />
        <InspectionArrow forward label="Next document" disabled={count < 2} onClick={() => cycle(1)} />
        <output className="inspection-count" aria-live="polite">{page + 1} / {count}</output>
      </div>
      <div className="inspection-actions">
        <InspectionClose onClose={onClose} />
        <InquiryCount balance={balance} />
        <ContextualQuestions key={document.recordId} recordId={document.recordId} questions={questions}
          canAsk={canAsk} onAsk={onAsk} />
      </div>
    </DeskOverlay>
  );
}
