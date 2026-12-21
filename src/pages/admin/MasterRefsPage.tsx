import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import {
  createCategory,
  createMasterRef,
  deleteCategory,
  deleteMasterRef,
} from '../../services/books/bookService';
import type { CategoryRecord, MasterRefRecord } from '../../types/library';
import { Button } from '../../components/common/Button';
import { Input, Label } from '../../components/common/FormControls';
import { SectionHeader, SurfaceCard, TableShell, tableHeadClass, tableRowClass } from '../../components/common/Surface';

interface MasterRefsPageProps {
  mode: 'categories' | 'authors' | 'publishers' | 'shelves';
  categories: CategoryRecord[];
  authors: MasterRefRecord[];
  publishers: MasterRefRecord[];
  shelves: MasterRefRecord[];
  onRefresh: () => Promise<void>;
}

export function MasterRefsPage({
  mode,
  categories,
  authors,
  publishers,
  shelves,
  onRefresh,
}: MasterRefsPageProps) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [extra1, setExtra1] = useState('');
  const [extra2, setExtra2] = useState('');
  const [saving, setSaving] = useState(false);

  const items =
    mode === 'categories' ? categories : mode === 'authors' ? authors : mode === 'publishers' ? publishers : shelves;

  const meta = {
    categories: { heading: 'Kategori Buku', desc: 'Klasifikasi koleksi berdasarkan kode DDC.', title: 'Tambah Kategori', nameLabel: 'Nama Kategori', e1Label: 'Kode DDC', e2Label: 'Deskripsi' },
    authors: { heading: 'Data Penulis', desc: 'Daftar penulis dan peneliti koleksi perpustakaan.', title: 'Tambah Penulis', nameLabel: 'Nama Penulis', e1Label: 'Biografi Singkat', e2Label: '' },
    publishers: { heading: 'Data Penerbit', desc: 'Daftar penerbit buku akademik dan literasi.', title: 'Tambah Penerbit', nameLabel: 'Nama Penerbit', e1Label: 'Kota', e2Label: '' },
    shelves: { heading: 'Data Rak', desc: 'Pemetaan lokasi fisik penyimpanan buku.', title: 'Tambah Rak', nameLabel: 'Nama Rak', e1Label: 'Kode Rak', e2Label: 'Zona / Lantai' },
  }[mode];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (mode === 'categories') {
        await createCategory(extra1 || '000', name, extra2);
      } else if (mode === 'authors') {
        await createMasterRef('authors', { name, bio: extra1 });
      } else if (mode === 'publishers') {
        await createMasterRef('publishers', { name, city: extra1 });
      } else {
        await createMasterRef('shelves', { name, code: extra1 || 'RAK', zone: extra2 || 'Lantai 1' });
      }
      setName('');
      setExtra1('');
      setExtra2('');
      await onRefresh();
      showToast('Data berhasil ditambahkan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan data.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, label: string) => {
    try {
      if (mode === 'categories') await deleteCategory(id, label);
      else await deleteMasterRef(mode, id, label);
      await onRefresh();
      showToast('Data telah dihapus.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus data.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader title={meta.heading} description={meta.desc} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard className="lg:col-span-4 p-6 h-fit">
          <h3 className="text-sm font-semibold text-[#122D52] dark:text-white mb-4">{meta.title}</h3>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <Label>{meta.nameLabel} *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            {meta.e1Label && (
              <div>
                <Label>{meta.e1Label}</Label>
                <Input value={extra1} onChange={(e) => setExtra1(e.target.value)} />
              </div>
            )}
            {meta.e2Label && (
              <div>
                <Label>{meta.e2Label}</Label>
                <Input value={extra2} onChange={(e) => setExtra2(e.target.value)} />
              </div>
            )}
            <Button type="submit" variant="solidAccent" className="w-full" disabled={saving}>
              <Plus className="h-4 w-4" /> {saving ? 'Menyimpan...' : 'Simpan Data'}
            </Button>
          </form>
        </SurfaceCard>

        <div className="lg:col-span-8">
          <TableShell>
            <table className="w-full text-sm">
              <thead className={tableHeadClass}>
                <tr>
                  <th className="text-left px-5 py-3.5">Nama</th>
                  <th className="text-left px-5 py-3.5">Keterangan</th>
                  <th className="text-right px-5 py-3.5">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45]">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-5 py-12 text-center text-xs text-[#64748B]">
                      Belum ada data tersimpan.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id} className={tableRowClass}>
                      <td className="px-5 py-3.5 font-semibold text-[#122D52] dark:text-white">
                        {item.name}
                        {item.isDemo ? <span className="text-[11px] font-semibold text-[#B85A08] dark:text-[#FDBA74] ml-2">DEMO</span> : null}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#64748B] dark:text-slate-400">
                        {'code' in item && item.code ? `${item.code} · ` : ''}
                        {'description' in item ? item.description : 'bio' in item ? item.bio : 'city' in item ? item.city : 'zone' in item ? item.zone : ''}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => handleDelete(item.id, item.name)}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg hover:bg-[#FEF2F2] dark:hover:bg-[#C92A37]/20 text-[#C92A37] cursor-pointer"
                          aria-label={`Hapus ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </TableShell>
        </div>
      </div>
    </div>
  );
}
