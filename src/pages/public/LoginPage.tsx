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

function formatLoginError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err || '');

  if (code === 'auth/unauthorized-domain' || rawMessage.includes('unauthorized-domain')) {
    return 'Domain aplikasi belum diizinkan di Firebase Console → Authentication → Settings → Authorized domains.';
  }
  if (code === 'auth/popup-blocked' || rawMessage.includes('popup-blocked')) {
    return 'Popup login diblokir oleh browser. Izinkan popup untuk situs ini lalu coba lagi.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Proses login Google dibatalkan sebelum selesai.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Login Google belum diaktifkan di Firebase Console → Authentication → Sign-in method.';
  }
  if (code === 'auth/admin-restricted-operation' || rawMessage.includes('access_denied')) {
    return 'Akses akun ini dibatasi. Jika OAuth masih mode Testing, tambahkan email ini ke daftar Test users di Google Cloud Console.';
  }
  if (code === 'auth/user-disabled') {
    return 'Akun ini telah dinonaktifkan oleh administrator.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Koneksi jaringan bermasalah. Periksa internet Anda lalu coba lagi.';
  }

  try {
    const parsed = JSON.parse(rawMessage) as { error?: string; operationType?: string; path?: string };
    if (parsed.error && /permission/i.test(parsed.error)) {
      return `Izin database ditolak saat menyimpan profil (${parsed.operationType || 'akses'}: ${parsed.path || 'users'}). Coba muat ulang halaman dalam beberapa saat.`;
    }
    if (parsed.error && /quota/i.test(parsed.error)) {
      return 'Kuota harian database sedang penuh. Silakan coba lagi besok.';
    }
  } catch {
    // Not a JSON-serialized Firestore error
  }

  if (/permission/i.test(rawMessage)) {
    return 'Izin database ditolak saat menyiapkan profil akun baru. Coba muat ulang halaman lalu masuk kembali.';
  }

  return rawMessage || 'Gagal masuk dengan Google.';
}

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
      console.error('Login Google gagal:', err);
      showToast(formatLoginError(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative hero-atmosphere min-h-[calc(100vh-4rem)] flex items-center py-10 sm:py-14">
      <div className="pointer-events-none absolute inset-0 hero-grid-lines opacity-60" />
      <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-[#DCE5F2] dark:border-[#1B2C47] bg-white/95 dark:bg-[#0D172A]/92 backdrop-blur-md shadow-[0_28px_64px_-28px_rgba(14,35,66,0.28)] dark:shadow-[0_28px_64px_-24px_rgba(0,0,0,0.75)] items-stretch">
          <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center">
            <div className="mb-5">
              <img
                src={MEDIA_ASSETS.appLogo}
                alt="Logo SPENTA Library Digital"
                className="h-16 w-16 object-contain rounded-2xl bg-white p-1 border border-[#DCE5F2] dark:border-transparent shadow-[0_8px_24px_-8px_rgba(37,99,235,0.3)]"
              />
            </div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2563EB] dark:text-[#93C5FD] mb-3.5">
              <ShieldCheck className="h-4 w-4" />
              <span>Autentikasi Aman Firebase</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0E2342] dark:text-white leading-tight tracking-tight">
              Masuk ke SPENTA LIBRARY DIGITAL
            </h1>
            <p className="text-sm text-[#52657C] dark:text-slate-300 mt-3 leading-relaxed">
              Gunakan akun Google sekolah (<span className="font-mono text-xs text-[#0E2342] dark:text-[#FDBA74]">@guru.smp.belajar.id</span> atau akun Google pribadi) untuk mengakses layanan peminjaman, e-book anggota, maupun dashboard pengelola.
            </p>

            <div className="mt-7">
              <Button size="lg" onClick={handleGoogleLogin} disabled={loading} className="w-full sm:w-auto">
                {loading ? 'Menghubungkan ke Google...' : 'Masuk dengan Akun Google'}
              </Button>
              <p className="text-xs text-[#5B6E87] dark:text-slate-400 mt-3 leading-relaxed">
                Sistem menerapkan Role Based Access Control (RBAC). Akun baru otomatis terdaftar sebagai Siswa hingga diperbarui oleh Super Admin.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-[#EAF0F8] dark:border-[#1B2C47]">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5B6E87] dark:text-slate-400 mb-3.5">
                Hak Akses Sistem
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                {DISPLAY_ROLES.map((r) => (
                  <div key={r} className="text-xs">
                    <p className="font-semibold text-[#0E2342] dark:text-slate-100">{ROLE_META[r].label}</p>
                    <p className="text-[#5B6E87] dark:text-slate-400 leading-snug mt-0.5">{ROLE_META[r].description}</p>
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
            <div className="absolute inset-0 bg-gradient-to-t from-[#060E1C]/94 via-[#060E1C]/35 to-transparent flex flex-col justify-end p-8 sm:p-10 text-white">
              <p className="font-display text-2xl font-bold leading-snug">Explore Knowledge, Create the Future.</p>
              <p className="text-sm text-white/80 mt-1">Perpustakaan SMP Negeri 3 Kota Cirebon</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
