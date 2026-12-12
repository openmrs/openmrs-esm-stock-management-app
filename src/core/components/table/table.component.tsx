import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { saveAs } from 'file-saver';
import {
  ActionableNotification,
  DataTable,
  DataTableSkeleton,
  InlineNotification,
  OverflowMenu,
  OverflowMenuItem,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  TableToolbar,
  TableToolbarContent,
  TableToolbarSearch,
  Tile,
} from '@carbon/react';
import { DocumentDownload } from '@carbon/react/icons';
import { isDesktop, useLayoutType, usePagination } from '@openmrs/esm-framework';
import { type DataTableRenderProps } from './types';
import styles from './table.scss';

type FilterProps = {
  rowIds: Array<string>;
  headers: any;
  cellsById: any;
  inputValue: string;
  getCellId: (row, key) => string;
};

interface ListProps {
  columns: any;
  data: any;
  children?: (renderProps: DataTableRenderProps) => React.ReactElement;
  totalItems?: number;
  // With goToPage, the parent fetches one page at a time from the server and holds the page and page size
  goToPage?: (page: number) => void;
  page?: number;
  pageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  hasToolbar?: boolean;
  isLoading?: boolean;
  error?: unknown;
  errorTitle?: string;
  onRetry?: () => void;
}

const DataList: React.FC<ListProps> = ({
  columns,
  data,
  children,
  totalItems,
  goToPage,
  page,
  pageSize,
  onPageSizeChange,
  hasToolbar = true,
  isLoading = false,
  error,
  errorTitle,
  onRetry,
}) => {
  const { t } = useTranslation();
  const layout = useLayoutType();
  const isTablet = useLayoutType() === 'tablet';
  const pageSizes = [10, 20, 30, 40, 50];
  const isServerPaged = typeof goToPage === 'function';
  const [localPageSize, setLocalPageSize] = useState(10);
  const currentPageSize = isServerPaged && pageSize ? pageSize : localPageSize;
  const { goTo, results: paginatedList, currentPage: localPage } = usePagination(data ?? [], currentPageSize);
  const currentPage = isServerPaged ? page ?? 1 : localPage;
  const pageRows = useMemo(() => {
    if (!isServerPaged) {
      return paginatedList;
    }
    const rows = data ?? [];
    // A backend that ignores paging sends every row, so show only this page of them
    return rows.length > currentPageSize
      ? rows.slice((currentPage - 1) * currentPageSize, currentPage * currentPageSize)
      : rows;
  }, [isServerPaged, paginatedList, data, currentPage, currentPageSize]);
  const allRows = useMemo(() => pageRows.map((item: any, index) => ({ ...item, id: index })), [pageRows]);

  const handleFilter = ({ rowIds, headers, cellsById, inputValue, getCellId }: FilterProps): Array<string> => {
    return rowIds.filter((rowId) =>
      headers.some(({ key }) => {
        const cellId = getCellId(rowId, key);
        const filterableValue = cellsById[cellId].value;
        const filterTerm = inputValue?.toLowerCase();

        if (typeof filterableValue === 'boolean') {
          return false;
        }

        return ('' + filterableValue)?.toLowerCase().includes(filterTerm);
      }),
    );
  };
  const handleExportCSV = () => {
    const csvString = convertToCSV(data ?? [], columns);
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8' });
    saveAs(blob, 'data.csv');
  };

  const handleExportJSON = () => {
    const jsonString = JSON.stringify(data ?? [], null, 2);
    const jsonBlob = new Blob([jsonString], { type: 'application/json' });
    saveAs(jsonBlob, 'data.json');
  };

  const convertToCSV = (data, columns) => {
    const header = columns.map((col) => col.header).join(',');
    const rows = data.map((row) => columns.map((col) => JSON.stringify(row[col.key])).join(','));
    return [header, ...rows].join('\n');
  };

  return (
    <>
      <DataTable
        data-floating-menu-container
        rows={allRows}
        headers={columns}
        filterRows={handleFilter}
        overflowMenuOnHover={isDesktop(layout)}
        size={isTablet ? 'lg' : 'md'}
        useZebraStyles
      >
        {({ rows, headers, getHeaderProps, getTableProps, onInputChange }) => (
          <div>
            <TableContainer className={styles.tableContainer}>
              {hasToolbar && (
                <TableToolbar
                  style={{
                    position: 'static',
                    overflow: 'visible',
                    backgroundColor: 'color',
                  }}
                >
                  <TableToolbarContent className={styles.toolbarContent}>
                    {children ? (
                      children({
                        onInputChange,
                      })
                    ) : (
                      <>
                        <OverflowMenu
                          focusTrap={false}
                          iconDescription={t('downloadOptions', 'Download options')}
                          renderIcon={DocumentDownload}
                          size="sm"
                        >
                          <OverflowMenuItem
                            className={styles.menuItem}
                            itemText={t('downloadAsCSV', 'Download As CSV')}
                            onClick={handleExportCSV}
                          />
                          <OverflowMenuItem
                            className={styles.menuItem}
                            itemText={t('downloadAsJson', 'Download As JSON')}
                            onClick={handleExportJSON}
                          />
                        </OverflowMenu>
                        <TableToolbarSearch
                          className={styles.itemListSearch}
                          expanded
                          onChange={onInputChange}
                          placeholder={t('searchThisList', 'Search this list')}
                          size="sm"
                        />
                      </>
                    )}
                  </TableToolbarContent>
                </TableToolbar>
              )}
              {isLoading ? (
                <DataTableSkeleton role="progressbar" showHeader={false} showToolbar={false} />
              ) : error ? (
                <div className={styles.errorContainer}>
                  {onRetry ? (
                    <ActionableNotification
                      actionButtonLabel={t('tryAgain', 'Try again')}
                      closeOnEscape={false}
                      hideCloseButton
                      inline
                      kind="error"
                      lowContrast
                      onActionButtonClick={() => {
                        void Promise.resolve(onRetry()).catch(() => undefined);
                      }}
                      role="alert"
                      subtitle={error instanceof Error ? error.message : undefined}
                      title={errorTitle ?? t('couldNotLoad', "Couldn't load")}
                    />
                  ) : (
                    <InlineNotification
                      hideCloseButton
                      kind="error"
                      lowContrast
                      role="alert"
                      subtitle={error instanceof Error ? error.message : undefined}
                      title={errorTitle ?? t('couldNotLoad', "Couldn't load")}
                    />
                  )}
                </div>
              ) : rows.length > 0 ? (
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
                      <TableRow key={row.id}>
                        {row.cells.map((cell) => (
                          <TableCell key={cell.id}>{cell.value}</TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className={styles.tileContainer}>
                  <Tile className={styles.tile}>
                    <div className={styles.tileContent}>
                      <p className={styles.content}>{t('noData', 'No data to display')}</p>
                    </div>
                  </Tile>
                </div>
              )}
              {!isLoading && !error && (totalItems || data?.length) > 0 && (
                <Pagination
                  forwardText={t('nextPage', 'Next page')}
                  backwardText={t('previousPage', 'Previous page')}
                  page={currentPage}
                  pageSize={currentPageSize}
                  pageSizes={pageSizes}
                  totalItems={totalItems || data?.length}
                  className={styles.pagination}
                  onChange={({ pageSize: newPageSize, page: newPage }) => {
                    if (newPageSize !== currentPageSize) {
                      setLocalPageSize(newPageSize);
                      if (onPageSizeChange) {
                        onPageSizeChange(newPageSize);
                        goToPage?.(1);
                        return;
                      }
                    }
                    if (newPage !== currentPage) {
                      if (isServerPaged) {
                        goToPage(newPage);
                        return;
                      }
                      goTo(newPage);
                    }
                  }}
                />
              )}
            </TableContainer>
          </div>
        )}
      </DataTable>
    </>
  );
};

export default DataList;
