import { expect, test } from '@playwright/test';

test.skip(!!process.env['E2E_BASE_URL'], 'Sizes differ behind another server.');

/** Uncompressed sizes, because the test server doesn't compress. */
test('the first page stays small and leaves the PDF library out', async ({ page }) => {
  const scripts = new Map<string, number>();
  page.on('response', async (response) => {
    if (response.request().resourceType() === 'script') {
      scripts.set(response.url(), (await response.body()).length);
    }
  });

  await page.goto('/report', { waitUntil: 'networkidle' });
  const firstPage = [...scripts.values()].reduce((sum, size) => sum + size, 0);
  expect(firstPage).toBeGreaterThan(0);
  expect(firstPage).toBeLessThan(420_000);

  // Another page may add its own code, but not the PDF library.
  await page.getByRole('link', { name: 'Case workspace' }).click();
  await page.locator('tbody a').first().click();
  await page.getByRole('heading', { name: 'Evidence check' }).waitFor();
  const largest = Math.max(...scripts.values());
  expect(largest).toBeLessThan(260_000);
});

test('nothing jumps around while the case list loads', async ({ page }) => {
  await page.addInitScript(() => {
    const target = window as unknown as { layoutShift: number };
    target.layoutShift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        target.layoutShift += (entry as unknown as { value: number }).value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('/cases');
  await page.locator('tbody a').first().waitFor();
  await page.waitForTimeout(300);

  const shift = await page.evaluate(
    () => (window as unknown as { layoutShift: number }).layoutShift,
  );
  expect(shift).toBeLessThan(0.1);
});
