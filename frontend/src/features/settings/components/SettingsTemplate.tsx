import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { SettingsLayout } from '@/app/layouts/SettingsLayout';
import { Input, Textarea, Select } from '@/shared/ui/Input';
import { Button } from '@/shared/ui/Button';
import { Avatar } from '@/shared/ui/Containers';
import { SettingsSkeleton } from '@/shared/ui/Feedback';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Section } from '@/shared/ui/Section';
import { useWorkspaceSettings } from '@/features/settings';
import { ProfileSchema, WorkspaceSettingsSchema } from '@/shared/validation/schemas';
import { AuthService, useAuth } from '@/features/auth';
import { exportWorkspaceJsonParts } from '@/shared/utils/csvExport';
import { SettingsRepository, BACKUP_TABLES, type BackupTableName } from '@/features/settings/repositories/SettingsRepository';
import { StorageService } from '@/features/settings/services/StorageService';
import { TDS_SECTIONS, SUPPORTED_CURRENCIES, GST_STATE_CODES } from '@/features/invoices/tax/TaxTypes';
import { Database, HardDriveDownload, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { ZodError } from 'zod';

const INDIAN_STATE_OPTIONS = [
  { value: '', label: 'Select state' },
  ...Object.values(GST_STATE_CODES)
    .sort((a, b) => a.localeCompare(b))
    .map((stateName) => ({ value: stateName, label: stateName })),
];

function sanitizeUploadFilename(name: string): string {
  const cleaned = name.trim().replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-');
  return cleaned || 'image';
}

function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits;
}

function formatSettingsError(err: unknown, fallback: string): string {
  if (err instanceof ZodError) {
    const first = err.issues[0];
    return first?.message || fallback;
  }
  return err instanceof Error ? err.message : fallback;
}

// One PostgREST request returns at most 1000 rows; a backup must be
// complete, so page through until the server reports no more rows.
async function fetchAllRows(table: BackupTableName, columns: string, workspaceId: string): Promise<Record<string, unknown>[]> {
  return SettingsRepository.fetchAllRows(table, columns, workspaceId);
}

interface SettingsTemplateProps {
  workspaceId: string;
  profileId: string;
  addToast: (type: 'success' | 'info' | 'warning' | 'error', message: string, desc?: string) => void;
  activeTab: string;
}

export const SettingsTemplate: React.FC<SettingsTemplateProps> = ({
  workspaceId,
  profileId,
  addToast,
  activeTab,
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoPreviewError, setLogoPreviewError] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [exportingData, setExportingData] = useState(false);
  
  const handleTabChange = (tabId: string) => {
    void navigate(`/settings/${tabId}`);
  };

  const { profile, settings, isLoading, updateProfile, updateSettings } = useWorkspaceSettings(workspaceId, profileId);
  const avatarSrc = StorageService.publicUrl('avatars', profile?.avatar_url);
  
  // Profile state
  const [fullName, setFullName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profilePhone, setProfilePhone] = useState('');

  // Security states
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Workspace Settings state
  const [companyName, setCompanyName] = useState('');
  const [gstin, setGstin] = useState('');
  const [gstType, setGstType] = useState('regular');
  const [bankName, setBankName] = useState('');
  const [bankAcc, setBankAcc] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [upiVpa, setUpiVpa] = useState('');
  const [address, setAddress] = useState('');
  const [businessState, setBusinessState] = useState('');
  const [lutNumber, setLutNumber] = useState('');
  const [lutExpiryDate, setLutExpiryDate] = useState('');
  const [defaultTdsSection, setDefaultTdsSection] = useState('');
  const [invoicePrefix, setInvoicePrefix] = useState('');
  const [invoiceNextNumber, setInvoiceNextNumber] = useState('');
  const [preferredCurrency, setPreferredCurrency] = useState('INR');
  const [logoPath, setLogoPath] = useState('');

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || '');
      setProfileEmail(profile.email || user?.email || '');
    } else if (user) {
      setFullName(user.user_metadata?.full_name || user.email?.split('@')[0] || '');
      setProfileEmail(user.email || '');
    }
  }, [profile, user]);

  useEffect(() => {
    if (settings) {
      setCompanyName(settings.company_name || '');
      setGstin(settings.gstin || '');
      setBankName(settings.bank_name || '');
      setBankAcc(settings.bank_account_no || '');
      setBankIfsc(settings.bank_ifsc || '');
      setUpiVpa(settings.upi_id || '');
      setAddress(settings.address || '');
      setBusinessState(settings.state || '');
      setProfilePhone(settings.phone || '');
      setLutNumber(settings.lut_number || '');
      setLutExpiryDate(settings.lut_expiry_date || '');
      setDefaultTdsSection(settings.default_tds_section || '');
      setInvoicePrefix(settings.invoice_prefix || '');
      setInvoiceNextNumber(settings.invoice_next_number != null ? String(settings.invoice_next_number) : '');
      setPreferredCurrency(settings.preferred_currency || 'INR');
      setLogoPath(settings.logo_url || '');
      setLogoPreviewError(false);
      const scheme = settings.tax_scheme || (settings.is_gst_registered ? 'regular' : 'non_gst');
      setGstType(scheme === 'non_gst' ? 'unregistered' : scheme);
    }
  }, [settings]);

  const saveProfile = async () => {
    try {
      setSaving(true);
      
      const validated = ProfileSchema.pick({ full_name: true, email: true }).parse({
        full_name: fullName.trim() || undefined,
        email: profileEmail.trim(),
      });
      
      // Do not write profiles.email yet: Auth may require confirmation, and
      // an unconfirmed address must not become the stored account email.
      await updateProfile({
        full_name: validated.full_name ?? null,
      });

      if (user?.email && validated.email && validated.email.toLowerCase() !== user.email.toLowerCase()) {
        const authRes = await AuthService.updateEmail(validated.email);
        if (!authRes.success) {
          addToast('error', 'Email Update Failed', authRes.error?.message || 'The email address could not be changed.');
        } else if (authRes.data?.user?.email?.toLowerCase() === validated.email.toLowerCase()) {
          await updateProfile({ email: validated.email });
          addToast('success', 'Profile & Email Updated', 'Your profile details and primary email have been updated.');
        } else {
          addToast('warning', 'Email Confirmation Required', 'A verification link was sent to your new email address to complete the change.');
        }
      } else {
        addToast('success', 'Profile Updated Successfully', 'Your profile details have been saved.');
      }
    } catch (e: any) {
      addToast('error', 'Profile Update Failed', e.message || 'Validation failed');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (file: File) => {
    const validation = StorageService.validateFile('branding', file);
    if (!validation.valid) {
      addToast('error', 'Invalid Logo File', validation.error || 'Use PNG, JPG, or WebP up to 10 MB.');
      return;
    }
    try {
      setUploadingLogo(true);
      const safeName = sanitizeUploadFilename(file.name);
      const res = await StorageService.uploadFile(workspaceId, 'branding', `logo-${Date.now()}-${safeName}`, file);
      if (!res.success) throw res.error;
      setLogoPath(res.data.path);
      setLogoPreviewError(false);
      await updateSettings({ logo_url: res.data.path });
      addToast('success', 'Business logo updated', 'It will now appear on printed invoices and your client portal.');
    } catch (e: unknown) {
      addToast('error', 'Logo Upload Failed', formatSettingsError(e, 'Could not upload logo'));
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleLogoRemove = async () => {
    try {
      setUploadingLogo(true);
      const previousPath = logoPath;
      await updateSettings({ logo_url: null });
      setLogoPath('');
      setLogoPreviewError(false);
      if (previousPath && !/^https?:\/\//i.test(previousPath)) {
        void StorageService.deleteFile('branding', previousPath);
      }
      addToast('info', 'Business logo removed');
    } catch (e: unknown) {
      addToast('error', 'Remove Failed', formatSettingsError(e, 'Could not remove logo'));
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    const validation = StorageService.validateFile('avatars', file);
    if (!validation.valid) {
      addToast('error', 'Invalid Photo File', validation.error || 'Use JPG, PNG, WebP, or GIF up to 10 MB.');
      return;
    }
    try {
      setUploadingAvatar(true);
      const safeName = sanitizeUploadFilename(file.name);
      const res = await StorageService.uploadFile(workspaceId, 'avatars', `${profileId}/${Date.now()}-${safeName}`, file);
      if (!res.success) throw res.error;
      await updateProfile({ avatar_url: StorageService.publicUrl('avatars', res.data.path) ?? null });
      addToast('success', 'Profile photo updated');
    } catch (e: unknown) {
      addToast('error', 'Photo Upload Failed', formatSettingsError(e, 'Could not upload photo'));
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  const handleAvatarRemove = async () => {
    try {
      setUploadingAvatar(true);
      await updateProfile({ avatar_url: null });
      addToast('info', 'Profile photo removed');
    } catch (e: unknown) {
      addToast('error', 'Remove Failed', formatSettingsError(e, 'Could not remove photo'));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const saveBanking = async () => {
    try {
      setSaving(true);

      const validated = WorkspaceSettingsSchema.parse({
        company_name: companyName.trim() || null,
        bank_name: bankName.trim() || null,
        bank_account_no: bankAcc.trim() || null,
        bank_ifsc: bankIfsc.trim().toUpperCase() || null,
        upi_id: upiVpa.trim() || null,
      });

      await updateSettings({
        bank_name: validated.bank_name ?? null,
        bank_account_no: validated.bank_account_no ?? null,
        bank_ifsc: validated.bank_ifsc ?? null,
        upi_id: validated.upi_id ?? null,
        company_name: validated.company_name ?? null,
      });
      addToast('success', 'Banking & UPI Info Saved');
    } catch (e: unknown) {
      addToast('error', 'Banking Update Failed', formatSettingsError(e, 'Validation failed'));
    } finally {
      setSaving(false);
    }
  };

  const saveGst = async () => {
    try {
      setSaving(true);

      const normalizedPhone = normalizeIndianPhone(profilePhone);
      const trimmedAddress = address.trim();
      const trimmedPrefix = invoicePrefix.trim().toUpperCase();
      const taxScheme = gstType === 'composition' ? 'composition' : gstType === 'unregistered' ? 'non_gst' : 'regular';
      const validated = WorkspaceSettingsSchema.parse({
        gstin: gstin.trim().toUpperCase() || null,
        address: trimmedAddress || null,
        state: businessState || null,
        phone: normalizedPhone || null,
        is_gst_registered: gstType !== 'unregistered',
        tax_scheme: taxScheme,
        lut_number: lutNumber.trim().toUpperCase() || null,
        lut_expiry_date: lutExpiryDate || null,
        default_tds_section: defaultTdsSection || null,
        invoice_prefix: trimmedPrefix || null,
        invoice_next_number: invoiceNextNumber.trim() === '' ? null : Number(invoiceNextNumber),
        preferred_currency: preferredCurrency || 'INR',
        logo_url: logoPath || null,
      });

      await updateSettings({
        gstin: validated.gstin ?? null,
        address: validated.address ?? null,
        state: validated.state ?? null,
        phone: validated.phone ?? null,
        is_gst_registered: validated.is_gst_registered ?? false,
        tax_scheme: validated.tax_scheme,
        lut_number: validated.lut_number ?? null,
        lut_expiry_date: validated.lut_expiry_date ?? null,
        default_tds_section: validated.default_tds_section ?? null,
        invoice_prefix: validated.invoice_prefix ? validated.invoice_prefix.toUpperCase() : null,
        invoice_next_number: validated.invoice_next_number ?? null,
        preferred_currency: validated.preferred_currency ?? 'INR',
        logo_url: validated.logo_url ?? null,
      });
      if (normalizedPhone) setProfilePhone(normalizedPhone);
      addToast('success', 'Tax & Branding Settings Saved');
    } catch (e: unknown) {
      addToast('error', 'Failed to Save GST Settings', formatSettingsError(e, 'Validation failed'));
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async () => {
    if (!newPassword) {
      addToast('warning', 'Validation Error', 'Password cannot be empty.');
      return;
    }
    if (newPassword.length < 12) {
      addToast('warning', 'Weak Password', 'Password must be at least 12 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      addToast('warning', 'Mismatch', 'New passwords do not match.');
      return;
    }

    try {
      setSaving(true);
      const res = await AuthService.updatePassword(newPassword);
      if (!res.success) throw res.error;
      addToast('success', 'Password Updated', 'Your account credentials were successfully updated.');
      setNewPassword('');
      setConfirmPassword('');
    } catch (e: any) {
      addToast('error', 'Failed to Update Password', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleExportWorkspace = async () => {
    if (exportingData) return;
    try {
      setExportingData(true);
      // Explicit columns: portal token hashes are credentials, `ip_address`
      // is third-party personal data, and `file_url` points at files that are
      // not in this archive — none of them belong in a shared backup file.
      // Table/column list lives in SettingsRepository (BACKUP_TABLES).
      // Stream one table at a time into BlobParts: each table's rows are
      // stringified and released before the next fetch, so peak memory is
      // the file contents plus one table — not every table's rows retained
      // plus one giant joined string. Fetches are sequential (fetchAllPages
      // still batches pages internally).
      const parts: BlobPart[] = [
        `{"ujrat_schema_version":"1.0","exported_at":${JSON.stringify(new Date().toISOString())},"workspace_id":${JSON.stringify(workspaceId)},"profile":${JSON.stringify(profile ?? null)},"settings":${JSON.stringify(settings ?? null)}`,
      ];
      for (const { key, columns } of BACKUP_TABLES) {
        const rows = await fetchAllRows(key, columns, workspaceId);
        parts.push(`,${JSON.stringify(key)}:${JSON.stringify(rows)}`);
      }
      parts.push('}');

      exportWorkspaceJsonParts(parts, `ujrat_backup_${new Date().toISOString().slice(0, 10)}.json`);
      addToast('success', 'Data Archive Exported', 'Downloaded your workspace data archive (files not included).');
    } catch (err) {
      // Raw PostgREST text leaks table/column names; keep the detail in logs.
      console.error('[Settings] Workspace export failed:', err);
      addToast('error', 'Backup Failed', 'Could not export your archive. Please try again.');
    } finally {
      setExportingData(false);
    }
  };

  if (isLoading) {
    return <SettingsSkeleton />;
  }

  return (
    <div className="space-y-6.5 animate-slide-up">
      <PageHeader
        title="Settings"
        description="Configure your registered profile details, UPI settings, bank accounts, and GST compliance parameters."
      />

      <SettingsLayout activeTab={activeTab} onTabChange={handleTabChange}>
        {activeTab === 'profile' && (
          <Section title="Profile Details" description="This information will appear on client proposals and agreements.">
            <div className="space-y-6 pt-1">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 border border-border p-4 rounded-xl bg-surface/60">
                <Avatar name={fullName || 'Freelancer'} size="xl" {...(avatarSrc ? { src: avatarSrc } : {})} />
                <div className="min-w-0 flex-1 flex flex-col gap-2">
                  <div>
                    <p className="text-small font-bold text-foreground m-0">{fullName || 'Freelancer'}</p>
                    <p className="text-[11px] text-muted-foreground m-0 font-medium">{profileEmail || 'No email configured'}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="sr-only"
                      aria-label="Upload profile photo"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleAvatarUpload(f);
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      loading={uploadingAvatar}
                      icon={<Upload className="h-3.5 w-3.5" />}
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      {avatarSrc ? 'Replace Photo' : 'Upload Photo'}
                    </Button>
                    {avatarSrc && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={uploadingAvatar}
                        className="text-destructive hover:bg-destructive/5"
                        icon={<Trash2 className="h-3.5 w-3.5" />}
                        onClick={() => void handleAvatarRemove()}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground m-0">
                    JPG, PNG, WebP, or GIF (max 10 MB). Saved automatically.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input 
                  label="Display Full Name" 
                  placeholder="e.g. Mohammed Rayyan"
                  value={fullName} 
                  onChange={e => setFullName(e.target.value)} 
                />
                <Input 
                  label="Primary Account Email" 
                  type="email" 
                  placeholder="you@example.com"
                  value={profileEmail} 
                  onChange={e => setProfileEmail(e.target.value)}
                  hint="Used for authentication, notifications, and client communication." 
                />
              </div>
              <div className="flex justify-end pt-2 border-t border-border mt-4">
                <Button variant="primary" onClick={saveProfile} loading={saving} disabled={uploadingAvatar}>Save Changes</Button>
              </div>
            </div>
          </Section>
        )}

        {activeTab === 'banking' && (
          <Section title="UPI & Banking Coordinates" description="Used to generate scan-to-pay UPI QR codes on milestone compliance invoices.">
            <div className="space-y-5 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="UPI ID / Virtual Payment Address *" placeholder="e.g. name@okhdfcbank" value={upiVpa} onChange={e => setUpiVpa(e.target.value)} />
                <Input label="Billing Business Name *" placeholder="Rohan Sharma Designs" value={companyName} onChange={e => setCompanyName(e.target.value)} />
                <Input label="Official Bank Name" placeholder="e.g. HDFC Bank" value={bankName} onChange={e => setBankName(e.target.value)} />
                <Input label="Account Number" placeholder="e.g. 50100481..." value={bankAcc} onChange={e => setBankAcc(e.target.value)} />
                <Input label="Bank IFSC Code" placeholder="e.g. HDFC0000123" value={bankIfsc} onChange={e => setBankIfsc(e.target.value)} />
              </div>
              <div className="flex justify-end pt-2 border-t border-border mt-4">
                <Button variant="primary" onClick={saveBanking} loading={saving}>Save Banking Info</Button>
              </div>
            </div>
          </Section>
        )}

        {activeTab === 'branding' && (
          <Section title="Branding & GST Payouts" description="Registered tax identification, LUT declarations, and TDS parameters embedded on PDF invoices.">
            <div className="space-y-5 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="GSTIN (Tax Identification Number)" placeholder="29AAAAA1111A1Z1" value={gstin} onChange={e => setGstin(e.target.value)} />
                <Select label="GST Tax Scheme" options={[
                  { value: 'regular', label: 'Regular Scheme (18% / 12% / 5%)' },
                  { value: 'composition', label: 'Composition Scheme (Section 10)' },
                  { value: 'unregistered', label: 'Non-GST Registered Freelancer' },
                ]} value={gstType} onChange={e => setGstType(e.target.value)} />
                <Input label="LUT Number (For Zero-Rated Exports)" placeholder="e.g. AD290324000123L" value={lutNumber} onChange={e => setLutNumber(e.target.value)} hint="Required for zero-rated foreign export invoices" />
                <Input label="LUT Expiry Date" type="date" value={lutExpiryDate} onChange={e => setLutExpiryDate(e.target.value)} hint="Exports use IGST after this date" />
                <Select label="Default TDS Section" options={[{ value: '', label: 'None' }, ...Object.values(TDS_SECTIONS).map(s => ({ value: s.code, label: `${s.code} — ${s.defaultRate}%` }))]} value={defaultTdsSection} onChange={e => setDefaultTdsSection(e.target.value)} />
                <Input label="Invoice Number Prefix" placeholder="INV" value={invoicePrefix} onChange={e => setInvoicePrefix(e.target.value.toUpperCase())} maxLength={10} hint="Used when an invoice number is auto-generated" />
                <Input label="Next Invoice Number" type="number" min="0" placeholder="Auto" value={invoiceNextNumber} onChange={e => setInvoiceNextNumber(e.target.value)} hint="Lowest serial for the next auto-generated invoice" />
                <Select label="Preferred Currency" options={SUPPORTED_CURRENCIES.map(c => ({ value: c, label: c }))} value={preferredCurrency} onChange={e => setPreferredCurrency(e.target.value)} />
                <Input
                  label="Office Phone Number"
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={profilePhone}
                  onChange={e => setProfilePhone(e.target.value)}
                  hint="10-digit Indian mobile number (+91 accepted)"
                />
                <div className="flex flex-col gap-1">
                  <Select
                    label="Registered Business State"
                    options={INDIAN_STATE_OPTIONS}
                    value={businessState}
                    onChange={e => setBusinessState(e.target.value)}
                  />
                  <p className="text-[11px] text-muted-foreground m-0">Determines CGST+SGST vs IGST place of supply</p>
                </div>
              </div>
              <Textarea label="Registered Office Address" placeholder="Street name, landmark, City, State, PIN code" value={address} onChange={e => setAddress(e.target.value)} />
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold text-muted-foreground">Business Logo</span>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-dashed border-border bg-surface/50 p-4">
                  <div className="h-16 w-16 shrink-0 rounded-lg border border-border bg-card flex items-center justify-center overflow-hidden p-1.5">
                    {logoPath && !logoPreviewError ? (
                      <img
                        src={StorageService.publicUrl('branding', logoPath)}
                        alt="Business logo"
                        className="h-full w-full object-contain"
                        onError={() => setLogoPreviewError(true)}
                      />
                    ) : (
                      <ImageIcon className="h-6 w-6 text-muted-foreground/60" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex flex-col gap-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        aria-label="Upload business logo"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleLogoUpload(f);
                        }}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        loading={uploadingLogo}
                        icon={<Upload className="h-3.5 w-3.5" />}
                        onClick={() => logoInputRef.current?.click()}
                      >
                        {logoPath ? 'Replace Logo' : 'Upload Logo'}
                      </Button>
                      {logoPath && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={uploadingLogo}
                          className="text-destructive hover:bg-destructive/5"
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                          onClick={() => void handleLogoRemove()}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground m-0">
                      PNG, JPG, or WebP (max 10 MB). Saved automatically and shown on printed invoices and your client portal.
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex justify-end pt-2 border-t border-border mt-4">
                <Button variant="primary" onClick={saveGst} loading={saving} disabled={uploadingLogo}>Save GST Settings</Button>
              </div>
            </div>
          </Section>
        )}

        {activeTab === 'security' && (
          <Section title="Security & Authentication" description="Manage your workspace password and security credentials.">
            <div className="space-y-5 pt-1 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input 
                  label="New Password" 
                  type="password" 
                  placeholder="At least 12 characters" 
                  value={newPassword} 
                  onChange={e => setNewPassword(e.target.value)} 
                />
                <Input 
                  label="Confirm New Password" 
                  type="password" 
                  placeholder="Repeat new password" 
                  value={confirmPassword} 
                  onChange={e => setConfirmPassword(e.target.value)} 
                />
              </div>
              <div className="flex justify-end pt-2 border-t border-border mt-4">
                <Button variant="primary" onClick={changePassword} loading={saving}>Update Password</Button>
              </div>
            </div>
          </Section>
        )}

        {activeTab === 'data' && (
          <Section title="Data Portability & Workspace Backup" description="Export and own all your workspace records in standard open formats.">
            <div className="space-y-5 pt-1 animate-fade-in">
              <div className="p-4.5 border border-border bg-surface/60 rounded-xl space-y-3">
                <div className="flex items-center gap-2 text-foreground font-semibold text-small">
                  <Database className="h-4.5 w-4.5 text-primary" />
                  <span>Full Workspace Archive (JSON)</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed m-0">
                  Export all your client records, project scopes, issued GST invoices, and transaction payment entries.
                  This is a data archive (files are not included) and can be used for local backups or auditing.
                </p>
                <div className="pt-2">
                  <Button
                    variant="primary"
                    onClick={handleExportWorkspace}
                    loading={exportingData}
                    icon={<HardDriveDownload className="h-4 w-4" />}
                  >
                    Download Full Workspace Backup (.json)
                  </Button>
                </div>
              </div>
            </div>
          </Section>
        )}
      </SettingsLayout>
    </div>
  );
};
