import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useERP } from '@/context/ERPContext';

export function ToastStack() {
  const { toasts, dismissToast } = useERP();
  if (toasts.length === 0) return null;

  const styles = {
    success: 'border-status-success-border bg-card text-ink-primary',
    info: 'border-status-info-border bg-card text-ink-primary',
    warning: 'border-status-warning-border bg-card text-ink-primary',
    danger: 'border-status-danger-border bg-card text-ink-primary',
  };

  const icons = {
    success: <CheckCircle2 className="h-4 w-4 text-status-success-text" />,
    info: <Info className="h-4 w-4 text-status-info-text" />,
    warning: <AlertTriangle className="h-4 w-4 text-status-warning-text" />,
    danger: <XCircle className="h-4 w-4 text-status-danger-text" />,
  };

  return (
    <div className="fixed bottom-20 left-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 xl:bottom-6 xl:left-6">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-2.5 rounded-xl border p-3 shadow-elevated transition-all ${styles[t.tone]}`}
        >
          <span className="mt-0.5 shrink-0">{icons[t.tone]}</span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-ink-primary">{t.title}</div>
            {t.description && <div className="mt-0.5 text-[11px] text-ink-secondary">{t.description}</div>}
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => dismissToast(t.id)}
            className="rounded p-0.5 text-ink-muted hover:text-ink-primary"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
