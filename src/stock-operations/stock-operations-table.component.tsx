import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DataTable,
  DataTableSkeleton,
  InlineLoading,
  InlineNotification,
  Link,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableExpandedRow,
  TableExpandHeader,
  TableExpandRow,
  TableHead,
  TableHeader,
  TableRow,
  TableToolbar,
  TableToolbarContent,
  TableToolbarSearch,
  Tile,
} from '@carbon/react';
import { ArrowRight } from '@carbon/react/icons';
import { useTranslation } from 'react-i18next';
import { isDesktop, OpenmrsDatePicker, useConfig } from '@openmrs/esm-framework';
import { type ConfigObject } from '../config-schema';
import { type StockOperationDTO } from '../core/api/types/stockOperation/StockOperationDTO';
import { StockFilters } from '../constants';
import { formatDisplayDate } from '../core/utils/datetimeUtils';
import { ResourceRepresentation } from '../core/api/api';
import { useDebounce } from '../core/hooks/debounce-hook';
import { useStockOperationPages } from './stock-operations-table.resource';
import EditStockOperationActionMenu from './edit-stock-operation/edit-stock-operation-action-menu.component';
import StockOperationTypesSelector from './stock-operation-types-selector/stock-operation-types-selector.component';
import StockOperationsFilters from './stock-operations-filters.component';
import StockOperationExpandedRow from './add-stock-operation/stock-operations-expanded-row/stock-operation-expanded-row.component';
import StockOperationStatusTag from './stock-operation-status-tag/stock-operation-status-tag.component';
import styles from './stock-operations-table.scss';

interface StockOperationsTableProps {
  status?: string;
}

// The Items column names the first item of an operation and says how many more there are
function getVisibleItemNames(stockOperation: StockOperationDTO) {
  const itemNames = stockOperation?.stockOperationItems?.map((item) => item.commonName || item.stockItemName) ?? [];
  return { names: itemNames.slice(0, 1).join(', '), more: Math.max(itemNames.length - 1, 0) };
}

// Sorting compares these as numbers, and NaN from an unparseable date would break the comparison
function getSortableTime(date: Date | string | null | undefined) {
  const time = date ? new Date(date).getTime() : 0;
  return Number.isNaN(time) ? 0 : time;
}

type DateRange = [Date | null, Date | null];

// While a year is typed or deleted, the date pickers report each partial year (2, 20, 202) as a date
const hasFullYear = (date: Date | null) => !!date && date.getFullYear() >= 1000;

const hasIncompleteDate = (input: HTMLDivElement | null) => {
  const segments = Array.from(input?.querySelectorAll('[data-type]:not([data-readonly])') ?? []);
  const emptySegments = segments.filter((segment) => segment.hasAttribute('data-placeholder')).length;
  return emptySegments > 0 && emptySegments < segments.length;
};

const StockOperations: React.FC<StockOperationsTableProps> = () => {
  const { t } = useTranslation();
  const { stockSourceTypeUUID } = useConfig<ConfigObject>();

  const [dateRange, setDateRange] = useState<DateRange>([null, null]);
  const dateRangeRef = useRef<DateRange>([null, null]);
  const [[selectedFromDate, selectedToDate], setDateFilter] = useState<DateRange>([null, null]);
  const startDateInputRef = useRef<HTMLDivElement>(null);
  const endDateInputRef = useRef<HTMLDivElement>(null);
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string[]>([]);
  const [selectedOperations, setSelectedOperations] = useState<string[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [searchString, setSearchString] = useState('');

  const debouncedSearch = useDebounce((query: string) => {
    setSearchString(query);
  }, 500);

  useEffect(() => {
    debouncedSearch(searchInput);
  }, [searchInput, debouncedSearch]);

  // The date pickers report a date whenever every segment has a value, so changing the day from 23 to 25 reports
  // day 2 first. The range is checked once the typing stops: a partial year or an end date before the start date is
  // still being typed or deleted, so the last valid filter stays.
  const debouncedDateFilter = useDebounce(() => {
    const [startDate, endDate] = dateRangeRef.current;
    // A picker with an empty segment reports no date, the same as a cleared one. Check the displayed inputs when
    // the timer fires, so a date that's being edited keeps the last applied filter instead of removing that bound.
    // Once the picker reports no date, clearing its other segments doesn't report anything, so edits in the fields
    // restart the timer too.
    if (hasIncompleteDate(startDateInputRef.current) || hasIncompleteDate(endDateInputRef.current)) {
      return;
    }
    const isPartialYear = [startDate, endDate].some((date) => date && !hasFullYear(date));
    if (!isPartialYear && !(startDate && endDate && startDate > endDate)) {
      setDateFilter([startDate, endDate]);
    }
  }, 500);
  const restartDateFilterRef = useRef(debouncedDateFilter);
  restartDateFilterRef.current = debouncedDateFilter;

  // The date segments stop key events from propagating, and some input methods clear a segment with a beforeinput
  // event that React's onBeforeInput doesn't report, so listen for both in the capture phase. The listeners are on
  // the document because the date fields aren't rendered while the first page loads.
  useEffect(() => {
    const restartOnDateEdit = (event: Event) => {
      const target = event.target as Node;
      if (startDateInputRef.current?.contains(target) || endDateInputRef.current?.contains(target)) {
        restartDateFilterRef.current();
      }
    };
    document.addEventListener('keydown', restartOnDateEdit, true);
    document.addEventListener('beforeinput', restartOnDateEdit, true);
    return () => {
      document.removeEventListener('keydown', restartOnDateEdit, true);
      document.removeEventListener('beforeinput', restartOnDateEdit, true);
    };
  }, []);

  const {
    items,
    tableHeaders,
    currentPage,
    pageSizes,
    totalItems,
    goTo,
    currentPageSize,
    setPageSize,
    isLoading,
    error,
  } = useStockOperationPages({
    v: ResourceRepresentation.Full,
    totalCount: true,
    operationDateMin: selectedFromDate?.toISOString(),
    operationDateMax: selectedToDate?.toISOString(),
    status: selectedStatus.join(','),
    sourceTypeUuid: selectedSources.join(','),
    operationType: selectedOperations.join(','),
    q: searchString || undefined,
  });

  const filterApplied =
    searchString ||
    selectedFromDate ||
    selectedToDate ||
    selectedSources.length ||
    selectedStatus.length ||
    selectedOperations.length;

  const handleOnFilterChange = useCallback((selectedItems, filterType) => {
    if (filterType === StockFilters.SOURCES) {
      setSelectedSources(selectedItems);
    } else if (filterType === StockFilters.OPERATION) {
      setSelectedOperations(selectedItems);
    } else {
      setSelectedStatus(selectedItems);
    }
  }, []);

  const handleDateRangeChange = (range: DateRange) => {
    dateRangeRef.current = range;
    setDateRange(range);
    debouncedDateFilter();
  };

  // Carbon sorts a column on its cell values and can only compare text and numbers, so every value here is
  // the text or number to sort that column by. renderCell turns the ones that need it into what the cell shows.
  const tableRows = useMemo(
    () =>
      items?.map((stockOperation) => ({
        ...stockOperation,
        id: stockOperation?.uuid,
        key: `key-${stockOperation?.uuid}`,
        operationTypeName: `${stockOperation?.operationTypeName}`,
        operationNumber: stockOperation?.operationNumber ?? '',
        stockOperationItems: getVisibleItemNames(stockOperation).names,
        status: stockOperation?.status ?? '',
        source: `${stockOperation?.sourceName ?? ''}`,
        destination: `${stockOperation?.destinationName ?? ''}`,
        location: [stockOperation?.sourceName, stockOperation?.destinationName].filter(Boolean).join(' '),
        responsiblePerson: `${
          stockOperation?.responsiblePersonFamilyName ?? stockOperation?.responsiblePersonOther ?? ''
        } ${stockOperation?.responsiblePersonGivenName ?? ''}`,
        operationDate: getSortableTime(stockOperation?.operationDate),
        actions: '',
      })),
    [items],
  );

  const itemsById = useMemo(() => new Map((items ?? []).map((op) => [op.uuid, op])), [items]);

  const renderCell = (
    cell: { value: unknown; info: { header: string } },
    operation: StockOperationDTO | undefined,
    showAllItems: () => void,
  ) => {
    if (!operation) {
      return cell.value as React.ReactNode;
    }

    switch (cell.info.header) {
      case 'operationNumber':
        return <EditStockOperationActionMenu stockOperation={operation} showIcon={false} showprops={true} />;
      case 'stockOperationItems': {
        const { names, more } = getVisibleItemNames(operation);
        return (
          <span>
            <span>{names}</span>
            {more > 0 && <Link onClick={showAllItems}>{`...(${more} more)`}</Link>}
          </span>
        );
      }
      case 'location':
        return (
          <>
            {operation.sourceName ?? ''}
            {operation.sourceName && operation.destinationName ? (
              <ArrowRight className={styles.arrowIcon} size={12} />
            ) : (
              ''
            )}{' '}
            {operation.destinationName ?? ''}
          </>
        );
      case 'status':
        return <StockOperationStatusTag status={operation.status} />;
      case 'operationDate':
        return formatDisplayDate(operation.operationDate);
      case 'actions':
        return <EditStockOperationActionMenu stockOperation={operation} showIcon={true} showprops={false} />;
      default:
        return cell.value as React.ReactNode;
    }
  };

  if (isLoading && !filterApplied && !items.length) {
    return (
      <DataTableSkeleton className={styles.dataTableSkeleton} showHeader={false} rowCount={5} columnCount={5} zebra />
    );
  }

  return (
    <>
      <h2 className={styles.tableHeader}>
        {t('stockOperationsTableHeader', 'Stock operations to track movement of stock.')}
      </h2>
      {error ? (
        <InlineNotification
          kind="error"
          lowContrast
          hideCloseButton
          title={t('stockOperationsLoadError', 'Error loading stock operations')}
          subtitle={error?.message}
        />
      ) : null}
      <DataTable headers={tableHeaders} isSortable rows={error ? [] : tableRows} useZebraStyles>
        {({ expandRow, getExpandedRowProps, getHeaderProps, getRowProps, getTableProps, headers, rows }) => (
          <TableContainer>
            {/* TableToolbar doesn't accept a className. A global rule positions toolbars absolutely over the table,
                and Carbon fixes their height, so the toolbar couldn't grow to fit its wrapped controls */}
            <TableToolbar style={{ position: 'static', overflow: 'visible', blockSize: 'auto' }}>
              <TableToolbarContent className={styles.toolbarContent}>
                <TableToolbarSearch
                  className={styles.search}
                  expanded
                  labelText={t('searchStockOperations', 'Search stock operations')}
                  onChange={(e) =>
                    setSearchInput(typeof e === 'string' ? e : (e as React.ChangeEvent<HTMLInputElement>).target.value)
                  }
                  placeholder={t('searchStockOperations', 'Search stock operations')}
                />
                <div className={styles.container}>
                  <div ref={startDateInputRef}>
                    <OpenmrsDatePicker
                      className={styles.datePicker}
                      labelText={t('startDate', 'Start date')}
                      maxDate={hasFullYear(dateRange[1]) ? dateRange[1] : undefined}
                      onChange={(date) => handleDateRangeChange([date ?? null, dateRange[1]])}
                      value={dateRange[0]}
                    />
                  </div>
                  <div ref={endDateInputRef}>
                    <OpenmrsDatePicker
                      className={styles.datePicker}
                      labelText={t('endDate', 'End date')}
                      minDate={hasFullYear(dateRange[0]) ? dateRange[0] : undefined}
                      onChange={(date) => handleDateRangeChange([dateRange[0], date ?? null])}
                      value={dateRange[1]}
                    />
                  </div>

                  <StockOperationsFilters
                    conceptUuid={stockSourceTypeUUID}
                    filterName={StockFilters.SOURCES}
                    onFilterChange={handleOnFilterChange}
                  />
                  <StockOperationsFilters filterName={StockFilters.STATUS} onFilterChange={handleOnFilterChange} />
                  <StockOperationsFilters filterName={StockFilters.OPERATION} onFilterChange={handleOnFilterChange} />
                </div>

                <StockOperationTypesSelector />
              </TableToolbarContent>
            </TableToolbar>
            {rows.length > 0 ? (
              <Table {...getTableProps()}>
                <TableHead>
                  <TableRow>
                    <TableExpandHeader />
                    {headers.map(
                      (header: any) =>
                        header.key !== 'details' && (
                          <TableHeader
                            {...getHeaderProps({
                              header,
                              isSortable: header.isSortable,
                            })}
                            className={isDesktop ? styles.desktopHeader : styles.tabletHeader}
                            key={`${header.key}`}
                          >
                            {header.header?.content ?? header.header}
                          </TableHeader>
                        ),
                    )}
                    <TableHeader></TableHeader>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows?.map((row: any) => {
                    const props = getRowProps({ row });
                    const expandedRowProps = getExpandedRowProps({ row });
                    const operation = itemsById.get(row.id);
                    return (
                      <React.Fragment key={row.id}>
                        <TableExpandRow className={isDesktop ? styles.desktopRow : styles.tabletRow} {...props}>
                          {row.cells.map((cell) => (
                            <TableCell key={cell.id}>{renderCell(cell, operation, () => expandRow(row.id))}</TableCell>
                          ))}
                        </TableExpandRow>
                        {row.isExpanded && operation ? (
                          <TableExpandedRow colSpan={headers.length + 2}>
                            <StockOperationExpandedRow model={operation} />
                          </TableExpandedRow>
                        ) : (
                          <TableExpandedRow className={styles.hiddenRow} colSpan={headers.length + 2} />
                        )}
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            ) : !isLoading && !error ? (
              <div className={styles.tileContainer}>
                <Tile className={styles.tile}>
                  <div className={styles.tileContent}>
                    <p className={styles.content}>{t('noOperationsToDisplay', 'No stock operations to display')}</p>
                    {Boolean(filterApplied) && (
                      <p className={styles.helper}>{t('checkFilters', 'Check the filters above')}</p>
                    )}
                  </div>
                </Tile>
              </div>
            ) : null}
            {isLoading && (
              <div className={styles.rowLoadingContainer}>
                <InlineLoading description={t('loadingPlaceholder', 'Loading...')} />
              </div>
            )}
          </TableContainer>
        )}
      </DataTable>
      {totalItems > 0 && (
        <Pagination
          page={currentPage}
          pageSize={currentPageSize}
          pageSizes={pageSizes}
          totalItems={totalItems}
          onChange={({ pageSize, page }) => {
            if (pageSize !== currentPageSize) {
              setPageSize(pageSize);
            }
            if (page !== currentPage) {
              goTo(page);
            }
          }}
          className={styles.paginationOverride}
        />
      )}
    </>
  );
};

export default StockOperations;
