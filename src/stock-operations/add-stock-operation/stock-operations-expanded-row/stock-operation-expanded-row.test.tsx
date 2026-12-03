import React from 'react';
import { vi, describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { type StockOperationDTO } from '../../../core/api/types/stockOperation/StockOperationDTO';
import { type StockOperationType } from '../../../core/api/types/stockOperation/StockOperationType';
import { useStockOperationTypes } from '../../../stock-lookups/stock-lookups.resource';
import StockOperationExpandedRow from './stock-operation-expanded-row.component';

vi.mock('../../../stock-lookups/stock-lookups.resource', () => ({
  useStockOperationTypes: vi.fn(),
}));

vi.mock('../../stock-operation-actions.component', () => ({
  default: ({ stockOperationType }) => <span>Actions for {stockOperationType.name}</span>,
}));

vi.mock('../../stock-operation-links.component', () => ({
  default: ({ stockOperationType }) => <span>Links for {stockOperationType.name}</span>,
}));

vi.mock('./stock-items-table', () => ({
  default: () => null,
}));

const adjustmentType = { operationType: 'adjustment', name: 'Adjustment' } as StockOperationType;
const receiptType = { operationType: 'receipt', name: 'Receipt' } as StockOperationType;
const receipt = {
  uuid: 'operation-uuid',
  operationNumber: 'RCPT-0001',
  operationType: 'receipt',
  status: 'NEW',
  stockOperationItems: [],
} as StockOperationDTO;

describe('StockOperationExpandedRow', () => {
  it("shows the actions and related transactions for the operation's own type", () => {
    vi.mocked(useStockOperationTypes).mockReturnValue({
      types: { results: [adjustmentType, receiptType] },
      isLoading: false,
      error: null,
    } as ReturnType<typeof useStockOperationTypes>);
    render(<StockOperationExpandedRow model={receipt} />);

    expect(screen.getByText('Actions for Receipt')).toBeInTheDocument();
    expect(screen.getByText('Links for Receipt')).toBeInTheDocument();
  });
});
