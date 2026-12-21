import { useMemo } from 'react';
import { restBaseUrl } from '@openmrs/esm-framework';
import { APP_STOCKMANAGEMENT_STOCKITEMS, APP_STOCKMANAGEMENT_STOCKOPERATIONS } from '../constants';
import { OperationType } from '../core/api/types/stockOperation/StockOperationType';
import { useStockManagementSession } from '../stock-lookups/stock-lookups.resource';

export const stockManagementSessionUrl = `${restBaseUrl}/stockmanagement/session`;

/**
 * Says which Overview figures the current user's store scopes let them read. The backend returns no
 * inventory without a scope that grants the stock items privilege, and no stock operations of a type
 * without a scope that grants the stock operations privilege for that type. Only the read privileges
 * count here. Each flag stays false until the session loads.
 */
export function useOverviewReadScopes() {
  const { privilegeScopes, isLoading, error } = useStockManagementSession();

  return useMemo(() => {
    const canReadOperations = (operationType: OperationType) =>
      Boolean(
        privilegeScopes?.some(
          (scope) => scope.privilege === APP_STOCKMANAGEMENT_STOCKOPERATIONS && scope.operationType === operationType,
        ),
      );

    return {
      canReadInventory: Boolean(privilegeScopes?.some((scope) => scope.privilege === APP_STOCKMANAGEMENT_STOCKITEMS)),
      canReadReceipts: canReadOperations(OperationType.RECEIPT_OPERATION_TYPE),
      canReadIssues: canReadOperations(OperationType.STOCK_ISSUE_OPERATION_TYPE),
      canReadDisposals: canReadOperations(OperationType.DISPOSED_OPERATION_TYPE),
      isLoading,
      error,
    };
  }, [privilegeScopes, isLoading, error]);
}
