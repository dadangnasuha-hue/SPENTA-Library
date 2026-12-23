import { Moon, Sun } from 'lucide-react';
import { MEDIA_ASSETS } from '../../constants/library';
import { useTheme } from '../../contexts/ThemeContext';
import type { LibrarySettings, PublicRoute } from '../../types/library';

interface PublicFooterProps {
  settings: LibrarySettings;
  onNavigate: (route: PublicRoute) => void;
}

export function PublicFooter({ settings, onNavigate }: PublicFooterProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <footer className="relative border-t border-[#DCE5F2] dark:border-[#1B2C47] bg-white/90 dark:bg-[#071020] no-print">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2563EB]/35 to-transparent dark:via-[#F28C28]/35" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <img
                src={MEDIA_ASSETS.appLogo}
                alt="Logo SPENTA Library Digital"
                className="h-12 w-12 object-contain rounded-xl bg-white p-1 border border-[#DCE5F2] dark:border-transparent shadow-[0_4px_14px_-4px_rgba(37,99,235,0.2)] shrink-0"
              />
              <div>
                <p className="font-display text-base font-bold tracking-tight text-[#0E2342] dark:text-white">
                  {settings.libraryName}
                </p>
                <p className="text-sm text-[#B85A08] dark:text-[#FDBA74] font-medium mt-0.5">
                  {settings.tagline}
                </p>
              </div>
            </div>
            <p className="text-sm text-[#5B6E87] dark:text-slate-400 mt-4 leading-relaxed max-w-sm">
              {settings.schoolName} · {settings.address}
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5B6E87] dark:text-slate-400 mb-3.5">
              Navigasi
            </p>
            <div className="flex flex-col items-start gap-2.5 text-sm text-[#42546A] dark:text-slate-300">
              <button onClick={() => onNavigate('home')} className="hover:text-[#2563EB] dark:hover:text-[#FDBA74] transition-colors cursor-pointer">
                Beranda
              </button>
              <button onClick={() => onNavigate('catalog')} className="hover:text-[#2563EB] dark:hover:text-[#FDBA74] transition-colors cursor-pointer">
                Katalog Buku
              </button>
              <button onClick={() => onNavigate('ebooks')} className="hover:text-[#2563EB] dark:hover:text-[#FDBA74] transition-colors cursor-pointer">
                E-Book Digital
              </button>
              <button onClick={() => onNavigate('categories')} className="hover:text-[#2563EB] dark:hover:text-[#FDBA74] transition-colors cursor-pointer">
                Kategori Koleksi
              </button>
            </div>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5B6E87] dark:text-slate-400 mb-3.5">
              Jam Layanan & Tampilan
            </p>
            <p className="text-sm text-[#42546A] dark:text-slate-300">{settings.openHours}</p>
            <button
              onClick={toggleTheme}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#DCE5F2] dark:border-[#223554] bg-[#F4F7FC] dark:bg-[#0D172A] px-3.5 py-2 text-xs font-medium text-[#142338] dark:text-slate-200 hover:border-[#2563EB]/50 dark:hover:border-[#F28C28]/50 hover:bg-[#EAF0F8] dark:hover:bg-[#14233F] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-[#FDBA74]" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[#0E2342]" />
              )}
              {theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
            </button>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#EAF0F8] dark:border-[#1B2C47] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5B6E87] dark:text-slate-400">
          <span>© {new Date().getFullYear()} Perpustakaan {settings.schoolName}.</span>
          <span className="font-display font-semibold tracking-wide text-[#0E2342]/75 dark:text-slate-300">SPENTA LIBRARY DIGITAL</span>
        </div>
      </div>
    </footer>
  );
}
