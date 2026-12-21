import React, { type ChangeEvent, useEffect, useMemo, useState } from 'react';
import classNames from 'classnames';
import {
  Button,
  ButtonSet,
  Checkbox,
  CheckboxGroup,
  ComboBox,
  DatePicker,
  DatePickerInput,
  Form,
  InlineLoading,
  Select,
  SelectItem,
  Stack,
  TextInput,
  Toggle,
} from '@carbon/react';
import { Save } from '@carbon/react/icons';
import { useTranslation } from 'react-i18next';
import {
  getCoreTranslation,
  restBaseUrl,
  showSnackbar,
  useConfig,
  useLayoutType,
  useSession,
  Workspace2,
  type Workspace2DefinitionProps,
} from '@openmrs/esm-framework';
import { useStockOperationTypes, useStockTagLocations, useUser } from '../../stock-lookups/stock-lookups.resource';
import { type ConfigObject } from '../../config-schema';
import { type UserRoleScope } from '../../core/api/types/identity/UserRoleScope';
import { createOrUpdateUserRoleScope } from '../stock-user-role-scopes.resource';
import { type UserRoleScopeOperationType } from '../../core/api/types/identity/UserRoleScopeOperationType';
import { type UserRoleScopeLocation } from '../../core/api/types/identity/UserRoleScopeLocation';
import { DATE_PICKER_CONTROL_FORMAT, DATE_PICKER_FORMAT, formatForDatePicker, today } from '../../constants';
import { type Role } from '../../core/api/types/identity/Role';
import { type StockOperationType } from '../../core/api/types/stockOperation/StockOperationType';
import { type User } from '../../core/api/types/identity/User';
import { useHandleMutate } from '../../utils';
import useSearchUser from '../../stock-operations/stock-operations-forms/hooks/useSearchUser';
import { useDebounce } from '../../core/hooks/debounce-hook';
import styles from './add-stock-user-role-scope.scss';
import { getAllLocations, getAllOperationTypes, getSelectionState } from './selection.utils';
import { getDatePickerLocale } from '../../core/utils/datetimeUtils';
import { parseStockExpiryDate } from '../../stock-operations/expiry-date.utils';
import { formatPersonName } from '../../core/utils/stringUtils';

const MinDate: Date = today();

interface AddStockUserRoleScopeProps {
  model?: UserRoleScope;
  editMode?: boolean;
}

// In the order the fields appear on the form
type ValidatedField = 'user' | 'role' | 'activeFrom' | 'activeTo' | 'operationTypes' | 'locations';

const AddStockUserRoleScope: React.FC<Workspace2DefinitionProps<AddStockUserRoleScopeProps>> = ({
  workspaceProps,
  closeWorkspace,
}) => {
  const { model, editMode } = workspaceProps ?? {};
  const { t } = useTranslation();
  const { stockRoleUUIDs } = useConfig<ConfigObject>();
  const handleMutate = useHandleMutate();
  const title = model
    ? t('editUserRoleScope', 'Edit user role scope')
    : t('addNewUserRoleScope', 'Add new user role scope');
  const currentUser = useSession();
  const [formModel, setFormModel] = useState<UserRoleScope>({
    ...model,
    enabled: model?.enabled ?? false,
    permanent: model?.permanent ?? false,
  });
  const isTablet = useLayoutType() === 'tablet';

  const [roles, setRoles] = useState<Role[]>([]);
  const [showErrors, setShowErrors] = useState(false);

  const loggedInUserUuid = currentUser?.user?.uuid;
  const [selectedUserUuid, setSelectedUserUuid] = useState<string | null>(null);
  const { data: user } = useUser(selectedUserUuid);
  const isEditing = Boolean(model?.uuid);

  const roleOptions = useMemo(() => {
    const stockRoles = (user?.roles?.filter((role) => stockRoleUUIDs.includes(role.uuid)) ?? roles).map(
      (role) => role.display,
    );
    // A saved role stays selectable even if it is no longer one of the configured stock roles
    return model?.role && !stockRoles.includes(model.role) ? [model.role, ...stockRoles] : stockRoles;
  }, [user?.roles, roles, stockRoleUUIDs, model?.role]);

  const activeDates = useMemo(
    () => [formModel?.activeFrom, formModel?.activeTo].filter(Boolean).map((date) => parseStockExpiryDate(date)),
    [formModel?.activeFrom, formModel?.activeTo],
  );
  // The picker drops dates before its minimum, so an existing scope's start date has to stay in range
  const savedActiveFrom = model?.activeFrom ? parseStockExpiryDate(model.activeFrom) : null;
  const minActiveDate = savedActiveFrom && savedActiveFrom < MinDate ? savedActiveFrom : MinDate;

  // operation types
  const {
    types: { results: stockOperations },
    isLoading,
  } = useStockOperationTypes();

  // Server-side user search (fixes O3-4518: systems with many users)
  const { userList, setSearchString, isLoading: loadingUsers } = useSearchUser();

  const debouncedSearch = useDebounce((query: string) => {
    setSearchString(query?.trim() || null);
  }, 1000);

  // Stabilize the items list — only update when not loading to prevent flicker
  const [stableUserList, setStableUserList] = useState(userList ?? []);

  useEffect(() => {
    if (!loadingUsers && userList) {
      setStableUserList(userList);
    }
  }, [userList, loadingUsers]);

  const usersResults = useMemo(
    () => stableUserList.filter((item) => item.uuid !== loggedInUserUuid),
    [stableUserList, loggedInUserUuid],
  );

  /* Only load locations tagged to perform stock related activities.
     Unless a location has one of the tags configured in `stockLocationTags`, it will not be listed here.
   */
  const { stockLocations, isLoading: isLoadingStockLocations } = useStockTagLocations();
  const onEnabledChanged = (): void => {
    const isEnabled = !formModel?.enabled;
    setFormModel({ ...formModel, enabled: isEnabled });
  };

  const onPermanentChanged = (): void => {
    const isPermanent = !formModel?.permanent;
    setFormModel({
      ...formModel,
      permanent: isPermanent,
      activeFrom: undefined,
      activeTo: undefined,
    });
  };

  useEffect(() => {
    if (model?.userUuid) {
      setSelectedUserUuid(model.userUuid);
    }
  }, [model]);

  const onStockOperationTypeChanged = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const operationType = formModel?.operationTypes?.find((x) => x.operationType === event?.target?.value);
    if (operationType) {
      const newOperationTypes = [
        ...formModel.operationTypes.filter((x) => x.operationType !== operationType?.operationType),
      ];
      setFormModel({ ...formModel, operationTypes: newOperationTypes });
    } else {
      const stockOperationType = stockOperations?.find((x) => x.operationType === event?.target?.value);
      const operationType: UserRoleScopeOperationType = {
        operationTypeName: stockOperationType?.name,
        operationType: stockOperationType?.operationType,
      } as unknown as UserRoleScopeOperationType;
      setFormModel({
        ...formModel,
        operationTypes: [...(formModel?.operationTypes ?? []), operationType],
      });
    }
  };

  const onLocationCheckBoxChanged = (event: ChangeEvent<HTMLInputElement>): void => {
    const selectedLocation = formModel?.locations?.find((x) => x.locationUuid === event?.target?.value);
    if (selectedLocation) {
      const newLocations = [
        ...(formModel?.locations?.filter((x) => x.locationUuid !== selectedLocation?.locationUuid) ?? []),
      ];
      setFormModel({ ...formModel, locations: newLocations });
    } else {
      const loc = stockLocations?.find((x) => x.id === event?.target?.value);
      const newLocation: UserRoleScopeLocation = {
        locationName: loc?.name,
        locationUuid: loc?.id,
        enableDescendants: false,
      } as unknown as UserRoleScopeLocation;
      const newLocations = [...(formModel?.locations ?? []), newLocation];
      setFormModel({ ...formModel, locations: newLocations });
    }
  };

  const onEnableDescendantsToggled = (locationUuid: string, enableDescendants: boolean): void => {
    const locations = formModel?.locations?.map((location) =>
      location.locationUuid === locationUuid ? { ...location, enableDescendants } : location,
    );
    setFormModel({ ...formModel, locations });
  };

  const findCheckedLocation = (location: fhir.Location): UserRoleScopeLocation | null => {
    const result = formModel?.locations?.filter((x) => x.locationUuid === location.id);
    return result && result.length > 0 ? result[0] : null;
  };

  const onActiveDatesChange = (dates: Date[]): void => {
    setFormModel({ ...formModel, activeFrom: dates[0], activeTo: dates[1] });
  };

  const onUserChanged = (data: { selectedItem: User }) => {
    const filteredStockRoles = data.selectedItem?.roles
      .filter((role) => stockRoleUUIDs.includes(role.uuid))
      .filter((role) => role.uuid !== loggedInUserUuid);
    setFormModel({ ...formModel, userUuid: data.selectedItem?.uuid, role: '' });
    setRoles(filteredStockRoles ?? []);
    setSelectedUserUuid(data?.selectedItem?.uuid);
  };

  const onRoleChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const rootLocations = stockLocations?.filter((x) => !x.id)?.map((x) => x.id);
    const filteredLocations =
      formModel?.locations?.filter(
        (x) => !rootLocations || rootLocations.length === 0 || !rootLocations.some((p) => p === x.locationUuid),
      ) ?? [];

    setFormModel({
      ...formModel,
      role: e.target.value,
      locations: filteredLocations,
    });
  };

  const isOperationChecked = (operationType: StockOperationType) => {
    return formModel?.operationTypes?.filter((x) => x.operationType === operationType.operationType)?.length > 0;
  };

  const operationSelection = getSelectionState(
    stockOperations?.filter((operation) => isOperationChecked(operation)).length ?? 0,
    stockOperations?.length ?? 0,
  );
  const selectedLocationsCount =
    stockLocations?.filter((location) => findCheckedLocation(location) != null).length ?? 0;
  const locationSelection = getSelectionState(selectedLocationsCount, stockLocations?.length ?? 0);

  const onAllOperationsChanged = (event: ChangeEvent<HTMLInputElement>) => {
    setFormModel({
      ...formModel,
      operationTypes: event.target.checked ? getAllOperationTypes(stockOperations ?? []) : [],
    });
  };

  const onAllLocationsChanged = (event: ChangeEvent<HTMLInputElement>) => {
    setFormModel({
      ...formModel,
      locations: event.target.checked
        ? getAllLocations(stockLocations ?? [], formModel?.locations ?? [])
        : (formModel?.locations ?? []).filter(
            (location) => !stockLocations?.some((stockLocation) => stockLocation.id === location.locationUuid),
          ),
    });
  };

  // Each field's error, checked against the form as it is now, so an error goes once its field is fixed
  const validationErrors: Partial<Record<ValidatedField, string>> = Object.fromEntries(
    Object.entries({
      user: !formModel?.userUuid && t('userRequired', 'User is required'),
      role: !formModel?.role && t('roleRequired', 'Role is required'),
      activeFrom: !formModel?.permanent && !formModel?.activeFrom && t('activeFromRequired', 'Active From is required'),
      activeTo: !formModel?.permanent && !formModel?.activeTo && t('activeToRequired', 'Active To is required'),
      operationTypes:
        !formModel?.operationTypes?.length && t('operationTypeRequired', 'Select at least one stock operation'),
      locations: !formModel?.locations?.length && t('selectAtLeastOneLocation', 'Select at least one location'),
    }).filter(([, error]) => error),
  );
  // Errors show on the fields after the first save attempt
  const errors = showErrors ? validationErrors : {};

  const addStockUserRole = async (e) => {
    e.preventDefault();

    const invalidFields = Object.keys(validationErrors) as Array<ValidatedField>;
    if (invalidFields.length) {
      setShowErrors(true);
      // The form can be longer than the screen, so take the user to the first field to fix
      const fieldIds: Record<ValidatedField, string | undefined> = {
        user: 'userName',
        role: 'select-role',
        activeFrom: 'date-picker-input-id-start',
        activeTo: 'date-picker-input-id-finish',
        operationTypes: stockOperations?.[0]?.operationType,
        locations: stockLocations?.[0] && `chk-loc-child-${stockLocations[0].id}`,
      };
      const firstInvalidField = invalidFields.find((field) => fieldIds[field]);
      document.getElementById(fieldIds[firstInvalidField])?.focus();
      return;
    }

    createOrUpdateUserRoleScope(formModel).then(
      (response) => {
        handleMutate(`${restBaseUrl}/stockmanagement/userrolescope`);
        showSnackbar({
          isLowContrast: true,
          title: t('addUserRole', 'Add User role'),
          kind: 'success',
          subtitle: t('successfullySaved', 'You have successfully saved user role scope'),
        });
        closeWorkspace();
      },
      (err) => {
        showSnackbar({
          title: t('errorSavingUserRoleScope', 'Error Saving user role scope'),
          kind: 'error',
          isLowContrast: true,
          subtitle: err?.message ?? err?.cause ?? t('unknownError', 'An unknown error occurred'),
        });
      },
    );
  };

  if (isLoading || isLoadingStockLocations) {
    return (
      <Workspace2 title={title}>
        <InlineLoading status="active" iconDescription="Loading" description={t('loadingData', 'Loading data...')} />
      </Workspace2>
    );
  }

  return (
    <Workspace2 title={title}>
      <Form className={styles.container} onSubmit={addStockUserRole}>
        <Stack className={styles.form} gap={5}>
          {isEditing ? (
            <TextInput
              id="userName"
              labelText={t('user', 'User')}
              readOnly
              size="md"
              value={formatPersonName(model?.userGivenName, model?.userFamilyName) || model?.userName}
            />
          ) : (
            <ComboBox
              id="userName"
              items={usersResults}
              itemToString={(item) => {
                if (!item || typeof item !== 'object') return '';
                const itemWithPerson = item as { person?: { display?: string }; display?: string };
                return `${itemWithPerson?.person?.display ?? itemWithPerson?.display ?? ''}`;
              }}
              titleText={t('user', 'User')}
              invalid={!!errors.user}
              invalidText={errors.user}
              onChange={onUserChanged}
              onInputChange={debouncedSearch}
              placeholder={t('searchUsers', 'Search users')}
              shouldFilterItem={() => true}
              size="md"
            />
          )}
          <Select
            id="select-role"
            // The roles on offer are the selected user's stock roles
            disabled={!formModel?.userUuid}
            helperText={
              !formModel?.userUuid
                ? t('selectUserFirst', 'Select a user to see their stock roles')
                : user?.uuid && roleOptions.length === 0
                ? t('noStockRoles', 'This user has no stock roles')
                : undefined
            }
            // Until a user is picked, the user field carries the error and this field shows why it's disabled
            invalid={!!formModel?.userUuid && !!errors.role}
            invalidText={errors.role}
            labelText={t('role', 'Role')}
            name="role"
            onChange={onRoleChange}
            value={formModel.role}
          >
            <SelectItem value={''} text={t('chooseARole', 'Choose a role')} />
            {editMode ? (
              <SelectItem key={formModel?.role} value={formModel?.role} text={formModel?.role} />
            ) : (
              roleOptions.map((role) => {
                return <SelectItem key={role} value={role} text={role} />;
              })
            )}
          </Select>
          <div className={styles.checkboxGrid}>
            <Checkbox
              checked={formModel?.enabled}
              id="chk-userEnabled"
              labelText={t('enabled', 'Enabled')}
              onChange={onEnabledChanged}
              value={model?.enabled ? 'true' : 'false'}
            />
            <Checkbox
              checked={formModel?.permanent}
              id="chk-userPermanent"
              labelText={t('permanent', 'Permanent')}
              name="isPermanent"
              onChange={onPermanentChanged}
              value={model?.permanent ? 'true' : 'false'}
            />
          </div>
          {!formModel?.permanent && (
            <DatePicker
              className={styles.dateRange}
              dateFormat={DATE_PICKER_CONTROL_FORMAT}
              datePickerType="range"
              // The picker sets its inputs' invalid state
              invalid={!!(errors.activeFrom || errors.activeTo)}
              locale={getDatePickerLocale(currentUser?.locale)}
              minDate={formatForDatePicker(minActiveDate)}
              onChange={onActiveDatesChange}
              value={activeDates}
            >
              <DatePickerInput
                id="date-picker-input-id-start"
                invalidText={errors.activeFrom}
                labelText={`${t('activeFrom', 'Active From')} (${DATE_PICKER_FORMAT})`}
                placeholder={DATE_PICKER_FORMAT}
              />
              <DatePickerInput
                id="date-picker-input-id-finish"
                invalidText={errors.activeTo}
                labelText={`${t('activeTo', 'Active To')} (${DATE_PICKER_FORMAT})`}
                placeholder={DATE_PICKER_FORMAT}
              />
            </DatePicker>
          )}
          {/* The grid is inside the group so that the group's error shows below it */}
          <CheckboxGroup
            invalid={!!errors.operationTypes}
            invalidText={errors.operationTypes}
            legendText={t('stockOperations', 'Stock operations')}
          >
            <p className={styles.subTitle}>
              {t('roleDescription', 'The role will be applicable to only selected stock operations.')}
            </p>
            <div className={styles.checkboxGrid}>
              {stockOperations?.length > 0 && (
                <Checkbox
                  aria-label={t('selectAllStockOperations', 'Select all stock operations')}
                  checked={operationSelection.checked}
                  className={styles.selectAll}
                  indeterminate={operationSelection.indeterminate}
                  id="chk-all-stock-operations"
                  labelText={t('selectAll', 'Select all')}
                  onChange={onAllOperationsChanged}
                  value="all-stock-operations"
                />
              )}
              {stockOperations?.length > 0 &&
                stockOperations.map((type) => (
                  <Checkbox
                    checked={isOperationChecked(type)}
                    id={type.operationType}
                    key={type.operationType}
                    labelText={type.name}
                    onChange={(event) => onStockOperationTypeChanged(event)}
                    value={type.operationType}
                  />
                ))}
            </div>
          </CheckboxGroup>
          {/* The grid is inside the group so that the group's error shows below it */}
          <CheckboxGroup
            invalid={!!errors.locations}
            invalidText={errors.locations}
            legendText={t('locations', 'Locations')}
          >
            <p className={styles.subTitle}>
              {t(
                'locationsDescription',
                "Select the locations this scope applies to. Turn on a location's toggle to include the locations under it.",
              )}
            </p>
            <div className={classNames(styles.checkboxGrid, styles.locationGrid)}>
              {stockLocations?.length > 0 && (
                <Checkbox
                  aria-label={t('selectAllLocations', 'Select all locations')}
                  checked={locationSelection.checked}
                  className={styles.selectAll}
                  indeterminate={locationSelection.indeterminate}
                  id="chk-all-stock-locations"
                  labelText={t('selectAll', 'Select all')}
                  onChange={onAllLocationsChanged}
                  value="all-stock-locations"
                />
              )}
              {stockLocations?.length > 0 &&
                stockLocations.map((type) => {
                  const checkedLocation = findCheckedLocation(type);

                  const getToggledValue = (locationUuid) => {
                    const location = checkedLocation?.locationUuid === locationUuid ? checkedLocation : null;
                    return location?.enableDescendants === true;
                  };

                  return (
                    <div className={styles.flexRow} key={type.id}>
                      <Checkbox
                        checked={checkedLocation != null}
                        id={`chk-loc-child-${type.id}`}
                        labelText={type.name}
                        name="location"
                        onChange={(event) => onLocationCheckBoxChanged(event)}
                        value={type.id}
                      />
                      {checkedLocation && (
                        <>
                          <span className="cds--visually-hidden" id={`tg-loc-child-label-${type.id}`}>
                            {t('applyToChildLocations', 'Apply to child locations')}
                          </span>
                          <Toggle
                            aria-labelledby={`tg-loc-child-label-${type.id}`}
                            className={styles.toggle}
                            hideLabel
                            id={`tg-loc-child-${type.id}`}
                            onToggle={(checked) => onEnableDescendantsToggled(type.id, checked)}
                            toggled={getToggledValue(type.id)}
                            size="sm"
                          />
                        </>
                      )}
                    </div>
                  );
                })}
            </div>
          </CheckboxGroup>
        </Stack>
        <ButtonSet
          className={classNames(styles.buttonSet, {
            [styles.tablet]: isTablet,
            [styles.desktop]: !isTablet,
          })}
        >
          <Button kind="secondary" onClick={() => closeWorkspace()} className={styles.button}>
            {getCoreTranslation('cancel')}
          </Button>
          <Button type="submit" className={styles.button} renderIcon={Save}>
            {getCoreTranslation('save')}
          </Button>
        </ButtonSet>
      </Form>
    </Workspace2>
  );
};

export default AddStockUserRoleScope;
