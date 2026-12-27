import type { Invoice } from '@/shared/types';
import { formatIndianDate } from '@/shared/utils/date';

export function escapeCsvCell(val: unknown): string {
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

export function exportWorkspaceJson(data: Record<string, unknown>, filename = 'ujrat_workspace_backup.json'): void {
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json;charset=utf-8;' });
  triggerDownload(blob, filename);
}

/** Download pre-stringified JSON parts (streamed backup export). */
export function exportWorkspaceJsonParts(parts: BlobPart[], filename = 'ujrat_workspace_backup.json'): void {
  const blob = new Blob(parts, { type: 'application/json;charset=utf-8;' });
  triggerDownload(blob, filename);
}
