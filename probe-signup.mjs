import { spawn } from 'node:child_process';
import { chromium, firefox } from '@playwright/test';

const server = spawn('node', ['scripts/e2e-server.mjs'], { cwd: process.cwd(), stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2000));

for (const [name, launch] of [['firefox', firefox], ['chromium', chromium]]) {
  const browser = await launch.launch();
  const page = await browser.newPage();
  page.on('console', (m) => console.log(name, 'console:', m.type(), m.text().slice(0, 160)));
  page.on('pageerror', (e) => console.log(name, 'pageerror:', String(e).slice(0, 160)));
  page.on('requestfailed', (r) => console.log(name, 'reqfail:', r.url().slice(0, 100), r.failure()?.errorText));
  try {
    await page.goto('http://localhost:4173/login', { waitUntil: 'domcontentloaded', timeout: 30000 });
    console.log(name, 'login ok, url:', page.url());
    await page.goto('http://localhost:4173/signup', { waitUntil: 'domcontentloaded', timeout: 30000 });
    console.log(name, 'signup ok, url:', page.url());
    await page.waitForTimeout(3000);
    console.log(name, 'after wait url:', page.url(), 'title:', await page.title());
  } catch (e) {
    console.log(name, 'FAILED:', String(e).slice(0, 300));
  }
  await browser.close();
}
server.kill();
