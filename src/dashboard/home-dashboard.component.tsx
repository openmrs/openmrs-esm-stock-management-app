import React from 'react';
import { useParams } from 'react-router-dom';
import { useLayoutType, isDesktop, useExtensionSlotMeta, ExtensionSlot, useLeftNav } from '@openmrs/esm-framework';
import { type DashboardConfig } from '../types';
import DashboardView from './dashboard-view.component';
import styles from './home-dashboard.scss';

export default function Dashboard({ configuration = false }: { configuration?: boolean }) {
  const { dashboard } = useParams();
  // Existing bookmarks for the two setup views predate the configuration route.
  const isConfiguration = configuration || dashboard === 'sources' || dashboard === 'user-scopes';
  const slotName = isConfiguration ? 'stock-configuration-dashboard-slot' : 'stock-page-dashboard-slot';
  const extensionMetas = useExtensionSlotMeta(slotName);
  const layout = useLayoutType();
  const dashboards = (Object.values(extensionMetas).filter((e) => Object.keys(e).length) ||
    []) as Array<DashboardConfig>;
  const activeDashboard = dashboards.find(({ name }) => name === dashboard) || dashboards[0];
  useLeftNav({
    name: slotName,
    basePath: `${window.spaBase}/stock-management${isConfiguration ? '/configuration' : ''}`,
  });

  return (
    <div className={styles.homePageWrapper}>
      <section className={isDesktop(layout) ? styles.dashboardContainer : styles.dashboardContainerTablet}>
        {isDesktop(layout) && <ExtensionSlot name="stock-sidebar-slot" key={layout} />}
        <DashboardView title={activeDashboard?.name} dashboardSlot={activeDashboard?.slot} />
      </section>
    </div>
  );
}
