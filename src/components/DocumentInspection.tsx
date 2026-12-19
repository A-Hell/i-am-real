import { useEffect, useRef, useState, type ReactNode } from 'react';
import type {
  DocumentFieldView,
  DocumentRecordId,
  DocumentTableCellView,
  DocumentView,
  EvidenceId,
  InquiryBalanceProjection,
  PendingTransitionCue,
  PinTrayProjection,
  QuestionOptionView,
  SessionId,
  Verdict,
} from '../contracts';
import { playRoomRecording, playStampImpactSound } from '../scene/audio';
import { resolveDeskObject, resolveDocumentPortrait, resolveDocumentSeal, resolveVerdictSeal } from '../scene/assets';
import { paginate, splitText } from '../scene/pagination';
import { DeskOverlay } from './DeskOverlay';
import { InquiryCount, QuestionOptions } from './DialoguePanel';
import { EvidenceShortcut, InspectionArrow, InspectionClose } from './InspectionControls';
import type { StampPickupOrigin } from './InterrogationScene';

function PinnableValue({
  value,
  evidenceId,
  pinnedIds,
  canPin,
  canRemove,
  label,
  onPin,
  onUnpin,
}: {
  value: string | null;
  evidenceId: EvidenceId | null;
  pinnedIds: ReadonlySet<EvidenceId>;
  canPin: boolean;
  canRemove: boolean;
  label: string;
  onPin: (id: EvidenceId) => void;
  onUnpin: (id: EvidenceId) => void;
}) {
  if (!value) {
    return <>{value}</>;
  }
  const isPinned = evidenceId !== null && pinnedIds.has(evidenceId);
  const canInteract =
    evidenceId !== null && ((isPinned && canRemove) || (!isPinned && canPin));

  if (evidenceId === null || !canInteract) {
    return (
      <span className="evidence-highlight" data-pinned={isPinned}>
        {value}
      </span>
    );
  }

  return (
    <button
      type="button"
      className="evidence-pin-button"
      aria-pressed={isPinned}
      aria-label={`${isPinned ? 'Unpin' : 'Pin'} ${label}: ${value}`}
      onClick={() => (isPinned ? onUnpin(evidenceId) : onPin(evidenceId))}
    >
      <span className="evidence-highlight" data-pinned={isPinned}>
        {value}
      </span>
    </button>
  );
}

function DocumentFields({
  fields,
  pinnedIds,
  canPin,
  canRemove,
  onPin,
  onUnpin,
}: {
  fields: readonly DocumentFieldView[];
  pinnedIds: ReadonlySet<EvidenceId>;
  canPin: boolean;
  canRemove: boolean;
  onPin: (id: EvidenceId) => void;
  onUnpin: (id: EvidenceId) => void;
}) {
  return (
    <dl className="document-fields">
      {fields.filter(field => field.status !== 'omitted').map((field, index) => (
        <div
          key={`${field.fieldId}-${index}`}
          data-field={field.fieldId} data-presence={field.status} data-evidence-id={field.evidenceId ?? undefined}
          className={field.fullWidth ? 'document-field-wide' : undefined}
        >
          <dt>{field.label}</dt>
          <dd>
            <PinnableValue
              value={field.value}
              evidenceId={field.evidenceId}
              pinnedIds={pinnedIds}
              canPin={canPin}
              canRemove={canRemove}
              label={field.label}
              onPin={onPin}
              onUnpin={onUnpin}
            />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function DocumentPage({
  document,
  part,
  pinnedIds,
  canPin,
  canRemove,
  onPin,
  onUnpin,
  heldStamp,
  committedVerdict,
  visibleVerdictInk,
  stampAnimating,
  onTargetHover,
  onApplyVerdict,
}: {
  document: DocumentView;
  part: number;
  pinnedIds: ReadonlySet<EvidenceId>;
  canPin: boolean;
  canRemove: boolean;
  onPin: (id: EvidenceId) => void;
  onUnpin: (id: EvidenceId) => void;
  heldStamp: Verdict | null;
  committedVerdict: Verdict | null;
  visibleVerdictInk: Verdict | null;
  stampAnimating: boolean;
  onTargetHover: (hovering: boolean) => void;
  onApplyVerdict: (recordId: DocumentRecordId) => void;
  onNotice?: (text: string) => void;
}) {
  const { schema, issuer, portraitSlot, priorVerdict } = document;
  const details = documentParts(document)[part];
  const portrait = portraitSlot ? resolveDocumentPortrait(portraitSlot.portraitKey) : null;
  const canStampTarget =
    part === 0 &&
    schema.isVerdictTargetTemplate &&
    document.isVerdictTarget &&
    heldStamp !== null &&
    committedVerdict === null;

  return (
    <article className="paper-document" data-template={schema.templateId} data-kind={schema.kind}
      data-record={document.recordId} data-sheet={part} aria-label={schema.title}>
      {schema.classification && <p className="document-classification">{schema.classification}</p>}
      <header className="document-letterhead">
        {schema.seal && <img src={resolveDocumentSeal(schema.seal)} alt="" draggable={false} />}
        <div>
          {schema.agency && <p>{schema.agency}</p>}
          {schema.tagline && <p className="document-tagline">{schema.tagline}</p>}
        </div>
      </header>
      <h2>{schema.title}</h2>
      {schema.subtitle && <p>{schema.subtitle}</p>}
      {part === 0 && issuer && issuer.status !== 'omitted' && (
        <dl className="document-issuer" data-evidence-id={issuer.evidenceId ?? undefined}>
          <dt>{issuer.label}</dt>
          <dd>
            <PinnableValue
              value={issuer.value}
              evidenceId={issuer.evidenceId}
              pinnedIds={pinnedIds}
              canPin={canPin}
              canRemove={canRemove}
              label={issuer.label}
              onPin={onPin}
              onUnpin={onUnpin}
            />
          </dd>
        </dl>
      )}
      {part === 0 && (
        <div className="document-body">
          <DocumentFields
            fields={details.fields}
            pinnedIds={pinnedIds}
            canPin={canPin}
            canRemove={canRemove}
            onPin={onPin}
            onUnpin={onUnpin}
          />
          {portrait && (
            <figure className="document-portrait">
              <img src={portrait} alt="Subject identification photograph" draggable={false} />
            </figure>
          )}
        </div>
      )}
      {details.sections.length > 0 && (
        <DocumentFields
          fields={details.sections}
          pinnedIds={pinnedIds}
          canPin={canPin}
          canRemove={canRemove}
          onPin={onPin}
          onUnpin={onUnpin}
        />
      )}
      {details.rows.length > 0 && schema.kind === 'reports' && details.rows.map(row => (
        <dl className="document-report" key={row.rowId}>
          {row.cells.map(cell => (
            <div key={cell.columnId} data-evidence-id={cell.evidenceId ?? undefined}>
              <dt>{cell.label}</dt>
              <dd>
                <PinnableValue
                  value={cell.value}
                  evidenceId={cell.evidenceId}
                  pinnedIds={pinnedIds}
                  canPin={canPin}
                  canRemove={canRemove}
                  label={cell.label}
                  onPin={onPin}
                  onUnpin={onUnpin}
                />
              </dd>
            </div>
          ))}
        </dl>
      ))}
      {details.rows.length > 0 && schema.kind !== 'reports' && (
        <table>
          <colgroup>{schema.tableColumns.map(column => <col key={column.columnId} style={{ width: `${column.widthPercent}%` }} />)}</colgroup>
          <thead>
            <tr>
              {schema.tableColumns.map(column => <th scope="col" key={column.columnId}>{column.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {details.rows.map(row => (
              <tr key={row.rowId}>
                {row.cells.map(cell => (
                  <td key={cell.columnId} data-evidence-id={cell.evidenceId ?? undefined}>
                    <PinnableValue
                      value={cell.value}
                      evidenceId={cell.evidenceId}
                      pinnedIds={pinnedIds}
                      canPin={canPin}
                      canRemove={canRemove}
                      label={cell.label}
                      onPin={onPin}
                      onUnpin={onUnpin}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {part === 0 && priorVerdict && (
        <dl className="document-prior-verdict" data-evidence-id={priorVerdict.evidenceId ?? undefined}>
          <dt>{priorVerdict.label}</dt>
          <dd>
            <PinnableValue
              value={priorVerdict.value}
              evidenceId={priorVerdict.evidenceId}
              pinnedIds={pinnedIds}
              canPin={canPin}
              canRemove={canRemove}
              label={priorVerdict.label}
              onPin={onPin}
              onUnpin={onUnpin}
            />
          </dd>
        </dl>
      )}
      {part === 0 && schema.isVerdictTargetTemplate && (
        <div
          className="document-determination"
          data-stamp-armed={canStampTarget}
          data-stamped={visibleVerdictInk !== null}
        >
          <span className="document-determination-label">Officer Final Determination</span>
          {canStampTarget && (
            <button
              type="button"
              className="document-determination-target"
              aria-label={`Apply ${heldStamp} stamp to Officer Final Determination`}
              onMouseEnter={() => onTargetHover(true)}
              onMouseLeave={() => onTargetHover(false)}
              onFocus={() => onTargetHover(true)}
              onBlur={() => onTargetHover(false)}
              onClick={() => onApplyVerdict(document.recordId)}
            />
          )}
          {visibleVerdictInk && (
            <img
              className={`document-verdict-seal document-verdict-${visibleVerdictInk}`}
              src={resolveVerdictSeal(visibleVerdictInk)}
              alt={visibleVerdictInk === 'approved' ? 'APPROVED' : 'TERMINATED'}
              draggable={false}
            />
          )}
          {stampAnimating && committedVerdict && (
            <img
              className="document-stamp-impact-prop"
              src={resolveDeskObject(committedVerdict === 'approved' ? 'stamp-green' : 'stamp-red')[0]}
              alt=""
              draggable={false}
            />
          )}
        </div>
      )}
    </article>
  );
}

function documentParts(document: DocumentView) {
  const shortFields: DocumentFieldView[] = [];
  const overflowSections: DocumentFieldView[] = [];
  for (const field of document.fields) {
    const val = field.value ?? '';
    if (val.length > 450) {
      const paragraphs = val.split(/\n{2,}/).flatMap(p => splitText(p, 340));
      const [first, ...rest] = paragraphs;
      if (first) shortFields.push({ ...field, value: first, fullWidth: true });
      for (const chunk of rest) {
        overflowSections.push({ ...field, value: chunk, fullWidth: true });
      }
    } else {
      shortFields.push(field);
    }
  }

  const sectionItems = document.sections.flatMap(field =>
    splitText(field.value ?? '', 340).map(value => ({ ...field, value, fullWidth: true })),
  );
  const sections: DocumentFieldView[][] = [];
  if (overflowSections.length > 0 && sectionItems.length === 0) {
    sections.push([]);
  }
  const sourceItems = [...overflowSections, ...sectionItems];
  let secChars = 0;
  for (const item of sourceItems) {
    const len = 30 + (item.value?.length ?? 0);
    const cur = sections[sections.length - 1];
    if (!cur || (overflowSections.length > 0 && sections.length === 1 && cur.length === 0 && sectionItems.length === 0) || cur.length >= 3 || secChars + len > 460) {
      sections.push([item]);
      secChars = len;
    } else {
      cur.push(item);
      secChars += len;
    }
  }

  const rows = document.schema.kind === 'reports' ? document.rows.flatMap(row => {
    const sheets: DocumentTableCellView[][] = [[]];
    let weight = 0;
    for (const cell of row.cells) {
      const segments = splitText(cell.value ?? '', 240);
      for (const value of segments) {
        const cellWeight = 20 + value.length;
        const current = sheets[sheets.length - 1];
        if (current.length > 0 && (current.length >= 5 || weight + cellWeight > 390)) {
          sheets.push([]);
          weight = 0;
        }
        sheets[sheets.length - 1].push({ ...cell, value: cell.value === null ? null : value });
        weight += cellWeight;
      }
    }
    return sheets.map(cells => [{ ...row, cells }]);
  }) : paginate(document.rows, 5);

  return Array.from({ length: Math.max(1, sections.length, rows.length) }, (_, index) => ({
    fields: index === 0 ? shortFields : [],
    sections: sections[index] ?? [],
    rows: rows[index] ?? [],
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

export function DocumentInspection({
  documents,
  questions,
  canAsk,
  balance,
  pins,
  canPinAdd,
  canPinReplace,
  canPinRemove,
  pageIndex,
  onPageChange,
  onPin,
  onUnpin,
  onOpenComparison,
  onAsk,
  onClose,
  heldStamp,
  stampPickup,
  committedVerdict,
  showVerdictStampImpression,
  pendingStampTransition,
  sessionId,
  onTargetHover,
  onApplyVerdict,
  onStampImpactAck,
  onStampLiftComplete,
  onCancelHeldStamp,
  notice,
  onNotice,
  tutorialPrompt,
}: {
  documents: readonly DocumentView[];
  questions: readonly QuestionOptionView[];
  canAsk: boolean;
  balance: InquiryBalanceProjection;
  pins: PinTrayProjection;
  canPinAdd: boolean;
  canPinReplace: boolean;
  canPinRemove: boolean;
  pageIndex: number;
  onPageChange: (nextIndex: number, changesRecord: boolean) => void;
  onPin: (evidenceId: EvidenceId) => void;
  onUnpin: (evidenceId: EvidenceId) => void;
  onOpenComparison: () => void;
  onAsk: (option: QuestionOptionView) => void;
  onClose: () => void;
  heldStamp: Verdict | null;
  stampPickup: StampPickupOrigin | null;
  committedVerdict: Verdict | null;
  showVerdictStampImpression: boolean;
  pendingStampTransition: PendingTransitionCue | null;
  sessionId: SessionId;
  onTargetHover: (hovering: boolean) => void;
  onApplyVerdict: (recordId: DocumentRecordId) => void;
  onStampImpactAck: (sessionId: SessionId, transitionId: PendingTransitionCue['transitionId']) => void;
  onStampLiftComplete: () => void;
  onCancelHeldStamp: () => void;
  notice?: { id: number; text: string } | null;
  onNotice?: (text: string) => void;
  tutorialPrompt?: ReactNode;
}) {
  const ordered = [...documents].sort((a, b) => a.orderIndex - b.orderIndex);
  const pages = ordered.flatMap(document => documentParts(document).map((_, part) => ({ document, part })));
  const page = Math.min(pageIndex, pages.length - 1);
  const current = pages[page];
  const [localStampInk, setLocalStampInk] = useState<Verdict | null>(null);
  const [stampAnimating, setStampAnimating] = useState(false);
  const [cursorClientPos, setCursorClientPos] = useState<{ x: number; y: number } | null>(null);
  const acknowledgedRef = useRef<string | null>(null);
  const stampContextRef = useRef({ pendingStampTransition, sessionId, onStampImpactAck, onStampLiftComplete });
  stampContextRef.current = { pendingStampTransition, sessionId, onStampImpactAck, onStampLiftComplete };

  useEffect(() => {
    if (!heldStamp) {
      setCursorClientPos(null);
      return;
    }
    setCursorClientPos(stampPickup?.pointerClient ?? null);
    const handleMove = (event: PointerEvent) => {
      setCursorClientPos({ x: event.clientX, y: event.clientY });
    };
    window.addEventListener('pointermove', handleMove);
    return () => window.removeEventListener('pointermove', handleMove);
  }, [heldStamp, stampPickup]);

  useEffect(() => {
    const {
      pendingStampTransition: cue,
      sessionId: currentSessionId,
      onStampImpactAck: ack,
      onStampLiftComplete: liftDone,
    } = stampContextRef.current;

    if (!committedVerdict || !cue || cue.kind !== 'stamp_impact_complete') {
      return;
    }
    const ackKey = `${currentSessionId}:${cue.transitionId}`;
    if (acknowledgedRef.current === ackKey) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      acknowledgedRef.current = ackKey;
      setLocalStampInk(committedVerdict);
      playStampImpactSound();
      ack(currentSessionId, cue.transitionId);
      liftDone();
      return;
    }

    let cancelled = false;
    setStampAnimating(true);
    const stopStampSound = playRoomRecording('stamp-impact', 0.86, 0.18);
    const contactTimer = window.setTimeout(() => {
      if (cancelled) return;
      acknowledgedRef.current = ackKey;
      setLocalStampInk(committedVerdict);
      ack(currentSessionId, cue.transitionId);
    }, 180);
    const liftTimer = window.setTimeout(() => {
      if (cancelled) return;
      setStampAnimating(false);
      liftDone();
    }, 620);

    return () => {
      cancelled = true;
      stopStampSound?.();
      window.clearTimeout(contactTimer);
      window.clearTimeout(liftTimer);
    };
  }, [committedVerdict]);

  if (!current) return null;
  const { document, part } = current;
  const count = pages.length;
  const pinnedIds = new Set(pins.activePins.map(p => p.evidenceId));
  const canPin = heldStamp === null && !pendingStampTransition && (canPinAdd || canPinReplace);
  const canRemove = heldStamp === null && !pendingStampTransition && canPinRemove;
  const navigationLocked = heldStamp !== null || pendingStampTransition !== null || committedVerdict !== null;
  const visibleVerdictInk = showVerdictStampImpression ? committedVerdict : localStampInk;

  function stepPage(step: number) {
    if (navigationLocked) {
      if (heldStamp) onNotice?.('Stamp the Officer Final Determination box or press Esc to put the stamp back.');
      else if (committedVerdict !== null && !pendingStampTransition) onNotice?.('Close the form to continue.');
      return;
    }
    const next = Math.max(0, Math.min(count - 1, page + step));
    if (next !== page) onPageChange(next, pages[next].document.recordId !== document.recordId);
  }

  const navRef = useRef({ stepPage, count });
  navRef.current = { stepPage, count };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const { stepPage: doStep, count: total } = navRef.current;
      if (total < 2) return;
      const target = event.target;
      if (target instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        event.preventDefault();
        doStep(-1);
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        event.preventDefault();
        doStep(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <DeskOverlay
      label="Case documents"
      kind="documents"
      onContextMenu={event => {
        if (heldStamp) {
          event.preventDefault();
          onCancelHeldStamp();
        }
      }}
      onClose={() => {
        if (pendingStampTransition) return;
        if (heldStamp) {
          onCancelHeldStamp();
          return;
        }
        onClose();
      }}
    >
      {tutorialPrompt}
      {notice && (
        <div key={notice.id} className="stage-notice stage-notice-modal" role="status" aria-live="polite">
          {notice.text}
        </div>
      )}
      <div
        className="inspection-sheet"
        data-stamp-held={heldStamp ?? undefined}
        onClick={event => {
          if (heldStamp && !(event.target instanceof HTMLElement && event.target.closest('.document-determination-target'))) {
            onNotice?.('Stamp the Officer Final Determination box or press Esc to cancel.');
          }
        }}
      >
        <InspectionArrow label="Previous document" disabled={page <= 0 || navigationLocked} onClick={() => stepPage(-1)} />
        <DocumentPage
          document={document}
          part={part}
          pinnedIds={pinnedIds}
          canPin={canPin}
          canRemove={canRemove}
          onPin={onPin}
          onUnpin={onUnpin}
          heldStamp={heldStamp}
          committedVerdict={committedVerdict}
          visibleVerdictInk={visibleVerdictInk}
          stampAnimating={stampAnimating}
          onTargetHover={onTargetHover}
          onApplyVerdict={onApplyVerdict}
        />
        <InspectionArrow forward label="Next document" disabled={page >= count - 1 || navigationLocked} onClick={() => stepPage(1)} />
        <output className="inspection-count" aria-live="polite">{page + 1} / {count}</output>
      </div>
      <div className="inspection-actions">
        <InspectionClose
          onClose={() => {
            if (pendingStampTransition) return;
            onClose();
          }}
        />
        {committedVerdict !== null && !pendingStampTransition && (
          <p className="verdict-close-hint" aria-live="polite">Close form to continue</p>
        )}
        <InquiryCount balance={balance} />
        <EvidenceShortcut
          pinnedCount={pins.activePins.length}
          disabled={navigationLocked}
          onOpen={onOpenComparison}
        />
        {heldStamp === null && committedVerdict === null && (
          <ContextualQuestions
            key={document.recordId}
            recordId={document.recordId}
            questions={questions}
            canAsk={canAsk}
            onAsk={onAsk}
          />
        )}
      </div>
      {heldStamp && (
        <div
          className="held-stamp-cursor"
          data-verdict={heldStamp}
          data-continuous={Boolean(stampPickup)}
          aria-hidden="true"
          style={
            stampPickup
              ? (() => {
                  const pointer = cursorClientPos ?? stampPickup.pointerClient;
                  const grabOffsetX = stampPickup.pointerClient.x - stampPickup.rect.left;
                  const grabOffsetY = stampPickup.pointerClient.y - stampPickup.rect.top;
                  return {
                    left: `${pointer.x - grabOffsetX}px`,
                    top: `${pointer.y - grabOffsetY}px`,
                    width: `${stampPickup.rect.width}px`,
                    height: `${stampPickup.rect.height}px`,
                  };
                })()
              : cursorClientPos
                ? { left: `${cursorClientPos.x}px`, top: `${cursorClientPos.y}px` }
                : { left: '65vw', top: '65vh' }
          }
        >
          <img
            src={resolveDeskObject(heldStamp === 'approved' ? 'stamp-green' : 'stamp-red')[0]}
            alt=""
            draggable={false}
          />
        </div>
      )}
    </DeskOverlay>
  );
}
