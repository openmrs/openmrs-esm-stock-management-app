import React from 'react';
import dayjs from 'dayjs';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { restBaseUrl } from '@openmrs/esm-framework';
import { useHandleMutate } from '../utils';
import { useStockInventory } from './stock-home-inventory-expiry.resource';
import StockHomeInventoryCard from './stock-home-inventory-card.component';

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
vi.mock('./stock-home-inventory-expiry.resource', () => ({ useStockInventory: vi.fn() }));

const mutate = vi.fn();
const failure = new Error('Service Unavailable');

const row = ({
  batchNumber,
  expiresInDays,
  itemName = 'Paracetamol 500mg',
  expiryNotice = 30,
}: {
  batchNumber: string;
  expiresInDays: number;
  itemName?: string;
  expiryNotice?: number;
}) => ({
  stockItemUuid: `item-${batchNumber}`,
  stockBatchUuid: `batch-${batchNumber}`,
  partyUuid: 'party',
  partyName: 'Main Pharmacy',
  batchNumber,
  quantity: 20,
  quantityUoM: 'Tablet',
  quantityFactor: 1,
  expiration: dayjs().add(expiresInDays, 'day').toDate(),
  itemName,
  hasExpiration: true,
  expiryNotice,
  reorderLevel: 10,
  reorderLevelUoMFactor: 1,
  dispensingUnitName: 'Tablet',
});

const setup = (items: Array<unknown> = [], error?: Error) => {
  vi.mocked(useHandleMutate).mockReturnValue(mutate);
  vi.mocked(useStockInventory).mockReturnValue({
    items,
    isLoading: false,
    error,
  } as unknown as ReturnType<typeof useStockInventory>);
  render(<StockHomeInventoryCard />);
};

describe('StockHomeInventoryCard', () => {
  it('says there are no alerts, without View All, when no batch is within its expiry notice period', () => {
    setup([row({ batchNumber: 'LATER', expiresInDays: 400 })]);

    expect(screen.getByText('No inventory alerts to display')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'View All' })).not.toBeInTheDocument();
  });

  it('says there are no alerts when there are no batches', () => {
    setup();

    expect(screen.getByText('No inventory alerts to display')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'View All' })).not.toBeInTheDocument();
  });

  it('lists a batch within its expiry notice period, with View All', () => {
    setup([row({ batchNumber: 'SOON', expiresInDays: 30 }), row({ batchNumber: 'LATER', expiresInDays: 400 })]);

    expect(screen.getByText(/SOON/)).toBeInTheDocument();
    expect(screen.queryByText(/LATER/)).not.toBeInTheDocument();
    expect(screen.queryByText('No inventory alerts to display')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View All' })).toBeInTheDocument();
  });

  it("shows each alert's expiry date as the calendar date the API sends", () => {
    const expiry = dayjs().add(10, 'day');
    setup([
      {
        ...row({ batchNumber: 'SOON', expiresInDays: 10 }),
        expiration: `${expiry.format('YYYY-MM-DD')}T00:00:00.000+0000`,
      },
    ]);

    expect(screen.getByText(`Expires ${expiry.format('DD-MMM-YYYY')}`)).toBeInTheDocument();
  });

  it('excludes a batch that expires within 6 months but outside its notice period', () => {
    setup([row({ batchNumber: 'BEYOND', expiresInDays: 60, expiryNotice: 30 })]);

    expect(screen.getByText('No inventory alerts to display')).toBeInTheDocument();
    expect(screen.queryByText(/BEYOND/)).not.toBeInTheDocument();
  });

  it('excludes an already-expired batch', () => {
    setup([row({ batchNumber: 'PAST', expiresInDays: -5 })]);

    expect(screen.getByText('No inventory alerts to display')).toBeInTheDocument();
    expect(screen.queryByText(/PAST/)).not.toBeInTheDocument();
  });

  it('names a non-drug item whose batch expires soon', () => {
    setup([row({ batchNumber: 'G1', expiresInDays: 30, itemName: 'Surgical gloves' })]);

    expect(screen.getByText('Surgical gloves')).toBeInTheDocument();
    expect(screen.getByText(/G1/)).toBeInTheDocument();
  });

  it('shows an error, not the alerts loaded earlier, when the inventory fails to load', async () => {
    setup([row({ batchNumber: 'B1', expiresInDays: 30 })], failure);

    expect(screen.getByText("Couldn't load inventory alerts")).toBeInTheDocument();
    expect(screen.queryByText(/B1/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'View All' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(mutate).toHaveBeenCalledWith(`${restBaseUrl}/stockmanagement/stockitem`);
  });

  it('keeps the error and Try again when Escape is pressed', async () => {
    setup([], failure);

    screen.getByRole('button', { name: 'Try again' }).focus();
    await userEvent.keyboard('{Escape}');

    expect(screen.getByText("Couldn't load inventory alerts")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
