import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { type FetchResponse, launchWorkspace2, openmrsFetch } from '@openmrs/esm-framework';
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
    await user.click(await screen.findByRole('button', { name: 'Start new' }));

    expect(screen.getByRole('menuitem', { name: 'Receipt' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Disposal' })).not.toBeInTheDocument();
  });

  it('opens the form for the operation type picked from Start new', async () => {
    const user = userEvent.setup();
    mockOpenmrsFetch.mockImplementation((url: string) =>
      Promise.resolve({
        data: url.includes('/stockmanagement/session')
          ? { privileges: [{ privilege: TASK_STOCKMANAGEMENT_STOCKOPERATIONS_MUTATE, operationType: 'receipt' }] }
          : { results: [{ operationType: 'receipt', name: 'Receipt' }] },
      } as FetchResponse),
    );

    render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <StockOperationTypesSelector />
      </SWRConfig>,
    );
    await user.click(await screen.findByRole('button', { name: 'Start new' }));
    await user.click(screen.getByRole('menuitem', { name: 'Receipt' }));

    expect(launchWorkspace2).toHaveBeenCalledWith(
      'stock-operation-form-workspace',
      expect.objectContaining({ stockOperationType: expect.objectContaining({ operationType: 'receipt' }) }),
    );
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
    await user.click(await screen.findByRole('button', { name: 'Start new' }));

    expect(screen.getByRole('menuitem', { name: 'Receipt' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Stock Issue' })).not.toBeInTheDocument();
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
    await user.click(await screen.findByRole('button', { name: 'Start new' }));

    expect(screen.getByRole('menuitem', { name: 'Receipt' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Stock Issue' })).toBeInTheDocument();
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
    await user.click(await screen.findByRole('button', { name: 'Start new' }));

    expect(screen.getByRole('menuitem', { name: 'Receipt' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Stock Issue' })).not.toBeInTheDocument();
  });
});
