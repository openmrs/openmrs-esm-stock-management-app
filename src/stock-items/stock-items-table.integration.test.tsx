import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen, waitFor } from '@testing-library/react';
import { type StockItemDTO } from '../core/api/types/stockItem/StockItem';
import { type StockItemFilter, useStockItems } from './stock-items.resource';
import StockItemsTableComponent from './stock-items-table.component';

vi.mock('./stock-items.resource', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useStockItems: vi.fn(),
}));

vi.mock('../utils', () => ({
  useHandleMutate: () => vi.fn(),
}));

vi.mock('./stock-item.utils', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  launchAddOrEditStockItemWorkspace: vi.fn(),
}));

const mockUseStockItems = vi.mocked(useStockItems);

const allItems: StockItemDTO[] = Array.from({ length: 25 }, (_, index) => ({
  uuid: `item-${index}`,
  drugUuid: `drug-${index}`,
  drugName: index === 0 ? 'Paracetamol 500mg' : `Stock Drug ${index}`,
  conceptName: `Concept ${index}`,
  dispensingUnitName: 'Tablet',
  defaultStockOperationsUoMName: 'Box',
})) as StockItemDTO[];

describe('StockItemsTableComponent (integration)', () => {
  beforeEach(() => {
    mockUseStockItems.mockImplementation((filter: StockItemFilter) => {
      const query = (filter?.q ?? '').trim().toLowerCase();
      const matching = allItems.filter((item) => {
        if (filter?.isDrug === 'true' && !item.drugUuid) {
          return false;
        }
        if (filter?.isDrug === 'false' && item.drugUuid) {
          return false;
        }
        return !query || item.drugName?.toLowerCase().includes(query);
      });

      const limit = filter?.limit ?? 10;
      const start = (filter?.startIndex ?? 0) * limit;

      return {
        items: {
          results: matching.slice(start, start + limit),
          totalCount: matching.length,
        },
        isLoading: false,
        error: undefined,
      } as ReturnType<typeof useStockItems>;
    });
  });

  it('resets to page 1 and displays matching items when searching from page 2', async () => {
    const user = userEvent.setup();
    render(<StockItemsTableComponent />);

    expect(screen.getByText('Paracetamol 500mg')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next page/i }));
    expect(await screen.findByText('Stock Drug 10')).toBeInTheDocument();
    expect(screen.queryByText('Paracetamol 500mg')).not.toBeInTheDocument();

    await user.type(screen.getByRole('searchbox'), 'Paracetamol');

    await waitFor(
      () => {
        expect(screen.getByText('Paracetamol 500mg')).toBeInTheDocument();
      },
      { timeout: 2500 },
    );
    expect(screen.queryByText('No stock items to display')).not.toBeInTheDocument();
    expect(screen.getByText(/1\s*[–-]\s*1 of 1 item/i)).toBeInTheDocument();
  });

  it('keeps the user on page 2 after the mount-time empty search debounce settles', async () => {
    const user = userEvent.setup();
    render(<StockItemsTableComponent />);

    await user.click(screen.getByRole('button', { name: /next page/i }));
    expect(await screen.findByText('Stock Drug 10')).toBeInTheDocument();

    // Wait past the 1000ms mount debounce of searchInput=''
    await new Promise((resolve) => setTimeout(resolve, 1200));

    expect(screen.getByText('Stock Drug 10')).toBeInTheDocument();
    expect(screen.queryByText('Paracetamol 500mg')).not.toBeInTheDocument();
  });

  it('resets to page 1 when changing page size from page 2+', async () => {
    const user = userEvent.setup();
    render(<StockItemsTableComponent />);

    await user.click(screen.getByRole('button', { name: /next page/i }));
    await user.click(screen.getByRole('button', { name: /next page/i }));
    expect(await screen.findByText('Stock Drug 20')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/items per page/i), '30');

    expect(await screen.findByText('Paracetamol 500mg')).toBeInTheDocument();
    expect(screen.getByText('Stock Drug 24')).toBeInTheDocument();
    expect(screen.getByText(/1\s*[–-]\s*25 of 25 items/i)).toBeInTheDocument();
  });
});
