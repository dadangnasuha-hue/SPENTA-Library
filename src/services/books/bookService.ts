import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  BookRecord,
  CategoryRecord,
  EbookRecord,
  FavoriteRecord,
  MasterRefRecord,
  ReviewRecord,
} from '../../types/library';
import { generateSafeId, isSafeUrl, normalizeCoverUrl, sanitizeCode, sanitizeSafeUrl } from '../../utils/format';
import { logActivity } from '../firebase/activityService';
import { db } from '../firebase/config';
import { OperationType, handleFirestoreError } from '../firebase/errorHandler';

// ---- Books ----
export async function fetchBooks(max = 100): Promise<BookRecord[]> {
  try {
    const q = query(collection(db, 'books'), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BookRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'books');
  }
}

export interface BookInput {
  bookCode: string;
  isbn?: string;
  title: string;
  author: string;
  publisher?: string;
  publishYear: number;
  categoryId?: string;
  categoryName: string;
  language?: string;
  pages?: number;
  synopsis?: string;
  coverUrl?: string;
  shelfLocation?: string;
  totalCopies: number;
  availableCopies: number;
  status: 'available' | 'borrowed' | 'maintenance' | 'archived';
  isFeatured?: boolean;
}

export async function createBook(input: BookInput): Promise<string> {
  const code = sanitizeCode(input.bookCode);
  if (code.length < 2) {
    throw new Error('Kode buku minimal 2 karakter alfanumerik.');
  }
  if (!isSafeUrl(input.coverUrl)) {
    throw new Error('URL sampul harus diawali http://, https://, atau /src/assets/.');
  }
  const existingQ = query(collection(db, 'books'), where('bookCode', '==', code), limit(1));
  const dup = await getDocs(existingQ);
  if (!dup.empty) {
    throw new Error(`Kode buku "${code}" sudah terdaftar. Gunakan kode unik.`);
  }

  const id = generateSafeId('BK');
  const total = Math.max(0, Math.floor(input.totalCopies));
  const avail = Math.min(total, Math.max(0, Math.floor(input.availableCopies)));

  try {
    await setDoc(doc(db, 'books', id), {
      bookCode: code,
      isbn: (input.isbn || '').trim().slice(0, 32),
      title: input.title.trim().slice(0, 180),
      author: input.author.trim().slice(0, 120),
      publisher: (input.publisher || '').trim().slice(0, 120),
      publishYear: Math.min(2100, Math.max(1800, Number(input.publishYear))),
      categoryId: (input.categoryId || '').slice(0, 64),
      categoryName: input.categoryName.trim().slice(0, 80),
      language: (input.language || 'Indonesia').slice(0, 40),
      pages: input.pages ? Math.max(1, Number(input.pages)) : 100,
      synopsis: (input.synopsis || '').trim().slice(0, 2000),
      coverUrl: normalizeCoverUrl(input.coverUrl),
      shelfLocation: (input.shelfLocation || '').trim().slice(0, 64),
      totalCopies: total,
      availableCopies: avail,
      status: avail > 0 ? input.status : input.status === 'available' ? 'borrowed' : input.status,
      borrowCount: 0,
      isFeatured: Boolean(input.isFeatured),
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity('Menambah buku', `${code} - ${input.title}`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `books/${id}`);
  }
}

export async function bulkCreateBooks(
  inputs: BookInput[],
  existingCodes: Set<string>
): Promise<{ created: number; skipped: number }> {
  if (inputs.length === 0) return { created: 0, skipped: 0 };

  const normalizedExisting = new Set(Array.from(existingCodes).map((c) => sanitizeCode(c)));
  const seen = new Set<string>();
  const toCreate: (BookInput & { bookCode: string; title: string; author: string })[] = [];
  let skipped = 0;

  for (const input of inputs) {
    const code = sanitizeCode(input.bookCode).slice(0, 40);
    const title = input.title.trim().slice(0, 180);
    const author = input.author.trim().slice(0, 120);
    if (
      code.length < 2 ||
      title.length < 2 ||
      author.length < 2 ||
      normalizedExisting.has(code) ||
      seen.has(code)
    ) {
      skipped++;
      continue;
    }
    seen.add(code);
    toCreate.push({ ...input, bookCode: code, title, author });
  }

  if (toCreate.length === 0) return { created: 0, skipped };

  const CHUNK_SIZE = 400;
  let created = 0;
  for (let i = 0; i < toCreate.length; i += CHUNK_SIZE) {
    const chunk = toCreate.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const item of chunk) {
      const id = generateSafeId('BK');
      const total = Math.min(10000, Math.max(0, Math.floor(Number(item.totalCopies || 0))));
      const avail = Math.min(total, Math.max(0, Math.floor(Number(item.availableCopies ?? total))));
      const publishYear = Math.min(2100, Math.max(1800, Math.floor(Number(item.publishYear || new Date().getFullYear()))));
      const pages = item.pages ? Math.min(10000, Math.max(1, Math.floor(Number(item.pages)))) : 100;
      batch.set(doc(db, 'books', id), {
        bookCode: item.bookCode,
        isbn: (item.isbn || '').trim().slice(0, 32),
        title: item.title,
        author: item.author,
        publisher: (item.publisher || '').trim().slice(0, 120),
        publishYear,
        categoryId: (item.categoryId || '').slice(0, 64),
        categoryName: (item.categoryName || 'Umum').trim().slice(0, 80) || 'Umum',
        language: (item.language || 'Indonesia').trim().slice(0, 40) || 'Indonesia',
        pages,
        synopsis: (item.synopsis || '').trim().slice(0, 2000),
        coverUrl: normalizeCoverUrl(item.coverUrl),
        shelfLocation: (item.shelfLocation || '').trim().slice(0, 64),
        totalCopies: total,
        availableCopies: avail,
        status: avail > 0 ? item.status : item.status === 'available' ? 'borrowed' : item.status,
        borrowCount: 0,
        isFeatured: Boolean(item.isFeatured),
        isDemo: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
      created += chunk.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'books');
    }
  }

  if (created > 0) {
    await logActivity('Import data buku', `${created} buku ditambahkan (${skipped} dilewati)`);
  }
  return { created, skipped };
}

export async function updateBook(id: string, input: Partial<BookInput>): Promise<void> {
  if (input.coverUrl !== undefined && !isSafeUrl(input.coverUrl)) {
    throw new Error('URL sampul harus diawali http://, https://, atau /src/assets/.');
  }

  const ref = doc(db, 'books', id);
  const currentSnap = await getDoc(ref);
  if (!currentSnap.exists()) {
    throw new Error('Data buku yang akan diperbarui tidak ditemukan.');
  }
  const current = currentSnap.data() as BookRecord;

  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (input.bookCode !== undefined) {
    const code = sanitizeCode(input.bookCode);
    if (code.length < 2) {
      throw new Error('Kode buku minimal 2 karakter alfanumerik.');
    }
    if (code !== current.bookCode) {
      const dup = await getDocs(query(collection(db, 'books'), where('bookCode', '==', code), limit(1)));
      if (!dup.empty && dup.docs[0].id !== id) {
        throw new Error(`Kode buku "${code}" sudah digunakan buku lain.`);
      }
    }
    payload.bookCode = code;
  }
  if (input.isbn !== undefined) payload.isbn = input.isbn.trim().slice(0, 32);
  if (input.title !== undefined) payload.title = input.title.trim().slice(0, 180);
  if (input.author !== undefined) payload.author = input.author.trim().slice(0, 120);
  if (input.publisher !== undefined) payload.publisher = input.publisher.trim().slice(0, 120);
  if (input.publishYear !== undefined) payload.publishYear = Math.min(2100, Math.max(1800, Number(input.publishYear)));
  if (input.categoryId !== undefined) payload.categoryId = input.categoryId.slice(0, 64);
  if (input.categoryName !== undefined) payload.categoryName = input.categoryName.trim().slice(0, 80);
  if (input.language !== undefined) payload.language = input.language.trim().slice(0, 40);
  if (input.pages !== undefined) payload.pages = Math.max(1, Number(input.pages));
  if (input.synopsis !== undefined) payload.synopsis = input.synopsis.trim().slice(0, 2000);
  if (input.coverUrl !== undefined) payload.coverUrl = normalizeCoverUrl(input.coverUrl);
  if (input.shelfLocation !== undefined) payload.shelfLocation = input.shelfLocation.trim().slice(0, 64);

  const nextTotal =
    input.totalCopies !== undefined ? Math.max(0, Math.floor(input.totalCopies)) : current.totalCopies;
  const rawAvail =
    input.availableCopies !== undefined ? Math.max(0, Math.floor(input.availableCopies)) : current.availableCopies;
  const nextAvail = Math.min(nextTotal, rawAvail);

  if (input.totalCopies !== undefined || input.availableCopies !== undefined) {
    payload.totalCopies = nextTotal;
    payload.availableCopies = nextAvail;
  }
  if (input.status !== undefined) {
    payload.status = nextAvail > 0 ? input.status : input.status === 'available' ? 'borrowed' : input.status;
  }
  if (input.isFeatured !== undefined) payload.isFeatured = Boolean(input.isFeatured);

  try {
    await updateDoc(ref, payload);
    await logActivity('Memperbarui buku', String(input.title || current.title || id));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `books/${id}`);
  }
}

export async function deleteBook(id: string, title: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'books', id));
    await logActivity('Menghapus buku', title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `books/${id}`);
  }
}

// ---- Categories ----
export async function fetchCategories(max = 50): Promise<CategoryRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'categories'), limit(max)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export async function createCategory(code: string, name: string, description: string): Promise<string> {
  const id = generateSafeId('CAT');
  try {
    await setDoc(doc(db, 'categories', id), {
      code: sanitizeCode(code).slice(0, 24),
      name: name.trim().slice(0, 80),
      description: description.trim().slice(0, 300),
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity('Menambah kategori', name);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `categories/${id}`);
  }
}

export async function deleteCategory(id: string, name: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', id));
    await logActivity('Menghapus kategori', name);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
}

// ---- Master Reference (Authors, Publishers, Shelves) ----
export async function fetchMasterRefs(colName: 'authors' | 'publishers' | 'shelves', max = 50): Promise<MasterRefRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, colName), limit(max)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MasterRefRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colName);
  }
}

export async function createMasterRef(
  colName: 'authors' | 'publishers' | 'shelves',
  data: { name: string; code?: string; city?: string; zone?: string; bio?: string }
): Promise<string> {
  const prefix = colName === 'authors' ? 'AUT' : colName === 'publishers' ? 'PUB' : 'SHF';
  const id = generateSafeId(prefix);
  const payload: Record<string, unknown> = {
    name: data.name.trim().slice(0, colName === 'shelves' ? 80 : 120),
    isDemo: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (colName === 'authors') payload.bio = (data.bio || '').trim().slice(0, 500);
  if (colName === 'publishers') payload.city = (data.city || '').trim().slice(0, 80);
  if (colName === 'shelves') {
    payload.code = sanitizeCode(data.code || 'RAK').slice(0, 24);
    payload.zone = (data.zone || 'Lantai 1').trim().slice(0, 80);
  }

  try {
    await setDoc(doc(db, colName, id), payload);
    await logActivity(`Menambah ${colName}`, data.name);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${colName}/${id}`);
  }
}

export async function deleteMasterRef(colName: 'authors' | 'publishers' | 'shelves', id: string, name: string): Promise<void> {
  try {
    await deleteDoc(doc(db, colName, id));
    await logActivity(`Menghapus ${colName}`, name);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${id}`);
  }
}

// ---- E-Books ----
export async function fetchEbooks(mode: 'public' | 'member' | 'staff', max = 60): Promise<EbookRecord[]> {
  try {
    let q;
    if (mode === 'staff') {
      q = query(collection(db, 'ebooks'), limit(max));
    } else if (mode === 'member') {
      q = query(
        collection(db, 'ebooks'),
        where('isPublished', '==', true),
        where('accessLevel', 'in', ['public', 'member']),
        limit(max)
      );
    } else {
      q = query(
        collection(db, 'ebooks'),
        where('isPublished', '==', true),
        where('accessLevel', '==', 'public'),
        limit(max)
      );
    }
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EbookRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'ebooks');
  }
}

export interface EbookInput {
  title: string;
  author: string;
  categoryName: string;
  publishYear?: number;
  pages?: number;
  description?: string;
  coverUrl?: string;
  fileUrl?: string;
  accessLevel: 'public' | 'member' | 'restricted';
  isPublished: boolean;
}

export async function createEbook(input: EbookInput): Promise<string> {
  if (!isSafeUrl(input.coverUrl)) {
    throw new Error('URL sampul e-book harus diawali http://, https://, atau /src/assets/.');
  }
  if (!isSafeUrl(input.fileUrl)) {
    throw new Error('URL file PDF harus diawali http:// atau https://.');
  }
  const id = generateSafeId('EBK');
  try {
    await setDoc(doc(db, 'ebooks', id), {
      title: input.title.trim().slice(0, 180),
      author: input.author.trim().slice(0, 120),
      categoryName: input.categoryName.trim().slice(0, 80),
      publishYear: Math.min(2100, Math.max(1800, Number(input.publishYear || new Date().getFullYear()))),
      pages: Math.max(1, Number(input.pages || 24)),
      description: (input.description || '').trim().slice(0, 1500),
      coverUrl: normalizeCoverUrl(input.coverUrl),
      fileUrl: sanitizeSafeUrl(input.fileUrl),
      accessLevel: input.accessLevel,
      isPublished: input.isPublished,
      readCount: 0,
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity('Menambah e-book', input.title);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `ebooks/${id}`);
  }
}

export async function incrementEbookReadCount(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'ebooks', id), {
      readCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking for public visitors
  }
}

export async function deleteEbook(id: string, title: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'ebooks', id));
    await logActivity('Menghapus e-book', title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `ebooks/${id}`);
  }
}

// ---- Favorites ----
export async function fetchUserFavorites(userId: string): Promise<FavoriteRecord[]> {
  try {
    const q = query(collection(db, 'favorites'), where('userId', '==', userId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FavoriteRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'favorites');
  }
}

export async function toggleFavorite(userId: string, book: BookRecord, existingFavId?: string): Promise<string | null> {
  try {
    if (existingFavId) {
      await deleteDoc(doc(db, 'favorites', existingFavId));
      return null;
    }
    const id = generateSafeId('FAV');
    await setDoc(doc(db, 'favorites', id), {
      userId,
      bookId: book.id,
      bookTitle: book.title.slice(0, 180),
      author: book.author.slice(0, 120),
      coverUrl: normalizeCoverUrl(book.coverUrl).slice(0, 500),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'favorites');
  }
}

// ---- Reviews ----
export async function fetchReviews(bookId?: string, max = 50): Promise<ReviewRecord[]> {
  try {
    const q = bookId
      ? query(collection(db, 'reviews'), where('bookId', '==', bookId), limit(max))
      : query(collection(db, 'reviews'), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function createReview(input: {
  bookId: string;
  bookTitle: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
}): Promise<string> {
  const id = generateSafeId('REV');
  try {
    await setDoc(doc(db, 'reviews', id), {
      bookId: input.bookId,
      bookTitle: input.bookTitle.slice(0, 180),
      userId: input.userId,
      authorName: input.authorName.slice(0, 120),
      rating: Math.min(5, Math.max(1, Number(input.rating))),
      comment: input.comment.trim().slice(0, 800),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
  }
}

export async function deleteReview(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${id}`);
  }
}
