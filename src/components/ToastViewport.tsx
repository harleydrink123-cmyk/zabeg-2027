import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/format';

export function ToastViewport() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div className="toasts" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div key={toast.id} className={cn('toast', `toast--${toast.type}`)}>
          <span className="toast__icon" aria-hidden="true">
            {toast.type === 'success' ? (
              <CheckCircle2 size={18} />
            ) : toast.type === 'error' ? (
              <XCircle size={18} />
            ) : (
              <Info size={18} />
            )}
          </span>
          <span className="toast__text">{toast.message}</span>
          <button
            type="button"
            className="toast__close"
            onClick={() => dismissToast(toast.id)}
            aria-label="Закрыть уведомление"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
