import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { type Session, useSession, userHasAccess } from '@openmrs/esm-framework';
import {
  APP_STOCKMANAGEMENT_STOCKITEMS,
  APP_STOCKMANAGEMENT_STOCKOPERATIONS,
  TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE,
} from '../constants';
import { type PrivilegeScope } from '../core/api/types/identity/PriviledgeScope';
import { useStockManagementSession } from '../stock-lookups/stock-lookups.resource';
import StockOperationsComponent from './stock-operations.component';

vi.mock('../stock-lookups/stock-lookups.resource', () => ({
  useStockManagementSession: vi.fn(),
}));

vi.mock('./stock-operations-table.component', () => ({
  default: () => <div data-testid="stock-operations-table">Operations Table</div>,
}));

const mockUseStockManagementSession = vi.mocked(useStockManagementSession);
const mockUseSession = vi.mocked(useSession);
const mockUserHasAccess = vi.mocked(userHasAccess);

describe('StockOperationsComponent', () => {
  beforeEach(() => {
    mockUseSession.mockReturnValue({ user: { uuid: 'user-1' } } as Session);
    mockUserHasAccess.mockImplementation((privilege) => privilege === APP_STOCKMANAGEMENT_STOCKOPERATIONS);
  });

  it('renders a loading skeleton while the stock management session is loading', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: undefined,
      isLoading: true,
      error: undefined,
    });

    render(<StockOperationsComponent />);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.queryByTestId('stock-operations-table')).not.toBeInTheDocument();
    expect(screen.queryByText('No store scope for stock operations')).not.toBeInTheDocument();
  });

  it('renders the operations heading and no-store-scope empty state when privilegeScopes is empty', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: [],
      isLoading: false,
      error: undefined,
    });

    render(<StockOperationsComponent />);

    expect(screen.getByRole('heading', { name: 'Stock operations to track movement of stock.' })).toBeInTheDocument();
    expect(screen.getByText('No store scope for stock operations')).toBeInTheDocument();
    expect(screen.queryByTestId('stock-operations-table')).not.toBeInTheDocument();
  });

  it('renders the no-store-scope empty state when the user only has inventory scopes', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: [{ privilege: APP_STOCKMANAGEMENT_STOCKITEMS } as PrivilegeScope],
      isLoading: false,
      error: undefined,
    });

    render(<StockOperationsComponent />);

    expect(screen.getByText('No store scope for stock operations')).toBeInTheDocument();
    expect(screen.queryByTestId('stock-operations-table')).not.toBeInTheDocument();
  });

  it('preserves the operations table for a scoped read-only user', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: [{ privilege: APP_STOCKMANAGEMENT_STOCKOPERATIONS } as PrivilegeScope],
      isLoading: false,
      error: undefined,
    });

    render(<StockOperationsComponent />);

    expect(screen.getByTestId('stock-operations-table')).toBeInTheDocument();
    expect(screen.queryByText('No store scope for stock operations')).not.toBeInTheDocument();
  });

  it('preserves the operations table for a user whose only operations scope grants mutate', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: [{ privilege: TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE } as PrivilegeScope],
      isLoading: false,
      error: undefined,
    });

    render(<StockOperationsComponent />);

    expect(screen.getByTestId('stock-operations-table')).toBeInTheDocument();
    expect(screen.queryByText('No store scope for stock operations')).not.toBeInTheDocument();
  });

  it('preserves the operations table error path when the user lacks the global operations view privilege', () => {
    mockUserHasAccess.mockReturnValue(false);
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: [],
      isLoading: false,
      error: undefined,
    });

    render(<StockOperationsComponent />);

    expect(screen.getByTestId('stock-operations-table')).toBeInTheDocument();
    expect(screen.queryByText('No store scope for stock operations')).not.toBeInTheDocument();
  });

  it('renders the operations table instead of the skeleton while loading when the user lacks the global operations view privilege', () => {
    mockUserHasAccess.mockReturnValue(false);
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: undefined,
      isLoading: true,
      error: undefined,
    });

    render(<StockOperationsComponent />);

    expect(screen.getByTestId('stock-operations-table')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('falls through to the operations table instead of claiming no scope when the session request fails', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: undefined,
      isLoading: false,
      error: new Error('Network error'),
    });

    render(<StockOperationsComponent />);

    expect(screen.getByTestId('stock-operations-table')).toBeInTheDocument();
    expect(screen.queryByText('No store scope for stock operations')).not.toBeInTheDocument();
  });
});
