import React from 'react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen, waitFor } from '@testing-library/react';
import {
  type FetchResponse,
  getDefaultsFromConfigSchema,
  showModal,
  showSnackbar,
  useConfig,
} from '@openmrs/esm-framework';
import { configSchema, type ConfigObject } from '../../../../config-schema';
import { type Party } from '../../../../core/api/types/Party';
import { type PageableResult } from '../../../../core/api/types/PageableResult';
import { type StockItemTransactionDTO } from '../../../../core/api/types/stockItem/StockItemTransaction';
import { getParties } from '../../../../stock-lookups/stock-lookups.resource';
import { fetchAllStockItemTransactions, useStockItem, useStockItemTransactions } from '../../../stock-items.resource';
import TransactionsPrintAction from './transactions-print-action.component';

vi.mock('../../../stock-items.resource', () => ({
  fetchAllStockItemTransactions: vi.fn(),
  useStockItem: vi.fn(),
  useStockItemTransactions: vi.fn(),
}));

vi.mock('../../../../stock-lookups/stock-lookups.resource', () => ({
  getParties: vi.fn(),
}));

const mockGetParties = vi.mocked(getParties);

const mockUseConfig = vi.mocked(useConfig<ConfigObject>);
const mockShowModal = vi.mocked(showModal);
const mockShowSnackbar = vi.mocked(showSnackbar);
const mockFetchAllStockItemTransactions = vi.mocked(fetchAllStockItemTransactions);
const mockUseStockItem = vi.mocked(useStockItem);
const mockUseStockItemTransactions = vi.mocked(useStockItemTransactions);

const itemUuid = 'stock-item-uuid';

const patientTransactions = [
  { uuid: 'transaction-1', stockItemUuid: itemUuid, packagingUomName: 'Tablet', quantity: -2 },
  { uuid: 'transaction-2', stockItemUuid: itemUuid, packagingUomName: 'Tablet', quantity: -5 },
] as Array<StockItemTransactionDTO>;

const transactionRows = [{ id: 'row-1', date: '20-Oct-2026' }];

const toBinCardRow = (transaction: StockItemTransactionDTO) => ({ id: transaction.uuid });

const mockPatientTransactions = (results: typeof patientTransactions | undefined, isLoading = false) => {
  mockUseStockItemTransactions.mockReturnValue({
    items: results ? { results } : undefined,
    isLoading,
    error: null,
  } as ReturnType<typeof useStockItemTransactions>);
};

const renderPrintAction = (props: Partial<React.ComponentProps<typeof TransactionsPrintAction>> = {}) =>
  render(
    <TransactionsPrintAction
      itemUuid={itemUuid}
      columns={[]}
      data={transactionRows}
      toBinCardRow={toBinCardRow}
      {...props}
    />,
  );

const clickPrintMenuItem = async (user: ReturnType<typeof userEvent.setup>, name: RegExp) => {
  await user.click(screen.getByRole('button', { name: /^print$/i }));
  await user.click(screen.getByRole('menuitem', { name }));
};

describe('TransactionsPrintAction', () => {
  beforeEach(() => {
    mockUseConfig.mockReturnValue(getDefaultsFromConfigSchema(configSchema) as ConfigObject);
    mockUseStockItem.mockReturnValue({
      item: { drugName: 'Amoxicillin 500mg' },
      isLoading: false,
      error: null,
    } as ReturnType<typeof useStockItem>);
    mockPatientTransactions(patientTransactions);
  });

  it('opens the print menu when the Print button is clicked', async () => {
    const user = userEvent.setup();
    renderPrintAction();

    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^print$/i }));

    expect(screen.getByRole('menuitem', { name: /print stock card/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /print bin card/i })).toBeInTheDocument();
  });

  it('leaves out Print Bin Card when the Transactions table is empty', async () => {
    const user = userEvent.setup();
    renderPrintAction({ data: [] });

    await user.click(screen.getByRole('button', { name: /^print$/i }));

    expect(screen.getByRole('menuitem', { name: /print stock card/i })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /print bin card/i })).not.toBeInTheDocument();
  });

  it('leaves out Print Stock Card when the item has no patient transactions', async () => {
    const user = userEvent.setup();
    mockPatientTransactions([]);
    renderPrintAction();

    await user.click(screen.getByRole('button', { name: /^print$/i }));

    expect(screen.queryByRole('menuitem', { name: /print stock card/i })).not.toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /print bin card/i })).toBeInTheDocument();
  });

  it('shows Print Stock Card disabled while the patient transactions load', async () => {
    const user = userEvent.setup();
    mockPatientTransactions(undefined, true);
    renderPrintAction({ data: [] });

    await user.click(screen.getByRole('button', { name: /^print$/i }));

    expect(screen.getByRole('menuitem', { name: /print stock card/i })).toHaveAttribute('aria-disabled', 'true');
  });

  it('renders no Print button when neither card has anything to print', () => {
    mockPatientTransactions([]);
    renderPrintAction({ data: [] });

    expect(screen.queryByRole('button', { name: /^print$/i })).not.toBeInTheDocument();
  });

  it('prints every patient transaction for the current item on the Stock Card, without a balance column', async () => {
    const user = userEvent.setup();
    const allPatientTransactions = [
      ...patientTransactions,
      { uuid: 'transaction-3', stockItemUuid: itemUuid, packagingUomName: 'Tablet', quantity: -1 },
    ] as Array<StockItemTransactionDTO>;
    mockFetchAllStockItemTransactions.mockResolvedValue(allPatientTransactions);
    renderPrintAction();

    await clickPrintMenuItem(user, /print stock card/i);

    expect(mockFetchAllStockItemTransactions).toHaveBeenCalledWith(
      expect.objectContaining({ isPatientTransaction: 'true', stockItemUuid: itemUuid }),
    );
    await waitFor(() =>
      expect(mockShowModal).toHaveBeenCalledWith(
        'transactions-print-stockcard-preview-modal',
        expect.objectContaining({ title: 'Amoxicillin 500mg', data: allPatientTransactions }),
      ),
    );
    const { columns } = mockShowModal.mock.calls[0][1] as { columns: Array<{ key: string }> };
    expect(columns.map((column) => column.key)).not.toContain('balance');
  });

  it('prints every transaction at the filtered party on the Bin Card, not just the current page', async () => {
    const user = userEvent.setup();
    const columns = [{ key: 'date', header: 'Date' }];
    mockFetchAllStockItemTransactions.mockResolvedValue([
      { uuid: 'transaction-a' },
      { uuid: 'transaction-b' },
    ] as Array<StockItemTransactionDTO>);
    renderPrintAction({ columns, locationUuid: 'main-store-uuid', partyUuid: 'party-main-store' });

    await clickPrintMenuItem(user, /print bin card/i);

    expect(mockGetParties).not.toHaveBeenCalled();
    expect(mockFetchAllStockItemTransactions).toHaveBeenCalledWith(
      expect.objectContaining({ stockItemUuid: itemUuid, partyUuid: 'party-main-store' }),
    );
    expect(mockFetchAllStockItemTransactions.mock.calls[0][0]).not.toHaveProperty('locationUuid');
    await waitFor(() =>
      expect(mockShowModal).toHaveBeenCalledWith(
        'transactions-print-bincard-preview-modal',
        expect.objectContaining({
          title: 'Amoxicillin 500mg',
          columns,
          data: [{ id: 'transaction-a' }, { id: 'transaction-b' }],
        }),
      ),
    );
  });

  it('resolves locationUuid to partyUuid via getParties when partyUuid is not passed directly', async () => {
    const user = userEvent.setup();
    const columns = [{ key: 'date', header: 'Date' }];
    mockGetParties.mockResolvedValue({
      data: {
        results: [{ uuid: 'party-main-store', locationUuid: 'main-store-uuid', name: 'Main Store', tags: [] }],
      },
    } as FetchResponse<PageableResult<Party>>);
    mockFetchAllStockItemTransactions.mockResolvedValue([{ uuid: 'transaction-a' }] as Array<StockItemTransactionDTO>);
    renderPrintAction({ columns, locationUuid: 'main-store-uuid' });

    await clickPrintMenuItem(user, /print bin card/i);

    expect(mockGetParties).toHaveBeenCalled();
    expect(mockFetchAllStockItemTransactions).toHaveBeenCalledWith(
      expect.objectContaining({ stockItemUuid: itemUuid, partyUuid: 'party-main-store' }),
    );
    expect(mockFetchAllStockItemTransactions.mock.calls[0][0]).not.toHaveProperty('locationUuid');
  });

  it('prints an empty Bin Card when locationUuid has no matching party', async () => {
    const user = userEvent.setup();
    const columns = [{ key: 'date', header: 'Date' }];
    mockGetParties.mockResolvedValue({
      data: { results: [] },
    } as FetchResponse<PageableResult<Party>>);
    renderPrintAction({ columns, locationUuid: 'missing-location-uuid' });

    await clickPrintMenuItem(user, /print bin card/i);

    expect(mockFetchAllStockItemTransactions).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(mockShowModal).toHaveBeenCalledWith(
        'transactions-print-bincard-preview-modal',
        expect.objectContaining({ data: [] }),
      ),
    );
  });

  it('shows an error and no preview when the transactions fail to load', async () => {
    const user = userEvent.setup();
    mockFetchAllStockItemTransactions.mockRejectedValue(new Error('Internal Server Error'));
    renderPrintAction();

    await clickPrintMenuItem(user, /print bin card/i);

    await waitFor(() =>
      expect(mockShowSnackbar).toHaveBeenCalledWith(
        expect.objectContaining({ kind: 'error', subtitle: 'Internal Server Error' }),
      ),
    );
    expect(mockShowModal).not.toHaveBeenCalled();
  });

  it('shows an error snackbar and no preview when party lookup fails for a location filter', async () => {
    const user = userEvent.setup();
    mockGetParties.mockRejectedValue(new Error('Party lookup failed'));
    renderPrintAction({ locationUuid: 'main-store-uuid' });

    await clickPrintMenuItem(user, /print bin card/i);

    await waitFor(() =>
      expect(mockShowSnackbar).toHaveBeenCalledWith(
        expect.objectContaining({ kind: 'error', subtitle: 'Party lookup failed' }),
      ),
    );
    expect(mockFetchAllStockItemTransactions).not.toHaveBeenCalled();
    expect(mockShowModal).not.toHaveBeenCalled();
  });
});
