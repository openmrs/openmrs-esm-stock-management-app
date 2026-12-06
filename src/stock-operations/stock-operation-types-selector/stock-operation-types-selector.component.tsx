import React, { useCallback, useEffect, useMemo } from 'react';
import useSWRImmutable from 'swr/immutable';
import { ButtonSkeleton, OverflowMenu, OverflowMenuItem } from '@carbon/react';
import { OverflowMenuVertical } from '@carbon/react/icons';
import { useTranslation } from 'react-i18next';
import { openmrsFetch, restBaseUrl, showSnackbar } from '@openmrs/esm-framework';
import { TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE } from '../../constants';
import { OperationType, type StockOperationType } from '../../core/api/types/stockOperation/StockOperationType';
import { launchStockoperationAddOrEditWorkSpace } from '../stock-operation.utils';
import useFilteredOperationTypesByRoles from '../stock-operations-forms/hooks/useFilteredOperationTypesByRoles';

const ALLOW_STOCK_ISSUE_WITHOUT_REQUISITION = 'stockmanagement.allowStockIssueWithoutRequisition';

const StockOperationTypesSelector = () => {
  const { t } = useTranslation();
  const {
    error,
    isLoading: isOpTypesLoading,
    operationTypes,
  } = useFilteredOperationTypesByRoles(TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE);

  const hasStockIssue = operationTypes.some((op) => op.operationType === OperationType.STOCK_ISSUE_OPERATION_TYPE);
  const { data: settingData, isLoading: isSettingLoading } = useSWRImmutable<{
    data: { results: Array<{ property?: string; value?: string }> };
  }>(
    hasStockIssue
      ? `${restBaseUrl}/systemsetting?q=${ALLOW_STOCK_ISSUE_WITHOUT_REQUISITION}&v=custom:(property,value)`
      : null,
    openmrsFetch,
  );

  const allowStockIssueWithoutRequisition =
    settingData?.data?.results?.find(({ property }) => property === ALLOW_STOCK_ISSUE_WITHOUT_REQUISITION)?.value ===
    'true';

  const visibleOperationTypes = useMemo(() => {
    const filtered = allowStockIssueWithoutRequisition
      ? operationTypes
      : operationTypes.filter((op) => op.operationType !== OperationType.STOCK_ISSUE_OPERATION_TYPE);
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  }, [allowStockIssueWithoutRequisition, operationTypes]);

  const handleSelect = useCallback((stockOperationType: StockOperationType) => {
    launchStockoperationAddOrEditWorkSpace(stockOperationType, undefined);
  }, []);

  useEffect(() => {
    if (error) {
      showSnackbar({
        kind: 'error',
        title: t('stockOperationTypesError', 'Error loading stock operation types'),
        subtitle: error?.message,
      });
    }
  }, [error, t]);

  if (isOpTypesLoading || (hasStockIssue && isSettingLoading)) return <ButtonSkeleton />;

  if (error) return null;

  return visibleOperationTypes.length ? (
    <OverflowMenu
      renderIcon={() => (
        <>
          Start New&nbsp;&nbsp;
          <OverflowMenuVertical size={16} />
        </>
      )}
      menuOffset={{ top: 0, left: -100 }}
      style={{
        backgroundColor: '#007d79',
        backgroundImage: 'none',
        color: '#fff',
        minHeight: '1rem',
        padding: '.95rem !important',
        width: '8rem',
        marginRight: '0.5rem',
        whiteSpace: 'nowrap',
      }}
    >
      {visibleOperationTypes.map((operation) => (
        <OverflowMenuItem
          key={operation.operationType}
          itemText={operation.name}
          onClick={() => {
            handleSelect(operation);
          }}
        />
      ))}
    </OverflowMenu>
  ) : null;
};

export default StockOperationTypesSelector;
