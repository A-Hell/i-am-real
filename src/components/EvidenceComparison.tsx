import { useState, type ReactNode } from 'react';
import type { EvidenceId, PinnedEvidenceView, PinTrayProjection, UnorderedPairKey } from '../contracts';
import { splitText } from '../scene/pagination';
import { DeskOverlay } from './DeskOverlay';
import { InspectionClose, NotebookChevron } from './InspectionControls';

function EvidenceSlipCard({
  pin,
  canRemove,
  onRemove,
}: {
  pin: PinnedEvidenceView;
  canRemove: boolean;
  onRemove: (evidenceId: EvidenceId) => void;
}) {
  const pages = splitText(pin.displayValue, 320);
  const [page, setPage] = useState(0);
  const current = Math.min(page, pages.length - 1);

  return (
    <article className="comparison-card" aria-label={pin.displayLabel}>
      <header className="comparison-card-header">
        <span className="comparison-card-source">{pin.displayLabel}</span>
        <button
          type="button"
          className="comparison-card-remove"
          aria-label={`Remove ${pin.displayLabel}`}
          disabled={!canRemove}
          onClick={() => onRemove(pin.evidenceId)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="6" y1="6" x2="18" y2="18" />
            <line x1="18" y1="6" x2="6" y2="18" />
          </svg>
        </button>
      </header>
      <div className="comparison-card-body">
        <p>
          <span className="evidence-highlight" data-pinned="true">
            {pages[current]}
          </span>
        </p>
      </div>
      {pages.length > 1 && (
        <nav className="comparison-card-pagination" aria-label="Evidence extract pages">
          <NotebookChevron
            label="Previous extract page"
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
          />
          <output aria-live="polite">{current + 1} / {pages.length}</output>
          <NotebookChevron
            forward
            label="Next extract page"
            disabled={current === pages.length - 1}
            onClick={() => setPage(current + 1)}
          />
        </nav>
      )}
    </article>
  );
}

export function EvidenceComparison({
  pins,
  canRemove,
  onRemove,
  onEnquire,
  onClose,
  tutorialPrompt,
}: {
  pins: PinTrayProjection;
  canRemove: boolean;
  onRemove: (evidenceId: EvidenceId) => void;
  onEnquire: (pairKey: UnorderedPairKey) => void;
  onClose: () => void;
  tutorialPrompt?: ReactNode;
}) {
  const first = pins.activePins[0] ?? null;
  const second = pins.activePins[1] ?? null;

  return (
    <DeskOverlay label="Evidence comparison" kind="comparison" onClose={onClose}>
      {tutorialPrompt}
      <div className="comparison-shell">
        <InspectionClose onClose={onClose} label="Close evidence comparison" />
        <div className="comparison-grid">
          {first ? (
            <EvidenceSlipCard
              key={first.evidenceId}
              pin={first}
              canRemove={canRemove}
              onRemove={onRemove}
            />
          ) : (
            <div className="comparison-card comparison-card-empty">
              <p>Pick a clue from a document or your notes.</p>
            </div>
          )}
          {second ? (
            <EvidenceSlipCard
              key={second.evidenceId}
              pin={second}
              canRemove={canRemove}
              onRemove={onRemove}
            />
          ) : (
            <div className="comparison-card comparison-card-empty">
              <p>Pick one more clue to compare.</p>
            </div>
          )}
        </div>
        <div className="comparison-actions">
          <button
            type="button"
            className="comparison-enquire"
            disabled={!pins.canEnquire || !pins.expectedPairKey}
            onClick={() => {
              if (pins.expectedPairKey) {
                onEnquire(pins.expectedPairKey);
              }
            }}
          >
            Enquire
          </button>
        </div>
      </div>
    </DeskOverlay>
  );
}
