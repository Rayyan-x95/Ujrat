import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PaymentService } from '@/features/payments/services/PaymentService';
import { track } from '@/shared/lib/analytics';
import { unwrapResult } from '@/shared/utils/result';

interface UseConfirmPaymentOptions {
  addToast: (type: 'success' | 'info' | 'warning' | 'error', message: string, desc?: string) => void;
}

export function useConfirmPayment(workspaceId: string, profileId: string, options: UseConfirmPaymentOptions) {
  const queryClient = useQueryClient();
  const { addToast } = options;

  return useMutation({
    mutationFn: async (invoiceId: string) =>
      // Verify the specific pending claim (partial or full) through the
      // atomic RPC. The old mark-paid path only accepted full settlement,
      // so a valid partial claim failed from this screen.
      unwrapResult(await PaymentService.verifyPendingPayment(workspaceId, profileId, invoiceId, 'completed')),
    onSuccess: () => {
      track('payment_received', profileId);
      void queryClient.invalidateQueries({ queryKey: ['payments', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['payment-counts', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
      addToast('success', 'Payment Confirmed', 'Payment verified and invoice balance updated.');
    },
    onError: (err: unknown) => {
      addToast('error', 'Action Failed', (err as Error).message);
    },
  });
}
