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
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points={points} />
    </svg>
  );
}

export function InspectionClose({ onClose }: { onClose: () => void }) {
  return (
    <button className="inspection-close" type="button" autoFocus aria-label="Close inspection" onClick={onClose}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
