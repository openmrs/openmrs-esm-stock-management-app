import React from 'react';
import { render, screen } from '@testing-library/react';
import { ExtensionSlot, useExtensionSlotMeta, useLeftNav } from '@openmrs/esm-framework';
import { beforeEach, expect, it, vi } from 'vitest';
import { createDashboardLink } from '../createDashboardLink';
import Root from '../root.component';
import { extensions } from '../routes.json';
import StockManagementCardLink from '../stock-management-admin-card-link.component';
import StockManagementDashboardLink from './stock-management-dashboard-link.component';

beforeEach(() => {
  window.spaBase = '/openmrs/spa';
  window.getOpenmrsSpaBase = () => '/openmrs/spa/';
});

it.each([
  ['home', false],
  ['stock-management', true],
  ['stock-management/items', true],
  ['stock-management-other', false],
] as const)('links from the homepage to stock management with the correct active state on %s', (path, active) => {
  window.history.replaceState(null, '', `${window.spaBase}/${path}`);
  render(<StockManagementDashboardLink />);

  const link = screen.getByRole('link', { name: 'Stock management' });
  expect(link).toHaveAttribute('href', '/openmrs/spa/stock-management');
  expect(link).toHaveClass('cds--side-nav__link');
  if (active) {
    expect(link).toHaveClass('active-left-nav-link');
  } else {
    expect(link).not.toHaveClass('active-left-nav-link');
  }
});

it('opens Stock configuration from the administration card', () => {
  render(<StockManagementCardLink />);
  expect(screen.getByRole('link', { name: /Stock configuration/ })).toHaveAttribute(
    'href',
    '/openmrs/spa/stock-management/configuration',
  );
});

it('keeps a bookmarked setup view selected and links to its configuration URL', () => {
  const basePath = `${window.spaBase}/stock-management/configuration`;
  window.history.replaceState(null, '', `${window.spaBase}/stock-management/user-scopes`);
  const UserScopesLink = createDashboardLink({ name: 'user-scopes', title: 'User role scopes' });
  render(<UserScopesLink basePath={basePath} />);

  const link = screen.getByRole('link', { name: 'User role scopes', current: 'page' });
  expect(link).toHaveAttribute('href', `${basePath}/user-scopes`);
});

it.each([
  ['', 'stock-page-dashboard-slot', 'overview'],
  ['/items', 'stock-page-dashboard-slot', 'items'],
  ['/configuration', 'stock-configuration-dashboard-slot', 'sources'],
  ['/configuration/user-scopes', 'stock-configuration-dashboard-slot', 'user-scopes'],
  ['/sources', 'stock-configuration-dashboard-slot', 'sources'],
  ['/user-scopes', 'stock-configuration-dashboard-slot', 'user-scopes'],
  ['/configuration/reports', 'stock-configuration-dashboard-slot', 'sources'],
])('selects the matching navigation and view at /stock-management%s', (path, slot, dashboard) => {
  vi.mocked(useExtensionSlotMeta).mockImplementation((name) =>
    Object.fromEntries(
      extensions
        .filter((extension) => extension.slot === name)
        .sort((a, b) => a.order - b.order)
        .map((extension) => [extension.name, extension.meta]),
    ),
  );
  window.history.replaceState(null, '', `${window.spaBase}/stock-management${path}`);
  render(<Root />);

  expect(useLeftNav).toHaveBeenCalledWith({
    name: slot,
    basePath: `${window.spaBase}/stock-management${
      slot === 'stock-configuration-dashboard-slot' ? '/configuration' : ''
    }`,
  });
  expect(ExtensionSlot).toHaveBeenCalledWith(
    expect.objectContaining({ name: `${dashboard}-dashboard-slot` }),
    expect.anything(),
  );
});
