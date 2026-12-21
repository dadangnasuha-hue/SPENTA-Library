import { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download, FileSpreadsheet, Pencil, Plus, QrCode, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { createMember, deleteMember, updateMember, updateMemberStatus, type MemberInput } from '../../services/members/memberService';
import type { MemberRecord } from '../../types/library';
import { exportToCsv, exportToExcel } from '../../utils/format';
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
              <Button variant="solidAccent" size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Tambah Anggota
              </Button>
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
    </div>
  );
}
