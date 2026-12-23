import { useRef, useState } from 'react';
import { ArrowRight, BookMarked, BookOpen, ChevronLeft, ChevronRight, Compass, Search } from 'lucide-react';
import { MEDIA_ASSETS } from '../../constants/library';
import type { BookRecord, CategoryRecord, EbookRecord, LibrarySettings, PublicRoute } from '../../types/library';
import { Button } from '../../components/common/Button';
import { BookCoverVisual, EmptyState } from '../../components/common/Feedback';
import { SurfaceCard } from '../../components/common/Surface';

interface HomePageProps {
  settings: LibrarySettings;
  books: BookRecord[];
  categories: CategoryRecord[];
  ebooks: EbookRecord[];
  loading: boolean;
  onSearch: (query: string) => void;
  onSelectCategory: (categoryName: string) => void;
  onSelectBook: (book: BookRecord) => void;
  onOpenEbook: (ebook: EbookRecord) => void;
  onNavigate: (route: PublicRoute) => void;
}

export function HomePage({
  settings,
  books,
  categories,
  ebooks,
  loading,
  onSearch,
  onSelectCategory,
  onSelectBook,
  onOpenEbook,
  onNavigate,
}: HomePageProps) {
  const [searchInput, setSearchInput] = useState('');
  const categoryRailRef = useRef<HTMLDivElement | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchInput.trim());
  };

  const scrollCategories = (delta: number) => {
    categoryRailRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const totalCopies = books.reduce((sum, b) => sum + (b.totalCopies || 0), 0);
  const availableCopies = books.reduce((sum, b) => sum + (b.availableCopies || 0), 0);
  const popularBooks = [...books].sort((a, b) => (b.borrowCount || 0) - (a.borrowCount || 0)).slice(0, 4);
  const latestBooks = books.slice(0, 4);
  const hasDemo = books.some((b) => b.isDemo);

  return (
    <div className="space-y-18 sm:space-y-24 pb-24">
      {/* Modern Futuristic-Editorial Hero */}
      <section className="relative overflow-hidden hero-atmosphere border-b border-[#DCE5F2]/80 dark:border-[#1B2C47]">
        <div className="pointer-events-none absolute inset-0 hero-grid-lines opacity-70" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#2563EB] dark:text-[#93C5FD] mb-3.5">
                {settings.schoolName} · {settings.tagline}
              </p>
              <h1 className="font-display text-[clamp(2.35rem,4.3vw,3.65rem)] font-extrabold tracking-[-0.035em] text-[#0E2342] dark:text-white leading-[1.06]">
                Gerbang Literasi{' '}
                <span className="bg-gradient-to-r from-[#2563EB] via-[#1D4ED8] to-[#F28C28] bg-clip-text text-transparent dark:from-[#60A5FA] dark:via-[#93C5FD] dark:to-[#FDBA74]">
                  SPENTA Digital
                </span>
              </h1>
              <p className="mt-5 text-[15.5px] text-[#52657C] dark:text-slate-300 leading-relaxed max-w-xl">
                Jelajahi dunia ilmu pengetahuan melalui koleksi buku cetak terkurasi dan e-book interaktif Perpustakaan SMP Negeri 3 Kota Cirebon.
              </p>

              {/* Sleek frosted search command bar */}
              <form
                onSubmit={handleSubmit}
                className="mt-8 flex flex-col sm:flex-row gap-2 max-w-xl p-1.5 rounded-2xl border border-[#DCE5F2] dark:border-[#223554] bg-white/90 dark:bg-[#0D172A]/85 backdrop-blur-md shadow-[0_12px_32px_-16px_rgba(14,35,66,0.2)]"
              >
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-[#7B8EA8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Cari judul buku, penulis, atau ISBN..."
                    className="w-full h-11 rounded-xl bg-transparent pl-10 pr-4 text-sm text-[#142338] dark:text-white placeholder:text-[#7B8EA8] focus:outline-none"
                  />
                </div>
                <Button type="submit" size="lg" className="rounded-xl">
                  Cari Buku
                </Button>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button variant="solidAccent" onClick={() => onNavigate('catalog')}>
                  Jelajahi Koleksi
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" onClick={() => onNavigate('ebooks')}>
                  <BookMarked className="h-4 w-4" />
                  Baca E-Book
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[360px] rounded-3xl overflow-hidden border border-[#DCE5F2] dark:border-[#1B2C47] bg-[#E8EEF7] dark:bg-[#0D172A] shadow-[0_28px_60px_-24px_rgba(14,35,66,0.34)] dark:shadow-[0_28px_60px_-24px_rgba(0,0,0,0.75)]">
                <img
                  src={MEDIA_ASSETS.heroLibrary}
                  alt="Ruang baca Perpustakaan SMP Negeri 3 Kota Cirebon"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#060E1C]/92 via-[#060E1C]/48 to-transparent p-6 sm:p-7">
                  <p className="font-display text-base font-semibold text-white">Ruang Baca & Literasi Terpadu</p>
                  <p className="text-xs text-white/80 mt-0.5">{settings.openHours}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Glassmorphic 4-column summary bar */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 rounded-2xl border border-[#DCE5F2]/90 dark:border-[#1B2C47] bg-white/85 dark:bg-[#0D172A]/80 backdrop-blur-md divide-y lg:divide-y-0 lg:divide-x divide-[#E4ECF6] dark:divide-[#1B2C47] shadow-[0_8px_30px_-18px_rgba(14,35,66,0.16)] overflow-hidden">
            {[
              { label: 'Judul Koleksi', value: books.length, color: 'text-[#0E2342] dark:text-white' },
              { label: 'Total Eksemplar', value: totalCopies, color: 'text-[#2563EB] dark:text-[#60A5FA]' },
              { label: 'Eksemplar Tersedia', value: availableCopies, color: 'text-[#0F766E] dark:text-[#5EEAD4]' },
              { label: 'E-Book Terpublikasi', value: ebooks.length, color: 'text-[#B85A08] dark:text-[#FDBA74]' },
            ].map((stat) => (
              <div key={stat.label} className="p-5 sm:p-6">
                <p className="text-xs font-medium text-[#5B6E87] dark:text-slate-400">{stat.label}</p>
                <p className={`font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1.5 tabular-nums ${stat.color}`}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Scrollable Horizontal Categories Rail */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#0E2342] dark:text-white">
              Kategori Koleksi
            </h2>
            <p className="text-sm text-[#5B6E87] dark:text-slate-400 mt-1">
              Geser atau gunakan tombol panah untuk menjelajahi seluruh bidang ilmu.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {categories.length > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 mr-1">
                <button
                  type="button"
                  onClick={() => scrollCategories(-320)}
                  aria-label="Geser kategori ke kiri"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-[#DCE5F2] dark:border-[#223554] bg-white dark:bg-[#0D172A] text-[#0E2342] dark:text-slate-200 hover:border-[#2563EB]/50 hover:bg-[#F0F5FC] dark:hover:bg-[#14233F] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCategories(320)}
                  aria-label="Geser kategori ke kanan"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-[#DCE5F2] dark:border-[#223554] bg-white dark:bg-[#0D172A] text-[#0E2342] dark:text-slate-200 hover:border-[#2563EB]/50 hover:bg-[#F0F5FC] dark:hover:bg-[#14233F] transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
            <button
              onClick={() => onNavigate('categories')}
              className="text-sm font-semibold text-[#2563EB] dark:text-[#FDBA74] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Semua kategori
            </button>
          </div>
        </div>

        {categories.length === 0 ? (
          <div className="flex gap-4 overflow-x-auto rail-scroll pb-3">
            {['Sejarah & Budaya Cirebon', 'Sains & Matematika', 'Literasi Digital', 'Sastra & Fiksi Remaja'].map((label) => (
              <SurfaceCard key={label} className="w-[260px] shrink-0 snap-start p-6">
                <div className="h-9 w-9 rounded-xl bg-[#FFF4E5] dark:bg-[#F28C28]/15 text-[#B85A08] dark:text-[#FDBA74] flex items-center justify-center mb-4">
                  <Compass className="h-4 w-4" />
                </div>
                <p className="font-display text-base font-semibold text-[#0E2342] dark:text-white">{label}</p>
                <p className="text-xs text-[#5B6E87] dark:text-slate-400 mt-1">Menunggu entri database</p>
              </SurfaceCard>
            ))}
          </div>
        ) : (
          <div
            ref={categoryRailRef}
            className="flex gap-4 overflow-x-auto rail-scroll pb-3 -mx-1 px-1"
          >
            {categories.map((cat) => {
              const count = books.filter((b) => b.categoryName === cat.name).length;
              return (
                <button
                  key={cat.id}
                  onClick={() => onSelectCategory(cat.name)}
                  className="group w-[264px] sm:w-[280px] shrink-0 snap-start text-left rounded-2xl border border-[#DCE5F2] dark:border-[#1B2C47] bg-white/95 dark:bg-[#0D172A]/90 p-6 shadow-[0_2px_10px_-4px_rgba(14,35,66,0.06)] hover:border-[#2563EB]/55 dark:hover:border-[#F28C28]/55 hover:shadow-[0_18px_36px_-18px_rgba(37,99,235,0.22)] card-lift cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-[#2563EB] dark:text-[#93C5FD] tabular-nums">
                      DDC {cat.code}
                    </span>
                    <span className="font-mono text-[#5B6E87] dark:text-slate-400 tabular-nums">
                      {count} judul
                    </span>
                  </div>
                  <p className="font-display text-[17px] font-semibold text-[#0E2342] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-[#FDBA74] mt-3 transition-colors">
                    {cat.name}
                  </p>
                  <p className="text-xs text-[#5B6E87] dark:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                    {cat.description || 'Lihat daftar buku pada kategori ini.'}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Latest & Popular Books */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#0E2342] dark:text-white">
              Buku Terbaru & Pilihan
            </h2>
            <p className="text-sm text-[#5B6E87] dark:text-slate-400 mt-1">
              Tersinkron langsung dari koleksi perpustakaan
              {hasDemo ? ' · Sebagian data berlabel DEMO' : ''}.
            </p>
          </div>
          <button
            onClick={() => onNavigate('catalog')}
            className="text-sm font-semibold text-[#2563EB] dark:text-[#FDBA74] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Buka katalog lengkap
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[3/4] rounded-2xl skeleton-shimmer" />
                <div className="h-3.5 w-2/3 rounded skeleton-shimmer" />
                <div className="h-4 w-full rounded skeleton-shimmer" />
              </div>
            ))}
          </div>
        ) : latestBooks.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title="Katalog Perpustakaan Belum Diisi"
            description="Masuk sebagai Super Admin atau Admin Perpustakaan untuk menambahkan buku asli atau memuat data awal berlabel DEMO melalui dashboard."
            action={<Button onClick={() => onNavigate('login')}>Masuk ke Panel Pengelola</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {latestBooks.map((book) => (
              <button
                key={book.id}
                onClick={() => onSelectBook(book)}
                className="group text-left flex flex-col cursor-pointer card-lift"
              >
                <div className="aspect-[3/4] w-full rounded-2xl overflow-hidden border border-[#DCE5F2] dark:border-[#1B2C47] bg-white dark:bg-[#0D172A] shadow-[0_8px_26px_-14px_rgba(14,35,66,0.16)] group-hover:border-[#2563EB]/50 dark:group-hover:border-[#F28C28]/50 group-hover:shadow-[0_22px_42px_-20px_rgba(14,35,66,0.28)] transition-all duration-200">
                  <BookCoverVisual
                    src={book.coverUrl}
                    title={book.title}
                    author={book.author}
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <p className="mt-3.5 text-xs text-[#5B6E87] dark:text-slate-400">
                  {book.categoryName} · {book.publishYear}
                  {book.isDemo ? ' · DEMO' : ''}
                </p>
                <h3 className="mt-1 font-display text-[16px] font-semibold text-[#0E2342] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-[#FDBA74] leading-snug line-clamp-2 transition-colors">
                  {book.title}
                </h3>
                <p className="mt-0.5 text-xs text-[#52657C] dark:text-slate-400 truncate">{book.author}</p>
                <p className={`mt-2 text-xs font-semibold tabular-nums ${book.availableCopies > 0 ? 'text-[#0F766E] dark:text-[#5EEAD4]' : 'text-[#C92A37]'}`}>
                  {book.availableCopies > 0 ? `Tersedia (${book.availableCopies} eks.)` : 'Sedang dipinjam'}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Popular Recommendations + E-Book Highlights */}
      {(popularBooks.length > 0 || ebooks.length > 0) && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0E2342] dark:text-white mb-4">
              Buku Paling Sering Dipinjam
            </h2>
            <SurfaceCard className="divide-y divide-[#EAF0F8] dark:divide-[#1B2C47] overflow-hidden">
              {popularBooks.map((book, idx) => (
                <button
                  key={book.id}
                  onClick={() => onSelectBook(book)}
                  className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-[#F4F7FC] dark:hover:bg-[#13223C]/70 transition-colors cursor-pointer group"
                >
                  <span className="font-mono text-xs font-semibold text-[#2563EB] dark:text-[#93C5FD] bg-[#EFF6FF] dark:bg-[#2563EB]/15 h-8 w-8 rounded-xl flex items-center justify-center shrink-0 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-[15px] font-semibold text-[#0E2342] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-[#FDBA74] truncate transition-colors">
                      {book.title}
                    </p>
                    <p className="text-xs text-[#5B6E87] dark:text-slate-400 truncate mt-0.5">
                      {book.author} · {book.categoryName}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[#5B6E87] dark:text-slate-400 shrink-0 tabular-nums">
                    {book.borrowCount || 0} pinjam
                  </span>
                </button>
              ))}
            </SurfaceCard>
          </div>

          <div className="lg:col-span-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0E2342] dark:text-white">
                E-Book Terbuka
              </h2>
              <button
                onClick={() => onNavigate('ebooks')}
                className="text-xs font-semibold text-[#2563EB] dark:text-[#FDBA74] hover:underline cursor-pointer"
              >
                Lihat semua
              </button>
            </div>
            <SurfaceCard className="divide-y divide-[#EAF0F8] dark:divide-[#1B2C47] overflow-hidden">
              {ebooks.length === 0 ? (
                <p className="p-6 text-sm text-[#5B6E87] dark:text-slate-400">Belum ada e-book publik tersedia.</p>
              ) : (
                ebooks.slice(0, 4).map((eb) => (
                  <button
                    key={eb.id}
                    onClick={() => onOpenEbook(eb)}
                    className="w-full px-5 py-4 text-left hover:bg-[#F4F7FC] dark:hover:bg-[#13223C]/70 transition-colors cursor-pointer group"
                  >
                    <p className="text-xs text-[#B85A08] dark:text-[#FDBA74] font-medium">
                      {eb.accessLevel === 'public' ? 'Akses Publik' : 'Khusus Anggota'} · {eb.categoryName}
                    </p>
                    <p className="font-display text-[15px] font-semibold text-[#0E2342] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-[#FDBA74] mt-0.5 line-clamp-1 transition-colors">
                      {eb.title}
                    </p>
                    <p className="text-xs text-[#5B6E87] dark:text-slate-400 mt-0.5">{eb.author}</p>
                  </button>
                ))
              )}
            </SurfaceCard>
          </div>
        </section>
      )}
    </div>
  );
}
