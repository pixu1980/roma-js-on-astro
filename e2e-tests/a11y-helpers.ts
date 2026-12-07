import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export type ColorSchemeChoice = 'light' | 'dark' | 'light dark';

export const COLOR_SCHEME_STORAGE_KEY = 'color-scheme';

/**
 * Pages that render a full document chrome (navbar + main + footer).
 * Cover both locales wherever the route exists.
 */
export const A11Y_PAGES = [
  { name: 'homepage-it', path: '/', lang: 'it' },
  { name: 'homepage-en', path: '/en', lang: 'en' },
  { name: 'about-it', path: '/it/about', lang: 'it' },
  { name: 'about-en', path: '/en/about', lang: 'en' },
  { name: 'upcoming-events-it', path: '/it/prossimi-eventi/', lang: 'it' },
  { name: 'upcoming-events-en', path: '/en/upcoming-events/', lang: 'en' },
  { name: 'past-events-it', path: '/it/eventi-passati/1/', lang: 'it' },
  { name: 'past-events-en', path: '/en/past-events/1/', lang: 'en' },
  {
    name: 'event-detail-it',
    path: '/it/eventi/2025-02-15-romajs-special-edition/',
    lang: 'it',
  },
  { name: 'blog-index', path: '/blog', lang: 'it' },
  { name: 'blog-categories', path: '/blog/category', lang: 'it' },
  { name: 'blog-category-meetup', path: '/blog/category/meetup', lang: 'it' },
  {
    name: 'blog-post',
    path: '/blog/post/2016-10-01-first-post',
    lang: 'it',
  },
] as const;

export async function applyColorScheme(page: Page, scheme: ColorSchemeChoice) {
  await page.emulateMedia({
    colorScheme: scheme === 'dark' ? 'dark' : 'light',
  });
  await page.addInitScript(
    ([key, value]) => {
      try {
        localStorage.setItem(key, value);
      } catch {
        /* private mode */
      }
    },
    [COLOR_SCHEME_STORAGE_KEY, scheme] as const
  );
}

export async function gotoPage(page: Page, path: string) {
  const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
  expect(response, `navigation to ${path}`).not.toBeNull();
  expect(
    response!.ok(),
    `${path} should return 2xx (got ${response!.status()})`
  ).toBeTruthy();
  await expect(page.locator('main')).toBeVisible();
}

function formatViolations(
  violations: Awaited<ReturnType<AxeBuilder['analyze']>>['violations']
) {
  return violations
    .map((violation) => {
      const nodes = violation.nodes
        .map((node) => `  - ${node.target.join(' ')}: ${node.failureSummary}`)
        .join('\n');
      return `${violation.id} (${violation.impact}): ${violation.help}\n${nodes}`;
    })
    .join('\n\n');
}

/**
 * Runs axe-core with WCAG 2.0/2.1 A+AA tags (includes color-contrast).
 * Third-party iframes (e.g. giscus comments) are excluded from the scan.
 */
export async function expectNoAxeViolations(
  page: Page,
  options?: { disableRules?: string[] }
) {
  let builder = new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .exclude('iframe');

  if (options?.disableRules?.length) {
    builder = builder.disableRules(options.disableRules);
  }

  const results = await builder.analyze();
  expect(results.violations, formatViolations(results.violations)).toEqual([]);
}
