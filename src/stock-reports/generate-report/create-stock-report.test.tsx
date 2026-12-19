import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { showSnackbar, useConfig } from '@openmrs/esm-framework';
import { mockWorkspace2Props } from '@mocks';
import { DATE_PICKER_FORMAT } from '../../constants';
import { createBatchJob } from '../../stock-batch/stock-batch.resource';
import { useConcept, useStockTagLocations } from '../../stock-lookups/stock-lookups.resource';
import { useReportTypes } from '../stock-reports.resource';
import CreateReport from './create-stock-report.workspace';

vi.mock('../../stock-batch/stock-batch.resource', () => ({ createBatchJob: vi.fn() }));
vi.mock('../../stock-lookups/stock-lookups.resource', () => ({
  useConcept: vi.fn(),
  useStockTagLocations: vi.fn(),
}));
vi.mock('../stock-reports.resource', () => ({ useReportTypes: vi.fn() }));
vi.mock('../../utils', () => ({ useHandleMutate: vi.fn(() => vi.fn()) }));

const reportTypes = [
  {
    name: 'Stock Expiry Report',
    systemName: 'STOCK_EXPIRY_REPORT',
    parameters: ['StartDate', 'EndDate', 'Location'],
  },
  {
    name: 'Stock Forecast Report',
    systemName: 'STOCK_FORECAST_REPORT',
    parameters: ['StartDate', 'EndDate', 'Location', 'Limit'],
  },
  {
    name: 'Most Moving Items/Least Moving Items',
    systemName: 'MOST_LEAST_MOVING_STOCK_REPORT',
    parameters: ['StartDate', 'EndDate', 'Location', 'Limit'],
  },
  {
    name: 'Stock Consumption Report',
    systemName: 'STOCK_CONSUMPTION_REPORT',
    parameters: ['StartDate', 'EndDate', 'Location', 'InventoryGroupBy'],
  },
  {
    name: 'Fulfillment Prescriptions Report',
    systemName: 'FULFILLMENT_PRESCRIPTIONS_REPORT',
    parameters: ['StartDate', 'EndDate', 'StockItemCategory', 'Location', 'Fullfillment'],
  },
];

const renderForm = () => {
  const props = mockWorkspace2Props({});
  render(<CreateReport {...props} />);
  return props;
};

const selectReport = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.click(screen.getByRole('combobox', { name: 'Report name' }));
  await user.click(screen.getByRole('option', { name }));
  // The report's fields appear once the form has processed the selection
  await screen.findByRole('combobox', { name: 'Location' });
};

const typeDate = (label: string, value: string) => {
  const input = screen.getByRole('textbox', { name: `${label} (${DATE_PICKER_FORMAT})` });
  fireEvent.change(input, { target: { value } });
  // flatpickr commits a typed date on Enter
  fireEvent.keyDown(input, { key: 'Enter', code: 'Enter', keyCode: 13 });
  return input;
};

const save = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: /save/i }));

const getParameters = () => vi.mocked(createBatchJob).mock.calls[0][0].parameters as string;

describe('CreateReport', () => {
  beforeEach(() => {
    vi.mocked(useConfig).mockReturnValue({ stockItemCategoryUUID: 'category-uuid' });
    vi.mocked(useReportTypes).mockReturnValue({ reportTypes, isLoading: false } as never);
    vi.mocked(useConcept).mockReturnValue({ items: { answers: [] } } as never);
    vi.mocked(useStockTagLocations).mockReturnValue({
      stockLocations: [{ id: 'location-uuid', name: 'Main Store' }],
    } as never);
    vi.mocked(createBatchJob).mockResolvedValue({ status: 201 } as never);
  });

  describe('labels', () => {
    it('labels each combobox once', async () => {
      const user = userEvent.setup();
      renderForm();
      await selectReport(user, 'Fulfillment Prescriptions Report');

      expect(screen.getAllByText('Report name')).toHaveLength(1);
      expect(screen.getAllByText('Stock Item Category')).toHaveLength(1);
    });

    it('groups the fulfillment checkboxes under a legend', async () => {
      const user = userEvent.setup();
      renderForm();
      await selectReport(user, 'Fulfillment Prescriptions Report');

      const group = screen.getByRole('group', { name: 'Fulfillment' });
      expect(
        within(group)
          .getAllByRole('checkbox')
          .map((checkbox) => checkbox.getAttribute('id')),
      ).toEqual(['allFulfillment', 'fullFulfillment', 'partialFulfillment', 'noneFulfillment']);
    });
  });

  describe('clearing the report name', () => {
    it('hides the cleared report fields', async () => {
      const user = userEvent.setup();
      renderForm();
      await selectReport(user, 'Stock Expiry Report');

      await user.click(screen.getByRole('button', { name: 'Clear selected item' }));

      await waitFor(() => expect(screen.queryByRole('combobox', { name: 'Location' })).not.toBeInTheDocument());
      expect(screen.getByRole('combobox', { name: 'Report name' })).toHaveValue('');
    });

    it('starts the report over when it is cleared and chosen again', async () => {
      const user = userEvent.setup();
      renderForm();
      await selectReport(user, 'Stock Expiry Report');
      await user.selectOptions(screen.getByRole('combobox', { name: 'Location' }), 'Main Store');

      await user.click(screen.getByRole('button', { name: 'Clear selected item' }));
      await selectReport(user, 'Stock Expiry Report');
      typeDate('Start date', '01/01/2026');
      typeDate('End date', '31/01/2026');
      await save(user);

      expect(screen.getByRole('combobox', { name: 'Location' })).toHaveValue('');
      expect(await screen.findByText(/location/i, { selector: '.cds--form-requirement' })).toBeInTheDocument();
      expect(createBatchJob).not.toHaveBeenCalled();
    });
  });

  describe('switching reports', () => {
    it("doesn't send a value the report's fields no longer show", async () => {
      const user = userEvent.setup();
      renderForm();
      await selectReport(user, 'Stock Consumption Report');
      await user.selectOptions(await screen.findByRole('combobox', { name: 'Inventory by' }), 'Stock Item');

      // Stock Expiry Report has no Inventory by, so the field unmounts and comes back empty
      await selectReport(user, 'Stock Expiry Report');
      await selectReport(user, 'Stock Consumption Report');
      expect(await screen.findByRole('combobox', { name: 'Inventory by' })).toHaveValue('');

      await user.selectOptions(screen.getByRole('combobox', { name: 'Location' }), 'Main Store');
      typeDate('Start date', '01/01/2026');
      typeDate('End date', '31/01/2026');
      await save(user);

      await waitFor(() => expect(createBatchJob).toHaveBeenCalledTimes(1));
      expect(getParameters()).not.toContain('param.InventoryGroupBy.value=StockItemOnly');
    });

    it('clears a field that stays on screen, so what it shows is what gets sent', async () => {
      const user = userEvent.setup();
      renderForm();
      await selectReport(user, 'Stock Consumption Report');
      await user.selectOptions(screen.getByRole('combobox', { name: 'Location' }), 'Main Store');

      await selectReport(user, 'Stock Expiry Report');
      typeDate('Start date', '01/01/2026');
      typeDate('End date', '31/01/2026');
      await save(user);

      expect(screen.getByRole('combobox', { name: 'Location' })).toHaveValue('');
      expect(await screen.findByText(/location/i, { selector: '.cds--form-requirement' })).toBeInTheDocument();
      expect(createBatchJob).not.toHaveBeenCalled();
    });
  });

  describe('saving an incomplete form', () => {
    it('marks the missing fields instead of listing them in a toast', async () => {
      const user = userEvent.setup();
      renderForm();
      await selectReport(user, 'Stock Expiry Report');

      await save(user);

      expect(await screen.findByText(/Start Date is required/)).toBeInTheDocument();
      expect(screen.getByText(/End Date is required/)).toBeInTheDocument();
      expect(screen.getByText('Location is required')).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: `Start date (${DATE_PICKER_FORMAT})` })).toHaveAttribute(
        'data-invalid',
        'true',
      );
      expect(showSnackbar).not.toHaveBeenCalled();
      expect(createBatchJob).not.toHaveBeenCalled();
    });

    it('marks the report name when no report is chosen', async () => {
      const user = userEvent.setup();
      renderForm();

      await save(user);

      expect(await screen.findByText('Report Name Required')).toBeInTheDocument();
      expect(createBatchJob).not.toHaveBeenCalled();
    });

    it('clears the location error once a location is chosen', async () => {
      const user = userEvent.setup();
      renderForm();
      await selectReport(user, 'Stock Expiry Report');
      await save(user);
      expect(await screen.findByText('Location is required')).toBeInTheDocument();

      await user.selectOptions(screen.getByRole('combobox', { name: 'Location' }), 'Main Store');

      await waitFor(() => expect(screen.queryByText('Location is required')).not.toBeInTheDocument());
    });
  });

  describe('saving fails', () => {
    const fillAndSave = async (user: ReturnType<typeof userEvent.setup>) => {
      const { closeWorkspace } = renderForm();
      await selectReport(user, 'Stock Expiry Report');
      await user.selectOptions(screen.getByRole('combobox', { name: 'Location' }), 'Main Store');
      typeDate('Start date', '01/01/2026');
      typeDate('End date', '31/01/2026');
      await save(user);
      await waitFor(() => expect(createBatchJob).toHaveBeenCalledTimes(1));
      return closeWorkspace;
    };

    it("keeps the form open with what was entered and shows the server's message", async () => {
      vi.mocked(createBatchJob).mockRejectedValue({
        responseBody: { error: { message: 'The location is not a stock location' } },
      });
      const user = userEvent.setup();
      const closeWorkspace = await fillAndSave(user);

      await waitFor(() =>
        expect(showSnackbar).toHaveBeenCalledWith(
          expect.objectContaining({ kind: 'error', subtitle: 'The location is not a stock location' }),
        ),
      );
      expect(closeWorkspace).not.toHaveBeenCalled();
      expect(screen.getByRole('combobox', { name: 'Location' })).toHaveValue('location-uuid');
      expect(screen.getByRole('textbox', { name: `Start date (${DATE_PICKER_FORMAT})` })).toHaveValue('01/01/2026');
    });

    it('keeps the form open when the report is not queued', async () => {
      vi.mocked(createBatchJob).mockResolvedValue({ status: 200 } as never);
      const user = userEvent.setup();
      const closeWorkspace = await fillAndSave(user);

      await waitFor(() => expect(showSnackbar).toHaveBeenCalledWith(expect.objectContaining({ kind: 'error' })));
      expect(closeWorkspace).not.toHaveBeenCalled();
    });

    it('closes the form once the report is queued', async () => {
      const user = userEvent.setup();
      const closeWorkspace = await fillAndSave(user);

      await waitFor(() => expect(closeWorkspace).toHaveBeenCalled());
    });
  });

  describe('Enter in a date field', () => {
    it('displays the expected date format in the label for date inputs', async () => {
      const user = userEvent.setup();
      renderForm();
      await selectReport(user, 'Stock Expiry Report');

      expect(screen.getByRole('textbox', { name: `Start date (${DATE_PICKER_FORMAT})` })).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: `End date (${DATE_PICKER_FORMAT})` })).toBeInTheDocument();
    });

    it('commits the date without submitting a form that is otherwise complete', async () => {
      const user = userEvent.setup();
      const { closeWorkspace } = renderForm();
      await selectReport(user, 'Stock Expiry Report');
      await user.selectOptions(screen.getByRole('combobox', { name: 'Location' }), 'Main Store');
      typeDate('Start date', '01/01/2026');

      const endDate = screen.getByRole('textbox', { name: `End date (${DATE_PICKER_FORMAT})` });
      await user.clear(endDate);
      await user.type(endDate, '31/01/2026{Enter}');

      await waitFor(() => expect(endDate).toHaveValue('31/01/2026'));
      expect(createBatchJob).not.toHaveBeenCalled();
      expect(closeWorkspace).not.toHaveBeenCalled();

      await save(user);

      await waitFor(() => expect(createBatchJob).toHaveBeenCalledTimes(1));
      expect(getParameters()).toContain('param.EndDate.value.desc=31-Jan-2026');
    });
  });

  describe('Limit', () => {
    const fillRequiredFields = async (user: ReturnType<typeof userEvent.setup>, reportName: string) => {
      await selectReport(user, reportName);
      await user.selectOptions(screen.getByRole('combobox', { name: 'Location' }), 'Main Store');
      typeDate('Start date', '01/01/2026');
      typeDate('End date', '31/01/2026');
    };

    it('starts empty and sends what is typed as a number', async () => {
      const user = userEvent.setup();
      renderForm();
      await fillRequiredFields(user, 'Most Moving Items/Least Moving Items');

      const limit = screen.getByRole('spinbutton', { name: 'Limit' });
      expect(limit).toHaveValue(null);

      await user.type(limit, '5');
      expect(limit).toHaveValue(5);

      await save(user);

      await waitFor(() => expect(createBatchJob).toHaveBeenCalledTimes(1));
      expect(getParameters()).toContain('param.Limit.value=5\r\n');
    });

    it('uses the real default when a typed limit is cleared', async () => {
      const user = userEvent.setup();
      renderForm();
      await fillRequiredFields(user, 'Stock Forecast Report');

      const limit = screen.getByRole('spinbutton', { name: 'Limit' });
      await user.type(limit, '5');
      await user.clear(limit);
      await save(user);

      await waitFor(() => expect(createBatchJob).toHaveBeenCalledTimes(1));
      expect(getParameters()).toContain('param.Limit.value=4\r\n');
    });

    it('uses the real default when left empty', async () => {
      const user = userEvent.setup();
      renderForm();
      await fillRequiredFields(user, 'Stock Forecast Report');

      await save(user);

      await waitFor(() => expect(createBatchJob).toHaveBeenCalledTimes(1));
      expect(getParameters()).toContain('param.Limit.value=4\r\n');
    });
  });

  it('accepts future dates on the Stock Expiry Report', async () => {
    const user = userEvent.setup();
    renderForm();
    await selectReport(user, 'Stock Expiry Report');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Location' }), 'Main Store');
    typeDate('Start date', '01/01/2099');
    typeDate('End date', '31/03/2099');
    await save(user);

    await waitFor(() => expect(createBatchJob).toHaveBeenCalledTimes(1));
    expect(getParameters()).toContain('param.EndDate.value.desc=31-Mar-2099');
  });

  it('sends the Fulfillment options ticked, whichever is ticked first', async () => {
    const user = userEvent.setup();
    renderForm();
    await selectReport(user, 'Fulfillment Prescriptions Report');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Location' }), 'Main Store');
    typeDate('Start date', '01/01/2026');
    typeDate('End date', '31/01/2026');
    await user.click(screen.getByRole('checkbox', { name: 'Full Fulfillment' }));
    await user.click(screen.getByRole('checkbox', { name: 'Partial Fulfillment' }));
    await save(user);

    await waitFor(() => expect(createBatchJob).toHaveBeenCalledTimes(1));
    expect(getParameters()).toContain('param.Fullfillment.value=Full,Partial');
  });
});
