import { ResourceRepresentation } from '../../../core/api/api';
import { type Dispatch, type SetStateAction, useEffect, useMemo, useState } from 'react';
import { type Party } from '../../../core/api/types/Party';
import { useParties } from '../../../stock-lookups/stock-lookups.resource';
import {
  type StockItemInventoryFilter,
  useStockItemInventory,
  useStockItemTransactions,
} from '../../stock-items.resource';

/**
 * stockitemtransaction filters by party and ignores locationUuid, so a location is sent as its party.
 * A location without a party has no transactions; its own uuid matches no party, which gives an empty list.
 */
export function partyUuidForLocation(parties: Array<Party> | undefined, locationUuid: string) {
  return parties?.find((party) => party.locationUuid === locationUuid)?.uuid ?? locationUuid;
}

export function useStockItemsTransactions(filter?: StockItemInventoryFilter) {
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

  const { items: parties, isLoading: isLoadingParties, error: partiesError } = useParties();
  const transactionsFilter = useMemo(() => {
    const { locationUuid: location, ...rest } = stockItemFilter;
    return location ? { ...rest, partyUuid: partyUuidForLocation(parties?.results, location) } : rest;
  }, [stockItemFilter, parties]);

  const { items, isLoading: isLoadingTransactions, error } = useStockItemTransactions(transactionsFilter);
  // The parties only matter once a location is chosen: until they load the list can't be trusted,
  // and if they fail the location can't be matched to its party at all.
  const isFilteredByLocation = Boolean(stockItemFilter.locationUuid);
  const isLoading = isLoadingTransactions || (isFilteredByLocation && isLoadingParties);
  const locationFilterError = isFilteredByLocation ? partiesError : undefined;
  const { items: inventory } = useStockItemInventory(stockItemFilter);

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
    partyUuid: transactionsFilter.partyUuid,
    locationFilterError,
  };
}
