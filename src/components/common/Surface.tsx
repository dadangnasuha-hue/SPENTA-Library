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
        'rounded-2xl border border-[#E4EAF2] dark:border-[#1F2D45] bg-white dark:bg-[#111A2C] shadow-[0_1px_2px_rgba(18,45,82,0.04)]',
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
      <div className="overflow-x-auto">{children}</div>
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
        <h2 className="text-xl sm:text-2xl font-bold text-[#122D52] dark:text-white tracking-tight">
          {title}
        </h2>
        {description && (
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">{actions}</div>}
    </div>
  );
}

export const tableHeadClass =
  'bg-[#F7F9FC] dark:bg-[#0D1626] text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B] dark:text-slate-400 border-b border-[#E4EAF2] dark:border-[#1F2D45]';

export const tableRowClass =
  'hover:bg-[#F7F9FC]/90 dark:hover:bg-[#162238]/60 transition-colors duration-150';
