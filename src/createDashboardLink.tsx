import React from 'react';
import { ConfigurableLink } from '@openmrs/esm-framework';
import { BrowserRouter, useLocation } from 'react-router-dom';

export interface DashboardLinkConfig {
  name: string;
  title: string;
}

function DashboardExtension({ name, title, basePath }: DashboardLinkConfig & { basePath: string }) {
  const { pathname } = useLocation();
  const [section, view] = pathname.slice(`${window.spaBase}/stock-management/`.length).split('/');
  const activeDashboard = section === 'configuration' ? view || 'sources' : section || 'overview';
  const active = name === activeDashboard;

  return (
    <ConfigurableLink
      to={`${basePath}/${name}`}
      aria-current={active ? 'page' : undefined}
      className={`cds--side-nav__link${active ? ' active-left-nav-link' : ''}`}
    >
      {title}
    </ConfigurableLink>
  );
}

export const createDashboardLink =
  (dashboardLinkConfig: DashboardLinkConfig) =>
  ({ basePath = `${window.spaBase}/stock-management` }: { basePath?: string }) =>
    (
      <BrowserRouter>
        <DashboardExtension {...dashboardLinkConfig} basePath={basePath} />
      </BrowserRouter>
    );
