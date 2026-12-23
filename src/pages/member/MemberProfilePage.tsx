import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Bell, BookOpen, CalendarClock, Heart, LogOut, Trash2 } from 'lucide-react';
import { ROLE_META } from '../../constants/library';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { fetchUserFavorites } from '../../services/books/bookService';
import {
  fetchLoans,
  fetchNotifications,
  markNotificationRead,
  subscribeReservations,
  updateReservationStatus,
} from '../../services/loans/loanService';
import type { FavoriteRecord, LoanRecord, NotificationRecord, ReservationRecord } from '../../types/library';
import { formatDateId, formatRupiah, getLocalReadNotificationIds, markLocalNotificationRead } from '../../utils/format';
import { Button } from '../../components/common/Button';
import { BookCoverVisual, EmptyState } from '../../components/common/Feedback';
import { SurfaceCard, TableShell, tableHeadClass, tableRowClass } from '../../components/common/Surface';

interface MemberProfilePageProps {
  onLogout: () => void;
  onRemoveFavorite: (favId: string) => void;
}

export function MemberProfilePage({ onLogout, onRemoveFavorite }: MemberProfilePageProps) {
  const { user, profile, logout } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState<'loans' | 'favorites' | 'reservations' | 'notifications'>('loans');
  const [loans, setLoans] = useState<LoanRecord[]>([]);
  const [favorites, setFavorites] = useState<FavoriteRecord[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  useEffect(() => {
    if (!user) return;
    fetchLoans('member', user.uid).then(setLoans).catch(() => {});
    fetchUserFavorites(user.uid).then(setFavorites).catch(() => {});
    fetchNotifications('member', user.uid)
      .then((list) => {
        const localRead = getLocalReadNotificationIds();
        setNotifications(list.map((n) => (n.recipientUid === 'all' && localRead.has(n.id) ? { ...n, isRead: true } : n)));
      })
      .catch(() => {});

    const unsubReservations = subscribeReservations(
      'member',
      user.uid,
      setReservations,
      (err) => {
        console.error('Gagal memuat reservasi anggota:', err);
        showToast('Gagal memuat daftar reservasi Anda. Periksa koneksi atau coba muat ulang halaman.', 'error');
      }
    );
    return () => unsubReservations();
  }, [user, showToast]);

  if (!user || !profile) return null;

  const handleCancelRes = async (id: string) => {
    try {
      await updateReservationStatus(id, 'cancelled');
      setReservations((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'cancelled' } : r)));
      showToast('Reservasi dibatalkan.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membatalkan reservasi.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <SurfaceCard className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          {profile.photoURL ? (
            <img
              src={profile.photoURL}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-2xl object-cover border border-[#E4EAF2] dark:border-[#1F2D45]"
            />
          ) : (
            <div className="h-16 w-16 rounded-2xl bg-[#122D52] text-white flex items-center justify-center text-xl font-bold">
              {profile.displayName.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <p className="text-xs font-semibold text-[#B85A08] dark:text-[#FDBA74]">
              {ROLE_META[profile.role].label} · Status {profile.status === 'active' ? 'Aktif' : 'Nonaktif'}
            </p>
            <h1 className="text-2xl font-bold text-[#122D52] dark:text-white mt-0.5 tracking-tight">
              {profile.displayName}
            </h1>
            <p className="text-xs text-[#64748B] dark:text-slate-400 font-mono mt-0.5">{profile.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="p-2 bg-white rounded-xl border border-[#E4EAF2]">
            <QRCodeSVG value={`SPENTA-USER:${profile.uid}`} size={64} />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await logout();
              onLogout();
            }}
          >
            <LogOut className="h-4 w-4" /> Keluar
          </Button>
        </div>
      </SurfaceCard>

      <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#111A2C] border border-[#E4EAF2] dark:border-[#1F2D45] rounded-xl overflow-x-auto w-fit shadow-[0_1px_2px_rgba(18,45,82,0.04)]">
        {([
          { id: 'loans', label: `Peminjaman (${loans.length})` },
          { id: 'favorites', label: `Favorit (${favorites.length})` },
          { id: 'reservations', label: `Reservasi (${reservations.length})` },
          { id: 'notifications', label: `Notifikasi (${notifications.length})` },
        ] as const).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-all cursor-pointer ${
              tab === t.id
                ? 'bg-[#122D52] text-white dark:bg-[#F28C28] dark:text-[#0B1C33] font-semibold'
                : 'text-[#52657C] dark:text-slate-400 hover:text-[#122D52] dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'loans' && (
        loans.length === 0 ? (
          <EmptyState icon={<BookOpen className="h-5 w-5" />} title="Belum Ada Riwayat Peminjaman" description="Buku yang Anda pinjam melalui petugas perpustakaan akan muncul di sini." />
        ) : (
          <TableShell>
            <table className="w-full text-sm">
              <thead className={tableHeadClass}>
                <tr>
                  <th className="text-left px-5 py-3.5">Kode</th>
                  <th className="text-left px-5 py-3.5">Judul Buku</th>
                  <th className="text-left px-5 py-3.5">Jatuh Tempo</th>
                  <th className="text-left px-5 py-3.5">Status</th>
                  <th className="text-right px-5 py-3.5">Denda</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45]">
                {loans.map((l) => (
                  <tr key={l.id} className={tableRowClass}>
                    <td className="px-5 py-3.5 font-mono text-xs">{l.loanCode}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#122D52] dark:text-white">{l.bookTitle}</td>
                    <td className="px-5 py-3.5 text-xs tabular-nums">{formatDateId(l.dueDate)}</td>
                    <td className="px-5 py-3.5 text-xs font-medium">{l.status === 'returned' ? 'Dikembalikan' : 'Dipinjam'}</td>
                    <td className="px-5 py-3.5 text-right text-xs font-mono tabular-nums">{formatRupiah(l.fineAmount || 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableShell>
        )
      )}

      {tab === 'favorites' && (
        favorites.length === 0 ? (
          <EmptyState icon={<Heart className="h-5 w-5" />} title="Daftar Favorit Kosong" description="Simpan buku menarik dari katalog agar mudah ditemukan kembali." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {favorites.map((fav) => (
              <SurfaceCard key={fav.id} className="p-3.5 flex flex-col">
                <div className="aspect-[3/4] rounded-xl overflow-hidden mb-3">
                  <BookCoverVisual src={fav.coverUrl} title={fav.bookTitle} author={fav.author} />
                </div>
                <p className="text-sm font-semibold text-[#122D52] dark:text-white line-clamp-2">{fav.bookTitle}</p>
                <p className="text-xs text-[#64748B] mt-0.5 truncate">{fav.author}</p>
                <button
                  onClick={() => {
                    onRemoveFavorite(fav.id);
                    setFavorites((prev) => prev.filter((f) => f.id !== fav.id));
                  }}
                  className="mt-auto pt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#C92A37] hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Hapus
                </button>
              </SurfaceCard>
            ))}
          </div>
        )
      )}

      {tab === 'reservations' && (
        reservations.length === 0 ? (
          <EmptyState icon={<CalendarClock className="h-5 w-5" />} title="Belum Ada Reservasi" description="Ajukan reservasi dari halaman detail buku untuk memesan koleksi." />
        ) : (
          <SurfaceCard className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45] overflow-hidden">
            {reservations.map((r) => (
              <div key={r.id} className="px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#122D52] dark:text-white">{r.bookTitle}</p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Status: {r.status === 'pending' ? 'Menunggu' : r.status === 'approved' ? 'Disetujui' : r.status === 'cancelled' ? 'Dibatalkan' : 'Selesai'} · {formatDateId(r.createdAt)}
                  </p>
                </div>
                {r.status === 'pending' && (
                  <Button variant="outline" size="sm" onClick={() => handleCancelRes(r.id)}>
                    Batalkan
                  </Button>
                )}
              </div>
            ))}
          </SurfaceCard>
        )
      )}

      {tab === 'notifications' && (
        notifications.length === 0 ? (
          <EmptyState icon={<Bell className="h-5 w-5" />} title="Belum Ada Notifikasi" description="Pengumuman perpustakaan dan pengingat peminjaman akan tampil di sini." />
        ) : (
          <SurfaceCard className="divide-y divide-[#EDF2F7] dark:divide-[#1F2D45] overflow-hidden">
            {notifications.map((n) => (
              <button
                key={n.id}
                onClick={async () => {
                  if (n.isRead) return;
                  if (n.recipientUid === 'all') {
                    markLocalNotificationRead(n.id);
                    setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
                    return;
                  }
                  try {
                    await markNotificationRead(n.id);
                    setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
                  } catch (err) {
                    showToast(err instanceof Error ? err.message : 'Gagal menandai notifikasi.', 'error');
                  }
                }}
                className={`w-full text-left px-5 py-4 transition-colors cursor-pointer ${!n.isRead ? 'bg-[#FFF4E5]/60 dark:bg-[#F28C28]/10' : ''}`}
              >
                <p className="text-sm font-semibold text-[#122D52] dark:text-white">{n.title}</p>
                <p className="text-xs text-[#52657C] dark:text-slate-300 mt-1">{n.message}</p>
                <p className="text-[11px] text-[#8A98AC] mt-1">{formatDateId(n.createdAt)}</p>
              </button>
            ))}
          </SurfaceCard>
        )
      )}
    </div>
  );
}
