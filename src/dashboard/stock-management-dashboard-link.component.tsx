import React from 'react';
import { ConfigurableLink } from '@openmrs/esm-framework';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, useMatch } from 'react-router-dom';

function DashboardLink() {
  const { t } = useTranslation();
  const path = `${window.spaBase}/stock-management`;
  const active = useMatch({ path, end: false });

  return (
    <ConfigurableLink
      to={path}
      aria-current={active ? 'location' : undefined}
      className={`cds--side-nav__link${active ? ' active-left-nav-link' : ''}`}
    >
      {t('stockManagement', 'Stock management')}
    </ConfigurableLink>
  );
}

export default function StockManagementDashboardLink() {
  return (
    <BrowserRouter>
      <DashboardLink />
    </BrowserRouter>
  );
}
