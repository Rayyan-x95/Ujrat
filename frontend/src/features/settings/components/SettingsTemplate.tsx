import React, { useState, useEffect } from 'react';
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
import { exportWorkspaceJson } from '@/shared/utils/csvExport';
import { SettingsRepository, type BackupTableName } from '@/features/settings/repositories/SettingsRepository';
import { TDS_SECTIONS } from '@/features/invoices/tax/TaxTypes';
import { Database, HardDriveDownload } from 'lucide-react';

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
  const [exportingData, setExportingData] = useState(false);
  
  const handleTabChange = (tabId: string) => {
    void navigate(`/settings/${tabId}`);
  };

  const { profile, settings, isLoading, updateProfile, updateSettings } = useWorkspaceSettings(workspaceId, profileId);
  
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
  const [lutNumber, setLutNumber] = useState('');
  const [lutExpiryDate, setLutExpiryDate] = useState('');
  const [defaultTdsSection, setDefaultTdsSection] = useState('');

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
      setProfilePhone(settings.phone || '');
      setLutNumber(settings.lut_number || '');
      setLutExpiryDate(settings.lut_expiry_date || '');
      setDefaultTdsSection(settings.default_tds_section || '');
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

  const saveBanking = async () => {
    try {
      setSaving(true);
      
      const validated = WorkspaceSettingsSchema.parse({
        company_name: companyName || null,
        bank_name: bankName || null,
        bank_account_no: bankAcc || null,
        bank_ifsc: bankIfsc || null,
        upi_id: upiVpa || null,
      });
      
      await updateSettings({
        bank_name: validated.bank_name ?? null,
        bank_account_no: validated.bank_account_no ?? null,
        bank_ifsc: validated.bank_ifsc ?? null,
        upi_id: validated.upi_id ?? null,
        company_name: validated.company_name ?? null,
      });
      addToast('success', 'Banking & UPI Info Saved');
    } catch (e: any) {
      addToast('error', 'Banking Update Failed', e.message || 'Validation failed');
    } finally {
      setSaving(false);
    }
  };

  const saveGst = async () => {
    try {
      setSaving(true);
      
      const taxScheme = gstType === 'composition' ? 'composition' : gstType === 'unregistered' ? 'non_gst' : 'regular';
      const validated = WorkspaceSettingsSchema.parse({
        gstin: gstin || null,
        address: address || null,
        phone: profilePhone || null,
        is_gst_registered: gstType !== 'unregistered',
        tax_scheme: taxScheme,
        lut_number: lutNumber || null,
        lut_expiry_date: lutExpiryDate || null,
        default_tds_section: defaultTdsSection || null,
      });

      await updateSettings({
        gstin: validated.gstin ?? null,
        address: validated.address ?? null,
        phone: validated.phone ?? null,
        is_gst_registered: validated.is_gst_registered ?? false,
        tax_scheme: validated.tax_scheme,
        lut_number: validated.lut_number ?? null,
        lut_expiry_date: validated.lut_expiry_date ?? null,
        default_tds_section: validated.default_tds_section ?? null,
      });
      addToast('success', 'Tax & Branding Settings Saved');
    } catch (e: any) {
      addToast('error', 'Failed to Save GST Settings', e.message || 'Validation failed');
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
      const backupTables = [
        { key: 'clients', columns: 'id, workspace_id, name, company, email, phone, whatsapp, address, notes, status, state, gstin, pan, billing_address, currency, created_at, updated_at, deleted_at' },
        { key: 'projects', columns: 'id, workspace_id, client_id, name, description, budget, timeline_start, timeline_end, deliverables, notes, status, portal_token_expires_at, created_at, updated_at, deleted_at' },
        { key: 'invoices', columns: 'id, workspace_id, project_id, invoice_number, invoice_date, due_date, notes, gstin, subtotal, taxable_amount, discount_amount, discount_type, discount_scope, cess_amount, cgst, sgst, igst, total, tds_section, tds_rate, tds_amount, net_receivable, round_off, currency, exchange_rate, exchange_rate_date, inr_total, supply_type, tax_scheme, lut_number, lut_date, status, pdf_url, freelancer_gstin, client_gstin, freelancer_state, client_state, is_interstate, is_zero_rated, is_reverse_charge, outstanding_balance, prefix, year, serial_number, revision_number, created_at, updated_at, deleted_at' },
        { key: 'payments', columns: 'id, workspace_id, invoice_id, amount, payment_method, transaction_reference, payment_date, status, verifier_id, verified_at, notes, created_at, updated_at, deleted_at' },
        { key: 'invoice_items', columns: 'id, workspace_id, invoice_id, description, quantity, rate, gst_rate, hsn_code, sac_code, unit, discount_amount, taxable_amount, cess_rate, cess_amount, cgst_amount, sgst_amount, igst_amount, line_total, amount' },
        { key: 'contracts', columns: 'id, workspace_id, project_id, title, content, introduction, payment_schedule, terms, status, created_at, updated_at, deleted_at' },
        { key: 'contract_signatures', columns: 'id, workspace_id, contract_id, signature_name, signature_image, signature_type, signature_date, created_at' },
        { key: 'deliverables', columns: 'id, workspace_id, project_id, name, file_type, file_size, uploaded_at, downloaded_at, created_at, deleted_at' },
        { key: 'proposals', columns: 'id, workspace_id, project_id, introduction, scope, deliverables, timeline, pricing, revision_policy, terms, status, client_feedback, created_at, updated_at, deleted_at' },
        { key: 'project_briefs', columns: 'id, workspace_id, project_id, description, goals, deadline, budget, references, attachments, status, client_feedback, client_feedback_at, submitted_at, created_at, updated_at, deleted_at' },
        { key: 'payment_attempts', columns: 'id, payment_request_id, workspace_id, invoice_id, utr_number, amount, status, rejection_reason, screenshot_url, notes, attempted_at' },
      ] as const;
      const rowsByTable = new Map<string, Record<string, unknown>[]>();
      // Bound concurrent PostgREST work; each table fetch may itself request
      // several 1000-row pages in small parallel batches.
      for (let start = 0; start < backupTables.length; start += 3) {
        const batch = backupTables.slice(start, start + 3);
        const results = await Promise.all(batch.map(table => fetchAllRows(table.key, table.columns, workspaceId)));
        batch.forEach((table, index) => {
          const rows = results[index];
          if (rows) rowsByTable.set(table.key, rows);
        });
      }
      const rows = (table: string) => rowsByTable.get(table) ?? [];
      const clients = rows('clients');
      const projects = rows('projects');
      const invoices = rows('invoices');
      const payments = rows('payments');
      const invoiceItems = rows('invoice_items');
      const contracts = rows('contracts');
      const contractSignatures = rows('contract_signatures');
      const deliverables = rows('deliverables');
      const proposals = rows('proposals');
      const briefs = rows('project_briefs');
      const paymentAttempts = rows('payment_attempts');

      const backup = {
        ujrat_schema_version: '1.0',
        exported_at: new Date().toISOString(),
        workspace_id: workspaceId,
        profile: profile,
        settings: settings,
        clients,
        projects,
        invoices,
        invoice_items: invoiceItems,
        payments,
        payment_attempts: paymentAttempts,
        contracts,
        contract_signatures: contractSignatures,
        deliverables,
        proposals,
        project_briefs: briefs,
      };

      exportWorkspaceJson(backup, `ujrat_backup_${new Date().toISOString().slice(0, 10)}.json`);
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
              <div className="flex items-center gap-4 border border-border p-4 rounded-xl bg-surface/60">
                <Avatar name={fullName || 'Freelancer'} size="xl" />
                <div className="min-w-0">
                  <p className="text-small font-bold text-foreground m-0">{fullName || 'Freelancer'}</p>
                  <p className="text-[11px] text-muted-foreground m-0 font-medium">{profileEmail || 'No email configured'}</p>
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
                <Button variant="primary" onClick={saveProfile} loading={saving}>Save Changes</Button>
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
                <Input label="Office Phone Number" placeholder="e.g. 9876543210" value={profilePhone} onChange={e => setProfilePhone(e.target.value)} />
              </div>
              <Textarea label="Registered Office Address" placeholder="Street name, landmark, City, State, PIN code" value={address} onChange={e => setAddress(e.target.value)} />
              <div className="flex justify-end pt-2 border-t border-border mt-4">
                <Button variant="primary" onClick={saveGst} loading={saving}>Save GST Settings</Button>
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
