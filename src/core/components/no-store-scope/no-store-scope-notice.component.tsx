import React from 'react';
import { ActionableNotification, Button, InlineNotification, Tile } from '@carbon/react';
import { useTranslation } from 'react-i18next';
import { navigate, useSession, userHasAccess } from '@openmrs/esm-framework';
import {
  APP_STOCKMANAGEMENT_STOCKOPERATIONS,
  APP_STOCKMANAGEMENT_USERROLESCOPES,
  TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE,
  TASK_STOCKMANAGEMENT_USERROLESCOPES_MUTATE,
} from '../../../constants';
import { useStockManagementSession } from '../../../stock-lookups/stock-lookups.resource';
import styles from './no-store-scope-notice.scss';

interface NoStoreScopeNoticeProps {
  variant?: 'banner' | 'empty-state';
}

const USER_ROLE_SCOPES_PATH = '${openmrsSpaBase}/stock-management/configuration/user-scopes';

export function useLacksStockOperationsScope() {
  const session = useSession();
  const canViewOperations = userHasAccess(APP_STOCKMANAGEMENT_STOCKOPERATIONS, session?.user);
  const { privilegeScopes, isLoading, error } = useStockManagementSession();

  const lacksOperationsScope =
    canViewOperations &&
    !isLoading &&
    !error &&
    Array.isArray(privilegeScopes) &&
    !privilegeScopes.some(
      (scope) =>
        scope.privilege === APP_STOCKMANAGEMENT_STOCKOPERATIONS ||
        scope.privilege === TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE,
    );

  return {
    canViewOperations,
    isLoading,
    lacksOperationsScope,
  };
}

const NoStoreScopeNotice: React.FC<NoStoreScopeNoticeProps> = ({ variant = 'empty-state' }) => {
  const { t } = useTranslation();
  const session = useSession();

  const canManageUserRoleScopes =
    userHasAccess(APP_STOCKMANAGEMENT_USERROLESCOPES, session?.user) &&
    userHasAccess(TASK_STOCKMANAGEMENT_USERROLESCOPES_MUTATE, session?.user);

  const title = t('noStoreScopeTitle', 'No store scope for stock operations');
  const description = canManageUserRoleScopes
    ? t(
        'noStoreScopeAdminDescription',
        "Your account does not have an active User Role Scope with a role that grants stock operations. You can't assign a scope to your own account, so ask another stock administrator to grant you access.",
      )
    : t(
        'noStoreScopeDescription',
        'Your account does not have an active User Role Scope with a role that grants stock operations. Ask a stock administrator to grant you access.',
      );
  const actionLabel = t('manageUserRoleScopes', 'Manage user role scopes');

  const handleManageScopes = () => {
    navigate({ to: USER_ROLE_SCOPES_PATH });
  };

  if (variant === 'banner') {
    return (
      <div className={styles.banner}>
        {canManageUserRoleScopes ? (
          <ActionableNotification
            actionButtonLabel={actionLabel}
            closeOnEscape={false}
            hideCloseButton
            inline
            kind="info"
            lowContrast
            onActionButtonClick={handleManageScopes}
            role="status"
            subtitle={description}
            title={title}
          />
        ) : (
          <InlineNotification hideCloseButton kind="info" lowContrast subtitle={description} title={title} />
        )}
      </div>
    );
  }

  return (
    <div className={styles.tileContainer}>
      <Tile className={styles.tile}>
        <div className={styles.tileContent}>
          <p className={styles.content}>{title}</p>
          <p className={styles.helper}>{description}</p>
          {canManageUserRoleScopes && (
            <Button className={styles.action} kind="tertiary" onClick={handleManageScopes} size="sm">
              {actionLabel}
            </Button>
          )}
        </div>
      </Tile>
    </div>
  );
};

export default NoStoreScopeNotice;
