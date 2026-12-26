import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { ColumnDef } from '@/shared/ui/Table';
import Table, { PaginationFooter } from '@/shared/ui/Table';
import { LoadErrorCard } from '@/shared/ui/Feedback';
import { Badge } from '@/shared/ui/Badge';
import { Avatar } from '@/shared/ui/Containers';
import { Button } from '@/shared/ui/Button';
import { Dialog } from '@/shared/ui/Dialog';
import { Input, Textarea, Checkbox, Select } from '@/shared/ui/Input';
import { SUPPORTED_CURRENCIES } from '@/features/invoices/tax/TaxTypes';
import { PageHeader } from '@/shared/ui/PageHeader';
import { useClients } from '@/features/clients';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import type { Client } from '@/shared/types';
import { Plus, Mail, Building, Phone, Trash2, Users, Pencil } from 'lucide-react';

interface ClientsTemplateProps {
  workspaceId: string;
  profileId: string;
  addToast: (type: 'success' | 'info' | 'warning' | 'error', message: string, desc?: string) => void;
}

export const ClientsTemplate: React.FC<ClientsTemplateProps> = ({
  workspaceId,
  profileId,
  addToast,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [sort, setSort] = useState<{ key: string | null; dir: 'asc' | 'desc' | null }>({ key: null, dir: null });
  const { clients, clientsResult, isLoading, error, refetch, addClient, editClient, removeClient } = useClients(workspaceId, profileId, {
    page,
    search: debouncedSearch,
    sortBy: sort.key ?? undefined,
    sortOrder: sort.dir ?? undefined,
  });
  const [showAdd, setShowAdd] = useState(false);
  const [clientToEdit, setClientToEdit] = useState<Client | null>(null);
  const [clientToArchive, setClientToArchive] = useState<Client | null>(null);
  const [archiving, setArchiving] = useState(false);

  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      setShowAdd(true);
      const next = new URLSearchParams(searchParams);
      next.delete('create');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // New Client Form States
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [address, setAddress] = useState('');
  const [gstin, setGstin] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('');
  const [isSez, setIsSez] = useState(false);
  const [pan, setPan] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [currency, setCurrency] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');

  const resetForm = () => {
    setName('');
    setEmail('');
    setCompany('');
    setPhone('');
    setWhatsapp('');
    setAddress('');
    setGstin('');
    setState('');
    setCountry('');
    setIsSez(false);
    setPan('');
    setBillingAddress('');
    setCurrency('');
    setNotes('');
  };

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      if (!name.trim()) setNameError('Name is required.');
      if (!email.trim()) setEmailError('Email is required.');
      addToast('warning', 'Validation Warning', 'Name and Email are required.');
      return;
    }
    setNameError('');
    setEmailError('');
    try {
      setSubmitting(true);
      const payload = {
        name: name.trim(),
        email: email.trim(),
        company: company || null,
        phone: phone || null,
        whatsapp: whatsapp || null,
        address: address || null,
        notes: notes || null,
        status: 'active' as const,
        // GST identity drives every invoice's place of supply, so these are
        // real inputs now instead of silently inherited values.
        gstin: gstin.trim().toUpperCase() || null,
        state: state.trim() || null,
        country: country.trim() || null,
        is_sez: isSez,
        pan: pan.trim().toUpperCase() || null,
        billing_address: billingAddress.trim() || null,
        currency: currency || null,
      };
      if (clientToEdit) {
        await editClient({ id: clientToEdit.id, ...payload });
        addToast('success', 'Client Updated', `${name.trim()} has been updated.`);
        setClientToEdit(null);
      } else {
        await addClient(payload);
        addToast('success', 'Client Added Successfully', `${name.trim()} has been added to your contacts.`);
      }
      setShowAdd(false);
      resetForm();
    } catch (e: any) {
      console.error('[ClientsTemplate] Add client failed:', e?.message || e);
      addToast('error', 'Add Client Failed', e?.message || 'Failed to add client');
    } finally {
      setSubmitting(false);
    }
  };

  const startEditClient = (client: Client) => {
    setClientToEdit(client);
    setName(client.name || '');
    setEmail(client.email || '');
    setCompany(client.company || '');
    setPhone(client.phone || '');
    setWhatsapp(client.whatsapp || '');
    setAddress(client.address || '');
    setGstin(client.gstin || '');
    setState(client.state || '');
    setCountry(client.country || '');
    setIsSez(client.is_sez ?? false);
    setPan(client.pan || '');
    setBillingAddress(client.billing_address || '');
    setCurrency(client.currency || '');
    setNotes(client.notes || '');
    setNameError('');
    setEmailError('');
    setShowAdd(true);
  };

  const openAddClient = () => {
    setClientToEdit(null);
    resetForm();
    setNameError('');
    setEmailError('');
    setShowAdd(true);
  };

  const confirmArchive = async () => {
    if (!clientToArchive) return;
    try {
      setArchiving(true);
      await removeClient(clientToArchive.id);
      addToast('info', 'Client Deleted', `${clientToArchive.name} has been removed from your active list.`);
      setClientToArchive(null);
    } catch (e) {
      addToast('error', 'Delete Failed', (e as Error).message);
    } finally {
      setArchiving(false);
    }
  };

  const columns: ColumnDef<Client>[] = React.useMemo(() => [
    {
      key: 'name', 
      header: 'Client Details', 
      sortable: true,
      render: row => (
        <div className="flex items-center gap-3 py-0.5">
          <Avatar name={row.name} size="sm" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-display text-[13.5px] font-semibold text-foreground m-0 truncate">{row.name}</p>
              {row.gstin && (
                <span className="hidden sm:inline-flex items-center rounded border border-border-subtle bg-surface px-1.5 py-0.25 font-mono text-[10px] text-muted-foreground">
                  GST
                </span>
              )}
            </div>
            <p className="text-[11.5px] text-muted-foreground m-0 flex items-center gap-1 mt-0.5">
              <Mail className="h-3 w-3 shrink-0 text-muted-foreground/60" />
              <span className="truncate">{row.email}</span>
            </p>
          </div>
        </div>
      ),
    },
    { 
      key: 'company', 
      header: 'Company / Organization', 
      sortable: true, 
      render: row => (
        <div className="min-w-0">
          <span className="text-[13px] text-foreground/90 flex items-center gap-1.5 font-medium">
            <Building className="h-3.5 w-3.5 text-muted-foreground/55 shrink-0" />
            <span className="truncate">{row.company || '—'}</span>
          </span>
          {row.gstin && (
            <span className="block font-mono text-[10.5px] text-muted-foreground mt-0.5 truncate">
              {row.gstin}
            </span>
          )}
        </div>
      ) 
    },
    {
      key: 'phone', 
      header: 'Contact Info',
      render: row => {
        const contactNum = row.whatsapp || row.phone;
        if (!contactNum) {
          return <span className="text-muted-foreground">—</span>;
        }
        const isWa = Boolean(row.whatsapp);
        const cleanNum = contactNum.replace(/[^0-9]/g, '');
        const href = isWa ? `https://wa.me/${cleanNum}` : `tel:${contactNum.replace(/[^0-9+]/g, '')}`;
        return (
          <a
            href={href}
            target={isWa ? '_blank' : undefined}
            rel={isWa ? 'noopener noreferrer' : undefined}
            className="font-mono text-[12px] text-muted-foreground hover:text-primary inline-flex items-center gap-1.5 transition-colors group cursor-pointer"
            title={isWa ? 'Chat on WhatsApp' : 'Call contact'}
          >
            <Phone className="h-3 w-3 text-muted-foreground/50 group-hover:text-primary shrink-0 transition-colors" />
            <span className="group-hover:underline">{contactNum}</span>
          </a>
        );
      },
    },
    {
      key: 'status', 
      header: 'Status', 
      align: 'center',
      render: row => <Badge variant={row.status === 'active' ? 'success' : 'neutral'} dot size="sm">{row.status || 'inactive'}</Badge>,
    },
    {
      key: 'actions', 
      header: 'Actions', 
      align: 'right',
      render: row => (
        <div className="flex gap-1.5 justify-end whitespace-nowrap">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => startEditClient(row)}
            className="text-muted-foreground hover:text-foreground hover:bg-surface/50"
            icon={<Pencil className="h-3.5 w-3.5" />}
            aria-label={`Edit ${row.name}`}
          >
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setClientToArchive(row)}
            className="text-muted-foreground hover:text-destructive hover:bg-destructive/5"
            icon={<Trash2 className="h-3.5 w-3.5" />}
            aria-label={`Delete ${row.name}`}
            title="Removes client from your active list (existing projects and invoices are kept)"
          >
            Delete
          </Button>
        </div>
      ),
    },
  ], []);

  if (error && !isLoading) {
    return (
      <div className="space-y-6.5 animate-slide-up">
        <PageHeader
          title="Clients"
          description="Clients could not be loaded."
        />
        <LoadErrorCard
          title="Failed to Load Clients"
          message={error instanceof Error ? error.message : 'An error occurred while fetching your clients. Please try again.'}
          onRetry={() => refetch?.()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6.5 animate-slide-up">
      <PageHeader
        title="Clients"
        description={isLoading ? 'Loading relationships...' : `${clientsResult?.total ?? clients.length} registered client${(clientsResult?.total ?? clients.length) === 1 ? '' : 's'} in your workspace`}
        actions={
          <Button 
            variant="primary" 
            size="sm" 
            onClick={openAddClient}
            icon={<Plus className="h-4 w-4" />}
          >
            Add Client
          </Button>
        }
      />

      {!isLoading && clients.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 rounded-xl border border-border bg-card shadow-xs divide-y sm:divide-y-0 sm:divide-x divide-border-subtle">
          <div className="px-4.5 py-3">
            <p className="text-[11.5px] font-medium text-muted-foreground m-0">Workspace Clients</p>
            <p className="font-mono tabular-amount text-[18px] font-semibold text-foreground mt-0.5 m-0">
              {clientsResult?.total ?? clients.length}
            </p>
          </div>
          <div className="px-4.5 py-3">
            <p className="text-[11.5px] font-medium text-muted-foreground m-0">GST Registered (this page)</p>
            <p className="font-mono tabular-amount text-[18px] font-semibold text-foreground mt-0.5 m-0">
              {clients.filter((c) => Boolean(c.gstin)).length}
            </p>
          </div>
          <div className="px-4.5 py-3">
            <p className="text-[11.5px] font-medium text-muted-foreground m-0">Active Accounts (this page)</p>
            <p className="font-mono tabular-amount text-[18px] font-semibold text-success mt-0.5 m-0">
              {clients.filter((c) => c.status === 'active').length}
            </p>
          </div>
        </div>
      )}

      <Table<Client>
        columns={columns}
        data={clients}
        keyField="id"
        searchable
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        sortKey={sort.key}
        sortDir={sort.dir}
        onSortChange={(key, dir) => { setSort({ key, dir }); setPage(1); }}
        totalCount={clientsResult?.total}
        searchPlaceholder="Search clients by name or company..."
        emptyState={{
          icon: <Users className="h-5 w-5" />,
          title: "No Clients Registered Yet",
          description: "Add your first client contact to start drafting proposals, executing contracts, and issuing GST invoices.",
          action: (
            <Button 
              variant="primary" 
              size="sm" 
              onClick={openAddClient} 
              icon={<Plus className="h-4 w-4" />}
            >
              Add First Client
            </Button>
          ),
          tips: [
            "Adding client WhatsApp numbers enables 1-click invoice sharing.",
            "Client billing addresses and region details automatically populate into invoices.",
            "Each client gets a secure, passwordless portal link to sign agreements."
          ]
        }}
        loading={isLoading}
      />

      <PaginationFooter page={page} totalPages={clientsResult?.totalPages ?? 0} onPage={setPage} />

      {/* Confirmation Dialog for Deleting/Archiving Client */}
      <Dialog 
        open={!!clientToArchive} 
        onClose={() => setClientToArchive(null)} 
        title="Delete Client"
        size="sm"
      >
        <div className="space-y-4 pt-1">
          <p className="text-small text-muted-foreground leading-relaxed">
            Remove <strong className="text-foreground">{clientToArchive?.name}</strong> from your active clients list? Existing projects and invoices will remain intact.
          </p>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="ghost" size="sm" onClick={() => setClientToArchive(null)} type="button">
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={confirmArchive} loading={archiving}>
              Delete Client
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Add / Edit Client Dialog */}
      <Dialog open={showAdd} onClose={() => { setShowAdd(false); setClientToEdit(null); }} title={clientToEdit ? 'Edit Client' : 'Register New Client'} size="md">
        <form onSubmit={handleAddClient} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Full Name" placeholder="Arjun Mehta" value={name} onChange={e => { setName(e.target.value); setNameError(''); }} error={nameError} required />
            <Input label="Email Address" type="email" placeholder="arjun@company.in" value={email} onChange={e => { setEmail(e.target.value); setEmailError(''); }} error={emailError} required />
            <Input label="Company Name" placeholder="TechCorp India" value={company} onChange={e => setCompany(e.target.value)} />
            <Input label="Phone Number" placeholder="9876543210" value={phone} onChange={e => setPhone(e.target.value)} />
            <Input label="WhatsApp Number" placeholder="9876543210" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} />
            <Input label="Address / Region" placeholder="Bandra West, Mumbai" value={address} onChange={e => setAddress(e.target.value)} />
            <Input label="GSTIN" placeholder="29ABCDE1234F1Z5" value={gstin} onChange={e => setGstin(e.target.value.toUpperCase())} maxLength={15} />
            <Input label="State" placeholder="Karnataka" value={state} onChange={e => setState(e.target.value)} />
            <Input label="Country" placeholder="India" value={country} onChange={e => setCountry(e.target.value)} />
            <Input label="PAN" placeholder="ABCDE1234F" value={pan} onChange={e => setPan(e.target.value.toUpperCase())} maxLength={10} />
            <Select label="Default Currency" value={currency} onChange={e => setCurrency(e.target.value)} options={[{ value: '', label: 'Workspace default' }, ...SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }))]} />
          </div>
          <Checkbox label="SEZ client (supply under LUT is zero-rated)" checked={isSez} onChange={e => setIsSez(e.target.checked)} />
          <Textarea label="Billing Address" placeholder="Address printed for this client (falls back to Address / Region)" value={billingAddress} onChange={e => setBillingAddress(e.target.value)} />
          <Textarea label="Client Notes (Internal)" placeholder="Preferred payment schedules, GST registration number, brief outline..." value={notes} onChange={e => setNotes(e.target.value)} />
          <div className="flex justify-end gap-2 border-t border-border pt-4 mt-2">
            <Button variant="ghost" size="sm" onClick={() => { setShowAdd(false); setClientToEdit(null); }} type="button">Cancel</Button>
            <Button variant="primary" size="sm" type="submit" loading={submitting}>{clientToEdit ? 'Save Changes' : 'Register Client'}</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
