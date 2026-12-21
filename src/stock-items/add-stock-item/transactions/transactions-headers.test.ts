import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useStockItemInventory, useStockItemTransactions } from '../../stock-items.resource';
import { useStockItemsTransactions } from './transactions.resource';

vi.mock('../../stock-items.resource', () => ({
  useStockItemInventory: vi.fn(),
  useStockItemTransactions: vi.fn(),
}));

describe('useStockItemsTransactions', () => {
  it('gives the table and the bin card their column headers', () => {
    vi.mocked(useStockItemTransactions).mockReturnValue({
      items: { results: [], totalCount: 0 },
      isLoading: false,
      error: undefined,
    } as ReturnType<typeof useStockItemTransactions>);
    vi.mocked(useStockItemInventory).mockReturnValue({
      items: {},
      isLoading: false,
      error: undefined,
    } as ReturnType<typeof useStockItemInventory>);

    const { result } = renderHook(() => useStockItemsTransactions({ stockItemUuid: 'item-uuid' }));

    expect(result.current.tableHeaders.map(({ header }) => header)).toEqual([
      'Date',
      'Location',
      'Transaction',
      'IN',
      'OUT',
      'Batch',
      'Reference',
      'Status',
    ]);
    expect(result.current.binCardHeaders.map(({ header }) => header)).toEqual([
      'Date',
      'Location',
      'Transaction',
      'IN',
      'OUT',
      'Batch',
      'Balance',
      'Reference',
      'Status',
    ]);
  });
});
