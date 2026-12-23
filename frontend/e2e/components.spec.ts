import { expect, test } from '@playwright/test';

import { expectAccessible } from './accessibility';

const STORYBOOK = 'http://localhost:6300';

interface StoryIndex {
  readonly entries: Record<string, { readonly id: string; readonly type: 'story' | 'docs' }>;
}

test.skip(!!process.env['E2E_BASE_URL'], 'Storybook only runs next to the development setup.');

test('every component example renders and is accessible', async ({ page, request }) => {
  const index = (await (await request.get(`${STORYBOOK}/index.json`)).json()) as StoryIndex;
  const stories = Object.values(index.entries).filter(({ type }) => type === 'story');
  expect(stories.length).toBeGreaterThan(10);

  for (const { id } of stories) {
    await test.step(id, async () => {
      await page.goto(`${STORYBOOK}/iframe.html?id=${id}&viewMode=story`);
      await expect(page.locator('#storybook-root > *').first()).toBeVisible();
      await expect(page.locator('.sb-errordisplay')).toBeHidden();
      await expectAccessible(page);
    });
  }
});
