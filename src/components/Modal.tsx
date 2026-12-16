import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../lib/format';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  ariaLabel?: string;
  children: ReactNode;
  className?: string;
  wide?: boolean;
  hideClose?: boolean;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  ariaLabel,
  children,
  className,
  wide = false,
  hideClose = false,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    previousFocus.current = document.activeElement as HTMLElement | null;
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('has-modal');

    const handleCancel = (event: Event) => {
      event.preventDefault();
      onCloseRef.current();
    };
    dialog.addEventListener('cancel', handleCancel);

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      document.body.classList.remove('has-modal');
      if (dialog.open) dialog.close();
      previousFocus.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      className={cn('modal', wide && 'modal--wide', className)}
      aria-labelledby={title ? titleId : undefined}
      aria-label={!title ? ariaLabel : undefined}
      onMouseDown={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="modal__panel">
        {(title || subtitle || !hideClose) && (
          <div className="modal__head">
            <div className="modal__title-wrap">
              {title && (
                <h2 className="modal__title" id={titleId}>
                  {title}
                </h2>
              )}
              {subtitle && <p className="modal__subtitle">{subtitle}</p>}
            </div>
            {!hideClose && (
              <button
                type="button"
                className="modal__close"
                onClick={onClose}
                aria-label="Закрыть"
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </dialog>,
    document.body,
  );
}
