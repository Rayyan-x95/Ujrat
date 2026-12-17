import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.108.2"
import { consumeRateLimit } from "../_shared/rate-limit.ts"
import { getCorsHeaders } from "../_shared/cors.ts"
import { readJsonBodyCapped, JSON_BODY_CAP_BYTES } from "../_shared/http.ts"

// Upload budgets are smaller than signed-download budgets: one client submits
// a payment once, and a retry after a failed submit is the normal case.
const PROOF_TOKEN_RATE_LIMIT_MAX_REQUESTS = 10
const PROOF_IP_RATE_LIMIT_MAX_REQUESTS = 40
const PROOF_RATE_LIMIT_WINDOW_SECONDS = 15 * 60

// Mirrors the `invoices` bucket MIME allowlist (20261210190829).
const EXTENSION_BY_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'application/pdf': 'pdf',
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type UploadProofRequest = {
  token: string
  invoiceId: string
  contentType: string
}

type PortalInvoice = { id?: string; status?: string }

function jsonResponse(body: Record<string, string>, status: number, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })
}

function isUploadProofRequest(value: unknown): value is UploadProofRequest {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const request = value as Record<string, unknown>
  return typeof request.token === 'string'
    && typeof request.invoiceId === 'string'
    && typeof request.contentType === 'string'
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  const json = (body: Record<string, string>, status: number, extra: HeadersInit = {}) =>
    jsonResponse(body, status, { ...corsHeaders, ...extra });
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return json({ error: 'Server environment not fully configured' }, 500)
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    const bodyRead = await readJsonBodyCapped<unknown>(req, JSON_BODY_CAP_BYTES)
    if (!bodyRead.ok) {
      return bodyRead.reason === 'too-large'
        ? json({ error: 'Payload too large' }, 413)
        : json({ error: 'Request body must be valid JSON' }, 400)
    }

    if (!isUploadProofRequest(bodyRead.value)) {
      return json({ error: 'Missing token, invoiceId, or contentType in request' }, 400)
    }
    const bodyData = bodyRead.value

    const { token, invoiceId, contentType } = bodyData
    if (token.length > 256 || !UUID_PATTERN.test(invoiceId)) {
      return json({ error: 'Missing token, invoiceId, or contentType in request' }, 400)
    }
    const extension = EXTENSION_BY_TYPE[contentType]
    if (!extension) {
      return json({ error: 'Payment proof must be a JPEG, PNG, or PDF' }, 400)
    }

    // Rate limit before token verification so the endpoint is not a token
    // oracle. The proxy appends the real client IP last, so the last
    // x-forwarded-for entry cannot be spoofed by the client.
    const clientIp = req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || 'unknown'
    const [ipLimit, tokenLimit] = await Promise.all([
      consumeRateLimit(supabase, {
        functionName: 'portal-upload-proof:ip',
        maxRequests: PROOF_IP_RATE_LIMIT_MAX_REQUESTS,
        principal: clientIp,
        windowSeconds: PROOF_RATE_LIMIT_WINDOW_SECONDS,
      }),
      consumeRateLimit(supabase, {
        functionName: 'portal-upload-proof:token',
        maxRequests: PROOF_TOKEN_RATE_LIMIT_MAX_REQUESTS,
        principal: token,
        windowSeconds: PROOF_RATE_LIMIT_WINDOW_SECONDS,
      }),
    ])
    if ('error' in ipLimit || 'error' in tokenLimit) {
      console.error('Proof upload rate limit unavailable:', 'error' in ipLimit ? ipLimit.error : (tokenLimit as { error: string }).error)
      return json({ error: 'Rate limit temporarily unavailable' }, 503)
    }
    if (!ipLimit.allowed || !tokenLimit.allowed) {
      const retryAfter = !ipLimit.allowed ? ipLimit.retryAfterSeconds : tokenLimit.retryAfterSeconds
      return json(
        { error: 'Too many proof upload attempts. Please try again later.' },
        429,
        { 'Retry-After': String(retryAfter) },
      )
    }

    // Verify the portal token and that the invoice is live and still payable.
    // submit_portal_payment re-checks all of this under a row lock; this is the
    // gate that decides whether an upload slot is minted at all.
    const { data: bundleData, error: bundleErr } = await supabase.rpc('get_portal_bundle', { token_val: token })
    const bundle = (bundleData ?? null) as {
      project?: { id?: string; workspace_id?: string } | null
      invoices?: PortalInvoice[] | null
    } | null
    const project = bundle?.project ?? null
    if (bundleErr || !project?.id || !project.workspace_id) {
      return json({ error: 'Invalid token or project not found' }, 401)
    }

    const invoice = (Array.isArray(bundle?.invoices) ? bundle.invoices : [])
      .find((candidate) => candidate.id === invoiceId)
    if (!invoice) {
      return json({ error: 'Invoice does not belong to this project portal' }, 403)
    }
    if (invoice.status === 'draft') {
      return json({ error: 'Invoice has not been issued yet' }, 409)
    }
    if (invoice.status === 'paid') {
      return json({ error: 'Invoice is already paid' }, 409)
    }
    if (invoice.status === 'cancelled') {
      return json({ error: 'Invoice is cancelled' }, 409)
    }

    // StorageService and this path share the `<workspace>/<project>/` folder,
    // which is also what the freelancer's RLS-scoped signed URL read expects.
    const path = `${project.workspace_id}/${project.id}/payment-proof-${crypto.randomUUID()}.${extension}`
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('invoices')
      .createSignedUploadUrl(path)

    if (uploadError || !uploadData?.token) {
      console.error('Failed to create signed upload URL:', uploadError)
      return json({ error: 'Failed to start proof upload' }, 500)
    }

    return json({ path: uploadData.path ?? path, token: uploadData.token }, 200, { 'Cache-Control': 'private, max-age=0' })
  } catch (error: unknown) {
    console.error('Unexpected proof upload failure:', error)
    return json({ error: 'Internal server error' }, 500)
  }
})
