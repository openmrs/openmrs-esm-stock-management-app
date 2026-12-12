import useSWR from 'swr';
import { type FetchResponse, openmrsFetch, restBaseUrl } from '@openmrs/esm-framework';
import { ResourceRepresentation, toQueryParams } from '../core/api/api';
import { type PageableResult } from '../core/api/types/PageableResult';
import { type StockOperationDTO } from '../core/api/types/stockOperation/StockOperationDTO';
import { type OperationType } from '../core/api/types/stockOperation/StockOperationType';
import { type StockOperationFilter } from '../stock-operations/stock-operations.resource';

const PAGE_SIZE = 100;
type StockOperationResponse = FetchResponse<PageableResult<StockOperationDTO>> | StockOperationDTO[];

async function fetchAllStockOperations(filter: StockOperationFilter) {
  const stockOperations: StockOperationDTO[] = [];

  // The backend caps a page at 100 results and reads startIndex as a 0-based page number, not a row offset
  for (let startIndex = 0; ; startIndex += 1) {
    const response = await openmrsFetch<PageableResult<StockOperationDTO>>(
      `${restBaseUrl}/stockmanagement/stockoperation${toQueryParams({
        ...filter,
        totalCount: true,
        limit: PAGE_SIZE,
        startIndex,
      })}`,
    );
    const page = response.data?.results ?? [];
    stockOperations.push(...page);

    if (
      page.length < PAGE_SIZE ||
      (response.data?.totalCount != null && stockOperations.length >= response.data.totalCount)
    ) {
      break;
    }
  }

  return stockOperations;
}

export function useStockOperationsByType(
  filter: StockOperationFilter,
  operationType: OperationType,
  status?: string,
  fetchAll = false,
) {
  const effectiveFilter: StockOperationFilter = {
    ...filter,
    v: filter.v ?? ResourceRepresentation.Full,
    totalCount: true,
    operationType,
    status: status ?? filter.status,
  };
  const url = `${restBaseUrl}/stockmanagement/stockoperation${toQueryParams(effectiveFilter)}`;
  const swrKey = fetchAll ? [url, 'all'] : url;
  const fetcher = () =>
    fetchAll ? fetchAllStockOperations(effectiveFilter) : openmrsFetch<PageableResult<StockOperationDTO>>(url);
  const { data, error, isLoading } = useSWR<StockOperationResponse>(swrKey, fetcher);
  const items = Array.isArray(data) ? data : data?.data?.results ?? [];
  const totalCount = Array.isArray(data) ? data.length : data?.data?.totalCount ?? 0;

  return {
    items,
    totalCount,
    isLoading,
    error,
  };
}
