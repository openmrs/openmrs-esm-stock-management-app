import { ResourceRepresentation } from '../../../core/api/api';
import { type Dispatch, type SetStateAction, useEffect, useMemo, useState } from 'react';
import { type StockItemInventoryFilter, useStockItemInventory } from '../../stock-items.resource';

export function useStockItemBatchInformationHook(filter?: StockItemInventoryFilter) {
  const [stockItemFilter, setStockItemFilter] = useState<StockItemInventoryFilter>({
    startIndex: 0,
    v: filter?.v || ResourceRepresentation.Default,
    limit: 10,
    q: filter?.q,
    totalCount: true,
    stockItemUuid: filter?.stockItemUuid,
    includeBatchNo: true,
    excludeExpired: filter?.excludeExpired,
  });

  // stockiteminventory leaves out expired batches unless excludeExpired=false is sent.
  const excludeExpired = filter?.excludeExpired;
  const pageSizes = [10, 20, 30, 40, 50];
  const [currentPageSize, setPageSize] = useState(10);
  const [searchString, setSearchString] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);

  const [stockItemUuid, setStockItemUuid] = useState<string | null>(filter?.stockItemUuid);
  const [partyUuid, setPartyUuid] = useState<string | null>(filter?.partyUuid);
  const [locationUuid, setLocationUuid] = useState<string | null>(filter?.locationUuid);
  const [stockBatchUuid, setStockBatchUuid] = useState<string | null>(filter?.stockBatchUuid);

  // Changing a filter or the page size goes back to the first page in the same update,
  // so no request goes out for the old page of the new filter
  const resettingSetters = useMemo(() => {
    function andFirstPage<T>(set: Dispatch<SetStateAction<T>>) {
      return (value: SetStateAction<T>) => {
        set(value);
        setCurrentPage(1);
      };
    }
    return {
      setPageSize: andFirstPage(setPageSize),
      setSearchString: andFirstPage(setSearchString),
      setStockItemUuid: andFirstPage(setStockItemUuid),
      setPartyUuid: andFirstPage(setPartyUuid),
      setLocationUuid: andFirstPage(setLocationUuid),
      setStockBatchUuid: andFirstPage(setStockBatchUuid),
    };
  }, []);

  useEffect(() => {
    setStockItemFilter({
      // stockiteminventory reads startIndex as a row offset
      startIndex: (currentPage - 1) * currentPageSize,
      v: ResourceRepresentation.Default,
      limit: currentPageSize,
      q: searchString,
      totalCount: true,
      stockItemUuid: stockItemUuid,
      partyUuid: partyUuid,
      locationUuid: locationUuid,
      stockBatchUuid: stockBatchUuid,
      includeBatchNo: true,
      excludeExpired,
    });
  }, [
    searchString,
    currentPage,
    currentPageSize,
    stockItemUuid,
    partyUuid,
    locationUuid,
    stockBatchUuid,
    excludeExpired,
  ]);

  const { items, isLoading, error, mutate } = useStockItemInventory(stockItemFilter);

  return {
    items: items.results ?? [],
    totalCount: items.totalCount,
    currentPage,
    currentPageSize,
    setCurrentPage,
    setPageSize: resettingSetters.setPageSize,
    pageSizes,
    isLoading,
    error,
    mutate,
    setSearchString: resettingSetters.setSearchString,
    setStockItemUuid: resettingSetters.setStockItemUuid,
    setLocationUuid: resettingSetters.setLocationUuid,
    setPartyUuid: resettingSetters.setPartyUuid,
    setStockBatchUuid: resettingSetters.setStockBatchUuid,
  };
}
