import React from 'react';
import { ActionableNotification, Button, InlineNotification, Tile } from '@carbon/react';
import { useTranslation } from 'react-i18next';
import { navigate, useSession, userHasAccess } from '@openmrs/esm-framework';
import { APP_STOCKMANAGEMENT_USERROLESCOPES, TASK_STOCKMANAGEMENT_USERROLESCOPES_MUTATE } from '../../../constants';
import styles from './no-store-scope-notice.scss';

interface NoStoreScopeNoticeProps {
  variant?: 'banner' | 'empty-state';
}

const USER_ROLE_SCOPES_PATH = '${openmrsSpaBase}/stock-management/configuration/user-scopes';

const NoStoreScopeNotice: React.FC<NoStoreScopeNoticeProps> = ({ variant = 'empty-state' }) => {
  const { t } = useTranslation();
  const session = useSession();

  const canManageUserRoleScopes =
    userHasAccess(APP_STOCKMANAGEMENT_USERROLESCOPES, session?.user) &&
    userHasAccess(TASK_STOCKMANAGEMENT_USERROLESCOPES_MUTATE, session?.user);

  const title = t('noStoreScopeTitle', 'No store scope assigned');
  const description = canManageUserRoleScopes
    ? t(
        'noStoreScopeAdminDescription',
        'Your account does not have an active User Role Scope yet. Assign yourself a store scope to view or create stock operations.',
      )
    : t(
        'noStoreScopeUserDescription',
        'Your account does not have an active User Role Scope for any stock location. Ask a stock administrator to assign you a store scope before viewing or creating stock operations.',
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
            hasFocus={false}
            hideCloseButton
            inline
            kind="info"
            lowContrast
            onActionButtonClick={handleManageScopes}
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
    <Tile className={styles.emptyStateTile}>
      <p className={styles.title}>{title}</p>
      <p className={styles.description}>{description}</p>
      {canManageUserRoleScopes && (
        <Button kind="tertiary" onClick={handleManageScopes} size="sm">
          {actionLabel}
        </Button>
      )}
    </Tile>
  );
};

export default NoStoreScopeNotice;
