import React, { type ChangeEvent, type FC, useEffect, useMemo } from 'react';
import {
  Button,
  ButtonSet,
  Column,
  ComboBox,
  DatePicker,
  DatePickerInput,
  InlineLoading,
  Stack,
  TextArea,
  TextInput,
} from '@carbon/react';
import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ErrorState, useConfig, useSession } from '@openmrs/esm-framework';
import { type ConfigObject } from '../../../config-schema';
import { DATE_PICKER_CONTROL_FORMAT, DATE_PICKER_FORMAT } from '../../../constants';
import { type Party } from '../../../core/api/types/Party';
import { type StockOperationDTO } from '../../../core/api/types/stockOperation/StockOperationDTO';
import { OperationType, type StockOperationType } from '../../../core/api/types/stockOperation/StockOperationType';
import { type StockOperationItemDtoSchema } from '../../validation-schema';
import useOperationTypePermisions from '../hooks/useOperationTypePermisions';
import useParties from '../hooks/useParties';
import StockOperationReasonSelector from '../input-components/stock-operation-reason-selector.component';
import UsersSelector from '../input-components/users-selector.component';
import styles from '../stock-operation-form.scss';
import { getDatePickerLocale } from '../../../core/utils/datetimeUtils';

type BaseOperationDetailsFormStepProps = {
  stockOperation?: StockOperationDTO;
  stockOperationType: StockOperationType;
  onNext?: () => void;
};

const BaseOperationDetailsFormStep: FC<BaseOperationDetailsFormStepProps> = ({
  stockOperation,
  stockOperationType,
  onNext,
}) => {
  const { t } = useTranslation();
  const session = useSession();
  const { mainStoreLocationTag } = useConfig<ConfigObject>();
  const operationTypePermision = useOperationTypePermisions(stockOperationType);
  const {
    destinationParties,
    sourceParties,
    isLoading: isPartiesLoading,
    error: partiesError,
    sourceTags,
    destinationTags,
  } = useParties(stockOperationType);
  const form = useFormContext<StockOperationItemDtoSchema>();
  const isStockIssueOperation = useMemo(
    () => OperationType.STOCK_ISSUE_OPERATION_TYPE === stockOperationType.operationType,
    [stockOperationType],
  );
  const handleNext = async () => {
    const valid = await form.trigger([
      'responsiblePersonUuid',
      'operationDate',
      'remarks',
      'sourceUuid',
      'destinationUuid',
      'reasonUuid',
      'responsiblePersonOther',
    ]);
    if (valid) {
      onNext();
    }
  };

  // Prefill a new operation's location with the first main store, unless one has been chosen
  useEffect(() => {
    if (!stockOperation && stockOperationType.operationType !== OperationType.STOCK_ISSUE_OPERATION_TYPE) {
      if (stockOperationType?.hasSource) {
        const shouldLockSource = sourceTags.length === 1 && sourceTags[0] === mainStoreLocationTag;
        if (shouldLockSource && sourceParties?.length && !form.getValues('sourceUuid')) {
          const party = sourceParties[0];
          form.setValue('sourceUuid', party.uuid);
        }
      }

      if (stockOperationType?.hasDestination) {
        const shouldLockDestination = destinationTags.length === 1 && destinationTags[0] === mainStoreLocationTag;
        if (shouldLockDestination && destinationParties?.length && !form.getValues('destinationUuid')) {
          const party = destinationParties[0];
          form.setValue('destinationUuid', party.uuid);
        }
      }
    }
  }, [
    sourceParties,
    destinationParties,
    stockOperation,
    stockOperationType,
    form,
    destinationTags,
    sourceTags,
    mainStoreLocationTag,
  ]);

  if (isPartiesLoading)
    return (
      <InlineLoading
        status="active"
        role="progressbar"
        iconDescription="Loading"
        description={t('loadingData', 'Loading data...')}
      />
    );

  if (partiesError)
    return (
      <ErrorState error={partiesError} headerTitle={t('partiesError', 'Error launching base operation details form')} />
    );

  return (
    <div className={styles.step}>
      <Stack gap={4} className={styles.grid}>
        <div className={styles.heading}>
          <h4>{`${stockOperationType.name} ${t('details', 'Details')}`}</h4>
        </div>
        <Column>
          <Controller
            control={form.control}
            name="operationDate"
            render={({ field, fieldState: { error } }) => (
              <DatePicker
                readOnly={field.disabled}
                datePickerType="single"
                locale={getDatePickerLocale(session?.locale)}
                className={styles.datePickerInput}
                {...field}
                value={field.value}
                dateFormat={DATE_PICKER_CONTROL_FORMAT}
                onChange={([newDate]) => {
                  field.onChange(newDate);
                }}
              >
                <DatePickerInput
                  id={`operationDate-input`}
                  placeholder={DATE_PICKER_FORMAT}
                  labelText={`${t('operationDate', 'Operation Date')} (${DATE_PICKER_FORMAT})`}
                  invalid={!!error?.message}
                  invalidText={error?.message}
                />
              </DatePicker>
            )}
          />
        </Column>
        {stockOperation?.operationNumber && (
          <TextInput
            id="operationNoLbl"
            value={stockOperation?.operationNumber}
            readOnly={true}
            labelText={t('operationNumber', 'Operation Number')}
          />
        )}
        <Column>
          <Controller
            control={form.control}
            name="sourceUuid"
            render={({ field, fieldState: { error } }) => (
              <ComboBox
                titleText={
                  isStockIssueOperation
                    ? t('source', 'Source')
                    : stockOperationType?.hasDestination || stockOperation?.destinationUuid
                    ? t('from', 'From')
                    : t('location', 'Location')
                }
                readOnly={field.disabled}
                name={'sourceUuid'}
                id={'sourceUuid'}
                items={sourceParties}
                onChange={(data: { selectedItem: Party }) => {
                  field.onChange(data.selectedItem?.uuid);
                }}
                selectedItem={sourceParties.find((p) => p.uuid === field.value)}
                itemToString={(item?: Party) => (item && item?.name ? `${item?.name}` : '')}
                shouldFilterItem={() => true}
                placeholder={
                  stockOperationType.hasDestination || stockOperation?.destinationUuid
                    ? t('chooseASource', 'Choose a source')
                    : t('chooseALocation', 'Choose a location')
                }
                ref={field.ref}
                invalid={!!error?.message}
                invalidText={error?.message}
              />
            )}
          />
        </Column>
        {(stockOperationType.hasDestination || stockOperation?.destinationUuid) && (
          <Column>
            <Controller
              control={form.control}
              name="destinationUuid"
              render={({ field, fieldState: { error } }) => (
                <ComboBox
                  readOnly={field.disabled}
                  titleText={
                    isStockIssueOperation
                      ? t('destination', 'Destination')
                      : stockOperationType?.hasSource || stockOperation?.atLocationUuid
                      ? t('to', 'To')
                      : t('location', 'Location')
                  }
                  name={'destinationUuid'}
                  id={'destinationUuid'}
                  items={destinationParties}
                  onChange={(data: { selectedItem: Party }) => {
                    field.onChange(data.selectedItem?.uuid);
                  }}
                  selectedItem={destinationParties.find((p) => p.uuid === field.value)}
                  itemToString={(item?: Party) => (item && item?.name ? `${item?.name}` : '')}
                  shouldFilterItem={() => true}
                  placeholder={
                    stockOperationType?.hasSource || stockOperation?.atLocationUuid
                      ? t('chooseADestination', 'Choose a destination')
                      : t('chooseALocation', 'Choose a location')
                  }
                  ref={field.ref}
                  invalid={!!error?.message}
                  invalidText={error?.message}
                />
              )}
            />
          </Column>
        )}
        <UsersSelector />
        {operationTypePermision.requiresStockAdjustmentReason && (
          <Column>
            <StockOperationReasonSelector stockOperationType={stockOperationType?.operationType} />
          </Column>
        )}
        <Column>
          <Controller
            control={form.control}
            name="remarks"
            render={({ field, fieldState: { error } }) => (
              <TextArea
                {...field}
                readOnly={field.disabled}
                disabled={false}
                maxCount={250}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) => {
                  field.onChange(e.target.value);
                }}
                placeholder={t('enterRemarksPlaceholder', 'Enter remarks...')}
                id={'remarks'}
                labelText={t('optionalFieldLabel', '{{label}} (optional)', { label: t('remarks', 'Remarks') })}
                invalid={!!error?.message}
                invalidText={error?.message}
              />
            )}
          />
        </Column>
      </Stack>
      {typeof onNext === 'function' && (
        <ButtonSet className={styles.buttonSet}>
          <Button className={styles.button} kind="primary" onClick={handleNext}>
            {t('nextButton', 'Next')}
          </Button>
        </ButtonSet>
      )}
    </div>
  );
};

export default BaseOperationDetailsFormStep;
