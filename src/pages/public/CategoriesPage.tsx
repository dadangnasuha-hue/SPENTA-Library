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
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0E2342] dark:text-white tracking-tight">
          Kategori Koleksi
        </h1>
        <p className="text-sm text-[#5B6E87] dark:text-slate-400 mt-1.5">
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
                className="group text-left rounded-2xl border border-[#DCE5F2] dark:border-[#1B2C47] bg-white/95 dark:bg-[#0D172A]/90 p-6 shadow-[0_2px_10px_-4px_rgba(14,35,66,0.06)] hover:border-[#2563EB]/55 dark:hover:border-[#F28C28]/55 hover:shadow-[0_18px_36px_-18px_rgba(37,99,235,0.2)] card-lift cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-[#2563EB] dark:text-[#93C5FD]">DDC {cat.code}</span>
                  <span className="font-mono tabular-nums text-[#5B6E87] dark:text-slate-400">{count} judul</span>
                </div>
                <h2 className="font-display text-lg font-semibold text-[#0E2342] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-[#FDBA74] mt-3 transition-colors">
                  {cat.name}
                </h2>
                <p className="text-sm text-[#5B6E87] dark:text-slate-400 mt-1.5 leading-relaxed">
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
