import React from 'react';
import { DataTableSkeleton } from '@carbon/react';
import NoStoreScopeNotice from '../core/components/no-store-scope/no-store-scope-notice.component';
import { useStockManagementSession } from '../stock-lookups/stock-lookups.resource';
import StockOperations from './stock-operations-table.component';

function StockOperationsComponent() {
  const { privilegeScopes, isLoading, error } = useStockManagementSession();
  const hasNoStoreScope = !isLoading && !error && Array.isArray(privilegeScopes) && privilegeScopes.length === 0;

  return (
    <div style={{ margin: '1rem' }}>
      {isLoading ? (
        <DataTableSkeleton role="progressbar" />
      ) : hasNoStoreScope ? (
        <NoStoreScopeNotice variant="empty-state" />
      ) : (
        <StockOperations />
      )}
    </div>
  );
}

export default StockOperationsComponent;
