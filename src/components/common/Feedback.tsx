import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { cn } from '../../utils/cn';

interface BookCoverVisualProps {
  src?: string;
  title: string;
  author?: string;
  className?: string;
}

export function BookCoverVisual({ src, title, author, className }: BookCoverVisualProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={`Sampul buku ${title}`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn('w-full h-full object-cover', className)}
      />
    );
  }

  return (
    <div
      className={cn(
        'w-full h-full flex flex-col justify-between p-4 bg-gradient-to-br from-[#122D52] via-[#1b3f70] to-[#235D9C] text-white',
        className
      )}
    >
      <div className="h-8 w-8 rounded-lg bg-[#FFF4E5]/15 flex items-center justify-center">
        <BookOpen className="h-4 w-4 text-[#FDBA74]" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold leading-snug line-clamp-3">{title}</p>
        {author && <p className="text-[11px] text-white/70 mt-1.5 truncate">{author}</p>}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6 rounded-2xl border border-dashed border-[#D7E0EC] dark:border-[#24344F] bg-white dark:bg-[#111A2C]">
      <div className="h-12 w-12 rounded-xl bg-[#FFF4E5] dark:bg-[#F28C28]/15 text-[#B85A08] dark:text-[#FDBA74] border border-[#FDE6C4] dark:border-[#F28C28]/25 flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#122D52] dark:text-white">{title}</h3>
      <p className="text-sm text-[#64748B] dark:text-slate-400 max-w-md mt-1.5 leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2.5" aria-busy="true" aria-label="Memuat data">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-11 w-full rounded-lg skeleton-shimmer"
          style={{ opacity: 1 - i * 0.1 }}
        />
      ))}
    </div>
  );
}
