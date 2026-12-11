// Request-body size guards for edge functions. Every function except
// analytics-event previously read unbounded bodies (req.text()/req.json())
// before any validation, letting unauthenticated multi-hundred-MB POSTs
// burn isolate memory before signature/schema checks could reject them.

export const WEBHOOK_BODY_CAP_BYTES = 262_144
export const JSON_BODY_CAP_BYTES = 16_384

export type CappedRead<T> = { ok: true; value: T } | { ok: false; reason: 'too-large' | 'invalid-json' }

export async function readRawBodyCapped(req: Request, capBytes: number): Promise<CappedRead<string>> {
  const declared = Number(req.headers.get('content-length') || 0)
  if (declared > capBytes) return { ok: false, reason: 'too-large' }
  const text = await req.text()
  if (text.length > capBytes) return { ok: false, reason: 'too-large' }
  return { ok: true, value: text }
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
