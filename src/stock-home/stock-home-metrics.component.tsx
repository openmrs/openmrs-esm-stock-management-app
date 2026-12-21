import React from 'react';
import { useTranslation } from 'react-i18next';
import { restBaseUrl, useConfig } from '@openmrs/esm-framework';
import { ResourceRepresentation } from '../core/api/api';
import { type ConfigObject } from '../config-schema';
import { useHandleMutate } from '../utils';
import { useDisposalList } from './useDisposalList';
import { useStockInventory } from './stock-home-inventory-expiry.resource';
import { useStockInventoryItems } from './stock-home-inventory-items.resource';
import { stockManagementSessionUrl, useOverviewReadScopes } from './useOverviewReadScopes';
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
  const { canReadInventory, canReadDisposals, isLoading: scopesLoading, error: scopesError } = useOverviewReadScopes();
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
  const retrySession = () => handleMutate(stockManagementSessionUrl);

  // Without a matching scope the backend returns nothing, which would read as zero stock or zero disposals
  const inventoryTileState = {
    error: scopesError || (canReadInventory ? inventoryError || stockItemsError : undefined),
    isLoading: scopesLoading || (canReadInventory && inventoryLoading),
    onRetry: scopesError ? retrySession : retryInventory,
    unavailableReason: canReadInventory
      ? undefined
      : t('inventoryUnavailable', "You don't have a store scope that lets you view stock items"),
  };
  const disposedTileState = {
    error: scopesError || (canReadDisposals ? disposedError : undefined),
    isLoading: scopesLoading || (canReadDisposals && disposedLoading),
    onRetry: scopesError ? retrySession : retryDisposals,
    unavailableReason: canReadDisposals
      ? undefined
      : t('disposalsUnavailable', "You don't have a store scope that lets you view disposals"),
  };

  return (
    <div className={styles.cardContainer}>
      <MetricsCard
        count={{
          expiry6monthsLabel: t('within180Days', 'Within 180 days'),
          expiry6months: sixMonthsExpiryStocks,
        }}
        {...inventoryTileState}
        headerLabel={t('expiringStock', 'Expiring stock')}
        label={t('withinNoticePeriod', 'Within notice period')}
        value={expiringItems.length}
      />
      <MetricsCard
        {...inventoryTileState}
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
        {...disposedTileState}
        headerLabel={t('disposedStock', 'Disposed stock')}
        label={t('disposedStock', 'Disposed stock')}
        value={disposedItems.length}
      />
    </div>
  );
};
export default StockManagementMetrics;
