import { useState } from 'react';
import { ArrowRight, BookOpen, Compass, Search } from 'lucide-react';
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchInput.trim());
  };

  const totalCopies = books.reduce((sum, b) => sum + (b.totalCopies || 0), 0);
  const availableCopies = books.reduce((sum, b) => sum + (b.availableCopies || 0), 0);
  const popularBooks = [...books].sort((a, b) => (b.borrowCount || 0) - (a.borrowCount || 0)).slice(0, 4);
  const latestBooks = books.slice(0, 4);
  const hasDemo = books.some((b) => b.isDemo);

  return (
    <div className="space-y-20 sm:space-y-24 pb-24">
      {/* Hero Split Section */}
      <section className="bg-white dark:bg-[#0D1626] border-b border-[#E4EAF2] dark:border-[#1F2D45]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#B85A08] dark:text-[#FDBA74] mb-3.5">
                {settings.schoolName} · {settings.tagline}
              </p>
              <h1 className="text-[clamp(2.25rem,4vw,3.4rem)] font-bold tracking-[-0.03em] text-[#122D52] dark:text-white leading-[1.1]">
                Selamat Datang di SPENTA LIBRARY DIGITAL
              </h1>
              <p className="mt-5 text-[15.5px] text-[#52657C] dark:text-slate-300 leading-relaxed max-w-xl">
                Jelajahi dunia ilmu pengetahuan melalui koleksi buku dan literasi digital Perpustakaan SMP Negeri 3 Kota Cirebon.
              </p>

              <form onSubmit={handleSubmit} className="mt-8 flex flex-col sm:flex-row gap-2.5 max-w-xl">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-[#8A98AC] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Cari judul buku, penulis, atau ISBN..."
                    className="w-full h-11 rounded-lg border border-[#D7E0EC] dark:border-[#24344F] bg-[#F7F9FC] dark:bg-[#111A2C] pl-10 pr-4 text-sm text-[#1E2D40] dark:text-white placeholder:text-[#8A98AC] focus:bg-white dark:focus:bg-[#111A2C] focus:outline-none focus:ring-2 focus:ring-[#235D9C]/25 focus:border-[#235D9C] transition-all"
                  />
                </div>
                <Button type="submit" size="lg">
                  Cari Buku
                </Button>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button variant="solidAccent" onClick={() => onNavigate('catalog')}>
                  Jelajahi Buku
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" onClick={() => onNavigate('ebooks')}>
                  Mulai Membaca
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[360px] rounded-2xl overflow-hidden border border-[#E4EAF2] dark:border-[#1F2D45] bg-[#EDF2F7] dark:bg-[#162238] shadow-[0_16px_40px_-20px_rgba(18,45,82,0.28)]">
                <img
                  src={MEDIA_ASSETS.heroLibrary}
                  alt="Ruang baca Perpustakaan SMP Negeri 3 Kota Cirebon"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B1C33]/88 via-[#0B1C33]/35 to-transparent p-6 sm:p-7">
                  <p className="text-sm font-semibold text-white">Ruang Baca & Literasi Terpadu</p>
                  <p className="text-xs text-white/80 mt-0.5">{settings.openHours}</p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column summary bar */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 rounded-2xl border border-[#E4EAF2] dark:border-[#1F2D45] bg-[#F7F9FC] dark:bg-[#111A2C] divide-y lg:divide-y-0 lg:divide-x divide-[#E4EAF2] dark:divide-[#1F2D45] overflow-hidden">
            {[
              { label: 'Judul Koleksi', value: books.length, color: 'text-[#122D52] dark:text-white' },
              { label: 'Total Eksemplar', value: totalCopies, color: 'text-[#122D52] dark:text-white' },
              { label: 'Eksemplar Tersedia', value: availableCopies, color: 'text-[#12805C] dark:text-[#4ade80]' },
              { label: 'E-Book Terpublikasi', value: ebooks.length, color: 'text-[#B85A08] dark:text-[#FDBA74]' },
            ].map((stat) => (
              <div key={stat.label} className="p-5 sm:p-6">
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">{stat.label}</p>
                <p className={`text-2xl sm:text-3xl font-bold tracking-tight mt-1.5 tabular-nums ${stat.color}`}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="text-2xl font-bold text-[#122D52] dark:text-white">Kategori Koleksi</h2>
            <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
              Telusuri rak buku berdasarkan bidang ilmu dan literasi.
            </p>
          </div>
          <button
            onClick={() => onNavigate('categories')}
            className="text-sm font-medium text-[#235D9C] dark:text-[#FDBA74] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Semua kategori
          </button>
        </div>

        {categories.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {['Sejarah & Budaya Cirebon', 'Sains & Matematika', 'Literasi Digital', 'Sastra & Fiksi Remaja'].map((label) => (
              <SurfaceCard key={label} className="p-6">
                <div className="h-9 w-9 rounded-lg bg-[#FFF4E5] dark:bg-[#F28C28]/15 text-[#B85A08] dark:text-[#FDBA74] flex items-center justify-center mb-4">
                  <Compass className="h-4 w-4" />
                </div>
                <p className="text-sm font-semibold text-[#122D52] dark:text-white">{label}</p>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">Menunggu entri database</p>
              </SurfaceCard>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {categories.slice(0, 4).map((cat) => (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.name)}
                className="group text-left rounded-2xl border border-[#E4EAF2] dark:border-[#1F2D45] bg-white dark:bg-[#111A2C] p-6 shadow-[0_1px_2px_rgba(18,45,82,0.04)] hover:border-[#F28C28]/60 hover:shadow-[0_10px_28px_-14px_rgba(18,45,82,0.14)] transition-all duration-150 cursor-pointer"
              >
                <p className="text-xs font-mono font-medium text-[#B85A08] dark:text-[#FDBA74] tabular-nums">
                  DDC {cat.code}
                </p>
                <p className="text-base font-semibold text-[#122D52] dark:text-white group-hover:text-[#235D9C] dark:group-hover:text-[#FDBA74] mt-2.5 transition-colors">
                  {cat.name}
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                  {cat.description || 'Lihat daftar buku pada kategori ini.'}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Latest & Popular Books */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="text-2xl font-bold text-[#122D52] dark:text-white">Buku Terbaru & Pilihan</h2>
            <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
              Tersinkron langsung dari database Cloud Firestore
              {hasDemo ? ' · Sebagian data berlabel DEMO' : ''}.
            </p>
          </div>
          <button
            onClick={() => onNavigate('catalog')}
            className="text-sm font-medium text-[#235D9C] dark:text-[#FDBA74] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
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
                className="group text-left flex flex-col cursor-pointer"
              >
                <div className="aspect-[3/4] w-full rounded-2xl overflow-hidden border border-[#E4EAF2] dark:border-[#1F2D45] bg-white dark:bg-[#111A2C] shadow-[0_1px_2px_rgba(18,45,82,0.04)] group-hover:shadow-[0_14px_32px_-16px_rgba(18,45,82,0.22)] transition-shadow duration-200">
                  <BookCoverVisual
                    src={book.coverUrl}
                    title={book.title}
                    author={book.author}
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <p className="mt-3.5 text-xs text-[#64748B] dark:text-slate-400">
                  {book.categoryName} · {book.publishYear}
                  {book.isDemo ? ' · DEMO' : ''}
                </p>
                <h3 className="mt-1 text-[15px] font-semibold text-[#122D52] dark:text-white group-hover:text-[#235D9C] dark:group-hover:text-[#FDBA74] leading-snug line-clamp-2 transition-colors">
                  {book.title}
                </h3>
                <p className="mt-0.5 text-xs text-[#52657C] dark:text-slate-400 truncate">{book.author}</p>
                <p className={`mt-2 text-xs font-semibold tabular-nums ${book.availableCopies > 0 ? 'text-[#12805C] dark:text-[#4ade80]' : 'text-[#C92A37]'}`}>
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
            <h2 className="text-xl font-bold text-[#122D52] dark:text-white mb-4">Buku Paling Sering Dipinjam</h2>
            <SurfaceCard className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45] overflow-hidden">
              {popularBooks.map((book, idx) => (
                <button
                  key={book.id}
                  onClick={() => onSelectBook(book)}
                  className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-[#F7F9FC] dark:hover:bg-[#162238]/70 transition-colors cursor-pointer"
                >
                  <span className="font-mono text-xs font-semibold text-[#B85A08] dark:text-[#FDBA74] bg-[#FFF4E5] dark:bg-[#F28C28]/15 h-7 w-7 rounded-lg flex items-center justify-center shrink-0 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#122D52] dark:text-white truncate">{book.title}</p>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 truncate mt-0.5">
                      {book.author} · {book.categoryName}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[#64748B] dark:text-slate-400 shrink-0 tabular-nums">
                    {book.borrowCount || 0} pinjam
                  </span>
                </button>
              ))}
            </SurfaceCard>
          </div>

          <div className="lg:col-span-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-[#122D52] dark:text-white">E-Book Terbuka</h2>
              <button
                onClick={() => onNavigate('ebooks')}
                className="text-xs font-medium text-[#235D9C] dark:text-[#FDBA74] hover:underline cursor-pointer"
              >
                Lihat semua
              </button>
            </div>
            <SurfaceCard className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45] overflow-hidden">
              {ebooks.length === 0 ? (
                <p className="p-6 text-sm text-[#64748B] dark:text-slate-400">Belum ada e-book publik tersedia.</p>
              ) : (
                ebooks.slice(0, 4).map((eb) => (
                  <button
                    key={eb.id}
                    onClick={() => onOpenEbook(eb)}
                    className="w-full px-5 py-4 text-left hover:bg-[#F7F9FC] dark:hover:bg-[#162238]/70 transition-colors cursor-pointer"
                  >
                    <p className="text-xs text-[#B85A08] dark:text-[#FDBA74] font-medium">
                      {eb.accessLevel === 'public' ? 'Akses Publik' : 'Khusus Anggota'} · {eb.categoryName}
                    </p>
                    <p className="text-sm font-semibold text-[#122D52] dark:text-white mt-0.5 line-clamp-1">{eb.title}</p>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">{eb.author}</p>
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
