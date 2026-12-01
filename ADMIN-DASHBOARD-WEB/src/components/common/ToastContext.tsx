import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
  showSuccess: (message: string, title?: string) => void;
  showError: (message: string, title?: string) => void;
  showWarning: (message: string, title?: string) => void;
  showInfo: (message: string, title?: string) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ type, title, message, duration = 4000 }: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, message, duration }]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const showSuccess = useCallback(
    (message: string, title?: string) => showToast({ type: 'success', message, title }),
    [showToast]
  );

  const showError = useCallback(
    (message: string, title?: string) => showToast({ type: 'error', message, title }),
    [showToast]
  );

  const showWarning = useCallback(
    (message: string, title?: string) => showToast({ type: 'warning', message, title }),
    [showToast]
  );

  const showInfo = useCallback(
    (message: string, title?: string) => showToast({ type: 'info', message, title }),
    [showToast]
  );

  const value = useMemo(
    () => ({ showToast, showSuccess, showError, showWarning, showInfo, removeToast }),
    [showToast, showSuccess, showError, showWarning, showInfo, removeToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Toast viewport container */}
      <div
        aria-live="polite"
        className="fixed top-4 right-4 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-2"
      >
        {toasts.map((t) => {
          const config = {
            success: {
              icon: CheckCircle2,
              border: 'border-[#C69A45]/50',
              bg: 'bg-[#FAF7EF] dark:bg-[#2B1815]',
              text: 'text-[#652D27] dark:text-[#FAF7EF]',
              iconColor: 'text-emerald-600 dark:text-emerald-400',
              accent: 'bg-emerald-500',
            },
            error: {
              icon: AlertCircle,
              border: 'border-red-300 dark:border-red-800',
              bg: 'bg-red-50 dark:bg-red-950/80',
              text: 'text-red-900 dark:text-red-100',
              iconColor: 'text-red-600 dark:text-red-400',
              accent: 'bg-red-500',
            },
            warning: {
              icon: AlertTriangle,
              border: 'border-amber-300 dark:border-amber-700',
              bg: 'bg-amber-50 dark:bg-amber-950/80',
              text: 'text-amber-950 dark:text-amber-100',
              iconColor: 'text-amber-600 dark:text-amber-400',
              accent: 'bg-amber-500',
            },
            info: {
              icon: Info,
              border: 'border-[#C69A45]/40',
              bg: 'bg-[#FAF7EF] dark:bg-[#361E1A]',
              text: 'text-[#49332C] dark:text-[#FAF7EF]',
              iconColor: 'text-[#C69A45]',
              accent: 'bg-[#C69A45]',
            },
          }[t.type];

          const IconComponent = config.icon;

          return (
            <div
              key={t.id}
              role="alert"
              className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-lg transition-all duration-300 animate-in fade-in slide-in-from-top-2 ${config.bg} ${config.border}`}
            >
              <div className={`mt-0.5 shrink-0 ${config.iconColor}`}>
                <IconComponent className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                {t.title && <div className={`text-xs font-bold uppercase tracking-wider ${config.text}`}>{t.title}</div>}
                <div className={`text-xs font-medium leading-relaxed ${config.text}`}>{t.message}</div>
              </div>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className="shrink-0 p-1 text-[#49332C]/50 hover:text-[#652D27] dark:hover:text-[#FAF7EF] rounded-md transition-colors"
                aria-label="Close notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
