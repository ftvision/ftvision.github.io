import { expect, test } from '@playwright/test';

test.use({ baseURL: process.env.BLOG_BASE_URL ?? 'http://localhost:3003' });

const ship = '/essays/ship-the-core-first/';
const zhShip = '/zh/essays/ship-the-core-first-zh/';
const ten = '/essays/ten-commandments-for-product/';
const zhTen = '/zh/essays/ten-commandments-for-product-zh/';

test.beforeEach(async ({ page }) => {
  // These tests cover our embed lifecycle without streaming third-party media.
  await page.route('https://www.youtube-nocookie.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '' })
  );
  await page.route('https://i.ytimg.com/**', (route) => route.abort());
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ contentType: 'text/css', body: '' })
  );
  await page.route('https://static.cloudflareinsights.com/**', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: '' })
  );
});

test('the list and article share a title, and an entry point for returning', async ({ page }) => {
  await page.goto('/essays/');
  const row = page.locator(`.work[href="${ship}"]`);
  const title = await row.innerText();
  await row.click();
  await expect(page.locator('.title h1')).toHaveText(title);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://feitong.phd' + ship
  );
  await expect(page.locator('#depth')).toHaveCount(0);
  await expect(page.locator('#tray')).toBeHidden();
  await page.locator('.ref').first().click();
  await expect(page.locator('.note').first()).toBeVisible();
  await expect(page.locator('.poster img')).toHaveCount(0);
  await page.locator('.poster').click();
  await expect(page.locator('.frame iframe')).toHaveAttribute(
    'src',
    /^https:\/\/www\.youtube-nocookie\.com\/embed\//
  );
  await page.locator('.stop').click();
  await expect(page.locator('.frame iframe')).toHaveCount(0);
  const sign = page.locator('#end');
  await sign.scrollIntoViewIfNeeded();
  await expect(sign).not.toHaveClass(/waiting/);
  await page.locator('footer .index').click();
  await expect(row).toBeVisible();
});

test('Chinese defaults, per-language preferences, contents and translation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(zhShip + '?type=open');
  await expect(page.locator('#tray output')).toHaveText([
    '14px',
    '2',
    '1.5px',
    '22px',
    '15.5px',
    '560px',
  ]);
  await expect(page.locator('#allnotes')).toBeChecked();
  await page.locator('#size').press('ArrowRight');
  const paragraph = page.locator('.writing p').first();
  await expect(paragraph).toHaveCSS('font-size', '14.25px');
  await page.keyboard.press('Escape');
  await page.locator('#more').click();
  await page.locator('#tocButton').click();
  await page.locator('#contents nav a').nth(1).click();
  await expect(page.locator('.classic h2').nth(1)).toBeInViewport();
  await page.locator('#more').click();
  await page.locator('#language').click();
  await expect(page).toHaveURL(new RegExp(ship + '$'));
  await expect(paragraph).toHaveCSS('font-size', '14.5px');
  await expect(page.locator('.classic h2').nth(1)).toBeInViewport();
  await page.goto(zhShip);
  await expect(paragraph).toHaveCSS('font-size', '14.25px');
  await page.keyboard.press('a');
  await page.locator('#reset').click();
  await expect(paragraph).toHaveCSS('font-size', '14px');
});

test('depth and individual sections survive a reload and a language change', async ({ page }) => {
  await page.goto(ten + '?depth=spine');
  const buttons = page.locator('.entry .row button');
  await expect(buttons).toHaveCount(10);
  await expect(buttons.first()).toHaveAttribute('aria-expanded', 'false');
  await buttons.nth(1).click();
  await expect(page.locator('#reading-2')).toBeVisible();
  await expect(page).toHaveURL(/open=2-1/);
  await page.reload();
  await expect(page.locator('.entry[data-level="1"]')).toHaveCount(1);
  await page.locator('#more').click();
  await page.locator('#language').click();
  await expect(page).toHaveURL(new RegExp(zhTen + '\\?depth=spine&open=2-1'));
  await expect(page.locator('.entry[data-level="1"]')).toHaveCount(1);
  await page.locator('#more').click();
  await page.locator('#tocButton').click();
  await expect(page.locator('#depth')).toBeHidden();
  await page.locator('#back').click();
  await page.locator('[data-pass="argument"]').click();
  await expect(page.locator('.entry[data-level="1"]')).toHaveCount(10);
  await page.keyboard.press('3');
  await expect(page.locator('.entry[data-level="2"]')).toHaveCount(10);
});

test('long press can pick a reading depth without motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(ten);
  await expect(page.locator('.ink-reader')).toHaveClass(/still/);
  await page.mouse.move(120, 320);
  await page.mouse.down();
  const choice = page.locator('[data-pass="spine"]');
  await expect(choice).toBeVisible();
  await choice.hover();
  await page.mouse.up();
  await expect(page.locator('#options')).toBeHidden();
  await expect(page.locator('.entry[data-level="0"]')).toHaveCount(10);
});

test.describe('Static export without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('a legacy slug finds the article and all chapters remain readable', async ({ page }) => {
    await page.goto('/zh' + ten);
    await expect(page).toHaveURL(new RegExp(zhTen + '$'));
    await expect(page.locator('.entry .detail:visible')).toHaveCount(10);
    await expect(page.locator('.entry .writing p').last()).toBeVisible();
    await page.locator('footer .index').click();
    await expect(page.locator(`.archive a.work[href="${zhTen}"]`)).toBeVisible();
  });
});
