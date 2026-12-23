import { useEffect, useState } from 'react';
import { Bookmark, Heart, Star } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { createReview, fetchReviews } from '../../services/books/bookService';
import { createReservation } from '../../services/loans/loanService';
import type { BookRecord, ReviewRecord } from '../../types/library';
import { formatDateId } from '../../utils/format';
import { Button } from '../common/Button';
import { Dialog } from '../common/Dialog';
import { BookCoverVisual } from '../common/Feedback';
import { Textarea } from '../common/FormControls';

interface BookDetailModalProps {
  book: BookRecord | null;
  relatedBooks: BookRecord[];
  isFavorite: boolean;
  onToggleFavorite: (book: BookRecord) => void;
  onSelectBook: (book: BookRecord) => void;
  onClose: () => void;
  onRequireLogin: () => void;
}

export function BookDetailModal({
  book,
  relatedBooks,
  isFavorite,
  onToggleFavorite,
  onSelectBook,
  onClose,
  onRequireLogin,
}: BookDetailModalProps) {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reserving, setReserving] = useState(false);

  useEffect(() => {
    if (!book) return;
    fetchReviews(book.id).then(setReviews).catch(() => setReviews([]));
  }, [book]);

  if (!book) return null;

  const formatReservationError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err || '');
    if (raw.startsWith('BUSINESS:')) return raw.replace('BUSINESS:', '');
    if (raw.includes('sudah memiliki antrean reservasi')) return raw;
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed.error && /permission/i.test(parsed.error)) {
        return `Izin database ditolak saat menyimpan reservasi (${parsed.operationType || 'write'}: ${parsed.path || 'reservations'}). Pastikan Firestore Rules terbaru sudah dipublikasikan di proyek Firebase.`;
      }
      if (parsed.error && /quota/i.test(parsed.error)) {
        return 'Kuota harian database sedang penuh. Silakan coba lagi besok.';
      }
    } catch {
      // Not JSON formatted
    }
    if (/permission/i.test(raw)) {
      return 'Izin database ditolak saat menyimpan reservasi. Pastikan akun Google sudah masuk dan Firestore Rules terbaru sudah aktif.';
    }
    return raw || 'Gagal membuat reservasi.';
  };

  const handleReserve = async () => {
    if (!user) {
      onClose();
      onRequireLogin();
      return;
    }
    if (!profile) {
      showToast('Profil akun belum selesai dimuat. Muat ulang halaman atau keluar lalu masuk kembali.', 'error');
      return;
    }
    setReserving(true);
    try {
      await createReservation(book, user.uid, profile.displayName);
      showToast(`Reservasi "${book.title}" berhasil dikirim! Pantau statusnya di Profil Saya → Reservasi.`, 'success');
    } catch (err) {
      showToast(formatReservationError(err), 'error');
    } finally {
      setReserving(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      onClose();
      onRequireLogin();
      return;
    }
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      await createReview({
        bookId: book.id,
        bookTitle: book.title,
        userId: user.uid,
        authorName: profile.displayName,
        rating,
        comment: comment.trim(),
      });
      setComment('');
      const updated = await fetchReviews(book.id);
      setReviews(updated);
      showToast('Ulasan Anda telah ditambahkan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan ulasan.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={Boolean(book)} onClose={onClose} title="Detail Koleksi Buku" maxWidth="4xl">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-7">
        <div className="md:col-span-4">
          <div className="aspect-[3/4] rounded-xl overflow-hidden border border-[#E4EAF2] dark:border-[#1F2D45] bg-[#F1F5F9] dark:bg-[#0D1626] shadow-sm">
            <BookCoverVisual src={book.coverUrl} title={book.title} author={book.author} />
          </div>
          <div className="mt-4 flex flex-col gap-2.5">
            <Button onClick={handleReserve} disabled={reserving} className="w-full">
              <Bookmark className="h-4 w-4" />
              {reserving ? 'Memproses...' : book.availableCopies > 0 ? 'Reservasi / Pinjam' : 'Masuk Antrean'}
            </Button>
            <Button
              variant="outline"
              onClick={() => (user ? onToggleFavorite(book) : (onClose(), onRequireLogin()))}
              className="w-full"
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-[#C92A37] text-[#C92A37]' : ''}`} />
              {isFavorite ? 'Tersimpan di Favorit' : 'Tambahkan ke Favorit'}
            </Button>
          </div>
        </div>

        <div className="md:col-span-8 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#B85A08] dark:text-[#FDBA74]">
              {book.categoryName} · {book.publishYear}
              {book.isDemo ? ' · DEMO' : ''}
            </p>
            <h3 className="text-2xl font-bold tracking-tight text-[#122D52] dark:text-white mt-1.5 leading-snug">{book.title}</h3>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">{book.author}</p>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6 rounded-xl bg-[#F7F9FC] dark:bg-[#0D1626] border border-[#E4EAF2] dark:border-[#1F2D45] p-4 text-sm">
            <div>
              <dt className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">Kode Buku</dt>
              <dd className="font-mono text-xs font-semibold text-[#122D52] dark:text-white mt-0.5">{book.bookCode}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">ISBN</dt>
              <dd className="font-mono text-xs text-[#1E2D40] dark:text-[#E6ECF5] mt-0.5">{book.isbn || '-'}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">Penerbit</dt>
              <dd className="text-[#1E2D40] dark:text-[#E6ECF5] mt-0.5">{book.publisher || '-'}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">Lokasi Rak</dt>
              <dd className="font-mono text-xs text-[#1E2D40] dark:text-[#E6ECF5] mt-0.5">{book.shelfLocation || 'Umum'}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">Halaman</dt>
              <dd className="tabular-nums text-[#1E2D40] dark:text-[#E6ECF5] mt-0.5">{book.pages || '-'} hlm</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">Ketersediaan</dt>
              <dd className={`font-semibold tabular-nums mt-0.5 ${book.availableCopies > 0 ? 'text-[#12805C] dark:text-emerald-400' : 'text-[#C92A37] dark:text-rose-400'}`}>
                {book.availableCopies} / {book.totalCopies} eksemplar
              </dd>
            </div>
          </dl>

          <div>
            <h4 className="text-sm font-semibold text-[#122D52] dark:text-white mb-2">Sinopsis</h4>
            <p className="text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
              {book.synopsis || 'Belum ada sinopsis untuk buku ini.'}
            </p>
          </div>

          <div className="pt-4 border-t border-[#E4EAF2] dark:border-[#1F2D45]">
            <h4 className="text-sm font-semibold text-[#122D52] dark:text-white mb-3">
              Ulasan Pembaca ({reviews.length})
            </h4>
            <form onSubmit={handleReviewSubmit} className="space-y-3 mb-5">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-0.5 cursor-pointer transition-transform hover:scale-110"
                    aria-label={`Rating ${star}`}
                  >
                    <Star
                      className={`h-4 w-4 ${star <= rating ? 'fill-[#F28C28] text-[#F28C28]' : 'text-[#CBD5E1] dark:text-[#334155]'}`}
                    />
                  </button>
                ))}
                <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] ml-2 tabular-nums">{rating}/5</span>
              </div>
              <Textarea
                placeholder={user ? 'Tulis ulasan singkat Anda tentang buku ini...' : 'Masuk dengan akun Google untuk menulis ulasan.'}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                disabled={!user}
              />
              {user && (
                <Button type="submit" size="sm" variant="solidAccent" disabled={submitting || !comment.trim()}>
                  {submitting ? 'Mengirim...' : 'Kirim Ulasan'}
                </Button>
              )}
            </form>

            {reviews.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Belum ada ulasan pembaca.</p>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div key={rev.id} className="border-b border-[#E4EAF2] dark:border-[#1F2D45] pb-3 last:border-b-0">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1E2D40] dark:text-[#F1F5F9]">{rev.authorName}</span>
                      <span className="text-[#64748B] dark:text-[#94A3B8] tabular-nums">{formatDateId(rev.createdAt)} · {rev.rating}/5</span>
                    </div>
                    <p className="text-sm text-[#475569] dark:text-[#CBD5E1] mt-1 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {relatedBooks.length > 0 && (
            <div className="pt-4 border-t border-[#E4EAF2] dark:border-[#1F2D45]">
              <h4 className="text-sm font-semibold text-[#122D52] dark:text-white mb-3">Buku Sejenis</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {relatedBooks.slice(0, 3).map((rel) => (
                  <button
                    key={rel.id}
                    onClick={() => onSelectBook(rel)}
                    className="text-left group cursor-pointer"
                  >
                    <div className="aspect-[3/4] rounded-lg overflow-hidden border border-[#E4EAF2] dark:border-[#1F2D45] mb-2 transition-shadow group-hover:shadow-md">
                      <BookCoverVisual src={rel.coverUrl} title={rel.title} author={rel.author} />
                    </div>
                    <p className="text-xs font-semibold text-[#1E2D40] dark:text-white group-hover:text-[#235D9C] dark:group-hover:text-[#FDBA74] line-clamp-2 transition-colors">
                      {rel.title}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
