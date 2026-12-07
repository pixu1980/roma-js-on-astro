import { test } from '@playwright/test';
import {
  A11Y_PAGES,
  applyColorScheme,
  expectNoAxeViolations,
  gotoPage,
} from './a11y-helpers';

/**
 * Site-wide accessibility gate: every public HTML page is scanned with
 * axe-core (WCAG 2.0/2.1 A+AA, including color-contrast) in both forced
 * light and dark color schemes.
 */
for (const pageDef of A11Y_PAGES) {
  test.describe(`a11y: ${pageDef.name}`, () => {
    for (const scheme of ['light', 'dark'] as const) {
      test(`axe WCAG AA (${scheme})`, async ({ page }, testInfo) => {
        await applyColorScheme(page, scheme);
        await gotoPage(page, pageDef.path);

        await page.screenshot({
          path: testInfo.outputPath(`${pageDef.name}-${scheme}.png`),
          fullPage: true,
        });

        await expectNoAxeViolations(page);
      });
    }
  });
}
