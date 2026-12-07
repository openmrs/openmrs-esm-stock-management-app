import React from 'react';
import NoStoreScopeNotice, {
  useLacksStockOperationsScope,
} from '../core/components/no-store-scope/no-store-scope-notice.component';
import StockHomeDetailCards from './stock-home-detail-cards.component';
import StockManagementMetrics from './stock-home-metrics.component';

export default function StockHomeLandingPage() {
  const { lacksOperationsScope } = useLacksStockOperationsScope();

  return (
    <div style={{ backgroundColor: 'white' }}>
      {lacksOperationsScope && <NoStoreScopeNotice variant="banner" />}
      <StockManagementMetrics />
      <StockHomeDetailCards />
    </div>
  );
}
