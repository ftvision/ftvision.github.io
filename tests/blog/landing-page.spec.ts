import { expect, test } from '@playwright/test';

// The blog is served separately from the Storybook fixtures in this project.
test.use({ baseURL: process.env.BLOG_BASE_URL ?? 'http://localhost:3003' });

const editions = [
  {
    lang: 'en',
    path: '/',
    name: 'Feitong Yang',
    sections: ['About', 'Latest writing', 'Series', 'Work', 'Education', 'Elsewhere'],
  },
  {
    lang: 'zh',
    path: '/zh/',
    name: '杨斐曈',
    sections: ['关于', '最近文章', '系列', '工作', '教育', '在别处'],
  },
];

test.describe('Server-rendered homepages', () => {
  test.use({ javaScriptEnabled: false });

  for (const { lang, path, name, sections } of editions) {
    test(`${lang} profile and publication links work without the cat`, async ({ page }) => {
      expect((await page.goto(path))?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      const main = page.getByRole('main');
      await expect(main.getByRole('heading', { level: 1 })).toHaveText(name);
      await expect(main.getByRole('heading', { level: 2 })).toHaveText(sections);
      for (const section of ['about', 'essays', 'series']) {
        await expect(main.locator(`h2 a[href="${path}${section}/"]`)).toBeVisible();
      }
      const social = main.locator('section[aria-labelledby="elsewhere"]');
      const x = social.getByRole('link', { name: 'X, @feitong_yang' });
      const linkedin = social.getByRole('link', { name: 'LinkedIn, Feitong Yang' });
      await expect(x).toHaveAttribute('href', 'https://x.com/feitong_yang');
      await expect(linkedin).toHaveAttribute(
        'href',
        'https://www.linkedin.com/in/feitong-yang-88088a55/',
      );
      await expect(main.getByRole('link', { name: 'Google Scholar' })).toHaveCount(0);
      const essays = main.locator(`li a[href^="${path}essays/"]`);
      await expect(essays).toHaveCount(3);
      await expect(main.locator(`li a[href^="${path}series/"]`).first()).toBeVisible();
      const first = essays.first();
      const title = await first.innerText();
      const href = await first.getAttribute('href');
      expect(href).toMatch(new RegExp(`^${path}essays/[^/]+/$`));
      await first.click();
      await expect(page).toHaveURL(href!);
      await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText(title);
    });
  }
});

for (const edition of editions) {
  const other = editions.find(({ lang }) => lang !== edition.lang)!;
  test(`the explicit ${edition.lang} URL wins over a stale preference until switched`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(
      ({ path, preference }) => {
        if (location.pathname === path) localStorage.setItem('language-preference', preference);
      },
      { path: edition.path, preference: other.lang },
    );
    const url = edition.path + '?from=archive#series';
    await page.goto(url);
    // Wait for the hydrated scene before checking that no preference redirect took over.
    const cat = page.locator('.cat');
    await expect(cat).toHaveAttribute('data-action', 'loaf');
    await expect(page).toHaveURL(url);
    await expect(page.locator('html')).toHaveAttribute('lang', edition.lang);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(edition.name);

    const language = page.locator('a.home-language');
    await expect(language).toHaveAttribute('hreflang', other.lang);
    await language.click();
    await expect(page).toHaveURL(other.path);
    await expect(cat).toHaveAttribute('data-action', 'loaf');
    await expect(page.locator('html')).toHaveAttribute('lang', other.lang);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(other.name);
  });
}

test('Mochi chases the About period before tapping Series to reveal Digest', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Series' })).toBeVisible();
  const dot = page.locator('.period');
  const cat = page.locator('.cat');
  await expect(cat).toHaveAttribute('data-action', 'hunt');
  // The period should escape from About and lead the cat to the header rule.
  await page.waitForFunction(() => {
    const point = document.querySelector('.period')!.getBoundingClientRect();
    const rule = document.querySelector('.personal-home header')!.getBoundingClientRect();
    return point.left > rule.right - 175 && point.top < rule.bottom;
  });
  // The drum waits until the paw reaches the dot above the real Series label.
  await page.waitForFunction(() => document.querySelector('.cat[data-action="sniff"]'), null, {
    timeout: 16_000,
  });
  await expect(page.locator('#series')).toBeVisible();
  await expect(dot).not.toHaveClass(/home/);
  const distance = await dot.evaluate((point) => {
    const { left, right, top } = document.querySelector('#series a')!.getBoundingClientRect();
    const spot = point.getBoundingClientRect();
    return Math.hypot(spot.x - (left + right) / 2, spot.y - top);
  });
  expect(distance).toBeLessThan(12);
  await page.waitForFunction(() => document.querySelector('.cat[data-action="paw"]'));
  const digest = page.getByRole('region', { name: 'Digest (Chinese)' });
  await expect(digest).toBeVisible({ timeout: 2_000 });
  await expect(page.locator('.reading-drum')).toHaveClass(/rolling/);
  await expect(page.locator('.reading-drum')).not.toHaveClass(/rolling/);
  await expect(dot).toHaveClass(/home/);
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
  await expect(cat).toHaveAttribute('data-action', 'hunt');
  await expect(page.locator('.period')).not.toHaveClass(/home/);
  await page.mouse.move(80, 200);
  await page.mouse.down();
  await expect(cat).toHaveAttribute('aria-expanded', 'true');
  await page.mouse.up();
  await expect(page.locator('.period')).toHaveClass(/home/);
  const menu = page.getByRole('navigation', { name: 'Main', exact: true });
  await menu.getByRole('link', { name: 'Series' }).click();
  await expect(page).toHaveURL(/\/series\/$/);
  const header = page.locator('.archive .the-top');
  await expect(header).toBeVisible();
  await header.locator('a[href="/"]').click();
  await expect(cat).toBeVisible();
  await expect(cat).toHaveAttribute('aria-expanded', 'false');
  await expect(header).toHaveCount(0);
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

  test('the Chinese drum and illustrated menu support keyboard navigation', async ({ page }) => {
    await page.goto('/zh/');
    const toggle = page.getByRole('button', { name: '显示文摘' });
    await toggle.press('Enter');
    const digest = page.getByRole('region', { name: '文摘' });
    await expect(digest).toBeVisible();
    await expect(digest.locator('h2 a')).toHaveAttribute('href', '/zh/periodics/');
    await expect(digest.locator('li a').first()).toHaveAttribute(
      'href',
      /^\/zh\/periodics\/digest-[^/]+\/$/,
    );
    const back = page.getByRole('button', { name: '显示系列' });
    await expect(back).toBeFocused();
    await back.press('Space');
    await expect(page.getByRole('region', { name: '系列' })).toBeVisible();
    await expect(toggle).toBeFocused();

    const cat = page.getByRole('button', { name: '打开导航' });
    await cat.press('Enter');
    const menu = page.getByRole('navigation', { name: '主导航', exact: true });
    await expect(menu.getByRole('link')).toHaveText(['文章', '系列', '关于']);
    for (const [label, path] of [
      ['文章', 'essays'],
      ['系列', 'series'],
      ['关于', 'about'],
    ]) {
      const link = menu.getByRole('link', { name: label, exact: true });
      await expect(link).toBeFocused();
      await expect(link).toHaveAttribute('href', `/zh/${path}/`);
      await page.keyboard.press('ArrowRight');
    }
    await page.keyboard.press('Escape');
    await expect(cat).toBeFocused();
    await expect(menu).toBeHidden();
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
