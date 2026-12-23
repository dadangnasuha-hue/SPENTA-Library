import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Database,
  Printer,
  Users,
} from 'lucide-react';
import type {
  ActivityLogRecord,
  AdminRoute,
  BookRecord,
  EbookRecord,
  LoanRecord,
  MemberRecord,
} from '../../types/library';
import { formatDateId, formatDateTimeId, toDate } from '../../utils/format';
import { Button } from '../../components/common/Button';
import { SectionHeader, SurfaceCard, tableHeadClass, tableRowClass } from '../../components/common/Surface';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { seedDemoLibraryData } from '../../services/reports/seedDemoService';

interface AdminDashboardPageProps {
  books: BookRecord[];
  members: MemberRecord[];
  loans: LoanRecord[];
  ebooks: EbookRecord[];
  activityLogs: ActivityLogRecord[];
  onRefreshAll: () => Promise<void>;
  onNavigate: (route: AdminRoute) => void;
}

const CHART_COLORS = ['#2563EB', '#0E2342', '#F28C28', '#0F766E', '#7B8EA8'];

export function AdminDashboardPage({
  books,
  members,
  loans,
  ebooks,
  activityLogs,
  onRefreshAll,
  onNavigate,
}: AdminDashboardPageProps) {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [seeding, setSeeding] = useState(false);

  const canSeed = profile?.role === 'super_admin' || profile?.role === 'admin_perpus';

  const stats = useMemo(() => {
    const totalCopies = books.reduce((s, b) => s + (b.totalCopies || 0), 0);
    const availableCopies = books.reduce((s, b) => s + (b.availableCopies || 0), 0);
    const activeLoans = loans.filter((l) => l.status !== 'returned').length;
    const now = new Date();
    const overdueCount = loans.filter((l) => {
      if (l.status === 'returned') return false;
      const d = toDate(l.dueDate);
      return d ? d.getTime() < now.getTime() : false;
    }).length;
    const students = members.filter((m) => m.memberType === 'siswa').length;
    const teachers = members.filter((m) => m.memberType === 'guru' || m.memberType === 'pegawai').length;
    const thisMonthLoans = loans.filter((l) => {
      const d = toDate(l.loanDate);
      return d && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
    return {
      totalBooks: books.length,
      totalCopies,
      availableCopies,
      borrowedCopies: Math.max(0, totalCopies - availableCopies),
      activeLoans,
      overdueCount,
      totalMembers: members.length,
      students,
      teachers,
      totalEbooks: ebooks.length,
      thisMonthLoans,
    };
  }, [books, members, loans, ebooks]);

  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of books) {
      map.set(b.categoryName, (map.get(b.categoryName) || 0) + (b.totalCopies || 1));
    }
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [books]);

  const popularData = useMemo(() => {
    return [...books]
      .sort((a, b) => (b.borrowCount || 0) - (a.borrowCount || 0))
      .slice(0, 5)
      .map((b) => ({
        title: b.title.length > 20 ? `${b.title.slice(0, 20)}...` : b.title,
        pinjam: b.borrowCount || 0,
      }));
  }, [books]);

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      await seedDemoLibraryData();
      await onRefreshAll();
      showToast('Data awal berlabel DEMO berhasil dimuat ke Firestore.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat data demo.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const kpiCards = [
    {
      label: 'Judul Koleksi',
      value: stats.totalBooks,
      sub: `${stats.totalCopies} total eksemplar`,
      icon: <BookOpen className="h-4 w-4" />,
      iconBg: 'bg-[#EEF3F9] text-[#122D52] dark:bg-[#1B2942] dark:text-white',
    },
    {
      label: 'Buku Tersedia',
      value: stats.availableCopies,
      sub: `${stats.borrowedCopies} sedang dipinjam`,
      icon: <CheckCircle2 className="h-4 w-4" />,
      iconBg: 'bg-[#ECFDF5] text-[#12805C] dark:bg-[#12805C]/20 dark:text-[#4ade80]',
    },
    {
      label: 'Total Anggota',
      value: stats.totalMembers,
      sub: `${stats.students} siswa · ${stats.teachers} guru/pegawai`,
      icon: <Users className="h-4 w-4" />,
      iconBg: 'bg-[#EEF3F9] text-[#235D9C] dark:bg-[#235D9C]/20 dark:text-[#93c5fd]',
    },
    {
      label: 'E-Book Digital',
      value: stats.totalEbooks,
      sub: `${stats.thisMonthLoans} transaksi bulan ini`,
      icon: <BookMarked className="h-4 w-4" />,
      iconBg: 'bg-[#FFF4E5] text-[#B85A08] dark:bg-[#F28C28]/15 dark:text-[#FDBA74]',
    },
    {
      label: 'Pinjaman Aktif',
      value: stats.activeLoans,
      sub: 'Belum dikembalikan',
      icon: <ArrowLeftRight className="h-4 w-4" />,
      iconBg: 'bg-[#FFF4E5] text-[#B85A08] dark:bg-[#F28C28]/15 dark:text-[#FDBA74]',
    },
    {
      label: 'Keterlambatan',
      value: stats.overdueCount,
      sub: 'Melewati jatuh tempo',
      icon: <AlertTriangle className="h-4 w-4" />,
      iconBg:
        stats.overdueCount > 0
          ? 'bg-[#FEF2F2] text-[#C92A37] dark:bg-[#C92A37]/20 dark:text-[#fca5a5]'
          : 'bg-[#F1F5F9] text-[#64748B] dark:bg-[#1B2942] dark:text-slate-400',
    },
  ];

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Ringkasan Perpustakaan"
        description="Statistik operasional real-time yang dihitung langsung dari Cloud Firestore."
        actions={
          <>
            {canSeed && books.length === 0 && (
              <Button variant="solidAccent" size="sm" onClick={handleSeedDemo} disabled={seeding}>
                <Database className="h-4 w-4" />
                {seeding ? 'Memuat...' : 'Muat Data DEMO'}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Cetak Ringkasan
            </Button>
          </>
        }
      />

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {kpiCards.map((k) => (
          <SurfaceCard key={k.label} className="p-5 sm:p-6 card-lift hover:border-[#2563EB]/45 dark:hover:border-[#F28C28]/45">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-[#5B6E87] dark:text-slate-400">{k.label}</p>
              <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${k.iconBg}`}>
                {k.icon}
              </div>
            </div>
            <p className="font-display text-3xl font-bold text-[#0E2342] dark:text-white tracking-tight mt-3 tabular-nums">
              {k.value}
            </p>
            <p className="text-xs text-[#5B6E87] dark:text-slate-400 mt-1.5 tabular-nums">{k.sub}</p>
          </SurfaceCard>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard className="lg:col-span-7 p-6">
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-[#122D52] dark:text-white">Buku Paling Sering Dipinjam</h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">Top 5 koleksi berdasarkan jumlah sirkulasi.</p>
          </div>
          {popularData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-[#8A98AC]">Belum ada data koleksi buku.</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={popularData} margin={{ top: 8, right: 12, left: -16, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4EAF2" vertical={false} />
                  <XAxis dataKey="title" tick={{ fontSize: 11, fill: '#64748B' }} interval={0} angle={-10} textAnchor="end" axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} allowDecimals={false} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #E4EAF2',
                      boxShadow: '0 8px 24px -8px rgba(18,45,82,0.16)',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="pinjam" fill="#2563EB" radius={[8, 8, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-5 p-6">
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-[#122D52] dark:text-white">Distribusi Kategori</h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">Proporsi eksemplar per bidang ilmu.</p>
          </div>
          {categoryData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-[#8A98AC]">Belum ada data kategori.</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={82}
                    innerRadius={48}
                    paddingAngle={3}
                  >
                    {categoryData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #E4EAF2',
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </SurfaceCard>
      </div>

      {/* Recent Transactions & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard className="lg:col-span-7 overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4EAF2] dark:border-[#1F2D45] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#122D52] dark:text-white">Transaksi Terbaru</h3>
            <button
              onClick={() => onNavigate('loans')}
              className="text-xs font-medium text-[#235D9C] dark:text-[#FDBA74] hover:underline cursor-pointer"
            >
              Kelola peminjaman
            </button>
          </div>
          {loans.length === 0 ? (
            <p className="p-8 text-xs text-[#64748B] text-center">Belum ada transaksi peminjaman tercatat.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className={tableHeadClass}>
                  <tr>
                    <th className="text-left px-5 py-3">Kode</th>
                    <th className="text-left px-5 py-3">Anggota</th>
                    <th className="text-left px-5 py-3">Buku</th>
                    <th className="text-left px-5 py-3">Jatuh Tempo</th>
                    <th className="text-left px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45]">
                  {loans.slice(0, 6).map((l) => (
                    <tr key={l.id} className={tableRowClass}>
                      <td className="px-5 py-3 font-mono text-xs">{l.loanCode}</td>
                      <td className="px-5 py-3 text-xs font-medium">{l.memberName}</td>
                      <td className="px-5 py-3 text-xs max-w-[180px] truncate">{l.bookTitle}</td>
                      <td className="px-5 py-3 text-xs tabular-nums">{formatDateId(l.dueDate)}</td>
                      <td className={`px-5 py-3 text-xs font-semibold ${l.status === 'returned' ? 'text-[#12805C] dark:text-[#4ade80]' : 'text-[#B85A08] dark:text-[#FDBA74]'}`}>
                        {l.status === 'returned' ? 'Kembali' : 'Dipinjam'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-5 overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4EAF2] dark:border-[#1F2D45]">
            <h3 className="text-sm font-semibold text-[#122D52] dark:text-white">Aktivitas Petugas Terbaru</h3>
          </div>
          {activityLogs.length === 0 ? (
            <p className="p-8 text-xs text-[#64748B] text-center">Belum ada log aktivitas.</p>
          ) : (
            <div className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45] max-h-72 overflow-y-auto">
              {activityLogs.slice(0, 8).map((log) => (
                <div key={log.id} className="px-6 py-3.5 text-xs">
                  <p className="font-semibold text-[#122D52] dark:text-slate-100">
                    {log.action} · <span className="text-[#52657C] dark:text-slate-400 font-normal">{log.target}</span>
                  </p>
                  <p className="text-[#8A98AC] mt-0.5">
                    {log.actorName} · {formatDateTimeId(log.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
