import type { ProjectStatus, InvoiceStatus, PaymentStatus, ContractStatus, ProposalStatus } from '@/shared/types';

export interface TransitionDescriptor<T> {
  next: T;
  activityLog: {
    action: string;
    details: Record<string, any>;
  };
}

function createStateMachine<S extends string>(
  allowed: Record<S, S[]>,
  actionName: string,
  errorContext: string = 'state'
) {
  return {
    validate: (current: S, next: S): boolean => {
      if (current === next) return true;
      return (allowed[current] || []).includes(next);
    },
    transition: (current: S, next: S, details: Record<string, any> = {}): TransitionDescriptor<S> => {
      if (current !== next && !(allowed[current] || []).includes(next)) {
        throw new Error(`Invalid ${errorContext} transition from '${current}' to '${next}'`);
      }
      return {
        next,
        activityLog: {
          action: actionName,
          details: { ...details, from: current, to: next },
        },
      };
    },
  };
}

// Client-side mirror of the DB transition triggers: fail fast with a readable
// message instead of a 400 from Postgres. The trigger is authoritative — update
// both together (validate_project_status_transition etc. in migrations).
export const ProjectStateMachine = createStateMachine<ProjectStatus>(
  {
    lead: ['proposal', 'archived'],
    proposal: ['approved', 'archived'],
    approved: ['contract_signed', 'archived'],
    contract_signed: ['advance_paid', 'in_progress', 'archived'],
    advance_paid: ['in_progress', 'archived'],
    in_progress: ['delivered', 'archived'],
    delivered: ['invoice_sent', 'archived'],
    invoice_sent: ['paid', 'archived'],
    paid: ['completed', 'archived'],
    completed: ['archived'],
    // archived -> lead/proposal/in_progress is an intentional reactivation path
    // (mirrors the DB trigger); archived records are otherwise terminal.
    archived: ['lead', 'proposal', 'in_progress'],
  },
  'Project Status Updated',
  'project state'
);

// Asymmetry note: unlike invoices, projects and payments, contracts and
// proposals have NO database status-transition triggers — these two are
// client-only guards. A direct API write can set any status; the portal
// RPCs (approve/sign) re-check server-side. Don't assume DB enforcement.
export const ProposalStateMachine = createStateMachine<ProposalStatus>(
  {
    draft: ['sent'],
    sent: ['approved', 'rejected', 'revision_requested'],
    approved: ['draft', 'sent'],
    rejected: ['draft', 'sent'],
    revision_requested: ['draft', 'sent'],
  },
  'Proposal Status Updated',
  'proposal state'
);

export const InvoiceStateMachine = createStateMachine<InvoiceStatus>(
  {
    draft: ['sent', 'cancelled'],
    sent: ['viewed', 'pending_verification', 'paid', 'partially_paid', 'overdue', 'cancelled'],
    viewed: ['pending_verification', 'paid', 'partially_paid', 'overdue', 'cancelled'],
    pending_verification: ['paid', 'partially_paid', 'sent', 'overdue', 'cancelled'],
    partially_paid: ['paid', 'overdue', 'cancelled', 'pending_verification'],
    paid: [],
    overdue: ['paid', 'partially_paid', 'cancelled', 'pending_verification'],
    cancelled: [],
  },
  'Invoice Status Updated',
  'invoice state'
);

export const PaymentStateMachine = createStateMachine<PaymentStatus>(
  {
    pending: ['pending_verification', 'completed', 'failed'],
    pending_verification: ['completed', 'failed'],
    completed: [],
    failed: [],
  },
  'Payment Status Updated',
  'payment state'
);

export const ContractStateMachine = createStateMachine<ContractStatus>(
  {
    draft: ['sent', 'void'],
    sent: ['signed', 'void'],
    signed: ['void'],
    void: ['draft'],
  },
  'Contract Status Updated',
  'contract state'
);