import { useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, FileUp, Pencil, Plus, QrCode, Search, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { bulkCreateMembers, createMember, deleteMember, updateMember, updateMemberStatus, type MemberInput } from '../../services/members/memberService';
import type { MemberRecord } from '../../types/library';
import { exportToCsv, exportToExcel } from '../../utils/format';
import {
  downloadMemberTemplateCsv,
  downloadMemberTemplateExcel,
  parseMemberImportFile,
  type MemberImportParseResult,
} from '../../utils/memberImport';
import { Button } from '../../components/common/Button';
import { ConfirmDialog, Dialog } from '../../components/common/Dialog';
import { Input, Label, Select } from '../../components/common/FormControls';
import { SectionHeader, SurfaceCard, TableShell, tableHeadClass, tableRowClass } from '../../components/common/Surface';

interface MembersManagePageProps {
  members: MemberRecord[];
  onRefresh: () => Promise<void>;
}

const EMPTY_MEMBER: MemberInput = {
  memberCode: '',
  fullName: '',
  identityNumber: '',
  memberType: 'siswa',
  className: '',
  gender: 'L',
  email: '',
  phone: '',
  address: '',
  status: 'active',
  maxLoanLimit: 3,
};

export function MembersManagePage({ members, onRefresh }: MembersManagePageProps) {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const canEdit = profile?.role === 'super_admin' || profile?.role === 'admin_perpus';

  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MemberRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MemberRecord | null>(null);
  const [qrMember, setQrMember] = useState<MemberRecord | null>(null);
  const [form, setForm] = useState<MemberInput>(EMPTY_MEMBER);
  const [saving, setSaving] = useState(false);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [parseResult, setParseResult] = useState<MemberImportParseResult | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const existingCodes = useMemo(() => new Set(members.map((m) => m.memberCode)), [members]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) =>
      `${m.memberCode} ${m.fullName} ${m.identityNumber || ''} ${m.className || ''}`.toLowerCase().includes(q)
    );
  }, [members, query]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_MEMBER);
    setModalOpen(true);
  };

  const openEdit = (m: MemberRecord) => {
    setEditing(m);
    setForm({
      memberCode: m.memberCode,
      userId: m.userId || '',
      fullName: m.fullName,
      identityNumber: m.identityNumber || '',
      memberType: m.memberType,
      className: m.className || '',
      gender: m.gender,
      email: m.email || '',
      phone: m.phone || '',
      address: m.address || '',
      status: m.status,
      maxLoanLimit: m.maxLoanLimit || 3,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.memberCode.trim() || !form.fullName.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateMember(editing.id, form);
        showToast('Data anggota berhasil diperbarui.', 'success');
      } else {
        await createMember(form);
        showToast('Anggota baru berhasil didaftarkan.', 'success');
      }
      setModalOpen(false);
      setEditing(null);
      setForm(EMPTY_MEMBER);
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan data anggota.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMember(deleteTarget.id, deleteTarget.fullName);
      setDeleteTarget(null);
      await onRefresh();
      showToast('Anggota dihapus.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus anggota.', 'error');
    }
  };

  const handleExport = () => {
    exportToCsv(
      'anggota-spenta',
      ['Kode Anggota', 'Nama', 'NIS/NIP', 'Jenis', 'Kelas/Mapel', 'Email', 'HP', 'Batas Pinjam', 'Status'],
      filtered.map((m) => [
        m.memberCode,
        m.fullName,
        m.identityNumber || '',
        m.memberType,
        m.className || '',
        m.email || '',
        m.phone || '',
        m.maxLoanLimit || 3,
        m.status,
      ])
    );
  };

  const handleExportExcel = () => {
    exportToExcel(
      'anggota-spenta',
      'Data Anggota',
      ['Kode Anggota', 'Nama', 'NIS/NIP', 'Jenis', 'Kelas/Mapel', 'Email', 'HP', 'Batas Pinjam', 'Status'],
      filtered.map((m) => [
        m.memberCode,
        m.fullName,
        m.identityNumber || '',
        m.memberType,
        m.className || '',
        m.email || '',
        m.phone || '',
        m.maxLoanLimit || 3,
        m.status,
      ])
    );
  };

  const resetUploadState = () => {
    setParseResult(null);
    setUploadError('');
    setIsDragging(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openUploadModal = () => {
    resetUploadState();
    setUploadOpen(true);
  };

  const handleFileSelected = async (file?: File | null) => {
    if (!file) return;
    setParsing(true);
    setUploadError('');
    setParseResult(null);
    try {
      const result = await parseMemberImportFile(file, existingCodes);
      setParseResult(result);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal membaca file.');
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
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
      showToast('Tidak ada baris data valid baru untuk diimpor.', 'info');
      return;
    }
    setImporting(true);
    try {
      const { created, skipped } = await bulkCreateMembers(readyInputs, existingCodes);
      showToast(
        skipped > 0
          ? `${created} anggota berhasil diimpor (${skipped} dilewati).`
          : `${created} anggota berhasil diimpor.`,
        'success'
      );
      setUploadOpen(false);
      resetUploadState();
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengimpor data anggota.', 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Data Anggota"
        description={`Terdaftar ${members.length} anggota perpustakaan lengkap dengan kartu QR Code.`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExportExcel}>
              <FileSpreadsheet className="h-4 w-4" /> Excel
            </Button>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4" /> CSV
            </Button>
            {canEdit && (
              <>
                <Button variant="outline" size="sm" onClick={openUploadModal}>
                  <Upload className="h-4 w-4" /> Upload Data
                </Button>
                <Button variant="solidAccent" size="sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" /> Tambah Anggota
                </Button>
              </>
            )}
          </>
        }
      />

      <SurfaceCard className="p-4">
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-[#8A98AC] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari kode, nama, NIS/NIP..." className="pl-10" />
        </div>
      </SurfaceCard>

      <TableShell>
        <table className="w-full text-sm">
          <thead className={tableHeadClass}>
            <tr>
              <th className="text-left px-5 py-3.5">ID Anggota</th>
              <th className="text-left px-5 py-3.5">Nama Lengkap</th>
              <th className="text-left px-5 py-3.5">Jenis · Kelas</th>
              <th className="text-left px-5 py-3.5">Status</th>
              <th className="text-right px-5 py-3.5">Kartu & Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-xs text-[#64748B]">
                  Belum ada data anggota.
                </td>
              </tr>
            ) : (
              filtered.map((m) => (
                <tr key={m.id} className={tableRowClass}>
                  <td className="px-5 py-3.5 font-mono text-xs text-[#42546A] dark:text-slate-300">{m.memberCode}</td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#122D52] dark:text-white">{m.fullName}</p>
                    <p className="text-xs text-[#64748B] font-mono mt-0.5">{m.identityNumber || '-'}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs capitalize text-[#42546A] dark:text-slate-300">{m.memberType} · {m.className || '-'}</td>
                  <td className="px-5 py-3.5 text-xs">
                    {canEdit ? (
                      <select
                        value={m.status}
                        onChange={async (e) => {
                          try {
                            await updateMemberStatus(m.id, e.target.value as MemberRecord['status'], m.fullName);
                            await onRefresh();
                            showToast('Status anggota diperbarui.', 'success');
                          } catch (err) {
                            showToast(err instanceof Error ? err.message : 'Gagal mengubah status.', 'error');
                          }
                        }}
                        className="rounded-lg border border-[#D7E0EC] dark:border-[#24344F] bg-white dark:bg-[#0D1626] px-2.5 py-1.5 text-xs cursor-pointer"
                      >
                        <option value="active">Aktif</option>
                        <option value="inactive">Nonaktif</option>
                        <option value="suspended">Ditangguhkan</option>
                      </select>
                    ) : (
                      m.status
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <button
                      onClick={() => setQrMember(m)}
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg hover:bg-[#FFF4E5] dark:hover:bg-[#F28C28]/15 text-[#B85A08] dark:text-[#FDBA74] cursor-pointer"
                      aria-label="Cetak Kartu Anggota QR"
                    >
                      <QrCode className="h-4 w-4" />
                    </button>
                    {canEdit && (
                      <>
                        <button
                          onClick={() => openEdit(m)}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg hover:bg-[#EDF2F7] dark:hover:bg-[#1B2942] text-[#42546A] dark:text-slate-300 ml-1 cursor-pointer"
                          aria-label={`Edit ${m.fullName}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(m)}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg hover:bg-[#FEF2F2] dark:hover:bg-[#C92A37]/20 text-[#C92A37] ml-1 cursor-pointer"
                          aria-label={`Hapus ${m.fullName}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </TableShell>

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Data Anggota' : 'Registrasi Anggota Baru'}
        maxWidth="xl"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Kode Anggota *</Label>
            <Input
              value={form.memberCode}
              onChange={(e) => setForm({ ...form, memberCode: e.target.value })}
              placeholder="SPENTA-2026-010"
              disabled={Boolean(editing)}
              required
            />
          </div>
          <div>
            <Label>Nama Lengkap *</Label>
            <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          </div>
          <div>
            <Label>NIS / NISN / NIP</Label>
            <Input value={form.identityNumber || ''} onChange={(e) => setForm({ ...form, identityNumber: e.target.value })} />
          </div>
          <div>
            <Label>Jenis Anggota</Label>
            <Select value={form.memberType} onChange={(e) => setForm({ ...form, memberType: e.target.value as MemberInput['memberType'] })}>
              <option value="siswa">Siswa</option>
              <option value="guru">Guru</option>
              <option value="pegawai">Pegawai</option>
            </Select>
          </div>
          <div>
            <Label>Kelas / Jabatan</Label>
            <Input value={form.className || ''} onChange={(e) => setForm({ ...form, className: e.target.value })} placeholder="VII-A / Mapel IPS" />
          </div>
          <div>
            <Label>Jenis Kelamin</Label>
            <Select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as 'L' | 'P' })}>
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </Select>
          </div>
          <div>
            <Label>Email</Label>
            <Input type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <Label>Nomor HP</Label>
            <Input value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <Label>Batas Pinjam Buku</Label>
            <Input
              type="number"
              min={1}
              max={20}
              value={form.maxLoanLimit || 3}
              onChange={(e) => setForm({ ...form, maxLoanLimit: Number(e.target.value) })}
            />
          </div>
          <div>
            <Label>UID Akun Google (opsional)</Label>
            <Input
              value={form.userId || ''}
              onChange={(e) => setForm({ ...form, userId: e.target.value })}
              placeholder="Hubungkan ke riwayat profil"
            />
          </div>
          <div className="sm:col-span-2">
            <Label>Alamat</Label>
            <Input value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Alamat tempat tinggal" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2.5 pt-4 border-t border-[#EDF2F7] dark:border-[#1F2D45]">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Daftarkan'}</Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Anggota"
        message={`Apakah Anda yakin ingin menghapus "${deleteTarget?.fullName}"? Tindakan ini tidak dapat dibatalkan.`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <Dialog open={Boolean(qrMember)} onClose={() => setQrMember(null)} title="Kartu Anggota Digital" maxWidth="sm">
        {qrMember && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#0F2647] text-white p-7 text-center border border-[#235D9C]/40">
              <p className="text-[11px] uppercase tracking-[0.08em] text-white/65">SMP Negeri 3 Kota Cirebon</p>
              <p className="text-base font-bold mt-0.5">SPENTA LIBRARY DIGITAL</p>
              <div className="my-5 inline-block rounded-xl bg-white p-3.5 shadow-sm">
                <QRCodeSVG value={`SPENTA-MEMBER:${qrMember.memberCode}`} size={136} />
              </div>
              <p className="text-lg font-bold">{qrMember.fullName}</p>
              <p className="text-xs font-mono text-[#FDBA74] mt-0.5">{qrMember.memberCode}</p>
              <p className="text-xs text-white/75 mt-1 capitalize">{qrMember.memberType} · {qrMember.className || '-'}</p>
            </div>
            <Button className="w-full no-print" onClick={() => window.print()}>
              Cetak Kartu Anggota
            </Button>
          </div>
        )}
      </Dialog>
      <Dialog
        open={uploadOpen}
        onClose={() => {
          if (importing) return;
          setUploadOpen(false);
          resetUploadState();
        }}
        title="Upload Data Anggota"
        maxWidth="xl"
      >
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#E4EAF2] dark:border-[#1F2D45] bg-[#F7F9FC] dark:bg-[#0D1626] p-4">
            <div className="text-xs text-[#42546A] dark:text-slate-300 leading-relaxed">
              <p className="font-semibold text-[#122D52] dark:text-white">Format yang didukung: .xlsx, .csv, atau .xls (ekspor aplikasi)</p>
              <p className="mt-0.5 text-[#64748B] dark:text-slate-400">
                Maksimal 500 baris per unggahan (5 MB). Kolom wajib: <span className="font-medium text-[#122D52] dark:text-slate-200">Nama Lengkap</span> dan <span className="font-medium text-[#122D52] dark:text-slate-200">Kode Anggota</span> (atau NIS/NIP).
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="outline" size="sm" onClick={downloadMemberTemplateExcel}>
                <FileSpreadsheet className="h-3.5 w-3.5" /> Template Excel
              </Button>
              <Button variant="outline" size="sm" onClick={downloadMemberTemplateCsv}>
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
              void handleFileSelected(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer ${
              isDragging
                ? 'border-[#F28C28] bg-[#FFF4E5]/70 dark:bg-[#F28C28]/10'
                : 'border-[#CBD5E1] dark:border-[#24344F] hover:border-[#235D9C] dark:hover:border-[#F28C28]/60 bg-white dark:bg-[#0D1626]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.csv,.tsv,.xls"
              className="hidden"
              onChange={(e) => void handleFileSelected(e.target.files?.[0])}
            />
            <div className="h-11 w-11 rounded-xl bg-[#FFF4E5] dark:bg-[#F28C28]/15 text-[#B85A08] dark:text-[#FDBA74] flex items-center justify-center mx-auto mb-3">
              <FileUp className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-[#122D52] dark:text-white">
              {parsing ? 'Membaca file...' : parseResult ? `File terpilih: ${parseResult.fileName}` : 'Klik untuk memilih file atau seret ke sini'}
            </p>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
              {parseResult ? 'Klik lagi untuk mengganti file lain.' : 'Kode anggota ganda atau yang sudah terdaftar otomatis dilewati.'}
            </p>
          </div>

          {uploadError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] dark:border-[#C92A37]/40 bg-[#FEF2F2] dark:bg-[#C92A37]/15 px-4 py-3 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{uploadError}</span>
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
                      <th className="text-left px-3 py-2.5 font-semibold">Nama Lengkap</th>
                      <th className="text-left px-3 py-2.5 font-semibold">Jenis · Kelas</th>
                      <th className="text-left px-3 py-2.5 font-semibold">Validasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45] bg-white dark:bg-[#111A2C]">
                    {parseResult.rows.slice(0, 100).map((row) => (
                      <tr key={`${row.rowNumber}-${row.data.memberCode}`}>
                        <td className="px-3 py-2 font-mono text-[#64748B]">{row.rowNumber}</td>
                        <td className="px-3 py-2 font-mono text-[#122D52] dark:text-slate-200">{row.data.memberCode || '-'}</td>
                        <td className="px-3 py-2 font-medium text-[#122D52] dark:text-white">{row.data.fullName || '-'}</td>
                        <td className="px-3 py-2 capitalize text-[#42546A] dark:text-slate-300">
                          {row.data.memberType} · {row.data.className || '-'}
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
                setUploadOpen(false);
                resetUploadState();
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
                  ? `Impor ${importSummary.ready} Anggota`
                  : 'Impor Data'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
