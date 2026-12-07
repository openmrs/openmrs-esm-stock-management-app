import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { type PrivilegeScope } from '../core/api/types/identity/PriviledgeScope';
import { useStockManagementSession } from '../stock-lookups/stock-lookups.resource';
import StockHomeLandingPage from './stock-home-landing-page-component';

vi.mock('../stock-lookups/stock-lookups.resource', () => ({
  useStockManagementSession: vi.fn(),
}));

vi.mock('./stock-home-metrics.component', () => ({
  default: () => <div data-testid="stock-home-metrics">Metrics</div>,
}));

vi.mock('./stock-home-detail-cards.component', () => ({
  default: () => <div data-testid="stock-home-detail-cards">Detail Cards</div>,
}));

const mockUseStockManagementSession = vi.mocked(useStockManagementSession);

describe('StockHomeLandingPage', () => {
  it('shows the no-store-scope banner alongside overview metrics and cards when privilegeScopes is empty', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: [],
      isLoading: false,
      error: undefined,
    });

    render(<StockHomeLandingPage />);

    expect(screen.getByText('No store scope assigned')).toBeInTheDocument();
    expect(screen.getByTestId('stock-home-metrics')).toBeInTheDocument();
    expect(screen.getByTestId('stock-home-detail-cards')).toBeInTheDocument();
  });

  it('hides the banner when the user has at least one privilege scope', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: [{ privilege: 'Task: stockmanagement.stockoperations.mutate' } as PrivilegeScope],
      isLoading: false,
      error: undefined,
    });

    render(<StockHomeLandingPage />);

    expect(screen.queryByText('No store scope assigned')).not.toBeInTheDocument();
    expect(screen.getByTestId('stock-home-metrics')).toBeInTheDocument();
    expect(screen.getByTestId('stock-home-detail-cards')).toBeInTheDocument();
  });

  it('does not show the banner while loading or when the session request fails', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: undefined,
      isLoading: true,
      error: undefined,
    });

    const { rerender } = render(<StockHomeLandingPage />);
    expect(screen.queryByText('No store scope assigned')).not.toBeInTheDocument();

    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: undefined,
      isLoading: false,
      error: new Error('Service Unavailable'),
    });

    rerender(<StockHomeLandingPage />);
    expect(screen.queryByText('No store scope assigned')).not.toBeInTheDocument();
  });
});
