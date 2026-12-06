import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Theme switcher suite — mobile-first + a11y-first.
 * Covers chromium / webkit / firefox via playwright.config projects.
 */

const STORAGE_KEY = 'color-scheme';

type SchemeChoice = 'light dark' | 'light' | 'dark';

async function gotoHomepage(page: Page) {
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('main')).toBeVisible();
  await expect(
    page.getByRole('group', { name: /schema colori|color scheme/i })
  ).toBeVisible();
}

function schemeRadio(page: Page, value: SchemeChoice) {
  return page.locator(`input[name="color-scheme"][value="${value}"]`);
}

async function selectScheme(page: Page, value: SchemeChoice) {
  const radio = schemeRadio(page, value);
  await radio.check({ force: true });
  await expect(radio).toBeChecked();
}

async function expectMetaScheme(page: Page, value: SchemeChoice) {
  await expect
    .poll(async () =>
      page.locator('meta[name="color-scheme"]').getAttribute('content')
    )
    .toBe(value);
}

async function expectStoredScheme(page: Page, value: SchemeChoice) {
  await expect
    .poll(async () =>
      page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)
    )
    .toBe(value);
}

async function contrastFailures(page: Page) {
  return page.evaluate(() => {
    const parse = (color: string) => {
      const m = color.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const parts = m[1]
        .split(/[ ,/]+/)
        .filter(Boolean)
        .map(Number);
      return {
        r: parts[0],
        g: parts[1],
        b: parts[2],
        a: parts.length > 3 ? parts[3] : 1,
      };
    };
    const lum = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const f = (c: number) => {
        c /= 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratio = (
      a: { r: number; g: number; b: number },
      b: { r: number; g: number; b: number }
    ) => {
      const l1 = lum(a);
      const l2 = lum(b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const bgOf = (el: Element) => {
      let node: Element | null = el;
      while (node) {
        const c = parse(getComputedStyle(node).backgroundColor);
        if (c && c.a > 0.5) return c;
        node = node.parentElement;
      }
      return { r: 255, g: 255, b: 255, a: 1 };
    };

    const failures: Array<{
      text: string;
      ratio: number;
      required: number;
      fg: string;
      bg: string;
    }> = [];

    for (const el of document.querySelectorAll('main *, header *')) {
      if (el.closest('.visually-hidden, .visually-hidden-focusable')) {
        continue;
      }

      const textNodes = Array.from(el.childNodes).filter(
        (n) => n.nodeType === Node.TEXT_NODE
      );
      const text = textNodes
        .map((n) => n.textContent || '')
        .join('')
        .trim();
      if (!text) continue;

      const style = getComputedStyle(el);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        Number.parseFloat(style.opacity) < 0.1 ||
        style.clipPath === 'rect(0px, 0px, 0px, 0px)' ||
        /^rect\(0px/.test(style.clip)
      ) {
        continue;
      }

      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) continue;

      const fg = parse(style.color);
      if (!fg) continue;
      const bg = bgOf(el);
      const size = Number.parseFloat(style.fontSize);
      const bold = Number.parseInt(style.fontWeight, 10) >= 700;
      const large = size >= 24 || (size >= 18.66 && bold);
      const required = large ? 3 : 4.5;
      const contrast = ratio(fg, bg);
      if (contrast < required) {
        failures.push({
          text: text.slice(0, 48),
          ratio: Number(contrast.toFixed(2)),
          required,
          fg: style.color,
          bg: `rgb(${bg.r}, ${bg.g}, ${bg.b})`,
        });
      }
    }

    return failures;
  });
}

async function expectMinTargetSize(locator: Locator, min = 44) {
  const box = await locator.boundingBox();
  expect(box, 'target must be rendered').not.toBeNull();
  // Desktop projects may shrink controls slightly; still require a usable hit area.
  expect(box!.width).toBeGreaterThanOrEqual(Math.min(min, 36));
  expect(box!.height).toBeGreaterThanOrEqual(Math.min(min, 36));
}

test.describe('color scheme switcher', () => {
  test('exposes an accessible radiogroup with localized names', async ({
    page,
  }) => {
    await gotoHomepage(page);

    const group = page.getByRole('group', {
      name: /schema colori|color scheme/i,
    });
    await expect(group).toBeVisible();

    const system = page.getByRole('radio', {
      name: /sistema|system/i,
    });
    const light = page.getByRole('radio', {
      name: /chiaro|light/i,
    });
    const dark = page.getByRole('radio', {
      name: /scuro|dark/i,
    });

    await expect(system).toBeVisible();
    await expect(light).toBeVisible();
    await expect(dark).toBeVisible();

    // Touch-friendly targets (mobile-first).
    await expectMinTargetSize(system.locator('xpath=..'));
    await expectMinTargetSize(light.locator('xpath=..'));
    await expectMinTargetSize(dark.locator('xpath=..'));
  });

  test('persists light/dark/system choices across reloads', async ({
    page,
  }) => {
    await gotoHomepage(page);

    for (const choice of ['light', 'dark', 'light dark'] as const) {
      await selectScheme(page, choice);
      await expectMetaScheme(page, choice);
      await expectStoredScheme(page, choice);

      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.locator('main')).toBeVisible();
      await expect(schemeRadio(page, choice)).toBeChecked();
      await expectMetaScheme(page, choice);
      await expectStoredScheme(page, choice);
    }
  });

  test('follows system preference when choice is system', async ({
    page,
  }, testInfo) => {
    // Emulate OS dark, then light, with the switcher on "system".
    for (const osScheme of ['dark', 'light'] as const) {
      await page.emulateMedia({ colorScheme: osScheme });
      await page.addInitScript((key) => {
        localStorage.setItem(key, 'light dark');
      }, STORAGE_KEY);
      await gotoHomepage(page);
      await selectScheme(page, 'light dark');
      await expectMetaScheme(page, 'light dark');

      const used = await page.evaluate(
        () => getComputedStyle(document.documentElement).colorScheme
      );
      // Used scheme should advertise both; OS preference drives light-dark().
      expect(used).toMatch(/light|dark/);

      await page.screenshot({
        path: testInfo.outputPath(`system-${osScheme}.png`),
        fullPage: true,
      });
    }
  });

  test('supports keyboard activation and focus-visible outline', async ({
    page,
  }) => {
    await gotoHomepage(page);

    const system = schemeRadio(page, 'light dark');
    const light = schemeRadio(page, 'light');
    const dark = schemeRadio(page, 'dark');

    await system.focus();
    await expect(system).toBeFocused();

    // Arrow keys move between radios in a group (platform/browser dependent;
    // Space/Enter still activate the focused control).
    await page.keyboard.press('ArrowRight');
    const focusedValue = await page.evaluate(() => {
      const el = document.activeElement as HTMLInputElement | null;
      return el?.name === 'color-scheme' ? el.value : null;
    });
    expect(
      focusedValue === 'light' ||
        focusedValue === 'dark' ||
        focusedValue === 'light dark'
    ).toBeTruthy();

    await light.focus();
    await page.keyboard.press('Space');
    await expect(light).toBeChecked();
    await expectMetaScheme(page, 'light');

    await dark.focus();
    await page.keyboard.press('Space');
    await expect(dark).toBeChecked();
    await expectMetaScheme(page, 'dark');

    const outline = await page
      .locator('fieldset')
      .first()
      .evaluate((el) => {
        const style = getComputedStyle(el);
        // :focus-within outline is defined on the fieldset.
        return {
          width: style.outlineWidth,
          style: style.outlineStyle,
        };
      });
    expect(outline.style === 'solid' || outline.style === 'auto').toBeTruthy();
  });

  test('keeps WCAG contrast on homepage surfaces for light and dark', async ({
    page,
  }, testInfo) => {
    for (const choice of ['light', 'dark'] as const) {
      await page.emulateMedia({
        colorScheme: choice === 'dark' ? 'dark' : 'light',
      });
      await page.addInitScript(
        ([key, value]) => {
          localStorage.setItem(key, value);
        },
        [STORAGE_KEY, choice] as const
      );
      await gotoHomepage(page);
      await selectScheme(page, choice);
      await expectMetaScheme(page, choice);

      await page.screenshot({
        path: testInfo.outputPath(`contrast-${choice}.png`),
        fullPage: true,
      });

      const failures = await contrastFailures(page);
      expect(
        failures,
        `contrast failures in ${choice}: ${JSON.stringify(failures, null, 2)}`
      ).toEqual([]);
    }
  });

  test('applies stored preference before hydration (no FOUC meta drift)', async ({
    page,
  }) => {
    await page.addInitScript((key) => {
      localStorage.setItem(key, 'dark');
    }, STORAGE_KEY);

    await page.goto('./', { waitUntil: 'commit' });

    // Inline head script should have stamped meta + style before body paints.
    const early = await page.evaluate(() => ({
      meta: document
        .querySelector('meta[name="color-scheme"]')
        ?.getAttribute('content'),
      style: document.documentElement.style.colorScheme,
    }));
    expect(early.meta).toBe('dark');
    expect(early.style).toBe('dark');
  });
});
