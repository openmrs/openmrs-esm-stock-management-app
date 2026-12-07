import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { showSnackbar } from '@openmrs/esm-framework';
import StockOperationSubmissionFormStep from './stock-operation-submission-form-step.component';
import { launchStockOperationsModal } from '../../stock-operation.utils';
import { deleteStockOperationItem, updateStockOperation } from '../../stock-operations.resource';
import { type StockOperationDTO } from '../../../core/api/types/stockOperation/StockOperationDTO';
import { type StockOperationItemDTO } from '../../../core/api/types/stockOperation/StockOperationItemDTO';
import { type StockOperationType } from '../../../core/api/types/stockOperation/StockOperationType';
import { type RecordPermission } from '../../../core/api/types/RecordPermission';

vi.mock('../../stock-operation.utils', () => ({ launchStockOperationsModal: vi.fn() }));
vi.mock('../../stock-operations.resource', () => ({
  updateStockOperation: vi.fn(),
  createStockOperation: vi.fn(),
  deleteStockOperationItem: vi.fn(),
}));
vi.mock('../../../utils', () => ({ useHandleMutate: () => vi.fn() }));

const schema = z.object({
  responsiblePersonUuid: z.string().min(1),
  stockOperationItems: z.array(z.object({ uuid: z.string(), expiration: z.date().optional() })),
});

function Operation({
  type,
  approval,
  valid,
  status = 'NEW',
  permission = { canEdit: true },
  unsaved = false,
  items = [],
  savedItems,
  onPrevious,
  onNext,
  dismissWorkspace,
}: {
  type: string;
  approval: boolean;
  valid: boolean;
  status?: StockOperationDTO['status'];
  permission?: Partial<RecordPermission> | null;
  unsaved?: boolean;
  items?: Array<{ uuid: string; expiration?: Date }>;
  savedItems?: Array<Partial<StockOperationItemDTO>>;
  onPrevious?: () => void;
  onNext?: () => void;
  dismissWorkspace?: () => void;
}) {
  const form = useForm({
    defaultValues: { responsiblePersonUuid: valid ? 'responsible-person' : '', stockOperationItems: items },
    resolver: zodResolver(schema),
  });
  return (
    <FormProvider {...form}>
      <StockOperationSubmissionFormStep
        stockOperation={
          unsaved
            ? undefined
            : ({
                uuid: 'operation-being-edited',
                status,
                approvalRequired: approval,
                permission,
                stockOperationItems: savedItems,
              } as StockOperationDTO)
        }
        stockOperationType={{ operationType: type } as StockOperationType}
        onPrevious={onPrevious}
        onNext={onNext}
        dismissWorkspace={dismissWorkspace}
      />
    </FormProvider>
  );
}

const actions = [
  { type: 'receipt', approval: false, label: 'Complete', title: 'Complete', status: 'COMPLETED' },
  { type: 'receipt', approval: true, label: 'Submit For Review', title: 'Submit', status: 'SUBMITTED' },
  { type: 'stockissue', approval: false, label: 'Dispatch', title: 'Dispatch', status: 'DISPATCHED' },
];

beforeEach(() => vi.resetAllMocks());

describe('operation identity after validation and save', () => {
  it.each(actions)('$title does not open a confirmation when validation fails', async ({ type, approval, label }) => {
    render(<Operation type={type} approval={approval} valid={false} />);
    await userEvent.click(screen.getByRole('button', { name: label }));
    expect(updateStockOperation).not.toHaveBeenCalled();
    expect(launchStockOperationsModal).not.toHaveBeenCalled();
  });

  it.each(actions)(
    '$title uses the identity returned by the save',
    async ({ type, approval, label, title, status }) => {
      const saved = { uuid: 'saved-operation', status: 'NEW' };
      vi.mocked(updateStockOperation).mockResolvedValue({ data: saved } as never);
      render(<Operation type={type} approval={approval} valid />);
      await userEvent.click(screen.getByRole('button', { name: label }));
      await waitFor(() => expect(launchStockOperationsModal).toHaveBeenCalledWith(title, false, { ...saved, status }));
    },
  );

  it.each(actions.flatMap((action) => [undefined, '', ' \t'].map((uuid) => ({ ...action, uuid }))))(
    '$title does not open a confirmation when the saved UUID is [$uuid]',
    async ({ type, approval, label, uuid }) => {
      vi.mocked(updateStockOperation).mockResolvedValue({ data: { uuid } } as never);
      render(<Operation type={type} approval={approval} valid />);
      await userEvent.click(screen.getByRole('button', { name: label }));
      await waitFor(() => expect(updateStockOperation).toHaveBeenCalled());
      expect(launchStockOperationsModal).not.toHaveBeenCalled();
    },
  );

  it.each(actions)('$title does not open a confirmation when saving fails', async ({ type, approval, label }) => {
    vi.mocked(updateStockOperation).mockRejectedValue(new Error('Save rejected'));
    render(<Operation type={type} approval={approval} valid />);
    await userEvent.click(screen.getByRole('button', { name: label }));
    await waitFor(() => expect(showSnackbar).toHaveBeenCalledWith(expect.objectContaining({ kind: 'error' })));
    expect(launchStockOperationsModal).not.toHaveBeenCalled();
    expect(await screen.findByRole('button', { name: 'Save' })).toBeEnabled();
  });
});

describe('editing by permission', () => {
  it.each(['NEW', 'RETURNED'] as const)('shows the save and submit buttons for an editable %s operation', (status) => {
    render(<Operation type="receipt" approval valid status={status} />);
    expect(screen.getByRole('button', { name: 'Submit For Review' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('shows the save button for a new, unsaved operation', () => {
    render(<Operation type="receipt" approval valid unsaved />);
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it.each(['NEW', 'RETURNED', 'SUBMITTED', 'DISPATCHED', 'COMPLETED', 'CANCELLED', 'REJECTED'] as const)(
    'keeps a %s operation locked when the user cannot edit it',
    (status) => {
      render(<Operation type="receipt" approval valid status={status} permission={{ canEdit: false }} />);
      expect(screen.queryByRole('button', { name: 'Submit For Review' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
    },
  );

  it('keeps an operation locked when the permission is missing', () => {
    render(<Operation type="receipt" approval valid permission={null} />);
    expect(screen.queryByRole('button', { name: 'Submit For Review' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('resubmits a RETURNED operation for review', async () => {
    const saved = { uuid: 'saved-operation', status: 'RETURNED' };
    vi.mocked(updateStockOperation).mockResolvedValue({ data: saved } as never);
    render(<Operation type="receipt" approval valid status="RETURNED" />);
    await userEvent.click(screen.getByRole('button', { name: 'Submit For Review' }));
    await waitFor(() =>
      expect(launchStockOperationsModal).toHaveBeenCalledWith('Submit', false, { ...saved, status: 'SUBMITTED' }),
    );
  });
});

describe('step navigation', () => {
  it('goes back from an editable operation', async () => {
    const onPrevious = vi.fn();
    render(<Operation type="receipt" approval valid onPrevious={onPrevious} />);
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(onPrevious).toHaveBeenCalledTimes(1);
  });

  it('only offers the step buttons on an operation the user cannot edit', async () => {
    const onPrevious = vi.fn();
    const onNext = vi.fn();
    render(
      <Operation
        type="stockissue"
        approval={false}
        valid
        status="DISPATCHED"
        permission={{ canEdit: false }}
        onPrevious={onPrevious}
        onNext={onNext}
      />,
    );
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Previous', 'Next']);
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPrevious).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});

describe('batch expiry on save', () => {
  const originalTimeZone = process.env.TZ;

  afterEach(() => {
    if (originalTimeZone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = originalTimeZone;
    }
  });

  it.each(['UTC', 'Asia/Karachi', 'America/New_York', 'America/Los_Angeles', 'Pacific/Auckland'])(
    'sends the selected expiry as YYYY-MM-DD in %s',
    async (timeZone) => {
      process.env.TZ = timeZone;
      vi.mocked(updateStockOperation).mockResolvedValue({ data: { uuid: 'saved-operation' } } as never);
      render(
        <Operation
          type="receipt"
          approval={false}
          valid
          items={[{ uuid: 'new-item-1', expiration: new Date(2027, 11, 31) }]}
        />,
      );
      await userEvent.click(screen.getByRole('button', { name: 'Save' }));
      await waitFor(() =>
        expect(updateStockOperation).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            stockOperationItems: [expect.objectContaining({ expiration: '2027-12-31' })],
          }),
        ),
      );
    },
  );
});

describe('deleting lines on save', () => {
  it('names a deleted line without a common name by its stock item name', async () => {
    vi.mocked(deleteStockOperationItem).mockResolvedValue({} as never);
    vi.mocked(updateStockOperation).mockResolvedValue({ data: { uuid: 'saved-operation' } } as never);
    render(
      <Operation
        type="receipt"
        approval={false}
        valid
        savedItems={[{ uuid: 'removed-line', commonName: null, stockItemName: 'Vitamin A' }]}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(showSnackbar).toHaveBeenCalledWith(
        expect.objectContaining({ kind: 'success', subtitle: 'Stock operation item Vitamin A deleted successfully' }),
      ),
    );
  });

  it('saves the replacement line before deleting the removed sole line', async () => {
    const user = userEvent.setup();
    const callOrder: Array<string> = [];
    vi.mocked(updateStockOperation).mockImplementation(async () => {
      callOrder.push('update');
      return { data: { uuid: 'saved-operation' } } as never;
    });
    vi.mocked(deleteStockOperationItem).mockImplementation(async () => {
      callOrder.push('delete');
      return {} as never;
    });

    render(
      <Operation
        type="receipt"
        approval={false}
        valid
        items={[{ uuid: 'new-item-replacement' }]}
        savedItems={[{ uuid: 'only-saved-line', commonName: null, stockItemName: 'Vitamin A' }]}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(deleteStockOperationItem).toHaveBeenCalledWith('only-saved-line'));
    expect(callOrder).toEqual(['update', 'delete']);
    expect(updateStockOperation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        stockOperationItems: [expect.objectContaining({ uuid: undefined }), { uuid: 'only-saved-line' }],
      }),
    );
  });

  it('dismisses the stale form and stops before completing when a line delete fails', async () => {
    const user = userEvent.setup();
    const dismissWorkspace = vi.fn();
    vi.mocked(updateStockOperation).mockResolvedValue({ data: { uuid: 'saved-operation' } } as never);
    vi.mocked(deleteStockOperationItem).mockRejectedValue(new Error('Cannot delete last item'));

    render(
      <Operation
        type="receipt"
        approval={false}
        valid
        dismissWorkspace={dismissWorkspace}
        items={[{ uuid: 'new-item-replacement' }]}
        savedItems={[{ uuid: 'only-saved-line', commonName: null, stockItemName: 'Vitamin A' }]}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Complete' }));

    await waitFor(() =>
      expect(showSnackbar).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: 'error',
          title: 'Error deleting stock operation item Vitamin A',
          subtitle: 'Cannot delete last item',
        }),
      ),
    );
    expect(dismissWorkspace).toHaveBeenCalledTimes(1);
    expect(launchStockOperationsModal).not.toHaveBeenCalled();
    expect(showSnackbar).not.toHaveBeenCalledWith(
      expect.objectContaining({ subtitle: 'Stock operation edited successfully' }),
    );
  });
});
