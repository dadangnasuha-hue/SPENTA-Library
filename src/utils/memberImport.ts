import { readSheet } from 'read-excel-file/browser';
import type { MemberInput } from '../services/members/memberService';
import { exportToCsv, exportToExcel, sanitizeCode } from './format';

export interface ParsedMemberRow {
  rowNumber: number;
  data: MemberInput;
  status: 'ready' | 'duplicate' | 'invalid';
  message?: string;
}

export interface MemberImportParseResult {
  rows: ParsedMemberRow[];
  detectedColumns: string[];
  fileName: string;
}

const MAX_IMPORT_ROWS = 500;
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

type FieldKey = keyof MemberInput;

const HEADER_ALIASES: Record<string, FieldKey> = {
  kodeanggota: 'memberCode',
  kode: 'memberCode',
  idanggota: 'memberCode',
  membercode: 'memberCode',
  memberid: 'memberCode',

  namalengkap: 'fullName',
  nama: 'fullName',
  namaanggota: 'fullName',
  fullname: 'fullName',
  name: 'fullName',

  nisnip: 'identityNumber',
  nisnisnnip: 'identityNumber',
  nisn: 'identityNumber',
  nis: 'identityNumber',
  nip: 'identityNumber',
  identitynumber: 'identityNumber',
  noidentitas: 'identityNumber',

  jenis: 'memberType',
  jenisanggota: 'memberType',
  tipe: 'memberType',
  tipeanggota: 'memberType',
  membertype: 'memberType',
  type: 'memberType',

  kelasmapel: 'className',
  kelasjabatan: 'className',
  kelas: 'className',
  jabatan: 'className',
  mapel: 'className',
  classname: 'className',

  jk: 'gender',
  jeniskelamin: 'gender',
  kelamin: 'gender',
  lp: 'gender',
  gender: 'gender',

  email: 'email',
  surel: 'email',

  hp: 'phone',
  nohp: 'phone',
  nomorhp: 'phone',
  telepon: 'phone',
  telp: 'phone',
  notelp: 'phone',
  whatsapp: 'phone',
  wa: 'phone',
  phone: 'phone',

  alamat: 'address',
  address: 'address',

  bataspinjam: 'maxLoanLimit',
  bataspinjambuku: 'maxLoanLimit',
  limitpinjam: 'maxLoanLimit',
  maxloanlimit: 'maxLoanLimit',
  limit: 'maxLoanLimit',

  status: 'status',
  statusanggota: 'status',

  uid: 'userId',
  userid: 'userId',
};

function normalizeHeader(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function cleanCell(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  if (raw instanceof Date) return raw.toISOString().slice(0, 10);
  let s = String(raw).trim();
  // Strip single quote prefix inserted by spreadsheet formula neutralization on export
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

function parseMemberType(raw: string): MemberInput['memberType'] {
  const v = raw.toLowerCase();
  if (v.includes('guru') || v.includes('teacher') || v.includes('pendidik')) return 'guru';
  if (v.includes('pegawai') || v.includes('staf') || v.includes('staff') || v.includes('tendik') || v.includes('tu')) return 'pegawai';
  return 'siswa';
}

function parseGender(raw: string): 'L' | 'P' {
  const v = raw.toLowerCase().trim();
  if (v.startsWith('p') || v.startsWith('w') || v.startsWith('f')) return 'P';
  return 'L';
}

function parseStatus(raw: string): MemberInput['status'] {
  const v = raw.toLowerCase().trim();
  if (v.includes('non') || v.includes('inact') || v.includes('tidak')) return 'inactive';
  if (v.includes('tangguh') || v.includes('susp') || v.includes('blok')) return 'suspended';
  return 'active';
}

export async function parseMemberImportFile(
  file: File,
  existingCodes: Set<string>
): Promise<MemberImportParseResult> {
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
    throw new Error('File harus berisi minimal 1 baris header kolom dan 1 baris data anggota.');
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

  if (!usedFields.has('fullName')) {
    throw new Error('Kolom "Nama" / "Nama Lengkap" tidak ditemukan. Unduh template untuk format yang benar.');
  }

  const dataRows = nonEmptyRows.slice(1, MAX_IMPORT_ROWS + 1);
  const existingNormalized = new Set(Array.from(existingCodes).map((c) => sanitizeCode(c)));
  const seenInFile = new Set<string>();

  const rows: ParsedMemberRow[] = dataRows.map((cells, idx) => {
    const rowNumber = idx + 2; // 1-indexed including header row
    const rawMap: Partial<Record<FieldKey, string>> = {};
    for (const col of colMap) {
      rawMap[col.field] = cleanCell(cells[col.index]);
    }

    const identityNumber = (rawMap.identityNumber || '').slice(0, 40);
    const rawCode = rawMap.memberCode || (identityNumber ? `MBR-${identityNumber}` : '');
    const memberCode = sanitizeCode(rawCode);
    const fullName = (rawMap.fullName || '').trim().slice(0, 120);
    const rawLimit = Number(rawMap.maxLoanLimit || 3);
    const maxLoanLimit = Number.isFinite(rawLimit)
      ? Math.min(20, Math.max(1, Math.floor(rawLimit)))
      : 3;

    const data: MemberInput = {
      memberCode,
      userId: (rawMap.userId || '').trim().slice(0, 128),
      fullName,
      identityNumber,
      memberType: parseMemberType(rawMap.memberType || ''),
      className: (rawMap.className || '').trim().slice(0, 40),
      gender: parseGender(rawMap.gender || ''),
      email: (rawMap.email || '').trim().slice(0, 180),
      phone: (rawMap.phone || '').trim().slice(0, 30),
      address: (rawMap.address || '').trim().slice(0, 300),
      status: parseStatus(rawMap.status || ''),
      maxLoanLimit,
    };

    if (fullName.length < 2) {
      return { rowNumber, data, status: 'invalid', message: 'Nama minimal 2 karakter.' };
    }
    if (memberCode.length < 3) {
      return { rowNumber, data, status: 'invalid', message: 'Kode Anggota (atau NIS/NIP) minimal 3 karakter.' };
    }
    if (existingNormalized.has(memberCode)) {
      return { rowNumber, data, status: 'duplicate', message: 'Sudah terdaftar di database.' };
    }
    if (seenInFile.has(memberCode)) {
      return { rowNumber, data, status: 'duplicate', message: 'Kode ganda di dalam file.' };
    }
    seenInFile.add(memberCode);

    return { rowNumber, data, status: 'ready' };
  });

  return {
    rows,
    detectedColumns: colMap.map((c) => c.label),
    fileName: file.name,
  };
}

const TEMPLATE_HEADERS = [
  'Kode Anggota',
  'Nama Lengkap',
  'NIS/NIP',
  'Jenis Anggota',
  'Kelas/Mapel',
  'Jenis Kelamin',
  'Email',
  'Nomor HP',
  'Alamat',
  'Batas Pinjam',
  'Status',
];

const TEMPLATE_SAMPLE_ROWS: (string | number)[][] = [
  ['SPENTA-2026-001', 'Budi Santoso', '242507001', 'siswa', 'VII-A', 'L', 'budi@contoh.id', '081234567890', 'Kota Cirebon', 3, 'active'],
  ['SPENTA-2026-002', 'Siti Aminah', '198501012010012001', 'guru', 'Bahasa Indonesia', 'P', 'siti@contoh.id', '081298765432', 'Kota Cirebon', 5, 'active'],
];

export function downloadMemberTemplateCsv(): void {
  exportToCsv('template-anggota-spenta', TEMPLATE_HEADERS, TEMPLATE_SAMPLE_ROWS);
}

export function downloadMemberTemplateExcel(): void {
  exportToExcel('template-anggota-spenta', 'Template Anggota', TEMPLATE_HEADERS, TEMPLATE_SAMPLE_ROWS);
}
