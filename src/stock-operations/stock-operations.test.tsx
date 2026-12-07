import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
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

describe('StockOperationsComponent', () => {
  it('renders a loading skeleton while the stock management session is loading', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: undefined,
      isLoading: true,
      error: undefined,
    });

    render(<StockOperationsComponent />);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.queryByTestId('stock-operations-table')).not.toBeInTheDocument();
    expect(screen.queryByText('No store scope assigned')).not.toBeInTheDocument();
  });

  it('renders the no-store-scope empty state instead of the table when privilegeScopes is empty', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: [],
      isLoading: false,
      error: undefined,
    });

    render(<StockOperationsComponent />);

    expect(screen.getByText('No store scope assigned')).toBeInTheDocument();
    expect(screen.queryByTestId('stock-operations-table')).not.toBeInTheDocument();
  });

  it('renders the operations table when the user has at least one privilege scope', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: [{ privilege: 'Task: stockmanagement.stockoperations.mutate' } as PrivilegeScope],
      isLoading: false,
      error: undefined,
    });

    render(<StockOperationsComponent />);

    expect(screen.getByTestId('stock-operations-table')).toBeInTheDocument();
    expect(screen.queryByText('No store scope assigned')).not.toBeInTheDocument();
  });

  it('falls through to the operations table instead of claiming no scope when the session request fails', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: undefined,
      isLoading: false,
      error: new Error('Network error'),
    });

    render(<StockOperationsComponent />);

    expect(screen.getByTestId('stock-operations-table')).toBeInTheDocument();
    expect(screen.queryByText('No store scope assigned')).not.toBeInTheDocument();
  });
});
