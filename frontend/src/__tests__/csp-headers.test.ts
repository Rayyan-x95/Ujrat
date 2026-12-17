import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const HEADERS = existsSync(path.join(ROOT, 'public/_headers'))
  ? path.join(ROOT, 'public/_headers')
  : path.join(ROOT, '../frontend/public/_headers');
const DOCKER_CONF = existsSync(path.join(ROOT, '../backend/docker/security-headers.conf'))
  ? path.join(ROOT, '../backend/docker/security-headers.conf')
  : path.join(ROOT, 'backend/docker/security-headers.conf');

function cspOf(file: string): string {
  const line = readFileSync(file, 'utf8')
    .split('\n')
    .find((l) => l.includes('Content-Security-Policy')) ?? '';
  const colon = line.indexOf('Content-Security-Policy:');
  const csp = colon >= 0
    ? line.slice(colon + 'Content-Security-Policy:'.length)
    : (line.match(/"([^"]+)"/)?.[1] ?? '');
  expect(csp.trim(), `${file} must declare a CSP`).not.toBe('');
  return csp.trim();
}

function directive(csp: string, name: string): string[] {
  const part = csp.split(';').map((s) => s.trim()).find((s) => s.startsWith(`${name} `) || s === name);
  expect(part, `CSP must declare ${name}`).toBeTruthy();
  return (part ?? '').split(/\s+/).slice(1).sort();
}

describe('CSP headers', () => {
  const headersCsp = cspOf(HEADERS);
  const dockerCsp = cspOf(DOCKER_CONF);

  it('allows PostHog ingestion (default api_host) in prod headers', () => {
    expect(directive(headersCsp, 'connect-src')).toContain('https://*.i.posthog.com');
    expect(directive(dockerCsp, 'connect-src')).toContain('https://*.i.posthog.com');
  });

  it('keeps the Cloudflare Pages and Docker CSP directives identical', () => {
    for (const name of ['default-src', 'script-src', 'style-src', 'img-src', 'font-src', 'connect-src', 'frame-src', 'worker-src']) {
      expect(directive(dockerCsp, name), `${name} drift between _headers and docker conf`).toEqual(
        directive(headersCsp, name),
      );
    }
  });
});
