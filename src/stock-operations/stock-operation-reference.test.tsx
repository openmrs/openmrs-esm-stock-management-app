import React from 'react';
import { vi, describe, it, expect } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import { type StockOperationDTO } from '../core/api/types/stockOperation/StockOperationDTO';
import { type StockOperationType } from '../core/api/types/stockOperation/StockOperationType';
import { useStockOperationTypes } from '../stock-lookups/stock-lookups.resource';
import { launchStockoperationAddOrEditWorkSpace } from './stock-operation.utils';
import { useStockOperationAndItems } from './stock-operations.resource';
import StockOperationReference from './stock-operation-reference.component';

vi.mock('../stock-lookups/stock-lookups.resource', () => ({
  useStockOperationTypes: vi.fn(),
}));

vi.mock('./stock-operation.utils', () => ({
  launchStockoperationAddOrEditWorkSpace: vi.fn(),
}));

vi.mock('./stock-operations.resource', () => ({
  useStockOperationAndItems: vi.fn(),
}));

const adjustmentType = { operationType: 'adjustment', name: 'Adjustment' } as StockOperationType;
const receiptType = { operationType: 'receipt', name: 'Receipt' } as StockOperationType;
const stockOperation = {
  uuid: 'operation-uuid',
  operationNumber: 'RCPT-0001',
  operationType: 'receipt',
} as StockOperationDTO;

describe('StockOperationReference', () => {
  it('opens Receipt when Adjustment is first and operation types have no UUIDs', async () => {
    const user = userEvent.setup();
    vi.mocked(useStockOperationTypes).mockReturnValue({
      types: { results: [adjustmentType, receiptType] },
      isLoading: false,
      error: null,
    } as ReturnType<typeof useStockOperationTypes>);
    vi.mocked(useStockOperationAndItems).mockReturnValue({ items: stockOperation, isLoading: false, error: null });
    render(<StockOperationReference operationUuid="operation-uuid" operationNumber="RCPT-0001" />);

    await user.click(screen.getByText('RCPT-0001'));

    expect(launchStockoperationAddOrEditWorkSpace).toHaveBeenCalledWith(receiptType, stockOperation, undefined);
  });
});
