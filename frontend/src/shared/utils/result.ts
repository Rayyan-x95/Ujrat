import type { Result } from '@/shared/types';

/** Unwraps a service Result or throws its error (for React Query fns/mutations). */
export function unwrapResult<T>(result: Result<T>): T {
  if (!result.success) throw result.error;
  return result.data;
}
