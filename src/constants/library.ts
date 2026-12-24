import type { AdminRoute, LibrarySettings, UserRole } from '../types/library';

export const BOOTSTRAP_ADMIN_EMAIL = 'dadangnasuha99@guru.smp.belajar.id';

export const BOOTSTRAP_ADMIN_EMAILS: readonly string[] = [
  'dadangnasuha99@guru.smp.belajar.id',
  'dadangnasuha@gmail.com',
];

export function isBootstrapAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return BOOTSTRAP_ADMIN_EMAILS.includes(email.toLowerCase());
}

export const MEDIA_ASSETS = {
  appLogo: '/assets/aistudio/Spenta_Library_Digital_Emblem_c745ccd5.png',
  heroLibrary: '/src/assets/images/hero_library_cirebon_1797814097211.jpg',
  coverNusantara: '/src/assets/images/cover_nusantara_history_1797814097558.jpg',
  coverScience: '/src/assets/images/cover_science_atlas_1797814098019.jpg',
  coverLiterasi: '/src/assets/images/cover_literasi_digital_1797814096654.jpg',
  coverSastra: '/src/assets/images/cover_sastra_remaja_1797814098371.jpg',
} as const;

export const DEFAULT_SETTINGS: LibrarySettings = {
  schoolName: 'SMP Negeri 3 Kota Cirebon',
  libraryName: 'SPENTA LIBRARY DIGITAL',
  tagline: 'Explore Knowledge, Create the Future.',
  loanDurationDays: 7,
  maxBooksPerMember: 3,
  finePerDay: 500,
  openHours: 'Senin–Jumat, 07.30–14.30 WIB',
  address: 'Jl. Siliwangi No. 133, Kota Cirebon, Jawa Barat',
};

export const ROLE_META: Record<UserRole, { label: string; description: string; isStaff: boolean }> = {
  super_admin: {
    label: 'Super Admin',
    description: 'Akses penuh pengaturan sistem, user, role, data, dan laporan.',
    isStaff: true,
  },
  admin_perpus: {
    label: 'Admin Perpustakaan',
    description: 'Manajemen koleksi buku, e-book, anggota, transaksi, dan laporan.',
    isStaff: true,
  },
  petugas: {
    label: 'Petugas Perpustakaan',
    description: 'Layanan pencarian buku, peminjaman, pengembalian, dan bukti transaksi.',
    isStaff: true,
  },
  kepala_perpus: {
    label: 'Kepala Perpustakaan',
    description: 'Monitoring statistik, aktivitas petugas, evaluasi koleksi, dan laporan.',
    isStaff: true,
  },
  siswa: {
    label: 'Siswa',
    description: 'Katalog buku, e-book anggota, reservasi, favorit, dan riwayat pinjam.',
    isStaff: false,
  },
  guru_pegawai: {
    label: 'Guru & Pegawai',
    description: 'Katalog buku, e-book anggota, reservasi, favorit, dan riwayat pinjam.',
    isStaff: false,
  },
};

export const STAFF_ROLES: UserRole[] = ['super_admin', 'admin_perpus', 'petugas', 'kepala_perpus'];

export const ADMIN_ROUTE_PERMISSIONS: Record<AdminRoute, UserRole[]> = {
  dashboard: ['super_admin', 'admin_perpus', 'petugas', 'kepala_perpus'],
  books: ['super_admin', 'admin_perpus', 'petugas', 'kepala_perpus'],
  categories: ['super_admin', 'admin_perpus'],
  authors: ['super_admin', 'admin_perpus'],
  publishers: ['super_admin', 'admin_perpus'],
  shelves: ['super_admin', 'admin_perpus'],
  members: ['super_admin', 'admin_perpus', 'petugas', 'kepala_perpus'],
  loans: ['super_admin', 'admin_perpus', 'petugas'],
  returns: ['super_admin', 'admin_perpus', 'petugas'],
  reservations: ['super_admin', 'admin_perpus', 'petugas'],
  ebooks: ['super_admin', 'admin_perpus', 'kepala_perpus'],
  reviews: ['super_admin', 'admin_perpus', 'kepala_perpus'],
  notifications: ['super_admin', 'admin_perpus', 'petugas'],
  reports: ['super_admin', 'admin_perpus', 'kepala_perpus'],
  users: ['super_admin'],
  settings: ['super_admin'],
};

export function canAccessAdminRoute(role: UserRole | undefined, route: AdminRoute): boolean {
  if (!role) return false;
  return ADMIN_ROUTE_PERMISSIONS[route]?.includes(role) ?? false;
}

export function isStaffRole(role: UserRole | undefined): boolean {
  if (!role) return false;
  return STAFF_ROLES.includes(role);
}
