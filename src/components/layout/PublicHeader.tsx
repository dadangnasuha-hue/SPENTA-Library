import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { MEDIA_ASSETS } from '../../constants/library';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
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
  const { theme, toggleTheme } = useTheme();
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
    <header className="sticky top-0 z-40 border-b border-[#DCE5F2]/85 dark:border-[#1B2C47]/90 bg-white/82 dark:bg-[#060E1C]/82 backdrop-blur-xl no-print">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Emblem + wordmark */}
        <button
          onClick={() => handleNav('home')}
          className="inline-flex items-center gap-2.5 text-[17px] font-bold font-display tracking-[-0.025em] text-[#0E2342] dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-xl group"
        >
          <img
            src={MEDIA_ASSETS.appLogo}
            alt="Logo SPENTA Library Digital"
            className="h-9 w-9 object-contain rounded-xl bg-white p-0.5 border border-[#DCE5F2]/80 dark:border-transparent shadow-[0_2px_10px_-3px_rgba(37,99,235,0.28)] shrink-0 group-hover:scale-105 transition-transform"
          />
          <span>SPENTA Library</span>
        </button>

        {/* Zone 2: Horizontal scrollable nav track */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-1 overflow-x-auto no-scrollbar text-sm font-medium text-[#52657C] dark:text-slate-300"
        >
          {NAV_ITEMS.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={cn(
                  'relative px-4 py-5 transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                  active
                    ? 'text-[#0E2342] dark:text-white font-semibold'
                    : 'hover:text-[#0E2342] dark:hover:text-white'
                )}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-3 bottom-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#2563EB] to-[#F28C28]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme toggle + 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={toggleTheme}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#DCE5F2] dark:border-[#223554] bg-[#F4F7FC]/90 dark:bg-[#0D172A]/90 text-[#42546A] dark:text-slate-300 hover:bg-[#EAF0F8] dark:hover:bg-[#14233F] transition-colors cursor-pointer"
            aria-label={theme === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-[#FDBA74]" /> : <Moon className="h-4 w-4" />}
          </button>
          <Button size="sm" onClick={handlePrimaryAction} className="hidden sm:inline-flex">
            {!user ? 'Masuk' : isStaff ? 'Dashboard' : 'Profil Saya'}
          </Button>
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#DCE5F2] dark:border-[#223554] text-[#42546A] dark:text-slate-200 hover:bg-[#F0F5FC] dark:hover:bg-[#14233F] cursor-pointer"
            aria-label="Menu navigasi"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile horizontal scrollable quick navigation strip */}
      <div className="md:hidden border-t border-[#EAF0F8]/90 dark:border-[#1B2C47]/80 px-4 py-2 flex items-center gap-1.5 overflow-x-auto rail-scroll">
        {NAV_ITEMS.map((item) => {
          const active = route === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={cn(
                'px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap shrink-0 snap-start transition-colors cursor-pointer',
                active
                  ? 'bg-[#0E2342] text-white dark:bg-[#F28C28] dark:text-[#071120] font-semibold'
                  : 'bg-[#F0F5FC] dark:bg-[#111E35] text-[#42546A] dark:text-slate-300 font-medium'
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-[#DCE5F2] dark:border-[#1B2C47] bg-white/98 dark:bg-[#081223]/98 backdrop-blur-xl px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={cn(
                'block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer',
                route === item.id
                  ? 'bg-[#FFF4E5] text-[#9A4A06] dark:bg-[#F28C28]/15 dark:text-[#FDBA74] font-semibold'
                  : 'text-[#42546A] dark:text-slate-300 hover:bg-[#F0F5FC] dark:hover:bg-[#14233F]'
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
