import { useState } from 'react';
import { Check, Printer, RefreshCw, RotateCcw, Search, X } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import {
  createLoanTransaction,
  processReturnTransaction,
  updateReservationStatus,
} from '../../services/loans/loanService';
import type {
  BookRecord,
  LibrarySettings,
  LoanRecord,
  MemberRecord,
  ReservationRecord,
} from '../../types/library';
import { formatDateId, formatRupiah, toDate } from '../../utils/format';
import { Button } from '../../components/common/Button';
import { Dialog } from '../../components/common/Dialog';
import { Input, Label, Select } from '../../components/common/FormControls';
import { SectionHeader, SurfaceCard, TableShell, tableHeadClass, tableRowClass } from '../../components/common/Surface';

interface TransactionsPageProps {
  mode: 'loans' | 'returns' | 'reservations';
  books: BookRecord[];
  members: MemberRecord[];
  loans: LoanRecord[];
  reservations: ReservationRecord[];
  settings: LibrarySettings;
  onRefresh: () => Promise<void>;
}

export function TransactionsPage({
  mode,
  books,
  members,
  loans,
  reservations,
  settings,
  onRefresh,
}: TransactionsPageProps) {
  const { showToast } = useToast();
  const [memberId, setMemberId] = useState('');
  const [bookId, setBookId] = useState('');
  const [copyCode, setCopyCode] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [returnTarget, setReturnTarget] = useState<LoanRecord | null>(null);
  const [condition, setCondition] = useState('Baik');
  const [receiptLoan, setReceiptLoan] = useState<LoanRecord | null>(null);
  const [searchCode, setSearchCode] = useState('');

  const q = searchCode.trim().toLowerCase();
  const filteredLoans = loans.filter((l) =>
    `${l.loanCode} ${l.memberName} ${l.bookTitle} ${l.copyCode || ''}`.toLowerCase().includes(q)
  );
  const activeLoans = filteredLoans.filter((l) => l.status !== 'returned');
  const displayedLoans = mode === 'returns' ? activeLoans : filteredLoans;

  const handleBorrow = async (e: React.FormEvent) => {
    e.preventDefault();
    const member = members.find((m) => m.id === memberId);
    const book = books.find((b) => b.id === bookId);
    if (!member || !book) {
      showToast('Pilih anggota dan buku terlebih dahulu.', 'error');
      return;
    }
    const memberActive = loans.filter((l) => l.memberId === member.id && l.status !== 'returned').length;
    const limit = member.maxLoanLimit || settings.maxBooksPerMember;
    if (memberActive >= limit) {
      showToast(`Anggota telah mencapai batas maksimal peminjaman (${limit} buku).`, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const code = await createLoanTransaction({
        member,
        book,
        copyCode,
        durationDays: settings.loanDurationDays,
        notes,
      });
      await onRefresh();
      setMemberId('');
      setBookId('');
      setCopyCode('');
      setNotes('');
      showToast(`Transaksi ${code} berhasil dicatat.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mencatat peminjaman.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturn = async () => {
    if (!returnTarget) return;
    setSubmitting(true);
    try {
      const res = await processReturnTransaction({
        loan: returnTarget,
        conditionOnReturn: condition,
        finePerDay: settings.finePerDay,
      });
      setReturnTarget(null);
      await onRefresh();
      showToast(
        `${
          res.lateDays > 0
            ? `Buku dikembalikan. Terlambat ${res.lateDays} hari, denda ${formatRupiah(res.fineAmount)}.`
            : 'Buku berhasil dikembalikan tepat waktu.'
        }${!res.stockRestored ? ' Stok tersedia tidak ditambah otomatis karena kondisi Rusak Berat/Hilang.' : ''}`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses pengembalian.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (mode === 'reservations') {
    const statusLabel: Record<ReservationRecord['status'], string> = {
      pending: 'Menunggu',
      approved: 'Disetujui',
      cancelled: 'Dibatalkan',
      fulfilled: 'Selesai',
    };
    const statusClass: Record<ReservationRecord['status'], string> = {
      pending: 'text-[#B85A08] dark:text-[#FDBA74]',
      approved: 'text-[#2563EB] dark:text-[#93C5FD]',
      cancelled: 'text-[#C92A37] dark:text-rose-400',
      fulfilled: 'text-[#0F766E] dark:text-[#5EEAD4]',
    };
    return (
      <div className="space-y-6">
        <SectionHeader
          title="Antrean Reservasi Buku"
          description="Setujui atau batalkan permintaan pemesanan buku dari anggota (tersinkron otomatis)."
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                try {
                  await onRefresh();
                  showToast('Daftar reservasi diperbarui.', 'info');
                } catch {
                  showToast('Gagal memuat ulang daftar reservasi.', 'error');
                }
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Muat Ulang
            </Button>
          }
        />
        <TableShell>
          <table className="w-full text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className="text-left px-5 py-3.5">Buku</th>
                <th className="text-left px-5 py-3.5">Pemohon</th>
                <th className="text-left px-5 py-3.5">Tanggal</th>
                <th className="text-left px-5 py-3.5">Status</th>
                <th className="text-right px-5 py-3.5">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45]">
              {reservations.length === 0 ? (
                <tr><td colSpan={5} className="px-5 py-12 text-center text-xs text-[#64748B]">Belum ada antrean reservasi.</td></tr>
              ) : (
                reservations.map((r) => (
                  <tr key={r.id} className={tableRowClass}>
                    <td className="px-5 py-3.5 font-semibold text-[#122D52] dark:text-white">{r.bookTitle}</td>
                    <td className="px-5 py-3.5 text-xs">{r.memberName}</td>
                    <td className="px-5 py-3.5 text-xs tabular-nums">{formatDateId(r.createdAt)}</td>
                    <td className={`px-5 py-3.5 text-xs font-semibold ${statusClass[r.status]}`}>{statusLabel[r.status]}</td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1">
                      {r.status === 'pending' && (
                        <>
                          <Button
                            size="sm"
                            variant="accent"
                            onClick={async () => {
                              try {
                                await updateReservationStatus(r.id, 'approved', { userId: r.userId, bookTitle: r.bookTitle });
                                await onRefresh();
                                showToast('Reservasi disetujui dan notifikasi dikirim.', 'success');
                              } catch (err) {
                                showToast(err instanceof Error ? err.message : 'Gagal menyetujui reservasi.', 'error');
                              }
                            }}
                          >
                            <Check className="h-3.5 w-3.5" /> Setujui
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={async () => {
                              try {
                                await updateReservationStatus(r.id, 'cancelled', { userId: r.userId, bookTitle: r.bookTitle });
                                await onRefresh();
                                showToast('Reservasi dibatalkan.', 'info');
                              } catch (err) {
                                showToast(err instanceof Error ? err.message : 'Gagal membatalkan reservasi.', 'error');
                              }
                            }}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                      {r.status === 'approved' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            try {
                              await updateReservationStatus(r.id, 'fulfilled', { userId: r.userId, bookTitle: r.bookTitle });
                              await onRefresh();
                              showToast('Reservasi ditandai selesai.', 'success');
                            } catch (err) {
                              showToast(err instanceof Error ? err.message : 'Gagal memperbarui reservasi.', 'error');
                            }
                          }}
                        >
                          <Check className="h-3.5 w-3.5" /> Selesai
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </TableShell>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title={mode === 'loans' ? 'Transaksi Peminjaman' : 'Transaksi Pengembalian'}
        description={`Durasi standar ${settings.loanDurationDays} hari · Denda keterlambatan ${formatRupiah(settings.finePerDay)}/hari.`}
      />

      {mode === 'loans' && (
        <SurfaceCard className="p-6">
          <h3 className="text-sm font-semibold text-[#122D52] dark:text-white mb-4">Catat Peminjaman Baru</h3>
          <form onSubmit={handleBorrow} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4">
              <Label>Pilih Anggota *</Label>
              <Select value={memberId} onChange={(e) => setMemberId(e.target.value)} required>
                <option value="">-- Pilih Anggota --</option>
                {members.filter((m) => m.status === 'active').map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.memberCode} — {m.fullName}
                  </option>
                ))}
              </Select>
            </div>
            <div className="md:col-span-4">
              <Label>Pilih Buku *</Label>
              <Select value={bookId} onChange={(e) => setBookId(e.target.value)} required>
                <option value="">-- Pilih Buku Tersedia --</option>
                {books.filter((b) => b.availableCopies > 0).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bookCode} — {b.title} ({b.availableCopies} eks.)
                  </option>
                ))}
              </Select>
            </div>
            <div className="md:col-span-2">
              <Label>Kode Eksemplar</Label>
              <Input value={copyCode} onChange={(e) => setCopyCode(e.target.value)} placeholder="Otomatis" />
            </div>
            <div className="md:col-span-2">
              <Button type="submit" variant="solidAccent" className="w-full" disabled={submitting}>
                {submitting ? 'Memproses...' : 'Simpan'}
              </Button>
            </div>
            <div className="md:col-span-12">
              <Label>Catatan Transaksi (opsional)</Label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Buku paket semester genap atau diambil perwakilan kelas"
              />
            </div>
          </form>
        </SurfaceCard>
      )}

      <SurfaceCard className="p-4">
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-[#8A98AC] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            placeholder="Cari kode transaksi, nama anggota, atau judul buku..."
            className="pl-10"
          />
        </div>
      </SurfaceCard>

      <TableShell>
        <table className="w-full text-sm">
          <thead className={tableHeadClass}>
            <tr>
              <th className="text-left px-5 py-3.5">Kode Transaksi</th>
              <th className="text-left px-5 py-3.5">Anggota</th>
              <th className="text-left px-5 py-3.5">Buku</th>
              <th className="text-left px-5 py-3.5">Jatuh Tempo</th>
              <th className="text-right px-5 py-3.5">Denda</th>
              <th className="text-right px-5 py-3.5">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45]">
            {displayedLoans.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-xs text-[#64748B]">
                  Belum ada data transaksi yang sesuai.
                </td>
              </tr>
            ) : (
              displayedLoans.map((l) => {
                const due = toDate(l.dueDate);
                const isOverdue = l.status !== 'returned' && due && due.getTime() < Date.now();
                return (
                  <tr key={l.id} className={tableRowClass}>
                    <td className="px-5 py-3.5 font-mono text-xs">{l.loanCode}</td>
                    <td className="px-5 py-3.5 text-xs font-medium">{l.memberName}</td>
                    <td className="px-5 py-3.5 text-xs">
                      <p className="font-semibold text-[#122D52] dark:text-white">{l.bookTitle}</p>
                      <p className="text-[#8A98AC] font-mono mt-0.5">{l.copyCode || '-'}</p>
                    </td>
                    <td className={`px-5 py-3.5 text-xs tabular-nums ${isOverdue ? 'text-[#C92A37] font-semibold' : ''}`}>
                      {formatDateId(l.dueDate)} {isOverdue ? '· Terlambat' : ''}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums">{formatRupiah(l.fineAmount || 0)}</td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1">
                      <button
                        onClick={() => setReceiptLoan(l)}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg hover:bg-[#EDF2F7] dark:hover:bg-[#1B2942] text-[#42546A] dark:text-slate-300 cursor-pointer"
                        aria-label="Cetak bukti"
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                      {l.status !== 'returned' && (
                        <Button size="sm" variant="outline" onClick={() => setReturnTarget(l)}>
                          <RotateCcw className="h-3.5 w-3.5" /> Kembalikan
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </TableShell>

      <Dialog open={Boolean(returnTarget)} onClose={() => setReturnTarget(null)} title="Proses Pengembalian" maxWidth="sm">
        {returnTarget && (
          <div className="space-y-4">
            <div className="text-sm">
              <p className="font-semibold text-[#122D52] dark:text-white">{returnTarget.bookTitle}</p>
              <p className="text-xs text-[#64748B] mt-0.5">{returnTarget.memberName} · {returnTarget.loanCode}</p>
            </div>
            <div>
              <Label>Kondisi Buku Saat Kembali</Label>
              <Select value={condition} onChange={(e) => setCondition(e.target.value)}>
                <option value="Baik">Baik</option>
                <option value="Rusak Ringan">Rusak Ringan</option>
                <option value="Rusak Berat">Rusak Berat (perlu perawatan)</option>
                <option value="Hilang">Hilang (stok tidak ditambah)</option>
              </Select>
              {(condition === 'Hilang' || condition === 'Rusak Berat') && (
                <p className="text-[11px] text-[#B85A08] dark:text-[#FDBA74] mt-1.5">
                  Perhatian: Stok eksemplar tersedia tidak akan ditambah otomatis agar jumlah koleksi fisik tetap akurat.
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2.5 pt-4 border-t border-[#EDF2F7] dark:border-[#1F2D45]">
              <Button variant="outline" onClick={() => setReturnTarget(null)}>Batal</Button>
              <Button onClick={handleReturn} disabled={submitting}>
                {submitting ? 'Memproses...' : 'Konfirmasi Pengembalian'}
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      <Dialog open={Boolean(receiptLoan)} onClose={() => setReceiptLoan(null)} title="Bukti Transaksi Perpustakaan" maxWidth="sm">
        {receiptLoan && (
          <div className="space-y-4">
            <div className="border border-[#E4EAF2] dark:border-[#1F2D45] rounded-xl p-5 space-y-2.5 text-xs bg-[#F7F9FC] dark:bg-[#0D1626]">
              <p className="font-bold text-sm text-[#122D52] dark:text-white">{settings.libraryName}</p>
              <p className="text-[#64748B] pb-2.5 border-b border-[#E4EAF2] dark:border-[#1F2D45]">{settings.schoolName}</p>
              <div className="flex justify-between pt-1"><span>Kode</span><span className="font-mono font-medium">{receiptLoan.loanCode}</span></div>
              <div className="flex justify-between"><span>Anggota</span><span>{receiptLoan.memberName}</span></div>
              <div className="flex justify-between"><span>Buku</span><span className="text-right max-w-[190px] font-medium">{receiptLoan.bookTitle}</span></div>
              <div className="flex justify-between"><span>Pinjam</span><span>{formatDateId(receiptLoan.loanDate)}</span></div>
              <div className="flex justify-between"><span>Jatuh Tempo</span><span>{formatDateId(receiptLoan.dueDate)}</span></div>
              <div className="flex justify-between"><span>Status</span><span className="capitalize">{receiptLoan.status}</span></div>
              <div className="flex justify-between font-bold text-[#122D52] dark:text-white pt-2.5 border-t border-[#E4EAF2] dark:border-[#1F2D45]">
                <span>Denda</span><span className="font-mono">{formatRupiah(receiptLoan.fineAmount || 0)}</span>
              </div>
            </div>
            <Button className="w-full no-print" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Cetak Bukti
            </Button>
          </div>
        )}
      </Dialog>
    </div>
  );
}
