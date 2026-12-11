import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

// Guards the documented parity between the two production hosting stacks:
// Cloudflare Pages (frontend/public/_headers) and the Docker nginx
// (backend/docker/nginx.conf + security-headers.conf). The deploy audit
// found the cache/noindex maps had drifted apart with nothing testing them.

const ROOT = process.cwd();
const read = (rel: string) =>
  readFileSync(existsSync(path.join(ROOT, rel)) ? path.join(ROOT, rel) : path.resolve(ROOT, '..', rel), 'utf8');

const CF_HEADERS = read('frontend/public/_headers');
const NGINX = read('backend/docker/nginx.conf');
const SEC_HEADERS = read('backend/docker/security-headers.conf');

function cspOf(text: string): string {
  // _headers uses `Content-Security-Policy: <value>`; nginx uses
  // `add_header Content-Security-Policy "<value>" always;`.
  const m = text.match(/Content-Security-Policy:\s*(.+)/) || text.match(/Content-Security-Policy\s+"([^"]+)"/);
  return m ? m[1]!.trim() : '';
}

describe('Cloudflare _headers vs Docker nginx parity', () => {
  it('CSP is byte-identical in both stacks', () => {
    expect(cspOf(CF_HEADERS)).toBeTruthy();
    expect(cspOf(SEC_HEADERS)).toBe(cspOf(CF_HEADERS));
  });

  it('both stacks noindex the app/private route families', () => {
    for (const p of ['/portal/*', '/dashboard/*', '/feedback/*']) {
      expect(CF_HEADERS).toContain(p);
    }
    expect(NGINX).toContain('feedback');
    expect(NGINX).toContain('X-Robots-Tag "noindex, nofollow"');
  });

  it('both stacks pin /sw.js revalidation', () => {
    expect(CF_HEADERS).toContain('/sw.js');
    expect(NGINX).toContain('location = /sw.js');
  });

  it('both stacks cache brand assets for a week', () => {
    expect(CF_HEADERS).toContain('max-age=604800');
    expect(NGINX).toContain('max-age=604800');
    expect(NGINX).toContain('landing-meadow');
  });

  it('both stacks cache discovery endpoints for an hour', () => {
    expect(CF_HEADERS).toContain('/sitemap.xml');
    expect(NGINX).toContain('sitemap\\.xml');
    expect(NGINX).toContain('max-age=3600');
  });
});
