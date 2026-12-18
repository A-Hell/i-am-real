import { useId } from 'react';
import type { EvidenceId, JournalEntry, PinTrayProjection, TestimonyEntry } from '../contracts';
import { resolveDeskOverlay } from '../scene/assets';
import { paginate, splitText } from '../scene/pagination';
import { DeskOverlay } from './DeskOverlay';
import { EvidenceShortcut, InspectionClose, NotebookChevron } from './InspectionControls';

const pages = { testimony: 'Screening testimony', journal: 'Personal journal' } as const;
export type NotebookTab = keyof typeof pages;

export function Notebook({
  testimony,
  journal,
  pins,
  canPinAdd,
  canPinReplace,
  canPinRemove,
  page,
  leaf,
  onPageChange,
  onLeafChange,
  onPin,
  onUnpin,
  onOpenComparison,
  onClose,
}: {
  testimony: readonly TestimonyEntry[];
  journal: readonly JournalEntry[];
  pins: PinTrayProjection;
  canPinAdd: boolean;
  canPinReplace: boolean;
  canPinRemove: boolean;
  page: NotebookTab;
  leaf: number;
  onPageChange: (tab: NotebookTab) => void;
  onLeafChange: (leaf: number) => void;
  onPin: (evidenceId: EvidenceId) => void;
  onUnpin: (evidenceId: EvidenceId) => void;
  onOpenComparison: () => void;
  onClose: () => void;
}) {
  const id = useId();
  const pinnedIds = new Set(pins.activePins.map(p => p.evidenceId));
  const canPin = canPinAdd || canPinReplace;

  const notes = paginate(
    testimony.flatMap(entry =>
      splitText(entry.summaryText, 320).map((text, index) => ({
        id: `${entry.testimonyId}-${index}`,
        evidenceId: entry.isPinnable ? entry.evidenceId : null,
        text,
      })),
    ),
    4,
  );
  const journalPages = journal.flatMap(entry =>
    splitText(entry.body, 520).map((text, index) => ({
      id: `${entry.entryId}-${index}`,
      heading: entry.heading,
      text,
    })),
  );
  const count = Math.max(1, page === 'testimony' ? notes.length : journalPages.length);
  const current = Math.min(leaf, count - 1);

  function show(tab: NotebookTab) {
    onPageChange(tab);
    onLeafChange(0);
  }

  return (
    <DeskOverlay label="Officer notebook" kind="notebook" onClose={onClose}>
      <div className="notebook-page">
        <img className="notebook-texture" src={resolveDeskOverlay('notebook-open')} alt="" draggable={false} />
        <header className="notebook-toolbar">
          <div role="tablist" aria-label="Notebook sections" onKeyDown={event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const next = event.key === 'Home' ? 'testimony' : event.key === 'End' ? 'journal'
              : page === 'testimony' ? 'journal' : 'testimony';
            show(next);
            event.currentTarget.querySelector<HTMLButtonElement>(`[data-page="${next}"]`)?.focus();
          }}>
            {(Object.keys(pages) as NotebookTab[]).map(tab => (
              <button key={tab} type="button" role="tab" id={`${id}-${tab}`} data-page={tab}
                aria-selected={page === tab} aria-controls={`${id}-panel`} tabIndex={page === tab ? 0 : -1}
                onClick={() => show(tab)}>{pages[tab]}</button>
            ))}
          </div>
        </header>
        <nav className="notebook-pagination" aria-label="Notebook pages">
          <NotebookChevron label="Previous notebook page" disabled={current === 0} onClick={() => onLeafChange(current - 1)} />
          <output aria-live="polite">{current + 1} / {count}</output>
          <NotebookChevron forward label="Next notebook page" disabled={current === count - 1} onClick={() => onLeafChange(current + 1)} />
        </nav>
        <section className="notebook-copy" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${page}`}
          tabIndex={0} key={page}>
          {page === 'testimony' ? (
            notes[current]
              ? (
                <ul>
                  {notes[current].map(entry => {
                    const evId = entry.evidenceId;
                    const isPinned = evId !== null && pinnedIds.has(evId);
                    const canInteract =
                      evId !== null && ((isPinned && canPinRemove) || (!isPinned && canPin));
                    return (
                      <li key={entry.id} data-evidence-id={evId ?? undefined}>
                        {canInteract && evId ? (
                          <button
                            type="button"
                            className="evidence-pin-button"
                            aria-pressed={isPinned}
                            aria-label={`${isPinned ? 'Unpin' : 'Pin'} testimony: ${entry.text}`}
                            onClick={() => (isPinned ? onUnpin(evId) : onPin(evId))}
                          >
                            <span className="evidence-highlight" data-pinned={isPinned}>
                              {entry.text}
                            </span>
                          </button>
                        ) : (
                          <span className="evidence-highlight" data-pinned={isPinned}>
                            {entry.text}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )
              : <p>No screening testimony recorded.</p>
          ) : (
            journalPages[current]
              ? <article key={journalPages[current].id}><h2>{journalPages[current].heading}</h2><p>{journalPages[current].text}</p></article>
              : <p>No journal entries.</p>
          )}
        </section>
      </div>
      <div className="notebook-actions">
        <InspectionClose onClose={onClose} />
        <EvidenceShortcut pinnedCount={pins.activePins.length} onOpen={onOpenComparison} />
      </div>
    </DeskOverlay>
  );
}
