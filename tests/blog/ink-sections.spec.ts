import { expect, test } from '@playwright/test';

test.use({ baseURL: process.env.BLOG_BASE_URL ?? 'http://localhost:3003' });

const currentIssue = '/zh/periodics/digest-017/';

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ contentType: 'text/css', body: '' }),
  );
  await page.route('https://static.cloudflareinsights.com/**', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: '' }),
  );
});

for (const section of ['series', 'periodics', 'about']) {
  test(`${section} switches editions without losing the section or its home link`, async ({
    page,
  }) => {
    await page.goto(`/${section}/`);
    for (const zh of [false, true]) {
      await page.setViewportSize(zh ? { width: 390, height: 844 } : { width: 1440, height: 900 });
      const home = zh ? '/zh/' : '/';
      const other = zh ? '/' : '/zh/';
      const archive = page.locator('.ink-reader .archive');
      await expect(page).toHaveURL(`${home}${section}/`);
      await expect(page.locator('html')).toHaveAttribute('lang', zh ? 'zh' : 'en');
      await expect(page.locator('main')).toHaveCount(1);
      await expect(page.locator('nav[aria-label="Main navigation"]')).toHaveCount(0);
      await expect(archive.locator('h1')).toBeVisible();
      await expect(archive.locator('.home-link')).toHaveAttribute('href', home);
      const swap = archive.locator('.page-lang');
      await expect(swap).toHaveAttribute('href', `${other}${section}/`);
      await swap.click();
    }
    await expect(page).toHaveURL(`/${section}/`);
  });
}

for (const lang of ['en', 'zh']) {
  const zh = lang === 'zh';
  const base = zh ? '/zh/' : '/';

  test(`${lang} series links to both local reading lists`, async ({ page }) => {
    await page.goto(base + 'series/');
    for (const slug of ['econ-100', 'vision-100']) {
      const path = `${base}series/${slug}${zh ? '-zh' : ''}/`;
      const link = page.locator(`.archive a.work[href="${path}"]`);
      await expect(link).toBeVisible();
      expect(
        await link.evaluate(
          (title) =>
            getComputedStyle(title).fontFamily ===
            getComputedStyle(title.parentElement!).fontFamily,
        ),
      ).toBe(true);
    }
  });

  test(`${lang} paper map keeps its decade filter in the table`, async ({ page }) => {
    await page.setViewportSize(zh ? { width: 390, height: 844 } : { width: 1440, height: 900 });
    const path = zh ? '/zh/series/econ-100-zh/' : '/series/vision-100/';
    await page.goto(base + 'series/');
    await page.locator(`.archive a.work[href="${path}"]`).click();
    await expect(page).toHaveURL(path);
    await expect(page.locator('h1')).toHaveCount(1);

    // The static SVG is visible before the reader has attached its keyboard handlers.
    const map = page.locator('.ink-series.ready .timeline-map');
    const papers = map.locator('.timeline-node');
    const total = zh ? 104 : 100;
    const earliest = zh ? 4 : 2;
    await expect(papers).toHaveCount(total);
    await map.locator('.period-labels [role="button"]').first().press('Enter');
    await expect(papers).toHaveCount(earliest);
    await map.getByRole('button', { name: zh ? '表格' : 'Table', exact: true }).click();
    const years = map.locator('tbody [data-column="year"]');
    const decade = zh ? /^196\d$/ : /^195\d$/;
    await expect(years).toHaveText(Array.from({ length: earliest }, () => decade));
    await expect(map.locator('tbody [data-column="title"]').first()).toBeInViewport();

    const clear = map.getByRole('button', { name: zh ? '清除筛选' : 'Clear filters' });
    await clear.click();
    await expect(years).toHaveCount(10);
    await expect(clear).toHaveCount(0);
    await map.getByRole('button', { name: zh ? '图谱' : 'Map', exact: true }).click();
    await expect(papers).toHaveCount(total);
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    expect(fits).toBe(true);
  });

  test(`${lang} digest catalogue links only to the 17 published Chinese issues`, async ({
    page,
  }) => {
    await page.goto(base + 'periodics/');
    const links = page.locator('.archive a.work');
    const expected = Array.from(
      { length: 17 },
      (_, i) => `/zh/periodics/digest-${String(i + 1).padStart(3, '0')}/`,
    );
    const paths = await links.evaluateAll((rows) => rows.map((row) => row.getAttribute('href')));
    expect(paths.sort()).toEqual(expected);
  });

  test(`${lang} About shows attempts without repeating the full résumé`, async ({ page }) => {
    await page.goto(base + 'about/');
    await expect(page.locator('#resume-heading, #work, #education, #publications')).toHaveCount(0);
    const failures = page.locator('#failures');
    const visible = failures.locator('.attempt:visible');
    await expect(visible).toHaveCount(1);
    await expect(visible).toContainText('OpenAI');
    await expect(visible).toContainText('2024');
    await expect(visible).toContainText('2026');

    const picks = failures.getByRole('radio');
    await expect(picks).toHaveCount(36);
    await expect(failures.locator('.address')).toHaveCount(6);
    await expect(failures.locator('.seal')).toHaveCount(5);
    await expect(failures.locator('.clip')).toHaveCount(4);
    await expect(failures.locator('.airmail')).toHaveCount(8);
    const silent = failures.locator('[data-decision="silent"] .letter-pick');
    await silent.click();
    await expect(visible).toContainText('Google');
    await expect(visible).toContainText('2015');
    await expect(visible).toContainText(zh ? '没了下文' : 'never heard back');
    await failures.locator('.letter-pick').first().click();
    await expect(visible).toContainText('Catalyst.app');
    await picks.first().press('ArrowRight');
    await expect(visible).toContainText('Cursor');
    const essay = `${base}essays/your-own-rejection-letter${zh ? '-zh' : ''}/`;
    await expect(visible.locator('a')).toHaveAttribute('href', essay);
    const all = failures.getByRole('checkbox');
    await all.press('Space');
    await expect(visible).toHaveCount(36);
    await all.press('Space');
    await expect(visible).toHaveCount(1);
    await expect(visible).toContainText('Cursor');
  });

  test(`${lang} About gives a short research overview and links to the full publication record`, async ({
    page,
  }) => {
    await page.setViewportSize(zh ? { width: 390, height: 844 } : { width: 1440, height: 900 });
    await page.goto(base + 'about/#academia');
    const research = page.locator('#academia');
    await expect(research.getByRole('heading', { level: 2 })).toHaveText(
      zh ? '做研究的那些年' : 'My past life as a researcher',
    );
    const bio = research.locator('p');
    await expect(bio).toHaveCount(1);
    await expect(bio).toContainText(zh ? '认知心理学' : 'cognitive psychologist');
    await expect(bio).toContainText(zh ? '记忆' : 'memory');
    await expect(bio).toContainText(zh ? '规律' : 'patterns');
    await expect(bio).toContainText(zh ? '判断' : 'decisions');
    const topics = research.locator('.research-topics span');
    await expect(topics).toHaveText(
      zh ? ['知觉学习', '视觉记忆与注意'] : ['Perceptual learning', 'Visual memory and attention'],
    );
    const timeline = research.getByRole('list', {
      name: zh ? '研究经历时间线' : 'Research milestones',
    });
    const stages = timeline.getByRole('listitem');
    await expect(stages).toHaveCount(3);
    await expect(timeline.locator('time')).toHaveText(['2008', '2013', '2018']);
    await expect(stages.last()).toContainText(zh ? '空间表征' : 'Spatial representation');
    await expect(stages.last()).toContainText(zh ? '博士' : 'PhD');
    await expect(stages.last()).toHaveAttribute('title', zh ? /霍普金斯/ : /Johns Hopkins/);
    await expect(research.locator('.research-trail')).toBeInViewport({ ratio: 1 });
    await expect(research.locator('button')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /LinkedIn/ })).toHaveCount(0);
    await expect(bio.getByRole('link', { name: 'Google Scholar' })).toHaveAttribute(
      'href',
      'https://scholar.google.com/citations?user=94Xx9u0AAAAJ',
    );
  });

  test(`${lang} About fits the illustrated timeline on a narrow screen`, async ({ page }) => {
    for (const width of [320, 480]) {
      await page.setViewportSize({ width, height: 690 });
      await page.goto(base + 'about/#academia');
      const trail = page.locator('#academia .research-trail');
      await expect(trail).toBeInViewport({ ratio: 1 });
      expect(await trail.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      const dates = await trail.locator('time').evaluateAll((nodes) =>
        nodes.map((node) => node.getBoundingClientRect().top),
      );
      expect(new Set(dates).size).toBe(1);
    }
  });
}

test('Digest 017 keeps its entries, chapter navigation and link back to the catalogue', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/periodics/');
  await page.locator(`.archive a.work[href="${currentIssue}"]`).click();
  await expect(page).toHaveURL(currentIssue);
  await expect(page.locator('.title h1')).toContainText('Digest 017');
  await expect(page.locator('.title time')).toHaveAttribute('datetime', '2021-01-15');
  await expect(page.locator('#essay .digest-note')).toHaveCount(13);
  await page.locator('#more').click();
  await page.locator('#tocButton').click();
  await page.locator('#contents nav a').filter({ hasText: '网络学习' }).click();
  await expect(page.locator('#essay h2').filter({ hasText: '网络学习' })).toBeInViewport();
  const index = page.locator('footer a.index');
  await expect(index).toHaveAttribute('href', '/zh/periodics/');
  await index.click();
  await expect(page).toHaveURL('/zh/periodics/');
  await expect(page.locator(`.archive a.work[href="${currentIssue}"]`)).toBeVisible();
});

test.describe('Static export without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('a mobile reader can open the Cursor essay from the failures archive', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/zh/about/');
    await expect(page.locator('a[href*="scholar.google"]:visible').first()).toBeVisible();
    await expect(page.locator('#academia')).toContainText('认知心理学');
    await page.locator('#failures .letter-pick').nth(1).click();
    const attempt = page.locator('#failures .attempt:visible');
    await expect(attempt).toContainText('Cursor');
    await attempt.locator('a').click();
    await expect(page).toHaveURL('/zh/essays/your-own-rejection-letter-zh/');
    await expect(page.locator('.title h1')).toContainText('别再给自己写拒信');
  });

  test('the old English issue URL refreshes to the Chinese original', async ({ page }) => {
    await page.goto('/periodics/digest-017/');
    await expect(page).toHaveURL(currentIssue);
    await expect(page.locator('.title h1')).toContainText('Digest 017');
    await expect(page.locator('#essay .digest-note').last()).toBeVisible();
  });
});
