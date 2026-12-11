// Shared static file server for the local harnesses (e2e + visual audit).
// Routing mirrors production (Docker/nginx semantics): exact file or
// prerendered directory index, SPA app routes -> app.html (200), anything
// else -> 404/index.html with a real 404 status when the build emitted one.
import { createServer } from 'node:http';
import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';

export const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.webmanifest': 'application/manifest+json',
};

export function createStaticServer({ root, isAppRoute }) {
  const realRoot = realpathSync(root);
  const isInsideRoot = (candidate) => {
    const rel = relative(realRoot, candidate);
    return rel === '' || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`));
  };

  return createServer((req, res) => {
    let urlPath;
    try {
      urlPath = decodeURIComponent(new URL(req.url || '/', 'file:///').pathname);
    } catch {
      res.writeHead(400).end('Bad request');
      return;
    }

    let file = resolve(realRoot, `.${urlPath}`);
    if (!isInsideRoot(file)) {
      res.writeHead(404).end('Not found');
      return;
    }
    if (existsSync(file)) {
      file = realpathSync(file);
      if (!isInsideRoot(file)) {
        res.writeHead(404).end('Not found');
        return;
      }
    }

    let status = 200;
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file) && existsSync(`${file}.html`)) file = `${file}.html`;
    if (!existsSync(file)) {
      if (isAppRoute(urlPath)) {
        file = join(realRoot, 'app.html');
      } else {
        file = join(realRoot, '404/index.html');
        status = 404;
      }
    }
    if (!existsSync(file)) {
      res.writeHead(404).end('Not found');
      return;
    }
    file = realpathSync(file);
    if (!isInsideRoot(file)) {
      res.writeHead(404).end('Not found');
      return;
    }
    res.writeHead(status, { 'Content-Type': MIME_TYPES[extname(file)] || 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
}
