import { InvoiceRepository, type InvoiceVersionSnapshot } from '../repositories/InvoiceRepository';
import { ProjectRepository } from '@/features/projects/repositories/ProjectRepository';
import { ClientRepository } from '@/features/clients/repositories/ClientRepository';
import { InvoiceItemSchema, InvoiceSchema } from '@/shared/validation/schemas';
import type { Invoice, InvoiceWithItems, Result, QueryOptions, PaginatedResult, InvoiceStatus } from '@/shared/types';
import { InvoiceStateMachine } from '@/shared/utils/StateMachine';
import { WorkspaceService } from '@/features/workspace/services/WorkspaceService';
import { calculateInvoiceTax } from '../tax/InvoiceCalculator';
import { supabase } from '@/shared/lib/supabaseClient';
import { LoggingService } from '@/features/auth/services/LoggingService';

export class InvoiceService {
  static async listInvoices(
    workspaceId: string,
    options: QueryOptions = {}
  ): Promise<Result<PaginatedResult<InvoiceWithItems>>> {
    try {
      const data = await InvoiceRepository.getAll(workspaceId, options);
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async getMetrics(
    workspaceId: string,
  ): Promise<Result<{ totalInvoiced: number; totalGst: number; outstanding: number }>> {
    try {
      const data = await InvoiceRepository.getMetrics(workspaceId);
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  /** Emails the client a freshly minted portal link for an already-issued invoice. */
  static async emailInvoiceToClient(invoiceId: string, portalToken?: string): Promise<Result<void>> {
    try {
      const { data, error } = await supabase.functions.invoke('send-invoice-email', {
        // Reuse the link the app already minted for this project; the function
        // verifies it against the stored hash and only rotates when absent.
        body: { invoiceId, ...(portalToken ? { portalToken } : {}) },
      });
      if (error) {
        // Surface the function's message (e.g. "Email sending is not configured").
        const context = (error as any).context;
        const payload = context && typeof context.json === 'function'
          ? await context.json().catch(() => null)
          : null;
        throw new Error(payload?.error || error.message || 'Could not send email');
      }
      if (!data?.sent) throw new Error('Could not send email');
      return { success: true, data: undefined };
    } catch (e: any) {
      return { success: false, error: e };
    }
  }

  static async getInvoiceVersions(workspaceId: string, invoiceId: string): Promise<Result<InvoiceVersionSnapshot[]>> {
    try {
      const data = await InvoiceRepository.getVersions(workspaceId, invoiceId);
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async getInvoiceDetails(workspaceId: string, id: string): Promise<Result<InvoiceWithItems | null>> {
    try {
      const data = await InvoiceRepository.getById(workspaceId, id);
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  // Shared by create and draft-edit: run the tax engine once and map its
  // paise-precise line results onto repository rows.
  private static buildInvoiceTax(
    workspaceSettings: any,
    client: any,
    items: Array<{
      description: string;
      quantity: number;
      rate: number;
      gst_rate: number;
      hsn_code?: string | null | undefined;
      sac_code?: string | null | undefined;
      unit?: string | null | undefined;
      discount_amount?: number | string | null | undefined;
      cess_rate?: number | string | null | undefined;
    }>,
    currency: string,
    exchangeRate: number
  ) {
    const { breakdown, lineItems } = calculateInvoiceTax({
      freelancer: {
        is_gst_registered: workspaceSettings.is_gst_registered || false,
        state: workspaceSettings.state,
        gstin: workspaceSettings.gstin,
        tax_scheme: workspaceSettings.tax_scheme || 'regular',
        lut_number: workspaceSettings.lut_number,
        lut_expiry_date: workspaceSettings.lut_expiry_date,
      },
      client: {
        state: client.state,
        gstin: client.gstin,
        country: client.country ?? null,
        is_sez: client.is_sez ?? false,
      },
      tds: workspaceSettings.default_tds_section ? { section: workspaceSettings.default_tds_section } : undefined,
      items: items.map(item => ({
        description: item.description,
        quantity: item.quantity,
        rate: item.rate,
        gst_rate: item.gst_rate,
        hsn_code: item.hsn_code ?? null,
        sac_code: item.sac_code ?? null,
        unit: item.unit || 'NOS',
        discount_amount: Number(item.discount_amount) || 0,
        cess_rate: Number(item.cess_rate) || 0,
      })),
      currency: currency as any,
      exchangeRate,
    });

    const itemsWithGST = lineItems.map((li, idx) => ({
      description: items[idx]?.description ?? li.description,
      quantity: items[idx]?.quantity ?? li.quantity,
      rate: items[idx]?.rate ?? li.rate,
      gst_rate: items[idx]?.gst_rate ?? li.gst_rate,
      hsn_code: li.hsn_code || null,
      sac_code: li.sac_code || null,
      unit: li.unit || 'NOS',
      cess_rate: li.cess_rate,
      cess_amount: li.cess_amount,
      discount_amount: li.discount_amount,
      taxable_amount: li.taxable_amount,
      cgst: li.cgst_amount,
      sgst: li.sgst_amount,
      igst: li.igst_amount,
      amount: li.line_total,
    }));

    return { breakdown, itemsWithGST };
  }

  static async createInvoice(
    workspaceId: string,
    _profileId: string,
    projectId: string,
    invoiceData: {
      invoice_number: string;
      invoice_date: string;
      due_date: string;
      notes?: string | null;
      gstin?: string | null;
      items: {
        description: string;
        quantity: number;
        rate: number;
        gst_rate: number;
        hsn_code?: string | null;
        sac_code?: string | null;
      }[];
      freelancer_gstin?: string | null;
      client_gstin?: string | null;
      currency?: string | null;
      exchange_rate?: number | null;
      freelancer_state?: string | null;
      client_state?: string | null;
    }
  ): Promise<Result<InvoiceWithItems>> {
    try {
      // Settings load is independent of the guard/client chain: start it now,
      // await it at the same point the sequential version reached it.
      const settingsPromise = WorkspaceService.getSettings(workspaceId);
      const project = await ProjectRepository.getProjectGuard(workspaceId, projectId);
      if (!project) throw new Error('Project not found');

      const client: any = project.client_id ? await ClientRepository.getById(workspaceId, project.client_id) : null;
      if (!client) throw new Error('Client not found');

      const clientId = (invoiceData as any).client_id || project.client_id || client?.id;

      // Validate invoice data using Zod
      const validated = InvoiceSchema.parse({
        ...invoiceData,
        client_id: clientId,
        project_id: projectId,
        workspace_id: workspaceId,
      });

      const workspaceSettingsResult = await settingsPromise;
      if (!workspaceSettingsResult.success || !workspaceSettingsResult.data) {
        throw new Error('Failed to load workspace settings');
      }
      const workspaceSettings = workspaceSettingsResult.data;

      // Currency defaults chain: explicit per-invoice value, then the
      // client's billing currency, then the workspace preference.
      // validated.currency defaults to INR in the schema, so read the raw
      // caller value to tell "explicitly INR" from "not specified".
      const effectiveCurrency = ((invoiceData as any).currency as string | undefined)
        || client.currency
        || workspaceSettings.preferred_currency
        || 'INR';
      const rawExchangeRate = (invoiceData as any).exchange_rate as number | undefined;
      if (effectiveCurrency !== 'INR' && !(Number(rawExchangeRate) > 0)) {
        throw new Error(`Exchange rate to INR is required for ${effectiveCurrency} invoices.`);
      }

      const { breakdown, itemsWithGST } = this.buildInvoiceTax(
        workspaceSettings,
        client,
        validated.items,
        effectiveCurrency as any,
        validated.exchange_rate || 1
      );

      // A number the user typed is never silently replaced: a duplicate is a
      // clear error so the GST document series stays under their control.
      let prefix = (validated.prefix?.trim() || workspaceSettings.invoice_prefix?.trim() || 'INV').replace(/-+$/, '') || 'INV';
      const userInvoiceNumber = validated.invoice_number?.trim() || '';
      let finalInvoiceNumber = userInvoiceNumber;
      let serial_number: number = 0;
      // The invoice number's year must follow the document date, not the wall
      // clock: a backdated invoice issued in January must stay in its own FY
      // series instead of jumping a year ahead.
      const invoiceYear = Number.parseInt(String(validated.invoice_date).slice(0, 4), 10) || new Date().getFullYear();
      let year: number = invoiceYear;

      if (finalInvoiceNumber) {
        const { data: existing, error: duplicateError } = await supabase
          .from('invoices')
          .select('id')
          .eq('workspace_id', workspaceId)
          .eq('invoice_number', finalInvoiceNumber)
          .maybeSingle();
        if (duplicateError) throw new Error(duplicateError.message);
        if (existing) {
          return {
            success: false,
            error: new Error(
              `Invoice number ${finalInvoiceNumber} is already used in this workspace. Pick another number or leave it blank to auto-generate.`
            ),
          };
        }
        const parts = finalInvoiceNumber.split('-');
        if (parts.length >= 3) {
          prefix = parts[0] || 'INV';
          // Custom references may contain arbitrary segments (including a
          // timestamp or text). Only persist values that fit the DB integer
          // columns; otherwise keep the invoice date's year and serial 0.
          const parsedYear = Number.parseInt(parts[1] || '', 10);
          const parsedSerial = Number.parseInt(parts[2] || '', 10);
          year = Number.isInteger(parsedYear) && parsedYear >= 1900 && parsedYear <= 9999 ? parsedYear : invoiceYear;
          serial_number = Number.isInteger(parsedSerial) && parsedSerial >= 0 && parsedSerial <= 2_147_483_647 ? parsedSerial : 0;
        }
      } else {
        const { data: latest } = await supabase
          .from('invoices')
          .select('serial_number')
          .eq('workspace_id', workspaceId)
          .order('serial_number', { ascending: false })
          .limit(1)
          .maybeSingle();

        let seq = Math.max((Number(latest?.serial_number) || 0) + 1, Number(workspaceSettings.invoice_next_number) || 0);
        let candidate = `${prefix}-${year}-${String(seq).padStart(3, '0')}`;
        finalInvoiceNumber = candidate;
        serial_number = seq;
      }

      // Create invoice
      let newInvoice: any = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          newInvoice = await InvoiceRepository.create(
            workspaceId,
            {
          workspace_id: workspaceId,
          project_id: projectId,
          invoice_number: finalInvoiceNumber,
          invoice_date: validated.invoice_date,
          due_date: validated.due_date,
          notes: validated.notes ?? null,
          subtotal: breakdown.subtotal,
          taxable_amount: breakdown.taxable_amount,
          discount_amount: breakdown.discount_amount,
          discount_type: breakdown.discount_type,
          discount_scope: breakdown.discount_scope,
          cess_amount: breakdown.cess,
          cgst: breakdown.cgst,
          sgst: breakdown.sgst,
          igst: breakdown.igst,
          tds_section: breakdown.tds_section,
          tds_rate: breakdown.tds_rate,
          tds_amount: breakdown.tds_amount,
          net_receivable: breakdown.net_receivable,
          round_off: breakdown.round_off,
          currency: breakdown.currency,
          exchange_rate: breakdown.exchange_rate,
          exchange_rate_date: breakdown.exchange_rate_date,
          inr_total: breakdown.inr_grand_total,
          supply_type: breakdown.supply_type,
          tax_scheme: breakdown.tax_scheme,
          lut_number: workspaceSettings.lut_number ?? null,
          total: breakdown.grand_total,
          // outstanding_balance is the PAYABLE: net_receivable equals the
          // grand total when no TDS applies, and for TDS invoices the client
          // owes grand total minus the TDS they deduct (settlement keys off
          // this figure — see 20261227000002_tds_settlement_payable.sql).
          outstanding_balance: breakdown.net_receivable,
          status: 'draft',
          gstin: null,
          freelancer_gstin: workspaceSettings?.gstin,
          client_gstin: client.gstin,
          freelancer_state: workspaceSettings?.state,
          client_state: client.state,
          is_interstate: breakdown.is_interstate,
          is_zero_rated: breakdown.is_zero_rated,
          is_reverse_charge: breakdown.is_reverse_charge,
          prefix,
          year,
          serial_number,
          revision_number: 0,
        },
        itemsWithGST.map((item) => ({ ...item, workspace_id: workspaceId }))
          );
          break;
        } catch (e: any) {
          const msg = String(e?.message || e).toLowerCase();
          const isDup = msg.includes('duplicate') || msg.includes('unique') || msg.includes('23505');
          if (!isDup || attempt === 2) throw e;
          // A user-entered number that collides at the DB level (the pre-check
          // can miss soft-deleted rows hidden by RLS) gets the same friendly
          // message as the pre-check, not the raw constraint error.
          if (userInvoiceNumber) {
            throw new Error(
              `Invoice number ${finalInvoiceNumber} is already used in this workspace. Pick another number or leave it blank to auto-generate.`
            );
          }
          const { data: latest } = await supabase
            .from('invoices')
            .select('serial_number')
            .eq('workspace_id', workspaceId)
            .order('serial_number', { ascending: false })
            .limit(1)
            .maybeSingle();
          let seq2 = Math.max((Number(latest?.serial_number) || 0) + 1, Number(workspaceSettings.invoice_next_number) || 0) + attempt;
          let cand = `${prefix}-${year}-${String(seq2).padStart(3, '0')}`;
          finalInvoiceNumber = cand;
          serial_number = seq2;
        }
      }

      return { success: true, data: newInvoice };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async editInvoiceDraft(
    workspaceId: string,
    profileId: string,
    id: string,
    invoiceData: {
      invoice_date: string;
      due_date: string;
      notes?: string | null;
      items: {
        description: string;
        quantity: number;
        rate: number;
        gst_rate: number;
        hsn_code?: string | null;
        sac_code?: string | null;
        unit?: string | null;
        cess_rate?: number | null;
        discount_amount?: number | null;
      }[];
    }
  ): Promise<Result<InvoiceWithItems>> {
    try {
      const settingsPromise = WorkspaceService.getSettings(workspaceId);
      const current = await InvoiceRepository.getById(workspaceId, id);
      if (!current) {
        throw new Error('Invoice not found');
      }
      if (current.status !== 'draft') {
        throw new Error('Only draft invoices can be edited. Void or credit-note them instead.');
      }
      if (!invoiceData.invoice_date || !invoiceData.due_date) {
        throw new Error('Invoice date and due date are required.');
      }
      // Same item rules as create: positive quantity, sane GST/cess rates.
      const validatedItems = invoiceData.items.map(item => InvoiceItemSchema.parse(item));
      if (validatedItems.length === 0) {
        throw new Error('At least one line item is required.');
      }

      const project = await ProjectRepository.getProjectGuard(workspaceId, current.project_id);
      if (!project) throw new Error('Project not found');
      const client: any = project.client_id ? await ClientRepository.getById(workspaceId, project.client_id) : null;
      if (!client) throw new Error('Client not found');

      const workspaceSettingsResult = await settingsPromise;
      if (!workspaceSettingsResult.success || !workspaceSettingsResult.data) {
        throw new Error('Failed to load workspace settings');
      }
      const workspaceSettings = workspaceSettingsResult.data;

      const { breakdown, itemsWithGST } = this.buildInvoiceTax(
        workspaceSettings,
        client,
        validatedItems,
        (current.currency as any) || 'INR',
        current.exchange_rate || 1
      );

      const updated = await InvoiceRepository.updateDraftTransactional(
        workspaceId,
        id,
        {
          invoice_date: invoiceData.invoice_date,
          due_date: invoiceData.due_date,
          notes: invoiceData.notes ?? null,
          subtotal: breakdown.subtotal,
          taxable_amount: breakdown.taxable_amount,
          discount_amount: breakdown.discount_amount,
          discount_type: breakdown.discount_type,
          discount_scope: breakdown.discount_scope,
          cess_amount: breakdown.cess,
          cgst: breakdown.cgst,
          sgst: breakdown.sgst,
          igst: breakdown.igst,
          tds_section: breakdown.tds_section,
          tds_rate: breakdown.tds_rate,
          tds_amount: breakdown.tds_amount,
          net_receivable: breakdown.net_receivable,
          round_off: breakdown.round_off,
          inr_total: breakdown.inr_grand_total,
          supply_type: breakdown.supply_type,
          tax_scheme: breakdown.tax_scheme,
          total: breakdown.grand_total,
          // Payable, same rule as create: net_receivable (grand total less TDS).
          outstanding_balance: breakdown.net_receivable,
          is_interstate: breakdown.is_interstate,
          is_zero_rated: breakdown.is_zero_rated,
          is_reverse_charge: breakdown.is_reverse_charge,
        },
        itemsWithGST as any
      );

      void LoggingService.logActivity({
        workspaceId,
        profileId,
        projectId: current.project_id,
        action: 'Invoice Updated',
        details: { invoiceId: id, invoiceNumber: current.invoice_number },
      });

      return { success: true, data: updated };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async removeInvoice(
    workspaceId: string,
    profileId: string,
    id: string
  ): Promise<Result<void>> {
    try {
      const current = await InvoiceRepository.getById(workspaceId, id);
      if (!current) {
        throw new Error('Invoice not found');
      }
      if (current.status !== 'draft') {
        throw new Error('Only draft invoices can be deleted. Void or credit-note them instead.');
      }
      const outstanding = (current as any).outstanding_balance ?? current.total ?? 0;
      if (outstanding < (current.total ?? 0)) {
        throw new Error('This invoice has recorded payments and cannot be deleted.');
      }

      // A pending claim must be resolved (verified or rejected) first:
      // deleting the invoice would orphan the client's money with no invoice
      // left to settle it against. Fails closed if the check itself errors.
      const { count, error } = await supabase
        .from('payments')
        .select('id', { count: 'exact', head: true })
        .eq('workspace_id', workspaceId)
        .eq('invoice_id', id)
        .in('status', ['pending', 'pending_verification']);
      if (error) throw new Error(error.message);
      if ((count ?? 0) > 0) {
        throw new Error('This invoice has a payment awaiting verification and cannot be deleted.');
      }

      await InvoiceRepository.softDelete(workspaceId, id);

      void LoggingService.logActivity({
        workspaceId,
        profileId,
        projectId: current.project_id,
        action: 'Invoice Deleted',
        details: { invoiceId: id, invoiceNumber: current.invoice_number },
      });

      return { success: true, data: undefined };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async updateInvoiceStatus(
    workspaceId: string,
    profileId: string,
    id: string,
    status: InvoiceStatus
  ): Promise<Result<Invoice>> {
    try {
      // 'paid' settles money — it may only be set by the verified-payment
      // path (verifyPendingPayment → the atomic settlement RPC, which
      // requires completed payments covering the payable). A direct UPDATE
      // here would settle the invoice with zero proof of payment.
      if (status === 'paid') {
        throw new Error('Settlement requires a verified payment — direct status updates cannot settle invoices');
      }

      const currentInvoice = await InvoiceRepository.getById(workspaceId, id);
      if (!currentInvoice) {
        throw new Error('Invoice not found');
      }

      const currentStatus = currentInvoice.status as InvoiceStatus;

      // Issuing a draft with no line items or a non-positive total would put
      // a money document with no substance in front of the client; the DB
      // trigger enforces the same rule, this keeps the failure readable.
      if (status === 'sent' && currentStatus === 'draft') {
        if (!currentInvoice.invoice_items?.length) {
          throw new Error('Cannot issue an invoice with no line items');
        }
        if (!(Number(currentInvoice.total) > 0)) {
          throw new Error('Cannot issue an invoice with a non-positive total');
        }
      }
      // Voiding an invoice with a payment claim under review strands the
      // claim: verify_payment_transactional refuses cancelled invoices, so
      // neither party could ever approve or reject it. The client is left on
      // "Payment under verification" while the freelancer has cancelled.
      if (status === 'cancelled' && currentStatus === 'pending_verification') {
        throw new Error('Reject the pending payment first — an invoice with a payment under verification cannot be voided');
      }

      const transition = currentStatus !== status
        ? InvoiceStateMachine.transition(currentStatus as InvoiceStatus, status as InvoiceStatus, {
            invoiceId: id,
            invoiceNumber: currentInvoice.invoice_number,
          })
        : null;

      // Optimistic concurrency: the row must still hold the status this
      // transition was computed from. A client UPI claim landing in between
      // (sent → pending_verification) makes the guarded update miss instead
      // of silently overwriting the fresher server state.
      const invoice = await InvoiceRepository.update(workspaceId, id, { status }, currentStatus);

      // Log only after the write succeeds, so a rejected transition never
      // leaves a false entry in the audit trail.
      if (transition) {
        void LoggingService.logActivity({
          workspaceId,
          profileId,
          action: transition.activityLog.action,
          details: transition.activityLog.details,
        });
      }

      return { success: true, data: invoice };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async getInvoicesByProject(
    workspaceId: string,
    projectId: string,
    options: QueryOptions = {}
  ): Promise<Result<PaginatedResult<InvoiceWithItems>>> {
    try {
      const data = await InvoiceRepository.getAll(workspaceId, {
        ...options,
        filter: { ...options.filter, project_id: projectId }
      });
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }
}
