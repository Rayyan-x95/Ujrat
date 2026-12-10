// Visual audit harness (UI redesign Phase 0).
// Serves frontend/dist locally, screenshots every route at desktop + mobile
// widths, and records overflow/console/page errors per route.
// Usage: npm run build && node scripts/visual-audit.mjs
// Output: %TEMP%/opencode/ui-audit/*.png + summary.json
// Optional auth: UI_AUDIT_EMAIL / UI_AUDIT_PASSWORD (defaults to the E2E test account).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../frontend/dist');
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ujrat-ui-audit-'));
const realRoot = fs.realpathSync(root);

const mime = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
  '.json': 'application/json', '.txt': 'text/plain', '.xml': 'application/xml',
};
const APP_ROUTE = /^\/(?:dashboard|clients|projects|invoices|payments|settings|feedback|login|signup|forgot|reset|portal|waitlist)(?:\/|$)/;

const isInsideRoot = (candidate) => {
  const relative = path.relative(realRoot, candidate);
  return relative === '' || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`));
};

const server = http.createServer((req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url || '/', 'file:///').pathname);
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }

  const requestedFile = path.resolve(realRoot, `.${urlPath}`);
  if (!isInsideRoot(requestedFile)) {
    res.writeHead(404).end('Not found');
    return;
  }

  let file = requestedFile;
  if (fs.existsSync(file)) {
    file = fs.realpathSync(file);
    if (!isInsideRoot(file)) {
      res.writeHead(404).end('Not found');
      return;
    }
  }
  let status = 200;
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) {
    if (APP_ROUTE.test(urlPath)) file = path.join(realRoot, 'app.html');
    else { file = path.join(realRoot, '404.html'); status = 404; }
  }
  if (!fs.existsSync(file)) {
    res.writeHead(404).end('Not found');
    return;
  }
  try {
    file = fs.realpathSync(file);
  } catch {
    res.writeHead(404).end('Not found');
    return;
  }
  if (!isInsideRoot(file)) {
    res.writeHead(404).end('Not found');
    return;
  }
  res.writeHead(status, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const PUBLIC_ROUTES = ['/', '/features', '/pricing', '/gst', '/upi', '/contracts', '/docs', '/faq', '/security', '/privacy', '/terms', '/contact', '/status', '/no-such-page-xyz'];
const AUTH_ROUTES = ['/login', '/signup', '/forgot', '/reset'];
const APP_ROUTES = ['/dashboard', '/clients', '/projects', '/invoices', '/payments', '/settings', '/feedback'];
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];
const slug = (p) => (p === '/' ? 'home' : p.replace(/\//g, '_').replace(/^_/, ''));

const summary = [];
async function shoot(page, route, vp, fullPage = false) {
  const errors = [];
  const onConsole = (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); };
  const onPageError = (e) => errors.push('PAGEERROR: ' + String(e).slice(0, 160));
  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  let navError = null;
  try {
    await page.goto(base + route, { waitUntil: 'networkidle', timeout: 30000 });
  } catch (e) {
    navError = String(e).slice(0, 160);
    try { await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: 15000 }); } catch { /* recorded */ }
  }
  await page.waitForTimeout(600);
  const metrics = await page.evaluate(() => ({
    title: document.title,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    h1: (document.querySelector('h1')?.textContent || '').trim().slice(0, 80),
  })).catch(() => ({}));
  const shot = path.join(outDir, `${slug(route)}-${vp.name}.png`);
  await page.screenshot({ path: shot, fullPage });
  page.off('console', onConsole);
  page.off('pageerror', onPageError);
  const entry = { route, viewport: vp.name, ...metrics, navError, errors: errors.slice(0, 6), shot };
  summary.push(entry);
  const overflow = metrics.scrollWidth > metrics.innerWidth + 1 ? ` OVERFLOW(${metrics.scrollWidth}>${metrics.innerWidth})` : '';
  console.log(`${route} [${vp.name}]${overflow} errors=${errors.length}${navError ? ' NAVERR' : ''}`);
  return entry;
}

const browser = await chromium.launch();
try {
  for (const vp of VIEWPORTS) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    for (const route of [...PUBLIC_ROUTES, ...AUTH_ROUTES]) {
      await shoot(page, route, vp, vp.name === 'desktop' && PUBLIC_ROUTES.includes(route));
    }
    await page.close();
  }

  // Authenticated pass (best-effort with the E2E test account).
  const email = process.env.UI_AUDIT_EMAIL || 'portal-test@example.com';
  const password = process.env.UI_AUDIT_PASSWORD || 'password12345';
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  let authed = false;
  try {
    await page.goto(base + '/login', { waitUntil: 'networkidle', timeout: 30000 });
    await page.fill('input[type="email"]', email);
    await page.fill('input[type="password"]', password);
    await page.getByRole('button', { name: /sign in|login/i }).first().click();
    try { await page.waitForURL(/\/dashboard/, { timeout: 25000 }); } catch { /* fall through */ }
    authed = page.url().includes('/dashboard');
    console.log('AUTH=' + (authed ? 'OK' : 'FAILED url=' + page.url()));
    if (!authed) {
      await page.screenshot({ path: path.join(outDir, 'auth-attempt-failed.png') });
    } else {
      for (const route of APP_ROUTES) await shoot(page, route, VIEWPORTS[0]);
      // Same page + viewport resize: a fresh page is a fresh browser
      // context, so the session (localStorage) would be lost -> login.
      await page.setViewportSize({ width: 390, height: 844 });
      for (const route of APP_ROUTES) await shoot(page, route, VIEWPORTS[1]);
    }
  } catch (e) {
    console.log('AUTH=ERROR ' + String(e).slice(0, 200));
  }
  await page.close();
} finally {
  await browser.close();
  server.close();
}

fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(summary, null, 1));
const overflows = summary.filter((s) => s.scrollWidth > s.innerWidth + 1);
const errored = summary.filter((s) => s.errors.length || s.navError);
console.log(`AUDIT-DONE shots=${summary.length} overflowRoutes=${overflows.length} errorRoutes=${errored.length}`);
console.log('SUMMARY=' + path.join(outDir, 'summary.json'));
