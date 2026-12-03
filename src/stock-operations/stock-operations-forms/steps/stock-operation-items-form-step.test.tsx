import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form';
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
vi.mock('../input-components/stock-item-search.component', () => ({ default: () => null }));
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

const ItemsStepWithForm = ({ stockOperationType }: { stockOperationType: StockOperationType }) => {
  const form = useForm<StockOperationItemDtoSchema>({
    defaultValues: {
      sourceUuid: 'source-party-uuid',
      destinationUuid: 'destination-party-uuid',
      stockOperationItems: [{ uuid: 'line-uuid', stockItemUuid: 'item-uuid', quantity: 1 }],
    } as StockOperationItemDtoSchema,
  });

  return (
    <FormProvider {...form}>
      <StockOperationItemsFormStep stockOperationType={stockOperationType} />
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
});

describe('StockOperationItemsFormStep line actions', () => {
  const lines = [
    { uuid: 'item-1-uuid', stockItemUuid: 'stock-item-a', quantity: 10, stockItemPackagingUOMUuid: 'uom-1' },
    { uuid: 'new-item-2', stockItemUuid: 'stock-item-b', quantity: 20, stockItemPackagingUOMUuid: 'uom-1' },
    { uuid: 'item-3-uuid', stockItemUuid: 'stock-item-c', quantity: 30, stockItemPackagingUOMUuid: 'uom-1' },
  ];
  let formRef: UseFormReturn<StockOperationItemDtoSchema>;

  const Wrapper = ({ onLaunchItemsForm }: { onLaunchItemsForm: () => void }) => {
    const form = useForm<StockOperationItemDtoSchema>({
      defaultValues: { stockOperationItems: lines } as unknown as StockOperationItemDtoSchema,
    });
    formRef = form;
    return (
      <FormProvider {...form}>
        <StockOperationItemsFormStep
          stockOperationType={requisitionOperationTypeMock}
          onLaunchItemsForm={onLaunchItemsForm}
        />
      </FormProvider>
    );
  };

  const getRow = (stockItemUuid: string) =>
    screen.getAllByRole('row').find((row) => within(row).queryByText(stockItemUuid));

  beforeEach(() => {
    mockUseStockItemInventory.mockReturnValue({
      items: { results: [], total: [], links: [], totalCount: 0 },
      isLoading: false,
      error: undefined,
    } as ReturnType<typeof useStockItemInventory>);
    mockStockScopes([]);
  });

  it('removes only the clicked line when Delete is pressed', async () => {
    const user = userEvent.setup();
    const onLaunchItemsForm = vi.fn();
    render(<Wrapper onLaunchItemsForm={onLaunchItemsForm} />);

    await user.click(within(getRow('stock-item-b')).getByLabelText('Delete'));

    expect(screen.queryByText('stock-item-b')).not.toBeInTheDocument();
    expect(screen.getByText('stock-item-a')).toBeInTheDocument();
    expect(screen.getByText('stock-item-c')).toBeInTheDocument();
    expect(formRef.getValues('stockOperationItems').map((item) => item.uuid)).toEqual(['item-1-uuid', 'item-3-uuid']);
    expect(onLaunchItemsForm).not.toHaveBeenCalled();
  });

  it('opens the item form for the clicked line when Edit is pressed', async () => {
    const user = userEvent.setup();
    const onLaunchItemsForm = vi.fn();
    render(<Wrapper onLaunchItemsForm={onLaunchItemsForm} />);

    await user.click(within(getRow('stock-item-c')).getByLabelText('Edit'));

    expect(onLaunchItemsForm).toHaveBeenCalledTimes(1);
    expect(onLaunchItemsForm).toHaveBeenCalledWith(expect.objectContaining({ uuid: 'item-3-uuid' }));
    expect(formRef.getValues('stockOperationItems')).toHaveLength(3);
  });
});
