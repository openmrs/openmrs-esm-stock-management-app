import React from 'react';
import { useTranslation } from 'react-i18next';
import { type StockOperationDTO } from '../../../core/api/types/stockOperation/StockOperationDTO';
import {
  DataTable,
  Table,
  TableBody,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  TableCell,
  DataTableSkeleton,
  Button,
  ButtonSet,
} from '@carbon/react';
import formStyles from '../stock-operation-form.scss';
import styles from './stock-operation-items-form-step.scc.scss';
import { parseStockExpiryDate } from '../../expiry-date.utils';

const formatDate = (date: Date | string | null | undefined) => {
  if (!date) return ' ';
  const d = parseStockExpiryDate(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${month}/${day}/${year}`;
};

interface ReceivedItemsProps {
  stockOperation?: StockOperationDTO;
  onPrevious?: () => void;
}

const ReceivedItems: React.FC<ReceivedItemsProps> = ({ stockOperation, onPrevious }) => {
  const { t } = useTranslation();

  const headers = [
    { key: 'item', header: t('item', 'Item') },
    { key: 'requested', header: t('requested', 'Requested') },
    { key: 'batch', header: t('batch', 'Batch No') },
    { key: 'expiry', header: t('expiry', 'Expiry') },
    { key: 'qtySent', header: t('quantitySent', 'Quantity Sent') },
    { key: 'qtyReceived', header: t('quantityReceived', 'Quantity Received') },
    {
      key: 'qtyUoM',
      header: t('quantityUoM', 'Quantity Unit of Measurement(UoM)'),
    },
  ];

  const rows =
    stockOperation?.stockOperationItems?.map((item) => ({
      id: item.uuid,
      item: item.stockItemName,
      requested: item.quantityRequested || ' ',
      batch: item.batchNo,
      expiry: formatDate(item.expiration),
      qtySent: item.quantity || ' ',
      qtyReceived: item.quantityReceived || ' ',
      qtyUoM: item.quantityReceivedPackagingUOMName,
    })) || [];

  if (!stockOperation) {
    return <DataTableSkeleton role="progressbar" />;
  }

  const headerTitle = t('receivedItems', 'Received Items');

  return (
    <div className={formStyles.step}>
      <div className={formStyles.grid}>
        <div className={styles.heading}>
          <h4>{headerTitle}</h4>
        </div>
        <DataTable rows={rows} headers={headers}>
          {({ rows, headers, getHeaderProps, getTableProps, getRowProps }) => (
            <TableContainer>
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
      {typeof onPrevious === 'function' && (
        <ButtonSet className={formStyles.buttonSet}>
          <Button className={formStyles.button} data-testid="previous-btn" kind="secondary" onClick={onPrevious}>
            {t('previousButton', 'Previous')}
          </Button>
        </ButtonSet>
      )}
    </div>
  );
};

export default ReceivedItems;
