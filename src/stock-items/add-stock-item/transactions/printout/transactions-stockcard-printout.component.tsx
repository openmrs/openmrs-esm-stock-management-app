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
import { ArrowLeft } from '@carbon/react/icons';
import { openmrsFetch, restBaseUrl } from '@openmrs/esm-framework';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDisplayDate } from '../../../../core/utils/datetimeUtils';
import { parseStockExpiryDate } from '../../../../stock-operations/expiry-date.utils';
import PrintableStockcardTransactionHeader from './printable-stockcard-transaction-header.component';
import PrintableTransactionFooter from './printable-transaction-footer.component';
import styles from './printable-transaction.scss';

type Props = {
  title: string;
  columns: any;
  items: any;
};

interface StockCardPatient {
  uuid: string;
  person: { display: string } | null;
  identifiers: Array<{ identifier: string; preferred: boolean }>;
}

async function fetchPatient(patientUuid: string): Promise<StockCardPatient | null> {
  try {
    const { data } = await openmrsFetch<StockCardPatient>(
      `${restBaseUrl}/patient/${patientUuid}?v=custom:(uuid,person:(display),identifiers:(identifier,preferred))`,
    );
    return data;
  } catch {
    // The card still has to show the other patients
    return null;
  }
}

const getPatientIdentifier = (patient?: StockCardPatient | null) =>
  (patient?.identifiers?.find(({ preferred }) => preferred) ?? patient?.identifiers?.[0])?.identifier ?? '';

const TransactionsStockcardPrintout: React.FC<Props> = ({ columns, items, title }) => {
  const { t } = useTranslation();
  const [mappedData, setMappedData] = useState([]);
  const [patientData, setPatientData] = useState<Record<string, StockCardPatient | null>>({});

  useEffect(() => {
    const fetchPatients = async () => {
      const patientUuids: Array<string> = [...new Set<string>(items.map((item) => item.patientUuid).filter(Boolean))];
      const patients = await Promise.all(patientUuids.map(fetchPatient));
      setPatientData(Object.fromEntries(patientUuids.map((uuid, index) => [uuid, patients[index]])));
    };

    fetchPatients();
  }, [items]);

  useEffect(() => {
    // Map items with patient data
    const data = items.map((stockItemTransaction) => {
      const patient = patientData[stockItemTransaction.patientUuid];

      return {
        ...stockItemTransaction,
        id: stockItemTransaction?.uuid,
        key: `key-${stockItemTransaction?.uuid}`,
        uuid: `${stockItemTransaction?.uuid}`,
        date: formatDisplayDate(stockItemTransaction?.dateCreated),
        location:
          stockItemTransaction.operationSourcePartyName && stockItemTransaction.operationDestinationPartyName ? (
            stockItemTransaction.operationSourcePartyName === stockItemTransaction?.partyName ? (
              stockItemTransaction.quantity > 0 ? (
                <>
                  <span className="transaction-location">{stockItemTransaction.operationSourcePartyName}</span>
                  <ArrowLeft className={styles.locationArrow} /> {stockItemTransaction.operationDestinationPartyName}
                </>
              ) : (
                <>
                  <span className="transaction-location">{stockItemTransaction.operationSourcePartyName}</span>
                  <ArrowLeft className={styles.locationArrow} /> {stockItemTransaction.operationDestinationPartyName}
                </>
              )
            ) : stockItemTransaction.operationDestinationPartyName === stockItemTransaction?.partyName ? (
              stockItemTransaction.quantity > 0 ? (
                <>
                  <span className="transaction-location">{stockItemTransaction.operationDestinationPartyName}</span>
                  <ArrowLeft className={styles.locationArrow} /> {stockItemTransaction.operationSourcePartyName}
                </>
              ) : (
                <>
                  <span className="transaction-location">{stockItemTransaction.operationDestinationPartyName}</span>
                  <ArrowLeft className={styles.locationArrow} /> {stockItemTransaction.operationSourcePartyName}
                </>
              )
            ) : (
              stockItemTransaction?.partyName
            )
          ) : (
            stockItemTransaction?.partyName
          ),
        transaction: stockItemTransaction?.isPatientTransaction
          ? 'Patient Dispense'
          : stockItemTransaction.stockOperationTypeName,
        quantity: `${stockItemTransaction?.quantity?.toLocaleString()} ${stockItemTransaction?.packagingUomName ?? ''}`,
        batch: stockItemTransaction.stockBatchNo
          ? `${stockItemTransaction.stockBatchNo}${
              stockItemTransaction.expiration
                ? ` (${formatDisplayDate(parseStockExpiryDate(stockItemTransaction.expiration))})`
                : ''
            }`
          : '',
        out:
          stockItemTransaction?.quantity < 0
            ? `${(-1 * stockItemTransaction?.quantity)?.toLocaleString()} ${
                stockItemTransaction?.packagingUomName ?? ''
              } of ${stockItemTransaction.packagingUomFactor}`
            : '',
        totalout:
          stockItemTransaction?.quantity < 0
            ? `${-1 * stockItemTransaction?.quantity * Number(stockItemTransaction.packagingUomFactor)}`
            : '',
        patientId: stockItemTransaction?.patientId ?? '',
        patientUuid: stockItemTransaction?.patientUuid ?? '',
        patientName: patient === null ? t('couldNotLoad', "Couldn't load") : patient?.person?.display ?? '',
        patientIdentifier: getPatientIdentifier(patient),
      };
    });

    setMappedData(data);
  }, [items, patientData, t]);

  return (
    <div>
      <PrintableStockcardTransactionHeader itemName={title} />

      <div className={styles.itemsContainer}>
        <div className={styles.tableContainer}>
          <DataTable data-floating-menu-container rows={mappedData} headers={columns} useZebraStyles>
            {({ rows, headers, getHeaderProps, getTableProps, onInputChange }) => (
              <div>
                <TableContainer>
                  <Table {...getTableProps()}>
                    <TableHead>
                      <TableRow>
                        {headers.map((header) => (
                          <TableHeader {...getHeaderProps({ header })}>{header.header}</TableHeader>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody style={{ fontSize: '8px' }}>
                      {rows.map((row) => (
                        <TableRow key={row.id}>
                          {row.cells.map((cell) => (
                            <TableCell key={cell.id}>{cell.value}</TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </div>
            )}
          </DataTable>
        </div>
      </div>

      <PrintableTransactionFooter title={''} />
    </div>
  );
};

export default TransactionsStockcardPrintout;
