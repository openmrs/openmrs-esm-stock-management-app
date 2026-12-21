import { act, renderHook } from '@testing-library/react';
import useSWR from 'swr';
import { openmrsFetch } from '@openmrs/esm-framework';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useStockInventoryItems } from './stock-home-inventory-items.resource';

vi.mock('swr', () => ({ default: vi.fn() }));

const mockedUseSWR = vi.mocked(useSWR);
const mockedOpenmrsFetch = vi.mocked(openmrsFetch);

describe('useStockInventoryItems', () => {
  beforeEach(() => {
    mockedUseSWR.mockReturnValue({
      data: undefined,
      error: undefined,
      isLoading: false,
      mutate: vi.fn(),
    } as never);
  });

  it('keys the cache on the stock item URL so saves revalidate it', () => {
    renderHook(() => useStockInventoryItems());

    expect(mockedUseSWR.mock.calls.at(-1)?.[0]).toEqual([
      expect.stringContaining('/stockmanagement/stockitem'),
      'inventory',
      'default',
    ]);
  });

  it('fetches every page of stock items using 0-based page indices', async () => {
    renderHook(() => useStockInventoryItems());
    const fetcher = mockedUseSWR.mock.calls.at(-1)?.[1] as () => Promise<unknown>;
    const pageZero = Array.from({ length: 100 }, (_, index) => ({ uuid: `stock-item-${index}` }));
    const pageOne = Array.from({ length: 100 }, (_, index) => ({ uuid: `stock-item-${100 + index}` }));

    mockedOpenmrsFetch
      .mockResolvedValueOnce({ data: { results: pageZero, totalCount: 201 } } as never)
      .mockResolvedValueOnce({ data: { results: pageOne, totalCount: 201 } } as never)
      .mockResolvedValueOnce({ data: { results: [{ uuid: 'stock-item-200' }], totalCount: 201 } } as never);

    let stockItems: unknown;

    await act(async () => {
      stockItems = await fetcher();
    });

    expect(stockItems).toHaveLength(201);
    expect(mockedOpenmrsFetch).toHaveBeenCalledTimes(3);
    expect(mockedOpenmrsFetch).toHaveBeenNthCalledWith(1, expect.stringContaining('startIndex=0'));
    expect(mockedOpenmrsFetch).toHaveBeenNthCalledWith(1, expect.stringContaining('limit=100'));
    expect(mockedOpenmrsFetch).toHaveBeenNthCalledWith(2, expect.stringContaining('startIndex=1'));
    expect(mockedOpenmrsFetch).toHaveBeenNthCalledWith(2, expect.stringContaining('limit=100'));
    expect(mockedOpenmrsFetch).toHaveBeenNthCalledWith(3, expect.stringContaining('startIndex=2'));
    expect(mockedOpenmrsFetch).toHaveBeenNthCalledWith(3, expect.stringContaining('limit=100'));
  });

  it('stops after one request when all stock items fit on the first page', async () => {
    renderHook(() => useStockInventoryItems());
    const fetcher = mockedUseSWR.mock.calls.at(-1)?.[1] as () => Promise<unknown>;
    const firstPage = Array.from({ length: 100 }, (_, index) => ({ uuid: `stock-item-${index}` }));

    mockedOpenmrsFetch.mockResolvedValueOnce({ data: { results: firstPage, totalCount: 100 } } as never);

    let stockItems: unknown;

    await act(async () => {
      stockItems = await fetcher();
    });

    expect(stockItems).toHaveLength(100);
    expect(mockedOpenmrsFetch).toHaveBeenCalledTimes(1);
    expect(mockedOpenmrsFetch).toHaveBeenCalledWith(expect.stringContaining('startIndex=0'));
  });
});
