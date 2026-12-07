import React from 'react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen, waitFor, within } from '@testing-library/react';
import { type Session, userHasAccess, useSession } from '@openmrs/esm-framework';
import { type StockItemDTO } from '../core/api/types/stockItem/StockItem';
import { launchAddOrEditStockItemWorkspace } from './stock-item.utils';
import { useStockItemsPages } from './stock-items-table.resource';
import StockItemsTableComponent from './stock-items-table.component';

const mockUseStockItemsPages = vi.mocked(useStockItemsPages);
const mockUseSession = vi.mocked(useSession);
const mockUserHasAccess = vi.mocked(userHasAccess);
const mockHandleMutate = vi.fn();

vi.mock('./stock-items-table.resource', () => ({
  useStockItemsPages: vi.fn(),
}));

vi.mock('../utils', () => ({
  useHandleMutate: () => mockHandleMutate,
}));

vi.mock('./stock-item.utils', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  launchAddOrEditStockItemWorkspace: vi.fn(),
}));

describe('StockItemsTableComponent', () => {
  beforeEach(() => {
    mockUseSession.mockReturnValue({ user: { uuid: 'current-user' } } as Session);
    mockUserHasAccess.mockReturnValue(true);
    mockUseStockItemsPages.mockReturnValue({
      isLoading: false,
      items: Array(25)
        .fill(null)
        .map((_, index) => ({
          uuid: `item-${index}`,
          commonName: `Test Item ${index}`,
          drugUuid: index % 2 === 0 ? `drug-${index}` : null,
          conceptName: `Concept ${index}`,
          dispensingUnitName: `Unit ${index}`,
          defaultStockOperationsUoMName: `UoM ${index}`,
          reorderLevel: index * 10,
          reorderLevelUoMName: 'Units',
        })) as StockItemDTO[],
      pagination: {
        results: [],
        totalPages: 3,
        currentPage: 1,
        paginated: true,
        showNextButton: true,
        showPreviousButton: false,
        goTo: vi.fn(),
        goToNext: vi.fn(),
        goToPrevious: vi.fn(),
      },
      error: null,
      totalCount: 25,
      currentPageSize: 10,
      setPageSize: vi.fn(),
      pageSizes: [10, 20, 30],
      currentPage: 1,
      setCurrentPage: vi.fn(),
      isDrug: '',
      setDrug: vi.fn(),
      setSearchString: vi.fn(),
    });
  });

  it('renders initial state and UI elements correctly', async () => {
    const user = userEvent.setup();

    render(<StockItemsTableComponent />);

    expect(screen.getByRole('radio', { name: /all/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /^pharmaceuticals$/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /non-pharmaceuticals/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /import/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /settings/i })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: /filter table/i })).toBeInTheDocument();

    const settingsMenuButton = screen.getByRole('button', { name: /settings/i });
    await user.click(settingsMenuButton);
    await screen.findByText(/refresh/i);

    expect(screen.getByRole('button', { name: /^name$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /generic name/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /common name/i })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: /trade name/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /dispensing uom/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /bulk packaging/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reorder level/i })).toBeInTheDocument();
  });

  it('does not offer sorting on the actions column', () => {
    render(<StockItemsTableComponent />);

    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /actions/i })).not.toBeInTheDocument();
  });

  it('sorts Name by the displayed drug or concept name and opens the correct item', async () => {
    const user = userEvent.setup();
    mockUseStockItemsPages.mockReturnValue({
      ...mockUseStockItemsPages(),
      items: [
        {
          uuid: 'paracetamol-item',
          drugUuid: 'paracetamol-drug',
          drugName: 'Paracetamol 500mg',
          conceptName: 'Acetaminophen',
        },
        { uuid: 'gauze-item', drugUuid: null, conceptName: 'Gauze roll' },
        {
          uuid: 'amoxicillin-item',
          drugUuid: 'amoxicillin-drug',
          drugName: 'Amoxicillin 125mg/5ml',
          conceptName: 'Amoxicillin',
        },
      ] as StockItemDTO[],
      totalCount: 3,
    });
    render(<StockItemsTableComponent />);

    const getNames = () =>
      screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[1].textContent);
    const nameHeader = screen.getByRole('button', { name: /^name$/i });

    await user.click(nameHeader);
    expect(getNames()).toEqual(['Amoxicillin 125mg/5ml', 'Gauze roll', 'Paracetamol 500mg']);

    await user.click(within(screen.getAllByRole('row')[1]).getByRole('button', { name: 'Amoxicillin 125mg/5ml' }));
    expect(launchAddOrEditStockItemWorkspace).toHaveBeenLastCalledWith(
      expect.objectContaining({ uuid: 'amoxicillin-item', isDrug: true }),
    );

    await user.click(nameHeader);
    expect(getNames()).toEqual(['Paracetamol 500mg', 'Gauze roll', 'Amoxicillin 125mg/5ml']);

    await user.click(within(screen.getAllByRole('row')[1]).getByRole('button', { name: 'Paracetamol 500mg' }));
    expect(launchAddOrEditStockItemWorkspace).toHaveBeenLastCalledWith(
      expect.objectContaining({ uuid: 'paracetamol-item', isDrug: true }),
    );
  });

  it('displays skeleton loader when isLoading is true', () => {
    mockUseStockItemsPages.mockReturnValue({
      ...mockUseStockItemsPages,
      isLoading: true,
      items: [],
      pagination: undefined,
      totalCount: 0,
      currentPageSize: 0,
      currentPage: 0,
      setCurrentPage: function (value: React.SetStateAction<number>): void {
        throw new Error('Function not implemented.');
      },
      setPageSize: function (value: React.SetStateAction<number>): void {
        throw new Error('Function not implemented.');
      },
      pageSizes: [],
      error: undefined,
      isDrug: '',
      setDrug: undefined,
      setSearchString: function (value: any): void {
        throw new Error('Function not implemented.');
      },
    });

    render(<StockItemsTableComponent />);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('renders table rows correctly based on items prop', () => {
    render(<StockItemsTableComponent />);

    expect(screen.getByRole('cell', { name: /test item 0/i })).toBeInTheDocument();
    expect(screen.getAllByRole('cell', { name: /drug/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('cell', { name: /other/i }).length).toBeGreaterThan(0);
  });

  it("shows a drug's name under Name and its concept under Generic name", () => {
    mockUseStockItemsPages.mockReturnValue({
      ...mockUseStockItemsPages(),
      items: [
        {
          uuid: 'drug-item',
          drugUuid: 'drug-uuid',
          drugName: 'Paracetamol 500mg',
          conceptName: 'Acetaminophen',
          commonName: 'Panadol',
        },
        { uuid: 'other-item', drugUuid: null, conceptName: 'Gauze roll', commonName: 'Gauze' },
      ] as StockItemDTO[],
      totalCount: 2,
    });
    render(<StockItemsTableComponent />);

    // A sortable header's text starts with Carbon's hidden sort description
    const columns = screen
      .getAllByRole('columnheader')
      .map((header) => header.textContent.replace(/^Click to sort rows by .* order/, ''));
    const cellsUnder = (column: string, rowIndex: number) =>
      within(screen.getAllByRole('row')[rowIndex + 1]).getAllByRole('cell')[columns.indexOf(column)].textContent;

    expect(cellsUnder('Name', 0)).toBe('Paracetamol 500mg');
    expect(cellsUnder('Generic name', 0)).toBe('Acetaminophen');
    expect(cellsUnder('Name', 1)).toBe('Gauze roll');
    expect(cellsUnder('Generic name', 1)).toBe('');
  });

  it('updates search input and triggers search function', async () => {
    const user = userEvent.setup();

    render(<StockItemsTableComponent />);

    const searchInput = screen.getByRole('searchbox');
    await user.type(searchInput, 'test search');
    await waitFor(
      () => {
        expect(mockUseStockItemsPages().setSearchString).toHaveBeenCalledWith('test search');
      },
      { timeout: 2000 },
    );
  });

  it('updates pagination when page or page size changes', async () => {
    const user = userEvent.setup();
    render(<StockItemsTableComponent />);

    const nextPageButton = screen.getByLabelText(/next page/i);
    await user.click(nextPageButton);
    expect(mockUseStockItemsPages().setCurrentPage).toHaveBeenCalled();

    const pageSizeSelect = screen.getByLabelText(/items per page/i);
    await user.selectOptions(pageSizeSelect, '20');
    expect(mockUseStockItemsPages().setPageSize).toHaveBeenCalledWith(20);
  });

  it('triggers handleRefresh when refresh button is clicked', async () => {
    const user = userEvent.setup();
    render(<StockItemsTableComponent />);

    const menuButton = screen.getByTestId('stock-items-menu');
    expect(menuButton).toBeInTheDocument();
    await user.click(menuButton);

    const refreshButton = await screen.findByText(/refresh/i);
    expect(refreshButton).toBeInTheDocument();
    await user.click(refreshButton);
    await waitFor(() => {
      expect(mockHandleMutate).toHaveBeenCalledWith(expect.stringContaining('/stockmanagement/stockitem'));
    });
  });

  it('triggers launchAddOrEditStockItemWorkspace when edit button is clicked', async () => {
    const user = userEvent.setup();
    render(<StockItemsTableComponent />);

    const editButtons = screen.getAllByLabelText(/edit stock item/i);
    await user.click(editButtons[0]);

    expect(launchAddOrEditStockItemWorkspace).toHaveBeenCalledWith(expect.objectContaining({ uuid: 'item-0' }));
  });

  it('renders an error state instead of the empty list when loading fails', () => {
    mockUseStockItemsPages.mockReturnValue({
      ...mockUseStockItemsPages(),
      items: [],
      totalCount: 0,
      error: new Error('Failed to load stock items'),
    });

    render(<StockItemsTableComponent />);

    expect(screen.getByText(/error state/i)).toBeInTheDocument();
    expect(screen.queryByText(/no stock items to display/i)).not.toBeInTheDocument();
  });

  it('hides add, import, and edit controls when the user lacks the mutate privilege', () => {
    mockUserHasAccess.mockReturnValue(false);

    render(<StockItemsTableComponent />);

    expect(screen.queryByRole('button', { name: /import/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add stock item/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: /actions/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/edit stock item/i)).not.toBeInTheDocument();
  });
});
