import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { FormProvider, useForm } from 'react-hook-form';
import { useConfig } from '@openmrs/esm-framework';
import StockOperationReview, { type ReviewAction } from './stock-operation-review.component';
import { type StockOperationType } from '../../../core/api/types/stockOperation/StockOperationType';
import { type StockOperationItemDtoSchema } from '../../validation-schema';

vi.mock('../hooks/useParties', () => ({
  default: () => ({
    parties: [
      { uuid: 'supplier-party', name: 'SMV Donor' },
      { uuid: 'store-party', name: 'Main Store' },
    ],
  }),
}));
vi.mock('../../../stock-lookups/stock-lookups.resource', () => ({
  useUser: (uuid: string) => ({ data: uuid ? { person: { display: 'Super User' } } : {} }),
  useConcept: (uuid: string) => ({
    items: uuid ? { answers: [{ uuid: 'damaged-reason', display: 'Damaged' }] } : {},
  }),
}));
vi.mock('./stock-operation-item-cell.component', () => ({
  default: ({ stockItemUuid }) => <>{`item ${stockItemUuid}`}</>,
}));
vi.mock('./stock-operation-item-batch-no-cell.component', () => ({ default: ({ batchNo }) => <>{batchNo}</> }));
vi.mock('./stock-operation-item-expiry-cell.component', () => ({ default: () => <>31/01/2028</> }));
vi.mock('./quantity-uom-cell.component', () => ({ default: () => <>Each</> }));

const receipt = { name: 'Receipt', operationType: 'receipt', hasDestination: true } as StockOperationType;
const adjustment = { name: 'Adjustment', operationType: 'adjustment', hasDestination: false } as StockOperationType;
const requisition = { name: 'Requisition', operationType: 'requisition', hasDestination: true } as StockOperationType;

function Review({
  action,
  type,
  values,
}: {
  action: ReviewAction;
  type: StockOperationType;
  values: Partial<StockOperationItemDtoSchema>;
}) {
  const form = useForm<StockOperationItemDtoSchema>({ defaultValues: values as StockOperationItemDtoSchema });
  return (
    <FormProvider {...form}>
      <StockOperationReview action={action} stockOperationType={type} />
    </FormProvider>
  );
}

const receiptValues = {
  operationDate: new Date(2026, 10, 25),
  sourceUuid: 'supplier-party',
  destinationUuid: 'store-party',
  responsiblePersonUuid: 'super-user',
  remarks: 'Delivery note 42',
  stockOperationItems: [
    { uuid: 'line-1', stockItemUuid: 'gauze', batchNo: 'B-1', quantity: 5, stockItemPackagingUOMUuid: 'each' },
  ],
} as Partial<StockOperationItemDtoSchema>;

function detail(label: string) {
  return within(screen.getByText(label).closest('div')).getByRole('definition');
}

describe('StockOperationReview', () => {
  it('summarises the details and lines', () => {
    render(<Review action="complete" type={receipt} values={receiptValues} />);

    expect(screen.getByRole('heading', { name: 'Review Receipt' })).toBeInTheDocument();
    expect(detail('Operation Date')).toHaveTextContent('25/11/2026');
    expect(detail('From')).toHaveTextContent('SMV Donor');
    expect(detail('To')).toHaveTextContent('Main Store');
    expect(detail('Responsible Person')).toHaveTextContent('Super User');
    expect(detail('Remarks')).toHaveTextContent('Delivery note 42');

    const [, line] = screen.getAllByRole('row');
    expect(line).toHaveTextContent(/item gauze.*B-1.*31\/01\/2028.*5.*Each/);
  });

  it.each([
    { action: 'complete', text: "Completing this operation updates stock levels. You can't undo it." },
    { action: 'dispatch', text: 'Dispatching this operation sends the items to the destination.' },
    { action: 'submit', text: 'Submitting this operation sends it for approval.' },
  ] as const)('says what $action will do', ({ action, text }) => {
    render(<Review action={action} type={receipt} values={receiptValues} />);

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("says completing a requisition doesn't change stock levels", () => {
    render(<Review action="complete" type={requisition} values={receiptValues} />);

    expect(screen.getByText("Completing this requisition doesn't change stock levels.")).toBeInTheDocument();
    expect(screen.queryByText(/updates stock levels/)).not.toBeInTheDocument();
  });

  it('shows the location and reason for an adjustment, and the name typed for another person', () => {
    vi.mocked(useConfig).mockReturnValue({ stockAdjustmentReasonUUID: 'adjustment-reasons' });
    render(
      <Review
        action="complete"
        type={adjustment}
        values={{
          ...receiptValues,
          destinationUuid: undefined,
          sourceUuid: 'store-party',
          reasonUuid: 'damaged-reason',
          responsiblePersonUuid: 'Other',
          responsiblePersonOther: 'Night storekeeper',
        }}
      />,
    );

    expect(detail('Location')).toHaveTextContent('Main Store');
    expect(screen.queryByText('To')).not.toBeInTheDocument();
    expect(detail('Reason')).toHaveTextContent('Damaged');
    expect(detail('Responsible Person')).toHaveTextContent('Night storekeeper');
  });
});
