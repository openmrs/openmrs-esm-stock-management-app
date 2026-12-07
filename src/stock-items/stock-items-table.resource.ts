import { type Dispatch, type SetStateAction, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePagination } from '@openmrs/esm-framework';
import { type StockItemFilter, useStockItems } from './stock-items.resource';
import { ResourceRepresentation } from '../core/api/api';

const identity = <T>(value: T) => value;
const normalizeSearch = (query: string | null) => (query?.trim() ? query : null);

function usePageResettingState<T>(
  initialValue: T,
  onResetPage: () => void,
  normalize: (value: T) => T = identity,
): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState(initialValue);
  const stateRef = useRef(initialValue);

  const setAndResetPage: Dispatch<SetStateAction<T>> = useCallback(
    (value) => {
      const next = normalize(typeof value === 'function' ? (value as (prev: T) => T)(stateRef.current) : value);
      if (next === stateRef.current) {
        return;
      }
      stateRef.current = next;
      setState(next);
      onResetPage();
    },
    [normalize, onResetPage],
  );

  return [state, setAndResetPage];
}

export function useStockItemsPages(v?: ResourceRepresentation) {
  const pageSizes = [10, 20, 30, 40, 50];
  const [currentPage, setCurrentPage] = useState(1);
  const resetPage = useCallback(() => setCurrentPage(1), []);

  const [currentPageSize, setPageSize] = usePageResettingState(10, resetPage);
  const [searchString, setSearchString] = usePageResettingState<string | null>(null, resetPage, normalizeSearch);

  // Drug filter type
  const [isDrug, setDrug] = usePageResettingState('', resetPage);

  const stockItemFilter = useMemo<StockItemFilter>(
    () => ({
      startIndex: currentPage - 1,
      v: ResourceRepresentation.Default,
      limit: currentPageSize,
      q: searchString,
      totalCount: true,
      isDrug,
    }),
    [searchString, currentPage, currentPageSize, isDrug],
  );

  const { items, isLoading, error } = useStockItems(stockItemFilter);
  const pagination = usePagination(items.results, currentPageSize);
  const totalCount = items.totalCount;

  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil((totalCount ?? 0) / currentPageSize));
    if (totalCount != null && currentPage > lastPage) {
      setCurrentPage(lastPage);
    }
  }, [currentPage, currentPageSize, totalCount]);

  return {
    items: pagination.results,
    pagination,
    totalCount,
    currentPageSize,
    currentPage,
    setCurrentPage,
    setPageSize,
    pageSizes,
    isLoading,
    error,
    isDrug,
    setDrug,
    setSearchString,
  };
}
