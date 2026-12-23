import { ResourceRepresentation } from '../../../core/api/api';
import { type Dispatch, type SetStateAction, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  type StockItemInventoryFilter,
  useStockItemInventory,
  useStockItemTransactions,
} from '../../stock-items.resource';

export function useStockItemsTransactions(filter?: StockItemInventoryFilter) {
  const { t } = useTranslation();
  const [stockItemFilter, setStockItemFilter] = useState<StockItemInventoryFilter>({
    startIndex: 0,
    v: filter?.v || ResourceRepresentation.Default,
    limit: 10,
    q: filter?.q,
    totalCount: true,
  });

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
      // stockitemtransaction reads startIndex as a page number, unlike stockiteminventory
      startIndex: currentPage - 1,
      v: ResourceRepresentation.Default,
      limit: currentPageSize,
      q: searchString,
      totalCount: true,
      stockItemUuid: stockItemUuid,
      partyUuid: partyUuid,
      locationUuid: locationUuid,
      stockBatchUuid: stockBatchUuid,
    });
  }, [searchString, currentPage, currentPageSize, stockItemUuid, partyUuid, locationUuid, stockBatchUuid]);

  const { items, isLoading, error } = useStockItemTransactions(stockItemFilter);
  const { items: inventory } = useStockItemInventory(stockItemFilter);

  const tableHeaders = useMemo(
    () => [
      {
        key: 'date',
        header: t('date', 'Date'),
      },
      {
        key: 'location',
        header: t('location', 'Location'),
      },
      {
        key: 'transaction',
        header: t('transaction', 'Transaction'),
      },
      {
        key: 'in',
        header: t('quantityIn', 'IN'),
      },
      {
        key: 'out',
        header: t('quantityOut', 'OUT'),
      },
      {
        key: 'batch',
        header: t('transactionBatch', 'Batch'),
      },
      {
        key: 'reference',
        header: t('reference', 'Reference'),
      },
      {
        key: 'status',
        header: t('status', 'Status'),
      },
    ],
    [t],
  );

  const binCardHeaders = useMemo(
    () => [
      {
        key: 'date',
        header: t('date', 'Date'),
      },
      {
        key: 'location',
        header: t('location', 'Location'),
      },
      {
        key: 'transaction',
        header: t('transaction', 'Transaction'),
      },
      {
        key: 'totalin',
        header: t('quantityIn', 'IN'),
      },
      {
        key: 'totalout',
        header: t('quantityOut', 'OUT'),
      },
      {
        key: 'batch',
        header: t('transactionBatch', 'Batch'),
      },
      {
        key: 'balance',
        header: t('balance', 'Balance'),
      },
      {
        key: 'reference',
        header: t('reference', 'Reference'),
      },
      {
        key: 'status',
        header: t('status', 'Status'),
      },
    ],
    [t],
  );

  return {
    items: items.results,
    totalCount: items.totalCount,
    currentPage,
    currentPageSize,
    setCurrentPage,
    setPageSize: resettingSetters.setPageSize,
    pageSizes,
    isLoading,
    error,
    setSearchString: resettingSetters.setSearchString,
    tableHeaders,
    setStockItemUuid: resettingSetters.setStockItemUuid,
    setLocationUuid: resettingSetters.setLocationUuid,
    setPartyUuid: resettingSetters.setPartyUuid,
    setStockBatchUuid: resettingSetters.setStockBatchUuid,
    binCardHeaders,
    inventory: inventory,
  };
}
