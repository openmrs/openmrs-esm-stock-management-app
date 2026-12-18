import React, { useMemo } from 'react';
import {
  DataTable,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@carbon/react';
import { useConfig } from '@openmrs/esm-framework';
import { useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { type ConfigObject } from '../../../config-schema';
import { formatForDatePicker } from '../../../constants';
import { OperationType, type StockOperationType } from '../../../core/api/types/stockOperation/StockOperationType';
import { otherUser } from '../../../core/utils/utils';
import { useConcept, useUser } from '../../../stock-lookups/stock-lookups.resource';
import { type StockOperationItemDtoSchema } from '../../validation-schema';
import useOperationTypePermisions from '../hooks/useOperationTypePermisions';
import useParties from '../hooks/useParties';
import QuantityUomCell from './quantity-uom-cell.component';
import StockOperationItemBatchNoCell from './stock-operation-item-batch-no-cell.component';
import StockOperationItemCell from './stock-operation-item-cell.component';
import StockoperationItemExpiryCell from './stock-operation-item-expiry-cell.component';
import styles from './stock-operation-items-form-step.scc.scss';

export type ReviewAction = 'submit' | 'complete' | 'dispatch';

type StockOperationReviewProps = {
  action: ReviewAction;
  stockOperationType: StockOperationType;
};

const StockOperationReview: React.FC<StockOperationReviewProps> = ({ action, stockOperationType }) => {
  const { t } = useTranslation();
  const { stockAdjustmentReasonUUID, stockTakeReasonUUID } = useConfig<ConfigObject>();
  const permissions = useOperationTypePermisions(stockOperationType);
  const form = useFormContext<StockOperationItemDtoSchema>();
  const values = form.getValues();
  const { parties } = useParties(stockOperationType);
  const isOtherPerson = values.responsiblePersonUuid === otherUser.uuid;
  const { data: responsibleUser } = useUser(
    isOtherPerson ? null : values.responsiblePersonUuid,
    'custom:(uuid,display,person:(uuid,display))',
  );
  const reasonConceptUuid = permissions.requiresStockAdjustmentReason
    ? stockOperationType.operationType === OperationType.STOCK_TAKE_OPERATION_TYPE
      ? stockTakeReasonUUID
      : stockAdjustmentReasonUUID
    : null;
  const {
    items: { answers: reasons },
  } = useConcept(reasonConceptUuid);

  const isStockIssue = stockOperationType.operationType === OperationType.STOCK_ISSUE_OPERATION_TYPE;
  const partyName = (uuid?: string) => parties.find((party) => party.uuid === uuid)?.name ?? '--';

  const intro = {
    complete:
      stockOperationType.operationType === OperationType.REQUISITION_OPERATION_TYPE
        ? t('reviewBeforeCompleteRequisition', "Completing this requisition doesn't change stock levels.")
        : t('reviewBeforeComplete', "Completing this operation updates stock levels. You can't undo it."),
    dispatch: t('reviewBeforeDispatch', 'Dispatching this operation sends the items to the destination.'),
    submit: t('reviewBeforeSubmit', 'Submitting this operation sends it for approval.'),
  }[action];

  const details = [
    { label: t('operationDate', 'Operation Date'), value: formatForDatePicker(values.operationDate) },
    {
      label: isStockIssue
        ? t('source', 'Source')
        : stockOperationType.hasDestination
        ? t('from', 'From')
        : t('location', 'Location'),
      value: partyName(values.sourceUuid),
    },
    ...(stockOperationType.hasDestination
      ? [
          {
            label: isStockIssue ? t('destination', 'Destination') : t('to', 'To'),
            value: partyName(values.destinationUuid),
          },
        ]
      : []),
    {
      label: t('responsiblePerson', 'Responsible Person'),
      value: isOtherPerson ? values.responsiblePersonOther : responsibleUser?.person?.display ?? '--',
    },
    ...(permissions.requiresStockAdjustmentReason
      ? [
          {
            label: t('reason', 'Reason'),
            value: reasons?.find((reason) => reason.uuid === values.reasonUuid)?.display ?? '--',
          },
        ]
      : []),
    ...(values.remarks ? [{ label: t('remarks', 'Remarks'), value: values.remarks }] : []),
  ];

  const showBatch = permissions.requiresBatchUuid || permissions.requiresActualBatchInfo;
  const headers = useMemo(
    () => [
      { key: 'item', header: t('item', 'Item') },
      ...(showBatch
        ? [
            { key: 'batch', header: t('batchNo', 'Batch number') },
            { key: 'expiry', header: t('expiry', 'Expiry') },
          ]
        : []),
      { key: 'quantity', header: t('quantity', 'Quantity') },
      { key: 'quantityuom', header: t('quantityUom', 'Quantity unit of measurement') },
      ...(permissions.canCaptureQuantityPrice
        ? [{ key: 'purchasePrice', header: t('purchasePrice', 'Purchase Price') }]
        : []),
    ],
    [permissions.canCaptureQuantityPrice, showBatch, t],
  );

  const rows = (values.stockOperationItems ?? []).map((item, index) => ({
    id: item.uuid || `review-item-${index}`,
    item: <StockOperationItemCell stockItemUuid={item.stockItemUuid} />,
    batch: (
      <StockOperationItemBatchNoCell
        operation={stockOperationType}
        stockBatchUuid={item.stockBatchUuid}
        batchNo={item.batchNo}
        stockItemUuid={item.stockItemUuid}
      />
    ),
    expiry: (
      <StockoperationItemExpiryCell
        operation={stockOperationType}
        stockBatchUuid={item.stockBatchUuid}
        expiration={item.expiration}
        stockItemUuid={item.stockItemUuid}
      />
    ),
    quantity: item.quantity?.toLocaleString(),
    quantityuom: item.stockItemPackagingUOMUuid ? (
      <QuantityUomCell stockItemPackagingUOMUuid={item.stockItemPackagingUOMUuid} stockItemUuid={item.stockItemUuid} />
    ) : (
      '--'
    ),
    purchasePrice: item.purchasePrice,
  }));

  return (
    <div className={`${styles.section} ${styles.review}`}>
      <div className={styles.heading}>
        <h4>{t('reviewOperation', 'Review {{operation}}', { operation: stockOperationType.name })}</h4>
      </div>
      <p className={styles.reviewIntro}>{intro}</p>
      <dl className={styles.reviewDetails}>
        {details.map(({ label, value }) => (
          <div className={styles.reviewDetail} key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <DataTable rows={rows} headers={headers} isSortable={false} useZebraStyles>
        {({ rows, headers, getTableProps, getHeaderProps, getRowProps }) => (
          <TableContainer title={t('stockOperationItems', 'Stock operation items')}>
            <Table {...getTableProps()}>
              <TableHead>
                <TableRow>
                  {headers.map((header) => (
                    <TableHeader {...getHeaderProps({ header })} key={header.key}>
                      {header.header}
                    </TableHeader>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow {...getRowProps({ row })} key={row.id}>
                    {row.cells.map((cell) => (
                      <TableCell key={cell.id}>{cell.value}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DataTable>
    </div>
  );
};

export default StockOperationReview;
