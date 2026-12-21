import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { MEDIA_ASSETS } from '../../constants/library';
import { useAuth } from '../../contexts/AuthContext';
import type { PublicRoute } from '../../types/library';
import { cn } from '../../utils/cn';
import { Button } from '../common/Button';

interface PublicHeaderProps {
  route: PublicRoute;
  onNavigate: (route: PublicRoute) => void;
  onOpenAdmin: () => void;
}

const NAV_ITEMS: { id: PublicRoute; label: string }[] = [
  { id: 'home', label: 'Beranda' },
  { id: 'catalog', label: 'Katalog' },
  { id: 'ebooks', label: 'E-Book' },
  { id: 'categories', label: 'Kategori' },
];

export function PublicHeader({ route, onNavigate, onOpenAdmin }: PublicHeaderProps) {
  const { user, isStaff } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNav = (target: PublicRoute) => {
    setMenuOpen(false);
    onNavigate(target);
  };

  const handlePrimaryAction = () => {
    setMenuOpen(false);
    if (!user) {
      onNavigate('login');
    } else if (isStaff) {
      onOpenAdmin();
    } else {
      onNavigate('profile');
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4EAF2]/90 dark:border-[#1F2D45] bg-white/90 dark:bg-[#0A111F]/90 backdrop-blur-md no-print">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Emblem + wordmark */}
        <button
          onClick={() => handleNav('home')}
          className="inline-flex items-center gap-2.5 text-[17px] font-bold tracking-[-0.025em] text-[#122D52] dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#235D9C] rounded-lg"
        >
          <img
            src={MEDIA_ASSETS.appLogo}
            alt="Logo SPENTA Library Digital"
            className="h-9 w-9 object-contain rounded-lg bg-white/95 p-0.5 shrink-0"
          />
          <span>SPENTA Library</span>
        </button>

        {/* Zone 2: 4 single-line text nav links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#52657C] dark:text-slate-300">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={cn(
                'relative py-5 transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                route === item.id
                  ? 'text-[#122D52] dark:text-white font-semibold'
                  : 'hover:text-[#122D52] dark:hover:text-white'
              )}
            >
              {item.label}
              {route === item.id && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#F28C28]" />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <Button size="sm" onClick={handlePrimaryAction} className="hidden sm:inline-flex">
            {!user ? 'Masuk' : isStaff ? 'Dashboard' : 'Profil Saya'}
          </Button>
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#42546A] dark:text-slate-200 hover:bg-[#F1F5F9] dark:hover:bg-[#162238] cursor-pointer"
            aria-label="Menu navigasi"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-[#E4EAF2] dark:border-[#1F2D45] bg-white dark:bg-[#0A111F] px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={cn(
                'block w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer',
                route === item.id
                  ? 'bg-[#FFF4E5] text-[#9A4A06] dark:bg-[#F28C28]/15 dark:text-[#FDBA74] font-semibold'
                  : 'text-[#42546A] dark:text-slate-300 hover:bg-[#F3F6FA] dark:hover:bg-[#162238]'
              )}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2">
            <Button className="w-full" onClick={handlePrimaryAction}>
              {!user ? 'Masuk' : isStaff ? 'Dashboard' : 'Profil Saya'}
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
