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
    <footer className="border-t border-[#E4EAF2] dark:border-[#1F2D45] bg-white dark:bg-[#0D1626] no-print">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <img
                src={MEDIA_ASSETS.appLogo}
                alt="Logo SPENTA Library Digital"
                className="h-12 w-12 object-contain rounded-xl bg-white p-1 border border-[#E4EAF2] dark:border-transparent shrink-0"
              />
              <div>
                <p className="text-base font-bold tracking-tight text-[#122D52] dark:text-white">
                  {settings.libraryName}
                </p>
                <p className="text-sm text-[#B85A08] dark:text-[#FDBA74] font-medium mt-0.5">
                  {settings.tagline}
                </p>
              </div>
            </div>
            <p className="text-sm text-[#64748B] dark:text-slate-400 mt-4 leading-relaxed max-w-sm">
              {settings.schoolName} · {settings.address}
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B] dark:text-slate-400 mb-3.5">
              Navigasi
            </p>
            <div className="flex flex-col items-start gap-2.5 text-sm text-[#42546A] dark:text-slate-300">
              <button onClick={() => onNavigate('home')} className="hover:text-[#122D52] dark:hover:text-white transition-colors cursor-pointer">
                Beranda
              </button>
              <button onClick={() => onNavigate('catalog')} className="hover:text-[#122D52] dark:hover:text-white transition-colors cursor-pointer">
                Katalog Buku
              </button>
              <button onClick={() => onNavigate('ebooks')} className="hover:text-[#122D52] dark:hover:text-white transition-colors cursor-pointer">
                E-Book Digital
              </button>
              <button onClick={() => onNavigate('categories')} className="hover:text-[#122D52] dark:hover:text-white transition-colors cursor-pointer">
                Kategori Koleksi
              </button>
            </div>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B] dark:text-slate-400 mb-3.5">
              Jam Layanan & Tampilan
            </p>
            <p className="text-sm text-[#42546A] dark:text-slate-300">{settings.openHours}</p>
            <button
              onClick={toggleTheme}
              className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#D7E0EC] dark:border-[#24344F] bg-[#F7F9FC] dark:bg-[#111A2C] px-3.5 py-2 text-xs font-medium text-[#1E2D40] dark:text-slate-200 hover:border-[#F28C28]/60 hover:bg-[#FFF4E5] dark:hover:bg-[#1B2942] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-[#FDBA74]" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[#122D52]" />
              )}
              {theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
            </button>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#EDF2F7] dark:border-[#1F2D45] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B] dark:text-slate-400">
          <span>© {new Date().getFullYear()} Perpustakaan {settings.schoolName}.</span>
          <span>SPENTA LIBRARY DIGITAL</span>
        </div>
      </div>
    </footer>
  );
}
