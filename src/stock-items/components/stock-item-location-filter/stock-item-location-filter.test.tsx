import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useStockTagLocations } from '../../../stock-lookups/stock-lookups.resource';
import StockItemLocationFilter from './stock-item-location-filter.component';

vi.mock('../../../stock-lookups/stock-lookups.resource', () => ({
  useStockTagLocations: vi.fn(),
}));

const mockedUseStockTagLocations = vi.mocked(useStockTagLocations);

const TestHarness: React.FC<{ onLocationIdChange: (locationId: string) => void }> = ({ onLocationIdChange }) => {
  const { control } = useForm();
  return (
    <StockItemLocationFilter
      control={control}
      controllerName="locationUuid"
      name="locationFilter"
      placeholder="Filter by Location"
      onLocationIdChange={onLocationIdChange}
    />
  );
};

describe('StockItemLocationFilter', () => {
  beforeEach(() => {
    mockedUseStockTagLocations.mockReturnValue({
      stockLocations: [
        { resourceType: 'Location', id: 'loc-main-store', name: 'Main Store' },
        { resourceType: 'Location', id: 'loc-pharmacy', name: 'Main Pharmacy' },
        { resourceType: 'Location', id: 'loc-dispensary', name: 'Dispensary' },
      ],
      isLoading: false,
      error: undefined,
      mutate: vi.fn(),
    });
  });

  it('filters locations by typed input, selects a location, and allows clearing it', async () => {
    const user = userEvent.setup();
    const onLocationIdChange = vi.fn();
    render(<TestHarness onLocationIdChange={onLocationIdChange} />);

    const combobox = screen.getByRole('combobox', { name: /location/i });
    await user.type(combobox, 'Phar');

    expect(screen.getByRole('option', { name: 'Main Pharmacy' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Main Store' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('option', { name: 'Main Pharmacy' }));

    expect(onLocationIdChange).toHaveBeenLastCalledWith('loc-pharmacy');
    expect(combobox).toHaveValue('Main Pharmacy');

    // Reopening the dropdown while a location is selected still offers the full list
    await user.click(screen.getByRole('button', { name: /open/i }));
    expect(screen.getByRole('option', { name: 'Main Store' })).toBeInTheDocument();

    // Clear (X) button remains available and resets the location filter
    const clearButton = screen.getByRole('button', { name: /clear selected item/i });
    await user.click(clearButton);

    expect(onLocationIdChange).toHaveBeenLastCalledWith('');
    expect(combobox).toHaveValue('');
  });
});
