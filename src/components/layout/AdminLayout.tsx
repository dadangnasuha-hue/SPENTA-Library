import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  BookCopy,
  BookMarked,
  BookOpen,
  Building2,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  ChevronUp,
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
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const navScrollRef = useRef<HTMLElement | null>(null);
  const mobileRailRef = useRef<HTMLDivElement | null>(null);
  const activeDesktopBtnRef = useRef<HTMLButtonElement | null>(null);
  const activeMobileBtnRef = useRef<HTMLButtonElement | null>(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const visibleFlatItems = useMemo(
    () =>
      SIDEBAR_GROUPS.flatMap((g) =>
        g.items.filter((item) => canAccessAdminRoute(profile?.role, item.id))
      ),
    [profile?.role]
  );

  const syncScrollIndicators = () => {
    const el = navScrollRef.current;
    if (!el) return;
    setCanScrollUp(el.scrollTop > 8);
    setCanScrollDown(el.scrollTop + el.clientHeight < el.scrollHeight - 8);
  };

  useEffect(() => {
    syncScrollIndicators();
    window.addEventListener('resize', syncScrollIndicators);
    return () => window.removeEventListener('resize', syncScrollIndicators);
  }, [visibleFlatItems.length, sidebarOpen]);

  useEffect(() => {
    activeDesktopBtnRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    activeMobileBtnRef.current?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [route]);

  const scrollSidebarBy = (delta: number) => {
    navScrollRef.current?.scrollBy({ top: delta, behavior: 'smooth' });
  };

  const handleSelect = (id: AdminRoute) => {
    setSidebarOpen(false);
    onNavigate(id);
  };

  const initials = (profile?.displayName || 'A')
    .split(' ')
    .slice(0, 2)
    .map((s) => s.charAt(0).toUpperCase())
    .join('');

  const renderSidebarContent = (isDesktop: boolean) => (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#09182F] via-[#0D213F] to-[#071326] dark:from-[#071020] dark:via-[#0A162B] dark:to-[#060E1C] text-white border-r border-white/10 dark:border-[#1B2C47]">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/10 dark:border-[#1B2C47] shrink-0">
        <button onClick={() => handleSelect('dashboard')} className="flex items-center gap-2.5 text-left cursor-pointer group">
          <div className="h-9 w-9 rounded-xl bg-white p-0.5 flex items-center justify-center shrink-0 shadow-[0_4px_14px_-4px_rgba(37,99,235,0.45)] group-hover:scale-105 transition-transform">
            <img
              src={MEDIA_ASSETS.appLogo}
              alt="Logo SPENTA Library Digital"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="leading-tight min-w-0">
            <p className="font-display text-sm font-bold tracking-tight text-white truncate">SPENTA Library</p>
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

      {/* Scrollable Nav Groups with fade hints & quick scroll controls */}
      <div className="relative flex-1 min-h-0 flex flex-col">
        {isDesktop && canScrollUp && (
          <div className="absolute top-0 inset-x-0 z-10 flex justify-center pt-1.5 pb-4 bg-gradient-to-b from-[#09182F] via-[#09182F]/90 to-transparent dark:from-[#071020] dark:via-[#071020]/90 pointer-events-none">
            <button
              type="button"
              onClick={() => scrollSidebarBy(-220)}
              aria-label="Gulir menu ke atas"
              className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 hover:bg-white/20 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-medium text-white/90 transition-colors cursor-pointer"
            >
              <ChevronUp className="h-3 w-3" /> Atas
            </button>
          </div>
        )}

        <nav
          ref={isDesktop ? navScrollRef : undefined}
          onScroll={isDesktop ? syncScrollIndicators : undefined}
          aria-label="Menu navigasi admin"
          className="flex-1 overflow-y-auto sidebar-scroll px-3 py-4 space-y-5"
        >
          {SIDEBAR_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => canAccessAdminRoute(profile?.role, item.id));
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.heading}>
                <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-white/45">
                  {group.heading}
                </p>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const active = route === item.id;
                    return (
                      <button
                        key={item.id}
                        ref={isDesktop && active ? activeDesktopBtnRef : undefined}
                        onClick={() => handleSelect(item.id)}
                        className={cn(
                          'relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] transition-all duration-150 cursor-pointer whitespace-nowrap',
                          active
                            ? 'bg-gradient-to-r from-[#2563EB]/30 via-[#2563EB]/16 to-[#F28C28]/14 text-white font-semibold ring-1 ring-white/12 shadow-[0_6px_16px_-10px_rgba(37,99,235,0.6)]'
                            : 'text-white/72 hover:bg-white/8 hover:text-white font-medium'
                        )}
                      >
                        <span className={cn('shrink-0 transition-colors', active ? 'text-[#FDBA74]' : 'text-white/55')}>
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                        {active && (
                          <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#F28C28] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {isDesktop && canScrollDown && (
          <div className="absolute bottom-0 inset-x-0 z-10 flex justify-center pb-1.5 pt-5 bg-gradient-to-t from-[#071326] via-[#071326]/92 to-transparent dark:from-[#060E1C] dark:via-[#060E1C]/92 pointer-events-none">
            <button
              type="button"
              onClick={() => scrollSidebarBy(220)}
              aria-label="Gulir menu ke bawah"
              className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 hover:bg-white/20 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-medium text-white/90 transition-colors cursor-pointer"
            >
              <ChevronDown className="h-3 w-3" /> Menu lainnya
            </button>
          </div>
        )}
      </div>

      {/* Footer Actions & Profile */}
      <div className="border-t border-white/10 dark:border-[#1B2C47] p-3 space-y-2 shrink-0 bg-[#071326]/60">
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-white/[0.06] ring-1 ring-white/[0.06]">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] text-white text-xs font-bold flex items-center justify-center shrink-0">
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
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 shrink-0" />
            <span>Portal</span>
          </button>
          <button
            onClick={async () => {
              await logout();
              onBackToPortal();
            }}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium text-white/80 hover:bg-[#C92A37]/25 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F7FC] dark:bg-[#060E1C] text-[#142338] dark:text-slate-100">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 fixed inset-y-0 left-0 z-30 no-print">
        {renderSidebarContent(true)}
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex no-print">
          <div className="fixed inset-0 bg-[#060E1C]/65 backdrop-blur-[3px]" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-[272px] max-w-[86vw] h-full z-10">{renderSidebarContent(false)}</aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 lg:pl-[264px] print-full-width min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 border-b border-[#DCE5F2]/90 dark:border-[#1B2C47] bg-white/88 dark:bg-[#081223]/88 backdrop-blur-xl no-print">
          <div className="h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-xl border border-[#DCE5F2] dark:border-[#223554] bg-white dark:bg-[#0D172A] hover:bg-[#F0F5FC] dark:hover:bg-[#14233F] cursor-pointer"
                aria-label="Buka menu sidebar"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="hidden sm:inline text-[#7B8EA8] dark:text-slate-500">SPENTA</span>
                <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-[#B4C3D6] dark:text-slate-600 shrink-0" />
                <h1 className="font-display font-semibold text-[#0E2342] dark:text-white tracking-tight truncate">
                  {ROUTE_TITLES[route]}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={toggleTheme}
                className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-[#DCE5F2] dark:border-[#223554] bg-[#F4F7FC] dark:bg-[#0D172A] text-[#42546A] dark:text-slate-300 hover:bg-[#EAF0F8] dark:hover:bg-[#14233F] transition-colors cursor-pointer"
                aria-label="Ubah tema"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 text-[#FDBA74]" /> : <Moon className="h-4 w-4" />}
              </button>

              <div className="relative">
                <button
                  onClick={() => setNotifOpen((p) => !p)}
                  className="relative h-9 w-9 inline-flex items-center justify-center rounded-xl border border-[#DCE5F2] dark:border-[#223554] bg-[#F4F7FC] dark:bg-[#0D172A] text-[#42546A] dark:text-slate-300 hover:bg-[#EAF0F8] dark:hover:bg-[#14233F] transition-colors cursor-pointer"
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
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-[#DCE5F2] dark:border-[#1B2C47] bg-white dark:bg-[#0D172A] shadow-[0_20px_50px_-12px_rgba(6,14,28,0.28)] overflow-hidden z-40">
                    <div className="px-4 py-3.5 border-b border-[#EAF0F8] dark:border-[#1B2C47] flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#0E2342] dark:text-white">
                        Notifikasi ({unreadCount} baru)
                      </span>
                      <button
                        onClick={() => {
                          setNotifOpen(false);
                          onNavigate('notifications');
                        }}
                        className="text-xs font-medium text-[#2563EB] dark:text-[#FDBA74] hover:underline cursor-pointer"
                      >
                        Lihat semua
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto rail-scroll divide-y divide-[#F0F4FA] dark:divide-[#1B2C47]">
                      {notifications.length === 0 ? (
                        <p className="p-6 text-xs text-[#64748B] text-center">Belum ada notifikasi.</p>
                      ) : (
                        notifications.slice(0, 6).map((n) => (
                          <button
                            key={n.id}
                            onClick={() => onMarkRead(n.id)}
                            className={cn(
                              'w-full text-left px-4 py-3 hover:bg-[#F4F7FC] dark:hover:bg-[#13223C] transition-colors cursor-pointer',
                              !n.isRead && 'bg-[#FFF4E5]/65 dark:bg-[#F28C28]/10'
                            )}
                          >
                            <p className="text-xs font-semibold text-[#0E2342] dark:text-white">{n.title}</p>
                            <p className="text-xs text-[#5B6E87] dark:text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                            <p className="text-[11px] text-[#7B8EA8] mt-1">{formatDateTimeId(n.createdAt)}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile & Tablet Horizontal Scrollable Quick Menu Rail */}
          <div
            ref={mobileRailRef}
            className="lg:hidden border-t border-[#EAF0F8] dark:border-[#1B2C47] px-3 py-2 flex items-center gap-1.5 overflow-x-auto rail-scroll"
          >
            {visibleFlatItems.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  ref={active ? activeMobileBtnRef : undefined}
                  onClick={() => handleSelect(item.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap shrink-0 snap-start transition-colors cursor-pointer',
                    active
                      ? 'bg-[#0E2342] text-white dark:bg-[#F28C28] dark:text-[#071120] font-semibold shadow-sm'
                      : 'bg-[#F0F5FC] dark:bg-[#111E35] text-[#42546A] dark:text-slate-300 hover:bg-[#E4ECF7] dark:hover:bg-[#182B4A] font-medium'
                  )}
                >
                  <span className="shrink-0 [&>svg]:h-3.5 [&>svg]:w-3.5">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1380px] w-full mx-auto min-w-0">
          {canAccessAdminRoute(profile?.role, route) ? (
            children
          ) : (
            <div className="rounded-2xl border border-[#DCE5F2] dark:border-[#1B2C47] bg-white dark:bg-[#0D172A] p-12 text-center">
              <div className="h-12 w-12 rounded-xl bg-[#FEF2F2] dark:bg-[#C92A37]/15 text-[#C92A37] flex items-center justify-center mx-auto mb-4">
                <BookCopy className="h-5 w-5" />
              </div>
              <h2 className="font-display text-lg font-semibold text-[#0E2342] dark:text-white">Akses Dibatasi</h2>
              <p className="text-sm text-[#5B6E87] dark:text-slate-400 mt-1.5 max-w-md mx-auto">
                Peran akun Anda ({profile ? ROLE_META[profile.role].label : '-'}) tidak memiliki kewenangan untuk membuka halaman ini.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
