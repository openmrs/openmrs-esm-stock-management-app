import React from 'react';
import { vi, describe, it, expect } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import { type StockOperationDTO } from '../../core/api/types/stockOperation/StockOperationDTO';
import { type StockOperationType } from '../../core/api/types/stockOperation/StockOperationType';
import { useStockOperationTypes } from '../../stock-lookups/stock-lookups.resource';
import { launchStockoperationAddOrEditWorkSpace } from '../stock-operation.utils';
import { useStockOperationAndItems } from '../stock-operations.resource';
import StockOperationRelatedLink from './stock-operation-related-link.component';

vi.mock('../../stock-lookups/stock-lookups.resource', () => ({
  useStockOperationTypes: vi.fn(),
}));

vi.mock('../stock-operation.utils', () => ({
  launchStockoperationAddOrEditWorkSpace: vi.fn(),
}));

vi.mock('../stock-operations.resource', () => ({
  useStockOperationAndItems: vi.fn(),
}));

const requisitionType = { operationType: 'requisition', name: 'Requisition' } as StockOperationType;
const stockIssueType = { operationType: 'stockissue', name: 'Stock Issue' } as StockOperationType;
const stockIssue = {
  uuid: 'issue-uuid',
  operationNumber: 'ISS-0001',
  operationType: 'stockissue',
  requisitionStockOperationUuid: 'requisition-uuid',
} as StockOperationDTO;

describe('StockOperationRelatedLink', () => {
  it('opens Stock Issue when Requisition is first and operation types have no UUIDs', async () => {
    const user = userEvent.setup();
    vi.mocked(useStockOperationTypes).mockReturnValue({
      types: { results: [requisitionType, stockIssueType] },
      isLoading: false,
      error: null,
    } as ReturnType<typeof useStockOperationTypes>);
    vi.mocked(useStockOperationAndItems).mockReturnValue({ items: stockIssue, isLoading: false, error: null });
    render(<StockOperationRelatedLink stockOperationUuid="issue-uuid" operationNumber="ISS-0001" />);

    await user.click(screen.getByText('ISS-0001'));

    expect(launchStockoperationAddOrEditWorkSpace).toHaveBeenCalledWith(stockIssueType, stockIssue, 'requisition-uuid');
  });
});
