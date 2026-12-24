import { readSheet } from 'read-excel-file/browser';
import type { BookInput } from '../services/books/bookService';
import type { CategoryRecord } from '../types/library';
import { exportToCsv, exportToExcel, normalizeCoverUrl, sanitizeCode } from './format';

export interface ParsedBookRow {
  rowNumber: number;
  data: BookInput;
  status: 'ready' | 'duplicate' | 'invalid';
  message?: string;
}

export interface BookImportParseResult {
  rows: ParsedBookRow[];
  detectedColumns: string[];
  fileName: string;
}

const MAX_IMPORT_ROWS = 500;
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

type FieldKey = keyof BookInput;

const HEADER_ALIASES: Record<string, FieldKey> = {
  kodebuku: 'bookCode',
  kode: 'bookCode',
  idbuku: 'bookCode',
  bookcode: 'bookCode',
  kodeinventaris: 'bookCode',

  isbn: 'isbn',

  judul: 'title',
  judulbuku: 'title',
  title: 'title',

  penulis: 'author',
  pengarang: 'author',
  author: 'author',

  penerbit: 'publisher',
  publisher: 'publisher',

  tahun: 'publishYear',
  tahunterbit: 'publishYear',
  publishyear: 'publishYear',
  year: 'publishYear',

  kategori: 'categoryName',
  category: 'categoryName',
  categoryname: 'categoryName',

  bahasa: 'language',
  language: 'language',

  halaman: 'pages',
  jumlahhalaman: 'pages',
  pages: 'pages',

  rak: 'shelfLocation',
  lokasirak: 'shelfLocation',
  shelflocation: 'shelfLocation',
  shelf: 'shelfLocation',

  total: 'totalCopies',
  totaleksemplar: 'totalCopies',
  stok: 'totalCopies',
  jumlah: 'totalCopies',
  totalcopies: 'totalCopies',

  tersedia: 'availableCopies',
  eksemplartersedia: 'availableCopies',
  availablecopies: 'availableCopies',
  available: 'availableCopies',

  status: 'status',
  sinopsis: 'synopsis',
  deskripsi: 'synopsis',
  synopsis: 'synopsis',

  sampul: 'coverUrl',
  urlsampul: 'coverUrl',
  cover: 'coverUrl',
  coverurl: 'coverUrl',
};

function normalizeHeader(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function cleanCell(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  if (raw instanceof Date) return String(raw.getFullYear());
  let s = String(raw).trim();
  if (/^'[=+\-@]/.test(s)) {
    s = s.slice(1);
  }
  return s.trim();
}

function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/).find((l) => l.trim().length > 0) || '';
  let inQuotes = false;
  let commas = 0;
  let semis = 0;
  let tabs = 0;
  for (let i = 0; i < firstLine.length; i++) {
    const ch = firstLine[i];
    if (ch === '"') {
      if (inQuotes && firstLine[i + 1] === '"') {
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes) {
      if (ch === ',') commas++;
      else if (ch === ';') semis++;
      else if (ch === '\t') tabs++;
    }
  }
  if (tabs > commas && tabs > semis) return '\t';
  if (semis > commas) return ';';
  return ',';
}

function parseDelimitedText(text: string, delimiter: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (ch === '"') {
      if (inQuotes && cleaned[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      row.push(cell.trim());
      cell = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && cleaned[i + 1] === '\n') i++;
      row.push(cell.trim());
      cell = '';
      if (row.some((c) => c.length > 0)) {
        rows.push(row);
      }
      row = [];
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) {
    rows.push(row);
  }
  return rows;
}

function parseSpreadsheetXml(xmlText: string): string[][] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('Format file XML/Excel (.xls) tidak dapat dibaca. Simpan ulang sebagai .xlsx atau .csv.');
  }
  const xmlRows = Array.from(doc.getElementsByTagName('Row'));
  const matrix: string[][] = [];
  for (const r of xmlRows) {
    const cells = Array.from(r.getElementsByTagName('Cell'));
    const out: string[] = [];
    for (const c of cells) {
      const idxAttr = c.getAttribute('ss:Index') || c.getAttribute('Index');
      if (idxAttr) {
        const target = Number(idxAttr) - 1;
        while (out.length < target) out.push('');
      }
      const dataEl = c.getElementsByTagName('Data')[0];
      out.push((dataEl?.textContent || '').trim());
    }
    if (out.some((v) => v.length > 0)) {
      matrix.push(out);
    }
  }
  return matrix;
}

function parseBookStatus(raw: string, avail: number): BookInput['status'] {
  const v = raw.toLowerCase().trim();
  if (v.includes('pinjam') || v.includes('borrow')) return 'borrowed';
  if (v.includes('rawat') || v.includes('maint')) return 'maintenance';
  if (v.includes('arsip') || v.includes('archiv')) return 'archived';
  return avail > 0 ? 'available' : 'borrowed';
}

export async function parseBookImportFile(
  file: File,
  existingCodes: Set<string>,
  categories: CategoryRecord[]
): Promise<BookImportParseResult> {
  if (file.size === 0) {
    throw new Error('File yang dipilih kosong.');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Ukuran file maksimal 5 MB.');
  }

  const lowerName = file.name.toLowerCase();
  let matrix: string[][];

  if (lowerName.endsWith('.xlsx')) {
    const sheetData = await readSheet(file);
    matrix = sheetData.map((row) => row.map(cleanCell));
  } else if (lowerName.endsWith('.csv') || lowerName.endsWith('.tsv') || lowerName.endsWith('.txt')) {
    const text = await file.text();
    const delimiter = lowerName.endsWith('.tsv') ? '\t' : detectDelimiter(text);
    matrix = parseDelimitedText(text, delimiter);
  } else if (lowerName.endsWith('.xls')) {
    const text = await file.text();
    if (text.trimStart().startsWith('<')) {
      matrix = parseSpreadsheetXml(text);
    } else {
      throw new Error('Format .xls lama belum didukung. Buka di Excel lalu simpan ulang sebagai .xlsx atau .csv.');
    }
  } else {
    throw new Error('Format file belum didukung. Gunakan file .xlsx, .csv, atau .xls hasil ekspor aplikasi.');
  }

  const nonEmptyRows = matrix.filter((r) => r.some((cell) => cleanCell(cell).length > 0));
  if (nonEmptyRows.length < 2) {
    throw new Error('File harus berisi minimal 1 baris header kolom dan 1 baris data buku.');
  }

  const headerRow = nonEmptyRows[0].map(cleanCell);
  const colMap: { index: number; field: FieldKey; label: string }[] = [];
  const usedFields = new Set<FieldKey>();

  headerRow.forEach((label, index) => {
    const mapped = HEADER_ALIASES[normalizeHeader(label)];
    if (mapped && !usedFields.has(mapped)) {
      colMap.push({ index, field: mapped, label });
      usedFields.add(mapped);
    }
  });

  if (!usedFields.has('title')) {
    throw new Error('Kolom "Judul" tidak ditemukan. Unduh template untuk format yang benar.');
  }

  const currentYear = new Date().getFullYear();
  const dataRows = nonEmptyRows.slice(1, MAX_IMPORT_ROWS + 1);
  const existingNormalized = new Set(Array.from(existingCodes).map((c) => sanitizeCode(c)));
  const seenInFile = new Set<string>();

  const rows: ParsedBookRow[] = dataRows.map((cells, idx) => {
    const rowNumber = idx + 2;
    const rawMap: Partial<Record<FieldKey, string>> = {};
    for (const col of colMap) {
      rawMap[col.field] = cleanCell(cells[col.index]);
    }

    const isbn = (rawMap.isbn || '').trim().slice(0, 32);
    const rawCode = rawMap.bookCode || (isbn ? `BK-${isbn}` : '');
    const bookCode = sanitizeCode(rawCode).slice(0, 40);
    const title = (rawMap.title || '').trim().slice(0, 180);
    const author = (rawMap.author || '').trim().slice(0, 120);
    const publisher = (rawMap.publisher || '').trim().slice(0, 120);
    const categoryName = (rawMap.categoryName || categories[0]?.name || 'Umum').trim().slice(0, 80);
    const matchedCat = categories.find(
      (c) => c.name.toLowerCase() === categoryName.toLowerCase()
    );

    const parsedYear = Number(rawMap.publishYear || currentYear);
    const publishYear = Number.isFinite(parsedYear)
      ? Math.min(2100, Math.max(1800, Math.floor(parsedYear)))
      : currentYear;

    const parsedPages = Number(rawMap.pages || 100);
    const pages = Number.isFinite(parsedPages) && parsedPages >= 1
      ? Math.min(10000, Math.floor(parsedPages))
      : 100;

    const parsedTotal = rawMap.totalCopies !== undefined && rawMap.totalCopies !== ''
      ? Number(rawMap.totalCopies)
      : 1;
    const totalCopies = Number.isFinite(parsedTotal)
      ? Math.min(10000, Math.max(0, Math.floor(parsedTotal)))
      : 1;

    const parsedAvail = rawMap.availableCopies !== undefined && rawMap.availableCopies !== ''
      ? Number(rawMap.availableCopies)
      : totalCopies;
    const availableCopies = Number.isFinite(parsedAvail)
      ? Math.min(totalCopies, Math.max(0, Math.floor(parsedAvail)))
      : totalCopies;

    const data: BookInput = {
      bookCode,
      isbn,
      title,
      author,
      publisher,
      publishYear,
      categoryId: matchedCat?.id || '',
      categoryName,
      language: (rawMap.language || 'Indonesia').trim().slice(0, 40),
      pages,
      synopsis: (rawMap.synopsis || '').trim().slice(0, 2000),
      coverUrl: normalizeCoverUrl(rawMap.coverUrl),
      shelfLocation: (rawMap.shelfLocation || '').trim().slice(0, 64),
      totalCopies,
      availableCopies,
      status: parseBookStatus(rawMap.status || '', availableCopies),
      isFeatured: false,
    };

    if (bookCode.length < 2) {
      return { rowNumber, data, status: 'invalid', message: 'Kode Buku (atau ISBN) minimal 2 karakter.' };
    }
    if (title.length < 2) {
      return { rowNumber, data, status: 'invalid', message: 'Judul minimal 2 karakter.' };
    }
    if (author.length < 2) {
      return { rowNumber, data, status: 'invalid', message: 'Penulis minimal 2 karakter.' };
    }
    if (existingNormalized.has(bookCode)) {
      return { rowNumber, data, status: 'duplicate', message: 'Sudah terdaftar di database.' };
    }
    if (seenInFile.has(bookCode)) {
      return { rowNumber, data, status: 'duplicate', message: 'Kode ganda di dalam file.' };
    }
    seenInFile.add(bookCode);

    return { rowNumber, data, status: 'ready' };
  });

  return {
    rows,
    detectedColumns: colMap.map((c) => c.label),
    fileName: file.name,
  };
}

const BOOK_TEMPLATE_HEADERS = [
  'Kode Buku',
  'ISBN',
  'Judul',
  'Penulis',
  'Penerbit',
  'Tahun',
  'Kategori',
  'Bahasa',
  'Halaman',
  'Rak',
  'Total',
  'Tersedia',
  'Sinopsis',
];

const BOOK_TEMPLATE_SAMPLE_ROWS: (string | number)[][] = [
  ['SPT-FKS-001', '978-979-3062-79-2', 'Laskar Pelangi', 'Andrea Hirata', 'Bentang Pustaka', 2005, 'Fiksi', 'Indonesia', 529, 'RAK-A1', 5, 5, 'Kisah inspiratif sepuluh anak Belitung.'],
  ['SPT-IPA-001', '978-602-244-690-3', 'Ilmu Pengetahuan Alam Kelas VII', 'Victoriani Inabuy', 'Kemendikbudristek', 2021, 'Sains', 'Indonesia', 260, 'RAK-B2', 12, 12, 'Buku teks kurikulum merdeka IPA SMP kelas VII.'],
];

export function downloadBookTemplateCsv(): void {
  exportToCsv('template-buku-spenta', BOOK_TEMPLATE_HEADERS, BOOK_TEMPLATE_SAMPLE_ROWS);
}

export function downloadBookTemplateExcel(): void {
  exportToExcel('template-buku-spenta', 'Template Buku', BOOK_TEMPLATE_HEADERS, BOOK_TEMPLATE_SAMPLE_ROWS);
}
