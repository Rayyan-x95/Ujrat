// Prerender: builds server HTML for every public route and injects it into
// <div id="root">, then sets per-route title/description/canonical/OG tags.
// Without this, crawlers that skip JavaScript see an empty #root.
// Usage: node scripts/prerender.mjs [distDir]   (default: frontend/dist)
// Errors (exit 1) without dist/index.html; pass --allow-missing to warn and
// exit 0 instead, for intentional partial builds.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const BASE = 'https://ujrat.ninety5.in';

const ROUTES = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'frontend', 'src', 'app', 'config', 'publicRoutes.json'), 'utf8'),
);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Set content="..." of a <meta name|property="key"> tag; inject before </head> if absent.
function setMeta(html, attr, key, content) {
  const re = new RegExp(`(<meta[^>]*${attr}="${key}"[^>]*content=")[^"]*(")`);
  return re.test(html)
    ? html.replace(re, (_m, pre, post) => `${pre}${esc(content)}${post}`)
    : html.replace('</head>', `    <meta ${attr}="${key}" content="${esc(content)}" />\n  </head>`);
}

function renderRoute(baseHtml, { path, title, description, noindex }) {
  // Same fullTitle rule as SEOMeta.tsx.
  const fullTitle = title.includes('Ujrat') ? title : `${title} | Ujrat`;
  // Pages serves <path>/index.html and 308s /path -> /path/, so the canonical
  // has to be the slashed URL or it points at a redirect.
  const canonical = `${BASE}${path === '/' ? '/' : `${path}/`}`;
  let html = baseHtml;
  html = /<title>.*?<\/title>/s.test(html)
    ? html.replace(/<title>.*?<\/title>/s, `<title>${esc(fullTitle)}</title>`)
    : html.replace('</head>', `    <title>${esc(fullTitle)}</title>\n  </head>`);
  html = setMeta(html, 'name', 'description', description);
  html = setMeta(html, 'property', 'og:title', fullTitle);
  html = setMeta(html, 'property', 'og:description', description);
  html = setMeta(html, 'property', 'og:url', canonical);
  html = setMeta(html, 'property', 'og:image:alt', fullTitle);
  html = setMeta(html, 'name', 'twitter:title', fullTitle);
  html = setMeta(html, 'name', 'twitter:description', description);
  html = setMeta(html, 'name', 'robots', noindex ? 'noindex, follow' : 'index, follow');
  const canRe = /(<link[^>]*rel="canonical"[^>]*href=")[^"]*(")/;
  html = canRe.test(html)
    ? html.replace(canRe, (_m, pre, post) => `${pre}${canonical}${post}`)
    : html.replace('</head>', `    <link rel="canonical" href="${canonical}" />\n  </head>`);
  return html;
}

const here = dirname(fileURLToPath(import.meta.url));
const frontendDir = resolve(here, '..', 'frontend');
const distDir = resolve(process.argv[2] ?? join(frontendDir, 'dist'));
const source = join(distDir, 'index.html');

if (!existsSync(source)) {
  if (process.argv.includes('--allow-missing')) {
    console.warn(`[prerender] skip: ${source} not found (run build first)`);
    process.exit(0);
  }
  console.error(`[prerender] ERROR: ${source} not found — build first (or pass --allow-missing to skip intentionally)`);
  process.exit(1);
}

// The SSR bundle is built once per client build. Only the real dist gets content;
// custom dist dirs (tests) stay head-only. UJRAT_SKIP_PRERENDER stops the
// prerender plugin in vite.config.ts from re-entering during that nested build.
const ssrEntry = join(frontendDir, 'dist-ssr', 'entry-server.js');
const isDefaultDist = !process.argv[2];
if (isDefaultDist && !process.env.UJRAT_SKIP_PRERENDER) {
  console.log('[prerender] building server bundle…');
  // Vite >=8.4 refuses a second CLI build while the outer `vite build` holds
  // the project command lock ("Found another Vite build process"). This nested
  // build writes to dist-ssr/ (not dist/), so --bypass-lock is safe — but the
  // flag is a hard error on older Vite, so gate it on the installed version.
  const viteVersion = JSON.parse(
    readFileSync(resolve(here, '..', 'node_modules', 'vite', 'package.json'), 'utf8'),
  ).version;
  const [vMajor, vMinor] = viteVersion.split('.').map(Number);
  const nestedArgs = [
    resolve(here, '..', 'node_modules', 'vite', 'bin', 'vite.js'),
    'build', '--ssr', 'src/entry-server.tsx', '--outDir', 'dist-ssr', '--emptyOutDir',
  ];
  if (vMajor > 8 || (vMajor === 8 && vMinor >= 4)) nestedArgs.push('--bypass-lock');
  execFileSync(
    process.execPath,
    nestedArgs,
    { cwd: frontendDir, stdio: 'inherit', env: { ...process.env, UJRAT_SKIP_PRERENDER: '1' } },
  );
}

let serverRender = null;
try {
  serverRender = await import(pathToFileURL(ssrEntry).href);
} catch (err) {
  console.warn(`[prerender] WARN: server bundle unavailable, writing head-only shells: ${err.message}`);
}


const baseHtml = readFileSync(source, 'utf8');
// SPA shell for app routes (/login, /dashboard, /portal…): same head, empty root.
// Those paths rewrite here, so they never hydrate against marketing markup.
// Header rules match the request path, not the rewrite target, so noindex has to
// live in the document.
const appShell = setMeta(baseHtml, 'name', 'robots', 'noindex, follow')
  // Workspace/auth routes do not render the marketing serif or mono face.
  // Avoid fetching those fonts on every app entry and fallback route.
  .replace(/<link\b(?=[^>]*href="\/fonts\/(?:newsreader-latin|jetbrains-mono-latin-var)\.woff2")[^>]*>\s*/g, '');
writeFileSync(join(distDir, 'app.html'), appShell);
// Cloudflare Pages fallback: served at the REQUESTED url for unmatched
// routes, so the router sees the real path (/login, /dashboard…). Rewrites
// to /app.html do not work on Pages: .html targets canonicalize to the
// extensionless URL (308 → /app) and the router 404s.
writeFileSync(join(distDir, '200.html'), appShell);

// Pages falls back to the prerendered root document for extensionless paths.
// Give auth entry points exact static SPA shells so they never hydrate against
// the marketing page markup before React Router renders the requested route.
const APP_ENTRY_ROUTES = [
  { path: '/login', title: 'Sign In | Ujrat' },
  { path: '/signup', title: 'Create Account | Ujrat' },
  { path: '/forgot', title: 'Reset Password | Ujrat' },
  { path: '/reset', title: 'Choose New Password | Ujrat' },
  { path: '/dashboard', title: 'Dashboard | Ujrat' },
  { path: '/clients', title: 'Clients | Ujrat' },
  { path: '/projects', title: 'Projects | Ujrat' },
  { path: '/invoices', title: 'Invoices | Ujrat' },
  { path: '/payments', title: 'Payments | Ujrat' },
  { path: '/settings', title: 'Settings | Ujrat' },
  { path: '/feedback', title: 'Feedback | Ujrat' },
];
for (const route of APP_ENTRY_ROUTES) {
  const routeShell = appShell
    .replace(/<title>.*?<\/title>/s, `<title>${esc(route.title)}</title>`)
    // Self-canonical instead of inheriting the landing page's: these shells are
    // already noindex, but a canonical pointing at / on every app URL is a lie.
    .replace(/(<link[^>]*rel="canonical"[^>]*href=")[^"]*(")/, (_m, pre, post) => `${pre}${BASE}${route.path}/${post}`);
  const routeFile = join(distDir, route.path.slice(1), 'index.html');
  mkdirSync(dirname(routeFile), { recursive: true });
  writeFileSync(routeFile, routeShell);
}
let withContent = 0;
for (const route of ROUTES) {
  let html = renderRoute(baseHtml, route);
  if (serverRender?.render) {
    try {
      const markup = serverRender.render(route.path)
        // React 19 hoists <link rel="preload"> for in-tree images to the front of the
        // root; the client does not render them there, so strip them before hydrating.
        .replace(/^(?:\s*<link[^>]*>)+/, '');
      html = html.replace('<div id="root"></div>', `<div id="root">${markup}</div>`);
      withContent += 1;
    } catch (err) {
      console.warn(`[prerender] WARN: render failed for ${route.path}: ${err.message}`);
    }
  }
  // No root 404.html: Cloudflare Pages serves it in preference to the
  // 200.html fallback, which would break every app-route deep link. The
  // 404 route ships as 404/index.html like any other route directory;
  // unknown paths get the SPA shell (200.html, noindex) + router 404 view.
  const out = route.path === '/' ? source
    : join(distDir, route.path.replace(/^\//, ''), 'index.html');
  if (out !== source) mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  console.log(`[prerender] ${route.path} -> ${out}`);
}
if (isDefaultDist && withContent < ROUTES.length) {
  console.error(`[prerender] ERROR: only ${withContent}/${ROUTES.length} routes rendered with content; refusing to ship blank pages`);
  process.exit(1);
}
console.log(`[prerender] wrote ${ROUTES.length} routes (${withContent} with static content)`);
