import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { type Session, useSession, userHasAccess } from '@openmrs/esm-framework';
import { APP_STOCKMANAGEMENT_STOCKITEMS, APP_STOCKMANAGEMENT_STOCKOPERATIONS } from '../constants';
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
const mockUseSession = vi.mocked(useSession);
const mockUserHasAccess = vi.mocked(userHasAccess);

describe('StockHomeLandingPage', () => {
  beforeEach(() => {
    mockUseSession.mockReturnValue({ user: { uuid: 'user-1' } } as Session);
    mockUserHasAccess.mockImplementation((privilege) => privilege === APP_STOCKMANAGEMENT_STOCKOPERATIONS);
  });

  it('shows the no-store-scope banner alongside overview metrics and cards when privilegeScopes is empty', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: [],
      isLoading: false,
      error: undefined,
    });

    render(<StockHomeLandingPage />);

    expect(screen.getByText('No store scope for stock operations')).toBeInTheDocument();
    expect(screen.getByTestId('stock-home-metrics')).toBeInTheDocument();
    expect(screen.getByTestId('stock-home-detail-cards')).toBeInTheDocument();
  });

  it('shows the banner when the user only has inventory scopes', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: [{ privilege: APP_STOCKMANAGEMENT_STOCKITEMS } as PrivilegeScope],
      isLoading: false,
      error: undefined,
    });

    render(<StockHomeLandingPage />);

    expect(screen.getByText('No store scope for stock operations')).toBeInTheDocument();
  });

  it('hides the banner when the user has a read-only operations scope', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: [{ privilege: APP_STOCKMANAGEMENT_STOCKOPERATIONS } as PrivilegeScope],
      isLoading: false,
      error: undefined,
    });

    render(<StockHomeLandingPage />);

    expect(screen.queryByText('No store scope for stock operations')).not.toBeInTheDocument();
    expect(screen.getByTestId('stock-home-metrics')).toBeInTheDocument();
    expect(screen.getByTestId('stock-home-detail-cards')).toBeInTheDocument();
  });

  it('hides the banner when the user lacks the global operations view privilege', () => {
    mockUserHasAccess.mockReturnValue(false);
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: [],
      isLoading: false,
      error: undefined,
    });

    render(<StockHomeLandingPage />);

    expect(screen.queryByText('No store scope for stock operations')).not.toBeInTheDocument();
  });

  it('does not show the banner while loading or when the session request fails', () => {
    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: undefined,
      isLoading: true,
      error: undefined,
    });

    const { rerender } = render(<StockHomeLandingPage />);
    expect(screen.queryByText('No store scope for stock operations')).not.toBeInTheDocument();

    mockUseStockManagementSession.mockReturnValue({
      privilegeScopes: undefined,
      isLoading: false,
      error: new Error('Service Unavailable'),
    });

    rerender(<StockHomeLandingPage />);
    expect(screen.queryByText('No store scope for stock operations')).not.toBeInTheDocument();
  });
});
