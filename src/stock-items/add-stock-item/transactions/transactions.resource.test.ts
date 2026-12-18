import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type PageableResult } from '../../../core/api/types/PageableResult';
import { type Party } from '../../../core/api/types/Party';
import { useParties } from '../../../stock-lookups/stock-lookups.resource';
import { useStockItemInventory, useStockItemTransactions } from '../../stock-items.resource';
import { useStockItemsTransactions } from './transactions.resource';

const mockMutateTransactions = vi.fn();
const mockMutateInventory = vi.fn();

vi.mock('../../stock-items.resource', () => ({
  useStockItemTransactions: vi.fn(() => ({
    items: { results: [], totalCount: 0 },
    isLoading: false,
    error: undefined,
    mutate: mockMutateTransactions,
  })),
  useStockItemInventory: vi.fn(() => ({
    items: {},
    isLoading: false,
    error: undefined,
    mutate: mockMutateInventory,
  })),
}));

vi.mock('../../../stock-lookups/stock-lookups.resource', () => ({
  useParties: vi.fn(),
}));

const mockedUseParties = vi.mocked(useParties);
const mockedUseStockItemTransactions = vi.mocked(useStockItemTransactions);
const mockedUseStockItemInventory = vi.mocked(useStockItemInventory);

const lastTransactionFilter = () => mockedUseStockItemTransactions.mock.lastCall?.[0];
const lastInventoryFilter = () => mockedUseStockItemInventory.mock.lastCall?.[0];

describe('useStockItemsTransactions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseParties.mockReturnValue({
      items: {
        results: [
          {
            uuid: 'party-main-store',
            name: 'Main Store',
            acronym: 'MS',
            locationUuid: 'loc-main-store',
            stockSourceUuid: '',
            tags: [],
          },
          {
            uuid: 'party-pharmacy',
            name: 'Main Pharmacy',
            acronym: 'MP',
            locationUuid: 'loc-pharmacy',
            stockSourceUuid: '',
            tags: [],
          },
        ],
        totalCount: 2,
        links: null,
      },
      isLoading: false,
      error: undefined,
      mutate: vi.fn(),
    });
  });

  it('resolves locationUuid to partyUuid for stockitemtransaction without sending locationUuid', () => {
    const { result } = renderHook(() => useStockItemsTransactions({ stockItemUuid: 'item-1' }));

    act(() => result.current.setLocationUuid('loc-main-store'));

    expect(result.current.partyUuid).toBe('party-main-store');
    expect(lastTransactionFilter()).toEqual(
      expect.objectContaining({
        stockItemUuid: 'item-1',
        partyUuid: 'party-main-store',
        startIndex: 0,
      }),
    );
    expect(lastTransactionFilter()).not.toHaveProperty('locationUuid');
  });

  it('uses a row offset for stockiteminventory instead of stockitemtransaction page index', () => {
    const { result } = renderHook(() => useStockItemsTransactions({ stockItemUuid: 'item-1' }));

    act(() => result.current.setCurrentPage(3));

    expect(lastTransactionFilter()).toEqual(expect.objectContaining({ startIndex: 2, limit: 10 }));
    expect(lastInventoryFilter()).toEqual(expect.objectContaining({ startIndex: 20, limit: 10 }));
  });

  it('waits for parties to load before querying transactions for a selected location', () => {
    mockedUseParties.mockReturnValue({
      items: {} as PageableResult<Party>,
      isLoading: true,
      error: undefined,
      mutate: vi.fn(),
    });

    const { result } = renderHook(() => useStockItemsTransactions({ stockItemUuid: 'item-1' }));
    act(() => result.current.setLocationUuid('loc-main-store'));

    expect(lastTransactionFilter()).toBeNull();
    expect(lastInventoryFilter()).toBeNull();
    expect(result.current.isLoading).toBe(true);
  });

  it('does not fetch unfiltered transactions when the selected location has no matching party', () => {
    const { result } = renderHook(() => useStockItemsTransactions({ stockItemUuid: 'item-1' }));

    act(() => result.current.setLocationUuid('loc-unknown'));

    expect(lastTransactionFilter()).toBeNull();
    expect(lastInventoryFilter()).toBeNull();
    expect(result.current.items).toEqual([]);
    expect(result.current.totalCount).toBe(0);
  });

  it('clears partyUuid and returns to page 1 when the location filter is cleared', () => {
    const { result } = renderHook(() => useStockItemsTransactions({ stockItemUuid: 'item-1' }));

    act(() => result.current.setLocationUuid('loc-main-store'));
    act(() => result.current.setCurrentPage(2));
    act(() => result.current.setLocationUuid(''));

    expect(result.current.currentPage).toBe(1);
    expect(result.current.partyUuid).toBeUndefined();
    expect(lastTransactionFilter()).toEqual(
      expect.objectContaining({
        stockItemUuid: 'item-1',
        partyUuid: undefined,
        startIndex: 0,
      }),
    );
  });

  it('surfaces partiesError and revalidates parties on mutate when /stockmanagement/party fails for a selected location', async () => {
    const partyError = new Error('Party service unavailable');
    const mutateParties = vi.fn().mockResolvedValue(undefined);
    mockedUseParties.mockReturnValue({
      items: {} as PageableResult<Party>,
      isLoading: false,
      error: partyError,
      mutate: mutateParties,
    });

    const { result } = renderHook(() => useStockItemsTransactions({ stockItemUuid: 'item-1' }));
    act(() => result.current.setLocationUuid('loc-main-store'));

    expect(lastTransactionFilter()).toBeNull();
    expect(lastInventoryFilter()).toBeNull();
    expect(result.current.items).toEqual([]);
    expect(result.current.error).toBe(partyError);
    expect(result.current.partiesError).toBe(partyError);

    await act(async () => {
      await result.current.mutate();
    });

    expect(mutateParties).toHaveBeenCalledTimes(1);
    expect(mockMutateTransactions).not.toHaveBeenCalled();
    expect(mockMutateInventory).not.toHaveBeenCalled();
  });

  it('ignores partiesError when no location is selected and revalidates transactions on mutate', async () => {
    const mutateParties = vi.fn();
    mockedUseParties.mockReturnValue({
      items: {} as PageableResult<Party>,
      isLoading: false,
      error: new Error('Party service unavailable'),
      mutate: mutateParties,
    });

    const { result } = renderHook(() => useStockItemsTransactions({ stockItemUuid: 'item-1' }));

    expect(result.current.error).toBeUndefined();
    expect(result.current.partiesError).toBeUndefined();
    expect(lastTransactionFilter()).toEqual(expect.objectContaining({ stockItemUuid: 'item-1', partyUuid: undefined }));

    await act(async () => {
      await result.current.mutate();
    });

    expect(mutateParties).not.toHaveBeenCalled();
    expect(mockMutateTransactions).toHaveBeenCalledTimes(1);
    expect(mockMutateInventory).toHaveBeenCalledTimes(1);
  });
});
