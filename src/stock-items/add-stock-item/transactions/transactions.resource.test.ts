import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { type Party } from '../../../core/api/types/Party';
import { useParties } from '../../../stock-lookups/stock-lookups.resource';
import { useStockItemInventory, useStockItemTransactions } from '../../stock-items.resource';
import { partyUuidForLocation, useStockItemsTransactions } from './transactions.resource';

vi.mock('../../../stock-lookups/stock-lookups.resource', () => ({
  useParties: vi.fn(),
}));

vi.mock('../../stock-items.resource', () => ({
  useStockItemInventory: vi.fn(),
  useStockItemTransactions: vi.fn(),
}));

const mockUseParties = vi.mocked(useParties);
const mockUseStockItemTransactions = vi.mocked(useStockItemTransactions);

const parties = [
  { uuid: 'main-store-party-uuid', name: 'Main Store', locationUuid: 'main-store-uuid' },
  { uuid: 'supplier-party-uuid', name: 'Supplier', stockSourceUuid: 'supplier-uuid' },
] as Array<Party>;

const lastTransactionsFilter = () => mockUseStockItemTransactions.mock.lastCall[0];

describe('partyUuidForLocation', () => {
  it("gives the uuid of the location's party", () => {
    expect(partyUuidForLocation(parties, 'main-store-uuid')).toBe('main-store-party-uuid');
  });

  it('gives the location uuid back when the location has no party, which matches no transactions', () => {
    expect(partyUuidForLocation(parties, 'ward-uuid')).toBe('ward-uuid');
    expect(partyUuidForLocation(undefined, 'ward-uuid')).toBe('ward-uuid');
  });
});

describe('useStockItemsTransactions', () => {
  beforeEach(() => {
    mockUseParties.mockReturnValue({ items: { results: parties }, isLoading: false, error: undefined } as ReturnType<
      typeof useParties
    >);
    mockUseStockItemTransactions.mockReturnValue({
      items: { results: [], totalCount: 0 },
      isLoading: false,
      error: undefined,
    } as ReturnType<typeof useStockItemTransactions>);
    vi.mocked(useStockItemInventory).mockReturnValue({
      items: {},
      isLoading: false,
      error: undefined,
    } as ReturnType<typeof useStockItemInventory>);
  });

  it('asks for every transaction of the item when no location is chosen', () => {
    renderHook(() => useStockItemsTransactions({ stockItemUuid: 'item-uuid' }));

    expect(lastTransactionsFilter()).not.toHaveProperty('locationUuid');
    expect(lastTransactionsFilter().partyUuid).toBeFalsy();
  });

  it("filters the transactions by the chosen location's party", async () => {
    const { result } = renderHook(() => useStockItemsTransactions({ stockItemUuid: 'item-uuid' }));

    act(() => result.current.setLocationUuid('main-store-uuid'));

    await waitFor(() => expect(lastTransactionsFilter().partyUuid).toBe('main-store-party-uuid'));
    expect(lastTransactionsFilter()).not.toHaveProperty('locationUuid');
    expect(result.current.partyUuid).toBe('main-store-party-uuid');
  });

  it('stays loading while the parties load for a chosen location', async () => {
    mockUseParties.mockReturnValue({ items: {}, isLoading: true, error: undefined } as ReturnType<typeof useParties>);
    const { result } = renderHook(() => useStockItemsTransactions({ stockItemUuid: 'item-uuid' }));
    expect(result.current.isLoading).toBe(false);

    act(() => result.current.setLocationUuid('main-store-uuid'));

    await waitFor(() => expect(result.current.isLoading).toBe(true));
  });

  it('reports that the parties failed to load only when a location is chosen', async () => {
    const partiesError = new Error('Parties unavailable');
    mockUseParties.mockReturnValue({ items: {}, isLoading: false, error: partiesError } as ReturnType<
      typeof useParties
    >);
    const { result } = renderHook(() => useStockItemsTransactions({ stockItemUuid: 'item-uuid' }));
    expect(result.current.locationFilterError).toBeUndefined();

    act(() => result.current.setLocationUuid('main-store-uuid'));

    await waitFor(() => expect(result.current.locationFilterError).toBe(partiesError));
  });

  it('removes the filter when the location is cleared', async () => {
    const { result } = renderHook(() => useStockItemsTransactions({ stockItemUuid: 'item-uuid' }));

    act(() => result.current.setLocationUuid('main-store-uuid'));
    await waitFor(() => expect(lastTransactionsFilter().partyUuid).toBe('main-store-party-uuid'));

    act(() => result.current.setLocationUuid(''));

    await waitFor(() => expect(lastTransactionsFilter().partyUuid).toBeFalsy());
  });
});
