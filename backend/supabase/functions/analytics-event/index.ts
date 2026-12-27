import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.108.2'
import { consumeRateLimit } from '../_shared/rate-limit.ts'
import { getCorsHeaders, isOriginAllowed } from '../_shared/cors.ts'
import { readJsonBodyCapped, jsonResponse } from '../_shared/http.ts'

const json = jsonResponse

const EVENTS = new Set(['landing_view', 'signup_started', 'signup_completed', 'invoice_created', 'invoice_sent', 'payment_received', 'portal_link_shared', 'invoice_emailed'])
const PORTAL_PATH = /\/portal\/[^/?#]+/g

serve(async (req) => {
  const cors = { ...getCorsHeaders(req), 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405, cors)
  const url = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (!url || !serviceKey || !anonKey) return json({ error: 'Server misconfigured' }, 500, cors)

  try {
    // Stream-capped read: a chunked body carries no content-length, and the
    // old req.text() buffered unbounded uploads before the 8 KB check.
    const parsed = await readJsonBodyCapped<Record<string, unknown>>(req, 8192)
    if (!parsed.ok) {
      if (parsed.reason === 'too-large') return json({ error: 'Payload too large' }, 413, cors)
      return json({ error: 'Invalid analytics request' }, 400, cors)
    }
    const body = parsed.value
    const event = typeof body.event === 'string' ? body.event : ''
    if (!EVENTS.has(event)) return json({ error: 'Unsupported event' }, 400, cors)

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || ''
    let userId: string | null = null
    if (token && token !== anonKey) {
      const { data } = await admin.auth.getUser(token)
      userId = data.user?.id ?? null
    }
    const origin = req.headers.get('origin')
    // Browsers always send Origin on cross-origin POSTs; a missing header means
    // a non-browser caller, which is allowed (server-side beacons/tests).
    if (origin && !isOriginAllowed(origin)) return json({ error: 'Origin not allowed' }, 403, cors)

    const ip = req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || 'unknown'
    const anonId = typeof body.anon_id === 'string' && /^[A-Za-z0-9-]{8,128}$/.test(body.anon_id) ? body.anon_id : ''
    const identity = userId ? `user:${userId}` : anonId ? `anon:${anonId}` : `ip:${ip}`

    // A per-identity limit alone is defeated by rotating anon_id: cap the IP too (in parallel).
    const [limit, ipLimit] = identity !== `ip:${ip}`
      ? await Promise.all([
          consumeRateLimit(admin, {
            functionName: 'analytics-event', principal: identity,
            maxRequests: 120, windowSeconds: 60,
          }),
          consumeRateLimit(admin, {
            functionName: 'analytics-event', principal: `ip:${ip}`,
            maxRequests: 600, windowSeconds: 60,
          }),
        ])
      : [
          await consumeRateLimit(admin, {
            functionName: 'analytics-event', principal: identity,
            maxRequests: 120, windowSeconds: 60,
          }),
          null,
        ]

    if ('error' in limit) return json({ error: 'Analytics temporarily unavailable' }, 503, cors)
    if (!limit.allowed) return json({ error: 'Rate limit exceeded' }, 429, { ...cors, 'Retry-After': String(limit.retryAfterSeconds) })

    if (ipLimit) {
      if ('error' in ipLimit) return json({ error: 'Analytics temporarily unavailable' }, 503, cors)
      if (!ipLimit.allowed) return json({ error: 'Rate limit exceeded' }, 429, { ...cors, 'Retry-After': String(ipLimit.retryAfterSeconds) })
    }

    const text = (key: string, max: number): string | null => {
      const value = body[key]
      return typeof value === 'string' ? value.slice(0, max).replace(PORTAL_PATH, '/portal/:token') : null
    }
    const { error } = await admin.from('analytics_events').insert({
      event, path: text('path', 512), referrer: text('referrer', 1024),
      utm_source: text('utm_source', 256), utm_medium: text('utm_medium', 256),
      utm_campaign: text('utm_campaign', 256), anon_id: text('anon_id', 128), user_id: userId,
    })
    if (error) return json({ error: 'Could not record event' }, 500, cors)
    return new Response(null, { status: 204, headers: cors })
  } catch {
    return json({ error: 'Invalid analytics request' }, 400, cors)
  }
})
