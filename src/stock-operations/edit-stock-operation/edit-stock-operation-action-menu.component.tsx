import React, { useCallback, useEffect, useMemo } from 'react';
import { Button, InlineLoading } from '@carbon/react';
import { Edit } from '@carbon/react/icons';
import { showSnackbar } from '@openmrs/esm-framework';
import { useTranslation } from 'react-i18next';
import { type StockOperationDTO } from '../../core/api/types/stockOperation/StockOperationDTO';
import { launchStockoperationAddOrEditWorkSpace } from '../stock-operation.utils';
import { useStockOperationAndItems } from '../stock-operations.resource';
import useFilteredOperationTypesByRoles from '../stock-operations-forms/hooks/useFilteredOperationTypesByRoles';
import styles from './edit-stock-operation-button.scss';

interface EditStockOperationActionMenuProps {
  stockOperation: StockOperationDTO;
  showIcon?: boolean;
  showprops?: boolean;
  skipFetch?: boolean;
}
const EditStockOperationActionMenu: React.FC<EditStockOperationActionMenuProps> = ({
  stockOperation: _stockOperation,
  showIcon = true,
  showprops = true,
  skipFetch = false,
}) => {
  const { t } = useTranslation();

  const {
    error: operationTypesError,
    isLoading: isOperationTypesLoading,
    operationTypes,
  } = useFilteredOperationTypesByRoles();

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

  const handleLaunchWorkspace = useCallback(() => {
    launchStockoperationAddOrEditWorkSpace(
      activeOperationType,
      stockOperation,
      stockOperation?.requisitionStockOperationUuid,
    );
  }, [activeOperationType, stockOperation]);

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
      className={styles.editStockButton}
      kind="ghost"
      size="sm"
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
