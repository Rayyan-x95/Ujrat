import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PortalService } from '@/features/portal/services/PortalService';
import { PortalRepository } from '@/features/portal/repositories/PortalRepository';

describe('SECURITY DEFINER Portal RPC Authorization Suite (F-001 / F-002 / F-007)', () => {
  const validToken = 'valid-token-32-chars-long-secure';
  const invalidToken = 'invalid-token';
  const validInvoiceId = '11111111-1111-4111-a111-111111111111';
  const foreignInvoiceId = '99999999-9999-4999-a999-999999999999';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Portal Access Authorization Boundary', () => {
    it('rejects empty or missing portal tokens', async () => {
      const result = await PortalService.getPortalData('');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Portal token is required');
      }
    });

    it('rejects access when portal token returns no project (invalid or expired)', async () => {
      // getPortalData reads the single bundle RPC; stub it so the test never
      // reaches Supabase (CI has no env and would fail with "fetch failed").
      vi.spyOn(PortalRepository, 'getBundle').mockResolvedValue(null);

      const result = await PortalService.getPortalData(invalidToken);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Invalid security token or project not found');
      }
    });
  });

  // Payment/signing authorization lives in the SECURITY DEFINER RPCs
  // (submit_portal_payment / submit_portal_signature): the service no longer
  // pre-fetches the bundle, so these tests pin that the RPC's verdict is
  // propagated to the client untouched — the client can neither bypass nor
  // paper over it.

  describe('Cross-Project Payment Submission Isolation', () => {
    it('surfaces the RPC rejection for an invoice not on the verified project', async () => {
      vi.spyOn(PortalRepository, 'submitPayment').mockRejectedValue(
        new Error('Invoice does not belong to the verified project'),
      );

      const result = await PortalService.submitPayment(validToken, {
        invoiceId: foreignInvoiceId,
        amount: 11800,
        paymentMethod: 'UPI',
        transactionReference: '123456789012',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Invoice does not belong to the verified project');
      }
    });

    it('surfaces the RPC rejection when the invoice is already paid', async () => {
      vi.spyOn(PortalRepository, 'submitPayment').mockRejectedValue(
        new Error('Invoice is already paid'),
      );

      const result = await PortalService.submitPayment(validToken, {
        invoiceId: validInvoiceId,
        amount: 10000,
        paymentMethod: 'UPI',
        transactionReference: '123456789012',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Invoice is already paid');
      }
    });
  });

  describe('Digital Contract Signature Verification Gate', () => {
    it('surfaces the RPC rejection when the contract is not signable (draft/void)', async () => {
      vi.spyOn(PortalRepository, 'submitSignature').mockRejectedValue(
        new Error('Contract is not available for signing'),
      );

      const result = await PortalService.signContract(validToken, {
        signatureName: 'John Doe',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Contract is not available for signing');
      }
    });

    it('surfaces the RPC rejection when no contract exists for the project', async () => {
      vi.spyOn(PortalRepository, 'submitSignature').mockRejectedValue(
        new Error('Contract is not available for signing'),
      );

      const result = await PortalService.signContract(validToken, {
        signatureName: 'John Doe',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Contract is not available for signing');
      }
    });
  });

  describe('Signed URL Deliverable Authorization', () => {
    it('surfaces the edge function denial for files outside the project', async () => {
      // Authorization now lives in create-signed-url; the client passes the
      // edge function's error message through instead of pre-checking lists.
      const { supabase } = await import('@/shared/lib/supabaseClient');
      // supabase.functions is a getter (new client per access), so spy on the prototype.
      vi.spyOn(Object.getPrototypeOf(supabase.functions), 'invoke').mockResolvedValue({
        data: null,
        error: {
          message: 'Edge Function returned a non-2xx status code',
          context: { json: async () => ({ error: 'Access denied: file does not belong to this project portal' }) },
        },
      } as any);

      const result = await PortalService.getSignedDownloadUrl(validToken, 'deliverables/foreign-project/secret.pdf');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Access denied: file does not belong to this project portal');
      }
    });
  });
});
