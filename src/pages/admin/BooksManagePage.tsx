import { useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, FileUp, Pencil, Plus, Printer, Search, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { bulkCreateBooks, createBook, deleteBook, updateBook, type BookInput } from '../../services/books/bookService';
import { uploadCoverImage } from '../../services/firebase/storageService';
import type { BookRecord, CategoryRecord, MasterRefRecord } from '../../types/library';
import { exportToCsv, exportToExcel } from '../../utils/format';
import {
  downloadBookTemplateCsv,
  downloadBookTemplateExcel,
  parseBookImportFile,
  type BookImportParseResult,
} from '../../utils/bookImport';
import { Button } from '../../components/common/Button';
import { ConfirmDialog, Dialog } from '../../components/common/Dialog';
import { Input, Label, Select, Textarea } from '../../components/common/FormControls';
import { SectionHeader, SurfaceCard, TableShell, tableHeadClass, tableRowClass } from '../../components/common/Surface';

interface BooksManagePageProps {
  books: BookRecord[];
  categories: CategoryRecord[];
  shelves: MasterRefRecord[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM: BookInput = {
  bookCode: '',
  isbn: '',
  title: '',
  author: '',
  publisher: '',
  publishYear: new Date().getFullYear(),
  categoryName: '',
  language: 'Indonesia',
  pages: 120,
  synopsis: '',
  coverUrl: '',
  shelfLocation: '',
  totalCopies: 1,
  availableCopies: 1,
  status: 'available',
  isFeatured: false,
};

export function BooksManagePage({ books, categories, shelves, onRefresh }: BooksManagePageProps) {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const canEdit = profile?.role === 'super_admin' || profile?.role === 'admin_perpus';

  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BookRecord | null>(null);
  const [form, setForm] = useState<BookInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BookRecord | null>(null);

  const [importOpen, setImportOpen] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [parseResult, setParseResult] = useState<BookImportParseResult | null>(null);
  const [importError, setImportError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const importFileInputRef = useRef<HTMLInputElement | null>(null);

  const existingCodes = useMemo(() => new Set(books.map((b) => b.bookCode)), [books]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((b) =>
      `${b.bookCode} ${b.title} ${b.author} ${b.isbn || ''} ${b.categoryName}`.toLowerCase().includes(q)
    );
  }, [books, query]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      categoryName: categories[0]?.name || 'Umum',
      shelfLocation: shelves[0]?.code || 'RAK-A1',
    });
    setModalOpen(true);
  };

  const openEdit = (b: BookRecord) => {
    setEditing(b);
    setForm({
      bookCode: b.bookCode,
      isbn: b.isbn || '',
      title: b.title,
      author: b.author,
      publisher: b.publisher || '',
      publishYear: b.publishYear,
      categoryName: b.categoryName,
      language: b.language || 'Indonesia',
      pages: b.pages || 100,
      synopsis: b.synopsis || '',
      coverUrl: b.coverUrl || '',
      shelfLocation: b.shelfLocation || '',
      totalCopies: b.totalCopies,
      availableCopies: b.availableCopies,
      status: b.status,
      isFeatured: b.isFeatured || false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.bookCode.trim() || !form.title.trim() || !form.author.trim()) {
      showToast('Kode buku, judul, dan penulis wajib diisi.', 'error');
      return;
    }
    setSaving(true);
    try {
      const matchedCat = categories.find(
        (c) => c.name.toLowerCase() === form.categoryName.trim().toLowerCase()
      );
      const payload: BookInput = { ...form, categoryId: matchedCat?.id || '' };
      if (editing) {
        await updateBook(editing.id, payload);
        showToast('Data buku berhasil diperbarui.', 'success');
      } else {
        await createBook(payload);
        showToast('Buku baru berhasil ditambahkan.', 'success');
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan buku.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadPct(0);
    try {
      const url = await uploadCoverImage(file, 'books', (pct) => setUploadPct(pct));
      setForm((prev) => ({ ...prev, coverUrl: url }));
      showToast('Sampul buku berhasil diunggah.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah sampul.', 'error');
    } finally {
      setUploadPct(null);
      e.target.value = '';
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteBook(deleteTarget.id, deleteTarget.title);
      showToast('Buku telah dihapus.', 'info');
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus buku.', 'error');
    }
  };

  const handleExport = () => {
    exportToCsv(
      'daftar-buku-spenta',
      ['Kode Buku', 'ISBN', 'Judul', 'Penulis', 'Penerbit', 'Tahun', 'Kategori', 'Rak', 'Total', 'Tersedia'],
      filtered.map((b) => [
        b.bookCode,
        b.isbn || '',
        b.title,
        b.author,
        b.publisher || '',
        b.publishYear,
        b.categoryName,
        b.shelfLocation || '',
        b.totalCopies,
        b.availableCopies,
      ])
    );
  };

  const handleExportExcel = () => {
    exportToExcel(
      'daftar-buku-spenta',
      'Daftar Buku',
      ['Kode Buku', 'ISBN', 'Judul', 'Penulis', 'Penerbit', 'Tahun', 'Kategori', 'Rak', 'Total', 'Tersedia'],
      filtered.map((b) => [
        b.bookCode,
        b.isbn || '',
        b.title,
        b.author,
        b.publisher || '',
        b.publishYear,
        b.categoryName,
        b.shelfLocation || '',
        b.totalCopies,
        b.availableCopies,
      ])
    );
  };

  const resetImportState = () => {
    setParseResult(null);
    setImportError('');
    setIsDragging(false);
    if (importFileInputRef.current) importFileInputRef.current.value = '';
  };

  const openImportModal = () => {
    resetImportState();
    setImportOpen(true);
  };

  const handleImportFileSelected = async (file?: File | null) => {
    if (!file) return;
    setParsing(true);
    setImportError('');
    setParseResult(null);
    try {
      const result = await parseBookImportFile(file, existingCodes, categories);
      setParseResult(result);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Gagal membaca file.');
    } finally {
      setParsing(false);
      if (importFileInputRef.current) importFileInputRef.current.value = '';
    }
  };

  const importSummary = useMemo(() => {
    if (!parseResult) return { ready: 0, duplicate: 0, invalid: 0 };
    let ready = 0;
    let duplicate = 0;
    let invalid = 0;
    for (const r of parseResult.rows) {
      if (r.status === 'ready') ready++;
      else if (r.status === 'duplicate') duplicate++;
      else invalid++;
    }
    return { ready, duplicate, invalid };
  }, [parseResult]);

  const handleConfirmImport = async () => {
    if (!parseResult) return;
    const readyInputs = parseResult.rows.filter((r) => r.status === 'ready').map((r) => r.data);
    if (readyInputs.length === 0) {
      showToast('Tidak ada baris data buku valid baru untuk diimpor.', 'info');
      return;
    }
    setImporting(true);
    try {
      const { created, skipped } = await bulkCreateBooks(readyInputs, existingCodes);
      showToast(
        skipped > 0
          ? `${created} buku berhasil diimpor (${skipped} dilewati).`
          : `${created} buku berhasil diimpor.`,
        'success'
      );
      setImportOpen(false);
      resetImportState();
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengimpor data buku.', 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Master Data Buku"
        description={`Mengelola ${books.length} judul bibliografi beserta ketersediaan eksemplar fisik.`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExportExcel}>
              <FileSpreadsheet className="h-4 w-4" /> Excel
            </Button>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> PDF / Cetak
            </Button>
            {canEdit && (
              <>
                <Button variant="outline" size="sm" onClick={openImportModal}>
                  <Upload className="h-4 w-4" /> Upload Data
                </Button>
                <Button variant="solidAccent" size="sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" /> Tambah Buku
                </Button>
              </>
            )}
          </>
        }
      />

      <SurfaceCard className="p-4">
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-[#8A98AC] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kode buku, judul, penulis, ISBN..."
            className="pl-10"
          />
        </div>
      </SurfaceCard>

      <TableShell>
        <table className="w-full text-sm">
          <thead className={tableHeadClass}>
            <tr>
              <th className="text-left px-5 py-3.5">Kode</th>
              <th className="text-left px-5 py-3.5">Judul & Penulis</th>
              <th className="text-left px-5 py-3.5">Kategori</th>
              <th className="text-left px-5 py-3.5">Rak</th>
              <th className="text-right px-5 py-3.5">Stok</th>
              {canEdit && <th className="text-right px-5 py-3.5 no-print">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-xs text-[#64748B]">
                  Belum ada data buku yang sesuai.
                </td>
              </tr>
            ) : (
              filtered.map((b) => (
                <tr key={b.id} className={tableRowClass}>
                  <td className="px-5 py-3.5 font-mono text-xs whitespace-nowrap text-[#42546A] dark:text-slate-300">
                    {b.bookCode}
                    {b.isDemo ? <span className="text-[#B85A08] dark:text-[#FDBA74] ml-2 font-sans font-semibold">DEMO</span> : null}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#122D52] dark:text-white line-clamp-1">{b.title}</p>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">{b.author} · {b.publishYear}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#42546A] dark:text-slate-300">{b.categoryName}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-[#64748B]">{b.shelfLocation || '-'}</td>
                  <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                    <span className={b.availableCopies > 0 ? 'text-[#12805C] dark:text-[#4ade80] font-semibold' : 'text-[#C92A37] font-semibold'}>
                      {b.availableCopies}
                    </span>{' '}
                    <span className="text-[#8A98AC]">/ {b.totalCopies}</span>
                  </td>
                  {canEdit && (
                    <td className="px-5 py-3.5 text-right whitespace-nowrap no-print">
                      <button
                        onClick={() => openEdit(b)}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg hover:bg-[#EDF2F7] dark:hover:bg-[#1B2942] text-[#42546A] dark:text-slate-300 cursor-pointer"
                        aria-label={`Edit ${b.title}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(b)}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg hover:bg-[#FEF2F2] dark:hover:bg-[#C92A37]/20 text-[#C92A37] ml-1 cursor-pointer"
                        aria-label={`Hapus ${b.title}`}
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

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Data Buku' : 'Tambah Buku Baru'}
        description="Lengkapi metadata bibliografi dan jumlah eksemplar yang tersedia."
        maxWidth="2xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Kode Buku (Unik) *</Label>
              <Input
                value={form.bookCode}
                onChange={(e) => setForm({ ...form, bookCode: e.target.value })}
                placeholder="SPT-IPA-010"
                required
              />
            </div>
            <div>
              <Label>ISBN</Label>
              <Input
                value={form.isbn || ''}
                onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                placeholder="978-602-..."
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Judul Buku *</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div>
              <Label>Penulis *</Label>
              <Input value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} required />
            </div>
            <div>
              <Label>Penerbit</Label>
              <Input value={form.publisher || ''} onChange={(e) => setForm({ ...form, publisher: e.target.value })} />
            </div>
            <div>
              <Label>Kategori *</Label>
              <Input
                list="spenta-cats"
                value={form.categoryName}
                onChange={(e) => setForm({ ...form, categoryName: e.target.value })}
                required
              />
              <datalist id="spenta-cats">
                {categories.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </div>
            <div>
              <Label>Lokasi Rak</Label>
              <Input
                list="spenta-shelves"
                value={form.shelfLocation || ''}
                onChange={(e) => setForm({ ...form, shelfLocation: e.target.value })}
                placeholder="RAK-A1"
              />
              <datalist id="spenta-shelves">
                {shelves.map((s) => (
                  <option key={s.id} value={s.code || s.name} />
                ))}
              </datalist>
            </div>
            <div>
              <Label>Tahun Terbit</Label>
              <Input
                type="number"
                value={form.publishYear}
                onChange={(e) => setForm({ ...form, publishYear: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label>Jumlah Halaman</Label>
              <Input
                type="number"
                value={form.pages || 100}
                onChange={(e) => setForm({ ...form, pages: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label>Total Eksemplar</Label>
              <Input
                type="number"
                min={0}
                value={form.totalCopies}
                onChange={(e) => {
                  const total = Number(e.target.value);
                  setForm({ ...form, totalCopies: total, availableCopies: Math.min(form.availableCopies, total) });
                }}
              />
            </div>
            <div>
              <Label>Eksemplar Tersedia</Label>
              <Input
                type="number"
                min={0}
                max={form.totalCopies}
                value={form.availableCopies}
                onChange={(e) => setForm({ ...form, availableCopies: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label>Status</Label>
              <Select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as BookInput['status'] })}
              >
                <option value="available">Tersedia</option>
                <option value="borrowed">Dipinjam</option>
                <option value="maintenance">Perawatan</option>
                <option value="archived">Diarsipkan</option>
              </Select>
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Label>Sampul Buku (Unggah File atau URL HTTPS)</Label>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  value={form.coverUrl || ''}
                  onChange={(e) => setForm({ ...form, coverUrl: e.target.value })}
                  placeholder="https://... atau /src/assets/images/..."
                  className="flex-1"
                />
                <label className="inline-flex items-center justify-center gap-1.5 px-3.5 h-10 rounded-lg border border-[#D7E0EC] dark:border-[#24344F] bg-[#F7F9FC] dark:bg-[#0D1626] text-xs font-medium text-[#122D52] dark:text-white hover:bg-[#EDF2F7] dark:hover:bg-[#1B2942] transition-colors cursor-pointer whitespace-nowrap shrink-0">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadPct !== null ? `Mengunggah ${uploadPct}%` : 'Pilih Gambar'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleCoverUpload}
                    disabled={uploadPct !== null}
                    className="sr-only"
                  />
                </label>
              </div>
              <p className="text-[11px] text-[#64748B]">Format JPG/PNG/WebP maksimal 2 MB.</p>
            </div>
            <div className="sm:col-span-2">
              <Label>Sinopsis</Label>
              <Textarea value={form.synopsis || ''} onChange={(e) => setForm({ ...form, synopsis: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-[#EDF2F7] dark:border-[#1F2D45]">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Buku'}</Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Buku"
        message={`Apakah Anda yakin ingin menghapus "${deleteTarget?.title}"? Tindakan ini tidak dapat dibatalkan.`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
      <Dialog
        open={importOpen}
        onClose={() => {
          if (importing) return;
          setImportOpen(false);
          resetImportState();
        }}
        title="Upload Data Buku"
        maxWidth="xl"
      >
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#E4EAF2] dark:border-[#1F2D45] bg-[#F7F9FC] dark:bg-[#0D1626] p-4">
            <div className="text-xs text-[#42546A] dark:text-slate-300 leading-relaxed">
              <p className="font-semibold text-[#122D52] dark:text-white">Format yang didukung: .xlsx, .csv, atau .xls (ekspor aplikasi)</p>
              <p className="mt-0.5 text-[#64748B] dark:text-slate-400">
                Maksimal 500 baris per unggahan (5 MB). Kolom wajib: <span className="font-medium text-[#122D52] dark:text-slate-200">Kode Buku</span> (atau ISBN), <span className="font-medium text-[#122D52] dark:text-slate-200">Judul</span>, dan <span className="font-medium text-[#122D52] dark:text-slate-200">Penulis</span>.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="outline" size="sm" onClick={downloadBookTemplateExcel}>
                <FileSpreadsheet className="h-3.5 w-3.5" /> Template Excel
              </Button>
              <Button variant="outline" size="sm" onClick={downloadBookTemplateCsv}>
                <Download className="h-3.5 w-3.5" /> Template CSV
              </Button>
            </div>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              void handleImportFileSelected(e.dataTransfer.files?.[0]);
            }}
            onClick={() => importFileInputRef.current?.click()}
            className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer ${
              isDragging
                ? 'border-[#F28C28] bg-[#FFF4E5]/70 dark:bg-[#F28C28]/10'
                : 'border-[#CBD5E1] dark:border-[#24344F] hover:border-[#235D9C] dark:hover:border-[#F28C28]/60 bg-white dark:bg-[#0D1626]'
            }`}
          >
            <input
              ref={importFileInputRef}
              type="file"
              accept=".xlsx,.csv,.tsv,.xls"
              className="hidden"
              onChange={(e) => void handleImportFileSelected(e.target.files?.[0])}
            />
            <div className="h-11 w-11 rounded-xl bg-[#FFF4E5] dark:bg-[#F28C28]/15 text-[#B85A08] dark:text-[#FDBA74] flex items-center justify-center mx-auto mb-3">
              <FileUp className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-[#122D52] dark:text-white">
              {parsing ? 'Membaca file...' : parseResult ? `File terpilih: ${parseResult.fileName}` : 'Klik untuk memilih file atau seret ke sini'}
            </p>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
              {parseResult ? 'Klik lagi untuk mengganti file lain.' : 'Kode buku ganda atau yang sudah terdaftar otomatis dilewati.'}
            </p>
          </div>

          {importError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] dark:border-[#C92A37]/40 bg-[#FEF2F2] dark:bg-[#C92A37]/15 px-4 py-3 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{importError}</span>
            </div>
          )}

          {parseResult && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#166534] dark:text-[#86EFAC]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {importSummary.ready} siap diimpor
                  </span>
                  <span className="text-[#B85A08] dark:text-[#FDBA74] font-medium">
                    {importSummary.duplicate} duplikat (dilewati)
                  </span>
                  <span className="text-[#C92A37] dark:text-[#FCA5A5] font-medium">
                    {importSummary.invalid} perlu diperbaiki
                  </span>
                </div>
                <span className="text-[#64748B] dark:text-slate-400">
                  Total terbaca: {parseResult.rows.length} baris
                </span>
              </div>

              <div className="max-h-64 overflow-auto rounded-xl border border-[#E4EAF2] dark:border-[#1F2D45]">
                <table className="w-full text-xs">
                  <thead className="bg-[#F7F9FC] dark:bg-[#0D1626] text-[#52657C] dark:text-slate-400 sticky top-0 border-b border-[#E4EAF2] dark:border-[#1F2D45]">
                    <tr>
                      <th className="text-left px-3 py-2.5 font-semibold">Baris</th>
                      <th className="text-left px-3 py-2.5 font-semibold">Kode</th>
                      <th className="text-left px-3 py-2.5 font-semibold">Judul & Penulis</th>
                      <th className="text-left px-3 py-2.5 font-semibold">Kategori · Stok</th>
                      <th className="text-left px-3 py-2.5 font-semibold">Validasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45] bg-white dark:bg-[#111A2C]">
                    {parseResult.rows.slice(0, 100).map((row) => (
                      <tr key={`${row.rowNumber}-${row.data.bookCode}`}>
                        <td className="px-3 py-2 font-mono text-[#64748B]">{row.rowNumber}</td>
                        <td className="px-3 py-2 font-mono text-[#122D52] dark:text-slate-200">{row.data.bookCode || '-'}</td>
                        <td className="px-3 py-2">
                          <p className="font-medium text-[#122D52] dark:text-white line-clamp-1">{row.data.title || '-'}</p>
                          <p className="text-[11px] text-[#64748B]">{row.data.author || '-'}</p>
                        </td>
                        <td className="px-3 py-2 text-[#42546A] dark:text-slate-300">
                          {row.data.categoryName} · {row.data.totalCopies}
                        </td>
                        <td className="px-3 py-2">
                          {row.status === 'ready' ? (
                            <span className="text-[#166534] dark:text-[#86EFAC] font-medium">Siap</span>
                          ) : row.status === 'duplicate' ? (
                            <span className="text-[#B85A08] dark:text-[#FDBA74]">{row.message}</span>
                          ) : (
                            <span className="text-[#C92A37] dark:text-[#FCA5A5]">{row.message}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {parseResult.rows.length > 100 && (
                <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                  Menampilkan 100 baris pertama dari {parseResult.rows.length} baris. Seluruh baris valid tetap akan diimpor.
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-4 border-t border-[#EDF2F7] dark:border-[#1F2D45]">
            <Button
              variant="outline"
              disabled={importing}
              onClick={() => {
                setImportOpen(false);
                resetImportState();
              }}
            >
              Batal
            </Button>
            <Button
              variant="solidAccent"
              disabled={importing || parsing || importSummary.ready === 0}
              onClick={handleConfirmImport}
            >
              {importing
                ? 'Mengimpor...'
                : importSummary.ready > 0
                  ? `Impor ${importSummary.ready} Buku`
                  : 'Impor Data'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
