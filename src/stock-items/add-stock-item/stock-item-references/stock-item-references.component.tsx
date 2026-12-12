import React, { useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Button,
  ButtonSet,
  DataTable,
  DataTableSkeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@carbon/react';
import { TrashCan, Save } from '@carbon/react/icons';
import { FormProvider, useForm, useFormContext } from 'react-hook-form';
import { useStockItemReferencesHook } from './stock-item-references.resource';
import { zodResolver } from '@hookform/resolvers/zod';
import { type StockItemReferenceData } from './validation-schema';
import { createStockItemDetailsSchema } from '../../validationSchema';
import { type StockItemReferenceDTO } from '../../../core/api/types/stockItem/StockItemReference';
import { createStockItemReference, deleteStockItemReference } from '../../stock-items.resource';
import { getCoreTranslation, restBaseUrl, showSnackbar } from '@openmrs/esm-framework';
import { extractErrorMessagesFromResponse } from '../../../constants';
import { useHandleMutate } from '../../../utils';
import ControlledTextInput from '../../../core/components/carbon/controlled-text-input.component';
import StockSourceSelector from './stock-references-selector.component';
import { type CustomTableHeader, type CustomTableRow } from '../../../core/components/table/types';
import styles from '../add-stock-item.scss';

interface StockReferencesProps {
  isEditing?: boolean;
  onSubmit?: () => void;
  stockItemUuid: string;
  handleTabChange: (index: number) => void;
}

const StockReferences: React.FC<StockReferencesProps> = ({ stockItemUuid, handleTabChange }) => {
  const { t } = useTranslation();
  const handleMutate = useHandleMutate();

  // get stock item references
  const { items, isLoading, setStockItemUuid } = useStockItemReferencesHook();
  useEffect(() => {
    setStockItemUuid(stockItemUuid);
  }, [stockItemUuid, setStockItemUuid]);

  const tableHeaders = useMemo<CustomTableHeader[]>(
    () => [
      {
        key: 'source',
        header: t('source', 'Source'),
      },
      {
        key: 'code',
        header: t('code', 'Code'),
      },
      {
        key: 'action',
        header: t('action', 'Actions'),
      },
    ],
    [t],
  );

  const stockReferenceForm = useForm<StockItemReferenceData>({
    defaultValues: {},
    mode: 'all',
    resolver: zodResolver(createStockItemDetailsSchema(t)),
  });

  const handleSaveStockItemReference = () => {
    const { getValues } = stockReferenceForm;
    const { code, references } = getValues();

    const payload: StockItemReferenceDTO = {
      referenceCode: code,
      stockItemUuid: stockItemUuid,
      stockSourceUuid: references,
    };

    createStockItemReference(payload).then(
      () => {
        handleMutate(`${restBaseUrl}/stockmanagement/stockitemreference`);

        showSnackbar({
          title: t('saveReferenceTitle', 'Stock Item Reference'),
          subtitle: t('saveStockItemReferenceMessage', 'Stock Item Reference saved successfully'),
          kind: 'success',
        });
      },
      (error) => {
        handleMutate(`${restBaseUrl}/stockmanagement/stockitemreference`);

        const err = extractErrorMessagesFromResponse(
          error,
          t(
            'unexpectedErrorMessage',
            'An unexpected error occurred. Please try again or contact support if the problem persists.',
          ),
        );
        showSnackbar({
          title: t('saveStockItemReferenceErrorTitle', 'Stock Item Reference'),
          subtitle: t('saveStockItemReferenceErrorMessage', 'Error saving stock item reference: {{message}}', {
            message: err.join(', '),
          }),
          kind: 'error',
        });
      },
    );
  };

  if (isLoading) return <DataTableSkeleton showHeader={false} rowCount={5} columnCount={5} zebra />;

  return (
    <FormProvider {...stockReferenceForm}>
      <div className={styles.formContainer}>
        <div className={styles.formContent}>
          <DataTable
            rows={(items ?? []).map((item, idx) => ({ ...item, id: item.uuid || `ref-${idx}` })) as CustomTableRow[]}
            headers={tableHeaders as any}
            isSortable={false}
            useZebraStyles
          >
            {({ headers, getHeaderProps, getTableProps }) => (
              <TableContainer>
                <Table {...getTableProps()}>
                  <TableHead>
                    <TableRow>
                      {headers.map((header) => {
                        const customHeader = header as CustomTableHeader;
                        return (
                          <TableHeader
                            {...getHeaderProps({
                              header,
                              isSortable: false,
                            })}
                            style={customHeader.styles}
                            key={header.key}
                          >
                            {typeof customHeader.header === 'object' &&
                            customHeader.header !== null &&
                            'content' in customHeader.header
                              ? (customHeader.header.content as React.ReactNode)
                              : (customHeader.header as React.ReactNode)}
                          </TableHeader>
                        );
                      })}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {items?.map((row: StockItemReferenceDTO, index) => (
                      <StockReferencesRow row={row} key={`${index}-${row?.uuid}`} />
                    ))}
                    <StockReferencesRow row={{}} key="bottom-row" isEditing />
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </DataTable>
        </div>
        <ButtonSet className={styles.buttonSet}>
          <Button kind="secondary" onClick={() => handleTabChange(0)} className={styles.button}>
            {getCoreTranslation('cancel')}
          </Button>
          <Button
            name="save"
            type="submit"
            className={styles.button}
            onClick={handleSaveStockItemReference}
            kind="primary"
            renderIcon={Save}
          >
            {getCoreTranslation('save')}
          </Button>
        </ButtonSet>
      </div>
    </FormProvider>
  );
};
export default StockReferences;

const StockReferencesRow: React.FC<{
  isEditing?: boolean;
  row: StockItemReferenceDTO;
}> = ({ isEditing, row }) => {
  const { t } = useTranslation();

  const { control } = useFormContext();

  const handleDelete = (e) => {
    e.preventDefault();
    deleteStockItemReference(row.uuid).then(
      () => {
        showSnackbar({
          title: t('deleteStockItemReference', 'Delete stock item reference'),
          kind: 'success',
          subtitle: t('deleteStockItemReferenceMessage', 'Stock item reference deleted successfully'),
        });
      },
      (error) => {
        const err = extractErrorMessagesFromResponse(
          error,
          t(
            'unexpectedErrorMessage',
            'An unexpected error occurred. Please try again or contact support if the problem persists.',
          ),
        );
        showSnackbar({
          title: t('deleteStockItemReferenceTitle', `Error Deleting a stockitem reference`),
          kind: 'error',
          subtitle: err.join(','),
        });
      },
    );
  };

  return (
    <TableRow>
      <TableCell>
        {isEditing ? (
          <StockSourceSelector
            row={row}
            name="references"
            controllerName={'references'}
            control={control}
            placeholder={t('filter', 'Filter...')}
          />
        ) : (
          (!isEditing || !row.uuid.startsWith('new-item')) && row?.stockSourceName
        )}
      </TableCell>
      <TableCell>
        <ControlledTextInput
          id={`code-${row.uuid ?? 'new'}`}
          name="code"
          control={control}
          size={'md'}
          value={row?.referenceCode ?? ''}
          controllerName="code"
          labelText={t('code', 'Code')}
          hideLabel
        />
      </TableCell>
      <TableCell>
        {row.uuid ? (
          <Button
            type="button"
            size="sm"
            hasIconOnly
            iconDescription={t('delete', 'Delete')}
            kind="ghost"
            renderIcon={TrashCan}
            onClick={(e) => handleDelete(e)}
          />
        ) : null}
      </TableCell>
    </TableRow>
  );
};
