import { useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react';

export function DeskOverlay({ label, kind, onClose, onContextMenu, children }: {
  label: string;
  kind: 'documents' | 'notebook' | 'comparison' | 'handbook';
  onClose: () => void;
  onContextMenu?: (event: MouseEvent<HTMLDialogElement>) => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`desk-overlay desk-overlay-${kind}`}
      aria-label={label}
      onContextMenu={onContextMenu}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
    >
      {children}
    </dialog>
  );
}
