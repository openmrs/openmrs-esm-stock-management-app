import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import {
  adjustmentOpeationTypeMock,
  disposalOperationTypeMock,
  receiptOperationTypeMock,
  stockIssueOperationtypeMock,
  stockTakeOperationTypeMock,
} from '@mocks';
import { type StockOperationType } from '../../../core/api/types/stockOperation/StockOperationType';
import { type BaseStockOperationItemFormData } from '../../validation-schema';
import StockItemForm from './stock-item-form.workspace';

vi.mock('../input-components/batch-no-selector.component', () => ({
  default: ({ partyUuid, includeEmptyBatches }: { partyUuid?: string; includeEmptyBatches?: boolean }) => (
    <span>
      Batches at {partyUuid}
      {includeEmptyBatches ? ', including empty ones' : ''}
    </span>
  ),
}));
vi.mock('../input-components/quantity-uom-selector.component', () => ({ default: () => null }));
vi.mock('../../../stock-items/stock-items.resource', () => ({
  useStockItem: vi.fn().mockReturnValue({ item: undefined }),
}));

const stockOperationItem = { uuid: 'line-uuid', stockItemUuid: 'item-uuid' } as BaseStockOperationItemFormData;

function renderItemForm(stockOperationType: object) {
  render(
    <StockItemForm
      stockOperationType={stockOperationType as unknown as StockOperationType}
      stockOperationItem={stockOperationItem}
      sourcePartyUuid="source-party-uuid"
    />,
  );
}

describe('StockItemForm batch picker', () => {
  it.each([
    { name: 'stock take', type: stockTakeOperationTypeMock },
    { name: 'adjustment', type: adjustmentOpeationTypeMock },
  ])('lets a $name pick batches with no stock at the source', ({ type }) => {
    renderItemForm(type);

    expect(screen.getByText('Batches at source-party-uuid, including empty ones')).toBeInTheDocument();
  });

  it.each([
    { name: 'stock issue', type: stockIssueOperationtypeMock },
    { name: 'disposal', type: disposalOperationTypeMock },
  ])('only offers a $name batches with stock at the source', ({ type }) => {
    renderItemForm(type);

    expect(screen.getByText('Batches at source-party-uuid')).toBeInTheDocument();
  });
});

describe('StockItemForm quantity', () => {
  it.each([
    { name: 'stock issue', type: stockIssueOperationtypeMock },
    { name: 'adjustment', type: adjustmentOpeationTypeMock },
  ])('leaves a new $name line quantity empty and asks for it on save', async ({ type }) => {
    const user = userEvent.setup();
    renderItemForm(type);

    const quantity = screen.getByRole('spinbutton', { name: 'Quantity' });
    expect(quantity).toHaveValue(null);

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(quantity).toHaveAccessibleDescription('Required');
    expect(screen.queryByText(/received nan/i)).not.toBeInTheDocument();
  });

  it('asks for the quantity when it is typed and then cleared on an adjustment line', async () => {
    const user = userEvent.setup();
    renderItemForm(adjustmentOpeationTypeMock);

    const quantity = screen.getByRole('spinbutton', { name: 'Quantity' });
    await user.type(quantity, '5');
    await user.clear(quantity);
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(quantity).toHaveAccessibleDescription('Required');
  });

  it('marks purchase price as optional and omits duplicate batch and price placeholders', () => {
    renderItemForm(receiptOperationTypeMock);

    expect(screen.getByRole('textbox', { name: 'Batch number' })).not.toHaveAttribute('placeholder');
    expect(screen.getByRole('textbox', { name: 'Purchase Price (optional)' })).not.toHaveAttribute('placeholder');
  });
});
