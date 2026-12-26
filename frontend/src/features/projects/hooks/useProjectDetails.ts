import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ProjectService } from '../services/ProjectService';
import { ProposalService } from '@/features/proposals';
import { ContractService } from '@/features/contracts';
import { DeliverableService } from '@/features/deliverables';
import { InvoiceService } from '@/features/invoices/services/InvoiceService';
import { StorageService } from '@/features/settings/services/StorageService';
import { unwrapResult } from '@/shared/utils/result';

interface UseProjectDetailsOptions {
  workspaceId: string;
  profileId: string;
  projectId: string;
  addToast: (type: 'success' | 'info' | 'warning' | 'error', message: string, desc?: string) => void;
}

export function useProjectDetails({
  workspaceId,
  profileId,
  projectId,
  addToast,
}: UseProjectDetailsOptions) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'brief' | 'proposal' | 'contract' | 'deliverables' | 'invoices' | 'emails'>('brief');

  // Project details query
  const { data: projectResult, isLoading, error } = useQuery({
    queryKey: ['project', workspaceId, projectId],
    queryFn: async () => {
      const res = await ProjectService.getProjectDetails(workspaceId, projectId);
      return unwrapResult(res);
    },
    enabled: !!projectId,
    staleTime: 5 * 60_000,
  });

  const project = projectResult || null;

  const { data: portalViewStats } = useQuery({
    queryKey: ['portal-view-stats', workspaceId, projectId],
    queryFn: async () => unwrapResult(await ProjectService.getPortalViewStats(workspaceId, projectId)),
    enabled: !!projectId,
    staleTime: 5 * 60_000,
  });

  // Proposal/contract come from the project embed above (one row each,
  // enforced by unique project_id). Separate tab queries duplicated that
  // fetch and the template ignored their results. Embeds are typed as a
  // single row (unique FK) but PostgREST returns arrays for these joins.
  const firstEmbed = <T,>(value: T | T[] | null | undefined): T | null =>
    Array.isArray(value) ? value[0] ?? null : value ?? null;
  const proposal = firstEmbed(project?.proposals);
  const contract = firstEmbed(project?.contracts);

  // Seed the brief query cache from the project embed so BriefTab doesn't
  // immediately refetch the row the project payload already carried.
  const embeddedBrief = firstEmbed((project as { project_briefs?: unknown } | null)?.project_briefs);
  useEffect(() => {
    if (embeddedBrief) {
      queryClient.setQueryData(['brief', workspaceId, projectId], embeddedBrief);
    }
  }, [embeddedBrief, workspaceId, projectId, queryClient]);

  // Invoices query
  const { data: invoicesResult } = useQuery({
    queryKey: ['invoices', workspaceId, projectId],
    queryFn: async () => {
      const res = await InvoiceService.getInvoicesByProject(workspaceId, projectId);
      return unwrapResult(res);
    },
    enabled: !!projectId && (activeTab === 'invoices' || project?.status === 'delivered' || project?.status === 'invoice_sent'),
    staleTime: 5 * 60_000,
  });

  const invoices = invoicesResult?.data || [];

  // Deliverables query
  const { data: deliverablesResult } = useQuery({
    queryKey: ['deliverables', workspaceId, projectId],
    queryFn: async () => {
      const res = await DeliverableService.getDeliverables(workspaceId, projectId);
      return unwrapResult(res);
    },
    enabled: !!projectId && activeTab === 'deliverables',
    staleTime: 5 * 60_000,
  });

  const deliverables = deliverablesResult || [];

  // Proposal mutations - matching template's expected interface
  const saveProposal = useMutation({
    mutationFn: async (data: { proposalId: string | undefined; proposalData: any; status: 'draft' | 'sent' }) =>
      unwrapResult(await ProposalService.saveProposal(workspaceId, profileId, projectId, data.proposalId, data.proposalData, data.status)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['proposal', workspaceId, projectId] });
      void queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
      addToast('success', 'Proposal Draft Saved');
    },
    onError: (e: any) => addToast('error', 'Save Failed', e.message),
  });

  const sendProposal = useMutation({
    mutationFn: async (data: { proposalId: string | undefined; proposalData: any; status: 'draft' | 'sent' }) =>
      unwrapResult(await ProposalService.saveProposal(workspaceId, profileId, projectId, data.proposalId, data.proposalData, data.status)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['proposal', workspaceId, projectId] });
      void queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
      addToast('success', 'Proposal Sent to Client');
    },
    onError: (e: any) => addToast('error', 'Send Failed', e.message),
  });

  // Contract mutations - matching template's expected interface (content, status)
  const saveContract = useMutation({
    mutationFn: async (args: [string, 'draft' | 'sent', ({ payment_schedule?: string | undefined; terms?: string | undefined } | undefined)?]) =>
      unwrapResult(await ContractService.saveContract(workspaceId, profileId, projectId, contract?.id, args[0], args[1], args[2])),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['contract', workspaceId, projectId] });
      addToast('success', 'Contract Draft Saved');
    },
    onError: (e: any) => addToast('error', 'Save Failed', e.message),
  });

  const sendContract = useMutation({
    mutationFn: async (args: [string, 'draft' | 'sent', ({ payment_schedule?: string | undefined; terms?: string | undefined } | undefined)?]) =>
      unwrapResult(await ContractService.saveContract(workspaceId, profileId, projectId, contract?.id, args[0], args[1], args[2])),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['contract', workspaceId, projectId] });
      void queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
      addToast('success', 'Contract Shared with Client');
    },
    onError: (e: any) => addToast('error', 'Send Failed', e.message),
  });

  // Deliverable mutations
  const uploadDeliverable = useMutation({
    mutationFn: async (file: File) => {
      const uploadRes = await StorageService.uploadFile(workspaceId, 'deliverables', `${projectId}/${crypto.randomUUID()}-${file.name}`, file);
      if (!uploadRes.success) throw uploadRes.error;
      const created = await DeliverableService.addDeliverable(workspaceId, profileId, projectId, {
        name: file.name,
        file_url: uploadRes.data.path,
        file_type: file.type,
        file_size: file.size,
      });
      if (!created.success) {
        // The DB row is the only pointer to the object; remove the orphan.
        await StorageService.deleteFile('deliverables', uploadRes.data.path);
        throw created.error;
      }
      return created.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['deliverables', workspaceId, projectId] });
      addToast('success', 'Deliverable Uploaded', 'File uploaded successfully');
    },
    onError: (e: any) => addToast('error', 'Upload Failed', e.message),
  });

  const addDeliverableLink = useMutation({
    mutationFn: async (data: { name: string; linkUrl: string }) =>
      unwrapResult(await DeliverableService.addDeliverableLink(workspaceId, profileId, projectId, data.name, data.linkUrl)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['deliverables', workspaceId, projectId] });
      addToast('success', 'Link Added', 'External link saved as deliverable');
    },
    onError: (e: any) => addToast('error', 'Add Failed', e.message),
  });

  const removeDeliverable = useMutation({
    mutationFn: async (id: string) =>
      unwrapResult(await DeliverableService.removeDeliverable(workspaceId, profileId, id)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['deliverables', workspaceId, projectId] });
      addToast('success', 'Deliverable Removed', 'File removed from the project');
    },
    onError: (e: any) => addToast('error', 'Remove Failed', e.message),
  });

  // Invoice mutations - matching template's expected interface
  const generateInvoice = useMutation({
    mutationFn: async (args: [string, number, string, (string | undefined)?, (number | undefined)?, (string | undefined)?, (number | undefined)?, (string | undefined)?]) => {
      const sac = args[5]?.trim() || '998314';
      const gstRate = typeof args[6] === 'number' && Number.isFinite(args[6]) && args[6] >= 0 ? args[6] : 18;
      const lineDescription = args[7]?.trim() || args[2]?.trim() || 'Project milestone';
      return unwrapResult(await InvoiceService.createInvoice(workspaceId, profileId, projectId, {
        ...(args[3] ? { currency: args[3] } : {}),
        ...(args[4] != null ? { exchange_rate: args[4] } : {}),
        invoice_number: args[0],
        invoice_date: new Date().toISOString().split('T')[0] || '',
        due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] || '',
        notes: args[2] || '',
        items: [{
          description: lineDescription,
          quantity: 1,
          rate: args[1],
          gst_rate: gstRate,
          hsn_code: sac,
          sac_code: sac,
        }],
      }));
    },
    // No auto-open here: opening the invoice in the portal mints a fresh
    // portal token (tokens are hashed at rest), which would silently kill the
    // client's live link every time an invoice is generated.
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
      addToast('success', 'Invoice Generated', 'Invoice created successfully');
    },
    onError: (e: any) => addToast('error', 'Generation Failed', e.message),
  });

  const issueInvoice = useMutation({
    mutationFn: async (invoiceId: string) =>
      unwrapResult(await InvoiceService.updateInvoiceStatus(workspaceId, profileId, invoiceId, 'sent')),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
      addToast('success', 'Invoice Issued', 'The client can now see and pay this invoice in the portal.');
    },
    onError: (e: any) => addToast('error', 'Issue Failed', e.message),
  });

  const editInvoice = useMutation({
    mutationFn: async ({
      invoiceId,
      invoice_date,
      due_date,
      notes,
      items,
    }: {
      invoiceId: string;
      invoice_date: string;
      due_date: string;
      notes?: string | null;
      items: {
        description: string;
        quantity: number;
        rate: number;
        gst_rate: number;
        hsn_code?: string | null;
        sac_code?: string | null;
        unit?: string | null;
        cess_rate?: number | null;
        discount_amount?: number | null;
      }[];
    }) =>
      unwrapResult(
        await InvoiceService.editInvoiceDraft(workspaceId, profileId, invoiceId, {
          invoice_date,
          due_date,
          ...(notes !== undefined ? { notes } : {}),
          items,
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
    },
    onError: (e: any) => addToast('error', 'Update Failed', e.message),
  });

  const removeInvoice = useMutation({
    mutationFn: async (invoiceId: string) =>
      unwrapResult(await InvoiceService.removeInvoice(workspaceId, profileId, invoiceId)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
    },
    onError: (e: any) => addToast('error', 'Delete Failed', e.message),
  });

  const getInvoiceDetails = async (invoiceId: string) => {
    const res = await InvoiceService.getInvoiceDetails(workspaceId, invoiceId);
    if (res.success === false) throw res.error;
    return res.data;
  };

  const getInvoiceVersions = async (invoiceId: string) => {
    const res = await InvoiceService.getInvoiceVersions(workspaceId, invoiceId);
    if (res.success === false) throw res.error;
    return res.data;
  };

  // Status change mutation
  const changeStatus = useMutation({
    mutationFn: async (status: string) => unwrapResult(await ProjectService.updateProjectStatus(workspaceId, profileId, projectId, status as any)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
      void queryClient.invalidateQueries({ queryKey: ['projects', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
      addToast('success', 'Status Updated', 'Project status changed successfully');
    },
    onError: (e: any) => addToast('error', 'Status Change Failed', e.message),
  });

  const regeneratePortalToken = useMutation({
    mutationFn: async (revokePrevious?: boolean) => unwrapResult(await ProjectService.regeneratePortalToken(workspaceId, projectId, revokePrevious ?? false, profileId)),
    onSuccess: (token, revokePrevious) => {
      void queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
      // Only the explicit revoke path kills the old link; share/reveal
      // rotations keep it alive in the 30-day grace window.
      if (revokePrevious) {
        addToast('success', 'New portal link generated', 'The previous link no longer works.');
      }
      return token;
    },
    onError: (e: any) => addToast('error', 'Could not regenerate link', e.message),
  });

  return {
    project,
    portalViewStats: portalViewStats ?? null,
    proposal,
    contract,
    invoices,
    deliverables,
    isLoading,
    error,
    activeTab,
    setActiveTab,
    saveProposal: saveProposal.mutateAsync,
    sendProposal: sendProposal.mutateAsync,
    saveContract: saveContract.mutateAsync,
    sendContract: sendContract.mutateAsync,
    uploadDeliverable: uploadDeliverable.mutateAsync,
    addDeliverableLink: addDeliverableLink.mutateAsync,
    removeDeliverable: removeDeliverable.mutateAsync,
    generateInvoice: generateInvoice.mutateAsync,
    issueInvoice: issueInvoice.mutateAsync,
    editInvoice: editInvoice.mutateAsync,
    removeInvoice: removeInvoice.mutateAsync,
    getInvoiceDetails,
    getInvoiceVersions,
    regeneratePortalToken: regeneratePortalToken.mutateAsync,
    changeStatus: changeStatus.mutateAsync,
  };
}
