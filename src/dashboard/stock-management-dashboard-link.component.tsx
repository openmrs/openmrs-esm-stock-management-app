import React from 'react';
import { useTranslation } from 'react-i18next';
import { ConfigurableLink } from '@openmrs/esm-framework';

export default function StockManagementDashboardLink() {
  const { t } = useTranslation();

  return (
    <ConfigurableLink className="cds--side-nav__link" to="${openmrsSpaBase}/stock-management">
      {t('stockManagement', 'Stock management')}
    </ConfigurableLink>
  );
}
