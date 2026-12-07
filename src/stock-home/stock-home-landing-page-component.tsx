import React from 'react';
import NoStoreScopeNotice from '../core/components/no-store-scope/no-store-scope-notice.component';
import { useStockManagementSession } from '../stock-lookups/stock-lookups.resource';
import StockHomeDetailCards from './stock-home-detail-cards.component';
import StockManagementMetrics from './stock-home-metrics.component';

export default function StockHomeLandingPage() {
  const { privilegeScopes, isLoading, error } = useStockManagementSession();
  const hasNoStoreScope = !isLoading && !error && Array.isArray(privilegeScopes) && privilegeScopes.length === 0;

  return (
    <div style={{ backgroundColor: 'white' }}>
      {hasNoStoreScope && <NoStoreScopeNotice variant="banner" />}
      <StockManagementMetrics />
      <StockHomeDetailCards />
    </div>
  );
}
