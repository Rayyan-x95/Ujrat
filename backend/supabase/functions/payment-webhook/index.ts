import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.108.2'
import { consumeRateLimit } from '../_shared/rate-limit.ts'
import { getCorsHeaders } from '../_shared/cors.ts'
import { verifyHmacSha256Hex } from '../_shared/crypto.ts'
import { readRawBodyCapped, WEBHOOK_BODY_CAP_BYTES } from '../_shared/http.ts'
import { normalizeWebhookAmountPaise } from '../_shared/payment-amount.ts'
import { NON_RETRYABLE_SETTLEMENT_ERRORS } from '../_shared/settlement.ts'

const ALLOWED_METHODS = 'POST, OPTIONS';
const EXTRA_HEADERS = 'x-webhook-signature';

// In-app alert for a money event that cannot be booked. Acknowledging with 200
// stops PSP retries, so the activity log is the only place the owner can see it.
async function recordPaymentAlert(
  client: { from: (table: string) => { insert: (row: Record<string, unknown>) => PromiseLike<{ error: { message: string } | null }> } },
  workspaceId: string,
  action: string,
  details: Record<string, unknown>,
): Promise<void> {
  const { error } = await client.from('activity_logs').insert({ workspace_id: workspaceId, action, details })
  if (error) console.error('[payment-webhook] Could not record alert:', error.message)
}

serve(async (req: Request) => {
  const corsHeaders = {
    ...getCorsHeaders(req, EXTRA_HEADERS),
    'Access-Control-Allow-Methods': ALLOWED_METHODS,
  };
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    const webhookSecret = Deno.env.get('PAYMENT_WEBHOOK_SECRET') || ''

    if (!supabaseUrl || !supabaseServiceKey) {
      return new Response(JSON.stringify({ error: 'Server misconfigured: missing service credentials' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    })

    // 1. Rate limiting on webhook endpoint (max 100 requests per minute per IP)
    // The edge proxy appends the real client IP last, so the last entry is the
    // one the client cannot spoof by sending its own x-forwarded-for header.
    const clientIp = req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || 'unknown'
    const rateLimit = await consumeRateLimit(adminClient, {
      functionName: 'payment-webhook',
      principal: clientIp,
      maxRequests: 100,
      windowSeconds: 60,
    })

    if (!rateLimit.allowed) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
        status: 429,
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Retry-After': String(rateLimit.retryAfterSeconds) }
      })
    }

    // Direct UPI flow: payments are confirmed manually in-app; this endpoint
    // only reconciles callbacks from a UPI app / PSP.
    if (!webhookSecret) {
      return new Response(JSON.stringify({ error: 'Webhook verification is not configured; rejecting request' }), {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const rawRead = await readRawBodyCapped(req, WEBHOOK_BODY_CAP_BYTES)
    if (!rawRead.ok) {
      return new Response(JSON.stringify({ error: 'Payload too large' }), {
        status: 413,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }
    const rawBody = rawRead.value
    const signature = req.headers.get('x-webhook-signature')
    // Verify HMAC-SHA256 hex of the raw body against the shared secret with a
    // constant-time compare — the secret itself must never be the signature.
    if (!signature || !(await verifyHmacSha256Hex(rawBody, webhookSecret, signature))) {
      return new Response(JSON.stringify({ error: 'Invalid webhook signature' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    let payload: any
    try {
      payload = JSON.parse(rawBody)
    } catch {
      return new Response(JSON.stringify({ error: 'Malformed JSON payload' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Direct UPI: payer app / PSP posts a signed confirmation here.
    // In-app manual "Confirm Payment" is the primary path; this is only the
    // machine-confirm path.
    let invoiceId: string | undefined
    let amountPaise: number | undefined
    let transactionId: string | undefined
    let gateway = 'upi'

    // The normalizer treats amount_in_rupees as primary, so the gate must
    // accept either amount field — requiring payload.amount here silently
    // dropped valid signed PSP payloads that report rupees.
    if (payload.invoice_id && (payload.amount != null || payload.amount_in_rupees != null) && payload.transaction_id) {
      invoiceId = payload.invoice_id
      // Normalize to paise integer (see _shared/payment-amount.ts): explicit
      // rupees ×100, bare integers are paise, bare decimals rejected.
      amountPaise = normalizeWebhookAmountPaise(payload)
      transactionId = payload.transaction_id
      // Bounded: a signed-but-buggy PSP payload must not park a 256 KB
      // method string in payments.payment_method and the audit trail.
      gateway = String(payload.gateway || 'upi').slice(0, 32)
    }

    if (!invoiceId || !amountPaise || amountPaise <= 0 || !transactionId) {
      // No workspace to attach an in-app alert to; keep a diagnostic trace so a
      // renamed PSP field is visible in logs instead of silently ignored.
      console.error('[payment-webhook] Unmatched payment event', {
        event: payload.event,
        gateway,
        hasInvoiceId: Boolean(invoiceId),
        hasAmount: Boolean(amountPaise),
        hasTransactionId: Boolean(transactionId),
      })
      return new Response(JSON.stringify({ 
        received: true, 
        message: 'Event ignored: Missing required invoice or transaction mapping',
        event: payload.event 
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // The RPC stores amounts in the invoice's currency units, so an INR
    // callback must never reconcile a foreign-currency invoice.
    const { data: invoiceRow } = await adminClient
      .from('invoices')
      .select('currency, workspace_id')
      .eq('id', invoiceId)
      .maybeSingle()
    if (invoiceRow && String(invoiceRow.currency || 'INR').toUpperCase() !== 'INR') {
      await recordPaymentAlert(adminClient, invoiceRow.workspace_id, 'Payment Webhook Rejected', {
        transactionId, amountPaise, reason: 'invoice currency is not INR',
      })
      return new Response(JSON.stringify({ received: true, message: 'Invoice currency is not INR' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // 4. Atomic database reconciliation via SECURITY DEFINER RPC.
    // reconcile_gateway_payment() stores RUPEES — convert paise → rupees here.
    const { data: reconcileResult, error: rpcError } = await adminClient.rpc('reconcile_gateway_payment', {
      p_invoice_id: invoiceId,
      p_amount: amountPaise / 100,
      p_transaction_id: transactionId,
      p_gateway: gateway,
      p_metadata: payload
    })

    if (rpcError) {
      // Business conflicts are not retryable: the invoice settled (or gained
      // a pending UPI claim) between the payload and the RPC. Retrying would
      // storm forever; log and acknowledge.
      const msg = rpcError.message || ''
      if (NON_RETRYABLE_SETTLEMENT_ERRORS.some((s) => msg.includes(s))) {
        console.error('[payment-webhook] Non-retryable settlement conflict:', msg)
        // A second real transfer must not vanish: leave an in-app alert the
        // owner sees on the dashboard (workspace_id comes from the invoice).
        if (invoiceRow?.workspace_id) {
          await recordPaymentAlert(adminClient, invoiceRow.workspace_id, 'Payment Not Reconciled', {
            transactionId, amountPaise, gateway, reason: msg,
          })
        }
        return new Response(JSON.stringify({ received: true, message: 'Invoice not payable' }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }
      console.error('[payment-webhook] Reconciliation RPC failed:', rpcError)
      // Do not echo raw Postgres SECURITY DEFINER messages to the caller.
      return new Response(JSON.stringify({ error: 'Reconciliation failed; event retained for retry' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    return new Response(JSON.stringify({
      success: true,
      data: reconcileResult
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error: any) {
    console.error('[payment-webhook] Unhandled exception:', error)
    return new Response(JSON.stringify({ error: 'Internal Server Error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
