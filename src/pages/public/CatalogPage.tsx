import { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import type { BookRecord, CategoryRecord } from '../../types/library';
import { BookCoverVisual, EmptyState } from '../../components/common/Feedback';
import { Button } from '../../components/common/Button';
import { Input, Select } from '../../components/common/FormControls';
import { SurfaceCard } from '../../components/common/Surface';
import { cn } from '../../utils/cn';

interface CatalogPageProps {
  books: BookRecord[];
  categories: CategoryRecord[];
  initialQuery: string;
  initialCategory: string;
  onSelectBook: (book: BookRecord) => void;
}

const PAGE_SIZE = 8;

export function CatalogPage({
  books,
  categories,
  initialQuery,
  initialCategory,
  onSelectBook,
}: CatalogPageProps) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [availability, setAvailability] = useState<'all' | 'available' | 'borrowed'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'title' | 'popular'>('newest');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books
      .filter((b) => {
        if (q) {
          const hay = `${b.title} ${b.author} ${b.isbn || ''} ${b.bookCode}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (category && b.categoryName !== category) return false;
        if (availability === 'available' && b.availableCopies <= 0) return false;
        if (availability === 'borrowed' && b.availableCopies > 0) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'popular') return (b.borrowCount || 0) - (a.borrowCount || 0);
        return (b.publishYear || 0) - (a.publishYear || 0);
      });
  }, [books, query, category, availability, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-7">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0E2342] dark:text-white tracking-tight">
          Katalog Buku
        </h1>
        <p className="text-sm text-[#5B6E87] dark:text-slate-400 mt-1.5">
          Cari berdasarkan judul, penulis, kode buku, atau ISBN. Menampilkan{' '}
          <span className="font-mono font-semibold text-[#2563EB] dark:text-[#FDBA74] tabular-nums">{filtered.length}</span> judul.
        </p>
      </div>

      {/* Filters */}
      <SurfaceCard className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="h-4 w-4 text-[#7B8EA8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Cari judul, penulis, ISBN..."
              className="pl-10"
            />
          </div>
          <div className="md:col-span-3">
            <Select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-2">
            <Select
              value={availability}
              onChange={(e) => {
                setAvailability(e.target.value as 'all' | 'available' | 'borrowed');
                setPage(1);
              }}
            >
              <option value="all">Semua Status</option>
              <option value="available">Tersedia</option>
              <option value="borrowed">Dipinjam</option>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as 'newest' | 'title' | 'popular')}>
              <option value="newest">Terbaru</option>
              <option value="popular">Terpopuler</option>
              <option value="title">Judul A–Z</option>
            </Select>
          </div>
        </div>

        {/* Scrollable Quick Category Menu Rail */}
        {categories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto rail-scroll pb-1 pt-1 border-t border-[#EAF0F8] dark:border-[#1B2C47]">
            <button
              onClick={() => {
                setCategory('');
                setPage(1);
              }}
              className={cn(
                'px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap shrink-0 snap-start transition-colors cursor-pointer',
                category === ''
                  ? 'bg-[#0E2342] text-white dark:bg-[#F28C28] dark:text-[#071120] font-semibold'
                  : 'bg-[#F0F5FC] dark:bg-[#111E35] text-[#42546A] dark:text-slate-300 hover:bg-[#E4ECF7] dark:hover:bg-[#182B4A] font-medium'
              )}
            >
              Semua Kategori
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setCategory(c.name);
                  setPage(1);
                }}
                className={cn(
                  'px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap shrink-0 snap-start transition-colors cursor-pointer',
                  category === c.name
                    ? 'bg-[#0E2342] text-white dark:bg-[#F28C28] dark:text-[#071120] font-semibold'
                    : 'bg-[#F0F5FC] dark:bg-[#111E35] text-[#42546A] dark:text-slate-300 hover:bg-[#E4ECF7] dark:hover:bg-[#182B4A] font-medium'
                )}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}
      </SurfaceCard>

      {/* Results */}
      {paginated.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="Buku Tidak Ditemukan"
          description="Coba ubah kata kunci pencarian atau reset filter kategori."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQuery('');
                setCategory('');
                setAvailability('all');
                setPage(1);
              }}
            >
              Reset Filter
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {paginated.map((book) => (
            <button
              key={book.id}
              onClick={() => onSelectBook(book)}
              className="group text-left rounded-2xl border border-[#DCE5F2] dark:border-[#1B2C47] bg-white/95 dark:bg-[#0D172A]/90 p-3.5 shadow-[0_2px_10px_-4px_rgba(14,35,66,0.06)] hover:border-[#2563EB]/55 dark:hover:border-[#F28C28]/55 hover:shadow-[0_20px_38px_-18px_rgba(14,35,66,0.22)] card-lift flex flex-col cursor-pointer"
            >
              <div className="aspect-[3/4] w-full rounded-xl overflow-hidden bg-[#EEF3FA] dark:bg-[#13223C]">
                <BookCoverVisual
                  src={book.coverUrl}
                  title={book.title}
                  author={book.author}
                  className="transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <p className="mt-3.5 text-xs text-[#5B6E87] dark:text-slate-400 truncate">
                {book.categoryName} · {book.publishYear}
                {book.isDemo ? ' · DEMO' : ''}
              </p>
              <h3 className="mt-1 font-display text-[15px] font-semibold text-[#0E2342] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-[#FDBA74] line-clamp-2 leading-snug transition-colors">
                {book.title}
              </h3>
              <p className="mt-0.5 text-xs text-[#52657C] dark:text-slate-400 truncate">{book.author}</p>
              <div className="mt-auto pt-3.5 flex items-center justify-between text-xs border-t border-[#EAF0F8] dark:border-[#1B2C47]">
                <span className={`font-semibold tabular-nums ${book.availableCopies > 0 ? 'text-[#0F766E] dark:text-[#5EEAD4]' : 'text-[#C92A37]'}`}>
                  {book.availableCopies > 0 ? `Tersedia (${book.availableCopies})` : 'Habis'}
                </span>
                <span className="font-semibold text-[#B85A08] dark:text-[#FDBA74]">Detail</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Sebelumnya
          </Button>
          <span className="px-2 text-xs font-mono tabular-nums text-[#5B6E87] dark:text-slate-300">
            Halaman {page} / {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Berikutnya
          </Button>
        </div>
      )}
    </div>
  );
}
