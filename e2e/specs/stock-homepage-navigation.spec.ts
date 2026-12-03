import { expect, test } from '@playwright/test';

test('opens the daily stock views from the homepage left navigation', async ({ page }) => {
  await page.goto(`${process.env.E2E_BASE_URL.replace(/\/$/, '')}/spa/home`);
  const nav = page.getByRole('navigation', { name: 'Left navigation' });
  await nav.getByRole('link', { name: 'Stock management', exact: true }).click();

  await expect(page).toHaveURL(/\/spa\/stock-management\/?$/);
  await expect(page.getByRole('heading', { name: 'Inventory alerts' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Overview', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: /^(Sources|User role scopes)$/ })).toHaveCount(0);

  for (const [label, heading] of [
    ['Operations', 'Stock operations to track movement of stock.'],
    ['Items', 'Drugs and other stock items managed by the system.'],
    ['Reports', 'List of reports requested by users.'],
  ]) {
    await nav.getByRole('link', { name: label, exact: true }).click();
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }
});

test('opens stock configuration from the System Administration card', async ({ page }) => {
  await page.goto(`${process.env.E2E_BASE_URL.replace(/\/$/, '')}/spa/system-administration`);
  await page.getByRole('link', { name: /Stock configuration/ }).click();

  await expect(page).toHaveURL(/\/spa\/stock-management\/configuration\/?$/);
  const nav = page.getByRole('navigation', { name: 'Left navigation' });
  await expect(nav.getByRole('link', { name: 'Sources', exact: true })).toHaveAttribute('aria-current', 'page');
});
