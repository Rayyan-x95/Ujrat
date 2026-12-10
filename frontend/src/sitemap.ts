export interface SitemapEntry {
  url: string;
  lastModified?: string | Date;
}

export const SITE_URL = 'https://ujrat.ninety5.in';

const PUBLIC_ROUTES: ReadonlyArray<{ path: string; lastModified: string }> = [
  { path: '/', lastModified: '2026-12-10' },
  { path: '/features', lastModified: '2026-12-10' },
  { path: '/use-cases', lastModified: '2026-12-10' },
  { path: '/pricing', lastModified: '2026-12-10' },
  { path: '/gst', lastModified: '2026-12-10' },
  { path: '/upi', lastModified: '2026-12-05' },
  { path: '/contracts', lastModified: '2026-12-05' },
  { path: '/docs', lastModified: '2026-12-10' },
  { path: '/faq', lastModified: '2026-12-10' },
  { path: '/security', lastModified: '2026-12-05' },
  { path: '/privacy', lastModified: '2026-12-10' },
  { path: '/terms', lastModified: '2026-12-10' },
  { path: '/contact', lastModified: '2026-12-05' },
  { path: '/status', lastModified: '2026-12-05' },
];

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
