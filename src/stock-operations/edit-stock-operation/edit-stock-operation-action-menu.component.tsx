import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, InlineLoading } from '@carbon/react';
import { Edit } from '@carbon/react/icons';
import { showSnackbar } from '@openmrs/esm-framework';
import { useTranslation } from 'react-i18next';
import { type StockOperationDTO } from '../../core/api/types/stockOperation/StockOperationDTO';
import { useStockOperationTypes } from '../../stock-lookups/stock-lookups.resource';
import { launchStockoperationAddOrEditWorkSpace } from '../stock-operation.utils';
import { getStockOperation, useStockOperationAndItems } from '../stock-operations.resource';
import styles from './edit-stock-operation-button.scss';

interface EditStockOperationActionMenuProps {
  stockOperation: StockOperationDTO;
  showIcon?: boolean;
  showprops?: boolean;
  skipFetch?: boolean;
  className?: string;
}
const EditStockOperationActionMenu: React.FC<EditStockOperationActionMenuProps> = ({
  stockOperation: _stockOperation,
  showIcon = true,
  showprops = true,
  skipFetch = false,
  className,
}) => {
  const { t } = useTranslation();
  const [isLaunching, setIsLaunching] = useState(false);

  const {
    error: operationTypesError,
    isLoading: isOperationTypesLoading,
    types: { results: operationTypes },
  } = useStockOperationTypes();

  const {
    isLoading: isStockOperationLoading,
    items: fetchedStockOperation,
    error: stockOperationError,
  } = useStockOperationAndItems(skipFetch ? '' : _stockOperation?.uuid);

  const stockOperation = skipFetch ? _stockOperation : fetchedStockOperation;

  const activeOperationType = useMemo(
    () => operationTypes?.find((op) => op?.operationType === stockOperation?.operationType),
    [operationTypes, stockOperation],
  );

  const handleLaunchWorkspace = useCallback(async () => {
    if (!activeOperationType) {
      showSnackbar({
        kind: 'error',
        title: t('stockOperationLoadError', 'Error loading stock operation'),
        subtitle: t('stockOperationTypeNotFound', 'Stock operation type not found'),
      });
      return;
    }

    if (skipFetch && stockOperation?.uuid) {
      setIsLaunching(true);
      try {
        const response = await getStockOperation(stockOperation.uuid);
        const fullOperation = response?.data ?? stockOperation;
        launchStockoperationAddOrEditWorkSpace(
          activeOperationType,
          fullOperation,
          fullOperation?.requisitionStockOperationUuid,
        );
      } catch (error) {
        showSnackbar({
          kind: 'error',
          title: t('stockOperationLoadError', 'Error loading stock operation'),
          subtitle: error instanceof Error ? error.message : '',
        });
      } finally {
        setIsLaunching(false);
      }
      return;
    }

    launchStockoperationAddOrEditWorkSpace(
      activeOperationType,
      stockOperation,
      stockOperation?.requisitionStockOperationUuid,
    );
  }, [activeOperationType, skipFetch, stockOperation, t]);

  useEffect(() => {
    if (operationTypesError || stockOperationError) {
      showSnackbar({
        kind: 'error',
        title: t('stockOperationLoadError', 'Error loading stock operation'),
        subtitle: operationTypesError?.message || stockOperationError?.message || '',
      });
    }
  }, [operationTypesError, stockOperationError, t]);

  if (isOperationTypesLoading || isStockOperationLoading) {
    return <InlineLoading status="active" iconDescription="Loading" />;
  }

  if (operationTypesError || stockOperationError) {
    return <>--</>;
  }

  return (
    <Button
      className={className ? `${styles.editStockButton} ${className}` : styles.editStockButton}
      kind="ghost"
      size="sm"
      disabled={isLaunching}
      onClick={handleLaunchWorkspace}
      renderIcon={showIcon ? () => <Edit size={16} /> : undefined}
      hasIconOnly={showIcon && !showprops}
      iconDescription={t('editStockOperation', 'Edit stock operation')}
    >
      {showprops && <span className={styles.operationNumberText}>{stockOperation?.operationNumber}</span>}
    </Button>
  );
};

export default EditStockOperationActionMenu;
