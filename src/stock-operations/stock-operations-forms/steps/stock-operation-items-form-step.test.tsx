import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormProvider, useForm } from 'react-hook-form';
import {
  disposalOperationTypeMock,
  receiptOperationTypeMock,
  requisitionOperationTypeMock,
  stockIssueOperationtypeMock,
  stockTakeOperationTypeMock,
} from '@mocks';
import { APP_STOCKMANAGEMENT_STOCKITEMS, TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE } from '../../../constants';
import { type PrivilegeScope } from '../../../core/api/types/identity/PriviledgeScope';
import { type StockItemInventory } from '../../../core/api/types/stockItem/StockItemInventory';
import { useStockItemInventory } from '../../../stock-items/stock-items.resource';
import { type StockOperationType } from '../../../core/api/types/stockOperation/StockOperationType';
import { useStockManagementSession } from '../../../stock-lookups/stock-lookups.resource';
import { type StockOperationItemDtoSchema } from '../../validation-schema';
import StockOperationItemsFormStep from './stock-operation-items-form-step.component';

vi.mock('../../../stock-items/stock-items.resource', () => ({ useStockItemInventory: vi.fn() }));
vi.mock('./stock-operation-item-cell.component', () => ({
  default: ({ stockItemUuid }: { stockItemUuid: string }) => <span>{stockItemUuid}</span>,
}));
vi.mock('./stock-operation-item-batch-no-cell.component', () => ({ default: () => <span>Batch</span> }));
vi.mock('./stock-operation-item-expiry-cell.component', () => ({ default: () => <span>Expiry</span> }));
vi.mock('./quantity-uom-cell.component', () => ({ default: () => <span>Unit</span> }));
vi.mock('../input-components/stock-item-search.component', () => ({
  default: ({ disabled }: { disabled?: boolean }) => (
    <button type="button" disabled={disabled}>
      Find items
    </button>
  ),
}));
vi.mock('../../../stock-lookups/stock-lookups.resource', () => ({ useStockManagementSession: vi.fn() }));

const mockUseStockItemInventory = vi.mocked(useStockItemInventory);
const mockUseStockManagementSession = vi.mocked(useStockManagementSession);

function mockStockScopes(scopes: Array<Pick<PrivilegeScope, 'partyUuid' | 'privilege'>>) {
  mockUseStockManagementSession.mockReturnValue({
    privilegeScopes: scopes as Array<PrivilegeScope>,
    isLoading: false,
    error: undefined,
  });
}

const ItemsStepWithForm = ({
  stockOperationType,
  items = [{ uuid: 'line-uuid', stockItemUuid: 'item-uuid', quantity: 1 }],
  sourceUuid = 'source-party-uuid',
  onLaunchItemsForm,
}: {
  stockOperationType: StockOperationType;
  sourceUuid?: string;
  items?: StockOperationItemDtoSchema['stockOperationItems'];
  onLaunchItemsForm?: React.ComponentProps<typeof StockOperationItemsFormStep>['onLaunchItemsForm'];
}) => {
  const form = useForm<StockOperationItemDtoSchema>({
    defaultValues: {
      sourceUuid,
      destinationUuid: 'destination-party-uuid',
      stockOperationItems: items,
    } as StockOperationItemDtoSchema,
  });

  return (
    <FormProvider {...form}>
      <StockOperationItemsFormStep stockOperationType={stockOperationType} onLaunchItemsForm={onLaunchItemsForm} />
    </FormProvider>
  );
};

describe('StockOperationItemsFormStep', () => {
  beforeEach(() => {
    mockUseStockItemInventory.mockReturnValue({
      items: { results: [], total: [], links: [], totalCount: 0 },
      isLoading: false,
      error: undefined,
    });
    mockStockScopes([
      { partyUuid: 'source-party-uuid', privilege: APP_STOCKMANAGEMENT_STOCKITEMS },
      { partyUuid: 'destination-party-uuid', privilege: APP_STOCKMANAGEMENT_STOCKITEMS },
    ]);
  });

  it('waits for the source before adding items whose batch comes from it', () => {
    const { rerender } = render(<ItemsStepWithForm stockOperationType={disposalOperationTypeMock} sourceUuid="" />);

    expect(screen.getByRole('button', { name: 'Find items' })).toBeDisabled();
    expect(screen.getByText('Choose the location before adding items')).toBeInTheDocument();

    rerender(<ItemsStepWithForm stockOperationType={receiptOperationTypeMock} sourceUuid="" />);

    expect(screen.getByRole('button', { name: 'Find items' })).toBeEnabled();
    expect(screen.queryByText('Choose the location before adding items')).not.toBeInTheDocument();
  });

  it('lets items be added once the source is chosen', () => {
    render(<ItemsStepWithForm stockOperationType={disposalOperationTypeMock} />);

    expect(screen.getByRole('button', { name: 'Find items' })).toBeEnabled();
    expect(screen.queryByText('Choose the location before adding items')).not.toBeInTheDocument();
  });

  it.each([
    { name: 'stock issue', type: stockIssueOperationtypeMock, party: 'source-party-uuid' },
    { name: 'stock take', type: stockTakeOperationTypeMock, party: 'source-party-uuid' },
    // A requisition's source is the location asking for stock.
    { name: 'requisition', type: requisitionOperationTypeMock, party: 'source-party-uuid' },
    // A receipt's source is a supplier.
    { name: 'receipt', type: receiptOperationTypeMock, party: 'destination-party-uuid' },
  ])('shows stock availability for a $name at the party it draws from', ({ type, party }) => {
    render(<ItemsStepWithForm stockOperationType={type} />);

    expect(screen.getByText('Out of stock')).toBeInTheDocument();
    expect(mockUseStockItemInventory).toHaveBeenLastCalledWith(
      expect.objectContaining({ stockItemUuid: 'item-uuid', partyUuid: party, groupBy: 'LocationStockItem' }),
    );
  });

  it('includes expired stock at the source only when the operation allows expired batches', () => {
    const expiredStock: StockItemInventory = {
      partyUuid: 'source-party-uuid',
      partyName: 'Main Store',
      stockItemUuid: 'item-uuid',
      stockBatchUuid: 'expired-batch-uuid',
      batchNumber: 'EXPIRED',
      quantity: 796,
      quantityUoM: 'Tablet',
      quantityFactor: '1',
      expiration: new Date('2000-01-01'),
    };
    // The backend excludes this source's expired stock unless excludeExpired=false is sent.
    mockUseStockItemInventory.mockImplementation((filter) => {
      const results =
        filter.partyUuid === expiredStock.partyUuid && filter.excludeExpired === false ? [expiredStock] : [];
      return {
        items: { results, total: [], links: [], totalCount: results.length },
        isLoading: false,
        error: undefined,
      };
    });

    const disposalType = disposalOperationTypeMock;
    const { rerender } = render(<ItemsStepWithForm stockOperationType={disposalType} />);

    expect(screen.getByText('Available: 796 Tablet')).toBeInTheDocument();
    expect(screen.queryByText('Out of stock')).not.toBeInTheDocument();
    expect(mockUseStockItemInventory).toHaveBeenLastCalledWith(
      expect.objectContaining({
        stockItemUuid: 'item-uuid',
        partyUuid: 'source-party-uuid',
        groupBy: 'LocationStockItem',
        excludeExpired: false,
      }),
    );

    rerender(<ItemsStepWithForm stockOperationType={{ ...disposalType, allowExpiredBatchNumbers: false }} />);

    expect(screen.getByText('Out of stock')).toBeInTheDocument();
    expect(screen.queryByText(/Available:/)).not.toBeInTheDocument();
    expect(mockUseStockItemInventory.mock.lastCall[0].excludeExpired).toBeUndefined();
  });

  it("shows no availability when the user can't see stock at that party", () => {
    mockStockScopes([
      { partyUuid: 'source-party-uuid', privilege: TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE },
      { partyUuid: 'destination-party-uuid', privilege: APP_STOCKMANAGEMENT_STOCKITEMS },
    ]);

    render(<ItemsStepWithForm stockOperationType={stockIssueOperationtypeMock} />);

    expect(mockUseStockItemInventory).not.toHaveBeenCalled();
  });

  it('removes an item line when clicking Delete without launching the edit form', async () => {
    const user = userEvent.setup();
    const onLaunchItemsForm = vi.fn();
    render(
      <ItemsStepWithForm
        stockOperationType={requisitionOperationTypeMock}
        items={[
          { uuid: 'line-1', stockItemUuid: 'item-1', quantity: 10 },
          { uuid: 'line-2', stockItemUuid: 'item-2', quantity: 25 },
        ]}
        onLaunchItemsForm={onLaunchItemsForm}
      />,
    );

    expect(screen.getAllByRole('row').slice(1)).toHaveLength(2);
    expect(screen.getByRole('cell', { name: '10' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '25' })).toBeInTheDocument();

    const firstRow = screen.getAllByRole('row')[1];
    await user.click(within(firstRow).getByRole('button', { name: 'Delete' }));

    expect(onLaunchItemsForm).not.toHaveBeenCalled();
    expect(screen.getAllByRole('row').slice(1)).toHaveLength(1);
    expect(screen.queryByRole('cell', { name: '10' })).not.toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '25' })).toBeInTheDocument();

    const remainingRow = screen.getAllByRole('row')[1];
    await user.click(within(remainingRow).getByRole('button', { name: 'Edit' }));

    expect(onLaunchItemsForm).toHaveBeenCalledWith(expect.objectContaining({ uuid: 'line-2', quantity: 25 }));
  });
});
