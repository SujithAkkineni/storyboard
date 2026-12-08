import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToastStore } from '../store/toastStore';

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const dismissToast = useToastStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0 no-print"
    >
      {toasts.map((toast) => {
        const borderClass =
          toast.variant === 'error'
            ? 'border-red-500/50'
            : toast.variant === 'warning'
              ? 'border-[#d4a259]/60'
              : toast.variant === 'success'
                ? 'border-emerald-500/40'
                : 'border-[#2d313d]';

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2.5 bg-[#15171d] border ${borderClass} rounded-md px-3.5 py-2.5 shadow-xl`}
          >
            {toast.variant === 'error' || toast.variant === 'warning' ? (
              <AlertCircle
                className={`w-4 h-4 mt-0.5 shrink-0 ${
                  toast.variant === 'error' ? 'text-red-400' : 'text-[#d4a259]'
                }`}
              />
            ) : toast.variant === 'success' ? (
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />
            ) : (
              <Info className="w-4 h-4 mt-0.5 shrink-0 text-[#9ca3af]" />
            )}

            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-[#ededf0]">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-[#9ca3af] mt-0.5 leading-snug">{toast.description}</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#6b7280] hover:text-[#ededf0] p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

