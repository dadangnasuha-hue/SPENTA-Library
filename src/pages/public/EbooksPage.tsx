import { useMemo, useState } from 'react';
import { BookMarked, Lock, Search } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import type { EbookRecord } from '../../types/library';
import { Button } from '../../components/common/Button';
import { BookCoverVisual, EmptyState } from '../../components/common/Feedback';
import { Input } from '../../components/common/FormControls';
import { SurfaceCard } from '../../components/common/Surface';

interface EbooksPageProps {
  ebooks: EbookRecord[];
  onOpenEbook: (ebook: EbookRecord) => void;
  onRequireLogin: () => void;
}

export function EbooksPage({ ebooks, onOpenEbook, onRequireLogin }: EbooksPageProps) {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [filterAccess, setFilterAccess] = useState<'all' | 'public' | 'member'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ebooks.filter((e) => {
      if (q && !`${e.title} ${e.author} ${e.categoryName}`.toLowerCase().includes(q)) return false;
      if (filterAccess !== 'all' && e.accessLevel !== filterAccess) return false;
      return true;
    });
  }, [ebooks, query, filterAccess]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0E2342] dark:text-white tracking-tight">
            Koleksi E-Book Digital
          </h1>
          <p className="text-sm text-[#5B6E87] dark:text-slate-400 mt-1.5">
            Akses buku digital sesuai hak akses publik, anggota, atau staf perpustakaan.
          </p>
        </div>
        {!user && (
          <Button variant="accent" size="sm" onClick={onRequireLogin}>
            <Lock className="h-3.5 w-3.5" />
            Masuk untuk Koleksi Anggota
          </Button>
        )}
      </div>

      <SurfaceCard className="p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[#7B8EA8] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari e-book atau penulis..."
            className="pl-10"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#F0F5FC] dark:bg-[#091224] rounded-xl self-start overflow-x-auto max-w-full no-scrollbar border border-[#DCE5F2] dark:border-[#1B2C47]">
          {([
            { id: 'all', label: 'Semua' },
            { id: 'public', label: 'Publik' },
            { id: 'member', label: 'Anggota' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterAccess(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                filterAccess === tab.id
                  ? 'bg-white dark:bg-[#162847] text-[#0E2342] dark:text-white shadow-sm font-semibold'
                  : 'text-[#5B6E87] dark:text-slate-400 hover:text-[#0E2342] dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </SurfaceCard>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookMarked className="h-5 w-5" />}
          title="Belum Ada E-Book Tersedia"
          description="E-book publik akan tampil di sini setelah ditambahkan oleh Admin Perpustakaan."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((eb) => (
            <SurfaceCard
              key={eb.id}
              className="p-4 flex gap-4 hover:border-[#2563EB]/55 dark:hover:border-[#F28C28]/55 card-lift"
            >
              <div className="w-24 shrink-0 aspect-[3/4] rounded-xl overflow-hidden bg-[#EEF3FA] dark:bg-[#13223C]">
                <BookCoverVisual src={eb.coverUrl} title={eb.title} author={eb.author} />
              </div>
              <div className="min-w-0 flex-1 flex flex-col">
                <p className="text-xs font-medium text-[#B85A08] dark:text-[#FDBA74] truncate">
                  {eb.accessLevel === 'public' ? 'Publik' : eb.accessLevel === 'member' ? 'Anggota' : 'Terbatas'} · {eb.categoryName}
                  {eb.isDemo ? ' · DEMO' : ''}
                </p>
                <h3 className="font-display text-[16px] font-semibold text-[#0E2342] dark:text-white mt-1 line-clamp-2 leading-snug">
                  {eb.title}
                </h3>
                <p className="text-xs text-[#52657C] dark:text-slate-400 mt-0.5 truncate">{eb.author}</p>
                <p className="text-xs text-[#5B6E87] dark:text-slate-400 mt-2 line-clamp-2 flex-1 leading-relaxed">
                  {eb.description}
                </p>
                <div className="mt-3.5 pt-3 border-t border-[#EAF0F8] dark:border-[#1B2C47] flex items-center justify-between">
                  <span className="text-xs font-mono text-[#7B8EA8] tabular-nums">{eb.readCount || 0} dibaca</span>
                  <Button size="sm" onClick={() => onOpenEbook(eb)}>
                    Baca Online
                  </Button>
                </div>
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}
    </div>
  );
}
