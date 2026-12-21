import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form';
import { useConfig } from '@openmrs/esm-framework';
import { requisitionOperationTypeMock } from '@mocks';
import { type StockOperationType } from '../../../core/api/types/stockOperation/StockOperationType';
import { type StockOperationItemDtoSchema } from '../../validation-schema';
import useParties from '../hooks/useParties';
import BaseOperationDetailsFormStep from './base-operation-details-form-step';

vi.mock('../hooks/useParties', () => ({ default: vi.fn() }));
vi.mock('../hooks/useOperationTypePermisions', () => ({ default: vi.fn(() => ({})) }));
vi.mock('../input-components/users-selector.component', () => ({ default: () => null }));
vi.mock('../input-components/stock-operation-reason-selector.component', () => ({ default: () => null }));

const stockOperationType: StockOperationType = {
  ...requisitionOperationTypeMock,
  hasSource: true,
  hasDestination: true,
};

function setupStep(tag: string) {
  vi.mocked(useParties).mockReturnValue({
    sourceTags: [tag],
    destinationTags: [tag],
    sourceParties: [{ uuid: 'source-party-uuid' }],
    destinationParties: [{ uuid: 'destination-party-uuid' }],
    isLoading: false,
    error: undefined,
  } as never);

  let form: UseFormReturn<StockOperationItemDtoSchema>;
  const Wrapper = () => {
    form = useForm<StockOperationItemDtoSchema>();
    return (
      <FormProvider {...form}>
        <BaseOperationDetailsFormStep stockOperationType={stockOperationType} />
      </FormProvider>
    );
  };
  render(<Wrapper />);
  return form;
}

describe('BaseOperationDetailsFormStep', () => {
  beforeEach(() => {
    vi.mocked(useConfig).mockReturnValue({ mainStoreLocationTag: 'Central Store' });
  });

  it('prefills the source and destination when the only allowed tag is the configured main store tag', () => {
    const form = setupStep('Central Store');

    expect(form.getValues('sourceUuid')).toBe('source-party-uuid');
    expect(form.getValues('destinationUuid')).toBe('destination-party-uuid');
  });

  it('does not prefill the source and destination for any other tag', () => {
    const form = setupStep('Main Store');

    expect(form.getValues('sourceUuid')).toBeUndefined();
    expect(form.getValues('destinationUuid')).toBeUndefined();
  });

  it('marks remarks as optional and avoids repeating Location as a placeholder', () => {
    vi.mocked(useParties).mockReturnValue({
      sourceTags: [],
      destinationTags: [],
      sourceParties: [],
      destinationParties: [],
      isLoading: false,
      error: undefined,
    } as never);

    const noSourceType: StockOperationType = {
      ...requisitionOperationTypeMock,
      hasSource: false,
      hasDestination: false,
    };

    const Wrapper = () => {
      const form = useForm<StockOperationItemDtoSchema>();
      return (
        <FormProvider {...form}>
          <BaseOperationDetailsFormStep
            stockOperationType={noSourceType}
            stockOperation={{ destinationUuid: 'destination-party-uuid' } as never}
          />
        </FormProvider>
      );
    };
    render(<Wrapper />);

    expect(screen.getByRole('textbox', { name: 'Remarks (optional)' })).toBeInTheDocument();
    expect(
      screen.getByRole('combobox', {
        name: (_, element) =>
          element.getAttribute('placeholder') === 'Choose a location' &&
          element.getAttribute('name') === 'destinationUuid',
      }),
    ).toBeInTheDocument();
  });
});
