import { supabase } from '@/shared/lib/supabaseClient';
import { getListPage, softDeleteRecord } from '@/shared/utils/repository';
import { sanitizeSearchTerm } from '@/shared/lib/sanitizer';
import type { Invoice, InvoiceStatus, InvoiceWithItems, InvoiceInsert, InvoiceUpdate, InvoiceItemInsert, QueryOptions, PaginatedResult } from '@/shared/types';

// List columns only — detail rows come from getById.
export const INVOICE_LIST_COLUMNS =
  'id,invoice_number,status,invoice_date,due_date,subtotal,cgst,sgst,igst,total,outstanding_balance,currency,project_id,created_at,projects(id,name)';

function toItemRows(workspaceId: string, invoiceId: string, items: Array<Omit<InvoiceItemInsert, 'invoice_id'>>) {
  return items.map(item => {
    const discount = (item as any).discount_amount ?? 0;
    const preTaxTaxable = (item as any).taxable_amount ?? Math.max(0, ((item.rate ?? 0) * (item.quantity ?? 0)) - discount);
    return {
      workspace_id: workspaceId,
      invoice_id: invoiceId,
      description: item.description,
      quantity: item.quantity,
      rate: item.rate,
      gst_rate: item.gst_rate,
      hsn_code: item.hsn_code ?? null,
      sac_code: (item as any).sac_code ?? item.hsn_code ?? null,
      unit: (item as any).unit ?? 'NOS',
      discount_amount: discount,
      taxable_amount: preTaxTaxable,
      cess_rate: (item as any).cess_rate ?? 0,
      cess_amount: (item as any).cess_amount ?? 0,
      cgst_amount: (item as any).cgst_amount ?? (item as any).cgst ?? 0,
      sgst_amount: (item as any).sgst_amount ?? (item as any).sgst ?? 0,
      igst_amount: (item as any).igst_amount ?? (item as any).igst ?? 0,
      line_total: (item as any).line_total ?? item.amount,
      amount: item.amount,
    };
  });
}

export interface InvoiceVersionSnapshot {
  id: string;
  version: number;
  created_at: string;
  invoice_data: { status?: string; total?: number; invoice_number?: string; currency?: string } | null;
}

interface StoredInvoiceSummary {
  status?: string;
  total?: number | string;
  invoice_number?: string;
  currency?: string;
}

interface StoredVersionSnapshot {
  id: string;
  version: number;
  created_at: string;
  invoice_data: (StoredInvoiceSummary & { invoice?: StoredInvoiceSummary }) | null;
}

// Storage snapshots are nested ({ invoice, items, archived_at }); older rows may be flat.
function normalizeVersionSnapshot(row: StoredVersionSnapshot): InvoiceVersionSnapshot {
  const data = row.invoice_data;
  const invoice = data?.invoice ?? data;
  if (!invoice) {
    return { id: row.id, version: row.version, created_at: row.created_at, invoice_data: null };
  }
  return {
    id: row.id,
    version: row.version,
    created_at: row.created_at,
    invoice_data: {
      ...(invoice.status !== undefined ? { status: invoice.status } : {}),
      ...(invoice.total !== undefined && invoice.total !== null ? { total: Number(invoice.total) } : {}),
      ...(invoice.invoice_number !== undefined ? { invoice_number: invoice.invoice_number } : {}),
      ...(invoice.currency !== undefined ? { currency: invoice.currency } : {}),
    },
  };
}

export class InvoiceRepository {
  // Caller-supplied sort must resolve to a real column, or PostgREST 400s on
  // clicking a UI-only header (e.g. "actions").
  private static readonly sortableColumns = new Set([
    'invoice_number', 'status', 'invoice_date', 'due_date', 'total', 'created_at',
  ]);

  static async getAll(
    workspaceId: string,
    options: QueryOptions = {}
  ): Promise<PaginatedResult<InvoiceWithItems>> {
    let query = (supabase.from('invoices') as any)
      .select(INVOICE_LIST_COLUMNS, { count: 'exact' })
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null);

    if (options.filter?.status) {
      query = query.eq('status', String(options.filter.status));
    }
    if (Array.isArray(options.filter?.statuses)) {
      query = query.in('status', options.filter.statuses as string[]);
    }
    if (options.filter?.project_id) {
      query = query.eq('project_id', String(options.filter.project_id));
    }
    if (options.search) {
      query = query.ilike('invoice_number', `%${sanitizeSearchTerm(options.search)}%`);
    }

    const sortBy = options.sortBy && this.sortableColumns.has(options.sortBy)
      ? options.sortBy
      : 'created_at';
    const sortOrder = options.sortOrder || 'desc';
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    return getListPage<InvoiceWithItems>(query, options);
  }

  static async getById(workspaceId: string, id: string): Promise<InvoiceWithItems | null> {
    const { data, error } = await (supabase.from('invoices') as any)
      .select('*, invoice_items(*)')
      .eq('id', id)
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .single();

    // Only a genuinely missing row is null; RLS/network errors must surface.
    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }
    if (!data) return null;
    return data as InvoiceWithItems;
  }

  /** Statutory snapshots written by invoice_revision_archive_trigger. */
  static async getVersions(workspaceId: string, invoiceId: string): Promise<InvoiceVersionSnapshot[]> {
    const { data, error } = await supabase
      .from('invoice_versions')
      .select('id,version,created_at,invoice_data')
      .eq('workspace_id', workspaceId)
      .eq('invoice_id', invoiceId)
      .order('version', { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as StoredVersionSnapshot[]).map(normalizeVersionSnapshot);
  }

  static async getMetrics(
    workspaceId: string,
  ): Promise<{ totalInvoiced: number; totalGst: number; outstanding: number }> {
    const { data, error } = await supabase.rpc('get_invoice_metrics', {
      p_workspace_id: workspaceId,
    });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return {
      totalInvoiced: Number(row?.total_invoiced) || 0,
      totalGst: Number(row?.gst_collected) || 0,
      outstanding: Number(row?.outstanding) || 0,
    };
  }

  static async create(
    workspaceId: string,
    invoiceData: InvoiceInsert,
    items: Array<Omit<InvoiceItemInsert, 'invoice_id'>>
  ): Promise<InvoiceWithItems> {
    const invoiceId = (invoiceData as any).id || crypto.randomUUID();

    const itemsToInsert = toItemRows(workspaceId, invoiceId, items);

    // Attempt database-level atomic transaction via RPC first
    {
      const { data, error } = await (supabase.rpc as any)('create_invoice_transactional', {
        p_workspace_id: workspaceId,
        p_invoice_data: {
          ...invoiceData,
          id: invoiceId,
          outstanding_balance: invoiceData.outstanding_balance ?? invoiceData.total,
        },
        p_invoice_items: itemsToInsert,
      });

      if (error) {
        const msg = String(error?.message || '').toLowerCase();
        const missingFn = msg.includes('could not find') || msg.includes('does not exist') || msg.includes('schema cache') || error?.code === 'PGRST202';
        if (!missingFn) {
          throw new Error(error.message || 'Invoice transactional RPC failed');
        }
        console.error('[InvoiceRepository] create_invoice_transactional unavailable, using fallback:', error.message);
      } else if (data?.invoice) {
        return {
          ...data.invoice,
          invoice_items: data.invoice_items || [],
        } as InvoiceWithItems;
      }
    }

    const { data: invoice, error: invErr } = await (supabase.from('invoices') as any)
      .insert({
        ...invoiceData,
        id: invoiceId,
        workspace_id: workspaceId,
        // F4: invoices are always born as drafts; issuing is an UPDATE.
        status: 'draft',
        outstanding_balance: invoiceData.outstanding_balance ?? invoiceData.total,
      } as any)
      .select()
      .single();

    if (invErr || !invoice) {
      throw new Error(invErr?.message || 'Failed to create invoice header');
    }

    let insertedItems: any[] = [];
    if (itemsToInsert.length > 0) {
      const { data: inserted, error: itemsErr } = await (supabase.from('invoice_items') as any)
        .insert(itemsToInsert as any[])
        .select();

      if (itemsErr) {
        // Compensating rollback for the just-created header. Scoped to this
        // workspace (the RPC re-checks ownership) and soft-deleted rather
        // than hard-deleted, matching every other delete path. Best-effort:
        // the items error below is the one the caller needs.
        const { data: rolledBack, error: rollbackError } = await supabase.rpc('soft_delete_record', {
          p_table: 'invoices',
          p_workspace_id: workspaceId,
          p_id: invoiceId,
        });
        if (rollbackError || rolledBack !== true) {
          // The header may survive as an empty draft; surface it loudly in
          // logs (the items error below is still the one thrown to caller).
          console.error('[InvoiceRepository] Orphan header rollback failed for invoice', invoiceId, rollbackError?.message);
        }
        throw new Error(itemsErr.message || 'Failed to create invoice items');
      }
      insertedItems = inserted || [];
    }

    return {
      ...invoice,
      invoice_items: insertedItems,
    } as any;
  }

  // Header + line items in one transaction: a failed item insert can never
  // leave a draft with new totals and old/missing lines. Draft-only, enforced
  // again in SQL so a stale tab cannot edit an issued invoice.
  static async updateDraftTransactional(
    workspaceId: string,
    id: string,
    invoiceData: Record<string, unknown>,
    items: InvoiceItemInsert[]
  ): Promise<InvoiceWithItems> {
    const { data, error } = await (supabase.rpc as any)('update_invoice_draft_transactional', {
      p_workspace_id: workspaceId,
      p_invoice_id: id,
      p_invoice_data: invoiceData,
      p_invoice_items: toItemRows(workspaceId, id, items),
    });

    if (error) throw new Error(error.message || 'Failed to update draft invoice');
    return {
      ...data.invoice,
      invoice_items: data.invoice_items || [],
    } as InvoiceWithItems;
  }

  static async update(workspaceId: string, id: string, invoiceData: InvoiceUpdate, expectedStatus?: InvoiceStatus): Promise<Invoice> {
    let query = (supabase.from('invoices') as any).update(invoiceData).eq('id', id).eq('workspace_id', workspaceId);

    if (expectedStatus !== undefined) {
      // Optimistic concurrency: the verify path re-checks the status it
      // computed from, so a concurrent settlement can't be overwritten.
      query = query.eq('status', expectedStatus);
    }

    const { data, error } = await query.select().single();

    if (error) {
      // Optimistic-concurrency miss: the row's status changed between the
      // read and this write. A readable message beats the raw PGRST116.
      if (expectedStatus !== undefined && error.code === 'PGRST116') {
        throw new Error('Invoice changed since you loaded it — reload the page and try again');
      }
      throw new Error(error.message);
    }
    return data;
  }

  static async softDelete(workspaceId: string, id: string): Promise<void> {
    return softDeleteRecord('invoices', workspaceId, id);
  }

}
