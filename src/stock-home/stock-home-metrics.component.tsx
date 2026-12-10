import React from 'react';
import { useTranslation } from 'react-i18next';
import { restBaseUrl, useConfig } from '@openmrs/esm-framework';
import { ResourceRepresentation } from '../core/api/api';
import { type ConfigObject } from '../config-schema';
import { useHandleMutate } from '../utils';
import { useDisposalList } from './useDisposalList';
import { useStockInventory } from './stock-home-inventory-expiry.resource';
import { useStockInventoryItems } from './stock-home-inventory-items.resource';
import MetricsCard from '../core/components/card/metrics-card-component';
import {
  getDisposalReasonCategory,
  getStockLevels,
  isExpiringStock,
  isExpiringWithinSixMonths,
} from './stock-home.utils';
import styles from './stock-home.scss';

const StockManagementMetrics: React.FC = () => {
  const { t } = useTranslation();
  const config = useConfig<ConfigObject>();
  const handleMutate = useHandleMutate();
  const { items: inventoryItems, isLoading: inventoryLoading, error: inventoryError } = useStockInventory();
  const { items: stockItems, error: stockItemsError } = useStockInventoryItems();
  const {
    items: disposedItems,
    isLoading: disposedLoading,
    error: disposedError,
  } = useDisposalList({
    v: ResourceRepresentation.Full,
    totalCount: true,
  });
  const now = new Date();
  const expiringItems = inventoryItems.filter((item) => isExpiringStock(item, now));
  const sixMonthsExpiryStocks = inventoryItems.filter((item) => isExpiringWithinSixMonths(item, now));
  const { outOfStock, understocked } = getStockLevels(stockItems, inventoryItems, now);
  const expiredItems = disposedItems.filter((item) => getDisposalReasonCategory(item, config) === 'expired');
  const poorQualityItems = disposedItems.filter((item) => getDisposalReasonCategory(item, config) === 'poorQuality');

  const retryInventory = () => handleMutate(`${restBaseUrl}/stockmanagement/stockitem`);
  const retryDisposals = () => handleMutate(`${restBaseUrl}/stockmanagement/stockoperation`);

  return (
    <div className={styles.cardContainer}>
      <MetricsCard
        count={{
          expiry6monthsLabel: t('within180Days', 'Within 180 days'),
          expiry6months: sixMonthsExpiryStocks,
        }}
        error={inventoryError || stockItemsError}
        headerLabel={t('expiringStock', 'Expiring stock')}
        isLoading={inventoryLoading}
        label={t('withinNoticePeriod', 'Within notice period')}
        onRetry={retryInventory}
        value={expiringItems.length}
      />
      <MetricsCard
        error={inventoryError || stockItemsError}
        isLoading={inventoryLoading}
        onRetry={retryInventory}
        label={t('outOfStock', 'Out of stock')}
        headerLabel={t('outOfStock', 'Out of stock')}
        outOfStockCount={{
          itemsBelowMinLabel: t('understockedItems', 'Understocked items'),
          itemsBelowMin: understocked,
        }}
        value={outOfStock.length}
      />
      <MetricsCard
        disposedCount={{
          expiredLabel: t('expired', 'Expired'),
          expired: expiredItems,
          poorQualityLabel: t('poorQuality', 'Poor Quality'),
          poorQuality: poorQualityItems,
        }}
        error={disposedError}
        headerLabel={t('disposedStock', 'Disposed stock')}
        isLoading={disposedLoading}
        label={t('disposedStock', 'Disposed stock')}
        onRetry={retryDisposals}
        value={disposedItems.length}
      />
    </div>
  );
};
export default StockManagementMetrics;
