import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useStockTagLocations } from '../../../stock-lookups/stock-lookups.resource';
import { useStockItem, useStockItemTransactions } from '../../stock-items.resource';
import { useStockItemsTransactions } from './transactions.resource';
import Transactions from './transactions.component';

vi.mock('./transactions.resource', () => ({
  useStockItemsTransactions: vi.fn(),
}));

vi.mock('../../../stock-lookups/stock-lookups.resource', () => ({
  useStockTagLocations: vi.fn(),
}));

vi.mock('../../stock-items.resource', () => ({
  useStockItem: vi.fn(),
  useStockItemTransactions: vi.fn(),
  fetchAllStockItemTransactions: vi.fn(),
}));

describe('Transactions', () => {
  const originalTimeZone = process.env.TZ;

  afterEach(() => {
    if (originalTimeZone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = originalTimeZone;
    }
  });

  it('shows the server calendar batch expiry date when the browser is behind the server', () => {
    process.env.TZ = 'America/New_York';
    vi.mocked(useStockTagLocations).mockReturnValue({
      stockLocations: [{ id: 'loc-1', name: 'Main Pharmacy' }],
      isLoading: false,
      error: undefined,
    } as ReturnType<typeof useStockTagLocations>);
    vi.mocked(useStockItem).mockReturnValue({ item: undefined, isLoading: false } as ReturnType<typeof useStockItem>);
    vi.mocked(useStockItemTransactions).mockReturnValue({
      items: { results: [] },
      isLoading: false,
    } as ReturnType<typeof useStockItemTransactions>);
    vi.mocked(useStockItemsTransactions).mockReturnValue({
      isLoading: false,
      items: [
        {
          uuid: 'tx-1',
          dateCreated: '2026-10-21T08:00:00.000+0000' as unknown as Date,
          partyName: 'Main Pharmacy',
          isPatientTransaction: true,
          quantity: -2,
          packagingUomName: 'Tablet',
          packagingUomFactor: '10',
          stockBatchNo: 'BATCH-001',
          expiration: '2027-12-31T00:00:00.000+0000' as unknown as Date,
          stockOperationStatus: 'COMPLETED',
        },
      ],
      tableHeaders: [
        { key: 'date', header: 'Date' },
        { key: 'batch', header: 'Batch' },
      ],
      binCardHeaders: [{ key: 'batch', header: 'Batch' }],
      totalCount: 1,
      setCurrentPage: vi.fn(),
      setStockItemUuid: vi.fn(),
      setLocationUuid: vi.fn(),
      inventory: { total: 10 },
    } as unknown as ReturnType<typeof useStockItemsTransactions>);

    render(<Transactions stockItemUuid="item-1" />);

    expect(screen.getByText('BATCH-001 (31-Dec-2027)')).toBeInTheDocument();
  });

  it('keeps the location filter mounted with its clear button while transactions reload', async () => {
    const user = userEvent.setup();
    const setLocationUuid = vi.fn();
    vi.mocked(useStockTagLocations).mockReturnValue({
      stockLocations: [{ id: 'loc-1', name: 'Main Pharmacy' }],
      isLoading: false,
      error: undefined,
    } as ReturnType<typeof useStockTagLocations>);
    vi.mocked(useStockItem).mockReturnValue({ item: undefined, isLoading: false } as ReturnType<typeof useStockItem>);
    vi.mocked(useStockItemTransactions).mockReturnValue({
      items: { results: [] },
      isLoading: false,
    } as ReturnType<typeof useStockItemTransactions>);
    const baseHookValue = {
      isLoading: false,
      items: [],
      tableHeaders: [{ key: 'date', header: 'Date' }],
      binCardHeaders: [{ key: 'batch', header: 'Batch' }],
      totalCount: 0,
      setCurrentPage: vi.fn(),
      setStockItemUuid: vi.fn(),
      setLocationUuid,
      inventory: { total: 0 },
    } as unknown as ReturnType<typeof useStockItemsTransactions>;

    vi.mocked(useStockItemsTransactions).mockReturnValue(baseHookValue);
    const { rerender } = render(<Transactions stockItemUuid="item-1" />);

    const combobox = screen.getByRole('combobox', { name: /location/i });
    await user.click(combobox);
    await user.click(screen.getByRole('option', { name: 'Main Pharmacy' }));
    expect(setLocationUuid).toHaveBeenCalledWith('loc-1');

    vi.mocked(useStockItemsTransactions).mockReturnValue({ ...baseHookValue, isLoading: true });
    rerender(<Transactions stockItemUuid="item-1" />);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /location/i })).toHaveValue('Main Pharmacy');
    expect(screen.getByRole('button', { name: /clear selected item/i })).toBeInTheDocument();
  });

  it('shows an error notification with retry instead of empty state when party or transactions lookup fails', async () => {
    const user = userEvent.setup();
    const mutate = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useStockTagLocations).mockReturnValue({
      stockLocations: [{ id: 'loc-1', name: 'Main Pharmacy' }],
      isLoading: false,
      error: undefined,
    } as ReturnType<typeof useStockTagLocations>);
    vi.mocked(useStockItem).mockReturnValue({ item: undefined, isLoading: false } as ReturnType<typeof useStockItem>);
    vi.mocked(useStockItemTransactions).mockReturnValue({
      items: { results: [] },
      isLoading: false,
    } as ReturnType<typeof useStockItemTransactions>);
    vi.mocked(useStockItemsTransactions).mockReturnValue({
      isLoading: false,
      error: new Error('Party service unavailable'),
      mutate,
      items: [],
      tableHeaders: [{ key: 'date', header: 'Date' }],
      binCardHeaders: [{ key: 'batch', header: 'Batch' }],
      totalCount: 0,
      setCurrentPage: vi.fn(),
      setStockItemUuid: vi.fn(),
      setLocationUuid: vi.fn(),
      inventory: { total: 0 },
    } as unknown as ReturnType<typeof useStockItemsTransactions>);

    render(<Transactions stockItemUuid="item-1" />);

    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load transactions");
    expect(screen.getByRole('alert')).toHaveTextContent('Party service unavailable');
    expect(screen.queryByText('No data to display')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /location/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(mutate).toHaveBeenCalledTimes(1);
  });
});
