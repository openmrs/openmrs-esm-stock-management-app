import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './stock-home-detail-card.scss';

interface OverviewUnavailableProps {
  reason: string;
}

const OverviewUnavailable: React.FC<OverviewUnavailableProps> = ({ reason }) => {
  const { t } = useTranslation();

  return (
    <div className={styles.content}>
      <p>{t('unavailable', 'Unavailable')}</p>
      <p className={styles.unavailableReason}>{reason}</p>
    </div>
  );
};

export default OverviewUnavailable;
