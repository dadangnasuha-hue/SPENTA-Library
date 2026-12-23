import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { DEFAULT_SETTINGS } from '../../constants/library';
import type {
  BookRecord,
  LibrarySettings,
  LoanRecord,
  MemberRecord,
  NotificationRecord,
  ReservationRecord,
} from '../../types/library';
import { generateSafeId, toDate } from '../../utils/format';
import { logActivity } from '../firebase/activityService';
import { auth, db } from '../firebase/config';
import { OperationType, handleFirestoreError } from '../firebase/errorHandler';

export async function fetchLoans(scope: 'staff' | 'member', userId?: string, max = 100): Promise<LoanRecord[]> {
  try {
    const q =
      scope === 'staff'
        ? query(collection(db, 'loans'), limit(max))
        : query(collection(db, 'loans'), where('memberUserId', '==', userId || ''), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LoanRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'loans');
  }
}

export async function createLoanTransaction(params: {
  member: MemberRecord;
  book: BookRecord;
  copyCode?: string;
  durationDays: number;
  notes?: string;
}): Promise<string> {
  const officer = auth.currentUser;
  if (!officer) throw new Error('Anda harus masuk sebagai petugas untuk mencatat peminjaman.');
  if (params.member.status !== 'active') {
    throw new Error('Anggota berstatus tidak aktif atau sedang ditangguhkan.');
  }

  // Re-verify active loan count from Firestore to prevent stale-UI bypass
  const activeSnap = await getDocs(
    query(collection(db, 'loans'), where('memberId', '==', params.member.id), limit(30))
  );
  const activeCount = activeSnap.docs.filter((d) => (d.data() as LoanRecord).status !== 'returned').length;
  const maxLimit = params.member.maxLoanLimit || DEFAULT_SETTINGS.maxBooksPerMember;
  if (activeCount >= maxLimit) {
    throw new Error(`Anggota telah mencapai batas maksimal peminjaman aktif (${maxLimit} buku).`);
  }

  const loanId = generateSafeId('LN');
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + Math.max(1, params.durationDays));

  try {
    await runTransaction(db, async (tx) => {
      const bookRef = doc(db, 'books', params.book.id);
      const bookSnap = await tx.get(bookRef);
      if (!bookSnap.exists()) {
        throw new Error('BUSINESS:Data buku tidak ditemukan.');
      }
      const bookData = bookSnap.data() as BookRecord;
      if (bookData.status === 'maintenance' || bookData.status === 'archived') {
        throw new Error('BUSINESS:Buku sedang dalam perawatan atau diarsipkan sehingga tidak dapat dipinjam.');
      }
      if (bookData.availableCopies <= 0) {
        throw new Error('BUSINESS:Stok eksemplar buku ini sedang habis.');
      }

      const nextAvail = bookData.availableCopies - 1;
      tx.update(bookRef, {
        availableCopies: nextAvail,
        borrowCount: (bookData.borrowCount || 0) + 1,
        status: nextAvail === 0 ? 'borrowed' : bookData.status,
        updatedAt: serverTimestamp(),
      });

      const loanRef = doc(db, 'loans', loanId);
      tx.set(loanRef, {
        loanCode: loanId,
        memberId: params.member.id,
        memberUserId: params.member.userId || '',
        memberName: params.member.fullName.slice(0, 120),
        bookId: params.book.id,
        bookTitle: bookData.title.slice(0, 180),
        copyCode: (params.copyCode || `${bookData.bookCode}-01`).slice(0, 48),
        officerUid: officer.uid,
        loanDate: serverTimestamp(),
        dueDate: Timestamp.fromDate(dueDate),
        status: 'borrowed',
        fineAmount: 0,
        notes: (params.notes || '').trim().slice(0, 400),
        isDemo: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    if (params.member.userId) {
      await createNotification({
        recipientUid: params.member.userId,
        title: 'Peminjaman Berhasil',
        message: `Buku "${params.book.title}" telah dipinjam. Jatuh tempo pengembalian: ${dueDate.toLocaleDateString('id-ID')}.`,
        type: 'loan',
      });
    }

    await logActivity('Transaksi peminjaman', `${loanId} - ${params.member.fullName} (${params.book.title})`);
    return loanId;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('BUSINESS:')) {
      throw new Error(error.message.replace('BUSINESS:', ''));
    }
    handleFirestoreError(error, OperationType.WRITE, `loans/${loanId}`);
  }
}

export async function processReturnTransaction(params: {
  loan: LoanRecord;
  conditionOnReturn: string;
  finePerDay: number;
  notes?: string;
}): Promise<{ lateDays: number; fineAmount: number; stockRestored: boolean }> {
  const isLost = params.conditionOnReturn === 'Hilang';
  const isSeverelyDamaged = params.conditionOnReturn === 'Rusak Berat';
  const stockRestored = !isLost && !isSeverelyDamaged;

  let lateDays = 0;
  let fineAmount = 0;

  try {
    await runTransaction(db, async (tx) => {
      const loanRef = doc(db, 'loans', params.loan.id);
      const bookRef = doc(db, 'books', params.loan.bookId);

      const loanSnap = await tx.get(loanRef);
      if (!loanSnap.exists()) {
        throw new Error('BUSINESS:Transaksi peminjaman tidak ditemukan.');
      }
      const loanData = loanSnap.data() as LoanRecord;
      if (loanData.status === 'returned') {
        throw new Error('BUSINESS:Transaksi ini sudah dikembalikan sebelumnya.');
      }

      const now = new Date();
      const due = toDate(loanData.dueDate);
      lateDays = due ? Math.max(0, Math.floor((now.getTime() - due.getTime()) / (1000 * 60 * 60 * 24))) : 0;
      fineAmount = lateDays * Math.max(0, params.finePerDay);

      const bookSnap = await tx.get(bookRef);

      const conditionNote = isLost
        ? ' [Buku Hilang — stok tersedia tidak ditambah]'
        : isSeverelyDamaged
          ? ' [Rusak Berat — perlu perawatan sebelum dipinjam ulang]'
          : '';
      const combinedNotes = `${params.notes || loanData.notes || ''}${conditionNote}`.trim().slice(0, 400);

      tx.update(loanRef, {
        status: 'returned',
        returnDate: serverTimestamp(),
        fineAmount,
        conditionOnReturn: params.conditionOnReturn.slice(0, 64),
        notes: combinedNotes,
        updatedAt: serverTimestamp(),
      });

      if (bookSnap.exists() && stockRestored) {
        const b = bookSnap.data() as BookRecord;
        const nextAvail = Math.min(b.totalCopies, b.availableCopies + 1);
        tx.update(bookRef, {
          availableCopies: nextAvail,
          status: b.status === 'borrowed' && nextAvail > 0 ? 'available' : b.status,
          updatedAt: serverTimestamp(),
        });
      }
    });

    if (params.loan.memberUserId) {
      await createNotification({
        recipientUid: params.loan.memberUserId,
        title: 'Pengembalian Tercatat',
        message: `Buku "${params.loan.bookTitle}" telah dikembalikan (${params.conditionOnReturn})${
          lateDays > 0 ? ` dengan denda keterlambatan Rp${fineAmount.toLocaleString('id-ID')}` : ''
        }.`,
        type: 'return',
      });
    }

    await logActivity(
      'Transaksi pengembalian',
      `${params.loan.loanCode} - ${params.conditionOnReturn} - Denda Rp${fineAmount}`
    );
    return { lateDays, fineAmount, stockRestored };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('BUSINESS:')) {
      throw new Error(error.message.replace('BUSINESS:', ''));
    }
    handleFirestoreError(error, OperationType.UPDATE, `loans/${params.loan.id}`);
  }
}

// ---- Reservations ----
export async function fetchReservations(scope: 'staff' | 'member', userId?: string): Promise<ReservationRecord[]> {
  try {
    const q =
      scope === 'staff'
        ? query(collection(db, 'reservations'), limit(100))
        : query(collection(db, 'reservations'), where('userId', '==', userId || ''), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ReservationRecord, 'id'>) }))
      .sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reservations');
  }
}

export function subscribeReservations(
  scope: 'staff' | 'member',
  userId: string | undefined,
  onData: (rows: ReservationRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q =
    scope === 'staff'
      ? query(collection(db, 'reservations'), limit(100))
      : query(collection(db, 'reservations'), where('userId', '==', userId || ''), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ReservationRecord, 'id'>) }))
        .sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));
      onData(rows);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        console.error('Reservation listener error:', error);
      }
    }
  );
}

export async function createReservation(book: BookRecord, userId: string, memberName: string): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('BUSINESS:Sesi login berakhir. Silakan masuk kembali dengan akun Google.');
  }
  if (!currentUser.emailVerified) {
    throw new Error('BUSINESS:Email akun Google Anda belum terverifikasi sehingga reservasi tidak dapat disimpan.');
  }
  if (currentUser.uid !== userId) {
    throw new Error('BUSINESS:Identitas akun tidak sesuai. Silakan muat ulang halaman lalu coba lagi.');
  }

  // Ensure Firebase Auth ID token is fresh before Firestore security rules run
  await currentUser.getIdToken();

  // Prevent duplicate active pending reservation by the same user for the same book
  try {
    const existing = await getDocs(
      query(collection(db, 'reservations'), where('userId', '==', currentUser.uid), limit(50))
    );
    const alreadyPending = existing.docs.some((d) => {
      const r = d.data() as ReservationRecord;
      return r.bookId === book.id && r.status === 'pending';
    });
    if (alreadyPending) {
      throw new Error('BUSINESS:Anda sudah memiliki antrean reservasi yang menunggu untuk buku ini.');
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('BUSINESS:')) {
      throw new Error(error.message.replace('BUSINESS:', ''));
    }
    handleFirestoreError(error, OperationType.LIST, 'reservations');
  }

  const safeTitle = (book.title || '').trim().slice(0, 180) || 'Buku';
  const safeMemberName = (memberName || currentUser.displayName || currentUser.email || 'Anggota SPENTA')
    .trim()
    .slice(0, 120);

  const id = generateSafeId('RSV');
  try {
    await setDoc(doc(db, 'reservations', id), {
      bookId: book.id,
      bookTitle: safeTitle,
      userId: currentUser.uid,
      memberName: safeMemberName,
      status: 'pending',
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reservations/${id}`);
  }
}

export async function updateReservationStatus(
  id: string,
  status: ReservationRecord['status'],
  notify?: { userId: string; bookTitle: string }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reservations', id), {
      status,
      updatedAt: serverTimestamp(),
    });
    if (notify?.userId && (status === 'approved' || status === 'cancelled' || status === 'fulfilled')) {
      const label =
        status === 'approved'
          ? 'disetujui. Silakan ambil buku di meja layanan.'
          : status === 'fulfilled'
            ? 'telah selesai diproses menjadi peminjaman.'
            : 'dibatalkan oleh petugas.';
      await createNotification({
        recipientUid: notify.userId,
        title: `Reservasi ${status === 'approved' ? 'Disetujui' : status === 'fulfilled' ? 'Selesai' : 'Dibatalkan'}`,
        message: `Reservasi buku "${notify.bookTitle}" ${label}`,
        type: 'reservation',
      });
    }
    await logActivity('Update reservasi', `${id} → ${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reservations/${id}`);
  }
}

// ---- Notifications ----
export async function fetchNotifications(scope: 'staff' | 'member', userId?: string): Promise<NotificationRecord[]> {
  try {
    const q =
      scope === 'staff'
        ? query(collection(db, 'notifications'), limit(50))
        : query(collection(db, 'notifications'), where('recipientUid', 'in', [userId || '', 'all']), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationRecord, 'id'>) }))
      .sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export async function createNotification(input: {
  recipientUid: string;
  title: string;
  message: string;
  type: NotificationRecord['type'];
  throwOnError?: boolean;
}): Promise<string> {
  const id = generateSafeId('NTF');
  try {
    await setDoc(doc(db, 'notifications', id), {
      recipientUid: input.recipientUid.slice(0, 128),
      title: input.title.trim().slice(0, 140),
      message: input.message.trim().slice(0, 500),
      type: input.type,
      isRead: false,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    if (input.throwOnError) {
      handleFirestoreError(error, OperationType.CREATE, `notifications/${id}`);
    }
    console.warn('Notification skipped:', error);
    return id;
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', id), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${id}`);
  }
}

// ---- Settings ----
export async function fetchLibrarySettings(): Promise<LibrarySettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'library'));
    if (!snap.exists()) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<LibrarySettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveLibrarySettings(settings: LibrarySettings): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'library'), {
      schoolName: settings.schoolName.trim().slice(0, 160),
      libraryName: settings.libraryName.trim().slice(0, 120),
      tagline: settings.tagline.trim().slice(0, 160),
      loanDurationDays: Math.min(90, Math.max(1, Number(settings.loanDurationDays))),
      maxBooksPerMember: Math.min(20, Math.max(1, Number(settings.maxBooksPerMember))),
      finePerDay: Math.max(0, Number(settings.finePerDay)),
      openHours: settings.openHours.trim().slice(0, 120),
      address: settings.address.trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    });
    await logActivity('Memperbarui pengaturan', settings.libraryName);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/library');
  }
}
