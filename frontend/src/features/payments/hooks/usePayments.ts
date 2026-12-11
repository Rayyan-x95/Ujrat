import { useQuery } from '@tanstack/react-query';
import { PaymentService } from '@/features/payments';
import type { QueryOptions } from '@/shared/types';
import { unwrapResult } from '@/shared/utils/result';

export function usePayments(workspaceId: string, options: QueryOptions = {}) {
  const query = useQuery({
    queryKey: ['payments', workspaceId, options],
    queryFn: async () => {
      const res = await PaymentService.listPayments(workspaceId, options);
      return unwrapResult(res);
    },
    enabled: !!workspaceId,
  });

  return {
    paymentsResult: query.data || null,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

export default usePayments;
