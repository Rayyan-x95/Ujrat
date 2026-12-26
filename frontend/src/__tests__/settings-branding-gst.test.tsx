import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const updateSettingsMock = vi.fn();
const updateProfileMock = vi.fn();
const uploadFileMock = vi.fn();
const deleteFileMock = vi.fn();
const addToastMock = vi.fn();

const settingsState: { value: Record<string, unknown> } = {
  value: {
    gstin: '29AAAAA1111A1Z1',
    is_gst_registered: true,
    tax_scheme: 'regular',
    invoice_prefix: 'INV-',
    invoice_next_number: 1,
    preferred_currency: 'INR',
    phone: '',
    state: '',
    address: 'No 7 Main Road, Chennai',
    logo_url: '',
  },
};

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
}));

vi.mock('@/features/auth', () => ({
  AuthService: { updateEmail: vi.fn(), updatePassword: vi.fn() },
  useAuth: () => ({ user: { id: 'u-1', email: 'test@example.com', user_metadata: { full_name: 'Rayyan' } } }),
}));

vi.mock('@/features/settings', () => ({
  useWorkspaceSettings: () => ({
    profile: { full_name: 'Rayyan', email: 'test@example.com', avatar_url: null },
    settings: settingsState.value,
    isLoading: false,
    updateProfile: updateProfileMock,
    updateSettings: updateSettingsMock,
  }),
}));

vi.mock('@/features/settings/services/StorageService', () => ({
  StorageService: {
    validateFile: (bucket: string, file: File) =>
      bucket === 'branding' && ['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
        ? { valid: true }
        : { valid: false, error: 'Only PNG, JPG, or WebP allowed.' },
    uploadFile: (...args: unknown[]) => uploadFileMock(...args),
    deleteFile: (...args: unknown[]) => deleteFileMock(...args),
    publicUrl: (_bucket: string, p?: string | null) =>
      p ? `https://example.supabase.co/storage/v1/object/public/branding/${p}` : undefined,
  },
}));

describe('SettingsTemplate Branding & GST', () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;

  async function renderBranding() {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    const { SettingsTemplate } = await import('@/features/settings/components/SettingsTemplate');
    await act(async () => {
      root.render(
        <SettingsTemplate
          workspaceId="ws-1"
          profileId="prof-1"
          addToast={addToastMock}
          activeTab="branding"
        />,
      );
      await new Promise((r) => setTimeout(r, 0));
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    updateSettingsMock.mockResolvedValue({});
    uploadFileMock.mockResolvedValue({ success: true, data: { path: 'ws-1/logo-1-My-Logo.png', downloadUrl: 'https://example.supabase.co/logo.png' } });
    deleteFileMock.mockResolvedValue({ success: true, data: undefined });
    settingsState.value = {
      gstin: '',
      is_gst_registered: true,
      tax_scheme: 'regular',
      invoice_prefix: 'INV-',
      invoice_next_number: 1,
      preferred_currency: 'INR',
      phone: '',
      state: '',
      address: '',
      logo_url: '',
    };
  });

  afterEach(() => {
    act(() => root?.unmount());
    container?.remove();
    vi.restoreAllMocks();
  });

  it('normalizes GSTIN, +91 phone, and persists Registered Business State', async () => {
    await renderBranding();

    const setInput = (placeholder: string, val: string) => {
      const el = container.querySelector<HTMLInputElement>(`input[placeholder="${placeholder}"]`);
      if (!el) throw new Error(`Input ${placeholder} not found`);
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
      act(() => {
        setter?.call(el, val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      });
    };

    setInput('29AAAAA1111A1Z1', ' 33aaaaa1111a1z1 ');
    setInput('e.g. 9876543210', '+91 98765 43210');

    const stateSelect = Array.from(container.querySelectorAll('select')).find((s) =>
      Array.from(s.options).some((o) => o.value === 'Tamil Nadu'),
    );
    expect(stateSelect).toBeDefined();
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value')?.set;
      setter?.call(stateSelect, 'Tamil Nadu');
      stateSelect?.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const saveBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Save GST Settings'),
    );
    await act(async () => {
      saveBtn?.click();
      await new Promise((r) => setTimeout(r, 10));
    });

    expect(updateSettingsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        gstin: '33AAAAA1111A1Z1',
        phone: '9876543210',
        state: 'Tamil Nadu',
        invoice_prefix: 'INV-',
        invoice_next_number: 1,
        preferred_currency: 'INR',
      }),
    );
  });

  it('shows a readable validation error instead of raw Zod JSON', async () => {
    await renderBranding();
    const phoneInput = container.querySelector<HTMLInputElement>('input[placeholder="e.g. 9876543210"]');
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    act(() => {
      setter?.call(phoneInput, '12345');
      phoneInput?.dispatchEvent(new Event('input', { bubbles: true }));
      phoneInput?.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const saveBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Save GST Settings'),
    );
    await act(async () => {
      saveBtn?.click();
      await new Promise((r) => setTimeout(r, 10));
    });

    expect(updateSettingsMock).not.toHaveBeenCalled();
    expect(addToastMock).toHaveBeenCalledWith('error', 'Failed to Save GST Settings', 'Invalid 10-digit Indian phone number');
  });

  it('sanitizes filename, uploads logo to branding bucket, and persists immediately', async () => {
    await renderBranding();
    const fileInput = container.querySelector<HTMLInputElement>('input[aria-label="Upload business logo"]');
    expect(fileInput).not.toBeNull();

    const file = new File(['png-bytes'], 'My Logo (Final).png', { type: 'image/png' });
    Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
    await act(async () => {
      fileInput?.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 10));
    });

    expect(uploadFileMock).toHaveBeenCalledTimes(1);
    const [ws, bucket, pathArg] = uploadFileMock.mock.calls[0] as [string, string, string];
    expect(ws).toBe('ws-1');
    expect(bucket).toBe('branding');
    expect(pathArg).toMatch(/^logo-\d+-My-Logo-Final-\.png$/);
    expect(updateSettingsMock).toHaveBeenCalledWith({ logo_url: 'ws-1/logo-1-My-Logo.png' });
  });

  it('renders Replace Logo and Remove buttons when a logo exists and clears it on Remove', async () => {
    settingsState.value = { ...settingsState.value, logo_url: 'ws-1/existing-logo.png' };
    await renderBranding();

    const buttons = Array.from(container.querySelectorAll('button'));
    expect(buttons.some((b) => b.textContent?.includes('Replace Logo'))).toBe(true);
    const removeBtn = buttons.find((b) => b.textContent?.includes('Remove'));
    expect(removeBtn).toBeDefined();

    await act(async () => {
      removeBtn?.click();
      await new Promise((r) => setTimeout(r, 10));
    });

    expect(updateSettingsMock).toHaveBeenCalledWith({ logo_url: null });
    expect(deleteFileMock).toHaveBeenCalledWith('branding', 'ws-1/existing-logo.png');
  });
});
