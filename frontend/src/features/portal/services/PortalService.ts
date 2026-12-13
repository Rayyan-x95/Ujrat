import { PortalRepository } from '@/features/portal';
import type { Project, Client, Proposal, Contract, InvoiceWithItems, Deliverable, Result } from '@/shared/types';
import type { PortalBrief, PortalSettings } from '@/features/portal';
import { PaymentSchema, ContractSignatureSchema } from '@/shared/validation/schemas';
import { supabase } from '@/shared/lib/supabaseClient';

export interface PortalData {
  project: Project;
  client: Client | null;
  settings: PortalSettings | null;
  proposal: Proposal | null;
  contract: Contract | null;
  brief: PortalBrief | null;
  invoices: InvoiceWithItems[];
  deliverables: Deliverable[];
  lastViewedAt?: string | null;
  viewCount?: number;
}

import { ContractStateMachine, InvoiceStateMachine } from '@/shared/utils/StateMachine';
import { env } from '@/app/config/env';

export class PortalService {
  static async getPortalData(token: string): Promise<Result<PortalData>> {
    try {
      if (!token) throw new Error('Portal token is required');

      // Single-RPC bundle is canonical (20261108000001). The legacy 7-RPC
      // fan-out was removed — every deployment carries get_portal_bundle.
      const bundle = await PortalRepository.getBundle(token);
      if (!bundle?.project) {
        throw new Error('Invalid security token or project not found');
      }
      return {
        success: true,
        data: {
          project: bundle.project,
          client: bundle.client ?? null,
          settings: bundle.settings ?? null,
          proposal: bundle.proposal ?? null,
          contract: bundle.contract ?? null,
          brief: bundle.brief ?? null,
          invoices: bundle.invoices ?? [],
          deliverables: bundle.deliverables ?? [],
          lastViewedAt: bundle.lastViewedAt ?? null,
          viewCount: bundle.viewCount ?? 0,
        },
      };
    } catch (e: any) {
      return { success: false, error: e };
    }
  }

  static async signContract(
    token: string,
    signatureData: {
      signatureName: string;
      signatureImage?: string | null;
      signatureType?: string;
    }
  ): Promise<Result<void>> {
    try {
      // Bundle-only reads: the bundle contract projection already excludes
      // draft/void contracts, matching the signing guard below.
      const bundle = await PortalRepository.getBundle(token);
      const contract = bundle?.contract ?? null;
      if (!contract) {
        throw new Error('Contract details not found.');
      }

      // Enforce State Machine validation
      const nextStatus = 'signed';
      if (!ContractStateMachine.validate(contract.status as any, nextStatus as any)) {
        throw new Error(`Invalid contract transition from '${contract.status}' to '${nextStatus}'`);
      }

      if (signatureData.signatureImage && signatureData.signatureImage.length > 524288) {
        throw new Error('Signature image is too large. Please sign again.');
      }

      // Validate digital signature data using Zod
      const validated = ContractSignatureSchema.parse({
        signature_name: signatureData.signatureName,
      });

      // No emails are sent on sign. The RPC records the signature only; the
      // IP evidence is derived server-side, never taken from the client.
      await PortalRepository.submitSignature(
        token,
        validated.signature_name,
        signatureData.signatureImage ?? null,
        signatureData.signatureType || 'drawn'
      );

      return { success: true, data: undefined };
    } catch (e: any) {
      return { success: false, error: e };
    }
  }

  static async submitPayment(
    token: string,
    paymentData: {
      invoiceId: string;
      amount: number;
      paymentMethod?: string;
      transactionReference: string;
      screenshotUrl?: string | null;
      proofFile?: File | null;
      notes?: string | null;
    }
  ): Promise<Result<void>> {
    try {
      // Bundle-only reads: invoices arrive with items joined, drafts excluded.
      const bundle = await PortalRepository.getBundle(token);
      const invoice = (bundle?.invoices ?? []).find(i => i.id === paymentData.invoiceId);
      if (!invoice) {
        throw new Error('Invoice not found');
      }

      if (invoice.status === 'pending_verification') {
        throw new Error('A payment for this invoice is already awaiting verification');
      }

      // Enforce State Machine validation
      const nextStatus = 'pending_verification';
      if (!InvoiceStateMachine.validate(invoice.status as any, nextStatus)) {
        throw new Error(`Invalid invoice transition from '${invoice.status}' to '${nextStatus}'`);
      }

      // Validate payment notification using Zod
      const validated = PaymentSchema.parse({
        invoice_id: paymentData.invoiceId,
        amount: paymentData.amount,
        payment_method: paymentData.paymentMethod || 'UPI',
        transaction_reference: paymentData.transactionReference,
      });

      if (validated.amount <= 0) {
        throw new Error('Payment amount must be a positive number.');
      }
      const outstandingBalance = invoice.outstanding_balance ?? invoice.total ?? 0;
      if (validated.amount > outstandingBalance) {
        throw new Error(`Submitted payment amount (${validated.amount}) exceeds outstanding invoice balance (${outstandingBalance}).`);
      }

      // Upload the proof directly to Storage via a signed slot; the RPC
      // accepts the resulting project-folder path as p_screenshot_url.
      // shortcut: a failed submit after a successful upload leaves an orphaned
      // object (the portal has no storage delete policy); raise a sweeper if
      // orphans ever accumulate.
      let proofPath = paymentData.screenshotUrl || null;
      if (paymentData.proofFile) {
        const upload = await PortalRepository.createPaymentProofUpload(
          token,
          validated.invoice_id,
          paymentData.proofFile.type
        );
        const { error: uploadError } = await supabase.storage
          .from('invoices')
          .uploadToSignedUrl(upload.path, upload.token, paymentData.proofFile);
        if (uploadError) throw new Error(uploadError.message);
        proofPath = upload.path;
      }

      try {
        await PortalRepository.submitPayment(
          token,
          validated.invoice_id,
          validated.amount,
          validated.payment_method || 'UPI',
          validated.transaction_reference,
          proofPath,
          paymentData.notes || null
        );
      } catch (err: any) {
        // The RPC's duplicate message plus the raw constraint names.
        if (
          err.message.includes('Duplicate transaction reference') ||
          err.message.includes('unique_transaction_reference') ||
          err.message.includes('duplicate key')
        ) {
          throw new Error('This transaction reference (UTR) has already been submitted for payment.');
        }
        throw err;
      }

      return { success: true, data: undefined };
    } catch (e: any) {
      return { success: false, error: e };
    }
  }

  static async startStripeCheckout(token: string, invoiceId: string): Promise<Result<string>> {
    try {
      if (!token || !invoiceId) throw new Error('Portal token and invoice are required');

      const { data, error } = await supabase.functions.invoke('stripe-checkout', {
        body: { token, invoice_id: invoiceId },
      });

      if (error) {
        // Surface the function's message (e.g. "Card payments are not configured").
        const context = (error as any).context;
        const payload = context && typeof context.json === 'function'
          ? await context.json().catch(() => null)
          : null;
        throw new Error(payload?.error || error.message || 'Unable to start card payment');
      }
      if (!data?.url) throw new Error('Unable to start card payment');

      return { success: true, data: data.url as string };
    } catch (e: any) {
      return { success: false, error: e };
    }
  }

  static async submitFeedback(token: string, feedback: string): Promise<Result<void>> {
    try {
      if (!feedback.trim()) throw new Error('Feedback content cannot be empty');
      await PortalRepository.submitFeedback(token, feedback);
      return { success: true, data: undefined };
    } catch (e: any) {
      return { success: false, error: e };
    }
  }

  static async approveProposal(token: string): Promise<Result<void>> {
    try {
      await PortalRepository.approveProposal(token);
      return { success: true, data: undefined };
    } catch (e: any) {
      return { success: false, error: e };
    }
  }

  static async getSignedDownloadUrl(token: string, fileUrl: string): Promise<Result<string>> {
    try {
      // No client-side pre-check: the edge function already verifies token,
      // project membership, path prefix, and the unpaid-invoice escrow.
      // Re-fetching the deliverable list here only duplicated that work.
      const { data, error } = await supabase.functions.invoke('create-signed-url', {
        body: { token, filePath: fileUrl, bucket: 'deliverables' }
      });
      if (error || !data?.signedUrl) {
        let message = error?.message || 'Failed to generate signed URL';
        try {
          const body = await (error as any)?.context?.json();
          if (body?.error) message = body.error;
        } catch { /* keep the generic message */ }
        throw new Error(message);
      }
      const signedUrl = new URL(data.signedUrl);
      // Local Edge Functions call Storage through Docker's internal Kong
      // hostname. That hostname is reachable inside the stack but not from
      // the user's browser, so route the same signed path through the
      // Supabase URL configured in the client.
      if (signedUrl.hostname === 'kong') {
        const publicApiUrl = new URL(env.VITE_SUPABASE_URL);
        signedUrl.protocol = publicApiUrl.protocol;
        signedUrl.host = publicApiUrl.host;
      }
      return { success: true, data: signedUrl.toString() };
    } catch (e: any) {
      return { success: false, error: e };
    }
  }
}
