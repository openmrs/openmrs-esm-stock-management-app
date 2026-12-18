import React from 'react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useConfig, useSession } from '@openmrs/esm-framework';
import {
  mockWorkspace2Props,
  receiptOperationTypeMock,
  returnOperationTypeMock,
  stockIssueOperationtypeMock,
} from '@mocks';
import { useStockOperations } from '../stock-operations.resource';
import { useStockOperationTypes } from '../../stock-lookups/stock-lookups.resource';
import useParties from './hooks/useParties';
import StockOperationForm from './stock-operation-form.component';

const mockUseParties = vi.mocked(useParties);
const mockUseStockOperationTypes = vi.mocked(useStockOperationTypes);
const mockUseStockOperations = vi.mocked(useStockOperations);
const mockUseConfig = vi.mocked(useConfig);
const mockUseSession = vi.mocked(useSession);

vi.mock('../../stock-lookups/stock-lookups.resource', () => ({
  useStockOperationTypes: vi.fn(),
  useUsers: vi.fn().mockReturnValue({ items: { results: [] }, isLoading: false }),
  useUser: vi.fn().mockReturnValue({ data: { display: 'Test User' }, isLoading: false, error: null }),
  useStockManagementSession: vi.fn().mockReturnValue({ privilegeScopes: [], isLoading: false, error: undefined }),
}));

vi.mock('../stock-operations.resource', () => ({
  operationStatusColor: vi.fn(() => 'some-color'),
  getStockOperationLinks: vi.fn(),
  useStockOperations: vi.fn().mockReturnValue({
    items: { results: [] },
    isLoading: false,
    error: null,
  }),
  useStockOperation: vi.fn().mockReturnValue({
    items: undefined,
    isLoading: false,
    error: null,
  }),
  useStockOperationAndItems: vi.fn().mockReturnValue({
    items: undefined,
    isLoading: false,
    error: null,
  }),
}));

vi.mock('../../stock-items/stock-items.resource', () => ({
  useStockItem: vi.fn(),
  useStockItems: vi.fn().mockReturnValue({
    isLoading: false,
    error: null,
    items: {},
  }),
}));

vi.mock('./hooks/useFilterableStockItems', () => ({
  useFilterableStockItems: vi.fn().mockReturnValue({
    stockItemsList: [],
    setLimit: vi.fn(),
    setRepresentation: vi.fn(),
    setSearchString: vi.fn(),
    isLoading: false,
  }),
}));

vi.mock('./hooks/useParties', () => ({ default: vi.fn() }));

vi.mock('react-hook-form', () => ({
  useForm: vi.fn().mockReturnValue({
    watch: vi.fn(),
    formState: {
      errors: {},
    },
    resetField: vi.fn(),
    getValues: vi.fn(),
    setValue: vi.fn(),
    handleSubmit: vi.fn(),
    trigger: vi.fn().mockReturnValue(true),
  }),
  useFormContext: vi.fn().mockReturnValue({
    watch: vi.fn(),
    formState: {
      errors: {},
    },
    resetField: vi.fn(),
    getValues: vi.fn(),
    setValue: vi.fn(),
    handleSubmit: vi.fn(),
    trigger: vi.fn().mockReturnValue(true),
  }),
  Controller: ({ render }) => render({ field: {}, fieldState: {} }),
  FormProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../../stock-items/add-stock-item/batch-information/batch-information.resource', () => ({
  useStockItemBatchInformationHook: vi.fn().mockReturnValue({
    items: [],
    totalCount: 0,
    currentPage: 1,
    currentPageSize: 10,
    setCurrentPage: vi.fn(),
    setPageSize: vi.fn(),
    pageSizes: [],
    isLoading: false,
    error: undefined,
    setSearchString: vi.fn(),
    setStockItemUuid: vi.fn(),
    setLocationUuid: vi.fn(),
    setPartyUuid: vi.fn(),
    setStockBatchUuid: vi.fn(),
  }),
}));

describe('Stock operation form actions', () => {
  beforeEach(() => {
    mockUseStockOperationTypes.mockReturnValue({
      types: { results: [], links: [], totalCount: 0 },
      isLoading: false,
      error: null,
    });

    mockUseStockOperations.mockReturnValue({
      items: { results: [], links: [], totalCount: 0 },
      isLoading: false,
      error: null,
    });

    mockUseConfig.mockReturnValue({ autoPopulateResponsiblePerson: true });

    mockUseParties.mockReturnValue({
      destinationParties: [],
      sourceParties: [],
      isLoading: false,
      error: undefined,
      sourceTags: [],
      destinationTags: [],
      parties: [],
      mutate: vi.fn(),
      sourcePartiesFilter: () => true,
      destinationPartiesFilter: () => true,
    });

    mockUseSession.mockReturnValue({
      authenticated: true,
      sessionId: 'test-session-id',
      user: {
        uuid: 'test-user-uuid',
        display: 'Test User',
        username: 'testuser',
        systemId: 'test-system-id',
        userProperties: {},
        person: { uuid: 'test-person-uuid' },
        privileges: [],
        roles: [],
        retired: false,
        links: [],
        locale: 'en',
        allowedLocales: ['en'],
      },
      sessionLocation: {
        uuid: 'test-location-uuid',
        display: 'Test Location',
        links: [],
      },
    });
  });

  it('shows the actions in a bar without an approval question', () => {
    render(<StockOperationForm {...mockWorkspace2Props({ stockOperationType: receiptOperationTypeMock as any })} />);

    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^save$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /submit for review/i })).toBeInTheDocument();
  });

  it('shows Complete for a receipt', () => {
    render(<StockOperationForm {...mockWorkspace2Props({ stockOperationType: receiptOperationTypeMock as any })} />);

    expect(screen.getByTestId('complete-button')).toBeInTheDocument();
    expect(screen.queryByTestId('dipatch-button')).not.toBeInTheDocument();
  });

  it('shows Dispatch for a return', () => {
    render(<StockOperationForm {...mockWorkspace2Props({ stockOperationType: returnOperationTypeMock as any })} />);

    expect(screen.getByTestId('dipatch-button')).toBeInTheDocument();
    expect(screen.queryByTestId('complete-button')).not.toBeInTheDocument();
  });

  it('shows Dispatch for a stock issue', () => {
    render(<StockOperationForm {...mockWorkspace2Props({ stockOperationType: stockIssueOperationtypeMock as any })} />);

    expect(screen.getByTestId('dipatch-button')).toBeInTheDocument();
    expect(screen.queryByTestId('complete-button')).not.toBeInTheDocument();
  });
});
