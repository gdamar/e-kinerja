import { useState, useEffect } from 'react';

export interface Toast {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'destructive';
}

type ToastInput = Omit<Toast, 'id'>;

let memoryToasts: Toast[] = [];
const listeners: Array<(toasts: Toast[]) => void> = [];

function notify() {
  listeners.forEach((listener) => listener([...memoryToasts]));
}

export function toast({ title, description, variant = 'default' }: ToastInput) {
  const id = Math.random().toString(36).slice(2);
  const newToast: Toast = { id, title, description, variant };

  memoryToasts = [...memoryToasts, newToast];
  notify();

  // Auto dismiss after 3 seconds
  setTimeout(() => {
    memoryToasts = memoryToasts.filter((t) => t.id !== id);
    notify();
  }, 3500);

  return { id };
}

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>(memoryToasts);

  useEffect(() => {
    listeners.push(setToasts);
    return () => {
      const idx = listeners.indexOf(setToasts);
      if (idx > -1) {
        listeners.splice(idx, 1);
      }
    };
  }, []);

  return { toast, toasts };
}

// Global Toaster component
export function Toaster({ toasts: propToasts }: { toasts?: Toast[] } = {}) {
  const { toasts: hookToasts } = useToast();
  const toasts = propToasts ?? hookToasts;

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 sm:top-auto sm:bottom-4 sm:left-auto sm:right-4 sm:translate-x-0 z-[9999] flex flex-col items-center sm:items-end gap-1.5 sm:gap-2 pointer-events-none w-[calc(100%-2rem)] max-w-xs sm:max-w-sm sm:w-full">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto w-full sm:min-w-[280px] rounded-lg shadow-lg sm:shadow-xl px-3 py-2 sm:p-4 border transition-all animate-in slide-in-from-top-2 sm:slide-in-from-right duration-200 ${
            t.variant === 'destructive'
              ? 'bg-[#EF4444] text-white border-red-600'
              : 'bg-white text-stone-900 border-stone-200'
          }`}
        >
          <p className="font-semibold text-xs sm:text-sm leading-tight">{t.title}</p>
          {t.description && (
            <p className={`text-[11px] sm:text-xs mt-0.5 sm:mt-1 leading-snug sm:leading-relaxed ${t.variant === 'destructive' ? 'text-white/90' : 'text-stone-600'}`}>
              {t.description}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
