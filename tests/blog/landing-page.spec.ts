import { expect, test } from '@playwright/test';

// The blog is served separately from the Storybook fixtures in this project.
test.use({ baseURL: process.env.BLOG_BASE_URL ?? 'http://localhost:3003' });

test.describe('Server-rendered homepages', () => {
  test.use({ javaScriptEnabled: false });

  test('the profile and publication links work without the cat', async ({ page }) => {
    expect((await page.goto('/'))?.status()).toBe(200);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('Feitong Yang');
    await expect(main.getByRole('heading', { level: 2 })).toHaveText([
      'About',
      'Latest writing',
      'Series',
      'Work',
      'Education',
    ]);
    for (const path of ['about', 'essays', 'series']) {
      await expect(main.locator(`h2 a[href="/${path}/"]`)).toBeVisible();
    }
    const essays = main.locator('li a[href^="/essays/"]');
    await expect(essays).toHaveCount(3);
    await expect(main.locator('li a[href^="/series/"]').first()).toBeVisible();
    const title = await essays.first().innerText();
    await essays.first().click();
    await expect(page).toHaveURL(/\/essays\/[^/]+\/$/);
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText(title);
  });

  test('the Chinese landing page keeps its own navigation', async ({ page }) => {
    expect((await page.goto('/zh/'))?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: '杨斐曈' })).toBeVisible();
    const sections = page.getByRole('navigation', { name: 'Content sections' });
    for (const path of ['essays', 'series', 'periodics']) {
      await expect(sections.locator(`a[href="/zh/${path}/"]`)).toBeVisible();
    }
  });
});

test('Mochi taps Series to reveal the linked Digest issues', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Series' })).toBeVisible();
  // Catch the short contact pose before the fallback timer can turn the list.
  await page.waitForFunction(() => document.querySelector('.cat[data-action="paw"]'), null, {
    timeout: 10_000,
  });
  const digest = page.getByRole('region', { name: 'Digest (Chinese)' });
  await expect(digest).toBeVisible({ timeout: 2_000 });
  await expect(page.locator('.reading-drum')).toHaveClass(/rolling/);
  await expect(page.locator('.reading-drum')).not.toHaveClass(/rolling/);
  await expect(digest.locator('h2 a')).toHaveAttribute('href', '/zh/periodics/');
  const issues = digest.locator('li a');
  const seriesCount = await page.locator('[aria-labelledby="series"] li a').count();
  await expect(issues).toHaveCount(seriesCount);
  const paths = await issues.evaluateAll((links: HTMLAnchorElement[]) =>
    links.map((a) => a.pathname),
  );
  expect(new Set(paths).size).toBe(seriesCount);
  for (const path of paths) expect(path).toMatch(/^\/zh\/periodics\/digest-[^/]+\/$/);
  await issues.first().click();
  await expect(page).toHaveURL(paths[0]);
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toContainText('Digest');
});

test('the illustrated menu reaches an inner page and returns home', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  const cat = page.getByRole('button', { name: 'Open navigation' });
  await expect(cat).toBeVisible();
  await page.mouse.move(80, 200);
  await page.mouse.down();
  await expect(cat).toHaveAttribute('aria-expanded', 'true');
  await page.mouse.up();
  const menu = page.getByRole('navigation', { name: 'Main', exact: true });
  await menu.getByRole('link', { name: 'Series' }).click();
  await expect(page).toHaveURL(/\/series\/$/);
  const header = page.getByRole('banner');
  await expect(header).toBeVisible();
  await header.locator('a[href="/"]').click();
  await expect(cat).toBeVisible();
  await expect(cat).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('banner')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test.describe('Mochi navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test('reduced motion keeps both lists available from the keyboard', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Show Digest' }).press('Enter');
    await expect(page.getByRole('region', { name: 'Digest (Chinese)' })).toBeVisible();
    const back = page.getByRole('button', { name: 'Show Series' });
    await expect(back).toBeFocused();
    await back.press('Space');
    await expect(page.getByRole('region', { name: 'Series' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Show Digest' })).toBeFocused();
  });

  test('a long press opens the menu and keyboard dismissal restores focus', async ({ page }) => {
    await page.goto('/');
    const cat = page.getByRole('button', { name: 'Open navigation' });
    const menu = page.getByRole('navigation', { name: 'Main', exact: true });
    await expect(cat).toHaveAttribute('data-action', 'loaf');
    await page.mouse.move(60, 300);
    await page.mouse.down();
    await expect(cat).toHaveAttribute('aria-expanded', 'true');
    await page.mouse.up();
    await expect(menu.getByRole('link')).toHaveText(['Essays', 'Series', 'About']);
    await page.keyboard.press('Escape');
    await expect(cat).toHaveAttribute('aria-expanded', 'false');

    await cat.press('Enter');
    await expect(menu.getByRole('link', { name: 'Essays' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    const series = menu.getByRole('link', { name: 'Series' });
    await expect(series).toBeFocused();
    await expect(series).toHaveAttribute('href', '/series/');
    await page.keyboard.press('Escape');
    await expect(cat).toBeFocused();
    await expect(menu).toBeHidden();
  });

  test.describe('small screens', () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

    test('touch works and rows fit across the label-column breakpoint', async ({ page }) => {
      await page.goto('/');
      const cat = page.getByRole('button', { name: 'Open navigation' });
      await expect(cat).toHaveAttribute('data-action', 'loaf');
      await cat.tap();
      await page.getByRole('button', { name: 'Close navigation' }).tap();
      await expect(cat).toHaveAttribute('aria-expanded', 'false');

      const writing = page.getByRole('region', { name: 'Latest writing' });
      await expect(writing.locator('ul')).toHaveCSS('row-gap', '10px');
      await expect(writing.locator('li a').first()).toHaveCSS('font-size', '14.75px');
      for (const width of [320, 390, 559, 560, 561, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        const overflow = await page
          .locator('html, main, main section, main li')
          .evaluateAll((nodes) =>
            nodes.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.tagName),
          );
        expect(overflow, `overflow at ${width}px`).toEqual([]);
        await expect
          .poll(async () =>
            cat.evaluate((button) => {
              const title = document.querySelector('h1 span')!;
              return button.getBoundingClientRect().left > title.getBoundingClientRect().right;
            }),
          )
          .toBe(true);
      }
    });
  });
});
