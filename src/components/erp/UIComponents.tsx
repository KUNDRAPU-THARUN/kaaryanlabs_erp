import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronRight, LucideIcon, X } from 'lucide-react';
import { useDismissable } from '@/utils/useDismissable';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export function StatusBadge({
  children,
  tone = 'neutral',
  dot = false,
  className = '',
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}) {
  const styles: Record<BadgeTone, string> = {
    success: 'bg-status-success-bg text-status-success-text border-status-success-border',
    warning: 'bg-status-warning-bg text-status-warning-text border-status-warning-border',
    danger: 'bg-status-danger-bg text-status-danger-text border-status-danger-border',
    info: 'bg-status-info-bg text-status-info-text border-status-info-border',
    neutral: 'bg-subtle text-ink-secondary border-edge',
  };
  const dotColors: Record<BadgeTone, string> = {
    success: 'bg-status-success-base',
    warning: 'bg-status-warning-base',
    danger: 'bg-status-danger-base',
    info: 'bg-status-info-base',
    neutral: 'bg-ink-muted',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-tight whitespace-nowrap ${styles[tone]} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dotColors[tone]}`} />}
      {children}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  subtitle,
  icon: Icon,
  tone = 'info',
  onClick,
}: {
  label: string;
  value: string | number;
  subtitle: string;
  icon: LucideIcon;
  tone?: 'info' | 'warning' | 'success' | 'danger';
  onClick?: () => void;
}) {
  const iconBox: Record<'info' | 'warning' | 'success' | 'danger', string> = {
    info: 'bg-status-info-bg text-status-info-text',
    warning: 'bg-status-warning-bg text-status-warning-text',
    success: 'bg-status-success-bg text-status-success-text',
    danger: 'bg-status-danger-bg text-status-danger-text',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full rounded-xl border border-edge bg-card p-4 text-left shadow-card transition-all hover:border-accent-border hover:shadow-elevated"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-ink-secondary">{label}</span>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconBox[tone]}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-2.5 text-2xl font-bold tracking-tight text-ink-primary tabular-nums sm:text-[26px]">
        {value}
      </div>
      <div className="mt-1.5 text-[11px] leading-snug text-ink-secondary group-hover:text-ink-primary">
        {subtitle}
      </div>
    </button>
  );
}

export function HeroBanner({
  title,
  subtitle,
  liveLabel,
  liveTitle,
  ctaLabel,
  onCtaClick,
}: {
  title: string;
  subtitle: string;
  liveLabel: string;
  liveTitle: React.ReactNode;
  ctaLabel: string;
  onCtaClick: () => void;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border border-edge bg-card px-5 py-4 shadow-card sm:flex-row sm:items-center">
      <div>
        <h1 className="text-lg font-semibold tracking-tight text-ink-primary sm:text-xl">{title}</h1>
        <p className="mt-0.5 text-xs text-ink-secondary">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent-border bg-accent-tint px-3.5 py-2.5 sm:justify-end">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-accent-primary">
            <span className="h-2 w-2 animate-pulse rounded-full bg-accent-primary" />
            {liveLabel}
          </div>
          <div className="mt-0.5 text-xs font-semibold text-ink-primary">{liveTitle}</div>
        </div>
        <button type="button" onClick={onCtaClick} className="btn-erp-primary">
          {ctaLabel}
        </button>
      </div>
    </div>
  );
}

export function AlertStripBanner({
  badgeText,
  title,
  ctaLabel,
  onCtaClick,
  tone = 'info',
}: {
  badgeText: string;
  title: string;
  ctaLabel: string;
  onCtaClick: () => void;
  tone?: 'info' | 'warning' | 'danger';
}) {
  const toneBorder =
    tone === 'danger'
      ? 'border-status-danger-border bg-status-danger-bg'
      : tone === 'warning'
      ? 'border-status-warning-border bg-status-warning-bg'
      : 'border-edge bg-card';

  return (
    <div className={`flex flex-col justify-between gap-3 rounded-xl border px-5 py-3.5 shadow-card sm:flex-row sm:items-center ${toneBorder}`}>
      <div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-accent-primary">{badgeText}</span>
        </div>
        <div className="mt-0.5 text-sm font-semibold text-ink-primary">{title}</div>
      </div>
      <button type="button" onClick={onCtaClick} className="btn-erp-primary shrink-0">
        {ctaLabel}
      </button>
    </div>
  );
}

export interface SubTabOption {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: string | number;
}

export function SubTabStrip({
  tabs,
  activeTab,
  onChange,
  ariaLabel = 'Workspace switcher',
}: {
  tabs: SubTabOption[];
  activeTab: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hasRightOverflow, setHasRightOverflow] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const updateOverflow = () => {
      setHasRightOverflow(el.scrollWidth - el.clientWidth - el.scrollLeft > 6);
    };
    updateOverflow();

    el.addEventListener('scroll', updateOverflow, { passive: true });
    window.addEventListener('resize', updateOverflow);
    return () => {
      el.removeEventListener('scroll', updateOverflow);
      window.removeEventListener('resize', updateOverflow);
    };
  }, [tabs]);

  return (
    <div className="relative min-w-0 max-w-full">
      <div
        ref={scrollRef}
        role="tablist"
        aria-label={ariaLabel}
        className="no-scrollbar flex w-full max-w-full items-center gap-1.5 overflow-x-auto scroll-smooth rounded-xl border border-edge bg-card p-1.5 pr-8 shadow-subtle sm:w-auto sm:flex-wrap sm:overflow-visible sm:pr-1.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                active
                  ? 'bg-accent-primary text-white shadow-subtle'
                  : 'text-ink-secondary hover:bg-subtle hover:text-ink-primary'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-semibold tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-subtle text-ink-secondary'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {hasRightOverflow && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 right-1 top-1 flex items-center rounded-r-xl bg-gradient-to-l from-card via-card/90 to-transparent pl-4 pr-1 sm:hidden"
        >
          <ChevronRight className="h-3.5 w-3.5 text-ink-muted" />
        </div>
      )}
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  rightSlot,
  children,
  className = '',
}: {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-xl border border-edge bg-card p-5 shadow-card ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold text-ink-primary">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-ink-secondary">{subtitle}</p>}
        </div>
        {rightSlot}
      </div>
      {children}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  const titleId = useId();
  useDismissable(open, onClose);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl border border-edge bg-card p-5 shadow-elevated`}
      >
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-edge pb-3">
          <div>
            <h3 id={titleId} className="text-base font-semibold text-ink-primary">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-ink-secondary">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-ink-secondary hover:bg-subtle hover:text-ink-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
