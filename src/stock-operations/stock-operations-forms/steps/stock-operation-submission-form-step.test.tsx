import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { showSnackbar } from '@openmrs/esm-framework';
import StockOperationSubmissionFormStep from './stock-operation-submission-form-step.component';
import { type ReviewAction } from './stock-operation-review.component';
import {
  deleteStockOperationItem,
  executeStockOperationAction,
  updateStockOperation,
} from '../../stock-operations.resource';
import { type StockOperationDTO } from '../../../core/api/types/stockOperation/StockOperationDTO';
import { type StockOperationItemDTO } from '../../../core/api/types/stockOperation/StockOperationItemDTO';
import { type StockOperationType } from '../../../core/api/types/stockOperation/StockOperationType';
import { type RecordPermission } from '../../../core/api/types/RecordPermission';

vi.mock('../../stock-operations.resource', () => ({
  updateStockOperation: vi.fn(),
  createStockOperation: vi.fn(),
  deleteStockOperationItem: vi.fn(),
  executeStockOperationAction: vi.fn(),
}));
const { mockHandleMutate } = vi.hoisted(() => ({ mockHandleMutate: vi.fn() }));
vi.mock('../../../utils', () => ({ useHandleMutate: () => mockHandleMutate }));

const schema = z.object({
  responsiblePersonUuid: z.string().min(1),
  stockOperationItems: z.array(z.object({ uuid: z.string(), expiration: z.date().optional() })),
});

const onReview = vi.fn();
const onBack = vi.fn();
const dismissWorkspace = vi.fn();

function Operation({
  type,
  approval = false,
  valid = true,
  status = 'NEW',
  permission = { canEdit: true },
  unsaved = false,
  reviewAction = null,
  items = [],
  savedItems,
}: {
  type: string;
  approval?: boolean;
  valid?: boolean;
  status?: StockOperationDTO['status'];
  permission?: Partial<RecordPermission> | null;
  unsaved?: boolean;
  reviewAction?: ReviewAction | null;
  items?: Array<{ uuid: string; expiration?: Date }>;
  savedItems?: Array<Partial<StockOperationItemDTO>>;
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
        dismissWorkspace={dismissWorkspace}
        reviewAction={reviewAction}
        onReview={onReview}
        onBack={onBack}
      />
    </FormProvider>
  );
}

const actions = [
  { type: 'receipt', action: 'complete', label: 'Complete', name: 'COMPLETE', approval: false },
  { type: 'receipt', action: 'submit', label: 'Submit for review', name: 'SUBMIT', approval: true },
  { type: 'stockissue', action: 'dispatch', label: 'Dispatch', name: 'DISPATCH', approval: false },
] as const;

beforeEach(() => vi.resetAllMocks());

describe('action bar', () => {
  it.each([
    { type: 'receipt', primary: 'Complete', absent: 'Dispatch' },
    { type: 'stockissue', primary: 'Dispatch', absent: 'Complete' },
    { type: 'return', primary: 'Dispatch', absent: 'Complete' },
  ])('offers Save, Submit for review and $primary for a $type', ({ type, primary, absent }) => {
    render(<Operation type={type} />);

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Save',
      'Submit for review',
      primary,
    ]);
    expect(screen.queryByRole('button', { name: absent })).not.toBeInTheDocument();
  });

  it.each(actions)('$label opens the review without saving', async ({ type, action, label }) => {
    render(<Operation type={type} />);

    await userEvent.click(screen.getByRole('button', { name: label }));

    await waitFor(() => expect(onReview).toHaveBeenCalledWith(action));
    expect(updateStockOperation).not.toHaveBeenCalled();
  });

  it.each(actions)('$label does not open the review when validation fails', async ({ type, label }) => {
    render(<Operation type={type} valid={false} />);

    await userEvent.click(screen.getByRole('button', { name: label }));

    expect(onReview).not.toHaveBeenCalled();
    expect(updateStockOperation).not.toHaveBeenCalled();
  });

  it.each([
    { approval: true, expected: true },
    { approval: false, expected: false },
  ])('Save keeps approvalRequired $expected and closes the form', async ({ approval, expected }) => {
    vi.mocked(updateStockOperation).mockResolvedValue({ data: { uuid: 'saved-operation' } } as never);
    render(<Operation type="receipt" approval={approval} />);

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(dismissWorkspace).toHaveBeenCalled());
    expect(updateStockOperation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ approvalRequired: expected }),
    );
    expect(executeStockOperationAction).not.toHaveBeenCalled();
  });

  it('disables every action until the Save finishes', async () => {
    let finishSave: (value: unknown) => void;
    vi.mocked(updateStockOperation).mockReturnValue(new Promise((resolve) => (finishSave = resolve)) as never);
    render(<Operation type="receipt" />);

    const save = screen.getByRole('button', { name: 'Save' });
    await userEvent.click(save);

    await waitFor(() => {
      for (const button of screen.getAllByRole('button')) {
        expect(button).toBeDisabled();
      }
    });
    await userEvent.click(save);
    expect(updateStockOperation).toHaveBeenCalledTimes(1);

    finishSave({ data: { uuid: 'saved-operation' } });
    await waitFor(() => expect(dismissWorkspace).toHaveBeenCalled());
  });
});

describe('review', () => {
  it.each(actions)('shows Back and $label while reviewing', ({ type, action, label }) => {
    render(<Operation type={type} reviewAction={action} />);

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Back', label]);
  });

  it('goes back to the form without saving', async () => {
    render(<Operation type="receipt" reviewAction="complete" />);

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(onBack).toHaveBeenCalled();
    expect(updateStockOperation).not.toHaveBeenCalled();
  });

  it.each(actions)(
    'confirming $label saves, then runs $name on the saved operation',
    async ({ type, action, label, name, approval }) => {
      vi.mocked(updateStockOperation).mockResolvedValue({ data: { uuid: 'saved-operation' } } as never);
      vi.mocked(executeStockOperationAction).mockResolvedValue({} as never);
      render(<Operation type={type} reviewAction={action} approval={!approval} />);

      await userEvent.click(screen.getByRole('button', { name: label }));

      await waitFor(() =>
        expect(executeStockOperationAction).toHaveBeenCalledWith({ name, uuid: 'saved-operation', reason: '' }),
      );
      expect(updateStockOperation).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ approvalRequired: approval }),
      );
      expect(dismissWorkspace).toHaveBeenCalled();
      expect(showSnackbar).toHaveBeenCalledWith(expect.objectContaining({ kind: 'success' }));
    },
  );

  it.each([
    { outcome: 'succeeds', run: () => vi.mocked(executeStockOperationAction).mockResolvedValue({} as never) },
    { outcome: 'fails', run: () => vi.mocked(executeStockOperationAction).mockRejectedValue(new Error('Rejected')) },
  ])('refreshes the operations again after the action $outcome', async ({ run }) => {
    vi.mocked(updateStockOperation).mockResolvedValue({ data: { uuid: 'saved-operation' } } as never);
    run();
    render(<Operation type="receipt" reviewAction="complete" />);

    await userEvent.click(screen.getByRole('button', { name: 'Complete' }));

    await waitFor(() => expect(mockHandleMutate).toHaveBeenCalledTimes(2));
    expect(mockHandleMutate.mock.invocationCallOrder[1]).toBeGreaterThan(
      vi.mocked(executeStockOperationAction).mock.invocationCallOrder[0],
    );
  });

  it.each(actions)('disables both buttons until confirming $label finishes', async ({ type, action, label }) => {
    let finishSave: (value: unknown) => void;
    vi.mocked(updateStockOperation).mockReturnValue(new Promise((resolve) => (finishSave = resolve)) as never);
    vi.mocked(executeStockOperationAction).mockResolvedValue({} as never);
    render(<Operation type={type} reviewAction={action} />);

    const confirm = screen.getByRole('button', { name: label });
    await userEvent.click(confirm);

    await waitFor(() => {
      for (const button of screen.getAllByRole('button')) {
        expect(button).toBeDisabled();
      }
    });
    await userEvent.click(confirm);
    expect(updateStockOperation).toHaveBeenCalledTimes(1);

    finishSave({ data: { uuid: 'saved-operation' } });
    await waitFor(() => expect(executeStockOperationAction).toHaveBeenCalledTimes(1));
  });

  it.each(actions.flatMap((action) => [undefined, '', ' \t'].map((uuid) => ({ ...action, uuid }))))(
    'does not run $name when the saved UUID is [$uuid]',
    async ({ type, action, label, uuid }) => {
      vi.mocked(updateStockOperation).mockResolvedValue({ data: { uuid } } as never);
      render(<Operation type={type} reviewAction={action} />);

      await userEvent.click(screen.getByRole('button', { name: label }));

      await waitFor(() => expect(dismissWorkspace).toHaveBeenCalled());
      expect(executeStockOperationAction).not.toHaveBeenCalled();
    },
  );

  it.each(actions)('does not run $name when saving fails', async ({ type, action, label }) => {
    vi.mocked(updateStockOperation).mockRejectedValue(new Error('Save rejected'));
    render(<Operation type={type} reviewAction={action} />);

    await userEvent.click(screen.getByRole('button', { name: label }));

    await waitFor(() => expect(showSnackbar).toHaveBeenCalledWith(expect.objectContaining({ kind: 'error' })));
    expect(executeStockOperationAction).not.toHaveBeenCalled();
    expect(dismissWorkspace).not.toHaveBeenCalled();
    expect(await screen.findByRole('button', { name: label })).toBeEnabled();
  });

  it.each(actions)(
    'closes the form and says it was saved as a draft when $name fails',
    async ({ type, action, label }) => {
      vi.mocked(updateStockOperation).mockResolvedValue({ data: { uuid: 'saved-operation' } } as never);
      vi.mocked(executeStockOperationAction).mockRejectedValue(new Error('Action rejected'));
      render(<Operation type={type} reviewAction={action} />);

      await userEvent.click(screen.getByRole('button', { name: label }));

      await waitFor(() =>
        expect(showSnackbar).toHaveBeenCalledWith(
          expect.objectContaining({ kind: 'error', title: 'Operation saved as a draft' }),
        ),
      );
      expect(dismissWorkspace).toHaveBeenCalled();
    },
  );
});

describe('editing by permission', () => {
  it.each(['NEW', 'RETURNED'] as const)('shows the save and submit buttons for an editable %s operation', (status) => {
    render(<Operation type="receipt" approval status={status} />);
    expect(screen.getByRole('button', { name: 'Submit for review' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('shows the save button for a new, unsaved operation', () => {
    render(<Operation type="receipt" approval unsaved />);
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it.each(['NEW', 'RETURNED', 'SUBMITTED', 'DISPATCHED', 'COMPLETED', 'CANCELLED', 'REJECTED'] as const)(
    'keeps a %s operation locked when the user cannot edit it',
    (status) => {
      render(<Operation type="receipt" approval status={status} permission={{ canEdit: false }} />);
      expect(screen.queryByRole('button', { name: 'Submit for review' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
    },
  );

  it('keeps an operation locked when the permission is missing', () => {
    render(<Operation type="receipt" approval permission={null} />);
    expect(screen.queryByRole('button', { name: 'Submit for review' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('resubmits a RETURNED operation for review', async () => {
    vi.mocked(updateStockOperation).mockResolvedValue({ data: { uuid: 'saved-operation' } } as never);
    vi.mocked(executeStockOperationAction).mockResolvedValue({} as never);
    render(<Operation type="receipt" approval status="RETURNED" reviewAction="submit" />);

    await userEvent.click(screen.getByRole('button', { name: 'Submit for review' }));

    await waitFor(() =>
      expect(executeStockOperationAction).toHaveBeenCalledWith({ name: 'SUBMIT', uuid: 'saved-operation', reason: '' }),
    );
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

  it('saves the replacement line before deleting the only saved line it replaces', async () => {
    vi.mocked(deleteStockOperationItem).mockResolvedValue({} as never);
    vi.mocked(updateStockOperation).mockResolvedValue({ data: { uuid: 'saved-operation' } } as never);
    const savedLine = { uuid: 'saved-line', stockItemUuid: 'item-a', commonName: 'Paracetamol' };
    render(
      <Operation type="receipt" approval={false} valid items={[{ uuid: 'new-item-1' }]} savedItems={[savedLine]} />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(deleteStockOperationItem).toHaveBeenCalledWith('saved-line'));
    const update = vi.mocked(updateStockOperation);
    expect(update.mock.lastCall[1].stockOperationItems).toEqual([
      expect.objectContaining({ uuid: undefined }),
      { uuid: 'saved-line' },
    ]);
    expect(update.mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(deleteStockOperationItem).mock.invocationCallOrder[0],
    );
  });

  it("doesn't say the operation was saved successfully when a removed line fails to delete", async () => {
    vi.mocked(updateStockOperation).mockResolvedValue({ data: { uuid: 'saved-operation' } } as never);
    vi.mocked(deleteStockOperationItem).mockRejectedValue(new Error('Delete rejected'));
    render(
      <Operation
        type="receipt"
        approval={false}
        valid
        items={[{ uuid: 'new-item-1' }]}
        savedItems={[{ uuid: 'saved-line', stockItemUuid: 'item-a' }]}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(dismissWorkspace).toHaveBeenCalled());
    expect(showSnackbar).toHaveBeenCalledWith(expect.objectContaining({ kind: 'error' }));
    expect(showSnackbar).not.toHaveBeenCalledWith(expect.objectContaining({ kind: 'success' }));
  });

  it('keeps the saved line when the update fails', async () => {
    vi.mocked(updateStockOperation).mockRejectedValue(new Error('Update rejected'));
    render(
      <Operation
        type="receipt"
        approval={false}
        valid
        items={[{ uuid: 'new-item-1' }]}
        savedItems={[{ uuid: 'saved-line', stockItemUuid: 'item-a' }]}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(updateStockOperation).toHaveBeenCalled());
    expect(deleteStockOperationItem).not.toHaveBeenCalled();
  });

  it('leaves the operation as a draft instead of completing it when a removed line fails to delete', async () => {
    vi.mocked(updateStockOperation).mockResolvedValue({ data: { uuid: 'saved-operation' } } as never);
    vi.mocked(deleteStockOperationItem).mockRejectedValue(new Error('Delete rejected'));
    vi.mocked(executeStockOperationAction).mockResolvedValue({} as never);
    render(
      <Operation
        type="receipt"
        reviewAction="complete"
        items={[{ uuid: 'new-item-1' }]}
        savedItems={[{ uuid: 'saved-line', stockItemUuid: 'item-a' }]}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Complete' }));

    await waitFor(() =>
      expect(showSnackbar).toHaveBeenCalledWith(expect.objectContaining({ title: 'Operation saved as a draft' })),
    );
    expect(executeStockOperationAction).not.toHaveBeenCalled();
    expect(dismissWorkspace).toHaveBeenCalled();
  });
});
