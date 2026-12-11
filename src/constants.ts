import dayjs from 'dayjs';
import { formatDisplayDate } from './core/utils/datetimeUtils';

export const moduleName = '@openmrs/esm-stock-management-app';
export const spaRoot = `${window['getOpenmrsSpaBase']}`;
export const omrsDateFormat = 'YYYY-MM-DDTHH:mm:ss.SSSZZ';
export const startOfDay = dayjs(new Date().setUTCHours(0, 0, 0, 0)).format(omrsDateFormat);
export const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

export const DATE_PICKER_FORMAT = 'DD/MM/YYYY';
export const DATE_PICKER_CONTROL_FORMAT = 'd/m/Y';

export const formatForDatePicker = (date: Date | null | undefined) => {
  return formatDisplayDate(date, DATE_PICKER_FORMAT);
};

export const today = () => {
  const date = new Date();
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

export const StockFilters = Object.freeze({
  SOURCES: 'Sources',
  OPERATION: 'Operation',
  STATUS: 'Status',
});

// privileges
/** @type {string}: View Stock Dashboard, Able to view stock management application dashboard*/
export const APP_STOCKMANAGEMENT_DASHBOARD = 'View Stock Dashboard';

/** @type {string}: Get Stock Items, Able to view stock items*/
export const APP_STOCKMANAGEMENT_STOCKITEMS = 'Get Stock Items';

/** @type {string}: Manage Stock Items, Able to create and update  stock items*/
export const TASK_STOCKMANAGEMENT_STOCKITEMS_MUTATE = 'Manage Stock Items';

/** @type {string}: Get Stock Item Dispensing Quantities, Able to view stock item quantities at dispensing locations*/
export const TASK_STOCKMANAGEMENT_STOCKITEMS_DISPENSE_QTY = 'Get Stock Item Dispensing Quantities';

/** @type {string}: Dispense Stock Items, Able to dispense stock items*/
export const TASK_STOCKMANAGEMENT_STOCKITEMS_DISPENSE = 'Dispense Stock Items';

/** @type {string}: Get Stock User Role Scopes, Able to view stock management user role scope*/
export const APP_STOCKMANAGEMENT_USERROLESCOPES = 'Get Stock User Role Scopes';

/** @type {string}: Manage Stock User Role Scopes, Able to create and update user role scopes*/
export const TASK_STOCKMANAGEMENT_USERROLESCOPES_MUTATE = 'Manage Stock User Role Scopes';

/** @type {string}: Get Stock Operations, Able to view stock operations*/
export const APP_STOCKMANAGEMENT_STOCKOPERATIONS = 'Get Stock Operations';

/** @type {string}: Manage Stock Operations, Able to create and update stock operations*/
export const TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE = 'Manage Stock Operations';

/** @type {string}: Approve Stock Operations, Able to approve stock operations*/
export const TASK_STOCKMANAGEMENT_STOCKOPERATIONS_APPROVE = 'Approve Stock Operations';

/** @type {string}: Receive Stock Operation Items, Able to receive dispatched stock items*/
export const TASK_STOCKMANAGEMENT_STOCKOPERATIONS_RECEIVEITEMS = 'Receive Stock Operation Items';

/** @type {string}: Get Stock Sources, Able to view stock sources*/
export const APP_STOCKMANAGEMENT_STOCKSOURCES = 'Get Stock Sources';

/** @type {string}: Manage Stock Sources, Able to create and update stock sources*/
export const TASK_STOCKMANAGEMENT_STOCKSOURCES_MUTATE = 'Manage Stock Sources';

/** @type {string}: Get Stock Operation Types, Able to view stock operation types*/
export const APP_STOCKMANAGEMENT_STOCKOPERATIONTYPE = 'Get Stock Operation Types';

/** @type {string}: Get Stock Parties, Able to read party information*/
export const TASK_STOCKMANAGEMENT_PARTY_READ = 'Get Stock Parties';

/** @type {string}: Get Stock Reports, Able to view stock reports*/
export const APP_STOCKMANAGEMENT_REPORTS_VIEW = 'Get Stock Reports';

/** @type {string}: Manage Stock Reports, Able to create stock reports*/
export const TASK_STOCKMANAGEMENT_REPORTS_MUTATE = 'Manage Stock Reports';

export const BASE_OPENMRS_APP_URL = '/openmrs/';

export const CLOSE_PRINT_AFTER_PRINT = true;
export const ALLOW_STOCK_ISSUE_WITHOUT_REQUISITION = false;

export const BASE_URL_CONFIGURED = BASE_OPENMRS_APP_URL;
export const LOGIN_URL = BASE_OPENMRS_APP_URL + 'login.htm';

export const URL_IMPORT_ERROR_FILE = (importSessionId: string) =>
  `${BASE_OPENMRS_APP_URL}ws/rest/v1/stockmanagement/stockitemimport?id=${importSessionId}`;

export const REACT_ROUTER_PREFIX = '#';

export const URL_LOCATIONS_NEW = () => `${BASE_OPENMRS_APP_URL}admin/locations/location.form`;
export const URL_LOCATIONS_EDIT = (id: number) =>
  `${BASE_OPENMRS_APP_URL}admin/locations/location.form?locationId=${id}`;

export const URL_BATCH_JOB_ARTIFACT = (uuid: string, download: boolean): string =>
  `${BASE_OPENMRS_APP_URL}ws/rest/v1/stockmanagement/batchjobartifact?id=${uuid}${download ? '&download=1' : ''}`;

export function extractErrorMessagesFromResponse(errorObject) {
  const fieldErrors = errorObject?.responseBody?.error?.fieldErrors;
  if (!fieldErrors) {
    return [errorObject?.responseBody?.error?.message ?? errorObject?.message];
  }
  return Object.values(fieldErrors).flatMap((errors: Array<Error>) => errors.map((error) => error.message));
}
