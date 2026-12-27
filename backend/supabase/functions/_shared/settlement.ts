// RPC error strings that mean "this settlement event must never be retried":
// the webhooks ack with 200 so the PSP stops storming. Shared by
// payment-webhook and stripe-webhook so the list cannot drift between them.
//
// Must stay in sync with reconcile_gateway_payment (20261206000004) and the
// settlement guards. 'not found' / 'invalid input syntax' cover soft-deleted
// or malformed invoice ids — retrying those burns the whole PSP retry window
// with no in-app alert path (the invoice row needed for the alert is null).
export const NON_RETRYABLE_SETTLEMENT_ERRORS: readonly string[] = [
  'already fully settled',
  'awaiting verification',
  'Cancelled invoices cannot be reconciled',
  'Draft invoices cannot be reconciled',
  'already reconciled against a different invoice',
  'exceeds outstanding balance',
  'not found',
  'invalid input syntax',
]