import { describe, it, expect } from 'vitest';
import { ProjectStateMachine, InvoiceStateMachine, PaymentStateMachine, ProposalStateMachine } from '@/shared/utils/StateMachine';

describe('State Machines', () => {
  describe('ProjectStateMachine', () => {
    it('lead -> proposal should be valid', () => {
      expect(ProjectStateMachine.validate('lead', 'proposal')).toBe(true);
    });

    it('contract_signed -> in_progress should be valid', () => {
      expect(ProjectStateMachine.validate('contract_signed', 'in_progress')).toBe(true);
    });

    // The DB trigger (validate_project_status_transition) rejects this
    // reversion, so the client mirror must reject it too — otherwise the UI
    // offers a transition Postgres then refuses with a raw error.
    it('invoice_sent -> delivered should be invalid (DB trigger rejects reversion)', () => {
      expect(ProjectStateMachine.validate('invoice_sent', 'delivered')).toBe(false);
    });

    it('lead -> paid should be invalid', () => {
      expect(ProjectStateMachine.validate('lead', 'paid')).toBe(false);
    });

    it('same state should be valid', () => {
      expect(ProjectStateMachine.validate('lead', 'lead')).toBe(true);
    });
  });

  describe('ProposalStateMachine', () => {
    it('draft -> sent should be valid', () => {
      expect(ProposalStateMachine.validate('draft', 'sent')).toBe(true);
    });

    it('sent -> approved should be valid', () => {
      expect(ProposalStateMachine.validate('sent', 'approved')).toBe(true);
    });

    it('sent -> revision_requested should be valid', () => {
      expect(ProposalStateMachine.validate('sent', 'revision_requested')).toBe(true);
    });

    it('draft -> approved should be invalid', () => {
      expect(ProposalStateMachine.validate('draft', 'approved')).toBe(false);
    });

    it('rejected -> sent should be valid', () => {
      expect(ProposalStateMachine.validate('rejected', 'sent')).toBe(true);
    });
  });

  describe('InvoiceStateMachine', () => {
    it('draft -> sent should be valid', () => {
      expect(InvoiceStateMachine.validate('draft', 'sent')).toBe(true);
    });

    it('sent -> pending_verification should be valid', () => {
      expect(InvoiceStateMachine.validate('sent', 'pending_verification')).toBe(true);
    });

    it('draft -> paid should be invalid', () => {
      expect(InvoiceStateMachine.validate('draft', 'paid')).toBe(false);
    });

    it('sent -> partially_paid should be valid', () => {
      expect(InvoiceStateMachine.validate('sent', 'partially_paid')).toBe(true);
    });

    it('partially_paid -> paid should be valid', () => {
      expect(InvoiceStateMachine.validate('partially_paid', 'paid')).toBe(true);
    });

    it('draft -> partially_paid should be invalid', () => {
      expect(InvoiceStateMachine.validate('draft', 'partially_paid')).toBe(false);
    });

    it('draft -> pending_verification should be invalid (drafts are not issued)', () => {
      expect(InvoiceStateMachine.validate('draft', 'pending_verification')).toBe(false);
    });

    it('overdue -> pending_verification should be valid (late payment submission)', () => {
      expect(InvoiceStateMachine.validate('overdue', 'pending_verification')).toBe(true);
    });

    it('partially_paid -> pending_verification should be valid (balance submission)', () => {
      expect(InvoiceStateMachine.validate('partially_paid', 'pending_verification')).toBe(true);
    });
  });

  describe('PaymentStateMachine', () => {
    it('pending -> completed should be valid', () => {
      expect(PaymentStateMachine.validate('pending', 'completed')).toBe(true);
    });

    it('pending -> failed should be valid', () => {
      expect(PaymentStateMachine.validate('pending', 'failed')).toBe(true);
    });

    it('completed -> failed should be invalid', () => {
      expect(PaymentStateMachine.validate('completed', 'failed')).toBe(false);
    });
  });
});