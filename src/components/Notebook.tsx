import { useEffect, useId, useRef } from 'react';
import type { EvidenceId, JournalEntry, PinTrayProjection, TestimonyEntry } from '../contracts';
import { resolveDeskOverlay } from '../scene/assets';
import { paginate, splitText } from '../scene/pagination';
import { DeskOverlay } from './DeskOverlay';
import { EvidenceShortcut, InspectionClose, NotebookChevron } from './InspectionControls';

const pages = { testimony: 'Screening testimony', journal: 'Personal journal' } as const;
export type NotebookTab = keyof typeof pages;

function estimateJournalLines(heading: string, body: string): number {
  const headingLines = Math.max(1, Math.ceil(heading.length / 34));
  const bodyLines = body
    .split('\n')
    .reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / 35)), 0);
  return headingLines + bodyLines;
}

function packJournalPages(entries: readonly JournalEntry[]) {
  const MAX_LINES_PER_PAGE = 19;
  const expanded = entries.flatMap(entry =>
    splitText(entry.body, 520).map((text, index) => ({
      id: `${entry.entryId}-${index}`,
      heading: index === 0 ? entry.heading : `${entry.heading} (cont.)`,
      text,
      lines: estimateJournalLines(index === 0 ? entry.heading : `${entry.heading} (cont.)`, text),
    })),
  );
  const pages: Array<typeof expanded> = [];
  let currentPage: typeof expanded = [];
  let usedLines = 0;

  for (const item of expanded) {
    const gap = currentPage.length > 0 ? 1 : 0;
    if (currentPage.length > 0 && usedLines + gap + item.lines > MAX_LINES_PER_PAGE) {
      pages.push(currentPage);
      currentPage = [item];
      usedLines = item.lines;
    } else {
      currentPage.push(item);
      usedLines += gap + item.lines;
    }
  }
  if (currentPage.length > 0) {
    pages.push(currentPage);
  }
  return pages;
}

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
  const journalPages = packJournalPages(journal);
  const count = Math.max(1, page === 'testimony' ? notes.length : journalPages.length);
  const current = Math.min(leaf, count - 1);

  const pageNavRef = useRef({ current, count, onLeafChange });
  pageNavRef.current = { current, count, onLeafChange };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const { current: cur, count: total, onLeafChange: setLeaf } = pageNavRef.current;
      const target = event.target;
      if (target instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        if (cur > 0) {
          event.preventDefault();
          setLeaf(cur - 1);
        }
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        if (cur < total - 1) {
          event.preventDefault();
          setLeaf(cur + 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
            if (!['Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const next = event.key === 'Home' ? 'testimony' : 'journal';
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
              ? journalPages[current].map(entry => (
                <article key={entry.id}>
                  <h2>{entry.heading}</h2>
                  <p>{entry.text}</p>
                </article>
              ))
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
