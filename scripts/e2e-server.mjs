// E2E-only static server for the production build (frontend/dist).
// Mirrors production routing (see scripts/static-server.mjs): prerendered
// directories, SPA app routes -> app.html, unknowns -> 404/index.html (404).
// Not used at runtime; production hosting is Cloudflare Pages.
import { resolve } from 'node:path';
import { createStaticServer } from './static-server.mjs';

const PORT = 4173;

// SPA app routes (see frontend/public/_redirects) — anything else missing is
// a true 404 via 404/index.html.
const SPA_PREFIXES = ['/login', '/signup', '/forgot', '/reset', '/dashboard', '/clients', '/projects', '/invoices', '/payments', '/settings', '/portal', '/feedback', '/waitlist'];

createStaticServer({
  root: resolve('frontend/dist'),
  isAppRoute: (url) => SPA_PREFIXES.some((p) => url === p || url.startsWith(`${p}/`)),
}).listen(PORT, '127.0.0.1', () => console.log('e2e static server on ' + PORT));
