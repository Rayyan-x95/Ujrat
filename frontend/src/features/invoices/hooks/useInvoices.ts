import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { InvoiceService } from '@/features/invoices';
import { PaymentService } from '@/features/payments/services/PaymentService';
import { ProjectService } from '@/features/projects/services/ProjectService';
import type { InvoiceItem, InvoiceWithItems, PaginatedResult } from '@/shared/types';
import { track } from '@/shared/lib/analytics';
import { unwrapResult } from '@/shared/utils/result';

export function useInvoices(
  workspaceId: string,
  profileId: string,
  options: { page?: number; search?: string; sortBy?: string | undefined; sortOrder?: 'asc' | 'desc' | undefined } = {},
) {
  const queryClient = useQueryClient();
  const page = options.page ?? 1;
  const search = options.search ?? '';
  const sortBy = options.sortBy;
  const sortOrder = options.sortOrder;

  // Server-paginated: the page only ships the visible rows; header money
  // metrics come from the get_invoice_metrics RPC, and the GSTR-1 export
  // fetches the full set on demand. (Mutation invalidations keyed on
  // ['invoices', workspaceId] prefix-match both queries below.)
  const invoicesQuery = useQuery({
    queryKey: ['invoices', workspaceId, page, search, sortBy, sortOrder],
    queryFn: async (): Promise<PaginatedResult<InvoiceWithItems>> => {
      const res = await InvoiceService.listInvoices(workspaceId, {
        page,
        pageSize: 10,
        ...(search ? { search } : {}),
        ...(sortBy ? { sortBy, sortOrder } : {}),
      });
      return unwrapResult(res);
    },
    enabled: !!workspaceId,
    // Invoice state can be changed from the unauthenticated client portal or
    // by a transactional RPC in another tab. Recheck on list mount so actions
    // such as Verify reflect the server state instead of a warm stale row.
    staleTime: 0,
    gcTime: 5 * 60_000,
  });

  const metricsQuery = useQuery({
    queryKey: ['invoices', workspaceId, 'metrics'],
    queryFn: async () => {
      const res = await InvoiceService.getMetrics(workspaceId);
      return unwrapResult(res);
    },
    enabled: !!workspaceId,
  });

  const addInvoiceMutation = useMutation({
    mutationFn: async (invoiceData: {
      project_id: string;
      invoice_number: string;
      invoice_date: string;
      due_date: string;
      notes?: string | null;
      gstin?: string | null;
      isInterstate: boolean;
      items: Omit<InvoiceItem, 'id' | 'workspace_id' | 'invoice_id' | 'amount'>[];
    }) => {
      const { project_id, ...rest } = invoiceData;
      const res = await InvoiceService.createInvoice(workspaceId, profileId, project_id, rest);
      return unwrapResult(res);
    },
    onSuccess: () => {
      track('invoice_created', profileId);
      void queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['projects', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
    },
  });

  const issueInvoiceMutation = useMutation({
    mutationFn: async (invoiceId: string) => {
      const res = await InvoiceService.updateInvoiceStatus(workspaceId, profileId, invoiceId, 'sent');
      return unwrapResult(res);
    },
    onSuccess: () => {
      track('invoice_sent', profileId);
      void queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['projects', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
    },
  });

  const cancelInvoiceMutation = useMutation({
    mutationFn: async (invoiceId: string) => {
      const res = await InvoiceService.updateInvoiceStatus(workspaceId, profileId, invoiceId, 'cancelled');
      return unwrapResult(res);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['projects', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
    },
  });

  const payInvoiceMutation = useMutation({
    mutationFn: async (invoiceId: string) => {
      const res = await InvoiceService.markInvoicePaid(workspaceId, profileId, invoiceId);
      return unwrapResult(res);
    },
    onSuccess: () => {
      track('payment_received', profileId);
      void queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['payments', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['projects', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
    },
  });

  const editInvoiceMutation = useMutation({
    mutationFn: async ({ invoiceId, ...invoiceData }: {
      invoiceId: string;
      invoice_date: string;
      due_date: string;
      notes?: string | null;
      items: { description: string; quantity: number; rate: number; gst_rate: number; hsn_code?: string | null }[];
    }) => {
      const res = await InvoiceService.editInvoiceDraft(workspaceId, profileId, invoiceId, invoiceData);
      return unwrapResult(res);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['projects', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
    },
  });

  const removeInvoiceMutation = useMutation({
    mutationFn: async (invoiceId: string) => {
      const res = await InvoiceService.removeInvoice(workspaceId, profileId, invoiceId);
      if (res.success === false) throw res.error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['projects', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
    },
  });

  const rejectPaymentMutation = useMutation({
    mutationFn: async ({ invoiceId, reason }: { invoiceId: string; reason?: string | undefined }) =>
      unwrapResult(await PaymentService.verifyPendingPayment(workspaceId, profileId, invoiceId, 'failed', reason)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['payments', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['projects', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
    },
  });

  // Approve exactly the pending claim (partial or full) through the atomic
  // RPC — unlike markInvoicePaid, which asserts full settlement only.
  const verifyPaymentMutation = useMutation({
    mutationFn: async (invoiceId: string) =>
      unwrapResult(await PaymentService.verifyPendingPayment(workspaceId, profileId, invoiceId, 'completed')),
    onSuccess: () => {
      track('payment_received', profileId);
      void queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['payments', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['projects', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
    },
  });

  const getInvoiceDetails = async (invoiceId: string) => {
    const res = await InvoiceService.getInvoiceDetails(workspaceId, invoiceId);
    return unwrapResult(res);
  };

  const getInvoiceVersions = async (invoiceId: string) => {
    const res = await InvoiceService.getInvoiceVersions(workspaceId, invoiceId);
    return unwrapResult(res);
  };

  // Templates go through the hook, not services directly (layering).
  const regeneratePortalToken = (projectId: string) =>
    ProjectService.regeneratePortalToken(workspaceId, projectId, false, profileId);
  const generateUpiLink = (params: Parameters<typeof PaymentService.generateUpiLink>[0]) =>
    PaymentService.generateUpiLink(params);

  return {
    invoices: invoicesQuery.data?.data || [],
    total: invoicesQuery.data?.total,
    totalPages: invoicesQuery.data?.totalPages,
    metrics: metricsQuery.data,
    isLoading: invoicesQuery.isLoading,
    error: invoicesQuery.error,
    refetch: () => Promise.all([invoicesQuery.refetch(), metricsQuery.refetch()]),
    addInvoice: addInvoiceMutation.mutateAsync,
    issueInvoice: issueInvoiceMutation.mutateAsync,
    cancelInvoice: cancelInvoiceMutation.mutateAsync,
    editInvoice: editInvoiceMutation.mutateAsync,
    removeInvoice: removeInvoiceMutation.mutateAsync,
    payInvoice: payInvoiceMutation.mutateAsync,
    rejectPayment: rejectPaymentMutation.mutateAsync,
    verifyPayment: verifyPaymentMutation.mutateAsync,
    getInvoiceDetails,
    getInvoiceVersions,
    regeneratePortalToken,
    generateUpiLink,
  };
}
