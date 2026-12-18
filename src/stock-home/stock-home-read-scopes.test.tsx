import React from 'react';
import dayjs from 'dayjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useConfig } from '@openmrs/esm-framework';
import {
  APP_STOCKMANAGEMENT_STOCKITEMS,
  APP_STOCKMANAGEMENT_STOCKOPERATIONS,
  TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE,
} from '../constants';
import { type PrivilegeScope } from '../core/api/types/identity/PriviledgeScope';
import { useStockManagementSession } from '../stock-lookups/stock-lookups.resource';
import { useDisposalList } from './useDisposalList';
import { useStockInventory } from './stock-home-inventory-expiry.resource';
import { useStockInventoryItems } from './stock-home-inventory-items.resource';
import { useStockIssuing } from './stock-home-issuing.resource';
import { useStockReceiving } from './stock-home-receiving.resource';
import StockHomeLandingPage from './stock-home-landing-page-component';

vi.mock('../utils', () => ({ useHandleMutate: () => vi.fn() }));
vi.mock('../stock-operations/stock-operations.resource', () => ({
  getStockOperation: vi.fn(),
  useStockOperations: vi.fn(),
  useStockOperationAndItems: () => ({ items: undefined, isLoading: false, error: null }),
}));
vi.mock('../stock-lookups/stock-lookups.resource', () => ({
  useStockManagementSession: vi.fn(),
  useStockOperationTypes: () => ({ isLoading: false, error: null, types: { results: [] } }),
}));
vi.mock('./useDisposalList', () => ({ useDisposalList: vi.fn() }));
vi.mock('./stock-home-inventory-expiry.resource', () => ({ useStockInventory: vi.fn() }));
vi.mock('./stock-home-inventory-items.resource', () => ({ useStockInventoryItems: vi.fn() }));
vi.mock('./stock-home-issuing.resource', () => ({ useStockIssuing: vi.fn() }));
vi.mock('./stock-home-receiving.resource', () => ({ useStockReceiving: vi.fn() }));

const inventoryUnavailable = "You don't have a store scope that lets you view stock items";
const issuingUnavailable = "You don't have a store scope that lets you view stock issues";
const receivingUnavailable = "You don't have a store scope that lets you view receipts";
const disposalsUnavailable = "You don't have a store scope that lets you view disposals";

const paracetamol = { uuid: 'item-1', drugName: 'Paracetamol', hasExpiration: true, expiryNotice: 180 };
const amoxicillin = { uuid: 'item-2', drugName: 'Amoxicillin', hasExpiration: true, expiryNotice: 180 };
const paracetamolBatch = {
  stockItemUuid: paracetamol.uuid,
  stockBatchUuid: 'batch-1',
  batchNumber: 'B1',
  itemName: 'Paracetamol',
  hasExpiration: true,
  expiryNotice: 180,
  quantity: 10,
  quantityFactor: 1,
  expiration: dayjs().add(30, 'day').toDate(),
};
const operation = (operationType: string, operationNumber: string, stockItemName: string) => ({
  uuid: `${operationNumber}-uuid`,
  operationNumber,
  operationType,
  status: 'NEW',
  sourceName: 'Main Store',
  destinationName: 'Main Pharmacy',
  stockOperationItems: [{ stockItemName, stockItemPackagingUOMName: 'Tablet', quantity: 5 }],
});
const receipt = operation('receipt', 'RCPT-0001', 'Received gauze');
const issue = operation('stockissue', 'SIS-0001', 'Issued gloves');
const disposal = { ...operation('disposed', 'DSP-0001', 'Disposed syringes'), reasonName: 'Expired' };

const scope = (privilege: string, operationType: string): PrivilegeScope => ({
  privilege,
  operationType,
  locationUuid: 'main-store-location',
  partyUuid: 'main-store-party',
  isPermanent: true,
  activeFrom: null,
  activeTo: null,
});
const readOperations = (operationType: string) => scope(APP_STOCKMANAGEMENT_STOCKOPERATIONS, operationType);
const fullScopes = ['receipt', 'stockissue', 'disposed'].flatMap((operationType) => [
  readOperations(operationType),
  scope(APP_STOCKMANAGEMENT_STOCKITEMS, operationType),
]);

// What the backend returns for these scopes: the stock item catalogue isn't filtered by scope, but inventory and
// stock operations are.
type BackendData = {
  inventory?: Array<unknown>;
  receipts?: Array<unknown>;
  issues?: Array<unknown>;
  disposals?: Array<unknown>;
};

const loaded = (items: Array<unknown> = []) => ({ items, isLoading: false, error: undefined } as never);

const setup = (
  session: { privilegeScopes?: Array<PrivilegeScope>; isLoading?: boolean; error?: Error },
  data: BackendData = {},
) => {
  vi.mocked(useStockManagementSession).mockReturnValue({
    privilegeScopes: session.privilegeScopes,
    isLoading: Boolean(session.isLoading),
    error: session.error,
  });
  vi.mocked(useStockInventoryItems).mockReturnValue(loaded([paracetamol, amoxicillin]));
  vi.mocked(useStockInventory).mockReturnValue(loaded(data.inventory));
  vi.mocked(useStockReceiving).mockReturnValue(loaded(data.receipts));
  vi.mocked(useStockIssuing).mockReturnValue(loaded(data.issues));
  vi.mocked(useDisposalList).mockReturnValue(loaded(data.disposals));
  render(<StockHomeLandingPage />);
};

describe('Overview read scopes', () => {
  beforeEach(() => {
    vi.mocked(useConfig).mockReturnValue({});
  });

  it('shows the receipts of a receipt-only user and explains why every other figure is unavailable', () => {
    setup(
      {
        privilegeScopes: [readOperations('receipt'), scope(TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE, 'receipt')],
      },
      { receipts: [receipt] },
    );

    expect(screen.getByText('Received gauze')).toBeInTheDocument();
    expect(screen.queryByText(receivingUnavailable)).not.toBeInTheDocument();

    expect(screen.getAllByText('Unavailable')).toHaveLength(5);
    expect(screen.getByText(issuingUnavailable)).toBeInTheDocument();
    expect(screen.getByText(disposalsUnavailable)).toBeInTheDocument();
    // Expiring stock, Out of stock and Inventory alerts. Inventory comes back empty without a stock items scope, so
    // counting it would call both items out of stock.
    expect(screen.getAllByText(inventoryUnavailable)).toHaveLength(3);
    expect(screen.queryByText('Understocked items')).not.toBeInTheDocument();
    expect(screen.queryByText('No inventory alerts to display')).not.toBeInTheDocument();
    expect(screen.queryByText('No issued stock to display')).not.toBeInTheDocument();
  });

  it('shows the empty state to a receipt-only user with no open receipts', () => {
    setup({ privilegeScopes: [readOperations('receipt')] });

    expect(screen.getByText('No received stock to display')).toBeInTheDocument();
    expect(screen.queryByText(receivingUnavailable)).not.toBeInTheDocument();
  });

  it("doesn't count the mutate privilege as access to read", () => {
    setup({ privilegeScopes: [scope(TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE, 'receipt')] });

    expect(screen.getByText(receivingUnavailable)).toBeInTheDocument();
  });

  it('shows every figure to a fully scoped user', () => {
    setup(
      { privilegeScopes: fullScopes },
      { inventory: [paracetamolBatch], receipts: [receipt], issues: [issue], disposals: [disposal] },
    );

    expect(screen.queryByText('Unavailable')).not.toBeInTheDocument();
    // Expiring, within 180 days, out of stock, disposed and expired disposals. Amoxicillin has no stock at a store the
    // user can read, so it still counts as out of stock.
    expect(screen.getAllByText('1')).toHaveLength(5);
    expect(screen.getByText('Understocked items')).toBeInTheDocument();
    expect(screen.getByText('Paracetamol')).toBeInTheDocument();
    expect(screen.getByText('Received gauze')).toBeInTheDocument();
    expect(screen.getByText('Issued gloves')).toBeInTheDocument();
  });

  it('shows every figure as unavailable to a user with no store scopes', () => {
    setup({ privilegeScopes: [] });

    expect(screen.getAllByText('Unavailable')).toHaveLength(6);
    expect(screen.getAllByText(inventoryUnavailable)).toHaveLength(3);
    expect(screen.getByText(disposalsUnavailable)).toBeInTheDocument();
    expect(screen.getByText(receivingUnavailable)).toBeInTheDocument();
    expect(screen.getByText(issuingUnavailable)).toBeInTheDocument();
  });

  it('shows no figures until the session loads', () => {
    setup({ isLoading: true }, { receipts: [receipt] });

    expect(screen.getAllByText('Loading')).toHaveLength(3);
    expect(screen.queryByText('Unavailable')).not.toBeInTheDocument();
    expect(screen.queryByText('Received gauze')).not.toBeInTheDocument();
    expect(screen.queryByText('No issued stock to display')).not.toBeInTheDocument();
  });

  it('shows an error on every figure when the session fails to load', () => {
    setup({ error: new Error('Service Unavailable') }, { receipts: [receipt] });

    expect(screen.getAllByText("Couldn't load")).toHaveLength(3);
    expect(screen.getByText("Couldn't load inventory alerts")).toBeInTheDocument();
    expect(screen.getByText("Couldn't load received stock")).toBeInTheDocument();
    expect(screen.getByText("Couldn't load issued stock")).toBeInTheDocument();
    expect(screen.queryByText('Unavailable')).not.toBeInTheDocument();
  });
});
