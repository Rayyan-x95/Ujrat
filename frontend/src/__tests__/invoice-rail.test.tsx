import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const payInvoiceMock = vi.fn();
const rejectPaymentMock = vi.fn();
const addToastMock = vi.fn();
const { navigateMock } = vi.hoisted(() => ({ navigateMock: vi.fn() }));
const { searchState } = vi.hoisted(() => ({
  searchState: { value: '', setSearchParams: vi.fn() },
}));
const { pdState } = vi.hoisted(() => ({
  pdState: { projectStatus: 'delivered' },
}));

const testInvoices = [
  {
    id: 'inv-1',
    invoice_number: 'INV-2026-101',
    status: 'overdue',
    invoice_date: '2026-09-01',
    due_date: '2026-09-15',
    total: 25000,
    cgst: 0,
    sgst: 0,
    igst: 0,
    project_id: 'proj-1',
    projects: null,
  },
  {
    id: 'inv-2',
    invoice_number: 'INV-2026-102',
    status: 'sent',
    invoice_date: '2026-10-01',
    due_date: '2026-10-15',
    total: 50000,
    cgst: 0,
    sgst: 0,
    igst: 0,
    project_id: 'proj-1',
    projects: null,
  },
  {
    id: 'inv-3',
    invoice_number: 'INV-2026-103',
    status: 'paid',
    invoice_date: '2026-08-01',
    due_date: '2026-08-15',
    total: 15000,
    cgst: 0,
    sgst: 0,
    igst: 0,
    project_id: 'proj-2',
    projects: null,
  },
  {
    id: 'inv-4',
    invoice_number: 'INV-2026-104',
    status: 'pending_verification',
    invoice_date: '2026-08-01',
    due_date: '2026-08-15',
    total: 12000,
    cgst: 0,
    sgst: 0,
    igst: 0,
    project_id: 'proj-1',
    projects: null,
  },
];

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
  useSearchParams: () => [new URLSearchParams(searchState.value), searchState.setSearchParams],
}));

vi.mock('@/features/projects', async () => {
  const React = await import('react');
  return {
    useProjects: () => ({
      projects: [
        { id: 'proj-1', name: 'Website Redesign', budget: 50000, clients: { name: 'Acme Corp' } },
        { id: 'proj-2', name: 'Mobile App MVP', budget: 120000, clients: { name: 'Beta LLC' } },
      ],
      isLoading: false,
    }),
    useProjectDetails: () => {
      const [activeTab, setActiveTab] = React.useState('brief');
      return {
        project: {
          id: 'proj-1',
          name: 'Website Redesign',
          status: pdState.projectStatus,
          budget: 50000,
          portal_token: 'tok-123',
          proposals: [],
          contracts: [],
          clients: { name: 'Acme Corp' },
          project_briefs: [],
        },
        deliverables: [],
        invoices: [],
        emailLogs: [],
        isLoading: false,
        activeTab,
        setActiveTab,
        saveProposal: vi.fn(),
        sendProposal: vi.fn(),
        sendContract: vi.fn(),
        uploadDeliverable: vi.fn(),
        addDeliverableLink: vi.fn(),
        generateInvoice: vi.fn(),
        regeneratePortalToken: vi.fn(),
        changeStatus: vi.fn(),
      };
    },
  };
});

vi.mock('@/features/invoices', () => ({
  useInvoices: () => ({
    invoices: testInvoices,
    isLoading: false,
    payInvoice: payInvoiceMock,
    rejectPayment: rejectPaymentMock,
    verifyPayment: vi.fn(),
    regeneratePortalToken: (projectId: string) => regenerateTokenMock('ws-1', projectId),
    generateUpiLink: (params: { vpa: string; amountPaise: number }) =>
      `upi://pay?pa=${encodeURIComponent(params.vpa)}&am=${(params.amountPaise / 100).toFixed(2)}`,
  }),
}));

vi.mock('@/features/settings', () => ({
  useWorkspaceSettings: () => ({
    settings: { upi_id: 'freelancer@upi' },
    profile: null,
    isLoading: false,
    updateSettings: vi.fn(),
    updateProfile: vi.fn(),
  }),
}));

vi.mock('@/features/payments', () => ({
  useConfirmPayment: () => ({ mutateAsync: vi.fn() }),
}));

// Tokens are hashed at rest — the WhatsApp share mints a fresh link via the
// service (regenerate-to-reveal). Mock the service to resolve instantly.
const { regenerateTokenMock } = vi.hoisted(() => ({ regenerateTokenMock: vi.fn() }));
vi.mock('@/features/projects/services/ProjectService', () => ({
  ProjectService: {
    regeneratePortalToken: (...args: unknown[]) => regenerateTokenMock(...args),
  },
}));

// InvoicesTab mock mirrors the real component's gating + form-open state without backend calls.
vi.mock('@/features/invoices/components/InvoicesTab', async () => {
  const React = await import('react');
  return {
    InvoicesTab: ({ projectStatus }: { projectStatus: string }) => {
      const [show, setShow] = React.useState(false);
      const canIssue = projectStatus !== 'lead' && projectStatus !== 'proposal';
      return React.createElement(
        'div',
        null,
        React.createElement(
          'button',
          { onClick: () => setShow(true), disabled: !canIssue },
          'Generate Invoice'
        ),
        show ? React.createElement('div', null, 'Invoice Specifications') : null
      );
    },
  };
});

const nullTab = () => () => null;
vi.mock('@/features/briefs/components/BriefTab', () => ({ BriefTab: nullTab() }));
vi.mock('@/features/proposals/components/ProposalTab', () => ({ ProposalTab: nullTab() }));
vi.mock('@/features/contracts/components/ContractTab', () => ({ ContractTab: nullTab() }));
vi.mock('@/features/deliverables/components/DeliverablesTab', () => ({ DeliverablesTab: nullTab() }));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let InvoicesTemplate: any;
beforeEach(async () => {
  vi.clearAllMocks();
  payInvoiceMock.mockResolvedValue({ id: 'inv-2' });
  const mod = await import('@/features/invoices/components/InvoicesTemplate');
  InvoicesTemplate = mod.InvoicesTemplate;
});

function clickButton(container: HTMLElement, text: string) {
  const btn = Array.from(container.querySelectorAll('button')).find(b => b.textContent?.includes(text));
  if (!btn) throw new Error(`Button "${text}" not found`);
  act(() => {
    btn.click();
  });
  return btn;
}

// Row secondary actions live in the portaled OverflowMenu (document.body),
// not inline in the table.
function openRowMenu(container: HTMLElement, invoiceNumber: string) {
  const trigger = Array.from(container.querySelectorAll('button')).find(
    b => b.getAttribute('aria-label') === `Actions for invoice ${invoiceNumber}`,
  );
  if (!trigger) throw new Error(`Overflow trigger for ${invoiceNumber} not found`);
  act(() => { trigger.click(); });
}

function clickMenuItem(label: string) {
  const item = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]')).find(b => b.textContent?.includes(label));
  if (!item) throw new Error(`Menu item "${label}" not found`);
  act(() => { item.click(); });
  return item;
}

describe('InvoicesTemplate money rail', () => {
  const vpa = 'freelancer@upi';
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root.render(
        <InvoicesTemplate
          workspaceId="ws-1"
          profileId="prof-1"
          onShowInvoiceDetail={() => {}}
          addToast={addToastMock}
        />
      );
    });
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it('shows overdue chip for overdue invoices', () => {
    const overdueBadges = Array.from(container.querySelectorAll('span')).filter(s => s.textContent === 'Overdue');
    expect(overdueBadges.length).toBeGreaterThanOrEqual(2); // status badge + chip
  });

  it('copies UPI ID via navigator.clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    openRowMenu(container, 'INV-2026-101');
    clickMenuItem('Copy UPI ID');
    await act(async () => {
      await new Promise(r => setTimeout(r, 0));
    });
    expect(writeText).toHaveBeenCalledWith(vpa);
  });

  it('share opens a UPI deep link with the invoice amount', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    openRowMenu(container, 'INV-2026-101');
    clickMenuItem('Share payment link');
    await act(async () => {
      await new Promise(r => setTimeout(r, 0));
    });
    expect(openSpy).toHaveBeenCalled();
    const url = String(openSpy.mock.calls[0]?.[0] ?? '');
    expect(url.startsWith('upi://pay?')).toBe(true);
    expect(url).toContain('pa=freelancer%40upi');
    expect(url).toContain('am=25000.00');
  });

  it('whatsapp share mints a fresh portal link and opens wa.me', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    regenerateTokenMock.mockResolvedValue({ success: true, data: 'tok-fresh' });
    openRowMenu(container, 'INV-2026-101');
    clickMenuItem('Share on WhatsApp');
    await act(async () => {
      await new Promise(r => setTimeout(r, 0));
      await new Promise(r => setTimeout(r, 0));
    });
    expect(regenerateTokenMock).toHaveBeenCalledWith('ws-1', 'proj-1');
    expect(openSpy).toHaveBeenCalled();
    const url = String(openSpy.mock.calls[0]?.[0] ?? '');
    expect(url).toContain('wa.me');
    expect(url).toContain('tok-fresh');
  });

  it('mark paid calls payInvoice', async () => {
    clickButton(container, 'Mark paid');
    await act(async () => {
      await new Promise(r => setTimeout(r, 0));
    });
    expect(payInvoiceMock).toHaveBeenCalled();
    expect(payInvoiceMock.mock.calls[0]?.[0]).toBeDefined();
  });

  it('does not render Mark paid for already paid rows', () => {
    // Inline primary only where it is the obvious next step (overdue + sent);
    // pending_verification keeps Mark paid in the overflow menu, paid rows never.
    const markPaid = Array.from(container.querySelectorAll('button')).filter(b => b.textContent?.trim() === 'Mark paid');
    expect(markPaid.length).toBe(2);
    openRowMenu(container, 'INV-2026-103');
    const menuLabels = Array.from(document.body.querySelectorAll('button[role="menuitem"]')).map(b => b.textContent);
    expect(menuLabels.some(t => t?.includes('Mark paid'))).toBe(false);
  });

  it('renders an overflow menu on every row with Copy UPI ID inside', () => {
    const triggers = Array.from(container.querySelectorAll('button')).filter(
      b => b.getAttribute('aria-label')?.startsWith('Actions for invoice'),
    );
    expect(triggers.length).toBe(4);
    openRowMenu(container, 'INV-2026-102');
    const item = Array.from(document.body.querySelectorAll('button[role="menuitem"]')).find(b => b.textContent?.includes('Copy UPI ID'));
    expect(item).toBeDefined();
  });

  it('rejects a payment awaiting verification with an optional reason', async () => {
    rejectPaymentMock.mockResolvedValue({ id: 'pay-1' });
    openRowMenu(container, 'INV-2026-104');
    clickMenuItem('Reject payment');
    await act(async () => {
      await new Promise(r => setTimeout(r, 0));
    });
    // The confirm dialog asks for an optional reason before rejecting.
    const reasonInput = Array.from(container.querySelectorAll('textarea'))[0] as HTMLTextAreaElement;
    expect(reasonInput).toBeDefined();
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
      setter?.call(reasonInput, 'UTR not found');
      reasonInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    clickButton(container, 'Reject Payment');
    await act(async () => {
      await new Promise(r => setTimeout(r, 0));
    });
    expect(rejectPaymentMock).toHaveBeenCalledWith({ invoiceId: 'inv-4', reason: 'UTR not found' });
  });

  it('shows Create Invoice primary button next to GST Tax Report', () => {
    const btn = Array.from(container.querySelectorAll('button')).find(b => b.textContent?.includes('Create Invoice'));
    expect(btn).toBeDefined();
  });

  it('Create Invoice opens picker and picking a project navigates to project invoices tab', () => {
    clickButton(container, 'Create Invoice');
    expect(container.textContent).toContain('Select a Project to Generate Invoice');
    clickButton(container, 'Website Redesign');
    expect(navigateMock).toHaveBeenCalledWith('/projects/proj-1?tab=invoices&generate=true');
  });
});

describe('ProjectDetailsTemplate generate deep link', () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let ProjectDetailsTemplate: any;

  beforeEach(async () => {
    vi.clearAllMocks();
    searchState.value = 'tab=invoices&generate=true';
    pdState.projectStatus = 'delivered';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    const mod = await import('@/features/projects/components/ProjectDetailsTemplate');
    ProjectDetailsTemplate = mod.ProjectDetailsTemplate;
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    searchState.value = '';
    searchState.setSearchParams.mockClear();
    vi.restoreAllMocks();
  });

  it('auto-opens invoice form and clears generate param', async () => {
    act(() => {
      root.render(
        <ProjectDetailsTemplate
          projectId="proj-1"
          workspaceId="ws-1"
          profileId="prof-1"
          onBack={() => {}}
          onShowInvoice={() => {}}
          addToast={addToastMock}
        />
      );
    });
    await act(async () => {
      await new Promise(r => setTimeout(r, 0));
    });
    expect(container.textContent).toContain('Invoice Specifications');
    expect(searchState.setSearchParams).toHaveBeenCalled();
    const [nextParams, opts] = searchState.setSearchParams.mock.calls[0] as [URLSearchParams, { replace: boolean }];
    expect(nextParams.get('generate')).toBeNull();
    expect(nextParams.get('tab')).toBe('invoices');
    expect(opts).toEqual({ replace: true });
  });

  it('respects gating: does not auto-open when project cannot issue invoices', async () => {
    pdState.projectStatus = 'lead';
    act(() => {
      root.render(
        <ProjectDetailsTemplate
          projectId="proj-1"
          workspaceId="ws-1"
          profileId="prof-1"
          onBack={() => {}}
          onShowInvoice={() => {}}
          addToast={addToastMock}
        />
      );
    });
    await act(async () => {
      await new Promise(r => setTimeout(r, 0));
    });
    expect(container.textContent).not.toContain('Invoice Specifications');
    const generateBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent?.includes('Generate Invoice'));
    expect((generateBtn as HTMLButtonElement).disabled).toBe(true);
  });
});
