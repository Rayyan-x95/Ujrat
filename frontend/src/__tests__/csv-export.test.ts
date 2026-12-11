import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createGstr1CsvWriter } from '@/shared/utils/csvExport';

function fakeInvoice(overrides: Record<string, unknown> = {}) {
  return {
    invoice_number: 'INV-1',
    invoice_date: '2026-01-15',
    due_date: '2026-02-15',
    status: 'sent',
    subtotal: 10000,
    cgst: 900,
    sgst: 900,
    igst: 0,
    total: 11800,
    currency: 'INR',
    ...overrides,
  } as never;
}

describe('GSTR-1 CSV writer', () => {
  let created: Blob[] = [];

  beforeEach(() => {
    created = [];
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: (blob: Blob) => {
        created.push(blob);
        return 'blob:mock';
      },
      revokeObjectURL: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('neutralizes spreadsheet formula injection and doubles embedded quotes', async () => {
    const writer = createGstr1CsvWriter();
    writer.append([
      fakeInvoice({ invoice_number: '=2+5' }),
      fakeInvoice({ invoice_number: 'Say "hi"' }),
      fakeInvoice({ invoice_number: '\t@SUM(A1)' }),
    ]);
    expect(writer.count).toBe(3);
    writer.download();
    const text = await created[0]!.text();
    expect(text).toContain(`"'=2+5"`);
    expect(text).toContain(`"Say ""hi"""`);
    expect(text).toContain(`"'\t@SUM(A1)"`);
    // CRLF row joins, header first.
    const lines = text.split('\r\n');
    expect(lines[0]).toContain('Invoice Number');
    expect(lines).toHaveLength(4);
  });

  it('counts across multiple appends and renders nulls as empty quoted cells', async () => {
    const writer = createGstr1CsvWriter();
    writer.append([fakeInvoice({ invoice_number: 'A-1' })]);
    writer.append([fakeInvoice({ invoice_number: 'B-2', subtotal: null, cgst: null })]);
    expect(writer.count).toBe(2);
    writer.download();
    const text = await created[0]!.text();
    expect(text).toContain('"A-1"');
    expect(text).toContain('"B-2"');
  });
});
