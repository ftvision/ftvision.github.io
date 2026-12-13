const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('node:module').createRequire(
  path.resolve(process.env.BLOG_DIR || __dirname + '/../..', 'package.json'),
)('@playwright/test');
const base = 'http://127.0.0.1:' + Number(process.env.INK_PORT || 4389);
const errors = [];
const layout = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('header, .profile section, .profile li, .profile h2')].map(
      (el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return [x, y, width, height];
      },
    ),
  );
const text = (p) => p.locator('#series a').textContent();
const finished = (p) => p.locator('.leaves').waitFor({ state: 'detached' });
async function open(browser, width, reduce = false) {
  const p = await browser.newPage({
    viewport: { width, height: 920 },
    hasTouch: width <= 400,
    reducedMotion: reduce ? 'reduce' : 'no-preference',
  });
  p.setDefaultTimeout(9000);
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  return p;
}
async function atWidth(browser, w) {
  const p = await open(browser, w, true);
  try {
    await p.goto(base + '/');
    const orig = await layout(p);
    await p.goto(base + '/flap/');
    assert.deepEqual(await layout(p), orig, 'demo geometry ' + w);
    const links = () => p.locator('.board a').evaluateAll((as) => as.map((a) => a.pathname));
    const prev = await links();
    const toggle = p.locator('.turn-page');
    const click = () => (w <= 400 ? toggle.tap() : toggle.click());
    assert.equal(await text(p), 'Series');
    await click();
    assert.equal(await text(p), 'Digest');
    assert.equal(await p.locator('.piece').count(), 0);
    assert.deepEqual(await layout(p), orig, 'digest geometry ' + w);
    assert.deepEqual(await links(), [
      '/zh/periodics/',
      '/zh/periodics/digest-017/',
      '/zh/periodics/digest-016/',
    ]);
    assert.equal(
      await p.locator('.personal-home').evaluate((el) => el.scrollWidth - el.clientWidth),
      0,
    );
    await click();
    assert.equal(await text(p), 'Series');
    assert.deepEqual(await links(), prev);
    await toggle.press('Enter');
    assert.equal(await text(p), 'Digest');
    await p.locator('.board li a').first().click();
    await p.waitForURL(base + '/zh/periodics/digest-017/');
    assert.ok((await p.locator('body').innerText()).includes('Clang'));
    console.log(w, 'geometry, reduced motion, both links and keyboard OK');
  } finally {
    await p.close();
  }
}
async function live(browser, mode) {
  const p = await open(browser, mode === 'paw' ? 390 : 1280);
  try {
    await p.goto(base + '/flap/' + (mode === 'clock' ? '?mode=clock' : ''));
    const state = await layout(p);
    // Capture the paw in the mutation microtask. Polling may only observe
    // the subsequent rise while the last date is still flipping.
    const contact = await p.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const board = document.querySelector('.board');
          const timeout = setTimeout(() => reject(new Error('No automatic flip')), 8000);
          const observer = new MutationObserver(() => {
            if (!board.classList.contains('busy')) return;
            observer.disconnect();
            clearTimeout(timeout);
            resolve({
              cause: board.dataset.trigger,
              action: document.querySelector('.cat').dataset.action,
              outgoing: board.querySelectorAll('.leaves.drum .before').length,
              incoming: board.querySelectorAll('.leaves.drum .after').length,
            });
          });
          observer.observe(board, { attributes: true, attributeFilter: ['class'] });
        }),
    );
    assert.equal(contact.cause, mode);
    if (mode === 'paw') assert.equal(contact.action, 'paw');
    assert.ok(contact.outgoing > 15 && contact.incoming > 15);
    assert.equal(await p.locator('.flap-tools').count(), 0);
    await finished(p);
    assert.deepEqual(await layout(p), state);
    assert.equal(await text(p), 'Digest');
    if (mode === 'clock') {
      await p.locator('.board li a').first().hover();
      await p.waitForTimeout(15800);
      assert.equal(await text(p), 'Digest');
      await p.mouse.move(10, 10);
      await p.waitForFunction(() => document.querySelector('#series a').textContent === 'Series');
      await finished(p);
      assert.equal(await p.locator('.board').getAttribute('data-trigger'), 'clock');
    } else {
      await p.locator('.turn-page').tap();
      await finished(p);
      assert.equal(await text(p), 'Series');
      await p.locator('.cat').press('Enter');
      await p.locator('nav.open .item').first().waitFor();
      assert.equal(await p.locator('nav.open a:visible').count(), 3);
      assert.equal(await p.locator('.cat').getAttribute('aria-expanded'), 'true');
      await p.keyboard.press('Escape');
      await p.locator('nav.open').waitFor({ state: 'detached' });
    }
    console.log('live', mode, 'OK');
  } finally {
    await p.close();
  }
}
async function study(browser, width) {
  const p = await open(browser, width);
  try {
    await p.goto(base + '/flap/?study=1');
    assert.equal(await p.locator('[data-style="drum"]').getAttribute('aria-pressed'), 'true');
    const initial = await layout(p);
    const activate = (button) => (width < 500 ? button.tap() : button.click());
    for (const style of ['split', 'cascade', 'drum', 'fold', 'ripple']) {
      const button = p.locator('[data-style="' + style + '"]');
      const before = await text(p);
      await activate(button);
      await p.locator('.leaves.' + style).waitFor({ state: 'attached' });
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
      assert.equal(await text(p), before === 'Series' ? 'Digest' : 'Series');
      assert.deepEqual(await layout(p), initial);
      await finished(p);
    }
    await activate(p.locator('.flap-slow'));
    assert.equal(await p.locator('.flap-slow').getAttribute('aria-pressed'), 'true');
    assert.equal(
      await p
        .locator('.leaves')
        .evaluate((el) => el.getAnimations({ subtree: true }).every((a) => a.playbackRate === 0.5)),
      true,
    );
    await p.locator('.flap-replay').press('Enter');
    await finished(p);
    assert.equal(await text(p), 'Digest');
    assert.deepEqual(await layout(p), initial);
    await p.reload();
    assert.equal(await p.locator('[data-style="ripple"]').getAttribute('aria-pressed'), 'true');
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await activate(p.locator('[data-style="fold"]'));
    assert.equal(await text(p), 'Digest');
    assert.equal(await p.locator('.leaves').count(), 0);
    assert.equal(
      await p.locator('.personal-home').evaluate((el) => el.scrollWidth - el.clientWidth),
      0,
    );
    console.log('study', width, 'styles, replay, half speed and reload OK');
  } finally {
    await p.close();
  }
}
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  try {
    const results = await Promise.allSettled([
      live(b, 'clock'),
      live(b, 'paw'),
      study(b, 390),
      study(b, 1440),
      (async () => {
        for (const w of [320, 355, 356, 375, 390, 430, 559, 560, 768, 1240, 1440])
          await atWidth(b, w);
      })(),
    ]);
    for (const r of results) if (r.status === 'rejected') throw r.reason;
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
