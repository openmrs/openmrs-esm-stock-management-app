import React from 'react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import { type StockBatchDTO } from '../../../core/api/types/stockItem/StockBatchDTO';
import { type StockItemInventory } from '../../../core/api/types/stockItem/StockItemInventory';
import {
  APP_STOCKMANAGEMENT_STOCKITEMS,
  TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE,
  formatForDatePicker,
} from '../../../constants';
import { type PrivilegeScope } from '../../../core/api/types/identity/PriviledgeScope';
import { useStockItemInventory } from '../../../stock-items/stock-items.resource';
import { useStockManagementSession } from '../../../stock-lookups/stock-lookups.resource';
import { useStockItemBatchNumbers } from '../hooks/useStockItemBatchNumbers';
import BatchNoSelector from './batch-no-selector.component';

vi.mock('../hooks/useStockItemBatchNumbers', () => ({
  useStockItemBatchNumbers: vi.fn(),
}));

vi.mock('../../../stock-items/stock-items.resource', () => ({
  useStockItemInventory: vi.fn(),
}));

vi.mock('../../../stock-lookups/stock-lookups.resource', () => ({
  useStockManagementSession: vi.fn(),
}));

const mockUseStockItemBatchNumbers = vi.mocked(useStockItemBatchNumbers);
const mockUseStockManagementSession = vi.mocked(useStockManagementSession);
const mockUseStockItemInventory = vi.mocked(useStockItemInventory);
const inventoryResult = (results: Array<Partial<StockItemInventory>>, { isLoading = false, error = null } = {}) =>
  ({ items: { results }, isLoading, error } as unknown as ReturnType<typeof useStockItemInventory>);

describe('BatchNoSelector', () => {
  const mockOnValueChange = vi.fn();
  const mockStockItemUuid = 'test-uuid';
  const mockExpiration = new Date();

  beforeEach(() => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: [
        { partyUuid: 'main-store', privilege: APP_STOCKMANAGEMENT_STOCKITEMS },
      ] as Array<PrivilegeScope>,
      isLoading: false,
      error: undefined,
    });
    mockUseStockItemBatchNumbers.mockReturnValue({
      isLoading: false,
      stockItemBatchNos: [
        {
          uuid: '1',
          batchNo: 'BATCH-001',
          quantity: '10',
          expiration: mockExpiration,
          stockItemUuid: 'item1',
          voided: false,
        },
        {
          uuid: '2',
          batchNo: 'BATCH-002',
          quantity: '20',
          expiration: mockExpiration,
          stockItemUuid: 'item2',
          voided: false,
        },
      ],
      setLimit: vi.fn(),
      setRepresentation: vi.fn(),
      setSearchString: vi.fn(),
      error: null,
    });

    mockUseStockItemInventory.mockReturnValue(
      inventoryResult([
        { stockBatchUuid: '1', batchNumber: 'BATCH-001', quantity: 10 },
        { stockBatchUuid: '2', batchNumber: 'BATCH-002', quantity: 20 },
      ] as StockItemInventory[]),
    );
  });

  it('should render a loading skeleton when "isLoading" is true', () => {
    mockUseStockItemBatchNumbers.mockReturnValue({
      isLoading: true,
      stockItemBatchNos: [] as StockBatchDTO[],
      setLimit: vi.fn(),
      setRepresentation: vi.fn(),
      setSearchString: vi.fn(),
      error: null,
    });

    mockUseStockItemInventory.mockReturnValue(inventoryResult([], { isLoading: true }));

    render(<BatchNoSelector stockItemUuid={mockStockItemUuid} onValueChange={mockOnValueChange} />);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('should render a combobox with batch numbers', async () => {
    render(<BatchNoSelector stockItemUuid={mockStockItemUuid} onValueChange={mockOnValueChange} />);

    expect(screen.getByRole('combobox')).toBeInTheDocument();
    expect(screen.getByText(/batch number/i)).toBeInTheDocument();
  });

  it('should handle batch selection', async () => {
    const user = userEvent.setup();

    render(<BatchNoSelector stockItemUuid={mockStockItemUuid} onValueChange={mockOnValueChange} />);

    const combobox = screen.getByRole('combobox');
    await user.click(combobox);
    await user.type(combobox, 'BATCH-001');

    const option = screen.getByText(`BATCH-001 | Qty: 10 | Expiry: ${formatForDatePicker(mockExpiration)}`);

    await user.click(option);

    expect(mockOnValueChange).toHaveBeenCalledWith('1');
  });

  it('lists the batch that expires soonest first and batches that never expire last', async () => {
    const user = userEvent.setup();
    const batch = (uuid: string, batchNo: string, expiration?: string) => ({
      uuid,
      batchNo,
      quantity: '5',
      expiration: expiration as unknown as Date,
      stockItemUuid: 'item1',
      voided: false,
    });
    mockUseStockItemBatchNumbers.mockReturnValue({
      isLoading: false,
      stockItemBatchNos: [
        batch('1', 'LATE', '2031-06-30T00:00:00.000+0000'),
        batch('2', 'NEVER'),
        batch('3', 'SOON', '2029-01-31T00:00:00.000+0000'),
        batch('4', 'MIDDLE', '2030-03-15T00:00:00.000+0000'),
      ],
      setLimit: vi.fn(),
      setRepresentation: vi.fn(),
      setSearchString: vi.fn(),
      error: null,
    });
    mockUseStockItemInventory.mockReturnValue(
      inventoryResult([
        { stockBatchUuid: '1', batchNumber: 'LATE', quantity: 5, expiration: '2031-06-30T00:00:00.000+0000' },
        { stockBatchUuid: '2', batchNumber: 'NEVER', quantity: 5 },
        { stockBatchUuid: '3', batchNumber: 'SOON', quantity: 5, expiration: '2029-01-31T00:00:00.000+0000' },
        { stockBatchUuid: '4', batchNumber: 'MIDDLE', quantity: 5, expiration: '2030-03-15T00:00:00.000+0000' },
      ] as unknown as StockItemInventory[]),
    );

    render(<BatchNoSelector stockItemUuid={mockStockItemUuid} onValueChange={mockOnValueChange} />);
    await user.click(screen.getByRole('combobox'));

    const batchNumbers = screen.getAllByRole('option').map((option) => option.textContent.split(' | ')[0]);
    expect(batchNumbers).toEqual(['SOON', 'MIDDLE', 'LATE', 'NEVER']);
  });

  it('should display error message when error prop is provided', () => {
    const errorMessage = 'This is an error';
    render(
      <BatchNoSelector stockItemUuid={mockStockItemUuid} onValueChange={mockOnValueChange} error={errorMessage} />,
    );
    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });

  it("shows the quantity at the operation's source when another location holds the same batch", async () => {
    const user = userEvent.setup();
    const inventory = [
      { partyUuid: 'main-pharmacy', stockBatchUuid: '1', batchNumber: 'BATCH-001', quantity: 20 },
      { partyUuid: 'main-store', stockBatchUuid: '1', batchNumber: 'BATCH-001', quantity: 500 },
    ] as StockItemInventory[];
    mockUseStockItemInventory.mockImplementation((filter) =>
      inventoryResult(inventory.filter((row) => !filter?.partyUuid || row.partyUuid === filter.partyUuid)),
    );

    render(
      <BatchNoSelector stockItemUuid={mockStockItemUuid} partyUuid="main-store" onValueChange={mockOnValueChange} />,
    );

    await user.click(screen.getByRole('combobox'));

    expect(
      screen.getByText(`BATCH-001 | Qty: 500 | Expiry: ${formatForDatePicker(mockExpiration)}`),
    ).toBeInTheDocument();
  });

  it('lists batches with no stock at the party only when includeEmptyBatches is set', async () => {
    const user = userEvent.setup();
    mockUseStockItemBatchNumbers.mockReturnValue({
      isLoading: false,
      stockItemBatchNos: [
        {
          uuid: '1',
          batchNo: 'BATCH-001',
          quantity: undefined,
          expiration: mockExpiration,
          stockItemUuid: 'item1',
          voided: false,
        },
        {
          uuid: '2',
          batchNo: 'BATCH-002',
          quantity: undefined,
          expiration: mockExpiration,
          stockItemUuid: 'item1',
          voided: false,
        },
      ],
      setLimit: vi.fn(),
      setRepresentation: vi.fn(),
      setSearchString: vi.fn(),
      error: null,
    });
    mockUseStockItemInventory.mockReturnValue(
      inventoryResult([
        { partyUuid: 'main-store', stockBatchUuid: '1', batchNumber: 'BATCH-001', quantity: 500 },
      ] as StockItemInventory[]),
    );
    const emptyBatchOption = `BATCH-002 | Qty: 0 | Expiry: ${formatForDatePicker(mockExpiration)}`;

    const { unmount } = render(
      <BatchNoSelector stockItemUuid={mockStockItemUuid} partyUuid="main-store" onValueChange={mockOnValueChange} />,
    );
    await user.click(screen.getByRole('combobox'));
    expect(screen.queryByText(/BATCH-002/)).not.toBeInTheDocument();
    unmount();

    render(
      <BatchNoSelector
        stockItemUuid={mockStockItemUuid}
        partyUuid="main-store"
        includeEmptyBatches
        onValueChange={mockOnValueChange}
      />,
    );
    await user.click(screen.getByRole('combobox'));
    expect(screen.getByText(emptyBatchOption)).toBeInTheDocument();
    // Expired batches have no inventory row, so the batch list must leave them out instead of showing them empty.
    expect(mockUseStockItemBatchNumbers).toHaveBeenLastCalledWith(mockStockItemUuid, true);
  });

  it("doesn't call a batch empty where the user can't see the party's stock", async () => {
    const user = userEvent.setup();
    // Inventory comes back empty for a party outside the user's stock scopes. Seeing stock elsewhere, or
    // holding another privilege here, doesn't count.
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: [
        { partyUuid: 'main-pharmacy', privilege: APP_STOCKMANAGEMENT_STOCKITEMS },
        { partyUuid: 'main-store', privilege: TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE },
      ] as Array<PrivilegeScope>,
      isLoading: false,
      error: undefined,
    });
    mockUseStockItemBatchNumbers.mockReturnValue({
      isLoading: false,
      stockItemBatchNos: [
        {
          uuid: '1',
          batchNo: 'BATCH-001',
          quantity: undefined,
          expiration: mockExpiration,
          stockItemUuid: 'item1',
          voided: false,
        },
      ],
      setLimit: vi.fn(),
      setRepresentation: vi.fn(),
      setSearchString: vi.fn(),
      error: null,
    });
    mockUseStockItemInventory.mockReturnValue(inventoryResult([] as StockItemInventory[]));

    render(
      <BatchNoSelector
        stockItemUuid={mockStockItemUuid}
        partyUuid="main-store"
        includeEmptyBatches
        onValueChange={mockOnValueChange}
      />,
    );
    await user.click(screen.getByRole('combobox'));

    expect(
      screen.getByText(`BATCH-001 | Qty: Unknown | Expiry: ${formatForDatePicker(mockExpiration)}`),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Qty: 0/)).not.toBeInTheDocument();
  });

  it('keeps the batch list unfiltered by expiry when empty batches are hidden', () => {
    render(<BatchNoSelector stockItemUuid={mockStockItemUuid} onValueChange={mockOnValueChange} />);

    expect(mockUseStockItemBatchNumbers).toHaveBeenLastCalledWith(mockStockItemUuid, false);
  });

  it('keeps expired batches in the list when both empty and expired batches are asked for', () => {
    render(
      <BatchNoSelector
        stockItemUuid={mockStockItemUuid}
        partyUuid="main-store"
        includeEmptyBatches
        includeExpiredBatches
        onValueChange={mockOnValueChange}
      />,
    );

    expect(mockUseStockItemBatchNumbers).toHaveBeenLastCalledWith(mockStockItemUuid, false);
    expect(mockUseStockItemInventory).toHaveBeenLastCalledWith(
      expect.objectContaining({
        stockItemUuid: mockStockItemUuid,
        partyUuid: 'main-store',
        includeBatchNo: true,
        excludeExpired: false,
      }),
    );
  });

  it('offers no batches and shows an error when the inventory fails to load', async () => {
    const user = userEvent.setup();
    mockUseStockItemInventory.mockReturnValue(inventoryResult([], { error: new Error('Forbidden') }));

    render(
      <BatchNoSelector
        stockItemUuid={mockStockItemUuid}
        partyUuid="main-store"
        includeEmptyBatches
        onValueChange={mockOnValueChange}
      />,
    );
    await user.click(screen.getByRole('combobox'));

    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getByText("Couldn't load the stock held at this location")).toBeInTheDocument();
  });

  it('offers no batches and shows an error when the batch list fails to load', async () => {
    const user = userEvent.setup();
    mockUseStockItemBatchNumbers.mockReturnValue({
      isLoading: false,
      stockItemBatchNos: undefined,
      error: new Error('Forbidden'),
      setLimit: vi.fn(),
      setRepresentation: vi.fn(),
      setSearchString: vi.fn(),
    });

    render(
      <BatchNoSelector stockItemUuid={mockStockItemUuid} partyUuid="main-store" onValueChange={mockOnValueChange} />,
    );
    await user.click(screen.getByRole('combobox'));

    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getByText("Couldn't load this item's batches")).toBeInTheDocument();
  });

  it('matches each batch to its own inventory row when two batches share a number', async () => {
    const user = userEvent.setup();
    const laterExpiration = new Date(mockExpiration.getTime() + 365 * 24 * 60 * 60 * 1000);
    mockUseStockItemBatchNumbers.mockReturnValue({
      isLoading: false,
      stockItemBatchNos: [
        {
          uuid: '1',
          batchNo: 'BATCH-001',
          quantity: undefined,
          expiration: mockExpiration,
          stockItemUuid: 'item1',
          voided: false,
        },
        {
          uuid: '2',
          batchNo: 'BATCH-001',
          quantity: undefined,
          expiration: laterExpiration,
          stockItemUuid: 'item1',
          voided: false,
        },
      ],
      setLimit: vi.fn(),
      setRepresentation: vi.fn(),
      setSearchString: vi.fn(),
      error: null,
    });
    mockUseStockItemInventory.mockReturnValue(
      inventoryResult([
        { stockBatchUuid: '1', batchNumber: 'BATCH-001', quantity: 10, expiration: mockExpiration },
        { stockBatchUuid: '2', batchNumber: 'BATCH-001', quantity: 5, expiration: laterExpiration },
      ] as StockItemInventory[]),
    );

    render(<BatchNoSelector stockItemUuid={mockStockItemUuid} onValueChange={mockOnValueChange} />);
    await user.click(screen.getByRole('combobox'));

    expect(
      screen.getByText(`BATCH-001 | Qty: 10 | Expiry: ${formatForDatePicker(mockExpiration)}`),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`BATCH-001 | Qty: 5 | Expiry: ${formatForDatePicker(laterExpiration)}`),
    ).toBeInTheDocument();
  });

  it('should filter out batches with zero or undefined quantity', async () => {
    const user = userEvent.setup();

    mockUseStockItemBatchNumbers.mockReturnValue({
      isLoading: false,
      stockItemBatchNos: [
        {
          uuid: '1',
          batchNo: 'BATCH-001',
          quantity: '10',
          expiration: mockExpiration,
          stockItemUuid: 'item1',
          voided: false,
        },
        {
          uuid: '2',
          batchNo: 'BATCH-002',
          quantity: '0',
          expiration: mockExpiration,
          stockItemUuid: 'item2',
          voided: false,
        },
        {
          uuid: '3',
          batchNo: 'BATCH-003',
          quantity: undefined,
          expiration: mockExpiration,
          stockItemUuid: 'item3',
          voided: false,
        },
      ],
      setLimit: vi.fn(),
      setRepresentation: vi.fn(),
      setSearchString: vi.fn(),
      error: null,
    });

    render(<BatchNoSelector stockItemUuid={mockStockItemUuid} onValueChange={mockOnValueChange} />);

    const combobox = screen.getByRole('combobox');
    await user.click(combobox);

    expect(screen.queryByText('BATCH-002')).not.toBeInTheDocument();
    expect(screen.queryByText('BATCH-003')).not.toBeInTheDocument();
  });

  it('asks for the quantities of expired batches when they are allowed', () => {
    render(
      <BatchNoSelector stockItemUuid={mockStockItemUuid} includeExpiredBatches onValueChange={mockOnValueChange} />,
    );

    expect(mockUseStockItemInventory).toHaveBeenCalledWith(expect.objectContaining({ excludeExpired: false }));
  });

  it('leaves out expired batches by default', () => {
    render(<BatchNoSelector stockItemUuid={mockStockItemUuid} onValueChange={mockOnValueChange} />);

    expect(mockUseStockItemInventory.mock.lastCall[0]?.excludeExpired).toBeUndefined();
  });

  it('shows the expiry date the server saved when the browser is behind the server', async () => {
    const user = userEvent.setup();
    const originalTimeZone = process.env.TZ;
    process.env.TZ = 'America/Los_Angeles';
    mockUseStockItemBatchNumbers.mockReturnValue({
      isLoading: false,
      stockItemBatchNos: [
        {
          uuid: '1',
          batchNo: 'BATCH-001',
          quantity: '10',
          expiration: '2027-12-31T00:00:00.000+0500' as unknown as Date,
          stockItemUuid: 'item1',
          voided: false,
        },
      ],
      setLimit: vi.fn(),
      setRepresentation: vi.fn(),
      setSearchString: vi.fn(),
      error: null,
    });

    try {
      render(<BatchNoSelector stockItemUuid={mockStockItemUuid} onValueChange={mockOnValueChange} />);
      await user.click(screen.getByRole('combobox'));

      expect(screen.getByText('BATCH-001 | Qty: 10 | Expiry: 31/12/2027')).toBeInTheDocument();
    } finally {
      if (originalTimeZone === undefined) {
        delete process.env.TZ;
      } else {
        process.env.TZ = originalTimeZone;
      }
    }
  });

  it('lists every batch with stock, asking for the inventory without a page limit', async () => {
    const user = userEvent.setup();
    const batches = Array.from({ length: 12 }, (_, index) => `${index + 1}`);
    mockUseStockItemBatchNumbers.mockReturnValue({
      isLoading: false,
      stockItemBatchNos: batches.map((uuid) => ({
        uuid,
        batchNo: `BATCH-${uuid.padStart(3, '0')}`,
        quantity: '5',
        expiration: mockExpiration,
        stockItemUuid: mockStockItemUuid,
        voided: false,
      })),
      setLimit: vi.fn(),
      setRepresentation: vi.fn(),
      setSearchString: vi.fn(),
      error: null,
    });
    mockUseStockItemInventory.mockReturnValue(
      inventoryResult(batches.map((uuid) => ({ partyUuid: 'main-store', stockBatchUuid: uuid, quantity: 5 }))),
    );

    render(
      <BatchNoSelector stockItemUuid={mockStockItemUuid} partyUuid="main-store" onValueChange={mockOnValueChange} />,
    );
    await user.click(screen.getByRole('combobox'));

    expect(screen.getAllByRole('option')).toHaveLength(12);
    expect(mockUseStockItemInventory.mock.lastCall[0]).not.toHaveProperty('limit');
    expect(mockUseStockItemInventory.mock.lastCall[0]).not.toHaveProperty('startIndex');
  });
});
