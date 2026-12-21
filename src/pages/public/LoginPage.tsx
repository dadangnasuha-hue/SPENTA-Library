import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { MEDIA_ASSETS, ROLE_META } from '../../constants/library';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { Button } from '../../components/common/Button';
import type { UserRole } from '../../types/library';

interface LoginPageProps {
  onSuccess: (isStaff: boolean) => void;
}

const DISPLAY_ROLES: UserRole[] = ['super_admin', 'admin_perpus', 'petugas', 'kepala_perpus', 'siswa', 'guru_pegawai'];

export function LoginPage({ onSuccess }: LoginPageProps) {
  const { loginWithGoogle } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const profile = await loginWithGoogle();
      showToast(`Selamat datang, ${profile.displayName} (${ROLE_META[profile.role].label}).`, 'success');
      onSuccess(ROLE_META[profile.role].isStaff);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-[#E4EAF2] dark:border-[#1F2D45] bg-white dark:bg-[#111A2C] shadow-[0_20px_50px_-24px_rgba(18,45,82,0.2)] items-stretch">
        <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#B85A08] dark:text-[#FDBA74] mb-3.5">
            <ShieldCheck className="h-4 w-4" />
            <span>Autentikasi Aman Firebase</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#122D52] dark:text-white leading-tight tracking-tight">
            Masuk ke SPENTA LIBRARY DIGITAL
          </h1>
          <p className="text-sm text-[#52657C] dark:text-slate-300 mt-3 leading-relaxed">
            Gunakan akun Google sekolah (<span className="font-mono text-xs text-[#122D52] dark:text-[#FDBA74]">@guru.smp.belajar.id</span> atau akun Google pribadi) untuk mengakses layanan peminjaman, e-book anggota, maupun dashboard pengelola.
          </p>

          <div className="mt-7">
            <Button size="lg" onClick={handleGoogleLogin} disabled={loading} className="w-full sm:w-auto">
              {loading ? 'Menghubungkan ke Google...' : 'Masuk dengan Akun Google'}
            </Button>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-3 leading-relaxed">
              Sistem menerapkan Role Based Access Control (RBAC). Akun baru otomatis terdaftar sebagai Siswa hingga diperbarui oleh Super Admin.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-[#EDF2F7] dark:border-[#1F2D45]">
            <p className="text-xs font-semibold uppercase tracking-[0.04em] text-[#64748B] dark:text-slate-400 mb-3.5">
              Hak Akses Sistem
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
              {DISPLAY_ROLES.map((r) => (
                <div key={r} className="text-xs">
                  <p className="font-semibold text-[#122D52] dark:text-slate-100">{ROLE_META[r].label}</p>
                  <p className="text-[#64748B] dark:text-slate-400 leading-snug mt-0.5">{ROLE_META[r].description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[280px]">
          <img
            src={MEDIA_ASSETS.heroLibrary}
            alt="Perpustakaan SMP Negeri 3 Kota Cirebon"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1C33]/92 via-[#0B1C33]/35 to-transparent flex flex-col justify-end p-8 sm:p-10 text-white">
            <p className="text-xl font-bold leading-snug">One Library, Unlimited Knowledge</p>
            <p className="text-sm text-white/80 mt-1">Perpustakaan SMP Negeri 3 Kota Cirebon</p>
          </div>
        </div>
      </div>
    </div>
  );
}
