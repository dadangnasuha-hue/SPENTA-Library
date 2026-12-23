import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export function SurfaceCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[#DCE5F2]/90 dark:border-[#1B2C47] bg-white/95 dark:bg-[#0D172A]/90 backdrop-blur-sm shadow-[0_2px_10px_-4px_rgba(14,35,66,0.06)] dark:shadow-[0_4px_18px_-8px_rgba(0,0,0,0.45)]',
        className
      )}
    >
      {children}
    </div>
  );
}

export function TableShell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <SurfaceCard className={cn('overflow-hidden', className)}>
      <div className="overflow-x-auto rail-scroll">{children}</div>
    </SurfaceCard>
  );
}

export function SectionHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0E2342] dark:text-white tracking-tight">
          {title}
        </h2>
        {description && (
          <p className="text-sm text-[#5B6E87] dark:text-slate-400 mt-1 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">{actions}</div>}
    </div>
  );
}

export const tableHeadClass =
  'bg-[#F4F7FC]/95 dark:bg-[#091224] text-[11px] font-semibold uppercase tracking-[0.05em] text-[#5B6E87] dark:text-slate-400 border-b border-[#DCE5F2] dark:border-[#1B2C47]';

export const tableRowClass =
  'hover:bg-[#F4F7FC]/80 dark:hover:bg-[#13223C]/65 transition-colors duration-150';
