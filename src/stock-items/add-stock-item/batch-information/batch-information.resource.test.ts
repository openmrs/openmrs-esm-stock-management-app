import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useStockItemInventory } from '../../stock-items.resource';
import { useStockItemBatchInformationHook } from './batch-information.resource';

vi.mock('../../stock-items.resource', () => ({
  useStockItemInventory: vi.fn(() => ({ items: {}, isLoading: false, error: undefined })),
}));

const lastFilter = () => vi.mocked(useStockItemInventory).mock.lastCall[0];

describe('useStockItemBatchInformationHook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('asks the server for expired batches too when told not to exclude them', () => {
    const { result } = renderHook(() => useStockItemBatchInformationHook({ excludeExpired: false }));

    act(() => result.current.setStockItemUuid('item-1'));

    expect(lastFilter()).toEqual(expect.objectContaining({ stockItemUuid: 'item-1', excludeExpired: false }));
  });

  it("leaves expired batches to the server's default otherwise", () => {
    const { result } = renderHook(() => useStockItemBatchInformationHook());

    act(() => result.current.setStockItemUuid('item-1'));

    expect(lastFilter()).toEqual(expect.objectContaining({ stockItemUuid: 'item-1' }));
    expect(lastFilter().excludeExpired).toBeUndefined();
  });

  it('asks for each page by the offset of its first row', () => {
    const { result } = renderHook(() => useStockItemBatchInformationHook({ stockItemUuid: 'item-1' }));

    act(() => result.current.setCurrentPage(3));

    expect(lastFilter()).toEqual(expect.objectContaining({ stockItemUuid: 'item-1', startIndex: 20, limit: 10 }));
  });

  it('goes back to the first page when the location filter changes', () => {
    const { result } = renderHook(() => useStockItemBatchInformationHook({ stockItemUuid: 'item-1' }));
    act(() => result.current.setCurrentPage(3));

    act(() => result.current.setLocationUuid('location-1'));

    expect(result.current.currentPage).toBe(1);
    expect(lastFilter()).toEqual(expect.objectContaining({ locationUuid: 'location-1', startIndex: 0 }));
  });

  it('asks only for the first page of a new filter, not the page it was on', () => {
    const { result } = renderHook(() => useStockItemBatchInformationHook({ stockItemUuid: 'item-1' }));
    act(() => result.current.setCurrentPage(3));
    vi.mocked(useStockItemInventory).mockClear();

    act(() => result.current.setLocationUuid('location-1'));

    const requested = vi.mocked(useStockItemInventory).mock.calls.map(([filter]) => filter);
    expect(
      requested.filter((filter) => filter.locationUuid === 'location-1').map((filter) => filter.startIndex),
    ).toEqual(expect.not.arrayContaining([20]));
    expect(lastFilter()).toEqual(expect.objectContaining({ locationUuid: 'location-1', startIndex: 0 }));
  });
});
