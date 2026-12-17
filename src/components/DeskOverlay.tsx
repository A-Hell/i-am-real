import { useLayoutEffect, useRef, type ReactNode } from 'react';

export function DeskOverlay({ label, kind, onClose, children }: {
  label: string;
  kind: 'documents' | 'notebook';
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog ref={ref} className={`desk-overlay desk-overlay-${kind}`} aria-label={label}
      onCancel={event => { event.preventDefault(); onClose(); }}>
      {children}
    </dialog>
  );
}
