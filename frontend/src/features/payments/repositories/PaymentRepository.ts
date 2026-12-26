import { supabase } from '@/shared/lib/supabaseClient';
import { sanitizeSearchTerm } from '@/shared/lib/sanitizer';
import { getPaginationBounds, toPaginatedResult } from '@/shared/utils/repository';
import { COLUMNS } from '@/shared/utils/columns';
import type { Payment, PaymentInsert, Invoice, QueryOptions, PaginatedResult } from '@/shared/types';

export class PaymentRepository {
  private static readonly sortableColumns = new Set(['created_at', 'payment_date', 'amount', 'status']);

  static async getCounts(workspaceId: string): Promise<{ total: number; pending: number; completed: number; failed: number }> {
    const { data, error } = await supabase.rpc('get_payment_counts', { p_workspace_id: workspaceId });
    if (error) throw new Error(error.message);
    return data as { total: number; pending: number; completed: number; failed: number };
  }

  static async getAll(
    workspaceId: string,
    options: QueryOptions = {}
  ): Promise<PaginatedResult<Payment>> {
    const { page, pageSize, from, to } = getPaginationBounds(options);

    let query = supabase
      .from('payments')
      .select('*, invoices:invoice_id (invoice_number, total, currency)', { count: 'exact' })
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null);

    if (options.search) {
      const term = sanitizeSearchTerm(options.search);
      if (term) {
        query = query.or(`transaction_reference.ilike.%${term}%`);
      }
    }

    if (options.filter?.status) {
      query = query.eq('status', options.filter.status as Payment['status']);
    }

    const sortBy = options.sortBy && this.sortableColumns.has(options.sortBy)
      ? options.sortBy
      : 'created_at';
    const sortOrder = options.sortOrder || 'desc';
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    const { data, error, count } = await query.range(from, to);
    if (error) throw new Error(error.message);

    return toPaginatedResult(data as Payment[], count, page, pageSize);
  }

  static async getById(workspaceId: string, paymentId: string): Promise<Payment | null> {
    const { data, error } = await supabase
      .from('payments')
      .select(COLUMNS.payments)
      .eq('id', paymentId)
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .single();

    // Only a genuinely missing row is null; RLS/network errors must surface.
    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }
    return data as Payment;
  }

  static async getByInvoiceId(workspaceId: string, invoiceId: string): Promise<Payment[]> {
    const { data, error } = await supabase
      .from('payments')
      .select(COLUMNS.payments)
      .eq('invoice_id', invoiceId)
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .order('created_at', { ascending: true });

    if (error) throw new Error(error.message);
    return (data as Payment[]) || [];
  }

  // Earliest claim still awaiting a decision — the verify/reject flows only
  // ever act on this one row; fetching the invoice's whole payment history
  // to find it client-side is wasted transfer.
  static async getPendingByInvoiceId(workspaceId: string, invoiceId: string): Promise<Payment | null> {
    const { data, error } = await supabase
      .from('payments')
      .select(COLUMNS.payments)
      .eq('invoice_id', invoiceId)
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .in('status', ['pending', 'pending_verification'])
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return (data as Payment | null) ?? null;
  }

  static async getLatestAttempt(
    workspaceId: string,
    invoiceId: string
  ): Promise<{ utr_number: string; amount: number; screenshot_url: string | null; notes: string | null } | null> {
    const { data, error } = await (supabase.from('payment_attempts') as any)
      .select('utr_number, amount, screenshot_url, notes')
      .eq('invoice_id', invoiceId)
      .eq('workspace_id', workspaceId)
      .order('attempted_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(error.message);
    const attempt = data ?? null;
    // proof may be a legacy http(s) link or a path in the private `invoices`
    // bucket. Resolve stored paths to a short-lived URL for the verify dialog;
    // a signing hiccup must not hide the claim itself.
    if (attempt?.screenshot_url && !/^https?:\/\//i.test(attempt.screenshot_url)) {
      const { data: signed } = await supabase.storage
        .from('invoices')
        .createSignedUrl(attempt.screenshot_url, 60 * 60);
      return { ...attempt, screenshot_url: signed?.signedUrl ?? null };
    }
    return attempt;
  }

  static async create(workspaceId: string, paymentData: PaymentInsert): Promise<Payment> {
    // Whitelist mutable fields — callers must not smuggle privileged columns
    // (e.g. status: 'completed') through the insert payload.
    const insertPayload = {
      workspace_id: workspaceId,
      invoice_id: paymentData.invoice_id,
      amount: paymentData.amount,
      payment_method: paymentData.payment_method || 'UPI',
      transaction_reference: paymentData.transaction_reference ?? null,
      ...(paymentData.payment_date ? { payment_date: paymentData.payment_date } : {}),
      status: 'pending' as const,
      notes: paymentData.notes || null,
      verifier_id: null,
      verified_at: null,
    };
    const { data, error } = await supabase
      .from('payments')
      .insert(insertPayload)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Payment;
  }

  // Approve/reject one payment atomically: the RPC locks the invoice, moves
  // exactly this payment, recomputes the balance from completed payments and
  // returns the DB rows. Concurrent verifiers serialize on the invoice lock.
  static async verifyPaymentTransactional(
    workspaceId: string,
    invoiceId: string,
    paymentId: string,
    approve: boolean,
    notes?: string
  ): Promise<{ payment: Payment; invoice: Invoice }> {
    const { data, error } = await (supabase.rpc as any)('verify_payment_transactional', {
      p_workspace_id: workspaceId,
      p_invoice_id: invoiceId,
      p_payment_id: paymentId,
      p_approve: approve,
      p_notes: notes ?? null,
    });

    if (error) throw new Error(error.message);
    return { payment: data?.payment as Payment, invoice: data?.invoice as Invoice };
  }
}
