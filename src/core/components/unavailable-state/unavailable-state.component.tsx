import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './unavailable-state.scss';

interface UnavailableStateProps {
  className?: string;
  /** Why the data isn't available, shown under the "Unavailable" label */
  reason: string;
}

const UnavailableState: React.FC<UnavailableStateProps> = ({ className, reason }) => {
  const { t } = useTranslation();

  return (
    <div className={className}>
      <p className={styles.label}>{t('unavailable', 'Unavailable')}</p>
      <p className={styles.reason}>{reason}</p>
    </div>
  );
};

export default UnavailableState;
