import { expect, test } from '@playwright/test';

const stockItems = Array.from({ length: 15 }, (_, index) => ({
  uuid: `stock-item-${index}`,
  drugUuid: `drug-${index}`,
  drugName: index === 0 ? 'Paracetamol 500mg' : `Stock Item ${String(index).padStart(2, '0')}`,
  conceptUuid: `concept-${index}`,
  conceptName: index === 0 ? 'Acetaminophen' : `Concept ${index}`,
  commonName: index === 0 ? 'Paracetamol' : `Common ${index}`,
  dispensingUnitName: 'Tablet',
  defaultStockOperationsUoMName: 'Box',
  isDrug: true,
  hasExpiration: true,
  voided: false,
}));

test('resets pagination to page 1 when searching stock items from page 2', async ({ page }) => {
  await page.route('**/ws/rest/v1/stockmanagement/stockitem?*', (route) => {
    const url = new URL(route.request().url());
    const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
    const startIndex = Number(url.searchParams.get('startIndex') ?? '0');
    const limit = Number(url.searchParams.get('limit') ?? '10');

    const matching = q
      ? stockItems.filter(
          (item) => item.drugName.toLowerCase().includes(q) || item.commonName.toLowerCase().includes(q),
        )
      : stockItems;

    const start = startIndex * limit;
    return route.fulfill({
      json: {
        results: matching.slice(start, start + limit),
        totalCount: matching.length,
        links: [],
      },
    });
  });

  await page.goto(`${process.env.E2E_BASE_URL.replace(/\/$/, '')}/spa/stock-management/items`);

  await expect(page.getByRole('button', { name: 'Paracetamol 500mg', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByRole('button', { name: 'Stock Item 10', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Paracetamol 500mg', exact: true })).toHaveCount(0);

  const searchRequestPromise = page.waitForRequest((request) => {
    if (!request.url().includes('/ws/rest/v1/stockmanagement/stockitem?')) {
      return false;
    }
    const url = new URL(request.url());
    return url.searchParams.get('q') === 'Paracetamol' && (url.searchParams.get('startIndex') ?? '0') === '0';
  });

  await page.getByRole('searchbox', { name: /filter table/i }).fill('Paracetamol');
  await searchRequestPromise;

  await expect(page.getByRole('button', { name: 'Paracetamol 500mg', exact: true })).toBeVisible();
  await expect(page.getByText('1–1 of 1 items')).toBeVisible();
  await expect(page.getByText('No stock items to display')).toHaveCount(0);
});
