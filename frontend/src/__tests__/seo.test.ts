import { describe, it, expect, afterEach } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { SEOMeta } from '@/shared/ui/SEOMeta';
import { renderSitemapXml } from '../sitemap';

const root = join(__dirname, '../../');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('index.html SEO', () => {
  const html = read('index.html');
  it('lang en-IN, title<=60, desc<=160', () => {
    expect(html).toContain('lang="en-IN"');
    const title = html.match(/<title>(.*?)<\/title>/)?.[1] ?? '';
    expect(title.length).toBeLessThanOrEqual(60);
    const desc = html.match(/name="description" content="(.*?)"/)?.[1] ?? '';
    expect(desc.length).toBeLessThanOrEqual(160);
  });
  it('og site_name/locale/image:alt (no dead twitter:site handle)', () => {
    expect(html).toContain('og:site_name" content="Ujrat"');
    expect(html).toContain('og:locale" content="en_IN"');
    expect(html).toContain('og:image:alt"');
    // @ujrat was a dead handle; verify the claim was removed rather than re-added.
    expect(html).not.toContain('twitter:site');
  });
  it('og:title/description divergence >10 chars warns (not fails)', () => {
    const title = html.match(/<title>(.*?)<\/title>/)?.[1] ?? '';
    const desc = html.match(/name="description" content="(.*?)"/)?.[1] ?? '';
    const ogTitle = html.match(/property="og:title" content="(.*?)"/)?.[1] ?? '';
    const ogDesc = html.match(/property="og:description" content="(.*?)"/)?.[1] ?? '';
    // Guard: validator must fail on title>60/desc>160 (see above); og divergence is warn-only.
    const divergences: string[] = [];
    if (ogTitle && Math.abs(ogTitle.length - title.length) > 10) divergences.push(`og:title len ${ogTitle.length} vs title len ${title.length}`);
    if (ogDesc && Math.abs(ogDesc.length - desc.length) > 10) divergences.push(`og:description len ${ogDesc.length} vs meta desc len ${desc.length}`);
    // Test stays green either way; if diverged, the warning path must exist (validator covers it).
    // Assert warning logic at least runs without throwing and og tags are present.
    expect(ogTitle.length).toBeGreaterThan(0);
    expect(ogDesc.length).toBeGreaterThan(0);
    if (divergences.length) console.warn(`SEO og divergence warning: ${divergences.join('; ')}`);
  });
});

describe('sitemap/robots/manifest', () => {
  it('one public route list drives the sitemap and the router', () => {
    expect(existsSync(join(root, 'public/sitemap.xml'))).toBe(false);
    const routes = JSON.parse(read('src/app/config/publicRoutes.json')) as Array<{ path: string; noindex?: boolean }>;
    const xml = renderSitemapXml();
    const locs = xml.match(/<loc>(.*?)<\/loc>/g) ?? [];
    expect(locs).toHaveLength(routes.filter((route) => !route.noindex).length);
    // A route that is prerendered but not routed ships a shell pointing at a 404.
    const app = read('src/app/router/App.tsx');
    for (const { path } of routes) {
      if (path === '/404') continue; // rendered by the path="*" catch-all
      expect(app, `${path} is prerendered but not routed`).toContain(`path="${path}"`);
    }
    expect(xml).not.toContain('2026-08-20');
    for (const p of ['/faq', '/privacy', '/terms', '/security', '/contact', '/status']) {
      expect(xml).toContain(`https://ujrat.ninety5.in${p}/</loc>`);
    }
    expect(xml).not.toContain('/dashboard');
    expect(xml).not.toContain('/portal');
    expect(xml).not.toContain('/login');
    expect(xml).not.toContain('/signup');
    expect(xml).not.toContain('changefreq');
    expect(xml).not.toContain('<priority>');
  });
  it('robots allows public routes and blocks private ones', () => {
    const txt = read('public/robots.txt');
    expect(txt).toContain('Sitemap: https://ujrat.ninety5.in/sitemap.xml');
    expect(txt).toContain('User-agent: *');
    expect(txt).toContain('Allow: /');
    for (const p of ['/llms.txt', '/llm.txt', '/llms-full.txt', '/sitemap.xml', '/.well-known/security.txt']) {
      expect(txt).toContain(`Allow: ${p}`);
    }
    for (const p of ['/dashboard', '/clients', '/projects', '/invoices', '/payments', '/settings', '/feedback', '/portal', '/api/', '/404']) {
      expect(txt).toContain(`Disallow: ${p}`);
    }
    // No bot-specific block, so every crawler (including AI bots) inherits the rules above.
    expect(txt).not.toContain('User-agent: GPTBot');
  });
  it('IndexNow key file and _headers noindex guards are present', () => {
    const key = 'c8f4a9e2b1d740a69e3f5c8d2a1b4e7f';
    expect(read(`public/${key}.txt`).trim()).toBe(key);
    const headers = read('public/_headers');
    expect(headers).toContain(`/${key}.txt`);
    expect(headers).toContain('/portal/*');
    expect(headers).toContain('/feedback/*');
    expect(headers).toContain('X-Robots-Tag: noindex, nofollow');
  });
  it('llms.txt, llm.txt, llms-full.txt, and .well-known/security.txt are present and accurate', () => {
    const llms = read('public/llms.txt');
    const llm = read('public/llm.txt');
    const llmsFull = read('public/llms-full.txt');
    const sec = read('public/.well-known/security.txt');
    for (const doc of [llms, llm, llmsFull]) {
      expect(doc).toContain('https://ujrat.ninety5.in/use-cases');
      expect(doc).toContain('194J');
      expect(doc).toContain('998314');
      expect(doc).not.toContain('signer email');
    }
    expect(llms).toContain('https://ujrat.ninety5.in/llms-full.txt');
    expect(llm).toContain('https://ujrat.ninety5.in/llms.txt');
    expect(sec).toContain('Contact: mailto:contact@ninety5.in');
    expect(sec).toContain('Canonical: https://ujrat.ninety5.in/.well-known/security.txt');
  });
  it('manifest name Ujrat, maskable, categories', () => {
    const m = JSON.parse(read('public/site.webmanifest'));
    expect(m.name).toBe('Ujrat');
    expect(m.categories).toEqual(['business', 'finance']);
    expect(m.theme_color).toBe('#2563eb');
    expect(m.icons.some((i: { purpose?: string }) => i.purpose === 'any maskable')).toBe(true);
  });
});

describe('SEOMeta', () => {
  let container: HTMLDivElement;
  afterEach(() => {
    container?.remove();
    document.title = '';
  });
  it('writes og:site_name/locale/image:alt + title/canonical', () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    const r = createRoot(container);
    act(() => { r.render(React.createElement(SEOMeta, { title: 'Sign In', description: 'd', canonicalPath: '/login' })); });
    expect(document.title).toContain('Sign In');
    const get = (attr: string, v: string) => document.querySelector(`meta[${attr}="${v}"]`)?.getAttribute('content');
    expect(get('property', 'og:site_name')).toBe('Ujrat');
    expect(get('property', 'og:locale')).toBe('en_IN');
    expect(get('property', 'og:image:alt')).toBeTruthy();
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://ujrat.ninety5.in/login/');
    act(() => r.unmount());
  });
});

describe('AuthPage SEO wiring', () => {
  it('renders SEOMeta per mode (static check)', () => {
    const src = read('src/features/auth/pages/AuthPage.tsx');
    expect(src).toContain("import { SEOMeta }");
    expect(src).toContain('AUTH_SEO[mode]');
    for (const p of ['/login', '/signup', '/forgot', '/reset']) expect(src).toContain(p);
  });
});

describe('MobileLayout a11y (verified, no change)', () => {
  it('drawer role=dialog aria-modal + Escape handler present', () => {
    const src = read('src/app/layouts/MobileLayout.tsx');
    expect(src).toContain('role="dialog"');
    expect(src).toContain('aria-modal="true"');
    expect(src).toContain("e.key === 'Escape'");
  });
});
