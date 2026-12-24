export function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

export function formatDateId(value: unknown): string {
  const d = toDate(value);
  if (!d) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatDateTimeId(value: unknown): string {
  const d = toDate(value);
  if (!d) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '');
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  const stamp = Date.now().toString(36).toUpperCase();
  return `${cleanPrefix}-${stamp}-${rand}`;
}

export function sanitizeCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 32);
}

export function isSafeUrl(raw?: string): boolean {
  if (!raw) return true;
  const trimmed = raw.trim().replace(/^\[+|\]+$/g, '').trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeSafeUrl(raw?: string): string {
  const trimmed = (raw || '').trim().replace(/^\[+|\]+$/g, '').trim().slice(0, 500);
  if (!trimmed) return '';
  return isSafeUrl(trimmed) ? trimmed : '';
}

export function extractGoogleDriveFileId(raw?: string): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^\[+|\]+$/g, '').trim();
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,})/i,
    /drive\.google\.com\/open\?(?:.*&)?id=([a-zA-Z0-9_-]{10,})/i,
    /drive\.google\.com\/uc\?(?:.*&)?id=([a-zA-Z0-9_-]{10,})/i,
    /drive\.google\.com\/thumbnail\?(?:.*&)?id=([a-zA-Z0-9_-]{10,})/i,
    /lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,})/i,
  ];
  for (const re of patterns) {
    const m = cleaned.match(re);
    if (m?.[1]) return m[1];
  }
  return null;
}

export function getImageCandidates(raw?: string): string[] {
  const cleaned = sanitizeSafeUrl(raw);
  if (!cleaned) return [];
  const driveId = extractGoogleDriveFileId(cleaned);
  if (driveId) {
    return [
      `https://lh3.googleusercontent.com/d/${driveId}=w800`,
      `https://drive.google.com/thumbnail?id=${driveId}&sz=w800`,
    ];
  }
  return [cleaned];
}

export function normalizeCoverUrl(raw?: string): string {
  const candidates = getImageCandidates(raw);
  return candidates[0] || '';
}

function neutralizeFormula(val: string | number): string {
  const str = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

function escapeXml(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (val: string | number) => {
    const str = neutralizeFormula(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const safeSheet = escapeXml(sheetName.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Laporan');
  const headerXml = headers
    .map(
      (h) =>
        `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(neutralizeFormula(h))}</Data></Cell>`
    )
    .join('');

  const rowsXml = rows
    .map((row) => {
      const cells = row
        .map((cell) => {
          const isNumeric = typeof cell === 'number' && Number.isFinite(cell);
          if (isNumeric) {
            return `<Cell><Data ss:Type="Number">${cell}</Data></Cell>`;
          }
          return `<Cell><Data ss:Type="String">${escapeXml(neutralizeFormula(cell))}</Data></Cell>`;
        })
        .join('');
      return `<Row>${cells}</Row>`;
    })
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Header">
      <Font ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#122D52" ss:Pattern="Solid"/>
    </Style>
  </Styles>
  <Worksheet ss:Name="${safeSheet}">
    <Table>
      <Row>${headerXml}</Row>
      ${rowsXml}
    </Table>
  </Worksheet>
</Workbook>`;

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename}.xls`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const READ_BROADCAST_KEY = 'spenta_read_broadcast_ids';

export function getLocalReadNotificationIds(): Set<string> {
  try {
    const raw = localStorage.getItem(READ_BROADCAST_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function markLocalNotificationRead(id: string): void {
  try {
    const set = getLocalReadNotificationIds();
    set.add(id);
    localStorage.setItem(READ_BROADCAST_KEY, JSON.stringify(Array.from(set).slice(-200)));
  } catch {
    // Ignore storage quota errors
  }
}
