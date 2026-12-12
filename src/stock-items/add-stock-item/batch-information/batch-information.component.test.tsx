import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useStockTagLocations } from '../../../stock-lookups/stock-lookups.resource';
import { useStockItemBatchInformationHook } from './batch-information.resource';
import BatchInformation from './batch-information.component';

vi.mock('./batch-information.resource', () => ({
  useStockItemBatchInformationHook: vi.fn(),
}));

vi.mock('../../../stock-lookups/stock-lookups.resource', () => ({
  useStockTagLocations: vi.fn(),
}));

describe('BatchInformation', () => {
  const originalTimeZone = process.env.TZ;

  afterEach(() => {
    if (originalTimeZone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = originalTimeZone;
    }
  });

  it('shows the server calendar expiry date when the browser is behind the server', () => {
    process.env.TZ = 'America/New_York';
    vi.mocked(useStockTagLocations).mockReturnValue({
      stockLocations: [{ id: 'loc-1', name: 'Main Pharmacy' }],
      isLoading: false,
      error: undefined,
    } as ReturnType<typeof useStockTagLocations>);
    vi.mocked(useStockItemBatchInformationHook).mockReturnValue({
      isLoading: false,
      items: [
        {
          partyUuid: 'party-1',
          partyName: 'Main Pharmacy',
          stockBatchUuid: 'batch-1',
          batchNumber: 'BATCH-001',
          expiration: '2027-12-31T00:00:00.000+0000' as unknown as Date,
          quantity: 10,
          quantityUoM: 'Tablet',
          quantityFactor: '1',
        },
      ],
      totalCount: 1,
      setCurrentPage: vi.fn(),
      setStockItemUuid: vi.fn(),
      setLocationUuid: vi.fn(),
    } as unknown as ReturnType<typeof useStockItemBatchInformationHook>);

    render(<BatchInformation stockItemUuid="item-1" />);

    expect(screen.getByText('31-Dec-2027')).toBeInTheDocument();
  });

  it('keeps the location filter mounted with its clear button while batches reload', async () => {
    const user = userEvent.setup();
    const setLocationUuid = vi.fn();
    vi.mocked(useStockTagLocations).mockReturnValue({
      stockLocations: [{ id: 'loc-1', name: 'Main Pharmacy' }],
      isLoading: false,
      error: undefined,
    } as ReturnType<typeof useStockTagLocations>);
    const baseHookValue = {
      isLoading: false,
      items: [],
      totalCount: 0,
      setCurrentPage: vi.fn(),
      setStockItemUuid: vi.fn(),
      setLocationUuid,
    } as unknown as ReturnType<typeof useStockItemBatchInformationHook>;

    vi.mocked(useStockItemBatchInformationHook).mockReturnValue(baseHookValue);
    const { rerender } = render(<BatchInformation stockItemUuid="item-1" />);

    const combobox = screen.getByRole('combobox', { name: /location/i });
    await user.click(combobox);
    await user.click(screen.getByRole('option', { name: 'Main Pharmacy' }));
    expect(setLocationUuid).toHaveBeenCalledWith('loc-1');

    vi.mocked(useStockItemBatchInformationHook).mockReturnValue({ ...baseHookValue, isLoading: true });
    rerender(<BatchInformation stockItemUuid="item-1" />);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /location/i })).toHaveValue('Main Pharmacy');
    expect(screen.getByRole('button', { name: /clear selected item/i })).toBeInTheDocument();
  });

  it('shows an error notification with retry instead of empty state when batches fail to load', async () => {
    const user = userEvent.setup();
    const mutate = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useStockTagLocations).mockReturnValue({
      stockLocations: [{ id: 'loc-1', name: 'Main Pharmacy' }],
      isLoading: false,
      error: undefined,
    } as ReturnType<typeof useStockTagLocations>);
    vi.mocked(useStockItemBatchInformationHook).mockReturnValue({
      isLoading: false,
      error: new Error('Inventory timeout'),
      mutate,
      items: [],
      totalCount: 0,
      setCurrentPage: vi.fn(),
      setStockItemUuid: vi.fn(),
      setLocationUuid: vi.fn(),
    } as unknown as ReturnType<typeof useStockItemBatchInformationHook>);

    render(<BatchInformation stockItemUuid="item-1" />);

    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load this item's batches");
    expect(screen.getByRole('alert')).toHaveTextContent('Inventory timeout');
    expect(screen.queryByText('No data to display')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /location/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(mutate).toHaveBeenCalledTimes(1);
  });
});
