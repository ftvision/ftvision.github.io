'use strict';
// Exercise real links, including hydrated Next navigation, without external requests.
const { chromium } = require('node:module').createRequire(require('node:path').resolve(process.env.BLOG_DIR||__dirname+'/../..','package.json'))('@playwright/test');
const essays = require('./manifest.json').filter(s => !s.draft);
const base = 'http://127.0.0.1:' + Number(process.env.INK_PORT || 4389);
const entries = ['/', '/zh/', '/series/', '/zh/series/', '/about/', '/zh/about/'];
const widths = [1280, 390];
const report = [];

async function follow(browser, width, entry, direct) {
  const zh = entry.startsWith('/zh/');
  const archive = zh ? '/zh/essays/' : '/essays/';
  const story = direct || archive + (zh ? 'decision-game-zh/' : 'decision-game/');
  const result = { width, entry, story, rsc: [], errors: [] };
  report.push(result);
  const page = await browser.newPage({ viewport: {width, height: 860}, reducedMotion: 'reduce' });
  page.setDefaultTimeout(4500);
  const remote = new Set();
  await page.route('**/*', r => {
    const url = r.request().url();
    if (new URL(url).origin === base) return r.continue();
    remote.add(url);
    return r.abort();
  });
  page.on('pageerror', e => result.errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' && !remote.has(m.location().url)) result.errors.push(m.text());
  });
  page.on('response', r => {
    const u = new URL(r.url());
    if (u.pathname.includes('/essays') && (u.searchParams.has('_rsc') || u.pathname.endsWith('.txt'))) {
      result.rsc.push([u.pathname, r.status(), r.headers()['content-type']]);
    }
  });
  const link = path => page.locator('a[href="' + path + '"]:visible').first();
  const click = async path => {
    await link(path).click({button: 'left'});
    await page.waitForURL(u => u.origin === base && u.pathname === path);
    await page.locator('main h1:visible,article h1:visible').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    if (!await page.title() || await page.locator('nextjs-portal, vite-error-overlay').count())
      result.errors.push('Unexpected page title or framework overlay');
  };
  const ink = () => page.evaluate(() =>
    Array.from(document.styleSheets).some(s => s.href && new URL(s.href).pathname === '/ink/reader.css')
  );
  try {
    await page.goto(base + entry, {waitUntil: 'networkidle'});
    const targets = await page.locator('a[href*="/essays/"]:visible').evaluateAll(links =>
      [...new Set(links.map(a => a.pathname).filter(p => /^\/(?:zh\/)?essays\/[^/]+\/$/.test(p)))]
    );
    if (!direct) {
      if (await page.locator('button[aria-controls="mobile-menu"]:visible').count()) {
        await page.locator('button[aria-controls="mobile-menu"]:visible').first().click();
      }
      await click(archive);
      await link(story).waitFor();
      result.list = await ink() && await page.locator('.archive .work').count() > 0;
    }
    await click(story);
    await page.locator('#essay .writing p:visible, article p:visible, .prose p:visible').first().waitFor();
    result.reader = await ink() && await page.locator('#essay .writing p:visible').count() > 0
      && (await page.locator('main h1, article h1').first().innerText()).trim() === essays.find(s => s.url === story)?.title;
    if (entry === '/series/' || entry === '/zh/series/') {
      result.shot = 'ink-incoming-' + (zh ? 'zh' : 'en') + '-' + width + '-' +
        (result.reader ? 'ink' : 'legacy') + '.png';
      await page.screenshot({path: result.shot});
    }
    return targets;
  } catch (e) {
    result.errors.push([page.url(), e.message.slice(0, 250)]);
    return [];
  } finally {
    await page.close();
    result.oldRsc = result.rsc.filter(([, status, type]) => status === 200 && /^text\/(?:plain|x-component)/.test(type)).length;
    result.ok = result.list !== false && result.reader === true && !result.errors.length && !result.oldRsc;
    const {rsc, ...summary} = result;
    console.log(JSON.stringify({...summary, firstRsc:rsc[0]}));
  }
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  try {
    for (const width of widths) {
      for (let i = 0; i < entries.length; i += 3) {
        await Promise.all(entries.slice(i, i + 3).map(async entry => {
          const targets = await follow(browser, width, entry);
          for (const story of targets) await follow(browser, width, entry, story);
        }));
      }
    }
    console.log('Passed', report.filter(r => r.ok).length, 'of', report.length, 'on', base);
    if (report.some(r => !r.ok)) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode = 1;});
