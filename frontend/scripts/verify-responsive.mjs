/**
 * Responsive + console check. Opens every Clarity route at four viewport widths, fails on horizontal overflow or
 * console errors, and saves screenshots to docs/screenshots/.
 *
 *   npm run build && npm start &            # app on :3000 (mock mode)
 *   CHROMIUM_PATH=/path/to/chrome npm run verify:responsive
 */
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'laptop', width: 1100, height: 760 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];
const ROUTES = [
  ['dashboard', '/clarity'], ['assessments', '/clarity/assessments'], ['assessment-workspace', '/clarity/assessments/asm-3'],
  ['assessment-results', '/clarity/assessments/asm-1'], ['discovery', '/clarity/discovery'], ['career-detail', '/clarity/discovery/ml-engineer'],
  ['matches', '/clarity/matches'], ['skill-gaps', '/clarity/skill-gaps'], ['roadmap', '/clarity/roadmap'],
  ['transition', '/clarity/transition'], ['learning', '/clarity/learning'], ['progress', '/clarity/progress'], ['copilot', '/clarity/copilot'],
];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const failures = [];
for (const vp of VIEWPORTS) {
  mkdirSync(`docs/screenshots/${vp.name}`, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
  for (const [name, path] of ROUTES) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(500);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (overflow > 1) failures.push(`${vp.name} ${path}: horizontal overflow of ${overflow}px`);
    for (const e of errors) failures.push(`${vp.name} ${path}: console error: ${e.slice(0, 160)}`);
    if (['desktop', 'mobile'].includes(vp.name)) await page.screenshot({ path: `docs/screenshots/${vp.name}/${name}.png`, fullPage: true });
    await page.close();
  }
  await ctx.close();
}
await browser.close();
console.log(`${VIEWPORTS.length * ROUTES.length} page checks run.`);
if (failures.length) { console.error('\nFAILURES:\n' + failures.join('\n')); process.exit(1); }
console.log('No overflow or console errors.');
