import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { type FetchResponse, openmrsFetch } from '@openmrs/esm-framework';
import {
  TASK_STOCKMANAGEMENT_STOCKOPERATIONS_APPROVE,
  TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE,
} from '../../constants';
import StockOperationTypesSelector from './stock-operation-types-selector.component';

const mockOpenmrsFetch = vi.mocked(openmrsFetch);

describe('StockOperationTypesSelector', () => {
  it('only offers the operation types the user can create', async () => {
    const user = userEvent.setup();
    mockOpenmrsFetch.mockImplementation((url: string) =>
      Promise.resolve({
        data: url.includes('/stockmanagement/session')
          ? {
              privileges: [
                { privilege: TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE, operationType: 'receipt' },
                { privilege: TASK_STOCKMANAGEMENT_STOCKOPERATIONS_APPROVE, operationType: 'disposed' },
              ],
            }
          : {
              results: [
                { operationType: 'receipt', name: 'Receipt' },
                { operationType: 'disposed', name: 'Disposal' },
              ],
            },
      } as FetchResponse),
    );

    render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <StockOperationTypesSelector />
      </SWRConfig>,
    );
    await user.click(await screen.findByText(/Start New/));

    expect(screen.getByText('Receipt')).toBeInTheDocument();
    expect(screen.queryByText('Disposal')).not.toBeInTheDocument();
  });

  it('excludes Stock Issue when allowStockIssueWithoutRequisition is false', async () => {
    const user = userEvent.setup();
    mockOpenmrsFetch.mockImplementation((url: string) => {
      if (url.includes('/stockmanagement/session')) {
        return Promise.resolve({
          data: {
            privileges: [
              { privilege: TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE, operationType: 'receipt' },
              { privilege: TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE, operationType: 'stockissue' },
            ],
          },
        } as FetchResponse);
      }
      if (url.includes('/systemsetting')) {
        return Promise.resolve({
          data: {
            results: [{ property: 'stockmanagement.allowStockIssueWithoutRequisition', value: 'false' }],
          },
        } as FetchResponse);
      }
      return Promise.resolve({
        data: {
          results: [
            { operationType: 'receipt', name: 'Receipt' },
            { operationType: 'stockissue', name: 'Stock Issue' },
          ],
        },
      } as FetchResponse);
    });

    render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <StockOperationTypesSelector />
      </SWRConfig>,
    );
    await user.click(await screen.findByText(/Start New/));

    expect(screen.getByText('Receipt')).toBeInTheDocument();
    expect(screen.queryByText('Stock Issue')).not.toBeInTheDocument();
  });

  it('includes Stock Issue when allowStockIssueWithoutRequisition is true', async () => {
    const user = userEvent.setup();
    mockOpenmrsFetch.mockImplementation((url: string) => {
      if (url.includes('/stockmanagement/session')) {
        return Promise.resolve({
          data: {
            privileges: [
              { privilege: TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE, operationType: 'receipt' },
              { privilege: TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE, operationType: 'stockissue' },
            ],
          },
        } as FetchResponse);
      }
      if (url.includes('/systemsetting')) {
        return Promise.resolve({
          data: {
            results: [{ property: 'stockmanagement.allowStockIssueWithoutRequisition', value: 'true' }],
          },
        } as FetchResponse);
      }
      return Promise.resolve({
        data: {
          results: [
            { operationType: 'receipt', name: 'Receipt' },
            { operationType: 'stockissue', name: 'Stock Issue' },
          ],
        },
      } as FetchResponse);
    });

    render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <StockOperationTypesSelector />
      </SWRConfig>,
    );
    await user.click(await screen.findByText(/Start New/));

    expect(screen.getByText('Receipt')).toBeInTheDocument();
    expect(screen.getByText('Stock Issue')).toBeInTheDocument();
  });

  it('fails safe by hiding Stock Issue when the system setting request fails', async () => {
    const user = userEvent.setup();
    mockOpenmrsFetch.mockImplementation((url: string) => {
      if (url.includes('/stockmanagement/session')) {
        return Promise.resolve({
          data: {
            privileges: [
              { privilege: TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE, operationType: 'receipt' },
              { privilege: TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE, operationType: 'stockissue' },
            ],
          },
        } as FetchResponse);
      }
      if (url.includes('/systemsetting')) {
        return Promise.reject(new Error('Forbidden'));
      }
      return Promise.resolve({
        data: {
          results: [
            { operationType: 'receipt', name: 'Receipt' },
            { operationType: 'stockissue', name: 'Stock Issue' },
          ],
        },
      } as FetchResponse);
    });

    render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <StockOperationTypesSelector />
      </SWRConfig>,
    );
    await user.click(await screen.findByText(/Start New/));

    expect(screen.getByText('Receipt')).toBeInTheDocument();
    expect(screen.queryByText('Stock Issue')).not.toBeInTheDocument();
  });
});
