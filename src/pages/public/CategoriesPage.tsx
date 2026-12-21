import { FolderTree } from 'lucide-react';
import type { BookRecord, CategoryRecord } from '../../types/library';
import { EmptyState } from '../../components/common/Feedback';

interface CategoriesPageProps {
  categories: CategoryRecord[];
  books: BookRecord[];
  onSelectCategory: (name: string) => void;
}

export function CategoriesPage({ categories, books, onSelectCategory }: CategoriesPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#122D52] dark:text-white tracking-tight">Kategori Koleksi</h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1.5">
          Klasifikasi koleksi buku berdasarkan nomor kelas DDC dan kurikulum SMP.
        </p>
      </div>

      {categories.length === 0 ? (
        <EmptyState
          icon={<FolderTree className="h-5 w-5" />}
          title="Belum Ada Kategori"
          description="Kategori buku akan tampil setelah ditambahkan oleh administrator melalui panel master data."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => {
            const count = books.filter((b) => b.categoryName === cat.name).length;
            return (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.name)}
                className="group text-left rounded-2xl border border-[#E4EAF2] dark:border-[#1F2D45] bg-white dark:bg-[#111A2C] p-6 shadow-[0_1px_2px_rgba(18,45,82,0.04)] hover:border-[#F28C28]/60 hover:shadow-[0_12px_28px_-14px_rgba(18,45,82,0.14)] transition-all duration-150 cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-[#B85A08] dark:text-[#FDBA74]">DDC {cat.code}</span>
                  <span className="tabular-nums text-[#64748B] dark:text-slate-400">{count} judul</span>
                </div>
                <h2 className="text-lg font-semibold text-[#122D52] dark:text-white group-hover:text-[#235D9C] dark:group-hover:text-[#FDBA74] mt-3 transition-colors">
                  {cat.name}
                </h2>
                <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1.5 leading-relaxed">
                  {cat.description || 'Klik untuk menelusuri buku dalam kategori ini.'}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
