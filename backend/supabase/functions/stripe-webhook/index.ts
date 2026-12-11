import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.108.2'
import { consumeRateLimit } from '../_shared/rate-limit.ts'
import { verifyStripeSignature } from '../_shared/stripe.ts'
import { readRawBodyCapped, WEBHOOK_BODY_CAP_BYTES } from '../_shared/http.ts'

const HANDLED_EVENTS = new Set([
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
])

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// Money was captured but the invoice cannot take it: refund it at Stripe so
// no human has to notice a log line, record the conflict in the workspace's
// activity log (not just the function console) so it is visible to the
// freelancer, then return 200 so Stripe stops retrying. Refund is skipped
// (and recorded as such) when STRIPE_SECRET_KEY is not configured.
async function refundStripePayment(
  paymentIntentId: string | null,
  amountPaise?: number,
): Promise<Record<string, unknown>> {
  const secret = Deno.env.get('STRIPE_SECRET_KEY') || ''
  if (!secret) return { refund_skipped: 'STRIPE_SECRET_KEY not configured' }
  if (!paymentIntentId) return { refund_error: 'session has no payment_intent' }
  const form = new URLSearchParams({ payment_intent: paymentIntentId, reason: 'duplicate' })
  if (amountPaise && amountPaise > 0) form.set('amount', String(Math.round(amountPaise)))
  try {
    const res = await fetch('https://api.stripe.com/v1/refunds', {
      method: 'POST',
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    })
    const data = await res.json().catch(() => null) as any
    if (!res.ok) return { refund_error: String(data?.error?.message || `HTTP ${res.status}`).slice(0, 200) }
    return { refund_id: data?.id ?? null }
  } catch (e) {
    return { refund_error: String(e).slice(0, 200) }
  }
}

async function recordConflict(
  adminClient: any,
  invoice: { workspace_id?: string },
  invoiceId: string,
  session: any,
  reason: string,
  refundAmountPaise?: number,
): Promise<void> {
  console.error('[stripe-webhook] Paid session conflict:', invoiceId, reason, session.id)
  const refund = await refundStripePayment(
    typeof session.payment_intent === 'string' ? session.payment_intent : null,
    refundAmountPaise,
  )
  if (!invoice?.workspace_id) return
  const { error } = await adminClient.from('activity_logs').insert({
    workspace_id: invoice.workspace_id,
    action: 'stripe_payment_conflict',
    details: {
      invoice_id: invoiceId,
      session_id: session.id,
      reason,
      amount_paise: session.amount_total ?? null,
      ...refund,
    },
  })
  if (error) console.error('[stripe-webhook] Conflict log insert failed:', error.message)
}

serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET') || ''

    if (!supabaseUrl || !supabaseServiceKey) {
      return json({ error: 'Server misconfigured: missing service credentials' }, 500)
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    })

    const clientIp = req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || 'unknown'
    const rateLimit = await consumeRateLimit(adminClient, {
      functionName: 'stripe-webhook',
      principal: clientIp,
      maxRequests: 100,
      windowSeconds: 60,
    })
    if (!rateLimit.allowed) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json', 'Retry-After': String(rateLimit.retryAfterSeconds) }
      })
    }

    if (!webhookSecret) {
      return json({ error: 'Webhook verification is not configured; rejecting request' }, 503)
    }

    // Verify the signature over the raw body before parsing any JSON.
    const rawRead = await readRawBodyCapped(req, WEBHOOK_BODY_CAP_BYTES)
    if (!rawRead.ok) {
      return json({ error: 'Payload too large' }, 413)
    }
    const rawBody = rawRead.value
    const signatureHeader = req.headers.get('stripe-signature')
    if (!signatureHeader || !(await verifyStripeSignature(rawBody, webhookSecret, signatureHeader))) {
      return json({ error: 'Invalid webhook signature' }, 400)
    }

    let event: any
    try {
      event = JSON.parse(rawBody)
    } catch {
      return json({ error: 'Malformed JSON payload' }, 400)
    }

    if (!HANDLED_EVENTS.has(event?.type)) {
      return json({ received: true, message: 'Event ignored' }, 200)
    }

    const session = event?.data?.object
    if (!session?.id || session.payment_status !== 'paid') {
      return json({ received: true, message: 'Session is not paid' }, 200)
    }
    if (String(session.currency || '').toLowerCase() !== 'inr') {
      console.error('[stripe-webhook] Non-INR session ignored:', session.id, session.currency)
      return json({ received: true, message: 'Unsupported currency' }, 200)
    }

    const invoiceId = session.metadata?.invoice_id
    const amountPaise = Number(session.amount_total)
    const transactionId = String(session.payment_intent || session.id || '')
    if (typeof invoiceId !== 'string' || !invoiceId) {
      console.error('[stripe-webhook] Session missing invoice metadata:', session.id)
      return json({ received: true, message: 'Session has no invoice mapping' }, 200)
    }
    if (!Number.isFinite(amountPaise) || amountPaise <= 0 || !transactionId) {
      console.error('[stripe-webhook] Session missing amount or transaction id:', session.id)
      return json({ received: true, message: 'Session has no payable amount' }, 200)
    }

    const { data: invoice, error: invoiceError } = await adminClient
      .from('invoices')
      .select('status, outstanding_balance, total, workspace_id')
      .eq('id', invoiceId)
      .maybeSingle()

    if (invoiceError) {
      console.error('[stripe-webhook] Invoice lookup failed:', invoiceError.message)
      return json({ error: 'Invoice lookup failed; event retained for retry' }, 500)
    }
    if (!invoice) {
      console.error('[stripe-webhook] Invoice not found for paid session:', invoiceId, session.id)
      return json({ received: true, message: 'Invoice not found' }, 200)
    }

    // Business conflicts return 200 so Stripe stops retrying; they need a
    // manual refund in the Stripe dashboard (money was captured).
    // pending_verification is included: a UPI claim submitted after the
    // checkout session was created must not be double-settled by the card.
    if (invoice.status === 'paid' || invoice.status === 'cancelled' || invoice.status === 'draft' || invoice.status === 'pending_verification') {
      await recordConflict(adminClient, invoice, invoiceId, session, `invoice_${invoice.status}`)
      return json({ received: true, message: 'Invoice is not payable' }, 200)
    }
    const outstanding = Number(invoice.outstanding_balance ?? invoice.total)
    if (Number.isFinite(outstanding) && amountPaise / 100 > outstanding) {
      const excessPaise = amountPaise - Math.round(outstanding * 100)
      await recordConflict(adminClient, invoice, invoiceId, session, 'overpayment', excessPaise > 0 ? excessPaise : undefined)
      return json({ received: true, message: 'Payment exceeds outstanding balance' }, 200)
    }

    // reconcile_gateway_payment() stores RUPEES — convert paise → rupees here.
    const { data: reconcileResult, error: rpcError } = await adminClient.rpc('reconcile_gateway_payment', {
      p_invoice_id: invoiceId,
      p_amount: amountPaise / 100,
      p_transaction_id: transactionId,
      p_gateway: 'stripe',
      p_metadata: {
        event_id: event.id,
        event_type: event.type,
        session_id: session.id,
        payment_intent: session.payment_intent ?? null,
      },
    })

    if (rpcError) {
      // Business conflicts are not retryable: money was captured but the
      // invoice cannot take it (settled concurrently, cancelled/draft
      // drift, cross-invoice replay, or amount now exceeds the balance).
      // Refund + record, then 200 so Stripe stops retrying.
      const msg = rpcError.message || ''
      const nonRetryable = [
        'already fully settled',
        'awaiting verification',
        'Cancelled invoices cannot be reconciled',
        'Draft invoices cannot be reconciled',
        'already reconciled against a different invoice',
        'exceeds outstanding balance',
      ]
      if (nonRetryable.some((s) => msg.includes(s))) {
        const reason = msg.includes('already fully settled')
          ? 'already_settled'
          : msg.includes('awaiting verification')
            ? 'pending_upi_claim'
            : 'reconcile_conflict'
        await recordConflict(adminClient, invoice, invoiceId, session, reason)
        return json({ received: true, message: 'Invoice not reconcilable; payment refunded' }, 200)
      }
      console.error('[stripe-webhook] Reconciliation RPC failed:', rpcError.message)
      // Do not echo raw Postgres SECURITY DEFINER messages to the caller.
      return json({ error: 'Reconciliation failed; event retained for retry' }, 500)
    }

    return json({ success: true, data: reconcileResult }, 200)
  } catch (error: any) {
    console.error('[stripe-webhook] Unhandled exception:', error)
    return json({ error: 'Internal Server Error' }, 500)
  }
})
