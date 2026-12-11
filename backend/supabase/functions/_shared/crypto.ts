// Shared crypto helpers for edge functions (Web Crypto exists in Deno and Node 20+).

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function hmacSha256Hex(message: string, secret: string): Promise<string> {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  )
  const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(message))
  return bytesToHex(new Uint8Array(digest))
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return bytesToHex(new Uint8Array(digest))
}

// Constant-time compare over the longer length (crypto.subtle has no
// timingSafeEqual in Deno); length equality is still required at the end.
export function timingSafeEqualHex(expected: string, candidate: string): boolean {
  let diff = 0
  const len = Math.max(expected.length, candidate.length)
  for (let i = 0; i < len; i++) {
    diff |= expected.charCodeAt(i) ^ candidate.charCodeAt(i)
  }
  return diff === 0 && expected.length === candidate.length
}

export async function verifyHmacSha256Hex(rawBody: string, secret: string, signature: string): Promise<boolean> {
  const expected = await hmacSha256Hex(rawBody, secret)
  return timingSafeEqualHex(expected, signature.toLowerCase())
}
