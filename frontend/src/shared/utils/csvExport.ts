import type { Invoice } from '@/shared/types';
import { formatIndianDate } from '@/shared/utils/date';

function escapeCsvCell(val: any): string {
  if (val === null || val === undefined) return '""';
  let str = String(val).replace(/"/g, '""');
  // Spreadsheet formula injection: a leading = + - @ executes when the CSV
  // is opened, even quoted. Leading whitespace/tabs are stripped by some
  // readers before evaluation, so they don't bypass this. Force text with '.
  if (/^\s*[=+\-@\t\r]/.test(str)) str = `'${str}`;
  return `"${str}"`;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const GSTR1_HEADERS = [
    'Invoice Number',
    'Invoice Date',
    'Due Date',
    'Status',
    'Taxable Value (₹)',
    'CGST (₹)',
    'SGST (₹)',
    'IGST (₹)',
    'Total Amount (₹)',
    'Currency',
];

export function createGstr1CsvWriter() {
  // Keep only a CSV chunk per fetched page, rather than retaining all invoice
  // objects and then building both a row matrix and one large joined string.
  const parts: BlobPart[] = [GSTR1_HEADERS.join(',')];
  let count = 0;

  return {
    append(invoices: readonly Invoice[]) {
      if (invoices.length === 0) return;
      const rows = invoices.map(inv => [
        escapeCsvCell(inv.invoice_number),
        escapeCsvCell(inv.invoice_date ? formatIndianDate(inv.invoice_date) : ''),
        escapeCsvCell(inv.due_date ? formatIndianDate(inv.due_date) : ''),
        escapeCsvCell(inv.status.toUpperCase()),
        escapeCsvCell(inv.subtotal ?? 0),
        escapeCsvCell(inv.cgst ?? 0),
        escapeCsvCell(inv.sgst ?? 0),
        escapeCsvCell(inv.igst ?? 0),
        escapeCsvCell(inv.total ?? 0),
        escapeCsvCell(inv.currency || 'INR'),
      ].join(','));
      parts.push(`\r\n${rows.join('\r\n')}`);
      count += invoices.length;
    },
    get count() {
      return count;
    },
    download() {
      const blob = new Blob(parts, { type: 'text/csv;charset=utf-8;' });
      parts.length = 0;
      triggerDownload(blob, `ujrat_gstr1_export_${new Date().toISOString().slice(0, 10)}.csv`);
    },
  };
}

export function exportGstr1Csv(invoices: Invoice[]): void {
  const writer = createGstr1CsvWriter();
  writer.append(invoices);
  writer.download();
}

function stringifyJsonChunks(data: unknown, chunkSize = 64_000): string[] {
  const chunks: string[] = [];
  let buffer = '';
  const write = (part: string) => {
    buffer += part;
    if (buffer.length >= chunkSize) {
      chunks.push(buffer);
      buffer = '';
    }
  };
  const omitted = (value: unknown) => value === undefined || typeof value === 'function' || typeof value === 'symbol';

  const append = (value: unknown, inArray = false): void => {
    if (omitted(value)) {
      if (inArray) write('null');
      return;
    }
    if (value === null || typeof value !== 'object') {
      write(JSON.stringify(value) ?? 'null');
      return;
    }
    if (value instanceof Date) {
      write(JSON.stringify(value.toJSON()));
      return;
    }
    if (Array.isArray(value)) {
      write('[');
      value.forEach((item, index) => {
        if (index > 0) write(',');
        append(item, true);
      });
      write(']');
      return;
    }

    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => !omitted(item));
    write('{');
    entries.forEach(([key, item], index) => {
      if (index > 0) write(',');
      write(`${JSON.stringify(key)}:`);
      append(item);
    });
    write('}');
  };

  append(data);
  if (buffer) chunks.push(buffer);
  return chunks;
}

export function exportWorkspaceJson(data: Record<string, any>, filename = 'ujrat_workspace_backup.json'): void {
  const blob = new Blob(stringifyJsonChunks(data), { type: 'application/json;charset=utf-8;' });
  triggerDownload(blob, filename);
}
