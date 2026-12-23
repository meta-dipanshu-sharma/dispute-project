import { expect, test } from '@playwright/test';

import { expectAccessible } from './accessibility';

const SAMPLES = '../samples';

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toLocaleDateString('sv-SE');
}

test('a returned item goes from report to accepted claim', async ({ page }) => {
  await test.step('the customer reports the problem', async () => {
    await page.goto('/');
    // Check the finished page, not one that is still filling in.
    await expect(page.getByRole('button', { name: /Trail running shoes/ })).toBeVisible();
    await expectAccessible(page);
    await page.getByRole('button', { name: /Trail running shoes/ }).click();
    await page.getByLabel('Date you sent it back').fill(daysAgo(9));
    await page.getByLabel('What happened?').fill('I sent the shoes back but I am still billed.');
    await page
      .getByLabel('Choose files')
      .setInputFiles([`${SAMPLES}/1-return-receipt.pdf`, `${SAMPLES}/2-delivery-confirmation.pdf`]);
    await page.getByRole('button', { name: 'Report problem and pause invoice' }).click();
    await expect(page.getByRole('heading', { name: /Your case RS-/ })).toBeFocused();
    await expect(page.getByText('Your invoice is paused.')).toBeVisible();
    await expectAccessible(page);
  });
  const customerPage = page.url();
  const reference = (await page.getByRole('heading', { level: 1 }).innerText()).slice(-9);

  await test.step('the case worker sees what is missing', async () => {
    await page.getByRole('link', { name: 'Case workspace' }).click();
    await page.getByLabel('Search').fill(reference.toLowerCase());
    await expect(page.getByText('1 case, sorted by deadline')).toBeVisible();
    await expectAccessible(page);
    await page.getByRole('link', { name: reference }).click();
    // The check starts by itself and shows its steps while it runs.
    await expect(page.getByText('Checking…')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Writing a draft reply' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Check again' })).toBeVisible();
    const refund = page.getByRole('listitem').filter({ hasText: 'Merchant confirmed the refund' });
    await expect(refund.getByText('Missing', { exact: true })).toBeVisible();
    await expectAccessible(page);
  });

  await test.step('a finding opens its source with the quote marked', async () => {
    const source = page.getByRole('button', { name: /Show in 1-return-receipt.pdf/ });
    await source.click();
    const viewer = page.getByRole('region', { name: '1-return-receipt.pdf' });
    await expect(viewer.getByRole('heading')).toBeFocused();
    await expect(viewer.locator('.pdf-quote').first()).toBeVisible();
    // The mark has to lie on the quote, which is about a fifth down the page in this file.
    const mark = await viewer.locator('.pdf-quote').first().boundingBox();
    const paper = await viewer.locator('canvas').boundingBox();
    const position = ((mark?.y ?? 0) - (paper?.y ?? 0)) / (paper?.height ?? 1);
    expect(position).toBeGreaterThan(0.15);
    expect(position).toBeLessThan(0.3);
    await expectAccessible(page);
    await viewer.getByRole('button', { name: 'Close' }).click();
    await expect(source).toBeFocused();
  });

  await test.step('new evidence updates the check and the draft', async () => {
    await page
      .getByLabel('Add merchant documents')
      .setInputFiles(`${SAMPLES}/3-refund-confirmation.pdf`);
    await page.getByRole('button', { name: 'Upload' }).click();
    await expect(page.getByRole('heading', { name: 'Suggestion: Accept the claim' })).toBeVisible();
    await expect(page.getByLabel('Reply to the customer')).toHaveValue(/approved a refund/);
  });

  await test.step('a person decides', async () => {
    const send = page.getByRole('button', { name: 'Send reply and save decision' });
    await expect(send).toBeDisabled();
    await expect(send).toHaveAccessibleDescription('Choose a decision.');
    await page.getByRole('radio', { name: /Accept the claim/ }).check();
    await expect(send).toBeEnabled();
    const reply = page.getByLabel('Reply to the customer');
    await reply.fill(`${await reply.inputValue()}\n\nThank you for your patience.`);
    await page.getByText("Compare with the assistant's draft").click();
    await expect(page.locator('ins')).toContainText('Thank you for your patience.');
    await expectAccessible(page);
    await send.click();
    await expect(page.getByText("Followed the assistant's suggestion and edited")).toBeVisible();
    await expectAccessible(page);
  });

  await test.step('the customer reads the answer', async () => {
    await page.goto(customerPage);
    await expect(page.getByText('Your claim was accepted.')).toBeVisible();
    await expect(page.getByText('Thank you for your patience.')).toBeVisible();
  });
});

test('a check can be cancelled and started again', async ({ page }) => {
  await page.goto('/cases');
  await page.locator('tbody a').first().click();
  await page.getByRole('button', { name: 'Cancel the check' }).click();
  await expect(page.getByText('You cancelled the check.')).toBeVisible();

  await page.getByRole('button', { name: 'Check the evidence' }).click();
  await expect(page.getByRole('heading', { name: /^Suggestion:/ })).toBeVisible();
});

test('the case list keeps its state in the address', async ({ page }) => {
  await page.goto('/cases');
  await page.getByRole('button', { name: 'Amount' }).click();
  await page.getByRole('button', { name: 'Amount' }).click();
  await expect(page.getByRole('columnheader', { name: 'Amount' })).toHaveAttribute(
    'aria-sort',
    'descending',
  );
  await page.getByLabel('Shop').selectOption('Lumen Living');
  await page.getByLabel('Search').fill('floor');
  await expect(page).toHaveURL(/sort=-amount&merchant=Lumen%20Living&search=floor/);
  const summary = await page.getByText(/cases?, sorted by amount, descending/i).innerText();

  await page.reload();
  await expect(page.getByText(summary)).toBeVisible();
  await expect(page.getByLabel('Search')).toHaveValue('floor');

  await page.getByLabel('Search').fill('nothing like this');
  await page.getByRole('button', { name: 'Clear search and shop' }).click();
  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await page.goBack();
  await expect(page.getByText('Page 1 of 2')).toBeVisible();
});

test('mistakes in the report are explained where they happen', async ({ page }) => {
  await page.goto('/report');
  const report = page.getByRole('button', { name: 'Report problem and pause invoice' });
  await expect(report).toBeDisabled();
  await expect(report).toHaveAccessibleDescription(/ORD-10482/);

  await page.getByLabel('Order number').fill('10482');
  await page.getByLabel('Email address').focus();
  await expect(page.getByLabel('Order number')).toHaveAccessibleDescription(/ORD-10482/);
  await expectAccessible(page);

  await page.getByRole('button', { name: /Desk lamp/ }).click();
  await page.getByLabel('Email address').fill('someone@example.com');
  await page.getByLabel('Date you sent it back').fill(daysAgo(3));
  await page.getByLabel('What happened?').fill('The lamp is on its way back.');
  await report.click();
  await expect(page.getByRole('alert').filter({ hasText: "couldn't find an order" })).toBeVisible();
});

test('the app speaks German and remembers it', async ({ page }) => {
  await page.goto('/cases');
  await page.getByRole('button', { name: 'Deutsch' }).click();
  await expect(page.getByRole('heading', { name: 'Fallbearbeitung' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.locator('tbody .amount').first()).toHaveText(/\d+,\d\d\s€/);
  await expectAccessible(page);

  await page.goto('/report');
  await expect(
    page.getByRole('button', { name: 'Problem melden und Rechnung pausieren' }),
  ).toBeDisabled();
  await page.getByLabel('Was ist passiert?').focus();
  await page.getByLabel('Was ist passiert?').blur();
  await expect(page.getByText('Beschreiben Sie, was passiert ist.')).toBeVisible();
  await expectAccessible(page);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`pages work on a phone in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 740 });
    for (const path of ['/report', '/cases?show=closed']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectAccessible(page);
      const overflows = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflows).toBe(false);
    }
  });
}
