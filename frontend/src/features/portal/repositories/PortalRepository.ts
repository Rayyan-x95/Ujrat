import { supabase } from '@/shared/lib/supabaseClient';
import type { Project, Client, Proposal, Contract, InvoiceWithItems, Deliverable } from '@/shared/types';

/**
 * F7 (revised): projection of workspace settings consumed by client-facing
 * surfaces (portal header, UPI card, GST invoice print view). Contains the
 * supplier particulars and payment-routing details invoices are legally
 * required to show; internal-only preference columns stay private.
 */
export interface PortalSettings {
  company_name: string | null;
  gstin: string | null;
  upi_id: string | null;
  logo_url: string | null;
  state: string | null;
  address: string | null;
  phone: string | null;
  bank_name: string | null;
  bank_account_no: string | null;
  bank_ifsc: string | null;
  is_gst_registered: boolean | null;
  tax_scheme: string | null;
  lut_number: string | null;
}

export interface PortalBrief {
  id: string;
  description: string | null;
  goals: string | null;
  deadline: string | null;
  budget: number | null;
  references: string | null;
  submitted_at: string | null;
}

/** Raw single-call portal payload from get_portal_bundle. */
export interface PortalBundleRaw {
  project: Project | null;
  client: Client | null;
  settings: PortalSettings | null;
  proposal: Proposal | null;
  contract: Contract | null;
  brief?: PortalBrief | null;
  invoices: InvoiceWithItems[];
  deliverables: Deliverable[];
  lastViewedAt?: string | null;
  viewCount?: number;
}

export class PortalRepository {
  static async getBundle(token: string): Promise<PortalBundleRaw | null> {
    const { data, error } = await supabase.rpc('get_portal_bundle', { token_val: token });
    if (error) throw new Error(error.message);
    if (!data) return null;
    // Best-effort: opening the portal is what moves sent -> viewed for the
    // freelancer. A failure here must never blank the client's portal.
    void supabase.rpc('mark_portal_invoices_viewed', { token_val: token }).then(() => {}, () => {});
    return (Array.isArray(data) ? data[0] : data) as unknown as PortalBundleRaw;
  }

  static async submitSignature(
    token: string,
    name: string,
    signatureImage?: string | null,
    signatureType: string = 'drawn'
  ): Promise<string | null> {
    const { data, error } = await supabase.rpc('submit_portal_signature', {
      token_val: token,
      sig_name: name,
      ...(signatureImage ? { sig_image: signatureImage } : {}),
      sig_type: signatureType,
    });
    if (error) throw new Error(error.message);
    return data ?? null;
  }

  /** Mints a one-shot upload slot for a payment proof (portal-upload-proof). */
  static async createPaymentProofUpload(
    token: string,
    invoiceId: string,
    contentType: string
  ): Promise<{ path: string; token: string }> {
    const { data, error } = await supabase.functions.invoke('portal-upload-proof', {
      body: { token, invoiceId, contentType },
    });
    if (error) {
      const context = (error as any).context;
      const payload = context && typeof context.json === 'function'
        ? await context.json().catch(() => null)
        : null;
      throw new Error(payload?.error || error.message || 'Unable to start proof upload');
    }
    if (!data?.path || !data?.token) throw new Error('Unable to start proof upload');
    return { path: data.path as string, token: data.token as string };
  }

  static async submitPayment(
    token: string,
    invoiceId: string,
    amount: number,
    method: string,
    reference: string,
    screenshotUrl?: string | null,
    notes?: string | null
  ): Promise<void> {
    const { error } = await supabase.rpc('submit_portal_payment', {
      token_val: token,
      invoice_id_val: invoiceId,
      amt: amount,
      pay_method: method,
      tx_ref: reference,
      ...(screenshotUrl ? { p_screenshot_url: screenshotUrl } : {}),
      ...(notes ? { p_notes: notes } : {}),
    });
    if (error) throw new Error(error.message);
  }

  static async submitFeedback(token: string, feedback: string): Promise<void> {
    const { error } = await supabase.rpc('submit_portal_brief_feedback', {
      token_val: token,
      feedback_val: feedback,
    });
    if (error) throw new Error(error.message);
  }

  static async approveProposal(token: string): Promise<void> {
    const { error } = await supabase.rpc('approve_portal_proposal', {
      token_val: token,
    });
    if (error) throw new Error(error.message);
  }
}
