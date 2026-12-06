import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  StockOperationStatusNew,
  StockOperationStatusSubmitted,
  StockOperationStatusDispatched,
  StockOperationStatusReturned,
  StockOperationStatusCompleted,
  StockOperationStatusCancelled,
  StockOperationStatusRejected,
} from '../../core/api/types/stockOperation/StockOperationStatus';

export const useStockOperationStatusLabels = (): Record<string, string> => {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      [StockOperationStatusNew]: t('new', 'New'),
      [StockOperationStatusSubmitted]: t('submitted', 'Submitted'),
      [StockOperationStatusDispatched]: t('dispatched', 'Dispatched'),
      [StockOperationStatusReturned]: t('returned', 'Returned'),
      [StockOperationStatusCompleted]: t('completed', 'Completed'),
      [StockOperationStatusCancelled]: t('cancelled', 'Cancelled'),
      [StockOperationStatusRejected]: t('rejected', 'Rejected'),
    }),
    [t],
  );
};
