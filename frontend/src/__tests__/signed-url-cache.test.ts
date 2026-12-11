import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const EDGE_FILE = existsSync(path.join(ROOT, 'backend/supabase/functions/create-signed-url/index.ts'))
  ? path.join(ROOT, 'backend/supabase/functions/create-signed-url/index.ts')
  : path.resolve(ROOT, '../backend/supabase/functions/create-signed-url/index.ts');
const EDGE_SRC = readFileSync(EDGE_FILE, 'utf8');

describe('create-signed-url paid-check (no cache)', () => {
  it('checks get_portal_bundle invoices live on every deliverables request (no 60s cache)', () => {
    // A cached "paid" verdict outlived revocations — the escrow gate must
    // re-ask the bundle RPC on every request now.
    expect(EDGE_SRC).not.toContain('paidCheckCache');
    expect(EDGE_SRC).not.toContain('PAID_CHECK_CACHE_TTL_MS');
    expect(EDGE_SRC).toContain("rpc('get_portal_bundle'");
    const escrowBlock = EDGE_SRC.slice(EDGE_SRC.indexOf('Escrow'));
    expect(escrowBlock).toContain('bundle?.invoices');
  });

  it('keeps per-token 60 / 15min and per-IP 240 / 15min rate limits and 5min signed-URL TTL', () => {
    expect(EDGE_SRC).toContain('SIGNED_URL_TOKEN_RATE_LIMIT_MAX_REQUESTS = 60');
    expect(EDGE_SRC).toContain('SIGNED_URL_IP_RATE_LIMIT_MAX_REQUESTS = 240');
    expect(EDGE_SRC).toContain('SIGNED_URL_RATE_LIMIT_WINDOW_SECONDS = 15 * 60');
    expect(EDGE_SRC).toContain('SIGNED_URL_TTL_SECONDS = 60 * 5');
  });

  it('sends private Cache-Control on the signed URL response (no public caching of per-token URLs)', () => {
    expect(EDGE_SRC).toContain("'Cache-Control': 'private, max-age=0'");
    expect(EDGE_SRC).not.toContain('public, max-age=3600, immutable');
  });
});
