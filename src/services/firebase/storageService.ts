import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, storage } from './config';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_PDF_TYPES = new Set(['application/pdf']);
const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB

function safeFileName(originalName: string): string {
  const cleaned = originalName
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
  return `${Date.now()}-${cleaned || 'file'}`;
}

function uploadWithProgress(
  path: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const storageRef = ref(storage, path);
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });
    task.on(
      'state_changed',
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (error) => {
        const code = (error as { code?: string }).code || '';
        if (code === 'storage/unauthorized') {
          reject(
            new Error(
              'Unggahan ditolak oleh aturan Firebase Storage. Pastikan aturan Storage sudah diaktifkan di Firebase Console atau gunakan URL HTTPS.'
            )
          );
          return;
        }
        reject(new Error(`Gagal mengunggah file: ${error.message}`));
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function uploadCoverImage(
  file: File,
  folder: 'books' | 'ebooks',
  onProgress?: (percent: number) => void
): Promise<string> {
  if (!auth.currentUser) {
    throw new Error('Anda harus masuk terlebih dahulu untuk mengunggah sampul.');
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Format gambar tidak didukung. Gunakan JPG, PNG, atau WebP.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Ukuran file sampul melebihi batas maksimal 2 MB.');
  }
  const path = `covers/${folder}/${safeFileName(file.name)}`;
  return uploadWithProgress(path, file, onProgress);
}

export async function uploadEbookPdf(
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (!auth.currentUser) {
    throw new Error('Anda harus masuk terlebih dahulu untuk mengunggah e-book.');
  }
  if (!ALLOWED_PDF_TYPES.has(file.type) && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Format file e-book harus berupa PDF.');
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('Ukuran file PDF melebihi batas maksimal 15 MB.');
  }
  const path = `ebooks/${safeFileName(file.name)}`;
  return uploadWithProgress(path, file, onProgress);
}
