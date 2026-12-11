// Pure amount normalization for the generic UPI/PSP webhook payload.
// Extracted from payment-webhook so the 100x-mis-settlement branches are
// unit-testable (the handler itself needs Deno + a live Supabase client).

export interface WebhookAmountPayload {
  amount?: unknown
  amount_in_rupees?: unknown
  amount_unit?: unknown
  currency_unit?: unknown
  currency?: unknown
}

// Returns integer paise, or undefined when the payload must not settle:
// non-INR currency, or a bare decimal (ambiguous rupees-vs-paise — guessing
// is exactly how amounts mis-settle by 100x, so reject instead).
export function normalizeWebhookAmountPaise(payload: WebhookAmountPayload): number | undefined {
  const unit = String(payload.amount_unit ?? payload.currency_unit ?? '').toLowerCase()
  const isExplicitRupees = payload.amount_in_rupees != null || unit === 'inr' || unit === 'rupees'
  const rawAmount = Number(payload.amount_in_rupees ?? payload.amount)
  const payloadCurrency = payload.currency != null ? String(payload.currency).toLowerCase() : null

  if (payloadCurrency !== null && payloadCurrency !== 'inr') return undefined
  if (isExplicitRupees) return Number.isFinite(rawAmount) ? Math.round(rawAmount * 100) : undefined
  if (Number.isInteger(rawAmount)) return Math.round(rawAmount)
  return undefined
}
