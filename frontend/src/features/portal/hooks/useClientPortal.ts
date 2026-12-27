import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PortalService } from '@/features/portal';
import { unwrapResult } from '@/shared/utils/result';

export function useClientPortal(portalToken: string) {
  const queryClient = useQueryClient();

  const portalQuery = useQuery({
    queryKey: ['portalData', portalToken],
    queryFn: async () => {
      const res = await PortalService.getPortalData(portalToken);
      return unwrapResult(res);
    },
    enabled: !!portalToken,
  });

  const signContractMutation = useMutation({
    mutationFn: async ({
      signatureName,
      signatureImage,
      signatureType,
    }: {
      signatureName: string;
      signatureImage?: string | null;
      signatureType?: string;
    }) => {
      const res = await PortalService.signContract(portalToken, {
        signatureName,
        signatureImage: signatureImage ?? null,
        signatureType: signatureType ?? 'drawn',
      });
      if (res.success === false) throw res.error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['portalData', portalToken] });
    },
  });

  const submitFeedbackMutation = useMutation({
    mutationFn: async (feedback: string) => {
      const res = await PortalService.submitFeedback(portalToken, feedback);
      if (res.success === false) throw res.error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['portalData', portalToken] });
    },
  });

  const approveProposalMutation = useMutation({
    mutationFn: async () => {
      const res = await PortalService.approveProposal(portalToken);
      if (res.success === false) throw res.error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['portalData', portalToken] });
    },
  });

  const downloadDeliverable = async (fileUrl: string) => {
    const res = await PortalService.getSignedDownloadUrl(portalToken, fileUrl);
    return unwrapResult(res);
  };

  const startCardPayment = async (invoiceId: string) => {
    const res = await PortalService.startStripeCheckout(portalToken, invoiceId);
    return unwrapResult(res);
  };

  return {
    portalData: portalQuery.data || null,
    isLoading: portalQuery.isLoading,
    error: portalQuery.error,
    refetch: portalQuery.refetch,
    signContract: signContractMutation.mutateAsync,
    submitFeedback: submitFeedbackMutation.mutateAsync,
    approveProposal: approveProposalMutation.mutateAsync,
    downloadDeliverable,
    startCardPayment,
  };
}

