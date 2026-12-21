import { ResourceRepresentation } from '../../../core/api/api';
import { type Dispatch, type SetStateAction, useCallback, useEffect, useMemo, useState } from 'react';
import { useParties } from '../../../stock-lookups/stock-lookups.resource';
import {
  type StockItemInventoryFilter,
  type StockItemTransactionFilter,
  useStockItemInventory,
  useStockItemTransactions,
} from '../../stock-items.resource';

export function useStockItemsTransactions(filter?: StockItemInventoryFilter) {
  const pageSizes = [10, 20, 30, 40, 50];
  const [currentPageSize, setPageSize] = useState(10);
  const [searchString, setSearchString] = useState<string | null>(filter?.q ?? null);

  const [currentPage, setCurrentPage] = useState(1);

  const [stockItemUuid, setStockItemUuid] = useState<string | null>(filter?.stockItemUuid);
  const [partyUuid, setPartyUuid] = useState<string | null>(filter?.partyUuid);
  const [locationUuid, setLocationUuid] = useState<string | null>(filter?.locationUuid);
  const [stockBatchUuid, setStockBatchUuid] = useState<string | null>(filter?.stockBatchUuid);

  useEffect(() => {
    if (filter?.stockItemUuid !== undefined) {
      setStockItemUuid(filter.stockItemUuid);
    }
  }, [filter?.stockItemUuid]);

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

  const { items: partiesData, isLoading: isPartiesLoading, error: partiesError, mutate: mutateParties } = useParties();
  const resolvedPartyUuid = useMemo(() => {
    if (partyUuid) {
      return partyUuid;
    }
    if (!locationUuid || partiesError) {
      return undefined;
    }
    return partiesData?.results?.find((party) => party.locationUuid === locationUuid)?.uuid;
  }, [locationUuid, partiesData?.results, partiesError, partyUuid]);

  const waitingForLocationParty = Boolean(locationUuid) && !partyUuid && isPartiesLoading;
  const partyLookupError = Boolean(locationUuid) && !partyUuid ? partiesError : undefined;
  const unresolvedLocationParty =
    Boolean(locationUuid) && !partyUuid && !isPartiesLoading && (!resolvedPartyUuid || Boolean(partiesError));

  // stockitemtransaction only filters by partyUuid (never locationUuid) and reads startIndex as a 0-based page number.
  const transactionFilter = useMemo<StockItemTransactionFilter | null>(() => {
    if (waitingForLocationParty || unresolvedLocationParty) {
      return null;
    }
    return {
      startIndex: currentPage - 1,
      v: filter?.v || ResourceRepresentation.Default,
      limit: currentPageSize,
      q: searchString,
      totalCount: true,
      stockItemUuid,
      partyUuid: resolvedPartyUuid,
      stockBatchUuid,
    };
  }, [
    currentPage,
    currentPageSize,
    filter?.v,
    resolvedPartyUuid,
    searchString,
    stockBatchUuid,
    stockItemUuid,
    unresolvedLocationParty,
    waitingForLocationParty,
  ]);

  // stockiteminventory reads startIndex as a row offset, unlike stockitemtransaction.
  const inventoryFilter = useMemo<StockItemInventoryFilter | null>(() => {
    if (waitingForLocationParty || unresolvedLocationParty) {
      return null;
    }
    return {
      startIndex: (currentPage - 1) * currentPageSize,
      v: filter?.v || ResourceRepresentation.Default,
      limit: currentPageSize,
      q: searchString,
      totalCount: true,
      stockItemUuid,
      partyUuid: resolvedPartyUuid,
      locationUuid,
      stockBatchUuid,
    };
  }, [
    currentPage,
    currentPageSize,
    filter?.v,
    locationUuid,
    resolvedPartyUuid,
    searchString,
    stockBatchUuid,
    stockItemUuid,
    unresolvedLocationParty,
    waitingForLocationParty,
  ]);

  const { items, isLoading, error, mutate: mutateTransactions } = useStockItemTransactions(transactionFilter);
  const { items: inventory, mutate: mutateInventory } = useStockItemInventory(inventoryFilter);

  const mutate = useCallback(async () => {
    await Promise.all([
      locationUuid && !partyUuid && (partiesError || !resolvedPartyUuid) ? mutateParties?.() : Promise.resolve(),
      transactionFilter ? mutateTransactions?.() : Promise.resolve(),
      inventoryFilter ? mutateInventory?.() : Promise.resolve(),
    ]);
  }, [
    inventoryFilter,
    locationUuid,
    mutateInventory,
    mutateParties,
    mutateTransactions,
    partiesError,
    partyUuid,
    resolvedPartyUuid,
    transactionFilter,
  ]);

  const tableHeaders = useMemo(
    () => [
      {
        key: 'date',
        header: 'Date',
      },
      {
        key: 'location',
        header: 'Location',
      },
      {
        key: 'transaction',
        header: 'Transaction',
      },
      {
        key: 'in',
        header: 'IN',
      },
      {
        key: 'out',
        header: 'OUT',
      },
      {
        key: 'batch',
        header: 'Batch',
      },
      {
        key: 'reference',
        header: 'Reference',
      },
      {
        key: 'status',
        header: 'Status',
      },
    ],
    [],
  );

  const binCardHeaders = useMemo(
    () => [
      {
        key: 'date',
        header: 'Date',
      },
      {
        key: 'location',
        header: 'Location',
      },
      {
        key: 'transaction',
        header: 'Transaction',
      },
      {
        key: 'totalin',
        header: 'IN',
      },
      {
        key: 'totalout',
        header: 'OUT',
      },
      {
        key: 'batch',
        header: 'Batch',
      },
      {
        key: 'balance',
        header: 'Balance',
      },
      {
        key: 'reference',
        header: 'Reference',
      },
      {
        key: 'status',
        header: 'Status',
      },
    ],
    [],
  );

  return {
    items: transactionFilter ? items.results : [],
    totalCount: transactionFilter ? items.totalCount : 0,
    currentPage,
    currentPageSize,
    setCurrentPage,
    setPageSize: resettingSetters.setPageSize,
    pageSizes,
    isLoading: isLoading || waitingForLocationParty,
    error: partyLookupError || error,
    partiesError: partyLookupError,
    mutate,
    setSearchString: resettingSetters.setSearchString,
    setStockItemUuid: resettingSetters.setStockItemUuid,
    setLocationUuid: resettingSetters.setLocationUuid,
    setPartyUuid: resettingSetters.setPartyUuid,
    setStockBatchUuid: resettingSetters.setStockBatchUuid,
    locationUuid,
    partyUuid: resolvedPartyUuid,
    tableHeaders,
    binCardHeaders,
    inventory: inventory,
  };
}
