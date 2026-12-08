import React from 'react';
import dayjs from 'dayjs';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import { useTranslation } from 'react-i18next';
import { isEmpty } from 'lodash-es';
import { ActionableNotification, InlineLoading, Tile } from '@carbon/react';
import styles from './metrics-card.scss';

dayjs.extend(isSameOrBefore);

interface MetricsCardProps {
  label: string;
  value: number;
  headerLabel: string;
  children?: React.ReactNode;
  count?: { expiry6monthsLabel: string; expiry6months: Array<any> };
  outOfStockCount?: {
    itemsBelowMinLabel: string;
    itemsBelowMin?: Array<any>;
    itemsAboveMaxLabel?: string;
    itemsAboveMax?: Array<any>;
  };
  disposedCount?: { expiredLabel: string; expired: Array<any>; poorQualityLabel: string; poorQuality: Array<any> };
  /** Set when the data behind this tile failed to load. The tile then shows the error instead of its counts. */
  error?: unknown;
  /** Set while the data behind this tile is loading. The tile then shows a loading indicator instead of its counts. */
  isLoading?: boolean;
  onRetry?: () => void;
  /** Set when the user can't read the data behind this tile. The tile then shows it as unavailable, with this reason, instead of its counts. */
  unavailableReason?: string;
}
const MetricsCard: React.FC<MetricsCardProps> = ({
  label,
  value,
  headerLabel,
  children,
  count,
  outOfStockCount,
  disposedCount,
  error,
  isLoading,
  onRetry,
  unavailableReason,
}) => {
  const { t } = useTranslation();

  return (
    <Tile className={styles.tileContainer}>
      <div className={styles.tileHeader}>
        <div className={styles.headerLabelContainer}>
          <label className={styles.headerLabel}>{headerLabel}</label>
          {children}
        </div>
      </div>
      {error ? (
        <ActionableNotification
          actionButtonLabel={t('tryAgain', 'Try again')}
          closeOnEscape={false}
          hasFocus={false}
          hideCloseButton
          inline
          kind="error"
          lowContrast
          onActionButtonClick={onRetry}
          role="alert"
          title={t('couldNotLoad', "Couldn't load")}
        />
      ) : isLoading ? (
        <InlineLoading description={t('loading', 'Loading')} />
      ) : unavailableReason ? (
        <div>
          <p className={styles.unavailableLabel}>{t('unavailable', 'Unavailable')}</p>
          <p className={styles.unavailableReason}>{unavailableReason}</p>
        </div>
      ) : (
        <div className={styles.metricsGrid}>
          <div>
            <label className={styles.totalsLabel}>{label}</label>
            <p className={styles.totalsValue}>{value}</p>
          </div>
          {!isEmpty(count) && (
            <div className={styles.countGrid}>
              <span />
              <span className={styles.in6MonthsLabel}>{count.expiry6monthsLabel}</span>
              <p />
              <p className={styles.in6MonthsValue}>{count.expiry6months?.length}</p>
            </div>
          )}
          {!isEmpty(outOfStockCount) && (
            <div className={styles.countGrid}>
              <span className={styles.belowMinLabel}>{outOfStockCount.itemsBelowMinLabel}</span>
              {outOfStockCount.itemsAboveMax && (
                <span className={styles.aboveMaxLabel}>{outOfStockCount.itemsAboveMaxLabel}</span>
              )}
              <p className={styles.belowMinValue}>{outOfStockCount.itemsBelowMin?.length}</p>
              {outOfStockCount.itemsAboveMax && (
                <p className={styles.aboveMaxValue}>{outOfStockCount.itemsAboveMax.length}</p>
              )}
            </div>
          )}
          {!isEmpty(disposedCount) && (
            <div className={styles.countGrid}>
              <span className={styles.expiredLabel}>{disposedCount.expiredLabel}</span>
              <span className={styles.poorQualityLabel}>{disposedCount.poorQualityLabel}</span>
              <p className={styles.expiredValue}>{disposedCount.expired?.length}</p>
              <p className={styles.poorQualityValue}>{disposedCount.poorQuality?.length}</p>
            </div>
          )}
        </div>
      )}
    </Tile>
  );
};
export default MetricsCard;
