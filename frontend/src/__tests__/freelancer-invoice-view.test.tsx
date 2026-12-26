import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const navigateMock = vi.fn();
const getInvoiceDetailsMock = vi.fn();
const getInvoiceVersionsMock = vi.fn();
const getProjectDetailsMock = vi.fn();
const regeneratePortalTokenMock = vi.fn();
const getPortalDataMock = vi.fn();
const getPaymentsByInvoiceMock = vi.fn();

const baseInvoice = {
  id: 'inv-1',
  workspace_id: 'ws-1',
  project_id: 'proj-1',
  invoice_number: 'INV-2026-003',
  invoice_date: '2026-12-26',
  due_date: '2027-01-25',
  status: 'sent',
  currency: 'INR',
  subtotal: 12000,
  taxable_amount: 12000,
  discount_amount: 0,
  discount_scope: 'before_tax',
  cgst: 1080,
  sgst: 1080,
  igst: 0,
  cess_amount: 0,
  round_off: 0,
  total: 14160,
  tds_section: null,
  tds_rate: 0,
  tds_amount: 0,
  net_receivable: 14160,
  exchange_rate: 1,
  inr_total: 14160,
  outstanding_balance: 14160,
  supply_type: 'taxable',
  tax_scheme: 'regular',
  is_interstate: false,
  is_reverse_charge: false,
  freelancer_gstin: '29AAAAA1111A1Z1',
  client_gstin: '29BBBBB2222B1Z2',
  freelancer_state: 'Tamil Nadu',
  client_state: 'Tamil Nadu',
  notes: null,
  invoice_items: [
    {
      id: 'item-1',
      description: 'Advertising, UI/UX Design & Creative Services',
      quantity: 1,
      rate: 12000,
      gst_rate: 18,
      hsn_code: '998361',
      sac_code: '998361',
      unit: 'NOS',
      taxable_amount: 12000,
      line_total: 14160,
      amount: 14160,
    },
  ],
};

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
  useLocation: () => ({ state: { from: 'invoices' } }),
}));

vi.mock('@/features/invoices/services/InvoiceService', () => ({
  InvoiceService: {
    getInvoiceDetails: (...args: unknown[]) => getInvoiceDetailsMock(...args),
    getInvoiceVersions: (...args: unknown[]) => getInvoiceVersionsMock(...args),
    editInvoiceDraft: vi.fn(),
    removeInvoice: vi.fn(),
    updateInvoiceStatus: vi.fn(),
    emailInvoiceToClient: vi.fn(),
  },
}));

vi.mock('@/features/projects/services/ProjectService', () => ({
  ProjectService: {
    getProjectDetails: (...args: unknown[]) => getProjectDetailsMock(...args),
    regeneratePortalToken: (...args: unknown[]) => regeneratePortalTokenMock(...args),
  },
}));

vi.mock('@/features/portal/services/PortalService', () => ({
  PortalService: {
    getPortalData: (...args: unknown[]) => getPortalDataMock(...args),
  },
}));

vi.mock('@/features/payments/services/PaymentService', () => ({
  PaymentService: {
    getPaymentsByInvoice: (...args: unknown[]) => getPaymentsByInvoiceMock(...args),
    getLatestAttempt: vi.fn().mockResolvedValue({ success: true, data: null }),
    verifyPendingPayment: vi.fn(),
    generateUpiLink: () => 'upi://pay?pa=studio%40upi',
  },
}));

vi.mock('@/features/settings', () => ({
  useWorkspaceSettings: () => ({
    settings: { company_name: 'Studio Ninety5', upi_id: 'studio@upi' },
  }),
}));

describe('FreelancerInvoiceView', () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let queryClient: QueryClient;

  async function renderView(invoiceOverride: Record<string, unknown> = {}) {
    getInvoiceDetailsMock.mockResolvedValue({
      success: true,
      data: { ...baseInvoice, ...invoiceOverride },
    });
    getInvoiceVersionsMock.mockResolvedValue({ success: true, data: [] });
    getProjectDetailsMock.mockResolvedValue({
      success: true,
      data: {
        id: 'proj-1',
        name: 'Logo Redesign',
        clients: { name: 'Mohammed Rayyan', company: 'Ninety5', state: 'Tamil Nadu' },
      },
    });
    getPaymentsByInvoiceMock.mockResolvedValue({ success: true, data: [] });

    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    const { FreelancerInvoiceView } = await import('@/features/invoices/components/FreelancerInvoiceView');
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <FreelancerInvoiceView
            workspaceId="ws-1"
            profileId="prof-1"
            invoiceId="inv-1"
            addToast={vi.fn()}
          />
        </QueryClientProvider>,
      );
    });
    for (let i = 0; i < 40; i++) {
      if (!(container.textContent || '').includes('Loading invoice...')) break;
      await act(async () => {
        await new Promise((r) => setTimeout(r, 15));
      });
    }
  }

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    if (root) act(() => root.unmount());
    container?.remove();
    queryClient?.clear();
    vi.restoreAllMocks();
  });

  it('loads authenticated invoice data without touching the client portal or rotating tokens', async () => {
    await renderView();

    const text = container.textContent || '';
    expect(text).toContain('Back to Invoices');
    expect(text).toContain('Workspace Copy');
    expect(text).toContain('For Client');
    expect(text).toContain('INV-2026-003');
    expect(text).toContain('₹14,160.00');
    expect(text).not.toContain('Back to Portal');

    expect(getInvoiceDetailsMock).toHaveBeenCalledWith('ws-1', 'inv-1');
    expect(getPortalDataMock).not.toHaveBeenCalled();
    expect(regeneratePortalTokenMock).not.toHaveBeenCalled();
  });

  it('shows draft controls only for draft invoices and disables client portal sharing until issued', async () => {
    await renderView({ status: 'draft' });

    const buttons = Array.from(container.querySelectorAll('button'));
    expect(buttons.some((b) => b.textContent?.includes('Edit Draft'))).toBe(true);
    expect(buttons.some((b) => b.textContent?.includes('Issue to Client'))).toBe(true);
    const copyClientBtn = buttons.find((b) => b.textContent?.includes('Copy Client Portal Link'));
    expect(copyClientBtn?.disabled).toBe(true);
  });

  it('mints a client portal link only when the freelancer explicitly clicks Copy Client Portal Link', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    regeneratePortalTokenMock.mockResolvedValue({ success: true, data: 'tok-explicit' });

    await renderView({ status: 'sent' });
    expect(regeneratePortalTokenMock).not.toHaveBeenCalled();

    const copyClientBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Copy Client Portal Link'),
    );
    expect(copyClientBtn).toBeDefined();

    await act(async () => {
      copyClientBtn?.click();
      await new Promise((r) => setTimeout(r, 20));
    });

    expect(regeneratePortalTokenMock).toHaveBeenCalledWith('ws-1', 'proj-1', false, 'prof-1');
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/portal/tok-explicit`);
  });
});
