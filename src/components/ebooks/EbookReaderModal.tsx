import { useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Maximize2,
  Minimize2,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { EbookRecord } from '../../types/library';
import { isSafeUrl } from '../../utils/format';
import { Dialog } from '../common/Dialog';
import { Button } from '../common/Button';
import { Input } from '../common/FormControls';

interface EbookReaderModalProps {
  ebook: EbookRecord | null;
  onClose: () => void;
}

export function EbookReaderModal({ ebook, onClose }: EbookReaderModalProps) {
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [fullscreen, setFullscreen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [bookmarks, setBookmarks] = useState<number[]>([]);

  const chapters = useMemo(() => {
    if (!ebook) return [];
    return [
      {
        title: 'Sampul & Pengantar',
        body: `${ebook.title} oleh ${ebook.author}.\n\n${ebook.description || 'Koleksi digital Perpustakaan SMP Negeri 3 Kota Cirebon.'}\n\nGunakan navigasi halaman di bagian atas atau daftar isi di samping untuk membaca secara nyaman.`,
      },
      {
        title: 'Bab 1 — Pemahaman Dasar',
        body: `Bagian ini membahas konsep fundamental dalam topik ${ebook.categoryName}. Pembaca diajak mengamati contoh nyata di lingkungan sekolah dan kehidupan sehari-hari di Kota Cirebon.\n\nTips belajar: Catat istilah penting dan diskusikan poin utama bersama guru atau teman sekelas.`,
      },
      {
        title: 'Bab 2 — Eksplorasi & Praktik',
        body: `Setelah memahami dasar teori, langkah selanjutnya adalah melakukan latihan mandiri dan literasi kritis. Pastikan setiap informasi yang ditemukan diperiksa ulang melalui sumber akademik yang kredibel.\n\nPertanyaan reflektif:\n1. Apa gagasan pokok yang paling menarik bagi Anda?\n2. Bagaimana menerapkannya di kegiatan belajar sekolah?`,
      },
      {
        title: 'Daftar Pustaka & Penutup',
        body: `Diterbitkan dalam koleksi digital SPENTA LIBRARY DIGITAL (SMP Negeri 3 Kota Cirebon).\n\nTahun terbit: ${ebook.publishYear || '-'}\nPerkiraan halaman: ${ebook.pages || '-'} halaman\nTingkat akses: ${ebook.accessLevel === 'public' ? 'Publik' : ebook.accessLevel === 'member' ? 'Khusus Anggota' : 'Terbatas'}.`,
      },
    ];
  }, [ebook]);

  if (!ebook) return null;

  const totalPages = chapters.length;
  const activeChapter = chapters[Math.min(page - 1, totalPages - 1)];
  const isBookmarked = bookmarks.includes(page);

  const toggleBookmark = () => {
    setBookmarks((prev) => (prev.includes(page) ? prev.filter((p) => p !== page) : [...prev, page]));
  };

  const highlightMatch = searchText.trim().length > 1 && activeChapter.body.toLowerCase().includes(searchText.trim().toLowerCase());
  const safeFileUrl = ebook.fileUrl && isSafeUrl(ebook.fileUrl) ? ebook.fileUrl : '';
  const isPdfUrl = Boolean(safeFileUrl && /\.pdf(\?|$)/i.test(safeFileUrl));

  return (
    <Dialog
      open={Boolean(ebook)}
      onClose={() => {
        setFullscreen(false);
        setPage(1);
        onClose();
      }}
      title={ebook.title}
      description={`${ebook.author} · ${ebook.categoryName}`}
      maxWidth={fullscreen ? '4xl' : '4xl'}
    >
      <div className="space-y-4">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4EAF2] dark:border-[#1F2D45]">
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-2.5 text-xs font-mono font-medium tabular-nums text-[#475569] dark:text-[#CBD5E1]">
              {page} / {totalPages}
            </span>
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="relative w-48 sm:w-56">
            <Search className="h-3.5 w-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Cari teks..."
              className="pl-8 h-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.max(80, z - 10))} aria-label="Perkecil">
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="text-xs font-mono tabular-nums w-11 text-center text-[#475569] dark:text-[#CBD5E1]">{zoom}%</span>
            <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.min(140, z + 10))} aria-label="Perbesar">
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={toggleBookmark} aria-label="Bookmark halaman">
              <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-[#F28C28] text-[#F28C28]' : ''}`} />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setFullscreen((f) => !f)} aria-label="Layar penuh">
              {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* TOC */}
          <div className={`${fullscreen ? 'hidden' : 'md:col-span-4'} space-y-1 border-b md:border-b-0 md:border-r border-[#E4EAF2] dark:border-[#1F2D45] pb-4 md:pb-0 md:pr-4`}>
            <p className="text-xs font-semibold text-[#122D52] dark:text-white mb-2.5 px-3">Daftar Isi</p>
            {chapters.map((ch, idx) => (
              <button
                key={ch.title}
                onClick={() => setPage(idx + 1)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center justify-between cursor-pointer ${
                  page === idx + 1
                    ? 'bg-[#FFF4E5] text-[#9A4A06] border border-[#F8D8B0] dark:bg-[#F28C28]/15 dark:text-[#FDBA74] dark:border-[#F28C28]/30 font-semibold'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F7F9FC] dark:hover:bg-[#111A2C]'
                }`}
              >
                <span className="truncate">{ch.title}</span>
                {bookmarks.includes(idx + 1) && <Bookmark className="h-3 w-3 text-[#F28C28] fill-[#F28C28] shrink-0" />}
              </button>
            ))}

            {safeFileUrl && (
              <a
                href={safeFileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#235D9C] dark:text-[#7CB3EB] hover:underline px-3"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Buka PDF Eksternal
              </a>
            )}
          </div>

          {/* Reading Canvas */}
          <div className={fullscreen ? 'md:col-span-12' : 'md:col-span-8'}>
            <div
              className={`rounded-xl border border-[#E4EAF2] dark:border-[#1F2D45] bg-[#FDFBF7] dark:bg-[#0D1626] p-6 sm:p-10 min-h-[340px] ${
                fullscreen ? 'max-h-[70vh]' : 'max-h-[55vh]'
              } overflow-y-auto`}
              style={{ fontSize: `${zoom}%` }}
            >
              {isPdfUrl ? (
                <iframe
                  src={safeFileUrl}
                  title={ebook.title}
                  className="w-full h-[380px] rounded-lg border-0"
                />
              ) : (
                <div className="max-w-prose">
                  <p className="text-xs font-medium text-[#B85A08] dark:text-[#FDBA74] mb-2">
                    Halaman {page} · {ebook.categoryName}
                    {highlightMatch ? ' · Kata kunci ditemukan' : ''}
                  </p>
                  <h3 className="text-xl font-bold tracking-tight text-[#122D52] dark:text-white mb-4">{activeChapter.title}</h3>
                  <div className="text-sm text-[#1E2D40] dark:text-[#E6ECF5] leading-relaxed whitespace-pre-line">
                    {activeChapter.body}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
