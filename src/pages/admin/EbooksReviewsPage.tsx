import { useState } from 'react';
import { Bell, Plus, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { createEbook, deleteEbook, deleteReview, type EbookInput } from '../../services/books/bookService';
import { uploadCoverImage, uploadEbookPdf } from '../../services/firebase/storageService';
import { createNotification } from '../../services/loans/loanService';
import type { EbookRecord, NotificationRecord, ReviewRecord } from '../../types/library';
import { formatDateTimeId } from '../../utils/format';
import { Button } from '../../components/common/Button';
import { Dialog } from '../../components/common/Dialog';
import { Input, Label, Select, Textarea } from '../../components/common/FormControls';
import { SectionHeader, SurfaceCard, TableShell, tableHeadClass, tableRowClass } from '../../components/common/Surface';

interface EbooksReviewsPageProps {
  mode: 'ebooks' | 'reviews' | 'notifications';
  ebooks: EbookRecord[];
  reviews: ReviewRecord[];
  notifications: NotificationRecord[];
  onRefresh: () => Promise<void>;
}

const EMPTY_EBOOK: EbookInput = {
  title: '',
  author: '',
  categoryName: 'Literasi Digital',
  publishYear: new Date().getFullYear(),
  pages: 40,
  description: '',
  coverUrl: '',
  fileUrl: '',
  accessLevel: 'public',
  isPublished: true,
};

export function EbooksReviewsPage({
  mode,
  ebooks,
  reviews,
  notifications,
  onRefresh,
}: EbooksReviewsPageProps) {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const canEdit = profile?.role === 'super_admin' || profile?.role === 'admin_perpus';

  const [ebookOpen, setEbookOpen] = useState(false);
  const [ebookForm, setEbookForm] = useState<EbookInput>(EMPTY_EBOOK);
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [coverPct, setCoverPct] = useState<number | null>(null);
  const [pdfPct, setPdfPct] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const handleCreateEbook = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createEbook(ebookForm);
      setEbookOpen(false);
      setEbookForm(EMPTY_EBOOK);
      await onRefresh();
      showToast('E-Book berhasil ditambahkan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambah e-book.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverPct(0);
    try {
      const url = await uploadCoverImage(file, 'ebooks', (pct) => setCoverPct(pct));
      setEbookForm((prev) => ({ ...prev, coverUrl: url }));
      showToast('Sampul e-book berhasil diunggah.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah sampul.', 'error');
    } finally {
      setCoverPct(null);
      e.target.value = '';
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfPct(0);
    try {
      const url = await uploadEbookPdf(file, (pct) => setPdfPct(pct));
      setEbookForm((prev) => ({ ...prev, fileUrl: url }));
      showToast('File PDF e-book berhasil diunggah.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah file PDF.', 'error');
    } finally {
      setPdfPct(null);
      e.target.value = '';
    }
  };

  const handleSendNotif = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifMessage.trim()) return;
    setSaving(true);
    try {
      await createNotification({
        recipientUid: 'all',
        title: notifTitle,
        message: notifMessage,
        type: 'announcement',
        throwOnError: true,
      });
      setNotifTitle('');
      setNotifMessage('');
      await onRefresh();
      showToast('Pengumuman berhasil dikirim ke seluruh pengguna.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengirim pengumuman.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (mode === 'ebooks') {
    return (
      <div className="space-y-6">
        <SectionHeader
          title="Manajemen E-Book"
          description={`Kelola ${ebooks.length} koleksi digital beserta tingkatan hak akses.`}
          actions={
            canEdit ? (
              <Button variant="solidAccent" size="sm" onClick={() => setEbookOpen(true)}>
                <Plus className="h-4 w-4" /> Tambah E-Book
              </Button>
            ) : undefined
          }
        />
        <TableShell>
          <table className="w-full text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className="text-left px-5 py-3.5">Judul</th>
                <th className="text-left px-5 py-3.5">Kategori</th>
                <th className="text-left px-5 py-3.5">Hak Akses</th>
                <th className="text-right px-5 py-3.5">Dibaca</th>
                {canEdit && <th className="text-right px-5 py-3.5">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45]">
              {ebooks.length === 0 ? (
                <tr><td colSpan={5} className="px-5 py-12 text-center text-xs text-[#64748B]">Belum ada e-book.</td></tr>
              ) : (
                ebooks.map((eb) => (
                  <tr key={eb.id} className={tableRowClass}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#122D52] dark:text-white">{eb.title}</p>
                      <p className="text-xs text-[#64748B] mt-0.5">{eb.author}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs">{eb.categoryName}</td>
                    <td className="px-5 py-3.5 text-xs font-medium">
                      {eb.accessLevel === 'public' ? 'Publik' : eb.accessLevel === 'member' ? 'Anggota' : 'Terbatas'} · {eb.isPublished ? 'Terbit' : 'Draf'}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums">{eb.readCount || 0}</td>
                    {canEdit && (
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={async () => {
                            try {
                              await deleteEbook(eb.id, eb.title);
                              await onRefresh();
                              showToast('E-Book dihapus.', 'info');
                            } catch (err) {
                              showToast(err instanceof Error ? err.message : 'Gagal menghapus e-book.', 'error');
                            }
                          }}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg hover:bg-[#FEF2F2] text-[#C92A37] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </TableShell>

        <Dialog open={ebookOpen} onClose={() => setEbookOpen(false)} title="Tambah Koleksi E-Book" maxWidth="xl">
          <form onSubmit={handleCreateEbook} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Label>Judul E-Book *</Label>
                <Input value={ebookForm.title} onChange={(e) => setEbookForm({ ...ebookForm, title: e.target.value })} required />
              </div>
              <div>
                <Label>Penulis *</Label>
                <Input value={ebookForm.author} onChange={(e) => setEbookForm({ ...ebookForm, author: e.target.value })} required />
              </div>
              <div>
                <Label>Kategori *</Label>
                <Input value={ebookForm.categoryName} onChange={(e) => setEbookForm({ ...ebookForm, categoryName: e.target.value })} required />
              </div>
              <div>
                <Label>Hak Akses</Label>
                <Select value={ebookForm.accessLevel} onChange={(e) => setEbookForm({ ...ebookForm, accessLevel: e.target.value as EbookInput['accessLevel'] })}>
                  <option value="public">Bebas Diakses (Publik)</option>
                  <option value="member">Khusus Anggota (Login)</option>
                  <option value="restricted">Terbatas (Hanya Staf)</option>
                </Select>
              </div>
              <div>
                <Label>Sampul E-Book (JPG/PNG/WebP maks. 2 MB)</Label>
                <div className="flex gap-2">
                  <Input
                    value={ebookForm.coverUrl || ''}
                    onChange={(e) => setEbookForm({ ...ebookForm, coverUrl: e.target.value })}
                    placeholder="https://..."
                  />
                  <label className="inline-flex items-center justify-center gap-1.5 px-3 h-10 rounded-lg border border-[#D7E0EC] dark:border-[#24344F] bg-[#F7F9FC] dark:bg-[#0D1626] text-xs font-medium hover:bg-[#EDF2F7] cursor-pointer whitespace-nowrap shrink-0">
                    <Upload className="h-3.5 w-3.5" />
                    {coverPct !== null ? `${coverPct}%` : 'Unggah'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleCoverUpload}
                      disabled={coverPct !== null}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <Label>File PDF E-Book (Unggah PDF maks. 15 MB atau URL HTTPS)</Label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    value={ebookForm.fileUrl || ''}
                    onChange={(e) => setEbookForm({ ...ebookForm, fileUrl: e.target.value })}
                    placeholder="https://.../buku.pdf"
                    className="flex-1"
                  />
                  <label className="inline-flex items-center justify-center gap-1.5 px-3.5 h-10 rounded-lg border border-[#D7E0EC] dark:border-[#24344F] bg-[#F7F9FC] dark:bg-[#0D1626] text-xs font-medium hover:bg-[#EDF2F7] cursor-pointer whitespace-nowrap shrink-0">
                    <Upload className="h-3.5 w-3.5" />
                    {pdfPct !== null ? `Mengunggah ${pdfPct}%` : 'Pilih PDF'}
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={handlePdfUpload}
                      disabled={pdfPct !== null}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <Label>Deskripsi</Label>
                <Textarea value={ebookForm.description || ''} onChange={(e) => setEbookForm({ ...ebookForm, description: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-4 border-t border-[#EDF2F7] dark:border-[#1F2D45]">
              <Button variant="outline" onClick={() => setEbookOpen(false)}>Batal</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan E-Book'}</Button>
            </div>
          </form>
        </Dialog>
      </div>
    );
  }

  if (mode === 'reviews') {
    return (
      <div className="space-y-6">
        <SectionHeader title="Moderasi Ulasan Buku" description="Tinjau komentar dan rating pembaca terhadap koleksi perpustakaan." />
        <SurfaceCard className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45] overflow-hidden">
          {reviews.length === 0 ? (
            <p className="p-10 text-center text-xs text-[#64748B]">Belum ada ulasan buku.</p>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} className="px-6 py-4 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#122D52] dark:text-white">{rev.bookTitle || rev.bookId}</p>
                  <p className="text-xs text-[#64748B] mt-0.5">{rev.authorName} · Rating {rev.rating}/5 · {formatDateTimeId(rev.createdAt)}</p>
                  <p className="text-sm text-[#42546A] dark:text-slate-300 mt-1.5 leading-relaxed">{rev.comment}</p>
                </div>
                {canEdit && (
                  <button
                    onClick={async () => {
                      try {
                        await deleteReview(rev.id);
                        await onRefresh();
                        showToast('Ulasan dihapus.', 'info');
                      } catch (err) {
                        showToast(err instanceof Error ? err.message : 'Gagal menghapus ulasan.', 'error');
                      }
                    }}
                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg hover:bg-[#FEF2F2] text-[#C92A37] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))
          )}
        </SurfaceCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader title="Pusat Notifikasi" description="Kirim pengumuman penting ke seluruh siswa, guru, dan pegawai." />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard className="lg:col-span-4 p-6 h-fit">
          <h3 className="text-sm font-semibold text-[#122D52] dark:text-white mb-4 flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#F28C28]" /> Kirim Pengumuman
          </h3>
          <form onSubmit={handleSendNotif} className="space-y-3.5">
            <div>
              <Label>Judul Pengumuman *</Label>
              <Input value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} required />
            </div>
            <div>
              <Label>Isi Pesan *</Label>
              <Textarea value={notifMessage} onChange={(e) => setNotifMessage(e.target.value)} required />
            </div>
            <Button type="submit" variant="solidAccent" className="w-full" disabled={saving}>
              {saving ? 'Mengirim...' : 'Kirim ke Semua Pengguna'}
            </Button>
          </form>
        </SurfaceCard>
        <SurfaceCard className="lg:col-span-8 divide-y divide-[#EDF2F7] dark:divide-[#1F2D45] overflow-hidden">
          {notifications.length === 0 ? (
            <p className="p-10 text-center text-xs text-[#64748B]">Belum ada notifikasi.</p>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className="px-6 py-4">
                <p className="text-sm font-semibold text-[#122D52] dark:text-white">{n.title}</p>
                <p className="text-xs text-[#52657C] dark:text-slate-300 mt-1 leading-relaxed">{n.message}</p>
                <p className="text-[11px] text-[#8A98AC] mt-1.5">{formatDateTimeId(n.createdAt)} · {n.type}</p>
              </div>
            ))
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
