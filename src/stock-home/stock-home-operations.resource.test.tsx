import { renderHook } from '@testing-library/react';
import useSWR from 'swr';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ResourceRepresentation } from '../core/api/api';
import { OperationType } from '../core/api/types/stockOperation/StockOperationType';
import { useStockOperationsByType } from './stock-home-operations.resource';
import { useStockIssuing } from './stock-home-issuing.resource';
import { useStockReceiving } from './stock-home-receiving.resource';

vi.mock('swr', () => ({ default: vi.fn() }));

const mockedUseSWR = vi.mocked(useSWR);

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
