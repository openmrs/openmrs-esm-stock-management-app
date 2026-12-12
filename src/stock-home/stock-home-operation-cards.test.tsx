import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { launchWorkspace2 } from '@openmrs/esm-framework';
import { type StockOperationDTO } from '../core/api/types/stockOperation/StockOperationDTO';
import { getStockOperation, useStockOperationAndItems } from '../stock-operations/stock-operations.resource';
import StockHomeIssuingCard from './stock-home-issuing-card.component';
import StockHomeReceivingCard from './stock-home-receiving-card.component';
import { useStockIssuing } from './stock-home-issuing.resource';
import { useStockReceiving } from './stock-home-receiving.resource';

// These tests cover a user who can read every Overview figure
vi.mock('./useOverviewReadScopes', () => ({
  stockManagementSessionUrl: '/ws/rest/v1/stockmanagement/session',
  useOverviewReadScopes: () => ({
    canReadInventory: true,
    canReadReceipts: true,
    canReadIssues: true,
    canReadDisposals: true,
    isLoading: false,
    error: undefined,
  }),
}));
vi.mock('../stock-operations/stock-operations.resource', () => ({
  getStockOperation: vi.fn(),
  useStockOperations: vi.fn(),
  useStockOperationAndItems: vi.fn(),
}));
vi.mock('./stock-home-issuing.resource', () => ({ useStockIssuing: vi.fn() }));
vi.mock('./stock-home-receiving.resource', () => ({ useStockReceiving: vi.fn() }));
vi.mock('../stock-lookups/stock-lookups.resource', () => ({
  useStockOperationTypes: () => ({
    isLoading: false,
    error: null,
    types: {
      results: [
        { name: 'Receipt', operationType: 'receipt' },
        { name: 'Stock Issue', operationType: 'stockissue' },
      ],
    },
  }),
}));

const statuses = ['NEW', 'SUBMITTED', 'RETURNED', 'DISPATCHED', 'COMPLETED', 'CANCELLED', 'REJECTED'];
const operationsOfType = (operationType: string, prefix: string) =>
  statuses.map(
    (status, index) =>
      ({
        uuid: `${prefix}-${status}`,
        operationNumber: `${prefix}-000${index + 1}`,
        operationType,
        status,
        sourceName: 'Main Store',
        destinationName: 'Main Pharmacy',
        stockOperationItems: [{ stockItemName: `Item of ${status}`, stockItemPackagingUOMName: 'Tablet', quantity: 5 }],
      } as unknown as StockOperationDTO),
  );
const operations = [...operationsOfType('receipt', 'RCPT'), ...operationsOfType('stockissue', 'SIS')];

describe('Overview Receiving and Issuing cards', () => {
  beforeEach(() => {
    vi.mocked(useStockReceiving).mockReturnValue({
      items: operations.filter((operation) => operation.operationType === 'receipt'),
      isLoading: false,
      error: null,
    } as never);
    vi.mocked(useStockIssuing).mockReturnValue({
      items: operations.filter((operation) => operation.operationType === 'stockissue'),
      isLoading: false,
      error: null,
    } as never);
    vi.mocked(useStockOperationAndItems).mockImplementation(
      (uuid) =>
        ({ items: uuid ? operations.find((o) => o.uuid === uuid) : undefined, isLoading: false, error: null } as never),
    );
    vi.mocked(getStockOperation).mockImplementation(async (uuid) => {
      const operation = operations.find((o) => o.uuid === uuid);
      return {
        data:
          operation?.operationType === 'stockissue'
            ? { ...operation, requisitionStockOperationUuid: 'req-uuid' }
            : operation,
      } as never;
    });
  });

  it.each([
    ['Receiving', StockHomeReceivingCard, 'RCPT-0002', 'RCPT-SUBMITTED', undefined],
    ['Issuing', StockHomeIssuingCard, 'SIS-0004', 'SIS-DISPATCHED', 'req-uuid'],
  ])(
    'opens an operation from the %s card by its number',
    async (_, Card, operationNumber, uuid, expectedRequisitionUuid) => {
      const user = userEvent.setup();
      render(<Card />);

      await user.click(screen.getByRole('button', { name: operationNumber }));

      expect(launchWorkspace2).toHaveBeenCalledWith(
        'stock-operation-form-workspace',
        expect.objectContaining({
          stockOperation: expect.objectContaining({ uuid }),
          stockRequisitionUuid: expectedRequisitionUuid,
        }),
      );
    },
  );
});
