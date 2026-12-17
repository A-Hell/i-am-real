import { useId, useState } from 'react';
import type { JournalEntry, TestimonyEntry } from '../contracts';
import { resolveDeskOverlay } from '../scene/assets';
import { DeskOverlay } from './DeskOverlay';
import { InspectionClose, NotebookChevron } from './InspectionControls';
import { paginate, splitText } from '../scene/pagination';

const pages = { testimony: 'Screening testimony', journal: 'Personal journal' } as const;
type Page = keyof typeof pages;

export function Notebook({ testimony, journal, onClose }: {
  testimony: readonly TestimonyEntry[];
  journal: readonly JournalEntry[];
  onClose: () => void;
}) {
  const [page, setPage] = useState<Page>('testimony');
  const [leaf, setLeaf] = useState(0);
  const id = useId();
  const notes = paginate(
    testimony.flatMap(entry =>
      splitText(entry.summaryText, 320).map((text, index) => ({
        id: `${entry.testimonyId}-${index}`,
        evidenceId: entry.evidenceId,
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

  function show(tab: Page) {
    setPage(tab);
    setLeaf(0);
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
            {(Object.keys(pages) as Page[]).map(tab => (
              <button key={tab} type="button" role="tab" id={`${id}-${tab}`} data-page={tab}
                aria-selected={page === tab} aria-controls={`${id}-panel`} tabIndex={page === tab ? 0 : -1}
                onClick={() => show(tab)}>{pages[tab]}</button>
            ))}
          </div>
        </header>
        <InspectionClose onClose={onClose} />
        <nav className="notebook-pagination" aria-label="Notebook pages">
          <NotebookChevron label="Previous notebook page" disabled={current === 0} onClick={() => setLeaf(current - 1)} />
          <output aria-live="polite">{current + 1} / {count}</output>
          <NotebookChevron forward label="Next notebook page" disabled={current === count - 1} onClick={() => setLeaf(current + 1)} />
        </nav>
        <section className="notebook-copy" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${page}`}
          tabIndex={0} key={page}>
          {page === 'testimony' ? (
            notes[current]
              ? <ul>{notes[current].map(entry => <li key={entry.id} data-evidence-id={entry.evidenceId ?? undefined}>{entry.text}</li>)}</ul>
              : <p>No screening testimony recorded.</p>
          ) : (
            journalPages[current]
              ? <article key={journalPages[current].id}><h2>{journalPages[current].heading}</h2><p>{journalPages[current].text}</p></article>
              : <p>No journal entries.</p>
          )}
        </section>
      </div>
    </DeskOverlay>
  );
}
