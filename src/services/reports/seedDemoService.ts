import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { DEFAULT_SETTINGS, MEDIA_ASSETS } from '../../constants/library';
import { db } from '../firebase/config';
import { OperationType, handleFirestoreError } from '../firebase/errorHandler';
import { logActivity } from '../firebase/activityService';

export async function seedDemoLibraryData(): Promise<void> {
  const sentinel = await getDoc(doc(db, 'books', 'BK-DEMO-001'));
  if (sentinel.exists()) {
    return;
  }
  const batch = writeBatch(db);

  // Settings
  batch.set(doc(db, 'settings', 'library'), {
    ...DEFAULT_SETTINGS,
    updatedAt: serverTimestamp(),
  });

  // Categories (<= 6 docs)
  const categories = [
    { id: 'CAT-DEMO-SEJ', code: '900', name: 'Sejarah & Budaya Cirebon', description: 'Sejarah Nusantara, Cirebon, dan kearifan lokal.' },
    { id: 'CAT-DEMO-IPA', code: '500', name: 'Sains & Matematika', description: 'Buku ajar, atlas sains, dan eksperimen IPA.' },
    { id: 'CAT-DEMO-TIK', code: '004', name: 'Literasi Digital & Informatika', description: 'Teknologi informasi, keamanan digital, dan logika komputasi.' },
    { id: 'CAT-DEMO-SAS', code: '800', name: 'Sastra & Fiksi Remaja', description: 'Novel, kumpulan cerpen, puisi, dan literasi kreatif.' },
  ];
  for (const c of categories) {
    batch.set(doc(db, 'categories', c.id), {
      code: c.code,
      name: c.name,
      description: c.description,
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Shelves
  const shelves = [
    { id: 'SHF-DEMO-A1', code: 'RAK-A1', name: 'Rak Sejarah & Sosial', zone: 'Sayap Barat Lantai 1' },
    { id: 'SHF-DEMO-B2', code: 'RAK-B2', name: 'Rak Sains & Informatika', zone: 'Sayap Timur Lantai 1' },
    { id: 'SHF-DEMO-C1', code: 'RAK-C1', name: 'Rak Fiksi & Sastra', zone: 'Pojok Baca Lantai 2' },
  ];
  for (const s of shelves) {
    batch.set(doc(db, 'shelves', s.id), {
      code: s.code,
      name: s.name,
      zone: s.zone,
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Authors
  const authors = [
    { id: 'AUT-DEMO-01', name: 'Dr. R. Suryadi', bio: 'Peneliti sejarah pesisir utara Jawa Barat.' },
    { id: 'AUT-DEMO-02', name: 'Nadia Kusuma, S.Si.', bio: 'Penulis buku pengayaan IPA SMP.' },
    { id: 'AUT-DEMO-03', name: 'Arif Pratama', bio: 'Praktisi edukasi literasi digital.' },
    { id: 'AUT-DEMO-04', name: 'Dewi Larasati', bio: 'Novelis fiksi remaja Nusantara.' },
  ];
  for (const a of authors) {
    batch.set(doc(db, 'authors', a.id), {
      name: a.name,
      bio: a.bio,
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Publishers
  const publishers = [
    { id: 'PUB-DEMO-01', name: 'Pustaka Caruban', city: 'Kota Cirebon' },
    { id: 'PUB-DEMO-02', name: 'Erlangga Edukasi', city: 'Jakarta' },
    { id: 'PUB-DEMO-03', name: 'Gramedia Literasi', city: 'Jakarta' },
  ];
  for (const p of publishers) {
    batch.set(doc(db, 'publishers', p.id), {
      name: p.name,
      city: p.city,
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Books (4 rich featured books using generated covers)
  const books = [
    {
      id: 'BK-DEMO-001',
      bookCode: 'SPT-SEJ-001',
      isbn: '978-602-8910-11-4',
      title: 'Jejak Bahari & Arsitektur Keraton Cirebon',
      author: 'Dr. R. Suryadi',
      publisher: 'Pustaka Caruban',
      publishYear: 2024,
      categoryId: 'CAT-DEMO-SEJ',
      categoryName: 'Sejarah & Budaya Cirebon',
      language: 'Indonesia',
      pages: 214,
      synopsis: 'Menelusuri sejarah pesisir Cirebon sebagai simpul perdagangan Nusantara melalui ragam arsitektur gapura, motif batik megamendung, dan catatan pelabuhan kuno.',
      coverUrl: MEDIA_ASSETS.coverNusantara,
      shelfLocation: 'RAK-A1',
      totalCopies: 6,
      availableCopies: 5,
      status: 'available',
      borrowCount: 28,
      isFeatured: true,
    },
    {
      id: 'BK-DEMO-002',
      bookCode: 'SPT-IPA-002',
      isbn: '978-602-4420-88-2',
      title: 'Atlas Eksperimen Sains & Optik untuk SMP',
      author: 'Nadia Kusuma, S.Si.',
      publisher: 'Erlangga Edukasi',
      publishYear: 2025,
      categoryId: 'CAT-DEMO-IPA',
      categoryName: 'Sains & Matematika',
      language: 'Indonesia',
      pages: 268,
      synopsis: 'Panduan visual yang membahas anatomi tumbuhan, pembiasan cahaya prisma, hingga orbit planet dengan proyek pengamatan sederhana di sekolah.',
      coverUrl: MEDIA_ASSETS.coverScience,
      shelfLocation: 'RAK-B2',
      totalCopies: 8,
      availableCopies: 6,
      status: 'available',
      borrowCount: 34,
      isFeatured: true,
    },
    {
      id: 'BK-DEMO-003',
      bookCode: 'SPT-TIK-003',
      isbn: '978-623-1120-45-9',
      title: 'Cerdas Berliterasi Digital & Berpikir Komputasional',
      author: 'Arif Pratama',
      publisher: 'Gramedia Literasi',
      publishYear: 2025,
      categoryId: 'CAT-DEMO-TIK',
      categoryName: 'Literasi Digital & Informatika',
      language: 'Indonesia',
      pages: 192,
      synopsis: 'Membekali pelajar SMP dengan etika bermedia sosial, verifikasi informasi, keamanan privasi daring, serta dasar algoritma pemecahan masalah.',
      coverUrl: MEDIA_ASSETS.coverLiterasi,
      shelfLocation: 'RAK-B2',
      totalCopies: 5,
      availableCopies: 4,
      status: 'available',
      borrowCount: 41,
      isFeatured: true,
    },
    {
      id: 'BK-DEMO-004',
      bookCode: 'SPT-SAS-004',
      isbn: '978-623-7741-09-1',
      title: 'Catatan di Beranda Sekolah',
      author: 'Dewi Larasati',
      publisher: 'Pustaka Caruban',
      publishYear: 2024,
      categoryId: 'CAT-DEMO-SAS',
      categoryName: 'Sastra & Fiksi Remaja',
      language: 'Indonesia',
      pages: 176,
      synopsis: 'Kumpulan kisah hangat tentang persahabatan, semangat membaca, dan mimpi para siswa di sudut halaman sekolah yang teduh di kota pesisir.',
      coverUrl: MEDIA_ASSETS.coverSastra,
      shelfLocation: 'RAK-C1',
      totalCopies: 7,
      availableCopies: 7,
      status: 'available',
      borrowCount: 19,
      isFeatured: true,
    },
  ];
  for (const b of books) {
    batch.set(doc(db, 'books', b.id), {
      ...b,
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // E-books (public + member + restricted samples)
  const ebooks = [
    {
      id: 'EBK-DEMO-001',
      title: 'Panduan Literasi Digital Pelajar SPENTA',
      author: 'Tim Literasi SMPN 3 Cirebon',
      categoryName: 'Literasi Digital & Informatika',
      publishYear: 2025,
      pages: 48,
      description: 'Modul ringkas mengenai etika digital, cara menelusuri referensi terpercaya, dan tips menjaga keamanan akun sekolah.',
      coverUrl: MEDIA_ASSETS.coverLiterasi,
      fileUrl: '',
      accessLevel: 'public',
      isPublished: true,
      readCount: 62,
    },
    {
      id: 'EBK-DEMO-002',
      title: 'Ensiklopedia Mini Sejarah Kota Cirebon',
      author: 'Dr. R. Suryadi',
      categoryName: 'Sejarah & Budaya Cirebon',
      publishYear: 2024,
      pages: 72,
      description: 'Bacaan pengayaan muatan lokal khusus anggota perpustakaan yang membahas sejarah pelabuhan dan seni tradisi Cirebon.',
      coverUrl: MEDIA_ASSETS.coverNusantara,
      fileUrl: '',
      accessLevel: 'member',
      isPublished: true,
      readCount: 44,
    },
    {
      id: 'EBK-DEMO-003',
      title: 'Modul Sains Terapan & Praktikum Terpadu',
      author: 'Nadia Kusuma, S.Si.',
      categoryName: 'Sains & Matematika',
      publishYear: 2025,
      pages: 64,
      description: 'Ringkasan lembar kerja laboratorium optik, ekosistem, dan astronomi dasar untuk kelas VII–IX.',
      coverUrl: MEDIA_ASSETS.coverScience,
      fileUrl: '',
      accessLevel: 'public',
      isPublished: true,
      readCount: 38,
    },
  ];
  for (const e of ebooks) {
    batch.set(doc(db, 'ebooks', e.id), {
      ...e,
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Members (labeled DEMO)
  const members = [
    {
      id: 'MBR-DEMO-001',
      memberCode: 'SPENTA-2026-001',
      fullName: 'Raka Mahendra (DEMO)',
      identityNumber: '0098412301',
      memberType: 'siswa',
      className: 'VIII-A',
      gender: 'L',
      email: 'raka.demo@smpn3cirebon.sch.id',
      phone: '081200000101',
      address: 'Cirebon',
      status: 'active',
      maxLoanLimit: 3,
    },
    {
      id: 'MBR-DEMO-002',
      memberCode: 'SPENTA-2026-002',
      fullName: 'Siti Aulia Rahma (DEMO)',
      identityNumber: '0098412302',
      memberType: 'siswa',
      className: 'IX-B',
      gender: 'P',
      email: 'siti.demo@smpn3cirebon.sch.id',
      phone: '081200000102',
      address: 'Cirebon',
      status: 'active',
      maxLoanLimit: 3,
    },
    {
      id: 'MBR-DEMO-003',
      memberCode: 'SPENTA-GURU-001',
      fullName: 'Budi Santoso, S.Pd. (DEMO)',
      identityNumber: '198504122010011005',
      memberType: 'guru',
      className: 'Mapel IPA',
      gender: 'L',
      email: 'budi.demo@smpn3cirebon.sch.id',
      phone: '081200000103',
      address: 'Kota Cirebon',
      status: 'active',
      maxLoanLimit: 5,
    },
  ];
  for (const m of members) {
    batch.set(doc(db, 'members', m.id), {
      ...m,
      photoURL: '',
      isDemo: true,
      registeredAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Public announcement notification
  batch.set(doc(db, 'notifications', 'NTF-DEMO-001'), {
    recipientUid: 'all',
    title: 'Selamat Datang di SPENTA LIBRARY DIGITAL',
    message: 'Data katalog demo (berlabel DEMO) telah dimuat untuk memudahkan pengujian sistem perpustakaan SMP Negeri 3 Kota Cirebon.',
    type: 'announcement',
    isRead: false,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    await logActivity('Memuat data DEMO', 'Katalog, kategori, rak, e-book, dan anggota contoh');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch/seedDemo');
  }
}
