/**
 * Ujrat Payment System - Unified Payment Service
 * Handles Payment Listings, Submissions, UTR Verification, Fraud Protection & Receipt Generation
 */

import { PaymentRepository } from '@/features/payments/repositories/PaymentRepository';
import { InvoiceRepository } from '@/features/invoices/repositories/InvoiceRepository';
import type { Result, QueryOptions, PaginatedResult, Payment, PaymentStatus, InvoiceStatus } from '@/shared/types';
import { UTR_REGEX } from '../constants/PaymentConstants';
import { PaymentStateMachine, InvoiceStateMachine } from '@/shared/utils/StateMachine';
import { LoggingService } from '@/features/auth/services/LoggingService';

export class PaymentService {
  /**
   * Validates UTR 12-digit format
   */
  static validateUTR(utr: string): { isValid: boolean; error?: string } {
    if (!utr || !utr.trim()) {
      return { isValid: false, error: 'UTR number is required' };
    }
    const clean = utr.trim();
    if (!UTR_REGEX.test(clean)) {
      return { isValid: false, error: 'Invalid UTR Number. Must be exactly 12 digits (e.g. 423156789012)' };
    }
    return { isValid: true };
  }

  /**
   * Generates a UPI deep link (paise integer in). Rejects non-INR currency,
   * a malformed VPA, and non-positive / non-integer paise amounts.
   */
  static generateUpiLink(params: {
    vpa: string;
    amountPaise: number;
    note?: string;
    payeeName?: string;
    reference?: string;
    currency?: string;
  }): string {
    const currency = (params.currency || 'INR').toUpperCase();
    if (currency !== 'INR') {
      throw new Error('UPI payments require INR currency.');
    }
    const vpa = (params.vpa || '').trim();
    if (!/^[\w.-]+@[\w.-]+$/.test(vpa)) {
      throw new Error('Invalid UPI VPA.');
    }
    if (!Number.isInteger(params.amountPaise) || params.amountPaise <= 0) {
      throw new Error('Payment amount must be a positive integer (paise).');
    }

    const query = new URLSearchParams({
      pa: vpa,
      pn: (params.payeeName || 'Payee').trim() || 'Payee',
      am: (params.amountPaise / 100).toFixed(2),
      cu: currency,
      ...(params.reference ? { tr: params.reference } : {}),
      ...(params.note?.trim() ? { tn: params.note.trim() } : {}),
    }).toString();
    return `upi://pay?${query}`;
  }

  static async listPayments(
    workspaceId: string,
    options: QueryOptions = {}
  ): Promise<Result<PaginatedResult<Payment>>> {
    try {
      const data = await PaymentRepository.getAll(workspaceId, options);
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async getPaymentsByInvoice(
    workspaceId: string,
    invoiceId: string
  ): Promise<Result<Payment[]>> {
    try {
      const data = await PaymentRepository.getByInvoiceId(workspaceId, invoiceId);
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async getLatestAttempt(
    workspaceId: string,
    invoiceId: string
  ): Promise<Result<{ utr_number: string; amount: number; screenshot_url: string | null; notes: string | null } | null>> {
    try {
      const data = await PaymentRepository.getLatestAttempt(workspaceId, invoiceId);
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  // Verify/reject the single pending claim on an invoice. Owns the
  // "first pending claim" lookup so hooks don't each reimplement it.
  static async verifyPendingPayment(
    workspaceId: string,
    profileId: string,
    invoiceId: string,
    decision: 'completed' | 'failed',
    notes?: string
  ): Promise<Result<Payment>> {
    try {
      const pending = await PaymentRepository.getPendingByInvoiceId(workspaceId, invoiceId);
      if (!pending) {
        return { success: false, error: new Error('No payment awaiting verification on this invoice.') };
      }
      return await PaymentService.verifyPayment(workspaceId, profileId, pending.id, decision, notes);
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async verifyPayment(
    workspaceId: string,
    profileId: string,
    paymentId: string,
    status: 'completed' | 'failed',
    notes?: string
  ): Promise<Result<Payment>> {
    try {
      const payment = await PaymentRepository.getById(workspaceId, paymentId);
      if (!payment) {
        throw new Error('Payment not found');
      }
      // Terminal payments are history: re-verifying would overwrite the first
      // verifier's attribution (the DB freeze enforces this too).
      if (payment.status === 'completed' || payment.status === 'failed') {
        throw new Error('This payment has already been verified.');
      }

      const nextPaymentStatus = status === 'completed' ? 'completed' : 'failed';
      const transitionPayment = PaymentStateMachine.transition(payment.status as PaymentStatus, nextPaymentStatus, {
        paymentId,
        utr: payment.transaction_reference || '',
      });

      const invoice = await InvoiceRepository.getById(workspaceId, payment.invoice_id);
      if (!invoice) {
        throw new Error('Invoice not found');
      }

      // No client preflight beyond the reads above: the RPC re-checks every
      // guard (other pending claims, outstanding cap) under the invoice row
      // lock and returns the real DB rows.

      // One atomic RPC for approve AND reject, partial AND full: it locks the
      // invoice, moves exactly this payment, recomputes the balance from the
      // completed payments and returns the actual DB rows.
      const { payment: updatedPayment, invoice: updatedInvoice } =
        await PaymentRepository.verifyPaymentTransactional(
          workspaceId,
          invoice.id,
          paymentId,
          status === 'completed',
          notes
        );

      void LoggingService.logActivity({
        workspaceId,
        profileId,
        action: transitionPayment.activityLog.action,
        details: transitionPayment.activityLog.details,
      });

      if (updatedInvoice && updatedInvoice.status !== invoice.status) {
        const transitionInvoice = InvoiceStateMachine.transition(
          invoice.status as InvoiceStatus,
          updatedInvoice.status as InvoiceStatus,
          { invoiceId: invoice.id, invoiceNumber: invoice.invoice_number }
        );
        void LoggingService.logActivity({
          workspaceId,
          profileId,
          action: transitionInvoice.activityLog.action,
          details: transitionInvoice.activityLog.details,
        });
      }

      return { success: true, data: updatedPayment };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }
}
