import { act, renderHook } from '@testing-library/react';
import useSWR from 'swr';
import { openmrsFetch } from '@openmrs/esm-framework';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ResourceRepresentation } from '../core/api/api';
import { OperationType } from '../core/api/types/stockOperation/StockOperationType';
import { useStockOperationsByType } from './stock-home-operations.resource';
import { useStockIssuing } from './stock-home-issuing.resource';
import { useStockReceiving } from './stock-home-receiving.resource';

vi.mock('swr', () => ({ default: vi.fn() }));

const mockedUseSWR = vi.mocked(useSWR);
const mockedOpenmrsFetch = vi.mocked(openmrsFetch);

describe('useStockOperationsByType', () => {
  beforeEach(() => {
    mockedUseSWR.mockReturnValue({
      data: { data: { results: [], totalCount: 0 } },
      error: undefined,
      isLoading: false,
      mutate: vi.fn(),
    } as never);
  });

  it('filters by operation type and status on the server', () => {
    renderHook(() =>
      useStockOperationsByType(
        { v: ResourceRepresentation.Full, totalCount: true },
        OperationType.STOCK_ISSUE_OPERATION_TYPE,
        'NEW,SUBMITTED',
      ),
    );

    const requestUrl = mockedUseSWR.mock.calls.at(-1)?.[0] as string;

    expect(requestUrl).toContain('/stockmanagement/stockoperation?');
    expect(requestUrl).toContain('operationType=stockissue');
    expect(requestUrl).toContain('status=NEW%2CSUBMITTED');
  });

  it('uses an all-pages request for disposal counts', () => {
    renderHook(() => useStockOperationsByType({}, OperationType.DISPOSED_OPERATION_TYPE, 'COMPLETED', true));

    const swrKey = mockedUseSWR.mock.calls.at(-1)?.[0] as [string, string];

    expect(swrKey).toEqual([expect.stringContaining('/stockmanagement/stockoperation?'), 'all']);
    expect(swrKey[0]).toContain('operationType=disposed');
    expect(swrKey[0]).toContain('status=COMPLETED');
  });

  it('fetches every page of stock operations using 0-based page indices when fetchAll is true', async () => {
    renderHook(() => useStockOperationsByType({}, OperationType.DISPOSED_OPERATION_TYPE, 'COMPLETED', true));
    const fetcher = mockedUseSWR.mock.calls.at(-1)?.[1] as () => Promise<unknown>;
    const pageZero = Array.from({ length: 100 }, (_, index) => ({ uuid: `op-${index}` }));
    const pageOne = Array.from({ length: 100 }, (_, index) => ({ uuid: `op-${100 + index}` }));

    mockedOpenmrsFetch
      .mockResolvedValueOnce({ data: { results: pageZero, totalCount: 201 } } as never)
      .mockResolvedValueOnce({ data: { results: pageOne, totalCount: 201 } } as never)
      .mockResolvedValueOnce({ data: { results: [{ uuid: 'op-200' }], totalCount: 201 } } as never);

    let operations: unknown;

    await act(async () => {
      operations = await fetcher();
    });

    expect(operations).toHaveLength(201);
    expect(mockedOpenmrsFetch).toHaveBeenCalledTimes(3);
    expect(mockedOpenmrsFetch).toHaveBeenNthCalledWith(1, expect.stringContaining('limit=100'));
    expect(mockedOpenmrsFetch).toHaveBeenNthCalledWith(2, expect.stringContaining('startIndex=1'));
    expect(mockedOpenmrsFetch).toHaveBeenNthCalledWith(2, expect.stringContaining('limit=100'));
    expect(mockedOpenmrsFetch).toHaveBeenNthCalledWith(3, expect.stringContaining('startIndex=2'));
    expect(mockedOpenmrsFetch).toHaveBeenNthCalledWith(3, expect.stringContaining('limit=100'));
  });

  it('stops after one request when all stock operations fit on the first page', async () => {
    renderHook(() => useStockOperationsByType({}, OperationType.DISPOSED_OPERATION_TYPE, 'COMPLETED', true));
    const fetcher = mockedUseSWR.mock.calls.at(-1)?.[1] as () => Promise<unknown>;
    const firstPage = Array.from({ length: 100 }, (_, index) => ({ uuid: `op-${index}` }));

    mockedOpenmrsFetch.mockResolvedValueOnce({ data: { results: firstPage, totalCount: 100 } } as never);

    let operations: unknown;

    await act(async () => {
      operations = await fetcher();
    });

    expect(operations).toHaveLength(100);
    expect(mockedOpenmrsFetch).toHaveBeenCalledTimes(1);
    expect(mockedOpenmrsFetch).toHaveBeenCalledWith(expect.stringContaining('limit=100'));
  });

  it.each([
    ['receipts', () => useStockReceiving({}), 'receipt', 'NEW,SUBMITTED,RETURNED'],
    ['stock issues', () => useStockIssuing({}), 'stockissue', 'NEW,SUBMITTED,DISPATCHED,RETURNED'],
  ])('requests only %s that are still in progress', (_, useHook, operationType, status) => {
    renderHook(useHook);

    const requestUrl = mockedUseSWR.mock.calls.at(-1)?.[0] as string;
    const params = new URL(requestUrl, 'http://localhost').searchParams;

    expect(params.get('operationType')).toBe(operationType);
    expect(params.get('status')).toBe(status);
  });
});
