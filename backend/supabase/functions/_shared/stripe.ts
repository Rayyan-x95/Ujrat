// Pure Stripe helpers shared by stripe-checkout / stripe-webhook.
// No Deno imports: the unit suite exercises the real signature and amount
// logic (Web Crypto is available in both Deno and Node 20+).
import { hmacSha256Hex, timingSafeEqualHex } from './crypto.ts'

export const SIGNATURE_TOLERANCE_SECONDS = 300

// Stripe-Signature: t=<unix>,v1=<hex>[,v1=<hex>...]
// The signed payload is "<t>.<raw body>", HMAC-SHA256 with the endpoint secret.
export async function verifyStripeSignature(
  rawBody: string,
  secret: string,
  header: string,
  nowMs: number = Date.now()
): Promise<boolean> {
  let timestamp = ''
  const signatures: string[] = []
  for (const part of header.split(',')) {
    const separator = part.indexOf('=')
    if (separator === -1) continue
    const key = part.slice(0, separator).trim()
    const value = part.slice(separator + 1).trim()
    if (key === 't') timestamp = value
    else if (key === 'v1') signatures.push(value.toLowerCase())
  }

  const timestampSeconds = Number(timestamp)
  if (!Number.isFinite(timestampSeconds) || signatures.length === 0) return false
  if (Math.abs(Math.floor(nowMs / 1000) - timestampSeconds) > SIGNATURE_TOLERANCE_SECONDS) return false

  const expected = await hmacSha256Hex(`${timestamp}.${rawBody}`, secret)
  return signatures.some((signature) => timingSafeEqualHex(expected, signature))
}

// The charge is always derived server-side from the invoice's outstanding
// balance (rupees → integer paise). Never from a client-supplied amount.
export function invoiceAmountPaise(invoice: {
  outstanding_balance?: number | string | null
  total?: number | string | null
}): number {
  const amount = Number(invoice.outstanding_balance ?? invoice.total)
  return Math.round(amount * 100)
}
