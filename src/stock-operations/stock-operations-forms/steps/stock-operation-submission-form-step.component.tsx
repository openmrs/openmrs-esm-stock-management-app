import React, { useCallback, useMemo, useState } from 'react';
import { Button, ButtonSet, InlineLoading } from '@carbon/react';
import { useFormContext } from 'react-hook-form';
import { type TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { restBaseUrl, showSnackbar } from '@openmrs/esm-framework';
import {
  createStockOperation,
  deleteStockOperationItem,
  executeStockOperationAction,
  updateStockOperation,
} from '../../stock-operations.resource';
import { extractErrorMessagesFromResponse } from '../../../constants';
import { useHandleMutate } from '../../../utils';
import { OperationType, type StockOperationType } from '../../../core/api/types/stockOperation/StockOperationType';
import { otherUser } from '../../../core/utils/utils';
import { stockExpiryDateForApi } from '../../expiry-date.utils';
import { type StopOperationActionType } from '../../../core/api/types/stockOperation/StockOperationAction';
import { type StockOperationDTO } from '../../../core/api/types/stockOperation/StockOperationDTO';
import { type StockOperationItemDTO } from '../../../core/api/types/stockOperation/StockOperationItemDTO';
import { type StockOperationItemDtoSchema } from '../../validation-schema';
import useOperationTypePermisions from '../hooks/useOperationTypePermisions';
import { type ReviewAction } from './stock-operation-review.component';
import styles from '../stock-operation-form.scss';

type PendingAction = 'save' | ReviewAction;

type StockOperationSubmissionFormStepProps = {
  stockOperation?: StockOperationDTO;
  stockOperationType: StockOperationType;
  dismissWorkspace?: () => void;
  reviewAction?: ReviewAction | null;
  onReview?: (action: ReviewAction) => void;
  onBack?: () => void;
};

const StockOperationSubmissionFormStep: React.FC<StockOperationSubmissionFormStepProps> = ({
  stockOperationType,
  stockOperation,
  dismissWorkspace,
  reviewAction,
  onReview,
  onBack,
}) => {
  const { t } = useTranslation();
  const handleMutate = useHandleMutate();
  const operationTypePermision = useOperationTypePermisions(stockOperationType);
  const editable = !stockOperation || stockOperation.permission?.canEdit === true;
  const form = useFormContext<StockOperationItemDtoSchema>();
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const isStockIssueOperation = useMemo(
    () => OperationType.STOCK_ISSUE_OPERATION_TYPE === stockOperationType.operationType,
    [stockOperationType],
  );
  const handleSave = useCallback(
    async (approvalRequired: boolean) => {
      let result: StockOperationDTO | undefined;
      let removedLinesFailed = false;
      await form.handleSubmit(async (formData) => {
        try {
          // Get deleted items (items in stock operation bt not i form data)
          const itemsToDelete =
            stockOperation?.stockOperationItems?.reduce<Array<StockOperationItemDTO>>((prev, curr) => {
              const itemDoNotExistInFormData =
                formData.stockOperationItems.findIndex((item) => item.uuid === curr.uuid) === -1;
              if (itemDoNotExistInFormData) {
                return [...prev, curr];
              }
              return prev;
            }, []) ?? [];
          // construct update payload
          const payload = {
            ...formData,
            // Remove other uuid if responsible person is set to other
            responsiblePersonUuid:
              formData.responsiblePersonUuid === otherUser.uuid ? undefined : formData.responsiblePersonUuid,
            approvalRequired,
            stockOperationItems: [
              ...formData.stockOperationItems.map((item) => ({
                ...item,
                expiration: item.expiration ? stockExpiryDateForApi(item.expiration) : item.expiration,
                uuid:
                  item.uuid.startsWith('new-item-') || (!stockOperation && isStockIssueOperation)
                    ? undefined
                    : item.uuid, // Remove uuid for newly inserted items and stock issue items derived from requisition to avoid foreign key constraint lookup error
              })),
              // The backend rejects an update that leaves out a saved line, so removed lines go in by uuid and
              // are deleted after the update. Deleting them first would fail when one is the operation's only line.
              ...itemsToDelete.map(({ uuid }) => ({ uuid })),
            ],
          };
          const resp = await (stockOperation
            ? updateStockOperation(stockOperation, payload as any)
            : createStockOperation(payload as any));
          result = resp.data;
          // Delete the removed lines now that the update has saved any lines that replace them
          const deleted = await Promise.allSettled(itemsToDelete.map((item) => deleteStockOperationItem(item.uuid)));
          removedLinesFailed = deleted.some((del) => del.status === 'rejected');
          // Give delete status on completion
          deleted.forEach((del, index) => {
            const itemName = itemsToDelete[index].commonName || itemsToDelete[index].stockItemName;
            showSnackbar({
              kind: del.status === 'rejected' ? 'error' : 'success',
              title:
                del.status === 'rejected'
                  ? t('stockOperationItemDeleteError', 'Error deleting stock operation item {{item}}', {
                      item: itemName,
                    })
                  : t('success', 'Success'),
              subtitle:
                del.status === 'rejected'
                  ? del.reason?.message
                  : t('stockOperationItemDeleteSuccess', 'Stock operation item {{item}} deleted successfully', {
                      item: itemName,
                    }),
            });
          });
        } catch (error) {
          const errorMessages = extractErrorMessagesFromResponse(error);
          showSnackbar({
            subtitle: errorMessages.join(', '),
            title: t('errorSavingForm', 'Error on saving form'),
            kind: 'error',
            isLowContrast: true,
          });
        }
      })(); // Call handleSubmit to trigger validation and submission
      return { operation: result, removedLinesFailed }; // Return the result after handleSubmit completes
    },
    [form, stockOperation, t, isStockIssueOperation],
  );

  const finish = useCallback(() => {
    handleMutate(`${restBaseUrl}/stockmanagement/stockoperation`);
    dismissWorkspace?.();
  }, [dismissWorkspace, handleMutate]);

  const handleSaveDraft = useCallback(async () => {
    setPendingAction('save');
    try {
      const { operation, removedLinesFailed } = await handleSave(stockOperation?.approvalRequired ?? false);
      if (operation) {
        finish();
        // The failed deletes already showed their own errors
        if (removedLinesFailed) {
          return;
        }
        showSnackbar({
          isLowContrast: true,
          kind: 'success',
          title: stockOperation
            ? t('editStockOperation', 'Edit stock operation')
            : t('addStockOperation', 'Add stock operation'),
          subtitle: stockOperation
            ? t('stockOperationEdited', 'Stock operation edited successfully')
            : t('stockOperationAdded', 'Stock operation added successfully'),
        });
      }
    } finally {
      setPendingAction(null);
    }
  }, [finish, handleSave, stockOperation, t]);

  const handleConfirm = useCallback(
    async (action: ReviewAction) => {
      setPendingAction(action);
      try {
        const { operation, removedLinesFailed } = await handleSave(action === 'submit');
        if (!operation) {
          return;
        }
        // The operation is saved at this point, so close the form whatever happens next.
        // Leaving it open would create a second operation on the next attempt.
        finish();
        if (!operation.uuid?.trim()) {
          showSnackbar({
            isLowContrast: true,
            kind: 'error',
            title: t('operationSavedAsDraft', 'Operation saved as a draft'),
          });
          return;
        }
        // A removed line that couldn't be deleted is still on the operation, so the action would include it
        if (removedLinesFailed) {
          showSnackbar({
            isLowContrast: true,
            kind: 'error',
            title: t('operationSavedAsDraft', 'Operation saved as a draft'),
            subtitle: t(
              'removedLinesNotDeleted',
              "Some removed lines couldn't be deleted. Check the operation's lines and try again.",
            ),
          });
          return;
        }
        try {
          await executeStockOperationAction({ name: actionNames[action], uuid: operation.uuid, reason: '' });
          showSnackbar({ isLowContrast: true, kind: 'success', title: successTitles(t)[action] });
        } catch (error) {
          showSnackbar({
            isLowContrast: true,
            kind: 'error',
            title: t('operationSavedAsDraft', 'Operation saved as a draft'),
            subtitle: extractErrorMessagesFromResponse(error).join(', '),
          });
        } finally {
          // The list was refreshed when the form closed, before the action ran, so refresh it again for the new status
          handleMutate(`${restBaseUrl}/stockmanagement/stockoperation`);
        }
      } finally {
        setPendingAction(null);
      }
    },
    [finish, handleMutate, handleSave, t],
  );

  const startReview = (action: ReviewAction) => form.handleSubmit(() => onReview?.(action))();

  if (!editable) {
    return null;
  }

  const isBusy = form.formState.isSubmitting || pendingAction !== null;
  const actionLabels = {
    submit: [t('submitForReview', 'Submit for review'), t('submittingForReview', 'Submitting for review')],
    complete: [t('complete', 'Complete'), t('completing', 'Completing')],
    dispatch: [t('dispatch', 'Dispatch'), t('dispatching', 'Dispatching')],
  };
  const label = (action: PendingAction) => {
    const [text, busyText] = action === 'save' ? [t('save', 'Save'), t('saving', 'Saving')] : actionLabels[action];
    return pendingAction === action ? <InlineLoading description={busyText} /> : text;
  };
  const primaryAction: ReviewAction = operationTypePermision.requiresDispatchAcknowledgement ? 'dispatch' : 'complete';

  if (reviewAction) {
    return (
      <ButtonSet className={styles.actionBar}>
        <Button disabled={isBusy} kind="secondary" name="back" onClick={onBack} type="button">
          {t('back', 'Back')}
        </Button>
        <Button
          data-testid="confirm-button"
          disabled={isBusy}
          kind="primary"
          name={reviewAction}
          onClick={() => handleConfirm(reviewAction)}
          type="button"
        >
          {label(reviewAction)}
        </Button>
      </ButtonSet>
    );
  }

  return (
    <ButtonSet className={styles.actionBar}>
      <Button
        data-testid="save-button"
        disabled={isBusy}
        kind="ghost"
        name="save"
        onClick={handleSaveDraft}
        type="button"
      >
        {label('save')}
      </Button>
      <Button
        data-testid="submit-button"
        disabled={isBusy}
        kind="secondary"
        name="submit"
        onClick={() => startReview('submit')}
        type="button"
      >
        {label('submit')}
      </Button>
      <Button
        data-testid={primaryAction === 'dispatch' ? 'dipatch-button' : 'complete-button'}
        disabled={isBusy}
        kind="primary"
        name={primaryAction}
        onClick={() => startReview(primaryAction)}
        type="button"
      >
        {label(primaryAction)}
      </Button>
    </ButtonSet>
  );
};

const actionNames: Record<ReviewAction, StopOperationActionType> = {
  submit: 'SUBMIT',
  complete: 'COMPLETE',
  dispatch: 'DISPATCH',
};

const successTitles = (t: TFunction): Record<ReviewAction, string> => ({
  submit: t('operationSubmittedForReview', 'Operation submitted for review'),
  complete: t('operationCompleted', 'Operation completed'),
  dispatch: t('operationDispatched', 'Operation dispatched'),
});

export default StockOperationSubmissionFormStep;
