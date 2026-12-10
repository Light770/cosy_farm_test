import { useEffect, useId, useRef, type ReactNode } from 'react';
import { CloseGlyph } from './PixelIcons';

interface BottomSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  headerRight?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

// Détection du support natif de l'attribut closedby pour la fermeture hors cadre
const supportsClosedBy =
  typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;

/** Panneau inférieur modal fondé sur l'élément HTML natif <dialog>. */
export function BottomSheet({
  open,
  title,
  subtitle,
  headerRight,
  onClose,
  children,
}: BottomSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Vérifie si le pointeur tombe à l'extérieur de la boîte du dialogue (repli Safari)
  const isOutside = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = ref.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={ref}
      className="sheet-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        // Réinitialise returnValue afin d'éviter toute fuite d'état entre ouvertures
        if (ref.current) ref.current.returnValue = '';
        onClose();
      }}
      onPointerDown={(e) => {
        if (!supportsClosedBy) {
          pressedOutsideRef.current = isOutside(e);
        }
      }}
      onPointerUp={(e) => {
        if (!supportsClosedBy && pressedOutsideRef.current && isOutside(e)) {
          ref.current?.close();
        }
        pressedOutsideRef.current = false;
      }}
    >
      <div className="sheet-handle" aria-hidden="true" />
      <header className="sheet-header">
        <div className="sheet-title-group">
          <h1 id={titleId} className="sheet-title">
            {title}
          </h1>
          {subtitle ? <p className="sheet-subtitle">{subtitle}</p> : null}
        </div>
        <div className="sheet-header-actions">
          {headerRight}
          <button
            type="button"
            className="sheet-close-btn"
            aria-label={`Close ${title}`}
            onClick={() => ref.current?.close()}
          >
            <CloseGlyph />
          </button>
        </div>
      </header>
      <div className="sheet-body">{children}</div>
    </dialog>
  );
}
