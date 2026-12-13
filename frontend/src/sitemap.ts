export interface SitemapEntry {
  url: string;
  lastModified?: string | Date;
}

export const SITE_URL = 'https://ujrat.ninety5.in';

// Shared with scripts/prerender.mjs and the auth deferred-check list.
import publicRoutes from './app/config/publicRoutes.json' with { type: 'json' };

interface PublicRoute {
  path: string;
  title: string;
  description: string;
  lastModified?: string;
  noindex?: boolean;
}

// noindex pages (404) are prerendered but never belong in the sitemap.
const PUBLIC_ROUTES = (publicRoutes as ReadonlyArray<PublicRoute>)
  .filter((route): route is PublicRoute & { lastModified: string } => !route.noindex && Boolean(route.lastModified));

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatLastModified(value: string | Date): string {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return value;
}

// Cloudflare Pages serves prerendered routes from <path>/index.html and 308s
// /path -> /path/. Sitemap URLs must be the final URL, or Google follows the
// redirect and then finds a canonical pointing back at the redirect.
export const withTrailingSlash = (path: string): string =>
  path === '/' ? '/' : `${path.replace(/\/$/, '')}/`;

export default function sitemap(): SitemapEntry[] {
  return PUBLIC_ROUTES.map(({ path, lastModified }) => ({
    url: `${SITE_URL}${withTrailingSlash(path)}`,
    lastModified,
  }));
}

export function renderSitemapXml(entries: readonly SitemapEntry[] = sitemap()): string {
  const urls = entries
    .map((entry) => {
      const lastmodTag = entry.lastModified
        ? `\n    <lastmod>${escapeXml(formatLastModified(entry.lastModified))}</lastmod>`
        : '';
      return `  <url>\n    <loc>${escapeXml(entry.url)}</loc>${lastmodTag}\n  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
