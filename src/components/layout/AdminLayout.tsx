import { useState, type ReactNode } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  BookCopy,
  BookMarked,
  BookOpen,
  Building2,
  CalendarClock,
  ChevronRight,
  FolderTree,
  Globe,
  LayoutDashboard,
  LibraryBig,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  PenTool,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { MEDIA_ASSETS, ROLE_META, canAccessAdminRoute } from '../../constants/library';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import type { AdminRoute, NotificationRecord } from '../../types/library';
import { cn } from '../../utils/cn';
import { formatDateTimeId } from '../../utils/format';

interface AdminLayoutProps {
  route: AdminRoute;
  onNavigate: (route: AdminRoute) => void;
  onBackToPortal: () => void;
  notifications: NotificationRecord[];
  onMarkRead: (id: string) => void;
  children: ReactNode;
}

const SIDEBAR_GROUPS: {
  heading: string;
  items: { id: AdminRoute; label: string; icon: ReactNode }[];
}[] = [
  {
    heading: 'Ringkasan',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-[17px] w-[17px]" /> },
    ],
  },
  {
    heading: 'Master Data',
    items: [
      { id: 'books', label: 'Data Buku', icon: <BookOpen className="h-[17px] w-[17px]" /> },
      { id: 'categories', label: 'Kategori Buku', icon: <FolderTree className="h-[17px] w-[17px]" /> },
      { id: 'authors', label: 'Data Penulis', icon: <PenTool className="h-[17px] w-[17px]" /> },
      { id: 'publishers', label: 'Data Penerbit', icon: <Building2 className="h-[17px] w-[17px]" /> },
      { id: 'shelves', label: 'Data Rak', icon: <LibraryBig className="h-[17px] w-[17px]" /> },
      { id: 'members', label: 'Data Anggota', icon: <Users className="h-[17px] w-[17px]" /> },
    ],
  },
  {
    heading: 'Sirkulasi & Digital',
    items: [
      { id: 'loans', label: 'Peminjaman', icon: <ArrowLeftRight className="h-[17px] w-[17px]" /> },
      { id: 'returns', label: 'Pengembalian', icon: <RotateCcw className="h-[17px] w-[17px]" /> },
      { id: 'reservations', label: 'Reservasi Buku', icon: <CalendarClock className="h-[17px] w-[17px]" /> },
      { id: 'ebooks', label: 'E-Book', icon: <BookMarked className="h-[17px] w-[17px]" /> },
      { id: 'reviews', label: 'Ulasan Buku', icon: <MessageSquareText className="h-[17px] w-[17px]" /> },
    ],
  },
  {
    heading: 'Administrasi',
    items: [
      { id: 'notifications', label: 'Notifikasi', icon: <Bell className="h-[17px] w-[17px]" /> },
      { id: 'reports', label: 'Laporan', icon: <BarChart3 className="h-[17px] w-[17px]" /> },
      { id: 'users', label: 'Manajemen User', icon: <ShieldCheck className="h-[17px] w-[17px]" /> },
      { id: 'settings', label: 'Pengaturan', icon: <Settings className="h-[17px] w-[17px]" /> },
    ],
  },
];

const ROUTE_TITLES: Record<AdminRoute, string> = {
  dashboard: 'Dashboard Statistik',
  books: 'Data Buku',
  categories: 'Kategori Buku',
  authors: 'Data Penulis',
  publishers: 'Data Penerbit',
  shelves: 'Data Rak',
  members: 'Data Anggota',
  loans: 'Peminjaman Buku',
  returns: 'Pengembalian Buku',
  reservations: 'Reservasi Buku',
  ebooks: 'Manajemen E-Book',
  reviews: 'Ulasan Buku',
  notifications: 'Pusat Notifikasi',
  reports: 'Laporan Perpustakaan',
  users: 'Manajemen User & Role',
  settings: 'Pengaturan Aplikasi',
};

export function AdminLayout({
  route,
  onNavigate,
  onBackToPortal,
  notifications,
  onMarkRead,
  children,
}: AdminLayoutProps) {
  const { profile, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleSelect = (id: AdminRoute) => {
    setSidebarOpen(false);
    onNavigate(id);
  };

  const initials = (profile?.displayName || 'A')
    .split(' ')
    .slice(0, 2)
    .map((s) => s.charAt(0).toUpperCase())
    .join('');

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0F2647] dark:bg-[#0D1626] text-white border-r border-white/10 dark:border-[#1F2D45]">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/10 dark:border-[#1F2D45] shrink-0">
        <button onClick={() => handleSelect('dashboard')} className="flex items-center gap-2.5 text-left cursor-pointer">
          <div className="h-9 w-9 rounded-lg bg-white p-0.5 flex items-center justify-center shrink-0">
            <img
              src={MEDIA_ASSETS.appLogo}
              alt="Logo SPENTA Library Digital"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="leading-tight min-w-0">
            <p className="text-sm font-bold tracking-tight text-white truncate">SPENTA Library</p>
            <p className="text-[11px] text-white/60 truncate">Admin Workspace</p>
          </div>
        </button>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
          aria-label="Tutup menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Nav Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {SIDEBAR_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => canAccessAdminRoute(profile?.role, item.id));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.heading}>
              <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.06em] text-white/45">
                {group.heading}
              </p>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const active = route === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelect(item.id)}
                      className={cn(
                        'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13.5px] transition-all duration-150 cursor-pointer whitespace-nowrap',
                        active
                          ? 'bg-[#F28C28]/18 text-white font-semibold'
                          : 'text-white/72 hover:bg-white/8 hover:text-white font-medium'
                      )}
                    >
                      <span className={cn('shrink-0', active ? 'text-[#FDBA74]' : 'text-white/60')}>
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Footer Actions & Profile */}
      <div className="border-t border-white/10 dark:border-[#1F2D45] p-3 space-y-2 shrink-0">
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-white/5">
          <div className="h-8 w-8 rounded-lg bg-[#235D9C] text-white text-xs font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-xs font-semibold text-white truncate">{profile?.displayName}</p>
            <p className="text-[11px] text-[#FDBA74] truncate">
              {profile ? ROLE_META[profile.role].label : ''}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={onBackToPortal}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 shrink-0" />
            <span>Portal</span>
          </button>
          <button
            onClick={async () => {
              await logout();
              onBackToPortal();
            }}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-white/80 hover:bg-[#C92A37]/25 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F9FC] dark:bg-[#0A111F] text-[#1E2D40] dark:text-slate-100">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 fixed inset-y-0 left-0 z-30 no-print">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex no-print">
          <div className="fixed inset-0 bg-[#0B1C33]/60 backdrop-blur-[2px]" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-[264px] max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 lg:pl-[256px] print-full-width min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 border-b border-[#E4EAF2] dark:border-[#1F2D45] bg-white/95 dark:bg-[#111A2C]/95 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#E4EAF2] dark:border-[#24344F] hover:bg-[#F3F6FA] dark:hover:bg-[#162238] cursor-pointer"
              aria-label="Buka menu sidebar"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#8A98AC] dark:text-slate-500">SPENTA</span>
              <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-[#B4C0D0] shrink-0" />
              <h1 className="font-semibold text-[#122D52] dark:text-white tracking-tight truncate">
                {ROUTE_TITLES[route]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={toggleTheme}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#E4EAF2] dark:border-[#24344F] bg-[#F7F9FC] dark:bg-[#0D1626] text-[#42546A] dark:text-slate-300 hover:bg-[#EDF2F7] dark:hover:bg-[#18253D] transition-colors cursor-pointer"
              aria-label="Ubah tema"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-[#FDBA74]" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifOpen((p) => !p)}
                className="relative h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#E4EAF2] dark:border-[#24344F] bg-[#F7F9FC] dark:bg-[#0D1626] text-[#42546A] dark:text-slate-300 hover:bg-[#EDF2F7] dark:hover:bg-[#18253D] transition-colors cursor-pointer"
                aria-label="Pusat notifikasi"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#F28C28] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-sm">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-[#E4EAF2] dark:border-[#1F2D45] bg-white dark:bg-[#111A2C] shadow-[0_20px_50px_-12px_rgba(11,28,51,0.22)] overflow-hidden z-40">
                  <div className="px-4 py-3.5 border-b border-[#EDF2F7] dark:border-[#1F2D45] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#122D52] dark:text-white">
                      Notifikasi ({unreadCount} baru)
                    </span>
                    <button
                      onClick={() => {
                        setNotifOpen(false);
                        onNavigate('notifications');
                      }}
                      className="text-xs font-medium text-[#235D9C] dark:text-[#FDBA74] hover:underline cursor-pointer"
                    >
                      Lihat semua
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#F1F5F9] dark:divide-[#1F2D45]">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-xs text-[#64748B] text-center">Belum ada notifikasi.</p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          onClick={() => onMarkRead(n.id)}
                          className={cn(
                            'w-full text-left px-4 py-3 hover:bg-[#F7F9FC] dark:hover:bg-[#162238] transition-colors cursor-pointer',
                            !n.isRead && 'bg-[#FFF4E5]/60 dark:bg-[#F28C28]/10'
                          )}
                        >
                          <p className="text-xs font-semibold text-[#122D52] dark:text-white">{n.title}</p>
                          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                          <p className="text-[11px] text-[#8A98AC] mt-1">{formatDateTimeId(n.createdAt)}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1380px] w-full mx-auto min-w-0">
          {canAccessAdminRoute(profile?.role, route) ? (
            children
          ) : (
            <div className="rounded-2xl border border-[#E4EAF2] dark:border-[#1F2D45] bg-white dark:bg-[#111A2C] p-12 text-center">
              <div className="h-12 w-12 rounded-xl bg-[#FEF2F2] dark:bg-[#C92A37]/15 text-[#C92A37] flex items-center justify-center mx-auto mb-4">
                <BookCopy className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-semibold text-[#122D52] dark:text-white">Akses Dibatasi</h2>
              <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1.5 max-w-md mx-auto">
                Peran akun Anda ({profile ? ROLE_META[profile.role].label : '-'}) tidak memiliki kewenangan untuk membuka halaman ini.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
