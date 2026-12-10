import React from 'react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OpenmrsDatePicker, useConfig } from '@openmrs/esm-framework';
import { StockFilters } from '../constants';
import StockOperationsFilters from './stock-operations-filters.component';
import { useStockOperationPages } from './stock-operations-table.resource';
import StockOperations from './stock-operations-table.component';

const mockUseConfig = vi.mocked(useConfig);
const mockStockOperationsFilters = vi.mocked(StockOperationsFilters);
const mockUseStockOperationPages = vi.mocked(useStockOperationPages);
const mockOpenmrsDatePicker = vi.mocked(OpenmrsDatePicker);

vi.mock('./stock-operations-filters.component', () => ({
  default: vi.fn(() => null),
}));

vi.mock('./stock-operation-types-selector/stock-operation-types-selector.component', () => ({
  default: () => null,
}));

vi.mock('./edit-stock-operation/edit-stock-operation-action-menu.component', () => ({
  default: ({ stockOperation }) => <span>{stockOperation.operationNumber}</span>,
}));

vi.mock('./add-stock-operation/stock-operations-expanded-row/stock-operation-expanded-row.component', () => ({
  default: ({ model }) => <div data-testid="panel">{model.operationNumber}</div>,
}));

vi.mock('./stock-operations-table.resource', () => ({
  useStockOperationPages: vi.fn(),
}));

const operations = [
  { uuid: 'uuid-49', operationNumber: 'RCPT-0049', status: 'SUBMITTED', stockOperationItems: [] },
  { uuid: 'uuid-44', operationNumber: 'RCPT-0044', status: 'CANCELLED', stockOperationItems: [] },
];

const tableHeaders = [
  { id: 0, key: 'operationNumber', header: 'Number' },
  { id: 1, key: 'status', header: 'Status' },
];

// Each column puts these three operations in a different order, and none of those is the order they arrive in
const operationsToSort = [
  {
    uuid: 'uuid-disposal',
    operationNumber: 'DIS-0003',
    operationTypeName: 'Disposal',
    status: 'NEW',
    sourceName: 'Dispensary',
    destinationName: null,
    operationDate: '2026-11-19T08:00:00.000+0000',
    stockOperationItems: [{ commonName: 'Amoxicillin' }],
  },
  {
    uuid: 'uuid-adjustment',
    operationNumber: 'ADJ-0001',
    operationTypeName: 'Adjustment',
    status: 'NEW',
    sourceName: 'Bulk Store',
    destinationName: 'Ward 1',
    operationDate: '2026-12-02T08:00:00.000+0000',
    stockOperationItems: [{ commonName: 'Paracetamol' }, { commonName: 'Zinc' }],
  },
  {
    uuid: 'uuid-receipt',
    operationNumber: 'RCPT-0002',
    operationTypeName: 'Receipt',
    status: 'NEW',
    sourceName: 'Central Store',
    destinationName: 'Pharmacy',
    operationDate: '2026-10-30T08:00:00.000+0000',
    stockOperationItems: [{ commonName: 'Ibuprofen' }],
  },
];

const allTableHeaders = [
  { id: 0, key: 'operationTypeName', header: 'Type' },
  { id: 1, key: 'operationNumber', header: 'Number' },
  { id: 2, key: 'stockOperationItems', header: 'Items' },
  { id: 3, key: 'status', header: 'Status' },
  { id: 4, key: 'location', header: 'Location' },
  { id: 5, key: 'operationDate', header: 'Date' },
  { key: 'actions', header: '', isSortable: false },
];

function operationNumbersInRowOrder() {
  return screen
    .getAllByRole('row')
    .map((row) => row.textContent?.match(/[A-Z]+-\d{4}/)?.[0])
    .filter(Boolean);
}

function mockPages(overrides: Record<string, unknown> = {}) {
  mockUseStockOperationPages.mockReturnValue({
    items: [],
    tableHeaders: [],
    currentPage: 1,
    pageSizes: [10],
    totalItems: 0,
    goTo: vi.fn(),
    currentPageSize: 10,
    setPageSize: vi.fn(),
    isLoading: false,
    ...overrides,
  } as any);
}

describe('StockOperations', () => {
  beforeEach(() => {
    mockUseConfig.mockReturnValue({ stockSourceTypeUUID: 'stock-source-type-uuid' });
    mockPages();
  });

  it('passes the stock source type concept to the Sources filter', () => {
    render(<StockOperations />);

    const sourcesFilterProps = mockStockOperationsFilters.mock.calls
      .map(([props]) => props)
      .find((props) => props.filterName === StockFilters.SOURCES);

    expect(sourcesFilterProps?.conceptUuid).toBe('stock-source-type-uuid');
  });

  it('passes selected operation codes to the server filter', () => {
    render(<StockOperations />);
    const filter = mockStockOperationsFilters.mock.calls
      .map(([props]) => props)
      .find((props) => props.filterName === StockFilters.OPERATION);

    act(() => filter.onFilterChange(['receipt', 'stockissue'], StockFilters.OPERATION));

    expect(mockUseStockOperationPages).toHaveBeenLastCalledWith(
      expect.objectContaining({ operationType: 'receipt,stockissue' }),
    );
    expect(mockUseStockOperationPages.mock.lastCall[0]).not.toHaveProperty('operationTypeUuid');
  });

  it('shows the operation of the expanded row after sorting by status', async () => {
    mockPages({ items: operations, tableHeaders, totalItems: 2 });
    const user = userEvent.setup();
    render(<StockOperations />);

    // Ascending sort puts CANCELLED (RCPT-0044) above SUBMITTED (RCPT-0049)
    await user.click(screen.getByRole('button', { name: /status/i }));
    await user.click(screen.getAllByRole('button', { name: /expand current row/i })[0]);

    expect(screen.getByTestId('panel')).toHaveTextContent('RCPT-0044');
  });

  it('keeps the table on screen while the next page loads', () => {
    mockPages({ items: operations, tableHeaders, totalItems: 2, isLoading: true });

    render(<StockOperations />);

    expect(screen.getByRole('searchbox')).toBeInTheDocument();
    expect(screen.getByText('RCPT-0049')).toBeInTheDocument();
  });

  it('shows only the skeleton when loading with nothing to display', () => {
    mockPages({ isLoading: true });

    render(<StockOperations />);

    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  it('shows an error and hides the previous rows when the request fails', () => {
    mockPages({ items: operations, tableHeaders, totalItems: 2, error: new Error('Server unavailable') });

    render(<StockOperations />);

    expect(screen.getByText('Server unavailable')).toBeInTheDocument();
    expect(screen.queryByText('RCPT-0049')).not.toBeInTheDocument();
  });

  it.each([
    ['Number', ['ADJ-0001', 'DIS-0003', 'RCPT-0002']],
    ['Items', ['DIS-0003', 'RCPT-0002', 'ADJ-0001']],
    ['Location', ['ADJ-0001', 'RCPT-0002', 'DIS-0003']],
    ['Date', ['RCPT-0002', 'DIS-0003', 'ADJ-0001']],
  ])(
    'sorts the rows by %s: ascending, then descending, then back to the order they arrived in',
    async (column, ascending) => {
      mockPages({ items: operationsToSort, tableHeaders: allTableHeaders, totalItems: 3 });
      const user = userEvent.setup();
      render(<StockOperations />);
      const sortButton = screen.getByRole('button', { name: column });

      expect(operationNumbersInRowOrder()).toEqual(['DIS-0003', 'ADJ-0001', 'RCPT-0002']);

      await user.click(sortButton);
      expect(operationNumbersInRowOrder()).toEqual(ascending);

      await user.click(sortButton);
      expect(operationNumbersInRowOrder()).toEqual([...ascending].reverse());

      await user.click(sortButton);
      expect(operationNumbersInRowOrder()).toEqual(['DIS-0003', 'ADJ-0001', 'RCPT-0002']);
    },
  );

  it('still sorts by Date when an operation has a date that cannot be read', async () => {
    const [disposal, adjustment, receipt] = operationsToSort;
    mockPages({
      items: [disposal, { ...adjustment, operationDate: 'not a date' }, receipt],
      tableHeaders: allTableHeaders,
      totalItems: 3,
    });
    const user = userEvent.setup();
    render(<StockOperations />);

    await user.click(screen.getByRole('button', { name: 'Date' }));

    expect(operationNumbersInRowOrder()).toEqual(['ADJ-0001', 'RCPT-0002', 'DIS-0003']);
  });

  it('shows the number, items, location and date of each operation', () => {
    mockPages({ items: operationsToSort, tableHeaders: allTableHeaders, totalItems: 3 });

    render(<StockOperations />);

    const adjustmentRow = screen.getByRole('row', { name: /ADJ-0001/ });
    expect(within(adjustmentRow).getByText('Paracetamol')).toBeInTheDocument();
    expect(within(adjustmentRow).getByText('...(1 more)')).toBeInTheDocument();
    expect(within(adjustmentRow).getByText(/Bulk Store\s+Ward 1/)).toBeInTheDocument();
    expect(within(adjustmentRow).getByText('02-Dec-2026')).toBeInTheDocument();

    const disposalRow = screen.getByRole('row', { name: /DIS-0003/ });
    expect(within(disposalRow).getByText('Amoxicillin')).toBeInTheDocument();
    expect(within(disposalRow).queryByText(/more\)/)).not.toBeInTheDocument();
    expect(within(disposalRow).getByText(/Dispensary/)).toBeInTheDocument();
  });

  it('shows the stock item name in the Items column when an item has no common name', () => {
    mockPages({
      items: [
        {
          uuid: 'uuid-50',
          operationNumber: 'RCPT-0050',
          status: 'NEW',
          stockOperationItems: [{ commonName: null, stockItemName: 'Vitamin A' }],
        },
      ],
      tableHeaders: [
        { id: 0, key: 'operationNumber', header: 'Number' },
        { id: 1, key: 'stockOperationItems', header: 'Items' },
      ],
      totalItems: 1,
    });

    render(<StockOperations />);

    expect(screen.getByText('Vitamin A')).toBeInTheDocument();
  });

  describe('status column', () => {
    beforeEach(() => {
      mockPages({ items: operations, tableHeaders, totalItems: 2 });
    });

    it('shows each status as a translated, sentence case Tag', () => {
      render(<StockOperations />);

      expect(screen.getByText('Submitted')).toHaveClass('cds--tag__label');
      expect(screen.getByText('Cancelled')).toHaveClass('cds--tag__label');
      expect(screen.queryByText('SUBMITTED')).not.toBeInTheDocument();
      expect(screen.queryByText('CANCELLED')).not.toBeInTheDocument();
    });

    it('can still be sorted by status', async () => {
      const user = userEvent.setup();
      render(<StockOperations />);

      const statusesInOrder = () =>
        screen
          .getAllByRole('row')
          .slice(1)
          .map((row) => within(row).queryByText(/^(Submitted|Cancelled)$/)?.textContent)
          .filter(Boolean);

      expect(statusesInOrder()).toEqual(['Submitted', 'Cancelled']);

      await user.click(screen.getByRole('button', { name: /status/i }));
      expect(statusesInOrder()).toEqual(['Cancelled', 'Submitted']);

      await user.click(screen.getByRole('button', { name: /status/i }));
      expect(statusesInOrder()).toEqual(['Submitted', 'Cancelled']);
    });
  });

  describe('date filter', () => {
    const lastQuery = () => mockUseStockOperationPages.mock.lastCall[0];
    const datePicker = (label: string) =>
      mockOpenmrsDatePicker.mock.calls.filter(([props]) => props.labelText === label).at(-1)[0];
    const pickDate = (label: string, date: Date | undefined) => act(() => datePicker(label).onChange(date));
    const waitForFilter = () => act(() => vi.advanceTimersByTime(500));
    // new Date() maps the years 0 to 99 to 1900 to 1999, but the picker reports the year as typed
    const dateInYear = (year: number, month: number, day: number) => {
      const date = new Date(2026, month, day);
      date.setFullYear(year);
      return date;
    };

    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('filters operations by the dates picked', () => {
      render(<StockOperations />);

      pickDate('Start date', new Date(2026, 10, 1));
      pickDate('End date', new Date(2026, 10, 23));
      waitForFilter();

      expect(lastQuery()).toEqual(
        expect.objectContaining({
          operationDateMin: '2026-11-01T00:00:00.000Z',
          operationDateMax: '2026-11-23T00:00:00.000Z',
        }),
      );
    });

    it('filters by a start date or an end date alone', () => {
      render(<StockOperations />);

      pickDate('Start date', new Date(2026, 10, 1));
      waitForFilter();
      expect(lastQuery()).toEqual(
        expect.objectContaining({ operationDateMin: '2026-11-01T00:00:00.000Z', operationDateMax: undefined }),
      );

      pickDate('Start date', undefined);
      pickDate('End date', new Date(2026, 10, 23));
      waitForFilter();
      expect(lastQuery()).toEqual(
        expect.objectContaining({ operationDateMin: undefined, operationDateMax: '2026-11-23T00:00:00.000Z' }),
      );
    });

    it('waits for the typing to stop before filtering', () => {
      render(<StockOperations />);

      // Changing the day from 23 to 25 reports day 2 first
      pickDate('Start date', new Date(2026, 10, 2));
      pickDate('Start date', new Date(2026, 10, 25));
      expect(lastQuery().operationDateMin).toBeUndefined();

      waitForFilter();

      const requestedStartDates = mockUseStockOperationPages.mock.calls.map(([query]) => query.operationDateMin);
      expect(requestedStartDates.filter(Boolean)).toEqual(['2026-11-25T00:00:00.000Z']);
    });

    it('keeps the last valid filter while a year is deleted digit by digit', () => {
      render(<StockOperations />);

      pickDate('Start date', new Date(2026, 10, 1));
      waitForFilter();

      // The picker reports the years 202, 20 and 2, then nothing once the year is empty
      for (const year of [202, 20, 2]) {
        pickDate('Start date', dateInYear(year, 10, 1));
      }
      waitForFilter();

      expect(datePicker('Start date').value).toEqual(dateInYear(2, 10, 1));
      expect(lastQuery().operationDateMin).toBe('2026-11-01T00:00:00.000Z');
    });

    it('keeps the last valid filter while the end date is before the start date', () => {
      render(<StockOperations />);

      pickDate('Start date', new Date(2026, 10, 10));
      pickDate('End date', new Date(2026, 10, 23));
      waitForFilter();

      pickDate('End date', new Date(2026, 10, 5));
      waitForFilter();

      expect(lastQuery().operationDateMax).toBe('2026-11-23T00:00:00.000Z');
    });

    it('drops a pending date when the typing ends on an invalid date', () => {
      render(<StockOperations />);

      pickDate('Start date', new Date(2026, 10, 1));
      pickDate('End date', new Date(2026, 10, 23));
      waitForFilter();

      // Retyping the end date as 25/11/2025 reports 25 Nov 2026 before the year is changed
      pickDate('End date', new Date(2026, 10, 25));
      for (const year of [2, 20, 202, 2025]) {
        pickDate('End date', dateInYear(year, 10, 25));
      }
      waitForFilter();

      expect(lastQuery().operationDateMax).toBe('2026-11-23T00:00:00.000Z');
    });

    it('limits each picker to the other date', () => {
      render(<StockOperations />);

      pickDate('Start date', new Date(2026, 10, 1));
      pickDate('End date', new Date(2026, 10, 23));

      expect(datePicker('Start date').maxDate).toEqual(new Date(2026, 10, 23));
      expect(datePicker('End date').minDate).toEqual(new Date(2026, 10, 1));

      pickDate('End date', dateInYear(20, 10, 23));

      expect(datePicker('Start date').maxDate).toBeUndefined();
    });

    it('removes the date filter when a date is cleared', () => {
      render(<StockOperations />);

      pickDate('Start date', new Date(2026, 10, 1));
      waitForFilter();
      expect(lastQuery().operationDateMin).toBeDefined();

      pickDate('Start date', undefined);
      waitForFilter();

      expect(lastQuery().operationDateMin).toBeUndefined();
      expect(datePicker('Start date').value).toBeNull();
    });
  });
});
