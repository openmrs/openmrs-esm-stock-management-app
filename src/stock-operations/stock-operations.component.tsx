import React from 'react';
import { DataTableSkeleton } from '@carbon/react';
import { useTranslation } from 'react-i18next';
import NoStoreScopeNotice, {
  useLacksStockOperationsScope,
} from '../core/components/no-store-scope/no-store-scope-notice.component';
import StockOperations from './stock-operations-table.component';
import styles from './stock-operations-table.scss';

function StockOperationsComponent() {
  const { t } = useTranslation();
  const { canViewOperations, isLoading, lacksOperationsScope } = useLacksStockOperationsScope();

  return (
    <div style={{ margin: '1rem' }}>
      {canViewOperations && isLoading ? (
        <DataTableSkeleton
          className={styles.dataTableSkeleton}
          columnCount={5}
          role="progressbar"
          rowCount={5}
          showHeader={false}
          zebra
        />
      ) : lacksOperationsScope ? (
        <>
          <h2 className={styles.tableHeader}>
            {t('stockOperationsTableHeader', 'Stock operations to track movement of stock.')}
          </h2>
          <NoStoreScopeNotice variant="empty-state" />
        </>
      ) : (
        <StockOperations />
      )}
    </div>
  );
}

export default StockOperationsComponent;
