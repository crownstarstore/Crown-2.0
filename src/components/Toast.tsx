import { CheckCircle2, X } from 'lucide-react';

interface ToastProps {
  message: string | null;
  onDismiss: () => void;
}

export function Toast({ message, onDismiss }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-gutter-lg left-gutter-lg z-40 max-w-sm rounded-full bg-light-inverse-surface text-light-inverse-on-surface px-gutter-md py-gutter-sm flex items-center gap-gutter-sm border border-light-outline/30 animate-modal-in"
    >
      <CheckCircle2 className="w-4 h-4 text-light-inverse-primary shrink-0" aria-hidden="true" />
      <span className="font-label text-label-sm">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Cerrar notificación"
        className="ml-1 inline-flex items-center justify-center rounded-full p-0.5 text-light-inverse-on-surface/80 hover:text-light-inverse-on-surface cursor-pointer"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
