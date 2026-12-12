import React, { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { formatDisplayDate } from '../../../core/utils/datetimeUtils';
import { parseStockExpiryDate } from '../../../stock-operations/expiry-date.utils';
import { useStockItemBatchInformationHook } from './batch-information.resource';
import BatchInformationLocationsFilter from './batch-information-locations/batch-information-locations-filter.component';
import DataList from '../../../core/components/table/table.component';

interface BatchInformationProps {
  onSubmit?: () => void;
  stockItemUuid: string;
}

const BatchInformation: React.FC<BatchInformationProps> = ({ stockItemUuid }) => {
  const {
    isLoading,
    error,
    mutate,
    items,
    totalCount,
    currentPage,
    setCurrentPage,
    currentPageSize,
    setPageSize,
    setStockItemUuid,
    setLocationUuid,
  } = useStockItemBatchInformationHook({ stockItemUuid });
  const { t } = useTranslation();
  const { control } = useForm({});

  useEffect(() => {
    setStockItemUuid(stockItemUuid);
  }, [stockItemUuid, setStockItemUuid]);
  const tableHeaders = useMemo(
    () => [
      {
        key: 'location',
        header: t('location', 'Location'),
      },
      {
        key: 'batch',
        header: t('batchNumber', 'Batch number'),
      },
      {
        key: 'quantity',
        header: t('quantity', 'Quantity'),
      },
      {
        key: 'packaging',
        header: t('packagingUnit', 'Packaging Unit'),
      },
      {
        key: 'expires',
        header: t('expires', 'Expires'),
      },
    ],
    [t],
  );

  const tableRows = useMemo(() => {
    return items?.map((row, index) => ({
      ...row,
      id: `${row.partyUuid}${row.stockBatchUuid}${index}`,
      key: `${row.partyUuid}${row.stockBatchUuid}${index}`,
      uuid: `${row.partyUuid}${row.stockBatchUuid}${index}`,
      expires: row?.expiration ? formatDisplayDate(parseStockExpiryDate(row.expiration)) : '',
      location: row?.partyName,
      quantity: row?.quantity?.toLocaleString() ?? '',
      batch: row.batchNumber ?? '',
      packaging: `${row.quantityUoM ?? ''} of ${row.quantityFactor ?? ''}`,
    }));
  }, [items]);

  return (
    <DataList
      isLoading={isLoading}
      error={error}
      errorTitle={t('batchesLoadError', "Couldn't load this item's batches")}
      onRetry={mutate}
      children={() => (
        <>
          <BatchInformationLocationsFilter
            control={control}
            onLocationIdChange={(q) => {
              setLocationUuid(q);
            }}
            placeholder={t('filterByLocation', 'Filter by Location')}
            name="BatchLocationUuid"
            controllerName="BatchLocationUuid"
          />
        </>
      )}
      columns={tableHeaders}
      data={tableRows}
      totalItems={totalCount}
      goToPage={setCurrentPage}
      page={currentPage}
      onPageSizeChange={setPageSize}
      pageSize={currentPageSize}
      hasToolbar={true}
    />
  );
};

export default BatchInformation;
