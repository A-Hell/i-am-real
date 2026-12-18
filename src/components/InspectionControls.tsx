function ChevronSvg({ direction }: { direction: 'up' | 'down' | 'left' | 'right' }) {
  const points =
    direction === 'up'
      ? '6 15 12 9 18 15'
      : direction === 'down'
        ? '6 9 12 15 18 9'
        : direction === 'left'
          ? '15 6 9 12 15 18'
          : '9 6 15 12 9 18';
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points={points} />
    </svg>
  );
}

export function InspectionClose({ onClose, label = 'Close inspection' }: { onClose: () => void; label?: string }) {
  return (
    <button className="inspection-close" type="button" autoFocus aria-label={label} onClick={onClose}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="6" y1="6" x2="18" y2="18" />
        <line x1="18" y1="6" x2="6" y2="18" />
      </svg>
    </button>
  );
}

export function InspectionArrow({ forward, label, disabled, onClick }: {
  forward?: boolean;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={`inspection-arrow ${forward ? 'inspection-next' : 'inspection-prev'}`}
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <ChevronSvg direction={forward ? 'down' : 'up'} />
    </button>
  );
}

export function NotebookChevron({ forward, label, disabled, onClick }: {
  forward?: boolean;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={`notebook-nav-button ${forward ? 'notebook-next' : 'notebook-prev'}`}
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <ChevronSvg direction={forward ? 'right' : 'left'} />
    </button>
  );
}

export function EvidenceShortcut({
  pinnedCount,
  onOpen,
  disabled = false,
}: {
  pinnedCount: number;
  onOpen: () => void;
  disabled?: boolean;
}) {
  const visible = pinnedCount > 0;
  return (
    <div className="evidence-shortcut-slot" data-visible={visible}>
      {visible && (
        <button
          type="button"
          className="evidence-shortcut"
          aria-label={`Open evidence comparison (${pinnedCount}/2 pinned)`}
          disabled={disabled}
          onClick={onOpen}
        >
          <svg className="evidence-shortcut-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="6" y="4" width="12" height="14" rx="1" fill="#baa27a" stroke="#53422c" strokeWidth="1.2" transform="rotate(6 12 11)" />
            <rect x="5" y="6" width="12" height="14" rx="1" fill="#e2cea4" stroke="#53422c" strokeWidth="1.2" transform="rotate(-4 11 13)" />
          </svg>
          <span>{pinnedCount}/2 pinned</span>
        </button>
      )}
    </div>
  );
}
