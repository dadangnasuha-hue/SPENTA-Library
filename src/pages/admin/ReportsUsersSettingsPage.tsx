import { useEffect, useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Printer, Save } from 'lucide-react';
import { ROLE_META, isBootstrapAdminEmail } from '../../constants/library';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { saveLibrarySettings } from '../../services/loans/loanService';
import { updateUserRole } from '../../services/members/memberService';
import type {
  BookRecord,
  LibrarySettings,
  LoanRecord,
  MemberRecord,
  UserProfile,
  UserRole,
} from '../../types/library';
import { exportToCsv, exportToExcel, formatDateId, formatRupiah, toDate } from '../../utils/format';
import { Button } from '../../components/common/Button';
import { Input, Label, Select } from '../../components/common/FormControls';
import { SectionHeader, SurfaceCard, TableShell, tableHeadClass, tableRowClass } from '../../components/common/Surface';

interface ReportsUsersSettingsPageProps {
  mode: 'reports' | 'users' | 'settings';
  books: BookRecord[];
  members: MemberRecord[];
  loans: LoanRecord[];
  users: UserProfile[];
  settings: LibrarySettings;
  onRefresh: () => Promise<void>;
}

const ALL_ROLES: UserRole[] = ['super_admin', 'admin_perpus', 'petugas', 'kepala_perpus', 'siswa', 'guru_pegawai'];

export function ReportsUsersSettingsPage({
  mode,
  books,
  members,
  loans,
  users,
  settings,
  onRefresh,
}: ReportsUsersSettingsPageProps) {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [reportType, setReportType] = useState<'loans' | 'books' | 'members'>('loans');
  const [loanStatusFilter, setLoanStatusFilter] = useState<'all' | 'borrowed' | 'returned' | 'overdue'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [formSettings, setFormSettings] = useState<LibrarySettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFormSettings(settings);
  }, [settings]);

  const filteredLoans = useMemo(() => {
    const now = Date.now();
    return loans.filter((l) => {
      const due = toDate(l.dueDate);
      const loanD = toDate(l.loanDate);
      const isOverdue = l.status !== 'returned' && due && due.getTime() < now;
      if (loanStatusFilter === 'borrowed' && l.status === 'returned') return false;
      if (loanStatusFilter === 'returned' && l.status !== 'returned') return false;
      if (loanStatusFilter === 'overdue' && !isOverdue) return false;
      if (dateFrom && loanD && loanD < new Date(`${dateFrom}T00:00:00`)) return false;
      if (dateTo && loanD && loanD > new Date(`${dateTo}T23:59:59`)) return false;
      return true;
    });
  }, [loans, loanStatusFilter, dateFrom, dateTo]);

  if (mode === 'users') {
    return (
      <div className="space-y-6">
        <SectionHeader
          title="Manajemen User & Role RBAC"
          description="Atur hak akses akun Google yang telah terdaftar pada SPENTA LIBRARY DIGITAL."
        />
        <TableShell>
          <table className="w-full text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className="text-left px-5 py-3.5">Pengguna</th>
                <th className="text-left px-5 py-3.5">Email</th>
                <th className="text-left px-5 py-3.5">Role RBAC</th>
                <th className="text-left px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45]">
              {users.length === 0 ? (
                <tr><td colSpan={4} className="px-5 py-12 text-center text-xs text-[#64748B]">Belum ada akun terdaftar.</td></tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.uid === profile?.uid;
                  const isBootstrap = isBootstrapAdminEmail(u.email);
                  return (
                    <tr key={u.uid} className={tableRowClass}>
                      <td className="px-5 py-3.5 font-semibold text-[#122D52] dark:text-white">
                        {u.displayName}
                        {isSelf ? <span className="ml-2 text-[11px] font-medium text-[#B85A08]">(Anda)</span> : null}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#42546A] dark:text-slate-300">{u.email}</td>
                      <td className="px-5 py-3.5">
                        <Select
                          value={u.role}
                          disabled={isBootstrap}
                          onChange={async (e) => {
                            try {
                              await updateUserRole(u.uid, e.target.value as UserRole, u.status);
                              await onRefresh();
                              showToast(`Role ${u.displayName} diperbarui.`, 'success');
                            } catch (err) {
                              showToast(err instanceof Error ? err.message : 'Gagal memperbarui role.', 'error');
                            }
                          }}
                          className="h-9 text-xs max-w-[200px]"
                        >
                          {ALL_ROLES.map((r) => (
                            <option key={r} value={r}>{ROLE_META[r].label}</option>
                          ))}
                        </Select>
                      </td>
                      <td className="px-5 py-3.5">
                        <Select
                          value={u.status}
                          disabled={isSelf || isBootstrap}
                          onChange={async (e) => {
                            try {
                              await updateUserRole(u.uid, u.role, e.target.value as 'active' | 'inactive');
                              await onRefresh();
                              showToast(`Status ${u.displayName} diperbarui.`, 'success');
                            } catch (err) {
                              showToast(err instanceof Error ? err.message : 'Gagal memperbarui status.', 'error');
                            }
                          }}
                          className="h-9 text-xs max-w-[130px]"
                        >
                          <option value="active">Aktif</option>
                          <option value="inactive">Nonaktif</option>
                        </Select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </TableShell>
      </div>
    );
  }

  if (mode === 'settings') {
    const handleSave = async (e: React.FormEvent) => {
      e.preventDefault();
      setSaving(true);
      try {
        await saveLibrarySettings(formSettings);
        await onRefresh();
        showToast('Pengaturan perpustakaan berhasil disimpan.', 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.', 'error');
      } finally {
        setSaving(false);
      }
    };

    return (
      <div className="space-y-6">
        <SectionHeader
          title="Pengaturan Aplikasi"
          description="Konfigurasi identitas perpustakaan, lama peminjaman, dan ketentuan denda."
        />
        <SurfaceCard className="max-w-2xl p-6 sm:p-8">
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Label>Nama Aplikasi Perpustakaan</Label>
                <Input value={formSettings.libraryName} onChange={(e) => setFormSettings({ ...formSettings, libraryName: e.target.value })} required />
              </div>
              <div>
                <Label>Nama Sekolah</Label>
                <Input value={formSettings.schoolName} onChange={(e) => setFormSettings({ ...formSettings, schoolName: e.target.value })} />
              </div>
              <div>
                <Label>Tagline</Label>
                <Input value={formSettings.tagline} onChange={(e) => setFormSettings({ ...formSettings, tagline: e.target.value })} />
              </div>
              <div>
                <Label>Lama Peminjaman (hari)</Label>
                <Input type="number" min={1} max={90} value={formSettings.loanDurationDays} onChange={(e) => setFormSettings({ ...formSettings, loanDurationDays: Number(e.target.value) })} required />
              </div>
              <div>
                <Label>Batas Buku per Anggota</Label>
                <Input type="number" min={1} max={20} value={formSettings.maxBooksPerMember} onChange={(e) => setFormSettings({ ...formSettings, maxBooksPerMember: Number(e.target.value) })} required />
              </div>
              <div>
                <Label>Denda per Hari (Rp)</Label>
                <Input type="number" min={0} value={formSettings.finePerDay} onChange={(e) => setFormSettings({ ...formSettings, finePerDay: Number(e.target.value) })} required />
              </div>
              <div>
                <Label>Jam Layanan</Label>
                <Input value={formSettings.openHours} onChange={(e) => setFormSettings({ ...formSettings, openHours: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <Label>Alamat Perpustakaan</Label>
                <Input value={formSettings.address} onChange={(e) => setFormSettings({ ...formSettings, address: e.target.value })} />
              </div>
            </div>
            <div className="pt-4 border-t border-[#EDF2F7] dark:border-[#1F2D45]">
              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" /> {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
              </Button>
            </div>
          </form>
        </SurfaceCard>
      </div>
    );
  }

  const getExportData = () => {
    if (reportType === 'loans') {
      return {
        filename: 'laporan-peminjaman',
        sheet: 'Peminjaman',
        headers: ['Kode', 'Anggota', 'Buku', 'Tgl Pinjam', 'Jatuh Tempo', 'Status', 'Denda'],
        rows: filteredLoans.map((l) => [l.loanCode, l.memberName, l.bookTitle, formatDateId(l.loanDate), formatDateId(l.dueDate), l.status, l.fineAmount || 0]),
      };
    }
    if (reportType === 'books') {
      return {
        filename: 'laporan-koleksi-buku',
        sheet: 'Koleksi Buku',
        headers: ['Kode', 'Judul', 'Penulis', 'Kategori', 'Total', 'Tersedia', 'Dipinjam'],
        rows: books.map((b) => [b.bookCode, b.title, b.author, b.categoryName, b.totalCopies, b.availableCopies, b.borrowCount || 0]),
      };
    }
    return {
      filename: 'laporan-anggota',
      sheet: 'Anggota',
      headers: ['Kode', 'Nama', 'Jenis', 'Kelas', 'Status'],
      rows: members.map((m) => [m.memberCode, m.fullName, m.memberType, m.className || '', m.status]),
    };
  };

  const handleExportCsv = () => {
    const d = getExportData();
    exportToCsv(d.filename, d.headers, d.rows);
  };

  const handleExportExcel = () => {
    const d = getExportData();
    exportToExcel(d.filename, d.sheet, d.headers, d.rows);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Laporan Perpustakaan"
        description="Ekspor data sirkulasi, koleksi, maupun keanggotaan ke Excel (.xls), CSV, atau cetak sebagai PDF."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExportExcel}>
              <FileSpreadsheet className="h-4 w-4" /> Excel (.xls)
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-4 w-4" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Cetak / PDF
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#111A2C] border border-[#E4EAF2] dark:border-[#1F2D45] rounded-xl w-fit">
          {([
            { id: 'loans', label: 'Peminjaman' },
            { id: 'books', label: 'Koleksi Buku' },
            { id: 'members', label: 'Anggota' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setReportType(tab.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer transition-all ${
                reportType === tab.id
                  ? 'bg-[#122D52] text-white dark:bg-[#F28C28] dark:text-[#0B1C33] font-semibold'
                  : 'text-[#52657C] dark:text-slate-400 hover:text-[#122D52] dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {reportType === 'loans' && (
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={loanStatusFilter}
              onChange={(e) => setLoanStatusFilter(e.target.value as typeof loanStatusFilter)}
              className="h-9 text-xs w-36"
            >
              <option value="all">Semua Status</option>
              <option value="borrowed">Dipinjam</option>
              <option value="overdue">Terlambat</option>
              <option value="returned">Kembali</option>
            </Select>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-9 text-xs w-36"
              aria-label="Dari tanggal"
            />
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-9 text-xs w-36"
              aria-label="Sampai tanggal"
            />
          </div>
        )}
      </div>

      <SurfaceCard className="p-6 overflow-x-auto print-surface">
        <div className="mb-5 pb-4 border-b border-[#E4EAF2] dark:border-[#1F2D45]">
          <h3 className="text-base font-bold text-[#122D52] dark:text-white">
            Laporan {reportType === 'loans' ? 'Sirkulasi Peminjaman' : reportType === 'books' ? 'Koleksi Buku' : 'Keanggotaan'}
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">{settings.libraryName} · {settings.schoolName}</p>
        </div>

        {reportType === 'loans' && (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E4EAF2] dark:border-[#1F2D45] text-[#64748B] uppercase tracking-[0.04em]">
                <th className="text-left py-2.5">Kode</th>
                <th className="text-left py-2.5">Anggota</th>
                <th className="text-left py-2.5">Buku</th>
                <th className="text-left py-2.5">Jatuh Tempo</th>
                <th className="text-left py-2.5">Status</th>
                <th className="text-right py-2.5">Denda</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45]">
              {filteredLoans.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-[#64748B]">Tidak ada transaksi sesuai filter.</td></tr>
              ) : (
                filteredLoans.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 font-mono">{l.loanCode}</td>
                    <td className="py-2.5">{l.memberName}</td>
                    <td className="py-2.5 font-medium">{l.bookTitle}</td>
                    <td className="py-2.5 tabular-nums">{formatDateId(l.dueDate)}</td>
                    <td className="py-2.5 capitalize">{l.status}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums">{formatRupiah(l.fineAmount || 0)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {reportType === 'books' && (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E4EAF2] dark:border-[#1F2D45] text-[#64748B] uppercase tracking-[0.04em]">
                <th className="text-left py-2.5">Kode</th>
                <th className="text-left py-2.5">Judul</th>
                <th className="text-left py-2.5">Kategori</th>
                <th className="text-right py-2.5">Total</th>
                <th className="text-right py-2.5">Tersedia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45]">
              {books.map((b) => (
                <tr key={b.id}>
                  <td className="py-2.5 font-mono">{b.bookCode}</td>
                  <td className="py-2.5 font-medium">{b.title}</td>
                  <td className="py-2.5">{b.categoryName}</td>
                  <td className="py-2.5 text-right tabular-nums">{b.totalCopies}</td>
                  <td className="py-2.5 text-right tabular-nums">{b.availableCopies}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {reportType === 'members' && (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E4EAF2] dark:border-[#1F2D45] text-[#64748B] uppercase tracking-[0.04em]">
                <th className="text-left py-2.5">ID Anggota</th>
                <th className="text-left py-2.5">Nama</th>
                <th className="text-left py-2.5">Jenis</th>
                <th className="text-left py-2.5">Kelas</th>
                <th className="text-left py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45]">
              {members.map((m) => (
                <tr key={m.id}>
                  <td className="py-2.5 font-mono">{m.memberCode}</td>
                  <td className="py-2.5 font-medium">{m.fullName}</td>
                  <td className="py-2.5 capitalize">{m.memberType}</td>
                  <td className="py-2.5">{m.className || '-'}</td>
                  <td className="py-2.5 capitalize">{m.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SurfaceCard>
    </div>
  );
}
