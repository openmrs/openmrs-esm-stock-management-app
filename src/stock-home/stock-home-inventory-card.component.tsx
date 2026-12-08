import React from 'react';
import { useTranslation } from 'react-i18next';
import { ActionableNotification, Button } from '@carbon/react';
import { formatDate, restBaseUrl, showModal } from '@openmrs/esm-framework';
import { parseStockExpiryDate } from '../stock-operations/expiry-date.utils';
import { useHandleMutate } from '../utils';
import { useStockInventory } from './stock-home-inventory-expiry.resource';
import { daysUntil, isExpiringStock } from './stock-home.utils';
import UnavailableState from '../core/components/unavailable-state/unavailable-state.component';
import { stockManagementSessionUrl, useOverviewReadScopes } from './useOverviewReadScopes';
import styles from './stock-home-detail-card.scss';

const StockHomeInventoryCard = () => {
  const { t } = useTranslation();
  const handleMutate = useHandleMutate();
  const { canReadInventory, isLoading: scopesLoading, error: scopesError } = useOverviewReadScopes();
  const { items, isLoading, error } = useStockInventory();

  if (scopesLoading || (canReadInventory && isLoading)) {
    return null;
  }

  // Without a scope the backend returns no inventory, which would read as no alerts
  if (!scopesError && !canReadInventory) {
    return (
      <UnavailableState
        className={styles.unavailable}
        reason={t('inventoryUnavailable', "You don't have a store scope that lets you view stock items")}
      />
    );
  }

  // Checked before the data, which SWR keeps from an earlier load when a reload fails.
  if (scopesError || error) {
    return (
      <ActionableNotification
        actionButtonLabel={t('tryAgain', 'Try again')}
        closeOnEscape={false}
        hasFocus={false}
        hideCloseButton
        inline
        kind="error"
        lowContrast
        onActionButtonClick={() =>
          handleMutate(scopesError ? stockManagementSessionUrl : `${restBaseUrl}/stockmanagement/stockitem`)
        }
        role="alert"
        title={t('inventoryAlertsLoadError', "Couldn't load inventory alerts")}
      />
    );
  }

  const now = new Date();
  const expiringItems = items
    .filter((item) => isExpiringStock(item, now))
    .sort((a, b) => (daysUntil(a.expiration, now) ?? 0) - (daysUntil(b.expiration, now) ?? 0));

  if (expiringItems.length === 0) {
    return <p className={styles.content}>{t('noInventoryAlerts', 'No inventory alerts to display')}</p>;
  }

  const itemsToDisplay = expiringItems.slice(0, 5);

  const launchExpiredStockModal = () => {
    const dispose = showModal('expired-stock-modal', {
      closeModal: () => dispose(),
      expiredStock: expiringItems,
    });
  };

  return (
    <>
      {itemsToDisplay.map((item, index) => (
        <div className={styles.card} key={`${item.stockItemUuid}-${item.stockBatchUuid}-${index}`}>
          <div className={styles.cardText}>
            <p>
              {t('expiresOn', 'Expires {{date}}', {
                date: formatDate(parseStockExpiryDate(item.expiration), { time: false, noToday: true }),
              })}
            </p>
            <p>
              <strong>{item.itemName}</strong> {t('batchNumberLabel', 'Batch number:')} {item.batchNumber}{' '}
              {t('quantityLabel', 'Quantity:')} {item.quantity} {item.quantityUoM || item.dispensingUnitName}
            </p>
          </div>
        </div>
      ))}
      <Button kind="ghost" onClick={launchExpiredStockModal} size="sm">
        {t('viewAll', 'View All')}
      </Button>
    </>
  );
};

export default StockHomeInventoryCard;
