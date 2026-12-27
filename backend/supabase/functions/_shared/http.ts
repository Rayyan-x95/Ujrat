// Request-body size guards for edge functions. Every function reads bodies
// through these helpers so an unauthenticated multi-hundred-MB POST cannot
// burn isolate memory before signature/schema checks reject it. Chunked
// bodies carry no content-length, so the read is streamed with a byte
// counter and cancelled at the cap instead of buffering first.

export const WEBHOOK_BODY_CAP_BYTES = 262_144
export const JSON_BODY_CAP_BYTES = 16_384

export type CappedRead<T> = { ok: true; value: T } | { ok: false; reason: 'too-large' | 'invalid-json' }

export async function readRawBodyCapped(req: Request, capBytes: number): Promise<CappedRead<string>> {
  const declared = Number(req.headers.get('content-length') || 0)
  if (declared > capBytes) return { ok: false, reason: 'too-large' }
  if (!req.body) {
    const text = await req.text()
    return text.length > capBytes ? { ok: false, reason: 'too-large' } : { ok: true, value: text }
  }
  const reader = req.body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let seen = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      seen += value.byteLength
      if (seen > capBytes) {
        await reader.cancel()
        return { ok: false, reason: 'too-large' }
      }
      text += decoder.decode(value, { stream: true })
    }
  } catch {
    return { ok: false, reason: 'too-large' }
  }
  return { ok: true, value: text + decoder.decode() }
}

export async function readJsonBodyCapped<T>(req: Request, capBytes: number): Promise<CappedRead<T>> {
  const raw = await readRawBodyCapped(req, capBytes)
  if (!raw.ok) return raw
  try {
    return { ok: true, value: JSON.parse(raw.value) as T }
  } catch {
    return { ok: false, reason: 'invalid-json' }
  }
}

// Single JSON-response shape shared by the edge functions that had
// copy-pasted their own (drift risk: change one, miss the others).
export function jsonResponse(body: unknown, status: number, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  })
}
