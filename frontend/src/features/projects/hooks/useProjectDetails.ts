import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ProjectService } from '../services/ProjectService';
import { ProposalService } from '@/features/proposals';
import { ContractService } from '@/features/contracts';
import { DeliverableService } from '@/features/deliverables';
import { InvoiceService } from '@/features/invoices/services/InvoiceService';
import { StorageService } from '@/features/settings/services/StorageService';

interface UseProjectDetailsOptions {
  workspaceId: string;
  profileId: string;
  projectId: string;
  addToast: (type: 'success' | 'info' | 'warning' | 'error', message: string, desc?: string) => void;
}

function unwrapResult<T>(result: { success: true; data: T } | { success: false; error: Error }): T {
  if (!result.success) throw result.error;
  return result.data;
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
    staleTime: 30000,
  });

  const project = projectResult || null;

  // Proposal query
  const { data: proposalResult } = useQuery({
    queryKey: ['proposal', workspaceId, projectId],
    queryFn: async () => {
      const res = await ProposalService.getProposal(workspaceId, projectId);
      return unwrapResult(res);
    },
    enabled: !!projectId && activeTab === 'proposal',
    staleTime: 30000,
  });

  const proposal = proposalResult || null;

  // Contract query
  const { data: contractResult } = useQuery({
    queryKey: ['contract', workspaceId, projectId],
    queryFn: async () => {
      const res = await ContractService.getContract(workspaceId, projectId);
      return unwrapResult(res);
    },
    enabled: !!projectId && activeTab === 'contract',
    staleTime: 30000,
  });

  const contract = contractResult || null;

  // Invoices query
  const { data: invoicesResult } = useQuery({
    queryKey: ['invoices', workspaceId, projectId],
    queryFn: async () => {
      const res = await InvoiceService.getInvoicesByProject(workspaceId, projectId);
      return unwrapResult(res);
    },
    enabled: !!projectId && activeTab === 'invoices',
    staleTime: 30000,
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
    staleTime: 30000,
  });

  const deliverables = deliverablesResult || [];

  // Email logs query
  const { data: emailLogsResult } = useQuery({
    queryKey: ['emailLogs', workspaceId, projectId],
    queryFn: async () => {
      const res = await ProjectService.getEmailLogs(workspaceId, projectId);
      return unwrapResult(res);
    },
    enabled: !!projectId && activeTab === 'emails',
    staleTime: 60000,
  });

  const emailLogs = emailLogsResult || [];

  // Proposal mutations - matching template's expected interface
  const saveProposal = useMutation({
    mutationFn: async (data: { proposalId: string | undefined; proposalData: any; status: 'draft' | 'sent' }) =>
      unwrapResult(await ProposalService.saveProposal(workspaceId, profileId, projectId, data.proposalId, data.proposalData, data.status)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposal', workspaceId, projectId] });
      queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
      addToast('success', 'Proposal Draft Saved');
    },
    onError: (e: any) => addToast('error', 'Save Failed', e.message),
  });

  const sendProposal = useMutation({
    mutationFn: async (data: { proposalId: string | undefined; proposalData: any; status: 'draft' | 'sent' }) =>
      unwrapResult(await ProposalService.saveProposal(workspaceId, profileId, projectId, data.proposalId, data.proposalData, data.status)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposal', workspaceId, projectId] });
      queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
      addToast('success', 'Proposal Sent to Client');
    },
    onError: (e: any) => addToast('error', 'Send Failed', e.message),
  });

  // Contract mutations - matching template's expected interface (content, status)
  const saveContract = useMutation({
    mutationFn: async (args: [string, 'draft' | 'sent']) =>
      unwrapResult(await ContractService.saveContract(workspaceId, profileId, projectId, contract?.id, args[0], args[1])),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contract', workspaceId, projectId] });
      addToast('success', 'Contract Draft Saved');
    },
    onError: (e: any) => addToast('error', 'Save Failed', e.message),
  });

  const sendContract = useMutation({
    mutationFn: async (args: [string, 'draft' | 'sent']) =>
      unwrapResult(await ContractService.saveContract(workspaceId, profileId, projectId, contract?.id, args[0], args[1])),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contract', workspaceId, projectId] });
      queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
      addToast('success', 'Contract Shared with Client');
    },
    onError: (e: any) => addToast('error', 'Send Failed', e.message),
  });

  // Deliverable mutations
  const uploadDeliverable = useMutation({
    mutationFn: async (file: File) => {
      const uploadRes = await StorageService.uploadFile(workspaceId, 'deliverables', `${projectId}/${crypto.randomUUID()}-${file.name}`, file);
      if (!uploadRes.success) throw uploadRes.error;
      return DeliverableService.addDeliverable(workspaceId, profileId, projectId, {
        name: file.name,
        file_url: uploadRes.data.path,
        file_type: file.type,
        file_size: file.size,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deliverables', workspaceId, projectId] });
      addToast('success', 'Deliverable Uploaded', 'File uploaded successfully');
    },
    onError: (e: any) => addToast('error', 'Upload Failed', e.message),
  });

  const addDeliverableLink = useMutation({
    mutationFn: (data: { name: string; linkUrl: string }) =>
      DeliverableService.addDeliverableLink(workspaceId, profileId, projectId, data.name, data.linkUrl),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deliverables', workspaceId, projectId] });
      addToast('success', 'Link Added', 'External link saved as deliverable');
    },
    onError: (e: any) => addToast('error', 'Add Failed', e.message),
  });

  const removeDeliverable = useMutation({
    mutationFn: (id: string) =>
      DeliverableService.removeDeliverable(workspaceId, profileId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deliverables', workspaceId, projectId] });
      addToast('success', 'Deliverable Removed', 'File removed from the project');
    },
    onError: (e: any) => addToast('error', 'Remove Failed', e.message),
  });

  // Invoice mutations - matching template's expected interface
  const generateInvoice = useMutation({
    mutationFn: async (args: [string, number, string]) =>
      unwrapResult(await InvoiceService.createInvoice(workspaceId, profileId, projectId, {
        invoice_number: args[0],
        invoice_date: new Date().toISOString().split('T')[0] || '',
        due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] || '',
        notes: args[2] || '',
        items: [{
          description: args[2] || 'Project milestone',
          quantity: 1,
          rate: args[1],
          gst_rate: 18,
          hsn_code: '998314',
        }],
      })),
    // No auto-open here: opening the invoice in the portal mints a fresh
    // portal token (tokens are hashed at rest), which would silently kill the
    // client's live link every time an invoice is generated.
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
      addToast('success', 'Invoice Generated', 'Invoice created successfully');
    },
    onError: (e: any) => addToast('error', 'Generation Failed', e.message),
  });

  const issueInvoice = useMutation({
    mutationFn: async (invoiceId: string) =>
      unwrapResult(await InvoiceService.updateInvoiceStatus(workspaceId, profileId, invoiceId, 'sent')),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
      addToast('success', 'Invoice Issued', 'The client can now see and pay this invoice in the portal.');
    },
    onError: (e: any) => addToast('error', 'Issue Failed', e.message),
  });

  // Status change mutation
  const changeStatus = useMutation({
    mutationFn: (status: string) => ProjectService.updateProjectStatus(workspaceId, profileId, projectId, status as any),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
      queryClient.invalidateQueries({ queryKey: ['projects', workspaceId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
      addToast('success', 'Status Updated', 'Project status changed successfully');
    },
    onError: (e: any) => addToast('error', 'Status Change Failed', e.message),
  });

  const regeneratePortalToken = useMutation({
    mutationFn: async (revokePrevious?: boolean) => unwrapResult(await ProjectService.regeneratePortalToken(workspaceId, projectId, revokePrevious ?? false)),
    onSuccess: (token, revokePrevious) => {
      queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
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
    proposal,
    contract,
    invoices,
    deliverables,
    emailLogs,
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
    regeneratePortalToken: regeneratePortalToken.mutateAsync,
    changeStatus: changeStatus.mutateAsync,
  };
}