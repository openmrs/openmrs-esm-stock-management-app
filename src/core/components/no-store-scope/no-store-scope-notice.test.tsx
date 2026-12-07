import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { navigate, type Session, useSession, userHasAccess } from '@openmrs/esm-framework';
import { APP_STOCKMANAGEMENT_USERROLESCOPES, TASK_STOCKMANAGEMENT_USERROLESCOPES_MUTATE } from '../../../constants';
import NoStoreScopeNotice from './no-store-scope-notice.component';

const mockUseSession = vi.mocked(useSession);
const mockUserHasAccess = vi.mocked(userHasAccess);
const mockNavigate = vi.mocked(navigate);

describe('NoStoreScopeNotice', () => {
  beforeEach(() => {
    mockUseSession.mockReturnValue({ user: { uuid: 'user-1' } } as Session);
    mockUserHasAccess.mockReturnValue(false);
  });

  it('shows recovery guidance and navigates to User Role Scopes for admins in empty-state variant', async () => {
    const user = userEvent.setup();
    mockUserHasAccess.mockImplementation(
      (privilege) =>
        privilege === APP_STOCKMANAGEMENT_USERROLESCOPES || privilege === TASK_STOCKMANAGEMENT_USERROLESCOPES_MUTATE,
    );

    render(<NoStoreScopeNotice variant="empty-state" />);

    expect(screen.getByText('No store scope for stock operations')).toBeInTheDocument();
    expect(
      screen.getByText(/can't assign a scope to your own account, so ask another stock administrator/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Manage user role scopes' }));

    expect(mockNavigate).toHaveBeenCalledWith({
      to: '${openmrsSpaBase}/stock-management/configuration/user-scopes',
    });
  });

  it('shows recovery guidance without an action button when lacking mutate privilege', () => {
    mockUserHasAccess.mockImplementation((privilege) => privilege === APP_STOCKMANAGEMENT_USERROLESCOPES);

    render(<NoStoreScopeNotice variant="empty-state" />);

    expect(screen.getByText('No store scope for stock operations')).toBeInTheDocument();
    expect(screen.getByText(/ask a stock administrator to grant you access/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Manage user role scopes' })).not.toBeInTheDocument();
  });

  it('renders an actionable banner for admins and navigates on click', async () => {
    const user = userEvent.setup();
    mockUserHasAccess.mockReturnValue(true);

    render(<NoStoreScopeNotice variant="banner" />);

    expect(screen.getByRole('status')).toHaveTextContent('No store scope for stock operations');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(
      screen.getByText(/can't assign a scope to your own account, so ask another stock administrator/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Manage user role scopes' }));

    expect(mockNavigate).toHaveBeenCalledWith({
      to: '${openmrsSpaBase}/stock-management/configuration/user-scopes',
    });
  });

  it('renders a read-only inline banner for standard users', () => {
    mockUserHasAccess.mockReturnValue(false);

    render(<NoStoreScopeNotice variant="banner" />);

    expect(screen.getByText('No store scope for stock operations')).toBeInTheDocument();
    expect(screen.getByText(/ask a stock administrator to grant you access/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Manage user role scopes' })).not.toBeInTheDocument();
  });
});
