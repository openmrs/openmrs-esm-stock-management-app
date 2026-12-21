import React from 'react';
import dayjs from 'dayjs';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { restBaseUrl, useConfig } from '@openmrs/esm-framework';
import { useHandleMutate } from '../utils';
import { useDisposalList } from './useDisposalList';
import { useStockInventory } from './stock-home-inventory-expiry.resource';
import { useStockInventoryItems } from './stock-home-inventory-items.resource';
import StockManagementMetrics from './stock-home-metrics.component';

// These tests cover a user who can read every Overview figure
vi.mock('./useOverviewReadScopes', () => ({
  stockManagementSessionUrl: '/ws/rest/v1/stockmanagement/session',
  useOverviewReadScopes: () => ({
    canReadInventory: true,
    canReadReceipts: true,
    canReadIssues: true,
    canReadDisposals: true,
    isLoading: false,
    error: undefined,
  }),
}));
vi.mock('../utils', () => ({ useHandleMutate: vi.fn() }));
vi.mock('./useDisposalList', () => ({ useDisposalList: vi.fn() }));
vi.mock('./stock-home-inventory-expiry.resource', () => ({ useStockInventory: vi.fn() }));
vi.mock('./stock-home-inventory-items.resource', () => ({ useStockInventoryItems: vi.fn() }));

const mutate = vi.fn();
const failure = new Error('Service Unavailable');
const paracetamol = { uuid: 'item-1', drugName: 'Paracetamol', hasExpiration: true, expiryNotice: 180 };
const expiringRow = {
  stockItemUuid: paracetamol.uuid,
  stockBatchUuid: 'batch-1',
  batchNumber: 'B1',
  itemName: 'Paracetamol',
  hasExpiration: true,
  expiryNotice: 180,
  quantity: 10,
  quantityFactor: 1,
  expiration: dayjs().add(30, 'day').toDate(),
};

type Errors = { inventory?: Error; items?: Error; disposals?: Error };
type Loading = { inventory?: boolean; disposals?: boolean };

const setup = (errors: Errors = {}, loading: Loading = {}) => {
  vi.mocked(useConfig).mockReturnValue({
    disposalExpiredReasonUuid: 'expired-reason-uuid',
    disposalPoorQualityReasonUuid: 'poor-quality-reason-uuid',
  });
  vi.mocked(useHandleMutate).mockReturnValue(mutate);
  vi.mocked(useStockInventory).mockReturnValue({
    items: loading.inventory ? [] : [expiringRow],
    isLoading: Boolean(loading.inventory),
    error: errors.inventory,
  } as unknown as ReturnType<typeof useStockInventory>);
  vi.mocked(useStockInventoryItems).mockReturnValue({
    items: [paracetamol],
    isLoading: false,
    error: errors.items,
  } as unknown as ReturnType<typeof useStockInventoryItems>);
  vi.mocked(useDisposalList).mockReturnValue({
    items: [],
    isLoading: Boolean(loading.disposals),
    error: errors.disposals,
  } as unknown as ReturnType<typeof useDisposalList>);
  render(<StockManagementMetrics />);
};

// Each tile has labels of its own: "Within 180 days" (Expiring), "Understocked items" (Out of stock) and "Expired" (Disposed).
const expectTiles = ({
  expiring,
  outOfStock,
  disposed,
}: {
  expiring: boolean;
  outOfStock: boolean;
  disposed: boolean;
}) => {
  const shown = (visible: boolean, label: string) =>
    visible
      ? expect(screen.getByText(label)).toBeInTheDocument()
      : expect(screen.queryByText(label)).not.toBeInTheDocument();
  shown(expiring, 'Within 180 days');
  shown(outOfStock, 'Understocked items');
  shown(disposed, 'Expired');
};

describe('StockManagementMetrics', () => {
  it("shows each tile's counts when everything loads", () => {
    setup();

    expectTiles({ expiring: true, outOfStock: true, disposed: true });
    expect(screen.queryByText("Couldn't load")).not.toBeInTheDocument();
  });

  it('shows errors on Expiring stock and Out of stock when inventory fails to load, keeping Disposed stock', async () => {
    setup({ inventory: failure });

    expect(screen.getAllByText("Couldn't load")).toHaveLength(2);
    expectTiles({ expiring: false, outOfStock: false, disposed: true });

    await userEvent.click(screen.getAllByRole('button', { name: 'Try again' })[0]);
    expect(mutate).toHaveBeenCalledWith(`${restBaseUrl}/stockmanagement/stockitem`);
    expect(mutate).toHaveBeenCalledTimes(1);
  });

  it('shows errors on Expiring stock and Out of stock when stock items fail to load', async () => {
    setup({ items: failure });

    expect(screen.getAllByText("Couldn't load")).toHaveLength(2);
    expectTiles({ expiring: false, outOfStock: false, disposed: true });

    await userEvent.click(screen.getAllByRole('button', { name: 'Try again' })[1]);
    expect(mutate).toHaveBeenCalledWith(`${restBaseUrl}/stockmanagement/stockitem`);
  });

  it('shows an error on the Disposed stock tile only when the operations fail to load', async () => {
    setup({ disposals: failure });

    expect(screen.getAllByText("Couldn't load")).toHaveLength(1);
    expectTiles({ expiring: true, outOfStock: true, disposed: false });

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(mutate).toHaveBeenCalledWith(`${restBaseUrl}/stockmanagement/stockoperation`);
  });

  it('shows Expiring stock and Out of stock as loading until the inventory balances arrive', () => {
    setup({}, { inventory: true });

    expect(screen.getAllByText('Loading')).toHaveLength(2);
    expectTiles({ expiring: false, outOfStock: false, disposed: true });
  });

  it('shows Disposed stock as loading until the operations arrive', () => {
    setup({}, { disposals: true });

    expect(screen.getAllByText('Loading')).toHaveLength(1);
    expectTiles({ expiring: true, outOfStock: true, disposed: false });
  });

  it('keeps the error and Try again on a tile when Escape is pressed', async () => {
    setup({ disposals: failure });

    screen.getByRole('button', { name: 'Try again' }).focus();
    await userEvent.keyboard('{Escape}');

    expect(screen.getAllByText("Couldn't load")).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
