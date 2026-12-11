// Post-deploy SEO submission helper (zero runtime dependencies, Node 22+).
// Submits all canonical sitemap URLs to IndexNow (Bing, Yandex, Naver, Seznam, Yep)
// and, when GOOGLE_SERVICE_ACCOUNT_JSON is provided, submits sitemap.xml directly
// to Google Search Console (webmasters.v3.sitemaps.submit).
//
// Usage:
//   node scripts/submit-seo.mjs [--dry-run] [--strict]
import { createSign } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE_HOST = 'ujrat.ninety5.in';
const SITE_URL = `https://${SITE_HOST}`;
const SITEMAP_URL = `${SITE_URL}/sitemap.xml`;
const DEFAULT_INDEXNOW_KEY = 'c8f4a9e2b1d740a69e3f5c8d2a1b4e7f';

const here = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(here, '..');
const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has('--dry-run');
const STRICT = args.has('--strict');

const indexNowKey = (process.env.INDEXNOW_KEY || DEFAULT_INDEXNOW_KEY).trim();
const keyLocation = `${SITE_URL}/${indexNowKey}.txt`;

function extractSitemapUrls(xml) {
  const urls = [];
  const pattern = /<loc>(.*?)<\/loc>/g;
  let match;
  while ((match = pattern.exec(xml)) !== null) {
    if (match[1]) urls.push(match[1].trim());
  }
  return urls;
}

async function loadUrls() {
  const localSitemap = join(rootDir, 'frontend', 'dist', 'sitemap.xml');
  if (existsSync(localSitemap)) {
    const xml = readFileSync(localSitemap, 'utf8');
    const urls = extractSitemapUrls(xml);
    if (urls.length > 0) return urls;
  }
  if (DRY_RUN) return [];
  const res = await fetch(SITEMAP_URL);
  if (!res.ok) throw new Error(`Failed to fetch ${SITEMAP_URL}: HTTP ${res.status}`);
  return extractSitemapUrls(await res.text());
}

async function waitForIndexNowKey(): Promise<boolean> {
  // The key file is checked seconds after `wrangler pages deploy` — the new
  // deployment (and CDN propagation) may lag. Retry for ~2 minutes total
  // instead of silently skipping the submission.
  for (let attempt = 1; attempt <= 12; attempt++) {
    try {
      const res = await fetch(keyLocation);
      if (res.ok && (await res.text()).trim() === indexNowKey) return true;
    } catch { /* network blip — retry */ }
    if (attempt < 12) await new Promise((r) => setTimeout(r, 10_000));
  }
  return false;
}

async function submitIndexNow(urlList) {
  if (!(await waitForIndexNowKey())) {
    const reason = `IndexNow key file ${keyLocation} not serving the key after retries (deploy latest build first)`;
    if (STRICT) throw new Error(reason);
    console.warn(`[seo:submit] SKIP IndexNow: ${reason}`);
    return;
  }

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: SITE_HOST,
      key: indexNowKey,
      keyLocation,
      urlList,
    }),
  });
  const body = await res.text().catch(() => '');
  if (!res.ok) {
    throw new Error(`IndexNow rejected submission: HTTP ${res.status} ${body.slice(0, 200)}`);
  }
  console.log(`[seo:submit] IndexNow accepted ${urlList.length} URLs (HTTP ${res.status}).`);
}

function base64Url(input) {
  return Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

async function submitGoogleSearchConsole(rawCredentials) {
  const parsed = existsSync(rawCredentials)
    ? JSON.parse(readFileSync(rawCredentials, 'utf8'))
    : JSON.parse(rawCredentials);
  const { client_email: clientEmail, private_key: privateKey } = parsed;
  if (!clientEmail || !privateKey) {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON missing client_email or private_key');
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64Url(JSON.stringify({
    iss: clientEmail,
    scope: 'https://www.googleapis.com/auth/webmasters',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  }));
  const signer = createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  const signature = base64Url(signer.sign(privateKey));
  const jwt = `${header}.${claim}.${signature}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });
  const tokenJson = await tokenRes.json();
  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(`GSC OAuth token exchange failed: HTTP ${tokenRes.status}`);
  }

  const siteParam = encodeURIComponent(`${SITE_URL}/`);
  const feedParam = encodeURIComponent(SITEMAP_URL);
  const gscUrl = `https://www.googleapis.com/webmasters/v3/sites/${siteParam}/sitemaps/${feedParam}`;
  const gscRes = await fetch(gscUrl, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
  });
  if (!gscRes.ok) {
    const errText = await gscRes.text().catch(() => '');
    throw new Error(`GSC sitemap submit failed: HTTP ${gscRes.status} ${errText.slice(0, 200)}`);
  }
  console.log(`[seo:submit] Google Search Console accepted ${SITEMAP_URL} (HTTP ${gscRes.status}).`);
}

async function main() {
  const urlList = await loadUrls();
  if (urlList.length === 0) {
    throw new Error('No <loc> URLs found in sitemap.xml');
  }

  if (DRY_RUN) {
    console.log(JSON.stringify({
      host: SITE_HOST,
      sitemap: SITEMAP_URL,
      keyLocation,
      urlCount: urlList.length,
      urlList,
      googleConfigured: Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_JSON),
    }, null, 2));
    return;
  }

  await submitIndexNow(urlList);

  const gscCreds = process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
  if (gscCreds) {
    await submitGoogleSearchConsole(gscCreds);
  } else {
    console.log('[seo:submit] GOOGLE_SERVICE_ACCOUNT_JSON not set — skipping GSC API call.');
  }
}

main().catch((err) => {
  console.error(`[seo:submit] ERROR: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
