import React from 'react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import { showSnackbar } from '@openmrs/esm-framework';
import { type StockOperationDTO } from '../../core/api/types/stockOperation/StockOperationDTO';
import { type StockOperationType } from '../../core/api/types/stockOperation/StockOperationType';
import { useStockOperationTypes } from '../../stock-lookups/stock-lookups.resource';
import { launchStockoperationAddOrEditWorkSpace } from '../stock-operation.utils';
import { getStockOperation, useStockOperationAndItems } from '../stock-operations.resource';
import useFilteredOperationTypesByRoles from '../stock-operations-forms/hooks/useFilteredOperationTypesByRoles';
import EditStockOperationActionMenu from './edit-stock-operation-action-menu.component';

vi.mock('../stock-operation.utils', () => ({
  launchStockoperationAddOrEditWorkSpace: vi.fn(),
}));

vi.mock('../stock-operations.resource', () => ({
  getStockOperation: vi.fn(),
  useStockOperationAndItems: vi.fn(),
}));

vi.mock('../stock-operations-forms/hooks/useFilteredOperationTypesByRoles', () => ({
  default: vi.fn(),
}));

vi.mock('../../stock-lookups/stock-lookups.resource', () => ({
  useStockOperationTypes: vi.fn(),
}));

const mockGetStockOperation = vi.mocked(getStockOperation);
const mockUseStockOperationAndItems = vi.mocked(useStockOperationAndItems);
const mockUseFilteredOperationTypesByRoles = vi.mocked(useFilteredOperationTypesByRoles);
const mockUseStockOperationTypes = vi.mocked(useStockOperationTypes);
const mockLaunchWorkspace = vi.mocked(launchStockoperationAddOrEditWorkSpace);
const mockShowSnackbar = vi.mocked(showSnackbar);

const receiptType = {
  uuid: 'receipt-type-uuid',
  operationType: 'receipt',
  name: 'Receipt',
} as unknown as StockOperationType;
const stockOperation = {
  uuid: 'operation-uuid',
  operationNumber: 'RCPT-0001',
  operationType: 'receipt',
  operationTypeUuid: 'receipt-type-uuid',
} as unknown as StockOperationDTO;

describe('EditStockOperationActionMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseFilteredOperationTypesByRoles.mockReturnValue({
      operationTypes: [receiptType],
      isLoading: false,
      error: null,
    });
    mockUseStockOperationTypes.mockReturnValue({
      types: { results: [receiptType] },
      isLoading: false,
      error: undefined,
    } as never);
    mockUseStockOperationAndItems.mockReturnValue({
      items: stockOperation,
      isLoading: false,
      error: null,
    });
  });

  it('gives the icon-only edit button an accessible name', async () => {
    const user = userEvent.setup();
    render(<EditStockOperationActionMenu stockOperation={stockOperation} showIcon showprops={false} />);

    await user.click(screen.getByRole('button', { name: /edit stock operation/i }));

    expect(mockLaunchWorkspace).toHaveBeenCalledWith(receiptType, stockOperation, undefined);
  });

  it('names the operation number button by its number', () => {
    render(<EditStockOperationActionMenu stockOperation={stockOperation} showIcon={false} showprops />);

    expect(screen.getByRole('button', { name: 'RCPT-0001' })).toBeInTheDocument();
  });

  it('opens Receipt when Adjustment is first and operation types have no UUIDs', async () => {
    const adjustmentType = { operationType: 'adjustment', name: 'Adjustment' } as StockOperationType;
    mockUseFilteredOperationTypesByRoles.mockReturnValue({
      operationTypes: [adjustmentType, receiptType],
      isLoading: false,
      error: null,
    });
    render(<EditStockOperationActionMenu stockOperation={stockOperation} />);

    await userEvent.click(screen.getByRole('button', { name: 'RCPT-0001' }));

    expect(mockLaunchWorkspace).toHaveBeenCalledWith(receiptType, stockOperation, undefined);
  });

  it('fetches the full operation on click when skipFetch is enabled', async () => {
    const user = userEvent.setup();
    const issueType = {
      uuid: 'issue-type-uuid',
      operationType: 'stockissue',
      name: 'Stock Issue',
    } as unknown as StockOperationType;
    const listIssue = {
      uuid: 'issue-uuid',
      operationNumber: 'SIS-0001',
      operationType: 'stockissue',
      operationTypeUuid: 'issue-type-uuid',
    } as unknown as StockOperationDTO;
    const fullIssue = {
      ...listIssue,
      requisitionStockOperationUuid: 'req-uuid',
    } as StockOperationDTO;

    mockUseFilteredOperationTypesByRoles.mockReturnValue({
      operationTypes: [issueType],
      isLoading: false,
      error: null,
    });
    mockUseStockOperationAndItems.mockReturnValue({
      items: undefined,
      isLoading: false,
      error: null,
    });
    mockGetStockOperation.mockResolvedValue({ data: fullIssue } as never);

    render(<EditStockOperationActionMenu stockOperation={listIssue} skipFetch />);

    await user.click(screen.getByRole('button', { name: 'SIS-0001' }));

    expect(mockGetStockOperation).toHaveBeenCalledWith('issue-uuid');
    expect(mockLaunchWorkspace).toHaveBeenCalledWith(issueType, fullIssue, 'req-uuid');
  });

  it('falls back to unfiltered operation types when role-scoped types are empty and guards missing types', async () => {
    const user = userEvent.setup();
    mockUseFilteredOperationTypesByRoles.mockReturnValue({
      operationTypes: [],
      isLoading: false,
      error: null,
    });

    const { rerender } = render(<EditStockOperationActionMenu stockOperation={stockOperation} />);

    await user.click(screen.getByRole('button', { name: 'RCPT-0001' }));
    expect(mockLaunchWorkspace).toHaveBeenCalledWith(receiptType, stockOperation, undefined);

    mockLaunchWorkspace.mockClear();
    mockUseStockOperationTypes.mockReturnValue({
      types: { results: [] },
      isLoading: false,
      error: undefined,
    } as never);

    rerender(<EditStockOperationActionMenu stockOperation={stockOperation} />);

    await user.click(screen.getByRole('button', { name: 'RCPT-0001' }));
    expect(mockLaunchWorkspace).not.toHaveBeenCalled();
    expect(mockShowSnackbar).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'error',
        title: 'Error loading stock operation',
      }),
    );
  });
});
