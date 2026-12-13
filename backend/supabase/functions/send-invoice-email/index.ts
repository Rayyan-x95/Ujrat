import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.108.2'
import { consumeRateLimit } from '../_shared/rate-limit.ts'
import { getCorsHeaders } from '../_shared/cors.ts'
import { readJsonBodyCapped, JSON_BODY_CAP_BYTES } from '../_shared/http.ts'
import { sha256Hex, timingSafeEqualHex } from '../_shared/crypto.ts'

// Drafts and cancelled invoices are not a payment demand; never email them.
const SENDABLE_STATUSES = new Set(['sent', 'viewed', 'pending_verification', 'partially_paid', 'overdue', 'paid'])
const EMAIL_RATE_LIMIT_MAX_REQUESTS = 10
const EMAIL_RATE_LIMIT_WINDOW_SECONDS = 10 * 60

function json(body: unknown, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  })
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&': return '&amp;'
      case '<': return '&lt;'
      case '>': return '&gt;'
      case '"': return '&quot;'
      default: return '&#39;'
    }
  })
}

function stripTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value[end - 1] === '/') end -= 1;
  return value.slice(0, end);
}

function isValidEmail(value: string): boolean {
  if (!value || /\s/.test(value)) return false;
  const at = value.indexOf('@');
  if (at <= 0 || at !== value.lastIndexOf('@') || at === value.length - 1) return false;
  const domain = value.slice(at + 1);
  const dot = domain.lastIndexOf('.');
  return dot > 0 && dot < domain.length - 1;
}

serve(async (req: Request) => {
  const corsHeaders = {
    ...getCorsHeaders(req),
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  }
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405, corsHeaders)
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const resendApiKey = Deno.env.get('RESEND_API_KEY') ?? ''
    const fromAddress = Deno.env.get('RESEND_FROM') ?? ''
    const appUrl = stripTrailingSlashes(Deno.env.get('APP_URL') ?? '')

    if (!supabaseUrl || !serviceKey || !anonKey) {
      return json({ error: 'Server misconfigured: missing Supabase credentials' }, 500, corsHeaders)
    }
    // Inert until the owner configures Resend — nothing is sent by accident.
    if (!resendApiKey || !fromAddress || !appUrl) {
      return json({ error: 'Email sending is not configured' }, 503, corsHeaders)
    }

    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const accessToken = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim()
    if (!accessToken) {
      return json({ error: 'Unauthorized' }, 401, corsHeaders)
    }
    const { data: userData, error: userError } = await adminClient.auth.getUser(accessToken)
    if (userError || !userData?.user) {
      return json({ error: 'Unauthorized' }, 401, corsHeaders)
    }

    // Per-user cap: emailing a client is a one-off human action, so a burst
    // means a stuck client or an abusive session, not normal use.
    const rateLimit = await consumeRateLimit(adminClient, {
      functionName: 'send-invoice-email',
      principal: userData.user.id,
      maxRequests: EMAIL_RATE_LIMIT_MAX_REQUESTS,
      windowSeconds: EMAIL_RATE_LIMIT_WINDOW_SECONDS,
    })
    if ('error' in rateLimit) {
      console.error('[send-invoice-email] Rate limit unavailable:', rateLimit.error)
      return json({ error: 'Rate limit temporarily unavailable' }, 503, corsHeaders)
    }
    if (!rateLimit.allowed) {
      return json({ error: 'Too many emails. Please try again later.' }, 429, {
        ...corsHeaders,
        'Retry-After': String(rateLimit.retryAfterSeconds),
      })
    }

    const bodyRead = await readJsonBodyCapped<unknown>(req, JSON_BODY_CAP_BYTES)
    if (!bodyRead.ok) {
      return bodyRead.reason === 'too-large'
        ? json({ error: 'Payload too large' }, 413, corsHeaders)
        : json({ error: 'Request body must be valid JSON' }, 400, corsHeaders)
    }
    const bodyData = bodyRead.value
    const invoiceId = typeof (bodyData as { invoiceId?: unknown })?.invoiceId === 'string'
      ? ((bodyData as { invoiceId: string }).invoiceId).trim()
      : ''
    // The app mints a portal link before emailing; reuse it when valid so a
    // send does not retire the link the client is about to receive.
    const providedToken = typeof (bodyData as { portalToken?: unknown })?.portalToken === 'string'
      ? ((bodyData as { portalToken: string }).portalToken).trim()
      : ''
    if (!invoiceId || invoiceId.length > 128) {
      return json({ error: 'invoiceId is required' }, 400, corsHeaders)
    }
    if (providedToken.length > 128) {
      return json({ error: 'portalToken is invalid' }, 400, corsHeaders)
    }

    // Everything below runs as the caller: RLS is the authorization check, so
    // one workspace can never email another workspace's client.
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: invoice, error: invoiceError } = await userClient
      .from('invoices')
      .select('id, workspace_id, invoice_number, status, total, currency, due_date, project_id, projects(client_id, clients(name, email), portal_token_hash, portal_token_expires_at)')
      .eq('id', invoiceId)
      .maybeSingle()
    if (invoiceError) {
      console.error('[send-invoice-email] Invoice lookup failed:', invoiceError.message)
      return json({ error: 'Unable to load invoice' }, 500, corsHeaders)
    }
    // 404 for another workspace's invoice and for a missing one alike.
    if (!invoice) {
      return json({ error: 'Invoice not found' }, 404, corsHeaders)
    }
    if (!SENDABLE_STATUSES.has(String(invoice.status))) {
      return json({ error: 'Only issued invoices can be emailed' }, 400, corsHeaders)
    }

    const project = Array.isArray(invoice.projects) ? invoice.projects[0] : invoice.projects
    // supabase-js types a to-one embed as an array; accept both shapes.
    const clientRows = project?.clients
    const client = (Array.isArray(clientRows) ? clientRows[0] : clientRows) as
      { name?: string | null; email?: string | null } | undefined
    const clientEmail = typeof client?.email === 'string' ? client.email.trim() : ''
    if (!invoice.project_id || !project || !clientEmail) {
      return json({ error: 'This invoice has no project with a client email' }, 400, corsHeaders)
    }
    if (!isValidEmail(clientEmail)) {
      return json({ error: 'The client email address is not valid' }, 400, corsHeaders)
    }

    // Reuse the caller's link when it is the live token; otherwise mint one
    // server-side and load workspace sender details concurrently.
    const settingsPromise = userClient
      .from('workspace_settings')
      .select('company_name, email')
      .eq('workspace_id', invoice.workspace_id)
      .maybeSingle()

    let rawToken = ''
    const projectRecord = project as {
      portal_token_hash?: string | null
      portal_token_expires_at?: string | null
    }
    if (providedToken) {
      const providedHash = await sha256Hex(providedToken)
      const providedExpiresAt = projectRecord.portal_token_expires_at
      const isLive = typeof projectRecord.portal_token_hash === 'string'
        && timingSafeEqualHex(projectRecord.portal_token_hash, providedHash)
        && typeof providedExpiresAt === 'string'
        && new Date(providedExpiresAt).getTime() > Date.now()
      if (isLive) rawToken = providedToken
    }

    let settings: { company_name?: string | null; email?: string | null } | null = null
    if (rawToken) {
      settings = (await settingsPromise).data
    } else {
      const mintedToken = crypto.randomUUID().replace(/-/g, '')
      const [rotateRes, settingsRes] = await Promise.all([
        userClient.rpc('rotate_portal_token', {
          p_workspace_id: invoice.workspace_id,
          p_project_id: invoice.project_id,
          p_token: mintedToken,
          p_revoke_previous: false,
        }),
        settingsPromise,
      ])
      if (rotateRes.error) {
        console.error('[send-invoice-email] Portal token rotation failed:', rotateRes.error.message)
        return json({ error: 'Unable to create a portal link' }, 500, corsHeaders)
      }
      rawToken = mintedToken
      settings = settingsRes.data
    }

    const companyName = (settings?.company_name || 'Your freelancer').toString()
    const replyTo = typeof settings?.email === 'string' ? settings.email.trim() : ''
    const currency = typeof invoice.currency === 'string' && invoice.currency ? invoice.currency : 'INR'
    const amount = new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(Number(invoice.total) || 0)
    const portalUrl = `${appUrl}/portal/${rawToken}`
    const clientName = typeof client?.name === 'string' && client.name.trim() ? client.name.trim() : 'there'
    const invoiceNumber = String(invoice.invoice_number)
    const dueLine = invoice.due_date ? `, due ${String(invoice.due_date)}` : ''

    const subject = `Invoice ${invoiceNumber} from ${companyName}`
    const text = [
      `Hi ${clientName},`,
      '',
      `${companyName} has sent you invoice ${invoiceNumber} for ${amount}${dueLine}.`,
      '',
      `View the invoice and pay: ${portalUrl}`,
      '',
      'You can download the PDF and pay from that link. No account needed.',
    ].join('\n')
    const html = [
      '<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;line-height:1.6;color:#111">',
      `<p>Hi ${escapeHtml(clientName)},</p>`,
      `<p>${escapeHtml(companyName)} has sent you invoice <strong>${escapeHtml(invoiceNumber)}</strong> for <strong>${escapeHtml(amount)}</strong>${escapeHtml(dueLine)}.</p>`,
      `<p><a href="${escapeHtml(portalUrl)}" style="display:inline-block;padding:10px 18px;background:#111;color:#fff;border-radius:6px;text-decoration:none">View invoice</a></p>`,
      '<p style="color:#555;font-size:13px">You can download the PDF and pay from that link. No account needed.</p>',
      '</div>',
    ].join('')

    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [clientEmail],
        subject,
        html,
        text,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    })

    if (!resendResponse.ok) {
      // Provider errors can echo the recipient; log it, return a generic message.
      console.error('[send-invoice-email] Resend rejected the send:', resendResponse.status, await resendResponse.text())
      return json({ error: 'Could not send email' }, 502, corsHeaders)
    }

    return json({ sent: true }, 200, corsHeaders)
  } catch (error: unknown) {
    console.error('[send-invoice-email] Unexpected failure:', error)
    return json({ error: 'Internal server error' }, 500, corsHeaders)
  }
})
