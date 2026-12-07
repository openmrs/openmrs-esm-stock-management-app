import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { type Session, userHasAccess, useSession } from '@openmrs/esm-framework';
import { useGetReports } from '../stock-reports.resource';
import StockReports from './stock-reports.component';

vi.mock('../stock-reports.resource', () => ({
  useGetReports: vi.fn(),
}));

const mockUseGetReports = vi.mocked(useGetReports);
const mockUseSession = vi.mocked(useSession);
const mockUserHasAccess = vi.mocked(userHasAccess);

describe('StockReports', () => {
  beforeEach(() => {
    mockUseSession.mockReturnValue({ user: { uuid: 'current-user' } } as Session);
    mockUserHasAccess.mockReturnValue(true);
  });

  it('renders an error state instead of the empty list when loading reports fails', () => {
    mockUseGetReports.mockReturnValue({
      reports: [],
      isLoading: false,
      error: new Error('Failed to load stock reports'),
      totalItems: 0,
      currentPage: 1,
      currentPageSize: 10,
      goTo: vi.fn(),
      pageSizes: [10, 20, 30, 40, 50],
      setPageSize: vi.fn(),
      mutate: vi.fn(),
    });

    render(<StockReports />);

    expect(screen.getByText(/error state/i)).toBeInTheDocument();
    expect(screen.queryByText(/no stock reports to display/i)).not.toBeInTheDocument();
  });

  it('renders the empty state when reports load with no items', () => {
    mockUseGetReports.mockReturnValue({
      reports: [],
      isLoading: false,
      error: undefined,
      totalItems: 0,
      currentPage: 1,
      currentPageSize: 10,
      goTo: vi.fn(),
      pageSizes: [10, 20, 30, 40, 50],
      setPageSize: vi.fn(),
      mutate: vi.fn(),
    });

    render(<StockReports />);

    expect(screen.getByText(/no stock reports to display/i)).toBeInTheDocument();
    expect(screen.queryByText(/error state/i)).not.toBeInTheDocument();
  });
});
